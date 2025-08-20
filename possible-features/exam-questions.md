---
title: Examenvragen-activiteit
owner: team-leerlab
status: proposed
created: 2025-07-29
links:
  - docs: ../docs/exam-questions-activity.md
tags: [activity, assessment, rtti, ai, feedback]
---

## Doel
RTTI-gebaseerde examenvragen met meerdelige opdrachten (deelvragen), directe feedback per deelvraag, adaptieve moeilijkheid en consistente themakleuren.

## Scope
- MVP: MCQ + open vragen, practice-modus, modelantwoord-vergelijking, basisresultaat.
- Plus: casuslayout, examenmodus met timer, per-RTTI rapport, randomisatie.
- Later: adaptiviteit (varianten), rubric-gestuurd scoren, export & delen met docent.

## Taken (MVP)
- [ ] Registry: voeg `exam-questions` toe met icon "📝" en AI-prompttemplate
- [ ] Types: `ExamQuestionsConfig`, `ExamQuestionsContent`, vraagtypen en casus
- [ ] Builder: defaultconfig + `ExamQuestionsConfigPanel` (Bron & Stijl, Deelvragen, Modus & Timing, Feedback & Rubric, Randomisatie)
- [ ] Generatie: OpenRouter prompt + JSON-validatie tegen schema
- [ ] Student UI: `ExamQuestionsActivity` met practice-modus, MCQ/open, feedback + modelantwoord-vergelijking
- [ ] Integratie: switch-case in `StudentInterface` en thema-kleuren toepassen
- [ ] Testplan uitvoeren (contrast, keyboard, validatie, score)

## Taken (Plus)
- [ ] Casuslayout: sticky bronpaneel + subvragen
- [ ] Examenmodus: timer, eindrapport met per-RTTI breakdown en cesuur
- [ ] Randomisatie: vragen/antwoorden; eenvoudige analytics

## Taken (Later)
- [ ] Adaptiviteit: Makkelijker/Moeilijker varianten via hergeneratie
- [ ] Rubric-gestuurde open-antwoord scoring; hybrid/manual docentfeedback
- [ ] Export (JSON) en gedeeld met docent/klas

## UI & Kleuren
- Volg themavariabelen: `primaryColor`, `secondaryColor`, `textColor` (geen hardcoded kleuren)
- Primaire acties: gradient primary→secondary; container bg: primary op ~10% alpha
- Kaarten: textColor op 3–5% alpha; borders op 30% alpha; focusring primary 60% alpha

## Beslispunten
- [ ] Casus standaard UIT of AAN in MVP?
- [ ] Moeilijkheid door leerling kiesbaar of docent vast? (policy)
- [ ] Timing in examenmodus: totaal of per vraag?

## Notities
Zie ontwerpdetails in `docs/exam-questions-activity.md`.


