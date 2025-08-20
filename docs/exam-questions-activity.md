## Examenvragen-activiteit — Concept & Implementatieplan

Versie: 1.0 • Datum: 29 juli 2025

### Executive summary
- Doel: een professionele, RTTI-gebaseerde examenomgeving waarin leerlingen meerdelige examenvragen oefenen met directe, deskundige feedback en adaptieve moeilijkheid.
- Rollen: docent configureert en publiceert; leerling oefent per deelvraag, ontvangt feedback, vergelijkt met modelantwoord en krijgt een eindrapport.
- Architectuur: data-driven activiteit (registry), configuratie in de builder, AI-gestuurde generatie en feedback, consistente UI met themakleuren (`primaryColor`, `secondaryColor`, `textColor`).

---

## 1. Visie & Leerdoelen

**Visie**: een trainingsmodule die de “samengestelde examenvraag” toegankelijk maakt door heldere structuur, directe feedback en controle over moeilijkheid. Niet alleen het eindantwoord telt; het leerproces per deelvraag staat centraal.

**Leerdoelen**
- **RTTI-progressie**: van reproductie → toepassing → inzicht binnen één opdracht of casus.
- **Formatieve feedback**: specifieke, criteriumgerichte terugkoppeling per deelvraag, aansluitend op correctievoorschrift/rubric.
- **Zelfregulatie**: leerling kan moeilijkheid aanpassen (makkelijker/moeilijker) of in examenmodus zonder hints werken.

---

## 2. Gebruikersrollen

- **Docent (Architect)**
  - Stelt de blauwdruk op in de builder: brontype, vraagstijl, aantal deelvragen, casusopties, timing, feedbackmodus, rubric.
  - Kan gegenereerde opdrachten inzien, eventueel per klas inzetten.

- **Leerling (Kandidaat)**
  - Start een examenvraag-activiteit binnen een onderwerp.
  - Doorloopt per deelvraag de opdracht, levert in, ontvangt feedback en kan eigen antwoord naast het modelantwoord zien.
  - Kan de complexiteit van de opdracht aanpassen (indien toegestaan) of examenmodus kiezen.

---

## 3. Kernervaring (Flow)

1) **Configuratie (Docent)**
   - Brontype: Tekst, Politieke prent, Grafiek/Tabel, Geen bron.
   - Vraagstijl: Analyse, Vergelijking, Evaluatie, Verklaring.
   - Aantal deelvragen: 2–5 (slider).
   - Opties: casus aan/uit, vragen per casus, rubric, timing, feedbackmodus (ai/manual/hybrid), randomisatie.

2) **AI-generatie**
   - Genereert één samenhangende opdracht met oplopende cognitieve complexiteit (RTTI), met modelantwoorden en correctievoorschriften per deelvraag.

3) **Presentatie (Leerling)**
   - Overzicht: bron (indien van toepassing), titel, deelvragen a/b/c…
   - Modus-knoppen: Practice, Examen, (optioneel) Adaptief.
   - Moeilijkheid: Makkelijker / Moeilijker (indien docent dat toestaat).

4) **Beantwoording & Feedback**
   - Leerling beantwoordt deelvraag → “Inleveren” → directe feedback (inhoudelijke analyse + punten) → “Vergelijk met modelantwoord”.

5) **Afronding**
   - Eindrapport: totaalscore, tijd, prestaties per deelvraag en per RTTI-niveau, verbeterpunten en suggesties.

---

## 4. AI-architectuur

### 4.1 Generatieprompt (Docent → Opdracht)
Doel: strikt gevalideerde JSON-output met bron, deelvragen (a–e), RTTI-tags, puntenverdeling, modelantwoorden en correctievoorschrift per deelvraag.

Kernpunten prompt:
- Rol: “ervaren examinator voor [onderwijsniveau]”.
- Input: onderwerp, brontype, vraagstijl, aantal deelvragen, casusopties, verdeling RTTI, maximale punten (totaal), rubricrichtlijnen.
- Output: JSON-schema “ExamQuestionsContent” (zie §7.2) met unieke `id`’s.

