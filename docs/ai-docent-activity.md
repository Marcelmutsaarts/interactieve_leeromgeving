### AI‑docent activiteit (actueel)

- Chat‑assistent met NL‑didactische stijl. Ondersteunt conversatiegeschiedenis (laatste 12 berichten) zodat de AI context vasthoudt.
- Context: bron (`sourceContent`) en/of theorieblokken, afhankelijk van `includeSource` (standaard: `all`).
- Thema: alle randen/teksten volgen de gekozen `textColor`; AI‑ en user‑bubbels gebruiken `primaryColor` als achtergrond.
- Persona’s (karakters): Piraat, Rapper, Professor, Verteller of ‘Zelf bepalen’. Wordt via `personaPrompt` in de system prompt gezet.
- Antwoordlengte: kort/normaal/uitgebreid vanuit instellingen.

Belangrijkste bestanden:
- `lib/activities/registry.ts` (registratie `ai-docent`)
- `types/builder.ts` (`AIDocentConfig`)
- `components/builder/ai-docent/AIDocentConfigPanel.tsx`
- `src/app/api/ai-docent/chat/route.ts`
- `lib/openrouter.ts` (`chatWithAIDocent`, `chatWithAIDocentWithHistory`)
- `components/activities/ai-docent/AIDocentActivity.tsx`
- `src/app/learn/[shareUrl]/StudentInterface.tsx`

API: POST `/api/ai-docent/chat` → `{ success, answer? }`

Prompting (system): NL, vriendelijk/coachend/geduldig; education‑level; geen externe links; codeblokken alleen voor code; stap‑voor‑stap; afsluiten met korte vervolgvraag indien passend; optioneel `personaPrompt`.

## v1.27.x Updates (AI‑docent)

- Conversatiegeschiedenis: UI stuurt `history` (laatste 12 berichten); server gebruikt `chatWithAIDocentWithHistory`.
- Bron + theorie standaard mee (`includeSource: 'all'`).
- Persona’s in instellingen → `personaPrompt` in system prompt.
- Antwoordlengte uit instellingen → `answerLength` in config.
- Student‑gerichte quick‑actions: MC/waar‑onwaar zonder spoilers (één‑voor‑één, feedback na antwoord), oefenopgave met hint‑first.
- UI‑kleuren: alle randen/teksten volgen `textColor`; bubbels gebruiken `primaryColor`; AI‑antwoord heeft 🤖‑icoon.

