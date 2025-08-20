import { NextRequest, NextResponse } from 'next/server'
import OpenAI from 'openai'
import { supabase } from '../../../../lib/supabase'
import type { MillionaireQuizContent, MillionaireQuestion } from '../../../../types/builder'
import { getActivityById } from '../../../../lib/activities/registry'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const openrouter = new OpenAI({
  apiKey: process.env.OPENROUTER_API_KEY,
  baseURL: 'https://openrouter.ai/api/v1',
})

// Prefer Gemini 2.5 Flash by default for robust, fast JSON
const MODEL = process.env.QUIZ_AI_MODEL || 'google/gemini-2.5-flash'
const FALLBACK_MODEL = 'openai/gpt-oss-120b'
const TIMEOUT_MS = 30000

// Normalize OpenRouter/OpenAI message content into a single string
function normalizeToString(input: any): string {
  if (typeof input === 'string') return input
  if (Array.isArray(input)) {
    // Join content parts that may look like { type: 'text', text: '...' }
    try {
      const parts = input
        .map((p: any) => {
          if (typeof p === 'string') return p
          if (p && typeof p === 'object') {
            if (typeof p.text === 'string') return p.text
            if (typeof p.content === 'string') return p.content
            if (typeof p.output_text === 'string') return p.output_text
          }
          return ''
        })
        .filter(Boolean)
      return parts.join('\n').trim()
    } catch {
      // Fallback: stringify as a last resort (may still contain the JSON)
      try { return JSON.stringify(input) } catch { return '' }
    }
  }
  // Some SDKs wrap message in { content: '...' }
  if (input && typeof input === 'object') {
    if (typeof (input as any).content === 'string') return (input as any).content
    try { return JSON.stringify(input) } catch { return '' }
  }
  return ''
}

// Robust JSON parser: handles code fences and extracts the JSON object substring
function parseAIJson(response: any): any {
  const asString = normalizeToString(response)

  // First try direct parse
  try { return JSON.parse(asString) } catch {}

  // Strip common code fences/backticks and whitespace
  const stripped = asString
    .replace(/^```json\s*/gim, '')
    .replace(/^```\s*/gim, '')
    .replace(/\s*```\s*$/gim, '')
    .replace(/```/g, '')
    .trim()

  try { return JSON.parse(stripped) } catch {}

  // Extract the largest JSON object substring heuristically
  const extractBalanced = (text: string): string | null => {
    let depth = 0
    let startIdx = -1
    for (let i = 0; i < text.length; i++) {
      const ch = text[i]
      if (ch === '{') {
        if (depth === 0) startIdx = i
        depth++
      } else if (ch === '}') {
        if (depth > 0) depth--
        if (depth === 0 && startIdx !== -1) {
          return text.slice(startIdx, i + 1)
        }
      }
    }
    return null
  }
  const balanced = extractBalanced(stripped)
  if (balanced) {
    try { return JSON.parse(balanced) } catch {}
  }

  // As last resort, try to find any JSON-looking block in original response
  const match = asString.match(/\{[\s\S]*\}/)
  if (match) {
    try { return JSON.parse(match[0]) } catch {}
  }
  throw new Error('Unable to parse AI JSON response')
}

function sanitizeFeedbackText(input: string | undefined | null): string | undefined {
  if (!input) return input as any
  let text = String(input)
  const patterns: RegExp[] = [
    /volgens\s+(de\s+)?(brontekst|tekst|bron|passage|sectie|document)/gi,
    /(de\s+)?(brontekst|tekst|bron|passage|sectie|document)\s+(stelt|vermeldt|zegt|beschrijft)/gi,
    /in\s+(de\s+)?(brontekst|tekst|passage|sectie|document)/gi,
    /zoals\s+(hierboven|hieronder)/gi,
    /zie\s+(tabel|figuur|paragraaf|sectie)/gi
  ]
  for (const re of patterns) {
    text = text.replace(re, '')
  }
  // Collapse leftover multiple spaces and trim stray punctuation at start
  text = text.replace(/\s{2,}/g, ' ').trim()
  text = text.replace(/^[,.:;\-]+\s*/, '')
  return text
}

async function withTimeout<T>(fn: () => Promise<T>, label: string, timeout = TIMEOUT_MS): Promise<T> {
  const timer = new Promise<never>((_, reject) => setTimeout(() => reject(new Error(`${label} timeout`)), timeout))
  return Promise.race([fn(), timer]) as Promise<T>
}

interface RequestBody {
  environmentId?: string
  sourceContent?: string
  preferredModel?: string
}

