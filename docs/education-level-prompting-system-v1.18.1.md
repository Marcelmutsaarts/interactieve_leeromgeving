# Education Level Prompting System v1.18.1

**Versie**: 1.18.1  
**Datum**: 26 januari 2025  
**Status**: ✅ Actief & Getest

## 📋 **Overzicht**

Het Education Level Prompting System transformeert het onderwijsniveau selectie-element van een decoratief UI-element naar een krachtig AI-prompting systeem dat daadwerkelijk invloed heeft op de gegenereerde content. Het systeem past automatisch taalgebruik, voorbeelden, en toon aan op basis van het geselecteerde onderwijsniveau.

## 🎯 **Doelstellingen**

### **Voor**
- Onderwijsniveau selectie had geen echte impact op AI output
- Gebruikers zagen geen verschil tussen "Basisschool" en "Universiteit" content
- Decoratief element zonder functionaliteit

### **Na** 
- Dramatische verschillen in AI output per onderwijsniveau
- Automatische aanpassing van taalgebruik, voorbeelden en complexiteit
- Real-time impact op alle AI-gegenereerde content

## 🏗️ **Architectuur**

### **Core Components**

1. **Education Level Prompts Library** (`lib/prompts/education-level-prompts.ts`)
2. **Theory Content Integration** (`lib/openrouter-theory.ts`)  
3. **Other Activities Integration** (`lib/openrouter.ts`)
4. **API Data Flow** (`src/app/api/generate/route.ts`)
5. **UI Components** (`components/builder/steps/`)

### **Data Flow Diagram**
```
ContentInput (UI) 
    ↓ [educationLevel selectie]
FormData 
    ↓ [educationLevel in customization]
API Route (/api/generate)
    ↓ [educationLevel in GenerationRequest]
AI Integration (openrouter-theory.ts / openrouter.ts)
    ↓ [formatEducationLevelPromptForAI()]
Enhanced System Prompt
    ↓ [naar OpenRouter API]
AI Output (aangepast aan niveau)
```

## 📚 **Education Level Specifications**

### **1. Basisschool**
```
# INSTRUCTIES VOOR DE DOELGROEP: Basisschool
1. **Taalgebruik:** Schrijf in extreem eenvoudige taal. Gebruik korte, actieve zinnen. 
   Vermijd alle moeilijke woorden en jargon. Herhaal belangrijke ideeën.
2. **Voorbeelden & Context:** Maak alles 100% concreet. Put voorbeelden direct en 
   uitsluitend uit de directe leefwereld van een kind: huisdieren (de kat, de goudvis), 
   speelgoed (LEGO, een bal), de situatie in de klas of op het schoolplein, dingen in 
   en om het huis, en de natuur (bomen, insecten).
3. **Toon:** De toon is altijd speels, positief, vrolijk en aanmoedigend. Stel simpele, 
   directe vragen aan de lezer om ze te betrekken, zoals "Stel je eens voor..." of 
   "Weet jij wat er dan gebeurt?".
```

### **2. VMBO**
```
# INSTRUCTIES VOOR DE DOELGROEP: VMBO
1. **Taalgebruik:** Gebruik duidelijke, directe en actieve taal. Kom snel to the point, 
   vermijd wollige zinnen. Vakjargon mag, maar alleen als het direct wordt uitgelegd 
   met een praktisch 'wat-heb-je-eraan'-voorbeeld.
2. **Voorbeelden & Context:** De centrale vraag is: "Wat schiet ik hiermee op?". 
   Koppel de theorie altijd aan een tastbaar resultaat. Gebruik voorbeelden uit hun 
   leefwereld: de bijbaan in de supermarkt, het opvoeren van een scooter, de dynamiek 
   binnen een vriendengroep, een level halen in een game, of concrete taken uit een 
   beroep (iets repareren, iets verkopen).
3. **Toon:** De toon is energiek, direct, motiverend en gericht op actie en resultaat. 
   Focus op het aanleren van concrete vaardigheden.
```

