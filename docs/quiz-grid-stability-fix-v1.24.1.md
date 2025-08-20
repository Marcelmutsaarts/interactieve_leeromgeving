## Quiz Grid – Stabiliteits- en Snelheidsfix v1.24.1

### Doel
Voorkomen dat de quiz “leeg” opent (geen vragen) en duidelijker gedrag wanneer de generatie nog op de achtergrond bezig is. Tevens snellere en robuustere afhandeling van LLM-responses en environment-loading.

### Kernoorzaak
- De quiz-activiteit werd soms aan de UI toegevoegd voordat `quiz_grid_content` in de database beschikbaar was, waardoor `gridLevels.level1.quizA|B.questions` leeg leek.
- De environment-API zette `quiz_grid_content` niet door in de response bij het ophalen via `GET /api/environments/[shareUrl]` (door een alternatieve transformatie die de property niet meenam).
- Trage/lege LLM-responses konden een variant zonder vragen opleveren, wat niet werd opgevangen met een per-variant fallback.

### Oplossingen (overzicht)
- Backend
  - Forceer Node-runtime en dynamic rendering voor achtergrondgeneratie.
  - Valideer AI-responses: `questions.length > 0` is verplicht; anders fallback.
  - Per-variant fault tolerance: A of B die faalt krijgt directe nood-fallback.
  - Per-level fallback: als `level1` of `level2` ontbreken, vul complete fallback.
  - Diagnostics logging: toont of L1 A/B vragen bevat na generatie.
- Environment API
  - Gebruik centrale transformer zodat `content.quizGridContent` altijd meegestuurd wordt.
- Frontend
  - Polling naar 120s en “wacht tot er echt vragen zijn” voordat de quiz-activiteit wordt toegevoegd.
  - Robuustere afleiding van `questions` aan quiz-kant.

### Gewijzigde bestanden
- Backend generatie-route
  - `src/app/api/generate-quiz-grid/route.ts`
    - `export const runtime = 'nodejs'`, `export const dynamic = 'force-dynamic'`.
    - Response bevat nu `{ isBackground: true }`.
    - `generateVariant(...)`: harde validatie + JSON schoonmaak + non-empty check; fallback op model en nood-fallback.
    - `generateLevel(...)`: `Promise.allSettled` en per-variant fallback.
    - `generateCompleteQuizGrid(...)`: per-level fallback + diagnostische logs.
- Environment ophalen
  - `lib/database.ts`
    - `getLearningEnvironmentByShareUrl(...)` gebruikt nu `transformLearningEnvironment(...)`, waardoor `content.quizGridContent` beschikbaar is.
- Frontend builder-flow
  - `components/builder/steps/ProgressivePreview.tsx`
    - Wacht na “completed” op environment tot `gridLevels.level1.quizA|B.questions.length > 0`.
    - Polling-timeout van 60s → 120s (status), en environment-wachtlus (~90s) vóór activiteit toevoegen.
- Quiz UI
  - `components/activities/quiz/components/QuizEngine.tsx`
    - Iets defensiever in het ophalen van `questions`.

### Logging die je nu ziet
- Server (@node)
  - `🧪 QuizGrid generation diagnostics: { hasLevel1A, hasLevel1B, ... }`
  - Fouten die aangeven dat AI-responses leeg/ongeldig waren of dat fallback is ingezet.
- Frontend (F12)
  - `⏰ Quiz grid content not available within wait window; falling back to placeholder activity` (alleen wanneer environment niet tijdig met vragen terugkomt — zou nu uitzonderlijk moeten zijn).

### Testprocedure
1. Start quizgeneratie in de builder.
2. Wacht tot status “verwerken…” voorbij is en de UI automatisch navigeert naar de quiz-activiteit.
3. Open `Level 1 → Variant A` en controleer dat er 5–15 vragen worden getoond.
4. Check serverlogs op diagnostics-regel als er problemen zijn.

### Checklist bij problemen
- Bevat de serverlog `🧪 QuizGrid generation diagnostics` met `hasLevel1A/hasLevel1B: true`?
  - Nee → AI-responses kunnen leeg zijn geweest; kijk naar errors in diezelfde run. Fallback zou alsnog vragen moeten leveren.
- Geeft `GET /api/environments/[shareUrl]` `content.quizGridContent` terug?
  - Zo niet → check DB kolom `learning_environments.quiz_grid_content` en database-logs.
- Duurt het te lang terwijl UI “klaar” lijkt?
  - Statuspolling is 120s; environment-wachtlus is ~90s. Kijk naar `isBackground: true` respons en mogelijke queue time op het model.

### Performance tweeks (optioneel)
- Gebruik `QUIZ_AI_MODEL=google/gemini-2.0-flash-001` (snelle latency).
- Verlaag `max_tokens` voor varianten.
- Paralleliseer meer levels indien gewenst (nu 2 levels actief).

### Versie
v1.24.1 – Quiz Grid stabiliteit & UX-wachttijd verbeterd.


