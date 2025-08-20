                            import OpenAI from 'openai';
import { formatEducationLevelPromptForAI, type EducationLevel } from './prompts/education-level-prompts';

// Add timeout configuration
const OPENROUTER_TIMEOUT = 30000 // 30 seconds per API call
const OPENROUTER_RETRY_ATTEMPTS = 1

// Enhanced timeout wrapper for OpenRouter requests
async function retryWithTimeout<T>(
  apiCall: () => Promise<T>,
  operation: string,
  attempts: number = OPENROUTER_RETRY_ATTEMPTS
): Promise<T> {
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      console.log(`🔄 OpenRouter ${operation} attempt ${attempt}/${attempts}`)
      console.log(`🔥 TIMEOUT: Starting ${OPENROUTER_TIMEOUT}ms timer for ${operation}`)
      
      const startTime = Date.now()
      let timeoutId: NodeJS.Timeout | undefined
      const timeoutPromise = new Promise<never>((_, reject) => {
        timeoutId = setTimeout(() => {
          console.error(`⏰ TIMEOUT TRIGGERED: ${operation} exceeded ${OPENROUTER_TIMEOUT}ms`)
          reject(new Error(`⏰ OpenRouter API timeout: ${operation} exceeded ${OPENROUTER_TIMEOUT}ms`))
        }, OPENROUTER_TIMEOUT)
      })

      const result = await Promise.race([apiCall(), timeoutPromise])
      if (timeoutId) clearTimeout(timeoutId)
      const duration = Date.now() - startTime
      console.log(`✅ TIMEOUT: Operation ${operation} completed in ${duration}ms (before timeout)`)
      return result
      
    } catch (error) {
      const isLastAttempt = attempt === attempts
      const isTimeout = error instanceof Error && error.message.includes('timeout')
      
      if (isTimeout) {
        console.error(`🚨 OPENROUTER TIMEOUT (attempt ${attempt}): ${operation}`, {
          timeout: OPENROUTER_TIMEOUT,
          operation,
          attempt,
          timestamp: new Date().toISOString()
        })
      }
      
      if (isLastAttempt) {
        console.error(`💥 OpenRouter ${operation} failed after ${attempts} attempts:`, error)
        throw error
      }
      
      // Wait before retry (exponential backoff)
      const waitTime = Math.min(1000 * Math.pow(2, attempt - 1), 5000)
      console.warn(`⏳ Retrying ${operation} in ${waitTime}ms...`)
      await new Promise(resolve => setTimeout(resolve, waitTime))
    }
  }
  
  throw new Error(`Failed after ${attempts} attempts`)
}

// OpenRouter client configuration
const openrouter = new OpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey: process.env.OPENROUTER_API_KEY,
  defaultHeaders: {
    "HTTP-Referer": "http://localhost:3000", // Replace with your domain in production
    "X-Title": "Interactieve Leeromgeving Builder", 
  }
});

// Model configuration - using OpenAI gpt-oss-120b as requested
const MODEL = "openai/gpt-oss-120b";

// Fallback model if the primary model fails
const FALLBACK_MODEL = "google/gemini-2.5-flash";

/**
 * Generate activity-specific prompt instructions
 */