### **3. HAVO**
```
# INSTRUCTIES VOOR DE DOELGROEP: HAVO
1. **Taalgebruik:** Schrijf in vlotte, heldere en correcte taal. Vermijd geforceerde 
   jeugdtaal, maar wees ook niet overdreven formeel. Leg nieuwe concepten duidelijk uit.
2. **Voorbeelden & Context:** Verbind de theorie met hun sociale en maatschappelijke 
   realiteit. Gebruik herkenbare voorbeelden over: de dynamiek en dilemma's in 
   vriendschappen, trends en ontwikkelingen op social media, actuele gebeurtenissen 
   en maatschappelijke vraagstukken, situaties rondom studie en studiekeuze, 
   interessante wetenschappelijke ontwikkelingen, reizen en andere culturen.
3. **Toon:** De toon is informatief, motiverend en respectvol. Behandel ze als 
   jonge volwassenen die in staat zijn tot dieper denken.
```

### **4. VWO**
```
# INSTRUCTIES VOOR DE DOELGROEP: VWO
1. **Taalgebruik:** Schrijf in correcte, rijke en genuanceerde taal. Gebruik een 
   gevarieerde woordenschat en complexere zinstructuren. Introduceer vakjargon 
   op een natuurlijke manier.
2. **Voorbeelden & Context:** Focus op abstracte concepten, verbindingen tussen 
   verschillende vakgebieden, filosofische vraagstukken, wetenschappelijke 
   doorbraken, complexe maatschappelijke thema's, historische parallellen, 
   ethische dilemma's en toekomstscenario's.
3. **Toon:** De toon is intellectueel uitdagend, analytisch en respectvol. 
   Moedig kritisch denken aan en presenteer verschillende perspectieven.
```

### **5. MBO**
```
# INSTRUCTIES VOOR DE DOELGROEP: MBO
1. **Taalgebruik:** Schrijf in heldere, professionele taal. Gebruik vakjargon waar 
   relevant, maar leg het altijd uit in de context van de praktijk.
2. **Voorbeelden & Context:** Alles moet praktijkgericht en beroepsrelevant zijn. 
   Focus op: concrete werkzaamheden en processen, tools en technieken die echt 
   gebruikt worden, case studies uit het werkveld, problemen die je in de praktijk 
   tegenkomt, vaardigheden die direct toepasbaar zijn.
3. **Toon:** De toon is praktisch, professioneel en hands-on. Focus op "hoe doe je 
   dit?" en "waarom is dit belangrijk voor je werk?".
```

### **6. HBO**  
```
# INSTRUCTIES VOOR DE DOELGROEP: HBO
1. **Taalgebruik:** Schrijf in professionele, academische taal. Gebruik vakjargon 
   correct en leg complexere concepten systematisch uit.
2. **Voorbeelden & Context:** Focus op toegepast onderzoek en professionele context. 
   Gebruik: case studies uit organisaties, onderzoeksresultaten en data-analyse, 
   best practices uit verschillende sectoren, innovatieve oplossingen voor 
   maatschappelijke uitdagingen, multidisciplinaire benaderingen.
3. **Toon:** De toon is professioneel, analytisch en evidence-based. Moedig 
   kritische evaluatie aan en focus op praktische toepasbaarheid van kennis.
```

### **7. Universiteit**
```
# INSTRUCTIES VOOR DE DOELGROEP: Universiteit  
1. **Taalgebruik:** Schrijf in wetenschappelijke, academische taal. Gebruik complexe 
   zinstructuren, vakjargon en theoretische concepten op hoog niveau.
2. **Voorbeelden & Context:** Focus op theoretische diepgang en wetenschappelijke 
   complexiteit. Gebruik: geavanceerde theorieën en modellen, recente onderzoeken 
   en publicaties, interdisciplinaire verbindingen, methodologische overwegingen, 
   filosofische en epistemologische vraagstukken.
3. **Toon:** De toon is wetenschappelijk, analytisch en intellectueel uitdagend. 
   Moedig origineel denken aan en presenteer complexe theoretische kaders.
```

## 🔧 **Implementatie Details**