Adaptiviteit (complexiteit):
- “Makkelijker”: eenvoudiger bron, directere vragen, nadruk op reproductie/toepassing.
- “Moeilijker”: complexere bron(nen), synthese/evaluatie, interdisciplinaire koppeling.

### 4.2 Feedbackprompt (Leerling → Deelvraag)
Doel: objectieve controle t.o.v. correctievoorschrift, met tweeledige output: (1) inhoudsanalyse (wat klopt/ontbreekt) en (2) punten.

Kernpunten prompt:
- Rol: “AI-examinator”.
- Input: deelvraagtekst, correctievoorschrift, max punten, leerlingantwoord.
- Output: uitleg + aantal punten (integer), optioneel korte tip.

### 4.3 Adaptiviteits-engine
- Trigger: klik op Makkelijker/Moeilijker.
- Werking: hergenereer opdracht met extra instructie (complexiteit omlaag/omhoog) en behoud onderwerp & stijl.

---

## 5. UI & Visual Design (kleuren, componenten, states)

### 5.1 Kleurenbeleid
- Gebruik altijd themavariabelen uit de omgeving: `primaryColor`, `secondaryColor`, `textColor`. Geen hardcoded kleuren. 
- Accent- en background-tokens afleiden van primaire kleur:
  - Paneelachtergrond: `primaryColor` op ~6–10% alpha (bijv. `primaryColor10`).
  - Border/hover: donkere variant van `textColor` met 30–60% alpha.
  - Progress en primaire knoppen: gradient van `primaryColor` → `secondaryColor`.
- Contrast: minimale contrast ratio 4.5:1 voor tekst. Als `textColor` onvoldoende contrast geeft op `primaryColor10`, val terug op automatisch zwart/wit.

### 5.2 Componenten
- Topbar: titel, modus (Practice/Examen/Adaptief), moeilijkheidschips, timer (examen), voortgangsbalk.
- Casuslayout: linker panel met bron/casus (sticky), rechterkolom met subvragen. Breadcrumbs a/b/c…
- MCQ kaarten: hover/selected state met subtiele schaal/overlay in `primaryColor`-tint; uitleg na inleveren.
- Open vraag: rijke textarea met minimale frictie; knoppen “Inleveren”, “Hint” (practice), “Vergelijk met modelantwoord”.
- Feedbackpaneel: neutrale kaart met resultaat, aangehaalde delen uit correctievoorschrift, en puntscore.
- Eindrapport: kaart-grid met per-deelvraag scores, per-RTTI breakdown, badges (sterk/zwak), call-to-action “Herstart met … (makkelijker/moeilijker)”.

### 5.3 Microinteracties
- Transities: zachte fade/slide (200–400ms), consistente easing.
- Progress: animated progressbar bij wisselen van deelvraag.
- Status: skeleton loading voor bron en vraagtekst, duidelijke states (loading/saving/error/success).
- Toegankelijkheid: volledige keyboard-navigatie en ARIA-labels.

---

## 6. Builder (Docent) — Configuratie

### 6.1 Hoofdinstellingen
- Onderwerp: reeds vanuit leeromgeving.
- Brontype: Tekst | Politieke prent | Grafiek/Tabel | Geen bron.
- Vraagstijl: Analyse | Vergelijking | Evaluatie | Verklaring.
- Aantal deelvragen: 2–5.
- Casus: aan/uit; aantal casussen; subvragen per casus; casuslengte (kort/middel/lang).

### 6.2 Moeilijkheid & Modus
- Moeilijkheidsbeleid: `teacherFixed` | `studentSelect` | `adaptive`.
- Toegestane moeilijkheden: easy/medium/hard.
- Modi: Practice (directe feedback), Examen (geen hints, timer), Adaptief (optie om te hergenereren met andere complexiteit).
- Timing: none | perQuestion | total; aantal seconden.

### 6.3 Feedback & Beoordeling
- Feedbackmodus: `ai` | `manual` | `hybrid`.
- Modelantwoorden tonen: aan/uit.
- Rubric: criteria met niveaus en punten.
- Randomisatie: vragen/antwoorden schudden.