function generateActivitySpecificPrompt(activityType: string, config?: any): string {
  switch (activityType) {
    case 'flashcards':
      const cardCount = config?.cardCount || 12;
      const enabledModes = config?.enabledModes || ['study', 'practice'];
      
      return `
FLASHCARD INSTRUCTIES:
- Genereer exact ${cardCount} flashcards
- Geselecteerde leermodi: ${enabledModes.join(', ')}
- FRONT van kaart: ALLEEN het begrip/term/concept (GEEN vraag!)
  ⚠️ BELANGRIJK: MAXIMAAL 50 karakters voor FRONT tekst!
- BACK van kaart: duidelijke definitie/uitleg van dat begrip
  ⚠️ BELANGRIJK: MAXIMAAL 200 karakters voor BACK tekst!
- Maak kaarten geschikt voor ${enabledModes.includes('reverse') ? 'bidirectioneel leren (begrip→definitie EN definitie→begrip)' : 'standaard leren (begrip→definitie)'}
- Voor schrijfmodus: maak definities kort en verificeerbaar
- Voor matchmodus: zorg voor duidelijke begrip/definitie paren
- Gebruik korte, krachtige formuleringen die goed leesbaar zijn op flashcards
- Voorbeeld: {"front": "Rickroll", "back": "Internetgrap met Rick Astley's 'Never Gonna Give You Up' video"}
- JSON structure: "content": { "flashcards": [{"front": "begrip", "back": "definitie"}, ...] }`;

    case 'quiz':
      const questionCount = config?.questionCount || 10;
      return `
QUIZ INSTRUCTIES:
- Genereer exact ${questionCount} meerkeuzevragen
- 4 antwoordopties per vraag
- JSON structure: "content": { "questions": [{"question": "...", "options": ["A", "B", "C", "D"], "correct": 0, "feedback": "..."}, ...] }`;

    case 'theory':
      return `
THEORIE INSTRUCTIES:
- Structureer de content in logische secties
- Gebruik markdown formatting
- JSON structure: "content": { "text": "...", "examples": [...], "keyPoints": [...] }`;

    case 'exam-questions':
      const cfg = config || {}
      const tq = (cfg?.totalQuestions && cfg.totalQuestions > 0)
        ? cfg.totalQuestions
        : ((cfg?.distribution?.reproduction || 0) + (cfg?.distribution?.application || 0) + (cfg?.distribution?.insight || 0) || 5)
      const dist = cfg.distribution ?? { reproduction: 2, application: 2, insight: 1 }
      // Default to including a case unless explicitly disabled
      const includeCases = cfg.includeCases === undefined ? true : !!cfg.includeCases
      const casesTxt = includeCases
        ? `\n- CASUS: Maak EXACT 1 casus (content.cases[0]) en koppel ALLE deelvragen aan deze casus.\n  Vereisten casus:\n  • Lengte: 120–180 woorden, één doorlopende paragraaf (plain text).\n  • Geen vragen, geen opsommingen, geen markdown.\n  • Baseer je strikt op de broncontent/onderwerp.\n  • Voeg minimaal 3 concrete details toe (bijv. rol/namen, meetwaarde(n), tijd/locatie of beperking).\n  • JSON: \"cases\": [{ \"id\": \"case-1\", \"title\": \"Korte titel\", \"text\": \"...\" }]\n- VRAGEN: Formuleer alle deelvragen zodat ze expliciet voortbouwen op de casus (verwijs waar passend naar getallen/voorwaarde(n) uit de casus).`
        : `\n- GEEN casus opnemen. Zorg dat content.cases leeg is.`
      const adaptTxt = cfg.adaptivity === 'easier'
        ? `\n- ADAPTIVITEIT (Makkelijker): gebruik eenvoudigere bron, directere vragen (focus reproductie/toepassing).`
        : cfg.adaptivity === 'harder'
        ? `\n- ADAPTIVITEIT (Moeilijker): gebruik complexere bron(nen), vragen met synthese/evaluatie en verbanden buiten de bron.`
        : ''
      return `
  EXAMENVRAAG INSTRUCTIES:
  - Genereer één samenhangende examenopdracht in strikt geldige JSON volgens het ExamQuestionsContent schema
  - Oplopende cognitieve complexiteit (RTTI): reproductie → toepassing → inzicht
  - Totaal deelvragen: ${tq} (verdeling: R=${dist.reproduction}, T=${dist.application}, I=${dist.insight})
  - Per deelvraag: \n  - \"id\" (a,b,c,...)\n  - \"type\": \"multiple-choice\" of \"open\"\n  - \"prompt\" (duidelijk en eenduidig)\n  - \"rttiLevel\" en \"difficulty\" (easy|medium|hard)\n  - punten (\"points\")\n  - modelAnswer (voor open) of explanation (voor mcq)\n  - correctIndex en options (voor mcq)${casesTxt}
  - Kritisch: De casustekst is een verhalende beschrijving (geen vraag) en staat als PLAINE STRING in \"content.cases[0].text\" (geen object/array/markdown).\n- Gebruik geen geneste objecten voor de casus; enkel een string in \"text\".
  - Gebruik het onderwijsniveau en onderwerp uit de context.${adaptTxt}

  STRIKTE ACTIVITEIT STRUCTUUR:
  - Antwoord ALLEEN met het activities-array (zoals in de hoofdprompt).
  - Maak EXACT 1 activity:
  {
    "id": "any-id",
    "type": "exam-questions",          // exact deze string
    "title": "Examenvragen",
    "description": "Samengestelde examenopdracht",
    "content": { "meta": { ... }, "questions": [...], "cases": ${includeCases ? '[...]' : '[]'} }
  }
      `;

    default:
      return `
ALGEMENE INSTRUCTIES:
- Maak de activiteit interactief en engaging
- Pas de content aan op het onderwijsniveau
- Gebruik duidelijke, bondige instructies`;
  }
}

