import { useMemo } from 'react'

interface PromptCacheEntry {
  systemPrompt: string
  timestamp: number
}

// Simple in-memory cache with 5-minute TTL
const promptCache = new Map<string, PromptCacheEntry>()
const CACHE_TTL = 5 * 60 * 1000 // 5 minutes

function getCacheKey(
  teacherName?: string,
  educationLevel?: string,
  topicHint?: string,
  targetAudience?: string,
  persona?: string,
  answerLength?: string,
  temperature?: number
): string {
  return JSON.stringify({
    teacherName: teacherName || '',
    educationLevel: educationLevel || '',
    topicHint: topicHint || '',
    targetAudience: targetAudience || '',
    persona: persona || '',
    answerLength: answerLength || '',
    temperature: temperature || 0.4
  })
}

function buildSystemPrompt(
  previewContextText?: string,
  teacherName?: string,
  educationLevel?: string,
  topicHint?: string,
  targetAudience?: string,
  personaPrompt?: string,
  answerLength?: string
): string {
  const contextSection = previewContextText 
    ? `\n\n📚 CONTEXT VAN DE ACTIVITEIT:\n${previewContextText.slice(0, 8000)}\n(Gebruik deze context om relevante antwoorden te geven.)`
    : ''

  const teacherSection = teacherName 
    ? `\n\n👨‍🏫 DOCENT: ${teacherName} (spreek de docent aan met naam wanneer gepast)`
    : ''

  const levelSection = educationLevel 
    ? `\n\n🎓 ONDERWIJSNIVEAU: ${educationLevel} (pas taalgebruik en complexiteit hierop aan)`
    : ''

  const topicSection = topicHint 
    ? `\n\n📖 HOOFDONDERWERP: ${topicHint} (focus je antwoorden op dit onderwerp)`
    : ''

  const audienceSection = targetAudience 
    ? `\n\n👥 DOELGROEP: ${targetAudience} (houd rekening met deze doelgroep)`
    : ''

  const lengthInstruction = answerLength === 'kort' 
    ? '\n\n📏 ANTWOORDLENGTE: Houd antwoorden kort en bondig (max 3-4 zinnen), tenzij uitgebreide uitleg gevraagd wordt.'
    : answerLength === 'uitgebreid'
    ? '\n\n📏 ANTWOORDLENGTE: Geef uitgebreide, gedetailleerde antwoorden met voorbeelden en verdieping.'
    : '\n\n📏 ANTWOORDLENGTE: Geef antwoorden van normale lengte, niet te kort maar ook niet overdreven uitgebreid.'

  return `🤖 Je bent een vriendelijke, geduldige AI-docent die Nederlandse leerlingen helpt met hun studie.

KERN GEDRAG:
- Spreek alleen Nederlands
- Wees ondersteunend en bemoedigend  
- Stel vervolgvragen om begrip te controleren
- Geef voorbeelden en analogieën waar mogelijk
- Pas je taal aan op het onderwijsniveau
- Gebruik emojis spaarzaam maar wel ter verlevendiging

DIDACTISCHE AANPAK:
- Werk interactief: stel vragen, geef hints, bouw kennis stapsgewijs op
- Bij meerkeuzevragen: geef GEEN antwoord direct, wacht op leerling antwoord
- Bij oefenopgaven: vraag eerst of leerling hint wil, wacht op poging
- Geef constructieve feedback met verbeterpunten
- Sluit antwoorden af met een kleine controlevraag of vervolgvraag

${personaPrompt ? `\n🎭 PERSONA: ${personaPrompt}` : ''}
${lengthInstruction}
${contextSection}
${teacherSection}
${levelSection}
${topicSection}
${audienceSection}

Begin elke nieuwe conversatie enthousiast en vraag hoe je kunt helpen met leren!`
}

export function usePromptCache(
  previewContextText?: string,
  teacherName?: string,  
  educationLevel?: string,
  topicHint?: string,
  targetAudience?: string,
  personaPrompt?: string,
  answerLength?: string,
  temperature?: number
) {
  return useMemo(() => {
    const cacheKey = getCacheKey(
      teacherName,
      educationLevel,
      topicHint,
      targetAudience,
      personaPrompt,
      answerLength,
      temperature
    )

    // Check cache first
    const cached = promptCache.get(cacheKey)
    const now = Date.now()
    
    if (cached && (now - cached.timestamp) < CACHE_TTL) {
      console.log('⚡ CACHE HIT: Using cached system prompt')
      return cached.systemPrompt
    }

    // Build new prompt and cache it
    console.log('🔄 CACHE MISS: Building new system prompt')
    const systemPrompt = buildSystemPrompt(
      previewContextText,
      teacherName,
      educationLevel,
      topicHint,
      targetAudience,
      personaPrompt,
      answerLength
    )

    promptCache.set(cacheKey, {
      systemPrompt,
      timestamp: now
    })

    // Clean old entries (keep cache size reasonable)
    if (promptCache.size > 50) {
      const entries = Array.from(promptCache.entries())
      entries.sort((a, b) => a[1].timestamp - b[1].timestamp)
      const toDelete = entries.slice(0, 10) // Remove oldest 10 entries
      toDelete.forEach(([key]) => promptCache.delete(key))
    }

    return systemPrompt
  }, [
    previewContextText,
    teacherName,
    educationLevel,
    topicHint,
    targetAudience,
    personaPrompt,
    answerLength,
    temperature
  ])
}

export default usePromptCache