### 6.4 Standaardconfiguratie (MVP)
```json
{
  "totalQuestions": 5,
  "distribution": { "reproduction": 2, "application": 2, "insight": 1 },
  "difficultyPolicy": "studentSelect",
  "allowedDifficulties": ["easy","medium","hard"],
  "includeCases": true,
  "modes": { "practice": true, "exam": true, "adaptive": true },
  "timing": { "type": "total", "seconds": 1200 },
  "feedbackMode": "ai",
  "showModelAnswers": true,
  "shuffle": { "questions": true, "answers": true }
}
```

---

## 7. Datamodellen (conceptueel)

### 7.1 Config (vereenvoudigd)
```ts
export interface ExamQuestionsConfig {
  totalQuestions: number;
  distribution: { reproduction: number; application: number; insight: number };
  difficultyPolicy: 'teacherFixed' | 'studentSelect' | 'adaptive';
  allowedDifficulties: Array<'easy' | 'medium' | 'hard'>;
  includeCases: boolean;
  numberOfCases?: number;
  questionsPerCase?: number;
  caseLength?: 'short' | 'medium' | 'long';
  modes: { practice: boolean; exam: boolean; adaptive: boolean };
  timing?: { type: 'none' | 'perQuestion' | 'total'; seconds?: number };
  feedbackMode: 'ai' | 'manual' | 'hybrid';
  showModelAnswers: boolean;
  rubric?: Array<{ level: string; description: string; points: number }>;
  shuffle: { questions: boolean; answers: boolean };
}
```

### 7.2 Content (JSON output van AI)
```ts
type RTTILevel = 'reproduction' | 'application' | 'insight';

interface ExamQuestionBase {
  id: string;
  rttiLevel: RTTILevel;
  difficulty: 'easy' | 'medium' | 'hard';
  points: number;
  prompt: string;
  explanation?: string;     // Uitleg (MCQ)
  modelAnswer?: string;     // Modelantwoord (open)
  rubric?: Array<{ criterion: string; levels: Array<{ label: string; desc: string; points: number }> }>;
}

interface MCQQuestion extends ExamQuestionBase {
  type: 'multiple-choice';
  options: string[];
  correctIndex: number;
}

interface OpenQuestion extends ExamQuestionBase {
  type: 'open';
  expectedKeywords?: string[];
}

interface ExamCase {
  id: string;
  title: string;
  text: string;      // casus bron
  questions: Array<MCQQuestion | OpenQuestion>;
}

interface ExamQuestionsContent {
  meta: { topic: string; educationLevel?: string };
  questions: Array<MCQQuestion | OpenQuestion>;
  cases?: ExamCase[];
}
```

---

## 8. Prompt-templates (schets)

### 8.1 Generatie (opdracht)
```
SYSTEM: Je bent een ervaren examinator voor {educationLevel}. Genereer één samenhangende opdracht in strikt valide JSON.
USER: {
  "context_onderwerp": "{topic}",
  "brontype": "{sourceType}",
  "vraagstijl": "{questionStyle}",
  "aantal_deelvragen": {n},
  "instructies": "Structureer oplopend in complexiteit (RTTI: reproductie→toepassing→inzicht). Voeg per deelvraag punten, modelantwoord en correctievoorschrift toe.",
  "rubric": {rubricOrNull},
  "output_format": "ExamQuestionsContent"
}
```

### 8.2 Feedback (per deelvraag)
```
SYSTEM: Je bent een AI-examinator. Beoordeel strikt tegen het correctievoorschrift.
USER: {
  "deel_vraag": "{prompt}",
  "correctievoorschrift": "{markingGuide}",
  "max_punten": {maxPoints},
  "antwoord_leerling": "{studentAnswer}",
  "instructie": "Geef (1) inhoudelijke analyse (wat klopt/ontbreekt) en (2) integer punten."
}
```

### 8.3 Adaptiviteit (varianten)
```
EXTRA (Makkelijker): Gebruik eenvoudigere bron en directere vragen (focus reproductie/toepassing).
EXTRA (Moeilijker): Gebruik complexere bron(nen) en vragen met synthese/evaluatie en verbanden buiten de bron.
```

