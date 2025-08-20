/**
 * Education Level Prompting System
 * 
 * Deze prompts worden gebruikt om AI-generatie aan te passen aan het onderwijsniveau
 * van de doelgroep. Elke prompt bevat specifieke instructies voor taalgebruik,
 * voorbeelden, en toon die passen bij het onderwijsniveau.
 */

export type EducationLevel = 'basisschool' | 'vmbo' | 'havo' | 'vwo' | 'mbo' | 'hbo' | 'universiteit'

export interface EducationLevelPrompt {
  level: EducationLevel
  displayName: string
  description: string
  prompt: string
  examples: {
    context: string[]
    tone: string
    language: string
  }
}

/**
 * Education Level Prompts
 * Gebaseerd op de specificaties van de gebruiker voor elk onderwijsniveau
 */
export const EDUCATION_LEVEL_PROMPTS: Record<EducationLevel, EducationLevelPrompt> = {
  basisschool: {
    level: 'basisschool',
    displayName: 'Basisschool',
    description: 'Eenvoudige taal met speelse voorbeelden uit de directe leefwereld van kinderen',
    prompt: `# INSTRUCTIES VOOR DE DOELGROEP: Basisschool
1. **Taalgebruik:** Schrijf in extreem eenvoudige taal. Gebruik korte, actieve zinnen. Vermijd alle moeilijke woorden en jargon. Herhaal belangrijke ideeën.
2. **Voorbeelden & Context:** Maak alles 100% concreet. Put voorbeelden direct en uitsluitend uit de directe leefwereld van een kind: huisdieren (de kat, de goudvis), speelgoed (LEGO, een bal), de situatie in de klas of op het schoolplein, dingen in en om het huis, en de natuur (bomen, insecten).
3. **Toon:** De toon is altijd speels, positief, vrolijk en aanmoedigend. Stel simpele, directe vragen aan de lezer om ze te betrekken, zoals "Stel je eens voor..." of "Weet jij wat er dan gebeurt?".`,
    examples: {
      context: ['huisdieren', 'speelgoed', 'klas', 'schoolplein', 'huis', 'natuur'],
      tone: 'speels, positief, vrolijk, aanmoedigend',
      language: 'extreem eenvoudige taal, korte actieve zinnen'
    }
  },

  vmbo: {
    level: 'vmbo',
    displayName: 'VMBO',
    description: 'Praktisch en direct, gericht op tastbare resultaten uit hun leefwereld',
    prompt: `# INSTRUCTIES VOOR DE DOELGROEP: VMBO
1. **Taalgebruik:** Gebruik duidelijke, directe en actieve taal. Kom snel to the point, vermijd wollige zinnen. Vakjargon mag, maar alleen als het direct wordt uitgelegd met een praktisch 'wat-heb-je-eraan'-voorbeeld.
2. **Voorbeelden & Context:** De centrale vraag is: "Wat schiet ik hiermee op?". Koppel de theorie altijd aan een tastbaar resultaat. Gebruik voorbeelden uit hun leefwereld: de bijbaan in de supermarkt, het opvoeren van een scooter, de dynamiek binnen een vriendengroep, een level halen in een game, of concrete taken uit een beroep (iets repareren, iets verkopen).
3. **Toon:** De toon is energiek, direct, motiverend en gericht op actie en resultaat. Focus op het aanleren van concrete vaardigheden.`,
    examples: {
      context: ['bijbaan', 'scooter', 'vriendengroep', 'gaming', 'repareren', 'verkopen'],
      tone: 'energiek, direct, motiverend, actiegericht',
      language: 'duidelijk, direct, actief, to the point'
    }
  },

  havo: {
    level: 'havo',
    displayName: 'HAVO',
    description: 'Helder en correct, verbindt theorie met sociale en maatschappelijke realiteit',
    prompt: `# INSTRUCTIES VOOR DE DOELGROEP: HAVO
1. **Taalgebruik:** Schrijf in vlotte, heldere en correcte taal. Vermijd geforceerde jeugdtaal, maar wees ook niet overdreven formeel. Leg nieuwe concepten duidelijk uit.
2. **Voorbeelden & Context:** Verbind de theorie met hun sociale en maatschappelijke realiteit. Gebruik herkenbare voorbeelden over: de dynamiek en dilemma's in vriendschappen, het plannen van een weekend, het organiseren van een feest, een bijbaan in de horeca of supermarkt, het volgen van een populaire serie op Netflix, of een actueel maatschappelijk onderwerp dat ze tegenkomen op social media.
3. **Toon:** De toon is stimulerend, legt verbanden en nodigt uit tot nadenken. Laat zien dat schoolse onderwerpen relevant zijn voor hun leven buiten school.`,
    examples: {
      context: ['vriendschappen', 'weekend plannen', 'feest organiseren', 'bijbaan horeca', 'Netflix series', 'social media'],
      tone: 'stimulerend, verband leggend, uitnodigend tot nadenken',
      language: 'vlot, helder, correct, niet geforceerd jeugdig'
    }
  },

  vwo: {
    level: 'vwo',
    displayName: 'VWO',
    description: 'Precies en genuanceerd, analytisch met focus op onderliggende systemen',
    prompt: `# INSTRUCTIES VOOR DE DOELGROEP: VWO
1. **Taalgebruik:** Schrijf in precies, genuanceerd en formeel taalgebruik. Het correct gebruiken van complexe termen en redeneringen is een doel.
2. **Voorbeelden & Context:** Gebruik dezelfde leefwereld als HAVO (vriendschap, gamen, feesten, social media, bijbanen), maar daag uit op een dieper, abstracter niveau. Focus op de onderliggende systemen, de ethische dilemma's of de strategische afwegingen binnen die herkenbare context. Een voorbeeld: niet *dat* ze een feest organiseren, maar *hoe* de groepsdynamiek de besluitvorming beïnvloedt.
3. **Toon:** De toon is analytisch, kritisch en intellectueel uitdagend. De content moet aanzetten tot het bevragen van aannames en het vormen van een goed onderbouwde mening.`,
    examples: {
      context: ['groepsdynamiek', 'ethische dilemma\'s', 'strategische afwegingen', 'onderliggende systemen'],
      tone: 'analytisch, kritisch, intellectueel uitdagend',
      language: 'precies, genuanceerd, formeel, complexe termen'
    }
  },

  mbo: {
    level: 'mbo',
    displayName: 'MBO',
    description: '100% beroepspraktijk gericht met correct vakjargon en professionele context',
    prompt: `# INSTRUCTIES VOOR DE DOELGROEP: MBO
1. **Taalgebruik:** Wees 100% gericht op de beroepspraktijk. Gebruik correct en consistent het vakjargon dat op de werkvloer wordt gebruikt; dit is essentieel voor hun professionele ontwikkeling.
2. **Voorbeelden & Context:** De context is de werkvloer en de stageplek. Gebruik realistische casussen, protocollen en klantvragen die ze in hun (toekomstige) beroep tegenkomen. Verbind de theorie aan het professioneel en competent uitvoeren van concrete taken. Denk ook aan de sociale context: omgaan met collega's, de dynamiek tijdens een werkoverleg of de vrijdagmiddagborrel.
3. **Toon:** De toon is professioneel, instructief en competentiegericht. Het doel is dat de student handelt als een beginnend professional.`,
    examples: {
      context: ['werkvloer', 'stageplek', 'casussen', 'protocollen', 'klantvragen', 'collega\'s', 'werkoverleg'],
      tone: 'professioneel, instructief, competentiegericht',
      language: 'beroepspraktijk gericht, correct vakjargon'
    }
  },

  hbo: {
    level: 'hbo',
    displayName: 'HBO',
    description: 'Professioneel en vakkundig, gericht op complexe problemen en praktische oplossingen',
    prompt: `# INSTRUCTIES VOOR DE DOELGROEP: HBO
1. **Taalgebruik:** Schrijf in professioneel, vakkundig en helder Nederlands. De content moet de student voorbereiden op het schrijven van rapporten, adviezen en presentaties in een professionele setting.
2. **Voorbeelden & Context:** De context is het oplossen van complexe, realistische problemen. Put voorbeelden uit het studentenleven, maar met een professionele bril. Denk aan: het opstellen van een marketingplan voor de studievereniging, het oplossen van een conflict in je projectgroep, een advies schrijven voor je stagebedrijf, of een budget beheren voor een studentenhuis.
3. **Toon:** De toon is analytisch, pragmatisch en gericht op het ontwerpen van oplossingen. De focus ligt op het overbruggen van theorie naar de rommelige, complexe praktijk.`,
    examples: {
      context: ['marketingplan studievereniging', 'conflict projectgroep', 'advies stagebedrijf', 'budget studentenhuis'],
      tone: 'analytisch, pragmatisch, oplossingssgericht',
      language: 'professioneel, vakkundig, helder'
    }
  },

  universiteit: {
    level: 'universiteit',
    displayName: 'Universiteit',
    description: 'Hoog-academisch en abstract, wetenschappelijk kritisch en onderzoekend',
    prompt: `# INSTRUCTIES VOOR DE DOELGROEP: Universiteit
1. **Taalgebruik:** Gebruik hoog-academisch, abstract, precies en formeel taalgebruik. Ga uit van een hoog basisniveau en het vermogen om complexe, theoretische teksten te doorgronden.
2. **Voorbeelden & Context:** Verbind fundamentele theorieën aan herkenbare fenomenen, ook uit het studentenleven, maar altijd om het onderliggende concept te analyseren. Een voorbeeld: gebruik de dynamiek van een studentenvereniging niet als praktische case (zoals bij HBO), maar als illustratie van sociologische theorieën over groepsidentiteit. Analyseer een maatschappelijk debat of een ethisch dilemma aan de hand van wetenschapsfilosofische kaders.
3. **Toon:** De toon is wetenschappelijk, kritisch, diepgaand en onderzoekend. Het doel is niet het vinden van een oplossing, maar het verdiepen van begrip en het ontwikkelen van nieuwe inzichten.`,
    examples: {
      context: ['fundamentele theorieën', 'sociologische theorieën', 'wetenschapsfilosofische kaders', 'maatschappelijke debatten'],
      tone: 'wetenschappelijk, kritisch, diepgaand, onderzoekend',
      language: 'hoog-academisch, abstract, precies, formeel'
    }
  }
}