export interface GenerationRequest {
  content: string;
  activityTypes: string[];
  teacherName: string;
  schoolName?: string;
  difficulty: 'easy' | 'medium' | 'hard';
  colorTheme: string;
  educationLevel?: EducationLevel; // 🆕 Added education level support
  activityConfigs?: { [activityId: string]: any }; // 🆕 Added activity-specific configurations
  preferredModel?: string; // 🆕 Allow specifying preferred AI model
}

export interface GeneratedActivity {
  id: string;
  type: string;
  title: string;
  description: string;
  content: any; // Activity-specific content structure
  estimatedDuration: number;
}

export interface GenerationResult {
  activities: GeneratedActivity[];
  metadata: {
    sourceContent: string;
    teacherName: string;
    schoolName?: string;
    difficulty: string;
    colorTheme: string;
    createdAt: string;
  };
}

// --- Exam feedback & chat helpers (simplified MVP) ---
export interface ExamFeedbackRequest {
  questionPrompt: string
  markingGuide?: string
  maxPoints?: number
  studentAnswer: string
  questionType?: 'multiple-choice' | 'open'
  wasCorrect?: boolean
}

export interface ExamFeedbackResponse {
  analysis: string
  points?: number
}

export async function getExamFeedback(req: ExamFeedbackRequest): Promise<ExamFeedbackResponse> {
  const sys = `Je bent een ervaren AI-examinator én didactisch coach. Beoordeel het antwoord van een leerling strikt tegen het correctievoorschrift en geef concrete, beknopte feedback.

Vereisten feedback:
- Schrijf in helder Nederlands (B1), korte alinea's en bullets waar passend.
- Toon altijd als afsluiting: "Punten: X/Y" wanneer max_punten beschikbaar is.
- Als questionType = "multiple-choice" en wasCorrect = true: géén sectie 'Wat mist/kan beter' en géén 'Verbeteradvies'. Geef alleen een korte bevestiging waarom het goed is, eventueel met 1 verdiepende contextzin.
- Als jouw beoordeling leidt tot maximale score (X = Y), ongeacht vraagtype: idem, géén 'Wat mist/kan beter' en géén 'Verbeteradvies'.
- In alle andere gevallen:
  • Inhoudelijke analyse: wat klopt/ontbreekt, met verwijzing naar criteria
  • Verbeteradvies: 2–4 concrete tips of voorbeeldzinnen
  • Optioneel: waarom het foute antwoord plausibel lijkt en hoe dit te voorkomen
  `
  const user = {
    deel_vraag: req.questionPrompt,
    correctievoorschrift: req.markingGuide || '',
    max_punten: req.maxPoints || null,
    antwoord_leerling: req.studentAnswer,
    questionType: req.questionType || null,
    wasCorrect: typeof req.wasCorrect === 'boolean' ? req.wasCorrect : null,
    instructie: 'Hanteer bovenstaande regels strikt; sluit af met "Punten: X/Y" indien max_punten bekend is.'
  }

  const completion = await retryWithTimeout(() => openrouter.chat.completions.create({
    model: MODEL,
    messages: [
      { role: 'system', content: sys },
      { role: 'user', content: JSON.stringify(user) }
    ],
    temperature: 0.2
  }), 'exam-feedback')

  const text = completion.choices?.[0]?.message?.content || ''
  // Verbeterde punten-extractie: ondersteun "Punten: X/Y" en generieke varianten
  let points: number | undefined
  const puntenPair = text.match(/Punten:\s*(\d+)\s*\/\s*(\d+)/i)
  if (puntenPair) {
    points = parseInt(puntenPair[1])
  } else {
    const genericPair = text.match(/(\d+)\s*\/\s*(\d+)/)
    if (genericPair) {
      points = parseInt(genericPair[1])
    } else {
      const wordMatch = text.match(/(\d+)\s*(?:punt|punten)/i)
      points = wordMatch ? parseInt(wordMatch[1]) : undefined
    }
  }
  return { analysis: text, points }
}

export async function chatWithExamTutor(systemContext: string, userMessage: string): Promise<string> {
  const completion = await retryWithTimeout(() => openrouter.chat.completions.create({
    model: MODEL,
    messages: [
      { role: 'system', content: systemContext },
      { role: 'user', content: userMessage }
    ],
    temperature: 0.5
  }), 'exam-tutor')
  return completion.choices?.[0]?.message?.content || ''
}

