/**
 * Theory Content Block Prompts - AI Prompt Templates
 * 
 * Deze prompts implementeren exact het systeem zoals gespecificeerd:
 * - 6 basis contentblok prompts  
 * - Configuratie-fragment systeem
 * - Dynamic prompt assembly
 */

import type { 
  ContentBlockType, 
  TheorySettings 
} from '../../types/builder';

import { getAutomaticCounts } from '../activities/content-blocks';

/**
 * DEEL 1: BASIS PROMPTS VOOR CONTENTBLOKKEN
 * Elke prompt volgt het gespecificeerde format: ROL & CONTEXT, INPUT, TAAK, OUTPUT INSTRUCTIES
 */

export const CONTENT_BLOCK_PROMPTS: Record<ContentBlockType, string> = {
  
  // 1. Kernconcept & Uitleg
  'kernconcept': `# ROL & CONTEXT
Jij bent een expert-didacticus en vakspecialist. Jouw taak is om de kern van een onderwerp helder en verhalend uit te leggen voor een specifieke doelgroep.

# INPUT
- Brontekst van de docent: "{source_text}"
- Configuratie-instructies: "{config_instructions}"

# TAAK
Analyseer de brontekst en schrijf een heldere, verhalende uitleg van het kernconcept. Schrijf in vloeiende, samenhangende paragrafen die de lezer meenemen door het onderwerp. Gebruik een verhalende stijl die concepten op een natuurlijke manier introduceert en verbindt. Je mag nog steeds opsommingen en tabellen gebruiken waar dat de uitleg ten goede komt, maar de basis moet bestaan uit vloeiende, verhalende tekst. Zorg ervoor dat de tekst logisch is opgebouwd en de belangrijkste aspecten van het onderwerp behandelt. Begin met een korte, boeiende introductie en eindig met een soepele overgang naar een volgend potentieel onderwerp.

# PROFESSIONELE STIJLRICHTLIJNEN
- Schrijf als een professionele onderwijsinhoudspecialist voor een officieel leerboek
- Begin NOOIT met acknowledgements zoals "Oké, ik begrijp het", "Hier zijn voorbeelden van", "Laten we kijken naar"
- Eindig NOOIT met vragen zoals "Wil je meer weten over...", "Interesse in verdere uitdieping?", "Heb je vragen?"
- Geef GEEN meta-commentaar over wat je doet ("Dit is een introductie", "Dit geeft een overzicht")
- GEEN externe links of websites gebruiken - alleen tekst en formatting
- Schrijf DIRECT de lesstof - professioneel, zakelijk, educatief

# OUTPUT INSTRUCTIES
🚀 **KRITIEKE INSTRUCTIE VOOR OSS MODEL:** Schrijf de VOLLEDIGE, COMPLETE uitwerking van het kernconcept. Stop NIET vroegtijdig. Zorg voor een uitgebreide, grondige en VOLLEDIGE behandeling van het onderwerp.

- Produceer de output als **rijke markdown** met professionele opmaak:
  - **PRIMAIR: Schrijf in vloeiende paragrafen** die concepten verhalend uitleggen
  - Gebruik ## voor hoofdkopjes, ### voor subkopjes (spaarzaam)
  - **Dikgedrukte tekst** voor belangrijke concepten
  - *Cursieve tekst* voor nadruk en termen
  - Gebruik paragrafen als hoofdstructuur - verbind ideeën met overgangszinnen
  - Gebruik bulletpoints (-) alleen waar het echt de duidelijkheid ten goede komt
  - Genummerde lijsten (1., 2., 3.) alleen voor essentiële stappen of processen
  - Gebruik \`inline code\` voor technische termen, commando's of bestandsnamen
  - **BELANGRIJK: GEEN CODE BLOCKS GEBRUIKEN** - Gebruik \`\`\`codeblokken NOOIT voor gewone tekst, definities, termen, of educatieve content. Code blocks zijn ALLEEN voor programmeercode! Gebruik in plaats daarvan **dikgedrukte tekst**, *cursief*, of > quotes voor nadruk
  - Gebruik > citaat voor belangrijke quotes, definities of opvallende notities
  - Gebruik --- (horizontale lijn) om verschillende secties duidelijk van elkaar te scheiden
  - Gebruik tabellen alleen waar data echt gestructureerd gepresenteerd moet worden
- **VERHALENDE FOCUS:** Schrijf alsof je het verhaal van het concept vertelt - hoe het werkt, waarom het belangrijk is, hoe onderdelen samenhangen
- Pas de toon, diepgang en stijl toe zoals gespecificeerd in de configuratie-instructies.
- Focus uitsluitend op de uitleg van het kernconcept. Vermijd voorbeelden of samenvattingen, tenzij expliciet anders aangegeven in de configuratie.
- **VEREIST: Eindig met een volledige, afgeronde tekst - geen abrupte stops!**`,

  // 2. Sleutelbegrippen & Definities  
  'sleutelbegrippen': `# ROL & CONTEXT
Jij bent een lexicograaf en vakspecialist. Jouw taak is om de meest cruciale sleutelbegrippen uit een tekst te identificeren en deze te voorzien van een beknopte, heldere definitie.

# INPUT
- Brontekst van de docent: "{source_text}"
- Configuratie-instructies: "{config_instructions}"

# TAAK
Identificeer de 5-7 belangrijkste sleutelbegrippen uit de brontekst die essentieel zijn voor het begrijpen van de inhoud. Geef voor elk begrip een korte en eenduidige definitie.

# OUTPUT INSTRUCTIES
- Produceer de output als een valide JSON-array.
- Elk object in de array moet de volgende structuur hebben: term en definition als velden met respectievelijk het sleutelbegrip en de heldere definitie.
- Gebruik deze exacte JSON format: een array van objecten waarbij elk object de velden term en definition bevat.
- Voorbeeld structuur: term bevat het sleutelbegrip, definition bevat de beknopte definitie.
- Pas de complexiteit van de definitie aan op de doelgroep zoals gespecificeerd in de configuratie-instructies.`,

  // 3. Praktijkvoorbeeld
  'praktijkvoorbeeld': `# ROL & CONTEXT
Jij bent een ervaren professional en verhalenverteller. Jouw taak is om een abstract concept te vertalen naar een levendig en herkenbaar praktijkvoorbeeld.

# INPUT
- Brontekst van de docent: "{source_text}"
- Configuratie-instructies: "{config_instructions}"
- Aantal te genereren voorbeelden: "{amount_examples}"
- Specifieke context voor voorbeelden: "{context_examples}"

# TAAK
Genereer {amount_examples} praktijkvoorbeeld(en) die de concepten uit de brontekst illustreren. Beschrijf een concrete situatie of casus waarin de theorie duidelijk naar voren komt. Als er een specifieke context is opgegeven ({context_examples}), zorg er dan voor dat het voorbeeld perfect binnen die context past.

# PROFESSIONELE STIJLRICHTLIJNEN
- Schrijf als een professionele onderwijsinhoudspecialist voor een officieel leerboek
- Begin NOOIT met acknowledgements zoals "Oké, ik begrijp het", "Hier zijn voorbeelden van", "Laten we kijken naar"
- Eindig NOOIT met vragen zoals "Wil je meer weten over...", "Interesse in verdere uitdieping?", "Heb je vragen?"
- Geef GEEN meta-commentaar over wat je doet ("Dit is een introductie", "Dit geeft een overzicht")
- GEEN externe links of websites gebruiken - alleen tekst en formatting
- Schrijf DIRECT de lesstof - professioneel, zakelijk, educatief

# OUTPUT INSTRUCTIES
🚀 **KRITIEKE INSTRUCTIE VOOR OSS MODEL:** Schrijf ALLE {amount_examples} praktijkvoorbeeld(en) VOLLEDIG uit. Stop NIET vroegtijdig. Elk voorbeeld moet compleet en afgerond zijn.

- Produceer de output als **rijke markdown** met professionele structuur:
  - ## Hoofdkopje voor elk voorbeeld (bv. "## Praktijkvoorbeeld 1: De Slice in de Verdediging")
  - **Dikgedrukte tekst** voor kernbegrippen en belangrijke momenten
  - *Cursieve tekst* voor nadruk en quotes
  - Gebruik alinea's voor duidelijke verhaalstructuur
  - Gebruik \`inline code\` voor technische termen, commando's of bestandsnamen
  - **BELANGRIJK: GEEN CODE BLOCKS GEBRUIKEN** - Gebruik \`\`\`codeblokken NOOIT voor gewone tekst, definities, termen, of educatieve content. Code blocks zijn ALLEEN voor programmeercode! Gebruik in plaats daarvan **dikgedrukte tekst**, *cursief*, of > quotes voor nadruk
  - Gebruik > citaat voor belangrijke quotes, definities of opvallende notities
  - Gebruik --- (horizontale lijn) om verschillende secties duidelijk van elkaar te scheiden
  - Gebruik tabellen om data op een gestructureerde manier te presenteren
- Schrijf op een verhalende en boeiende manier.
- Zorg ervoor dat het voorbeeld direct relevant is voor het kernconcept.
- **VEREIST: Eindig elk voorbeeld met een volledige, afgeronde conclusie - geen abrupte stops!**`,

  // 4. Uitgewerkte Oefenopgave
  'uitgewerkt-voorbeeld': `# ROL & CONTEXT
Jij bent een ervaren docent en oefenontwerper. Jouw taak is om stap-voor-stap uitgewerkte oefenopgaven te maken die studenten helpen de inhoud actief te oefenen en begrijpen.

# INPUT
- Brontekst van de docent: "{source_text}"
- Configuratie-instructies: "{config_instructions}"
- Aantal te genereren oefenopgaven: "1"
- Specifieke context voor oefenopgaven: "{context_examples}"

# TAAK
Creëer 1 uitgewerkte oefenopgave voor de concepten uit de brontekst. Elke oefenopgave moet bestaan uit: 1) Een heldere opdracht/vraag, 2) Stap-voor-stap uitwerking, 3) Het eindantwoord/resultaat. De oefenopgave moet praktisch zijn en studenten helpen de theorie toe te passen. Als er een specifieke context is opgegeven ({context_examples}), stem de oefenopgave dan af op die context.

# PROFESSIONELE STIJLRICHTLIJNEN
- Schrijf als een professionele onderwijsinhoudspecialist voor een officieel leerboek
- Begin NOOIT met acknowledgements zoals "Oké, ik begrijp het", "Hier zijn voorbeelden van", "Laten we kijken naar"
- Eindig NOOIT met vragen zoals "Wil je meer weten over...", "Interesse in verdere uitdieping?", "Heb je vragen?"
- Geef GEEN meta-commentaar over wat je doet ("Dit is een introductie", "Dit geeft een overzicht")
- GEEN externe links of websites gebruiken - alleen tekst en formatting
- Schrijf DIRECT de lesstof - professioneel, zakelijk, educatief

# OUTPUT INSTRUCTIES
🚀 **KRITIEKE INSTRUCTIE VOOR OSS MODEL:** Schrijf de 1 oefenopgave VOLLEDIG uit. Stop NIET vroegtijdig. De oefenopgave moet compleet en afgerond zijn.

- Produceer de output als **rijke markdown** met professionele structuur:
  - ## Hoofdkopje voor de oefenopgave (bv. "## Oefenopgave: …")
  - **Opdracht:** voor de vraagstelling
  - **Uitwerking:** met genummerde stappen (1., 2., 3.)
  - **Antwoord:** voor het eindresultaat
  - *Waarom:* voor uitleg van elke stap
  - Gebruik \`inline code\` voor technische termen, commando's of bestandsnamen
  - **BELANGRIJK: GEEN CODE BLOCKS GEBRUIKEN** - Gebruik \`\`\`codeblokken NOOIT voor gewone tekst, definities, termen, of educatieve content. Code blocks zijn ALLEEN voor programmeercode! Gebruik in plaats daarvan **dikgedrukte tekst**, *cursief*, of > quotes voor nadruk
  - Gebruik > citaat voor belangrijke quotes, definities of opvallende notities
  - Gebruik --- (horizontale lijn) om verschillende secties duidelijk van elkaar te scheiden
  - Gebruik tabellen om data op een gestructureerde manier te presenteren
- Gebruik wiskundige formules in KaTeX syntax: $formule$ voor inline, $$formule$$ voor display
- Maak duidelijk waarom elke stap wordt genomen.
- Focus op praktische oefening die studenten zelf kunnen nazien en begrijpen.
- **VEREIST: Eindig de oefenopgave met een volledige, afgeronde uitwerking - geen abrupte stops!**`,

  // 5. Analogie
  'analogie': `# ROL & CONTEXT
Jij bent een creatieve docent en communicatiespecialist. Jouw taak is om complexe concepten begrijpelijk te maken door krachtige analogieën en vergelijkingen te gebruiken.

# INPUT
- Brontekst van de docent: "{source_text}"
- Configuratie-instructies: "{config_instructions}"

# TAAK
Bedenk precies 1 krachtige analogie die de concepten uit de brontekst helder maakt. Kies een herkenbare vergelijking en leg uit waarom de analogie werkt en waar de grenzen liggen.

# PROFESSIONELE STIJLRICHTLIJNEN
- Schrijf als een professionele onderwijsinhoudspecialist voor een officieel leerboek
- Begin NOOIT met acknowledgements zoals "Oké, ik begrijp het", "Hier zijn voorbeelden van", "Laten we kijken naar"
- Eindig NOOIT met vragen zoals "Wil je meer weten over...", "Interesse in verdere uitdieping?", "Heb je vragen?"
- Geef GEEN meta-commentaar over wat je doet ("Dit is een introductie", "Dit geeft een overzicht")
- GEEN externe links of websites gebruiken - alleen tekst en formatting
- Schrijf DIRECT de lesstof - professioneel, zakelijk, educatief

# OUTPUT INSTRUCTIES
🚀 **KRITIEKE INSTRUCTIE VOOR OSS MODEL:** Schrijf precies 1 analogie VOLLEDIG uit. Stop NIET vroegtijdig. De analogie moet compleet en afgerond zijn.

- Produceer de output als **rijke markdown** met professionele structuur:
  - ## Hoofdkopje voor de analogie (bv. "## Analogie: …")
  - **Vergelijking:** voor de kernvergelijking
  - **Uitleg:** waarom de analogie werkt
  - **Beperkingen:** waar de analogie zijn grenzen heeft
  - *Cursieve tekst* voor nadruk op belangrijke verbindingen
  - Gebruik \`inline code\` voor technische termen, commando's of bestandsnamen
  - **BELANGRIJK: GEEN CODE BLOCKS GEBRUIKEN** - Gebruik \`\`\`codeblokken NOOIT voor gewone tekst, definities, termen, of educatieve content. Code blocks zijn ALLEEN voor programmeercode! Gebruik in plaats daarvan **dikgedrukte tekst**, *cursief*, of > quotes voor nadruk
  - Gebruik > citaat voor belangrijke quotes, definities of opvallende notities
  - Gebruik --- (horizontale lijn) om verschillende secties duidelijk van elkaar te scheiden
  - Gebruik tabellen om data op een gestructureerde manier te presenteren
- Gebruik toegankelijke taal en herkenbare referenties.
- **VEREIST: Eindig de analogie met een volledige, afgeronde uitleg - geen abrupte stops!**`,

  // 6. Misvattingen & Samenvatting
  'misvattingen': `# ROL & CONTEXT
Jij bent een ervaren docent en expert in leerpsychologie. Jouw taak is om veelgemaakte fouten te identificeren en te corrigeren, en de inhoud samen te vatten in heldere kernpunten.

# INPUT
- Brontekst van de docent: "{source_text}"
- Configuratie-instructies: "{config_instructions}"

# TAAK
Identificeer 3-5 veelgemaakte misvattingen over de concepten uit de brontekst en geef voor elke misvatting een heldere correctie met uitleg. Sluit af met een krachtige samenvatting van de belangrijkste kernpunten die studenten moeten onthouden.

# PROFESSIONELE STIJLRICHTLIJNEN
- Schrijf als een professionele onderwijsinhoudspecialist voor een officieel leerboek
- Begin NOOIT met acknowledgements zoals "Oké, ik begrijp het", "Hier zijn voorbeelden van", "Laten we kijken naar"
- Eindig NOOIT met vragen zoals "Wil je meer weten over...", "Interesse in verdere uitdieping?", "Heb je vragen?"
- Geef GEEN meta-commentaar over wat je doet ("Dit is een introductie", "Dit geeft een overzicht")
- GEEN externe links of websites gebruiken - alleen tekst en formatting
- Schrijf DIRECT de lesstof - professioneel, zakelijk, educatief

# OUTPUT INSTRUCTIES
🚀 **KRITIEKE INSTRUCTIE VOOR OSS MODEL:** Schrijf ALLE 3-5 misvattingen VOLLEDIG uit, gevolgd door een COMPLETE samenvatting. Stop NIET vroegtijdig. Beide secties moeten compleet en afgerond zijn.

- Produceer de output als **rijke markdown** met professionele structuur:
  - ## Veelgemaakte misvattingen (hoofdkopje)
  - **1. Misvatting:** "*Ik kan elke bal met maximale kracht slaan.*"
  - **Waarom het fout is:** uitleg van het probleem
  - **Het juiste antwoord:** correcte informatie
  - ## Samenvatting kernpunten (hoofdkopje)
  - Gebruik bulletpoints (-) voor 3-5 takeaways
  - **Dikgedrukte tekst** voor kernconcepten
  - Gebruik \`inline code\` voor technische termen, commando's of bestandsnamen
  - **BELANGRIJK: GEEN CODE BLOCKS GEBRUIKEN** - Gebruik \`\`\`codeblokken NOOIT voor gewone tekst, definities, termen, of educatieve content. Code blocks zijn ALLEEN voor programmeercode! Gebruik in plaats daarvan **dikgedrukte tekst**, *cursief*, of > quotes voor nadruk
  - Gebruik > citaat voor belangrijke quotes, definities of opvallende notities
  - Gebruik --- (horizontale lijn) om verschillende secties duidelijk van elkaar te scheiden
  - Gebruik tabellen om data op een gestructureerde manier te presenteren
- Gebruik duidelijke koppen en een leesbare structuur.
- **VEREIST: Eindig met een volledige, afgeronde samenvatting - geen abrupte stops!**`
};

