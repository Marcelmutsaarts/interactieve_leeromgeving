- feat(quiz): Nieuwe Miljonairs Quiz activiteit (`quiz-millionaire`) met 2 hulplijnen (50/50 en Check), lineaire voortgang en geldladder.
- chore: Registry geüpdatet, builder selectie uitgebreid, StudentInterface gemapt naar nieuwe activiteit.
- docs: Toegevoegd `docs/millionaire-quiz-architecture.md`.
 - deprecate: Oude 6-level grid-quiz (GridInterface/QuizEngine/ProgressDashboard) uitgeschakeld in exports en niet langer bereikbaar in UI.
# 📝 LeerLab Changelog

## ✅ v1.25.2 - Examenvragen UI-verbetering (Current)

### 🎨 UI/UX
- Examenvragen-activiteit: onderste globale knoppen "Alles inleveren" en "Afronden" verwijderd. We beoordelen nu expliciet per vraag; alleen de per-vraag inlever/feedback-acties blijven zichtbaar.

---

## ✅ v1.25.1 - Finalize & Share Flow Parity (Current)

### ✅ Finalize & Share: Public link equals Builder Preview
- Persist all preview-overview fields (badges, labels, extra text blocks, extra logos, optional logo sizes) into `customization` during finalize.
- Finalize API sets `is_finalized: true` and returns `/learn/final-...` share URL.
- Public `StudentInterface` initializes overview UI from DB `customization`, not only localStorage.
- Added documentation: `docs/finalize-share-flow-v1.25.0.md`.

---

## ✅ v1.26.0 - AI-docent Premium Redesign & Onderwerpverankering (Current)

### 🎨 Premium UI/UX
- Glas-achtig sticky header met avatar, capability‑rail, actiebar op antwoorden, suggestiechips en multiline composer met slash‑commando's.
- Themafix: alle teksten gebruiken `textColor`; input heeft transparante/glas‑achtergrond met juiste caret‑kleur.

### 💾 Gesprekspersistentie
- Chat wordt nu per `shareUrl` + `activityId` opgeslagen in `localStorage` en automatisch hersteld bij terugkeren.

### 🎯 Onderwerp & Doelgroep Verankering
- System prompt uitgebreid met “ONDERWERP (hint)” en “DOELGROEP (hint)” + strikte regel: beperk je tot het onderwerp; is het onduidelijk → eerst 1 verduidelijkingsvraag.
- Capability‑chips genereren onderwerp‑gevoelige prompts (bijv. “Maak 5 waar/onwaar stellingen over ‘[onderwerp]’”).
- In preview worden `content.sourceContent`, `content.topicHint` en `content.targetAudience` meegegeven; frontend stuurt deze hints mee.

### 🛡️ Robuustheid
- Non‑JSON responses (bv. “Internal Server Error”) leveren geen parse‑fouten meer; nette foutmelding wordt getoond.
- Debug logging in endpoint: `include`, contextlengte, topic‑hint en doelgroep om snel te verifiëren dat context aankomt.

---

## ✅ v1.27.0 - AI‑docent Persona's, History & Kleuren

### 🤖 Prompting & Context
- Conversatiegeschiedenis: UI stuurt laatste 12 berichten als `history`; backend gebruikt `chatWithAIDocentWithHistory`.
- `includeSource` standaard op `all`: bron + theorieblok‑samenvatting mee in de system prompt.
- Persona's: Piraat, Rapper, Professor, Verteller of 'Zelf bepalen'. UI stuurt `personaPrompt`; server voegt dit toe in de system prompt.
- Antwoordlengte (kort/normaal/uitgebreid) uit instellingen → `answerLength` in config.

### 🎨 UI/UX
- Alle randen/teksten volgen nu direct de gekozen `textColor` (geen harde normalisatie).
- AI‑ en user‑bubbels gebruiken `primaryColor` als achtergrond; AI‑antwoorden tonen een 🤖‑icoon.
- Quick‑actions herschreven naar leerlingmodus: geen spoilers; één‑voor‑één vragen met feedback per antwoord; oefenopgave met hint‑first.

### 📚 Docs
- `docs/ai-docent-activity.md` geüpdatet met history, personaPrompt, answerLength, kleurbeleid en UI‑aanpassingen.

## ✅ v1.25.0 - QuizEngine UX+, Audio & Persistence

### ✨ Nieuwe features
- QuizEngine: verbeterde navigator (klikbaar voor alle vragen, inclusief reeds beantwoorde) met duidelijke active highlight
- Persistentie: per vraag opgeslagen antwoord (`quizSelected_*`) en juiste/onjuiste status; terugkijken toont meteen feedback en juiste antwoord
- Audio: hergebruik van flashcards-geluiden in de quiz (success/error/flip/start/victory/failure)
- Voltooiing: automatische scroll-to-top, nieuwe lofteksten (speciaal voor 6B: “geweldenaar”), witte stats-sectie verwijderd