export async function POST(req: NextRequest) {
  try {
    const body: RequestBody = await req.json()
    const environmentId = body.environmentId
    let sourceContent: string = body.sourceContent || ''

    let env: any = null
    if (environmentId) {
      const fetchEnv = await supabase
        .from('learning_environments')
        .select('*')
        .eq('id', environmentId)
        .single()
      if (fetchEnv.error || !fetchEnv.data) {
        return NextResponse.json({ error: 'Environment not found' }, { status: 404 })
      }
      env = fetchEnv.data
      if (!sourceContent) {
        sourceContent = env.content?.sourceContent || env.source_content || env.title || ''
      }
    }

    if (!sourceContent?.trim()) {
      return NextResponse.json({ error: 'sourceContent required' }, { status: 400 })
    }
    const subject = extractSubject(sourceContent)

    const prompt = buildPrompt(subject, sourceContent)

    const call = async (model: string, overridePrompt?: string) => {
      const resp = await withTimeout(() => openrouter.chat.completions.create({
        model,
        messages: [{ role: 'user', content: overridePrompt || prompt }],
        temperature: 0.6,
        max_tokens: 4000,
        response_format: { type: 'json_object' }
      }), 'openrouter')

      const raw = resp.choices?.[0]?.message?.content || ''
      // Debug: log response type to help diagnose non-string content cases
      try {
        const kind = Array.isArray(raw) ? `array(${raw.length})` : typeof raw
        console.log('[millionaire] AI raw content kind:', kind)
      } catch {}
      return parseAIJson(raw)
    }

    // Select primary/fallback model with optional override from request
    const primaryModel = body.preferredModel || MODEL
    const fallbackModel = primaryModel === MODEL ? FALLBACK_MODEL : MODEL

    let parsed: any
    try {
      parsed = await call(primaryModel)
    } catch {
      try {
        parsed = await call(fallbackModel)
      } catch {
        // Last resort: strict re-ask with explicit JSON-only instruction
        const strictPrompt = `${prompt}\n\nBELANGRIJK: Antwoord ALLEEN met strikt geldige JSON. GEEN codeblokken, GEEN uitleg, GEEN extra tekst.`
        parsed = await call(primaryModel, strictPrompt)
      }
    }

    if (!Array.isArray(parsed?.questions) || parsed.questions.length !== 15) {
      throw new Error('Invalid AI response: expected 15 questions')
    }

    const questions: MillionaireQuestion[] = parsed.questions.map((q: any, idx: number) => {
      const options = q.options?.slice(0, 4) || []
      let correctAnswer = q.correctAnswer
      // Normalize optional option rationales
      const rawRationales = q.optionRationales || q.option_rationales || q.rationales || null
      let optionRationales: Record<string, string> | undefined
      
      // 🔧 VALIDATION & FIX: Ensure correctAnswer is valid option text
      if (!options.includes(correctAnswer)) {
        console.log(`⚠️ Question ${idx + 1}: correctAnswer "${correctAnswer}" not found in options:`, options)
        
        // If correctAnswer is a letter (A, B, C, D), convert to actual option text
        if (['A', 'B', 'C', 'D'].includes(correctAnswer)) {
          const letterIndex = correctAnswer.charCodeAt(0) - 65
          if (letterIndex >= 0 && letterIndex < options.length) {
            correctAnswer = options[letterIndex]
            console.log(`🔄 Converted letter "${q.correctAnswer}" to option text: "${correctAnswer}"`)
          }
        }
        
        // Final validation - if still not found, default to first option and log error
        if (!options.includes(correctAnswer)) {
          console.error(`❌ CRITICAL: Could not resolve correctAnswer for question ${idx + 1}. Using first option as fallback.`)
          correctAnswer = options[0] || 'Unknown'
        }
      }
      
      console.log(`✅ Question ${idx + 1} validated:`, { 
        correctAnswer, 
        options, 
        isValid: options.includes(correctAnswer) 
      })
      
      // Build normalized optionRationales mapping keyed by option text
      if (rawRationales && typeof rawRationales === 'object') {
        const normalized: Record<string, string> = {}
        // Support letter keys (A/B/C/D) and direct option-text keys
        const letterKeys = ['A', 'B', 'C', 'D']
        for (const key of Object.keys(rawRationales)) {
          const value = String(rawRationales[key] ?? '').trim()
          if (!value) continue
          if (letterKeys.includes(key)) {
            const idxFromLetter = key.charCodeAt(0) - 65
            const optText = options[idxFromLetter]
            if (optText) normalized[optText] = value
          } else if (options.includes(key)) {
            normalized[key] = value
          }
        }
        // Only set if we have at least one valid mapping
        if (Object.keys(normalized).length > 0) optionRationales = normalized
      }

      // Sanitize explanation and rationales to remove source references
      const sanitizedExplanation = sanitizeFeedbackText(q.explanation)
      if (optionRationales) {
        for (const k of Object.keys(optionRationales)) {
          optionRationales[k] = sanitizeFeedbackText(optionRationales[k]) || optionRationales[k]
        }
      }

      return {
        id: q.id || `q${idx + 1}`,
        question: q.question,
        options,
        correctAnswer,
        explanation: sanitizedExplanation,
        optionRationales,
        difficulty: idx + 1
      }
    })

    const content: MillionaireQuizContent = {
      subject,
      sourceContent,
      questions,
      moneyTree: [
        100,200,300,500,1000,
        2000,4000,8000,16000,32000,
        64000,125000,250000,500000,1000000
      ],
      guaranteedCheckpoints: [5,10],
      lifelines: { fiftyFifty: true, checkAnswer: true },
      generatedAt: new Date().toISOString()
    }

    // Store in DB under activities or content as needed (keep simple: attach to content.activities)
    const activityDefinition = getActivityById('quiz-millionaire');
    const newActivity = {
      id: `quiz-${Date.now()}`,
      type: 'quiz-millionaire',
      title: activityDefinition?.name || 'Miljonairs Quiz',
      description: activityDefinition?.description || 'Oplopende meerkeuze-quiz met 15 vragen, geldladder en 2 hulplijnen (50/50 en Check).',
      content
    }
    if (environmentId) {
      const activities = Array.isArray(env.activities) ? [...env.activities] : []
      activities.push(newActivity)
      const { error: updateErr } = await supabase
        .from('learning_environments')
        .update({ activities })
        .eq('id', environmentId)
      if (updateErr) return NextResponse.json({ error: 'Failed to store quiz' }, { status: 500 })
    }
    return NextResponse.json({ success: true, activity: newActivity, environmentId: environmentId || null })
  } catch (e: any) {
    console.error('generate-millionaire-quiz error:', e)
    return NextResponse.json({ error: e?.message || 'Internal error' }, { status: 500 })
  }
}