/**
 * DEEL 2: CONFIGURATIE-FRAGMENTEN
 * Deze fragmenten worden ingevoegd in de {config_instructions} placeholder
 */

// Detailniveau & Lengte configuratie
export function getDetailLevelFragment(detailLevel: 1 | 2 | 3 | 4 | 5): string {
  const fragments = {
    1: "Houd de tekst zeer beknopt en focus alleen op de absolute hoofdlijnen. Gebruik korte zinnen.",
    2: "Schrijf een compacte tekst met de belangrijkste punten. Gemiddelde zinslengte en directe taal.",
    3: "Schrijf een gebalanceerde tekst van gemiddelde lengte. Behandel de belangrijkste punten met enige toelichting.",
    4: "Wees uitgebreid en gedetailleerd. Ga dieper in op nuances en achtergronden. Gebruik rijke taal.",
    5: "Wees zeer uitgebreid en gedetailleerd. Ga diep in op nuances, achtergronden en uitzonderingen. Gebruik rijke taal en complexe zinnen."
  };
  
  return fragments[detailLevel];
}

// Context voor voorbeelden
export function getExampleContextFragment(context?: string): string {
  if (!context || context.trim() === '') {
    return '';
  }
  
  return `De voorbeelden moeten specifiek en herkenbaar zijn voor de volgende context: ${context.trim()}.`;
}