### 🎨 UI/UX
- Sterkere randen, betere contrasten en schaduwen voor knoppen, kaarten en special powers
- Antwoordopties houden nu `textColor` in alle staten voor leesbaarheid; navigator-bolletjes feller groen/rood en cijfers in `textColor`

### 🔧 Fixes & Tech
- Eindscore nu afgeleid uit `questionStatuses` (in plaats van een losse teller) om sync-problemen te voorkomen
- Completion callback uitgebreid met `statuses` en afgeleide correcte aantallen
- Check-power geeft nu hoorbare feedback; reset geeft start-sound

---

## ✅ v1.24.1 - Quiz Grid Stabiliteit & Wachttijd UX

### 🔧 Fixes & Improvements
- Backend: Node runtime + dynamic, strikte AI-validatie met per-variant en per-level fallback, diagnostische logs voor L1 A/B beschikbaarheid
- Environment API: centrale transformer zodat `content.quizGridContent` altijd zichtbaar is
- Frontend (Builder): wacht tot echte vragen aanwezig zijn vóór activiteit toevoegen; status polling verlengd naar 120s
- Quiz UI: defensieve questions-afleiding

---

## 🎯 **v1.22.1 - Quiz Grid Intelligence Upgrade** (December 2024)

### 🚀 **Major Features Added**

#### **📊 Enhanced Answer Tracking System**
- **Real-time data intelligence** with 15+ data points per answer
- **Comprehensive answer recording** including timing, changes, power usage
- **Development debugging integration** with console logging
- **Enhanced TypeScript interfaces** for `QuizAnswerRecord` structure

#### **🤖 Dual Feedback System Implementation**
- **AI Feedback Mode** - Intelligent context-aware responses
- **Manual Feedback Mode** - Teacher-crafted custom feedback
- **Hybrid Mode** - Seamless AI + teacher feedback combination
- **Visual feedback indicators** with source badges (AI/Manual/Hybrid)
- **Intelligent fallback logic** for missing custom content

#### **🎯 Direct Feedback Interface**
- **No-redirect design** - Immediate action buttons in Quiz Grid
- **One-click feedback activation** - Direct AI or Manual mode selection
- **Professional visual design** - Purple-to-blue gradient with premium styling
- **Context-aware messaging** - Quiz-specific banners replacing generic redirects

### 🔧 **Technical Improvements**

#### **Architecture Enhancements**
- **Enhanced state management** for real-time answer tracking
- **Comprehensive TypeScript coverage** for new feedback systems
- **Optimized component integration** with seamless prop passing
- **Performance optimization** with efficient re-renders and memory management

#### **Analytics & Insights**
- **Power usage statistics** with behavioral pattern analysis
- **Timing analytics** for question completion and engagement
- **Question type performance** comparing MC vs Writing questions
- **RTTI level insights** with progression tracking
- **Learning pattern recognition** for student confidence measurement

### 🎨 **UI/UX Improvements**
- **Premium feedback interface** with professional design standards
- **Animated feedback buttons** with hover effects and shadows
- **Visual feedback source indicators** for transparency
- **Consistent enterprise design** aligned with platform branding

### 📚 **Documentation Added**
- **Complete development session log** with technical implementation details
- **Architecture documentation** for feedback system integration
- **Enhancement opportunities** for future development planning
- **README updates** with comprehensive feature descriptions

---

## 📺 **v1.23.0 - YouTube Video Integration** (Previous Release)

### 🚀 **Major Features**
- Complete YouTube video integration system
- Professional chat interface preview
- Smart UI optimization and consistency
- Technical excellence with data-driven architecture

### 🔧 **Technical Implementations**
- Activity registry integration
- TypeScript interfaces for YouTube content
- Component architecture with props consistency
- Direct activity creation bypassing complex API calls

---

## 🎯 **v1.22.0 - Complete Quiz Grid System** (Previous Release)

### 🚀 **Revolutionary 6-Level RTTI Quiz Grid**
- Complete 6-level RTTI implementation (Reproductie → Toepassing → Inzicht)
- Multiple Choice + Writing question support across all levels
- Gamified progression system with 80% clearance requirement
- Dual quiz variants (A/B) to prevent grinding

### ⚡ **Special Powers System**
- 50/50 power for Multiple Choice questions
- AI-powered hint generation
- Answer checking functionality  
- Level clarification system
- One-time usage per quiz restriction

### 🎨 **Premium Visual Experience**
- Framer Motion animations for level cards
- Pulsing effects for next available levels
- Glow and sparkle effects for completed levels
- Full completion celebration with animated particles
- Professional RTTI color coding

### 💾 **Progress Persistence**
- localStorage-based progress tracking
- Multi-student support with individual progress
- Detailed attempt history and analytics
- Session continuity across browser refreshes

---

*📝 **Changelog maintained by:** LeerLab Development Team*  
*🚀 **Current Status:** Production Ready - All Features Implemented*