// 🤖 AI-DOCENT CHAT (stateless, vriendelijk, NL)
export async function chatWithAIDocent(systemPrompt: string, userMessage: string, temperature: number = 0.4): Promise<string> {
  const completion = await retryWithTimeout(() => openrouter.chat.completions.create({
    model: MODEL,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userMessage }
    ],
    temperature
  }), 'ai-docent')
  return completion.choices?.[0]?.message?.content || ''
}

// Variant met conversatiegeschiedenis (laatste N berichten)
export async function chatWithAIDocentWithHistory(
  systemPrompt: string,
  history: Array<{ role: 'user' | 'assistant'; content: string }>,
  temperature: number = 0.4,
  maxHistoryItems: number = 10
): Promise<string> {
  const trimmed = Array.isArray(history) ? history.slice(-Math.max(1, maxHistoryItems)) : []
  const messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [
    { role: 'system', content: systemPrompt },
    ...trimmed.map(m => ({ role: m.role, content: m.content }))
  ]
  const completion = await retryWithTimeout(() => openrouter.chat.completions.create({
    model: MODEL,
    messages,
    temperature
  }), 'ai-docent')
  return completion.choices?.[0]?.message?.content || ''
}

/**
 * Generate a single narrative exam case paragraph as JSON { caseText, title? }
 */
export async function generateExamCaseNarrative(args: {
  topic: string
  sourceContent?: string
  educationLevel?: EducationLevel
  preferredModel?: string
  caseMinWords?: number
  caseMaxWords?: number
  requiredKeywords?: string[]
}): Promise<{ caseText: string; title?: string }> {
  const model = args.preferredModel || MODEL
  const minW = Math.max(80, args.caseMinWords ?? 120)
  const maxW = Math.max(minW + 20, args.caseMaxWords ?? 180)

  const system = `Je bent een onderwijskundige auteur. Genereer ALLEEN JSON.`
  const kws = (args.requiredKeywords || []).slice(0, 12)
  const mustCount = Math.min(3, Math.max(0, kws.length))
  const kwSection = kws.length > 0
    ? `\nSLEUTELTERMEN (gebruik minimaal ${mustCount} in de casus, exact of natuurlijk verwerkt): ${kws.join(', ')}`
    : ''
  const user = `CONTEXT:
TOPIC: ${args.topic}
SOURCE (kan leeg zijn): ${args.sourceContent || ''}

OPDRACHT:
- Schrijf 1 verhalende casus-paragraaf (geen vragen, geen bulletpoints/markdown) in het Nederlands.
- Lengte: ${minW}-${maxW} woorden, 1 alinea (plain text).
- Voeg minimaal 3 concrete details toe (bijv. rol/namen, meetwaarde(n), tijd/locatie of beperking).
- Pas aan op onderwijsniveau: ${formatEducationLevelPromptForAI(args.educationLevel)}
${kwSection}

JSON-ANTWOORD FORMAAT:
{ "caseText": "...", "title": "Korte titel" }
`

  const completion = await retryWithTimeout(() => openrouter.chat.completions.create({
    model,
    messages: [
      { role: 'system', content: system },
      { role: 'user', content: user }
    ],
    temperature: 0.3,
    max_tokens: 1200
  }), 'generate-exam-case')

  const content = completion.choices?.[0]?.message?.content || '{}'
  const parsed = parseAIResponse(content)
  const caseText = String(parsed?.caseText || '')
  const title = parsed?.title ? String(parsed.title) : undefined
  return { caseText, title }
}

/**
 * Generate exam questions strictly tied to a given case
 */