---

## 9. Integratie in bestaande architectuur

- Registry: nieuwe activiteit `exam-questions` met `icon: "📝"`, categorie `learn-practice`, `estimatedTime ~40`.
- Builder: defaultconfig en `ExamQuestionsConfigPanel` met groepen: Bron & Stijl, Deelvragen & Casus, Modus & Timing, Feedback & Rubric, Randomisatie.
- StudentInterface: nieuwe case in de `switch` om `ExamQuestionsActivity` te renderen.
- OpenRouter-koppeling: nieuwe prompttemplate met merges op basis van configuratie en `educationLevel` uit `formData.customization`.

---

## 10. Analytics & Resultaten

- Per deelvraag: punten, tijd, feedbacksamenvatting, RTTI-tag.
- Eindrapport: totaalscore, tijd, per-RTTI breakdown; exporteerbaar (JSON) en herstart met variant.
- Privacy-by-default; lokaal opslaan aan studentzijde en optioneel delen met docent.

---

## 11. Toegankelijkheid & Performance

- Volledige keyboardoperatie (focus traps in modals, ruimte/enter voor opties, ESC om terug).
- ARIA-rollen en -labels op knoppen, progressbar, tabgroepen.
- Lazy load voor bronmedia; skeletons voor eerste render.

---

## 12. Risico’s & Mitigaties

- AI-outputvalidatie: JSON-schema validatie met strikte veldcontrole; fail-soft met duidelijke melding en “opnieuw genereren”.
- Overmatige complexiteit: MVP beperken tot MCQ + open en 1 casus; uitbreiden na validatie.
- Bias/onnauwkeurigheid: rubric en duidelijke criteria, plus handmatige override (hybrid feedback) door docent in latere fase.

---

## 13. Roadmap (MVP → Plus)

### Fase 1 (MVP)
- Registry-entry, types en defaultconfig in builder.
- Generatieprompt en JSON-validatie.
- Student UI: Practice-modus, MCQ + open, modelantwoord-vergelijking, basisresultaat.

### Fase 2
- Casusweergave met subvragen, sticky layout.
- Examenmodus met timer, eindrapport met per-RTTI breakdown, cesuur.
- Randomisatie en eenvoudige analytics.

### Fase 3
- Adaptiviteit (makkelijker/moeilijker) met hergeneratie.
- Rubric-gestuurde open-antwoord scoring en docentenfeedback (hybrid/manual).
- Export (JSON) en deel met docent.

---

## 14. Acceptatiecriteria (uittreksel)

- UI volgt themavariabelen (`primaryColor`, `secondaryColor`, `textColor`) en handhaaft toegankelijk contrast.
- Leerling kan per deelvraag antwoord inleveren en directe feedback ontvangen (Practice).
- Modelantwoord-vergelijking is beschikbaar na feedback.
- Eindrapport toont totaalscore en per-deelvraag scores.
- JSON-output van AI voldoet aan schema in §7.2; bij invalidatie krijgt gebruiker herprobeeroptie.

---

## 15. Korte UI-stylesheet (tokens, semantisch)

- Container bg: `primaryColor` op 10% alpha.
- Kaart bg: `textColor` op 3–5% alpha; border `textColor` 30% alpha.
- Focusring: `primaryColor` 60% alpha; hover: +2% alpha op kaart.
- Primaire acties: gradient `primaryColor`→`secondaryColor`; disabled: desaturatie en 50% alpha.
- Chips (moeilijkheid): geselecteerd = volle `primaryColor` met witte tekst; niet-geselecteerd = subtiel kader.

---

## 16. Testplan (MVP)

- Generatie: 3 deelvragen, JSON validatie; hergenereren bij invalid.
- UI: toetsenbordnavigatie; visuele states; kleurcontrast ≥ 4.5:1.
- Feedback: MCQ (correct/incorrect met uitleg); Open (tekst + modelantwoord-vergelijking).
- Rapport: totaalscore correct berekend uit puntentotaal.


