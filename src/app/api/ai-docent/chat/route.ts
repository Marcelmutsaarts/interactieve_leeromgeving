import { NextRequest, NextResponse } from 'next/server'
import { getLearningEnvironmentByShareUrl } from '../../../../../lib/database'
import { chatWithAIDocent, chatWithAIDocentWithHistory } from '../../../../../lib/openrouter'
import { formatEducationLevelPromptForAI } from '../../../../../lib/prompts/education-level-prompts'

// Basic in-memory throttle per deployment instance
const lastCallMap = new Map<string, number>()
const THROTTLE_MS = 3000

  function buildSystemPrompt(params: {
  teacherName?: string
  educationLevel?: any
  answerLength?: 'kort' | 'normaal' | 'uitgebreid'
  tone?: 'vriendelijk' | 'coachend' | 'super-geduldig'
  includeSource?: 'all' | 'theory-only' | 'none'
  contextText?: string
  topicHint?: string
  targetAudienceHint?: string
    personaPrompt?: string
}) {
  const levelPrompt = formatEducationLevelPromptForAI(params.educationLevel)
  const toneText = params.tone === 'coachend'
    ? 'coachend en motiverend'
    : params.tone === 'super-geduldig'
    ? 'zeer geduldig en bemoedigend'
    : 'vriendelijk en behulpzaam'
  const lengthText = params.answerLength === 'kort'
    ? 'Houd antwoorden kort (2-4 zinnen).'
    : params.answerLength === 'uitgebreid'
    ? 'Geef uitgebreide uitleg met duidelijke structuur en voorbeelden.'
    : 'Geef compacte, duidelijke uitleg met eventueel een kort voorbeeld.'

  const contextIntro = params.includeSource === 'none'
    ? ''
    : `
CONTEXT UIT DE LEEROMGEVING:
${(params.contextText || '').slice(0, 8000)}
`

  const topicLine = params.topicHint ? `\nONDERWERP (hint): ${params.topicHint}` : ''
  const audienceLine = params.targetAudienceHint ? `\nDOELGROEP (hint): ${params.targetAudienceHint}` : ''

  const personaLine = params.personaPrompt ? `\nSTIJL: ${params.personaPrompt}` : ''

  return `Je bent een ${toneText} AI-docent voor leerlingen. Schrijf altijd in helder Nederlands.
${levelPrompt}

Regels:
- Antwoorden zonder conversatiegeschiedenis: behandel elke vraag zelfstandig.
- Gebruik de gegeven context wanneer relevant. Als het niet in de context staat, geef algemene uitleg en benoem dat het mogelijk buiten de context valt.
- Gebruik GEEN externe links. Gebruik markdown subtiel. Gebruik codeblokken alleen voor echte programmeercode.
- Leg stap-voor-stap uit en nodig uit tot verder denken. Eindig waar passend met een korte vervolgvraag.
- ${lengthText}
 - BELANGRIJK: Beperk je strikt tot het onderwerp uit de context of de ONDERWERP-hint. Als het onderwerp onduidelijk of leeg is, stel dan eerst één korte verduidelijkingsvraag en genereer nog geen generieke voorbeelden of quizvragen.
 - Wanneer de gebruiker een generieke opdracht geeft (zoals 'maak 5 stellingen' of 'maak een quiz'), pas die opdracht dan toe op het onderwerp/hint.

${contextIntro}
${topicLine}${audienceLine}
Docent: ${params.teacherName || 'Docent'}${personaLine}
`
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { shareUrl, message, config, previewContextText, teacherName, educationLevel, topicHint, targetAudience, history, personaPrompt } = body as {
      shareUrl?: string,
      message?: string,
      config?: {
        answerLength?: 'kort' | 'normaal' | 'uitgebreid'
        tone?: 'vriendelijk' | 'coachend' | 'super-geduldig'
        includeSource?: 'all' | 'theory-only' | 'none'
        temperature?: number
      },
      previewContextText?: string,
      teacherName?: string,
      educationLevel?: string,
      topicHint?: string,
      targetAudience?: string,
      history?: Array<{ role: 'user' | 'assistant'; content: string }>,
      personaPrompt?: string
    }

    if (!shareUrl || !message || typeof message !== 'string') {
      return NextResponse.json({ success: false, error: 'shareUrl en message zijn vereist' }, { status: 400 })
    }

    // Throttle per shareUrl + ip
    const clientKey = `${shareUrl}::${request.headers.get('x-forwarded-for') || 'ip'}`
    const last = lastCallMap.get(clientKey) || 0
    const now = Date.now()
    if (now - last < THROTTLE_MS) {
      return NextResponse.json({ success: false, error: 'Te snel achter elkaar. Probeer zo nog eens.' }, { status: 429 })
    }
    lastCallMap.set(clientKey, now)

    let environment: any = null
    if (shareUrl === 'preview') {
      // Builder preview: minimal context komt uit body
      environment = {
        customization: {
          teacherName: teacherName || 'Docent',
          educationLevel: educationLevel,
          targetAudience: body?.targetAudience || null
        },
        content: { sourceContent: previewContextText || '' }
      }
    } else {
      const envRes = await getLearningEnvironmentByShareUrl(shareUrl)
      if (!envRes.success || !envRes.data) {
        return NextResponse.json({ success: false, error: 'Leeromgeving niet gevonden' }, { status: 404 })
      }
      environment = envRes.data
    }

    // Build context according to includeSource
    const include = config?.includeSource || 'theory-only'
    let contextText = ''
    const content: any = environment.content || {}
    const source = content.sourceContent || ''
    if (include === 'all') {
      contextText += source + '\n\n'
      // try to add theory key points if present
      try {
        if (content.theoryContent?.blocks) {
          const blocks = content.theoryContent.blocks
          const keys = Object.keys(blocks)
          const snippets = keys.map(k => `# ${k}\n${blocks[k]?.content?.text || ''}`).join('\n\n')
          contextText += snippets
        }
      } catch {}
    } else if (include === 'theory-only') {
      try {
        if (content.theoryContent?.blocks) {
          const blocks = content.theoryContent.blocks
          const keys = Object.keys(blocks)
          const snippets = keys.map(k => `# ${k}\n${blocks[k]?.content?.text || ''}`).join('\n\n')
          contextText += snippets
        } else {
          contextText = source
        }
      } catch {
        contextText = source
      }
    }

    // Debug logging (nieuw) — helpt ons te verifiëren dat onderwerp/target aankomen
    try {
      console.log('🤖 AI-docent prompt debug', {
        shareUrl,
        include,
        contextChars: contextText?.length || 0,
        topicHint: (topicHint || environment?.title || '').toString().slice(0, 80),
        targetAudience: targetAudience || environment?.customization?.targetAudience || null,
        personaPrompt: (personaPrompt || '').slice(0, 80)
      })
    } catch {}

    const systemPrompt = buildSystemPrompt({
      teacherName: environment.customization?.teacherName,
      educationLevel: environment.customization?.educationLevel,
      answerLength: config?.answerLength || 'normaal',
      tone: config?.tone || 'vriendelijk',
      includeSource: include,
      contextText,
      topicHint: (topicHint || environment?.title || '').toString().slice(0, 140),
      targetAudienceHint: (targetAudience || environment?.customization?.targetAudience || undefined) as any,
      personaPrompt: personaPrompt
    })

    const temperature = typeof config?.temperature === 'number' ? config!.temperature! : 0.4
    const answer = Array.isArray(history) && history.length > 0
      ? await chatWithAIDocentWithHistory(systemPrompt, [...history, { role: 'user', content: message }], temperature, 12)
      : await chatWithAIDocent(systemPrompt, message, temperature)

    return NextResponse.json({ success: true, answer })
  } catch (error) {
    console.error('💥 AI-docent chat error:', error)
    return NextResponse.json({ success: false, error: 'Interne fout bij AI-docent' }, { status: 500 })
  }
}