export async function generateExamQuestionsFromCase(args: {
  caseText: string
  topic?: string
  sourceContent?: string
  distribution: { reproduction: number; application: number; insight: number }
  allowedDifficulties?: Array<'easy'|'medium'|'hard'>
  totalQuestions?: number
  educationLevel?: EducationLevel
  preferredModel?: string
  requiredKeywords?: string[]
}): Promise<{ questions: any[] }> {
  const model = args.preferredModel || MODEL
  const total = args.totalQuestions ?? (args.distribution.reproduction + args.distribution.application + args.distribution.insight)
  const diffs = (args.allowedDifficulties && args.allowedDifficulties.length > 0) ? args.allowedDifficulties.join(',') : 'easy,medium,hard'

  const system = `Je bent een toetsontwikkelaar. Antwoord ALLEEN met JSON.`
  const kws = (args.requiredKeywords || []).slice(0, 12)
  const mustPerQ = Math.min(1, kws.length)
  const kwSection = kws.length > 0
    ? `\nSLEUTELTERMEN (verwerk per vraag minimaal ${mustPerQ} term): ${kws.join(', ')}`
    : ''
  const user = `CASUS:
${args.caseText}

CONTEXT:
TOPIC: ${args.topic || ''}
SOURCE (kan leeg zijn): ${args.sourceContent || ''}

OPDRACHT:
- Maak ${total} deelvragen die expliciet naar de casus verwijzen (noem of impliceer minstens één concreet casusdetail per vraag).
- Verdeling RTTI: R=${args.distribution.reproduction}, T=${args.distribution.application}, I=${args.distribution.insight}
- Toegestane difficulty: ${diffs}
- Voor MC: 4 opties, één correct, geef correctIndex en een korte explanation.
- Voor Open: modelAnswer verplicht.
- Alle vragen in het Nederlands en passend bij onderwijsniveau: ${formatEducationLevelPromptForAI(args.educationLevel)}
${kwSection}

JSON-ANTWOORD FORMAAT:
{ "questions": [
  { "id": "a", "type": "multiple-choice"|"open", "prompt": "...", "rttiLevel": "reproduction"|"application"|"insight", "difficulty": "easy"|"medium"|"hard", "points": 1,
    // MC fields
    "options": ["A","B","C","D"], "correctIndex": 1, "explanation": "...",
    // Open fields
    "modelAnswer": "..."
  }
]}
`

  const completion = await retryWithTimeout(() => openrouter.chat.completions.create({
    model,
    messages: [
      { role: 'system', content: system },
      { role: 'user', content: user }
    ],
    temperature: 0.35,
    max_tokens: 2500
  }), 'generate-exam-questions-from-case')

  const content = completion.choices?.[0]?.message?.content || '{}'
  const parsed = parseAIResponse(content)
  const questions = Array.isArray(parsed?.questions) ? parsed.questions : []
  return { questions }
}

/**
 * Robust JSON parser that handles markdown code blocks and various formats
 */