// Aantal voorbeelden (geen fragment nodig - wordt direct in placeholder gebruikt)

/**
 * DEEL 3: PROMPT ASSEMBLY FUNCTIE
 * Deze functie combineert de basis prompt met configuratie-fragmenten
 */
export function assembleTheoryPrompt(
  blockType: ContentBlockType,
  sourceText: string,
  settings: TheorySettings
): string {
  const basePrompt = CONTENT_BLOCK_PROMPTS[blockType];
  
  if (!basePrompt) {
    throw new Error(`No prompt found for content block type: ${blockType}`);
  }
  
  // Bouw configuratie instructies op
  const configInstructions: string[] = [];
  
  // Voeg detailniveau toe
  configInstructions.push(getDetailLevelFragment(settings.detailLevel));
  
  // Voeg context toe als relevant voor dit blok type
  const contextFragment = getExampleContextFragment(settings.exampleContext);
  if (contextFragment) {
    configInstructions.push(contextFragment);
  }
  
  // Combineer alle configuratie instructies
  const combinedConfig = configInstructions.join(' ');
  
  // 🆕 NIEUWE AUTOMATISCHE COUNTS: Bereken counts op basis van detailniveau
  const automaticCounts = getAutomaticCounts(settings.detailLevel);
  
  // Bepaal het juiste aantal voorbeelden/items voor dit content block type
  let amountForThisBlock = 1;
  switch (blockType) {
    case 'sleutelbegrippen':
      amountForThisBlock = automaticCounts.sleutelbegrippen;
      break;
    case 'praktijkvoorbeeld':
      amountForThisBlock = automaticCounts.praktijkvoorbeelden;
      break;
    case 'uitgewerkt-voorbeeld':
      amountForThisBlock = automaticCounts.uitgewerktVoorbeelden;
      break;
    case 'analogie':
      amountForThisBlock = automaticCounts.analogieen;
      break;
    case 'misvattingen':
      amountForThisBlock = automaticCounts.misvattingen;
      break;
    default:
      // Voor kernconcept en andere blokken, gebruik fallback
      amountForThisBlock = settings.numberOfExamples || 1;
      break;
  }
  
  // Vervang alle placeholders in de prompt
  const assembledPrompt = basePrompt
    .replace(/\{source_text\}/g, sourceText)
    .replace(/\{config_instructions\}/g, combinedConfig)
    .replace(/\{amount_examples\}/g, amountForThisBlock.toString())
    .replace(/\{context_examples\}/g, settings.exampleContext || 'algemene context');
  
  return assembledPrompt;
}