function extractSubject(text: string): string {
  const t = (text || '').trim()
  if (!t) return 'Onderwerp'
  const first = t.split(/[.!?\n]+/).find(s => s.trim().length > 0) || t
  return first.replace(/^(Onderwerp:|Dit gaat over|Het onderwerp is)\s+/i, '').slice(0, 60)
}

function buildPrompt(subject: string, source: string): string {
  return `Je bent een ervaren vragenmaker. Genereer een Miljonairs-quiz met exact 15 multiple choice vragen over "${subject}" op basis van de inhoud hieronder.

INHOUD:
${source}

VEREISTEN:
- 15 vragen, oplopend in moeilijkheid (1..15)
- 4 antwoordopties per vraag, precies 1 correct
- Korte, duidelijke uitleg per vraag waarom het juiste antwoord klopt (maximaal 2-3 zinnen, B1-niveau)
- Gebruik alleen informatie uit de brontekst
- Antwoord ALLEEN met geldige JSON

FEEDBACK-STIJL (MC-specifiek):
- Voeg per vraag ook "optionRationales" toe: een mapping per optie-TEKST naar een zeer korte rationale
- Voor de JUISTE optie: 1 korte zin die uitlegt waarom deze klopt
- Voor elke FOUTE optie: 1 korte zin die uitlegt waarom deze onjuist/misleidend is
- GEEN tips of verbeteradviezen bij correcte antwoorden
- VERBODEN: elke verwijzing naar bron/brontekst/tekst/document/passages/secties, of zinnen als "volgens de brontekst", "de tekst vermeldt", "zie tabel/figuur/sectie". Schrijf het antwoord autonoom en inhoudelijk, zonder te noemen waar informatie vandaan komt.
- GEEN verwijzingen naar tabellen/figuren/secties; schrijf in algemene bewoordingen.
- GEEN emoji, GEEN punten/score

BELANGRIJK VOOR correctAnswer:
- De "correctAnswer" moet EXACT DEZELFDE TEKST zijn als één van de options
- Niet een letter zoals "A" of "B", maar de volledige tekst van het juiste antwoord
- Bijvoorbeeld: als options zijn ["Spanning", "Stroomsterkte", "Druk", "Vermogen"], dan moet correctAnswer zijn "Druk" (niet "C")

OUTPUT JSON:
{
  "questions": [
    { 
      "id": "q1", 
      "question": "Wat is elektriciteit?", 
      "options": ["Spanning", "Stroomsterkte", "Druk", "Vermogen"], 
      "correctAnswer": "Spanning", 
      "explanation": "Korte uitleg in 1-2 zinnen waarom het juiste antwoord klopt.",
      "optionRationales": {
        "Spanning": "Waarom dit de juiste is (1 korte zin).",
        "Stroomsterkte": "Waarom dit niet klopt (1 korte zin).",
        "Druk": "Waarom dit niet klopt (1 korte zin).",
        "Vermogen": "Waarom dit niet klopt (1 korte zin)."
      }
    },
    { "id": "q2", ... },
    ... (totaal 15 items)
  ]
}`
}