function parseAIResponse(response: string): any {
  try {
    // First try: direct JSON parse
    return JSON.parse(response);
  } catch (error) {
    // Second try: strip markdown code blocks
    const cleanedResponse = response
      .replace(/^```json\s*/gim, '') // Remove opening ```json (global, multiline)
      .replace(/^```\s*/gim, '')     // Remove opening ``` (global, multiline) 
      .replace(/\s*```$/gim, '')     // Remove closing ``` (global, multiline)
      .replace(/```/g, '')           // Remove any remaining backticks
      .trim();
    
    try {
      return JSON.parse(cleanedResponse);
    } catch (error2) {
      // Third try: extract JSON from text
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        try {
          return JSON.parse(jsonMatch[0]);
        } catch (error3) {
          // If all else fails, throw descriptive error
          throw new Error(`Kon geen geldige JSON vinden in AI response. Response begint met: ${response.substring(0, 100)}...`);
        }
      } else {
        throw new Error(`Geen JSON structuur gevonden in AI response: ${response.substring(0, 200)}...`);
      }
    }
  }
}

/**
 * Generate AI-powered learning activities based on input content
 */
export async function generateLearningContent(
  request: GenerationRequest
): Promise<GenerationResult> {
  try {
    // 🎯 Import activity registry for consistent descriptions
    const { getActivityById } = await import('./activities/registry');
    
    // 🎯 Build enhanced system prompt with education level instructions
    const educationLevelPrompt = formatEducationLevelPromptForAI(request.educationLevel)
    
    // 🎯 Build activity descriptions from registry
    const activityDescriptions = request.activityTypes.map(type => {
      const definition = getActivityById(type);
      return definition ? `${definition.name}: ${definition.description}` : `${type}: Gebruik de AI om een beschrijving te genereren`;
    }).join('\n');
    
      const systemPrompt = `Je bent een AI-assistent die interactieve leeromgevingen creëert voor docenten.

KRITIEKE JSON INSTRUCTIES:
- Antwoord ALLEEN met pure JSON, geen markdown, geen uitleg
- Gebruik dubbele quotes voor alle strings
- Geen trailing commas
- Geen comments in JSON

EDUCATIEVE INSTRUCTIES:
- Genereer content in het Nederlands
- Moeilijkheidsgraad: ${request.difficulty}
- Maak activiteiten educatief en engaging

MOEILIJKHEIDSGRADEN:
- easy: Basis concepten, herkenning, makkelijke vragen
- medium: Toepassing, analyse, meerkeuzevragen
- hard: Synthese, evaluatie, complexe opdrachten

${educationLevelPrompt}

ACTIVITEIT BESCHRIJVINGEN (gebruik deze exact):
${activityDescriptions}

VERPLICHTE JSON STRUCTUUR:
{
  "activities": [
    {
      "id": "activiteit-1",
      "type": "theory", 
      "title": "Titel van de activiteit",
      "description": "Gebruik EXACT de beschrijving uit de activiteit definities hierboven",
      "content": {
        "text": "Hoofdinhoud van de activiteit",
        "examples": ["Voorbeeld 1", "Voorbeeld 2"],
        "keyPoints": ["Belangrijk punt 1", "Belangrijk punt 2"]
      },
      "estimatedDuration": 15
    }
  ]
}

ANTWOORD ALLEEN MET JSON, NIETS ANDERS.`;
    
    console.log(`🎓 Education level for activities:`, request.educationLevel || 'geen specifiek niveau');

    // 🆕 Generate enhanced prompts with activity-specific instructions
    const activityInstructions = request.activityTypes.map(activityType => {
      const config = request.activityConfigs?.[activityType];
      return generateActivitySpecificPrompt(activityType, config);
    }).join('\n\n');

      const userPrompt = `
CONTENT: ${request.content}

GEVRAAGDE ACTIVITEITEN: ${request.activityTypes.join(', ')}

PERSONALISATIE:
- Docent: ${request.teacherName}
- School: ${request.schoolName || 'Niet opgegeven'}
- Moeilijkheidsgraad: ${request.difficulty}

${activityInstructions}

Genereer ${request.activityTypes.length} activiteiten op basis van de gegeven content.
`;

    // Use preferred model if specified, otherwise try primary model first, fallback if it fails
    let completion;
    const primaryModel = request.preferredModel || MODEL;
    const fallbackModel = request.preferredModel ? MODEL : FALLBACK_MODEL;
    
    try {
      console.log(`Trying primary model: ${primaryModel}${request.preferredModel ? ' (preferred)' : ''}`);
      completion = await retryWithTimeout(
        () => openrouter.chat.completions.create({
          model: primaryModel,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt }
          ],
          temperature: 0.3, // Lower temperature for more consistent JSON
          max_tokens: 4000,
        }),
        `Primary Model (${primaryModel})`
      );
    } catch (primaryError) {
      console.warn(`Primary model failed, trying fallback: ${fallbackModel}`, primaryError);
      completion = await retryWithTimeout(
        () => openrouter.chat.completions.create({
          model: fallbackModel,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt }
          ],
          temperature: 0.3,
          max_tokens: 4000,
        }),
        `Fallback Model (${fallbackModel})`
      );
    }

    const response = completion.choices[0].message.content;
    if (!response) {
      throw new Error('Geen response ontvangen van AI');
    }

    // Parse JSON response with robust parser
    console.log('Raw AI Response:', response.substring(0, 500));
    const parsedResponse = parseAIResponse(response);
    
    // Validate response structure
    if (!parsedResponse || !parsedResponse.activities || !Array.isArray(parsedResponse.activities)) {
      throw new Error('AI response heeft geen geldige activities array');
    }

    if (parsedResponse.activities.length === 0) {
      throw new Error('AI heeft geen activiteiten gegenereerd');
    }

    // Validate each activity has required fields
    for (const activity of parsedResponse.activities) {
      if (!activity.id || !activity.type || !activity.title || !activity.content) {
        throw new Error(`Activiteit mist verplichte velden: ${JSON.stringify(activity)}`);
      }
    }
    
    // Create result with metadata
    const result: GenerationResult = {
      activities: parsedResponse.activities,
      metadata: {
        sourceContent: request.content,
        teacherName: request.teacherName,
        schoolName: request.schoolName,
        difficulty: request.difficulty,
        colorTheme: request.colorTheme,
        createdAt: new Date().toISOString(),
      }
    };

    return result;

  } catch (error) {
    console.error('Error generating content:', error);
    throw new Error(`Fout bij het genereren van content: ${error instanceof Error ? error.message : 'Onbekende fout'}`);
  }
} 