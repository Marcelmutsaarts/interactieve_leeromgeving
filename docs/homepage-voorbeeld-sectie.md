## Homepage – Voorbeeld-sectie

Deze sectie vervangt de twee demo-video's op de homepage door twee klikbare kaarten met een pijl ertussen.

### Wat doet het?
- Titel gecentreerd: "Voorbeeld" (paars).
- Linker kaart: "ouderwets leermateriaal" – klikt direct een Word-bestand download.
- Rechter kaart: "leerlab met interactief leermateriaal" – opent de LeerLab-website in een nieuw tabblad.
- Duidelijke hover‑states (paarse overlay, schaduw, micro‑verplaatsing) om klikbaarheid aan te geven.

### Bestanden plaatsen
- Zet je Word‑bestand hier: `public/assets/voorbeeld.docx` (de link op de homepage verwijst hiernaar).
- Zodra je eigen afbeeldingen klaar zijn, kun je de placeholderkaarten vervangen door echte images.

### Externe link configureren
- Optioneel kun je de bestemming van de rechter kaart instellen met de env‑variabele `NEXT_PUBLIC_LEERLAB_URL`.
- Zonder env‑variabele valt de link terug op `https://leerlab.app`.

### Styling
- Tekstlabels onder de kaarten zijn paars (`text-purple-700`).
- Kaarten hebben subtiele paarse borders en hover‑overlays.

### Technische verwijzingen
- Implementatie: `src/app/page.tsx`.
- Changelog: zie sectie "Homepage: Voorbeeld‑sectie vervangen demo‑video's" in `CHANGELOG.md`.


