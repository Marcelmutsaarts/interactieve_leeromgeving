# Finalize & Share Flow – v1.25.0

Deze update zorgt ervoor dat de gedeelde link (learn/[shareUrl]) exact toont wat in de builder/preview is opgebouwd: overzicht + alle leeractiviteiten.

## Belangrijkste wijzigingen
- Customization uitgebreid met preview-overview velden (badges, extra tekstblokken, extra logo’s, labels en optionele `logoSizes`).
- Bij finaliseren wordt de preview-overview (uit localStorage `editableData_preview`) samengevoegd in `fullCustomization` en opgeslagen in de database.
- De finalize API zet nu ook `is_finalized: true` bij een succesvolle update/insert (zowel RPC als directe update/fallback).
- De publieke `StudentInterface` initialiseert nu het overzicht vanuit `environment.customization` (DB) zodat de gedeelde link het preview-overzicht weerspiegelt. LocalStorage blijft enkel ondersteunend.

## Flow (end-to-end)
1. Builder maakt environment aan (preview) met `share_url = preview-...`.
2. Generatie van activiteiten (stapsgewijs of legacy) vult `activities`.
3. Bij “Maak Definitieve Versie”: POST `/api/finalize` met:
   - `environmentId`, `finalContent` (alle activiteiten), `fullCustomization` (inclusief preview-overview velden).
   - Server zet `share_url = final-...`, `is_finalized = true`, `activities = finalContent`, `customization = fullCustomization`.
4. Publieke link `/learn/final-...` haalt de omgeving via `/api/environments/[shareUrl]` en initialiseert de UI vanuit DB-`customization`.

## Data model
- `types/index.ts` – `Customization` uitgebreid met:
  - Labels: `targetAudienceLabel`, `teacherNameLabel`, `schoolNameLabel`, `welcomeMessageLabel`, `contextInfoLabel`
  - Extra badges: `extraBadge1{,Label}`, `extraBadge2{,Label}`
  - Extra tekstblokken: `extraTextBlock{1..3}{,Label}`
  - Extra logo’s: `extraLogo{1..4}`
  - Optionele `logoSizes` per positie

Omdat `customization` als JSONB opgeslagen wordt, is geen migratie nodig. Eventuele validatie uit `docs/database-schema-enhancement.sql` blijft compatibel.

## Test checklist
- Preview aanpassen (badges/labels/logo/tekstblokken) → Finaliseren → Open de deel-link in een privévenster: overzicht en activiteiten moeten exact overeenkomen.
- Edge-cases: zonder extra’s; met alle extra’s; RLS fallback (nieuwe rij) toont nog steeds correcte data.

## Opmerkingen
- Een robuustere sync (live `onEditableDataChange` vanuit preview) kan toegevoegd worden zodat de builder-state altijd up-to-date is zonder reliance op localStorage. Quick-win is al aanwezig; robuustere stap volgt.