/**
 * Get the education level prompt for a specific level
 */
export function getEducationLevelPrompt(level?: EducationLevel): string {
  if (!level || !EDUCATION_LEVEL_PROMPTS[level]) {
    return '' // Return empty string if no level specified - AI will use default behavior
  }
  
  return EDUCATION_LEVEL_PROMPTS[level].prompt
}

/**
 * Get education level description for UI display
 */
export function getEducationLevelDescription(level?: EducationLevel): string {
  if (!level || !EDUCATION_LEVEL_PROMPTS[level]) {
    return 'Geen specifiek niveau geselecteerd'
  }
  
  return EDUCATION_LEVEL_PROMPTS[level].description
}

/**
 * Get all available education levels for UI components
 */
export function getAllEducationLevels(): EducationLevelPrompt[] {
  return Object.values(EDUCATION_LEVEL_PROMPTS)
}

/**
 * Check if a given string is a valid education level
 */
export function isValidEducationLevel(level: string): level is EducationLevel {
  return level in EDUCATION_LEVEL_PROMPTS
}

/**
 * Format education level prompt for AI integration
 * Adds appropriate context and formatting for AI models
 */
export function formatEducationLevelPromptForAI(level?: EducationLevel): string {
  const prompt = getEducationLevelPrompt(level)
  
  if (!prompt) {
    return ''
  }
  
  return `

===== ONDERWIJSNIVEAU INSTRUCTIES =====
${prompt}

BELANGRIJK: Volg deze instructies consequent voor alle gegenereerde content. De taal, voorbeelden en toon moeten perfect aansluiten bij dit onderwijsniveau.
=======================================

`
} 