### **1. Prompts Library** (`lib/prompts/education-level-prompts.ts`)

```typescript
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

// Helper functie voor AI integratie
export function formatEducationLevelPromptForAI(educationLevel?: EducationLevel): string
```

### **2. Theory Integration** (`lib/openrouter-theory.ts`)

```typescript
// Import education level prompts
import { 
  formatEducationLevelPromptForAI, 
  type EducationLevel 
} from './prompts/education-level-prompts';

// Enhanced system prompt building
const educationLevelPrompt = formatEducationLevelPromptForAI(context.educationLevel as EducationLevel)
const systemPrompt = `Je bent een expert AI assistent voor het genereren van educatieve content. Volg de instructies nauwkeurig op en produceer hoogwaardige, leerzame content.${educationLevelPrompt}`

// Logging voor debugging
console.log(`🎓 Education level for ${blockType}:`, context.educationLevel || 'geen specifiek niveau')
```

### **3. Other Activities Integration** (`lib/openrouter.ts`)

```typescript
export interface GenerationRequest {
  content: string;
  activityTypes: string[];
  teacherName: string;
  schoolName?: string;
  difficulty: 'easy' | 'medium' | 'hard';
  colorTheme: string;
  educationLevel?: EducationLevel; // 🆕 Added education level support
}

// Enhanced system prompt with education level
const educationLevelPrompt = formatEducationLevelPromptForAI(request.educationLevel)
const systemPrompt = `Je bent een AI-assistent die interactieve leeromgevingen creëert voor docenten.${educationLevelPrompt}

// Alle activiteiten (quiz, flashcards, etc.) gebruiken nu education level prompts
```

### **4. API Integration** (`src/app/api/generate/route.ts`)

```typescript
// Generation request met education level
const generationRequest: GenerationRequest = {
  content,
  activityTypes,
  teacherName,
  schoolName: body.schoolName,
  difficulty,
  colorTheme,
  educationLevel: customization?.educationLevel // 🎯 Add education level support
};

// En voor legacy requests
const legacyRequest: GenerationRequest = {
  content: combinedContent,
  activityTypes: otherActivities,
  teacherName: formData.customization?.teacherName || 'Docent',
  schoolName: formData.customization?.schoolName,
  difficulty: formData.customization?.difficulty || 'medium',
  colorTheme: formData.customization?.primaryColor || '#7C3AED',
  educationLevel: formData.customization?.educationLevel // 🎯 Critical fix
};
```

### **5. UI Components Fixes**

**CustomizationPanel.tsx** & **ReviewAndGenerate.tsx**:
```typescript
// CRITICAL FIX: educationLevel was missing from API requests
customization: {
  teacherName: formData.customization?.teacherName || 'Docent',
  schoolName: formData.customization?.schoolName,
  difficulty: formData.customization?.difficulty || 'medium',
  educationLevel: formData.customization?.educationLevel, // 🎯 TOEGEVOEGD
  primaryColor: formData.customization?.brandColor || formData.customization?.primaryColor || '#7C3AED',
  // ... andere eigenschappen
}
```

**ContentInput.tsx Enhancement**:
```typescript
// Import education level helper
import { getEducationLevelDescription } from '../../../lib/prompts/education-level-prompts'

// Enhanced UI met impact preview
<div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-2xl p-8 border-2 border-purple-200">
  <div className="text-center mb-6">
    <h3 className="text-xl font-semibold text-purple-900 mb-2">
      🎓 Onderwijsniveau Impact System
    </h3>
    <p className="text-purple-700 max-w-2xl mx-auto">
      <strong>Dit heeft directe impact op je AI-generatie!</strong> Elk niveau gebruikt een unieke prompting strategie die taalgebruik, voorbeelden en complexiteit aanpast.
    </p>
  </div>