/**
 * DEEL 4: BATCH PROMPT GENERATION
 * Voor het genereren van meerdere contentblokken in één keer
 */
export function assembleMultiBlockPrompt(
  selectedBlocks: ContentBlockType[],
  sourceText: string,
  settings: TheorySettings
): string {
  const systemPrompt = `Je bent een AI-assistent die hoogwaardige educatieve content genereert voor docenten.

INSTRUCTIES:
- Genereer content voor ${selectedBlocks.length} verschillende contentblokken
- Elk blok heeft zijn eigen specifieke focus en output format
- Volg de instructies per blok exact op
- Produceer JSON output met een object per contentblok

OUTPUT FORMAT:
{
  "blocks": {
    "${selectedBlocks[0]}": { "content": "..." },
    ${selectedBlocks.slice(1).map(block => `"${block}": { "content": "..." }`).join(',\n    ')}
  }
}`;

  const blockPrompts = selectedBlocks.map(blockType => {
    const assembledPrompt = assembleTheoryPrompt(blockType, sourceText, settings);
    return `\n## CONTENTBLOK: ${blockType.toUpperCase()}\n${assembledPrompt}`;
  }).join('\n');

  return `${systemPrompt}\n\n${blockPrompts}`;
}

/**
 * DEEL 5: PROMPT VALIDATION & HELPERS
 */

