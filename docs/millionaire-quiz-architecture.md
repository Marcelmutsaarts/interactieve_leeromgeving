## Miljonairs Quiz (Lotto Weekend Miljonairs-stijl)

Doel: Enkelvoudige MC-quiz met oplopende vragenreeks, geldladder en 2 hulplijnen: 50/50 en Check.

### Data model
- `MillionaireQuizContent` in `types/builder.ts`:
  - `questions: MillionaireQuestion[]` (15 vragen, 4 opties, 1 correct)
  - `moneyTree: number[]` (standaard 15-niveaus)
  - `guaranteedCheckpoints: number[]` (default [5,10])
  - `lifelines: { fiftyFifty: boolean; checkAnswer: boolean }`
  - `optionRationales?: Record<string,string>` per vraag: korte, MC-specifieke rationale per optie (waarom goed/fout)

### Component
- `components/activities/quiz/MillionaireQuizActivity.tsx`
  - Lineaire voortgang (vraag i/15)
  - Definitief antwoord (bij fout: game over → laatste garantiedrempel)
  - Hulplijnen: 50/50 (verberg 2 foute opties), Check (geef juist/fout voor 1 gekozen optie)
  - Feedback bij lock-in: toont eerst MC‑rationales (gekozen optie en juiste optie), valt terug op `explanation`

### Registry
- `lib/activities/registry.ts`
  - Nieuwe activiteit: `quiz-millionaire`
  - Prompt: genereer 15 MC-vragen (4 opties, 1 correct)

### Integratie
- `StudentInterface.tsx`: map `'quiz-millionaire'` → `MillionaireQuizActivity`
- `ActivitySelector.tsx`: activiteit zichtbaar met eenvoudige configuratie (vraagcount 10–15)

### API
- Huidige preview gebruikt bestaande `generate-quiz-grid` en transformeert MC-vragen → Millionaire-content (tijdelijk). Volgende stap: eigen route `/api/generate-millionaire-quiz`.

 ### Lifelines
- 50/50: verwijdert 2 foute opties van huidige vraag
- Check: feedback voor één gekozen optie (juist/fout). Eenmalig te gebruiken.
### Promptregels voor generatie (Plan 1)
- `buildPrompt()` eist nu ook `optionRationales` per vraag (per optie-tekst een korte rationale)
- Stijl: B1, 1 korte zin per rationale, geen emoji/scores, geen tips bij correct, geen verwijzing naar tabellen/figuren
- `explanation` blijft als algemene uitleg (fallback)

### Thema
- Gebruik `primaryColor` en `textColor` uit omgeving, geen hardcoded kleuren.

### Volgende stappen
- Oude grid-code en schrijfmodus uitfaseren (legacy docs gemarkeerd)
- Kleine polish/animaties en persistente voortgang (gerealiseerd)
- Unit smoke tests en QA