```

## 🚫 **Link/Website Removal Fix**

### **Probleem**
AI genereerde vaak foute/gebroken website links in theory content blocks.

### **Oplossing** 
Alle link/website instructies verwijderd uit `lib/prompts/theory-prompts.ts`:

**VERWIJDERD:**
```
- Gebruik ALLEEN links naar bestaande, betrouwbare websites waarvan je 100% zeker bent dat ze bestaan
- Bij twijfel over een link: GEEN link gebruiken, gewoon de tekst zonder hyperlink  
- Gebruik [zichtbare linktekst](https://www.voorbeeld.nl) voor hyperlinks naar relevante bronnen
```

**TOEGEVOEGD:**
```
- GEEN externe links of websites gebruiken - alleen tekst en formatting
```

**Betreft alle 6 content blocks:**
1. Kernconcept & Uitleg ✅
2. Sleutelbegrippen & Definities ✅  
3. Praktijkvoorbeeld ✅
4. Uitgewerkte Oefenopgave ✅
5. Analogie ✅
6. Misvattingen & Samenvatting ✅

## 🧪 **Testing & Validatie**

### **Test Scenario**
1. **Onderwerp**: "zwart gat"
2. **Test Niveaus**: Basisschool vs Universiteit
3. **Verwachte Output**:
   - **Basisschool**: Speelse taal, simpele voorbeelden (ruimte als speeltuin)
   - **Universiteit**: Wetenschappelijke taal, complexe fysica concepten

### **Console Logging**
```
🎓 Education level for kernconcept: basisschool
🎓 Education level for sleutelbegrippen: basisschool
🎓 Education level for activities: basisschool
```

### **Resultaat**
✅ **Dramatische verschillen in AI output**  
✅ **Correct education level logging**  
✅ **Geen foute links meer gegenereerd**

## 🔍 **Debugging Guide**

### **Als education level niet werkt:**

1. **Check Console Logs**:
   ```
   🎓 Education level for [blockType]: [niveau]
   ```
   Moet het juiste niveau tonen, niet "geen specifiek niveau"

2. **Check API Request Body**:
   ```json
   customization: {
     "educationLevel": "basisschool"  // Moet aanwezig zijn
   }
   ```

3. **Check FormData Flow**:
   - ContentInput → FormData.customization.educationLevel
   - CustomizationPanel → API Request Body  
   - ReviewAndGenerate → API Request Body

### **Veelgemaakte Fouten**
- ❌ Vergeten `educationLevel` in CustomizationPanel API request
- ❌ Vergeten `educationLevel` in ReviewAndGenerate API request  
- ❌ Import ontbreekt in openrouter files
- ❌ Typo in EducationLevel type

## 📈 **Performance Impact**

### **Token Usage**
- **Education Level Prompt**: ~150-200 tokens per request
- **Total Overhead**: ~3-5% van totale prompt size
- **Performance**: Geen merkbare vertraging

### **Memory Usage**
- **Prompts Library**: ~15KB in memory
- **Runtime Overhead**: Minimaal

## 🚀 **Future Enhancements**

### **Mogelijk in v1.19+**
1. **Custom Education Level Prompts**: Gebruikers kunnen eigen niveau-prompts definiëren
2. **A/B Testing**: Vergelijk output van verschillende niveaus
3. **Analytics**: Track welke niveaus het meest gebruikt worden
4. **Advanced Context**: Subcategorieën binnen niveaus (VMBO-TL, VWO-NT, etc.)

## 📄 **Related Files**

### **Core Implementation**
- `lib/prompts/education-level-prompts.ts` - Prompts library
- `lib/openrouter-theory.ts` - Theory integration  
- `lib/openrouter.ts` - Other activities integration
- `src/app/api/generate/route.ts` - API integration

### **UI Components**
- `components/builder/steps/ContentInput.tsx` - Level selection UI
- `components/builder/steps/CustomizationPanel.tsx` - API request fix
- `components/builder/steps/ReviewAndGenerate.tsx` - API request fix

### **Documentation**
- `CHANGELOG.md` - Version history
- `docs/education-level-prompting-system-v1.18.1.md` - This file

---

**Gemaakt door**: AI Assistant & Development Team  
**Laatste Update**: 26 januari 2025  
**Versie**: 1.18.1 