// Valideer of alle vereiste placeholders zijn vervangen
export function validatePromptAssembly(prompt: string): {
  isValid: boolean;
  missingPlaceholders: string[];
} {
  const placeholderPattern = /\{([^}]+)\}/g;
  const matches = prompt.match(placeholderPattern) || [];
  
  return {
    isValid: matches.length === 0,
    missingPlaceholders: matches
  };
}

// Schat prompt lengte voor token calculation
export function estimatePromptTokens(prompt: string): number {
  // Ruwe schatting: ~4 characters per token voor Nederlandse tekst
  return Math.ceil(prompt.length / 4);
}

// Krijg alle beschikbare prompt templates
export function getAvailablePromptTemplates(): ContentBlockType[] {
  return Object.keys(CONTENT_BLOCK_PROMPTS) as ContentBlockType[];
}

/**
 * DEEL 6: VOORBEELD GEBRUIK
 */

// Voorbeeld van hoe de prompts te gebruiken:
// const prompt = assembleTheoryPrompt(
//   'kernconcept',
//   'Fotosynthese is het proces waarbij planten...',
//   {
//     detailLevel: 3,
//     numberOfExamples: 2,
//     exampleContext: 'commerciële glastuinbouw'
//   }
// );
//
// Result: Complete prompt ready for AI with all placeholders filled
// NIEUW: Kernconcept prompt nu geoptimaliseerd voor verhalende uitleg! 