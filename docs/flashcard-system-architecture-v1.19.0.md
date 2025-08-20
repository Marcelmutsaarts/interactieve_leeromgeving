# Flashcard System Architecture v1.19.0

> **COMPLETE TECHNICAL GUIDE**: Everything you need to understand, maintain, and extend the 5-mode flashcard learning system.

## 🎯 **System Overview**

### What We Built
A revolutionary flashcard learning system with **5 distinct learning modes**, each optimized for different learning styles and cognitive approaches. The system features:

- **📖 Study Mode**: Free exploration with grid layout
- **🎯 Practice Mode**: Focused spaced repetition
- **🔄 Reverse Mode**: Definition → concept learning  
- **✍️ Write Mode**: AI-powered answer checking
- **🎮 Match Mode**: Gamified drag & drop learning

### Key Technical Achievements
- **Data-Driven Architecture**: Fully configurable via `FlashcardConfig` interface
- **Real-Time Progress Integration**: SSE-based generation tracking
- **AI-Powered Assessment**: Intelligent answer checking with education level adaptation
- **Modern UI/UX**: Framer Motion animations, responsive design
- **Flexible Mode System**: Easy to add new learning modes

---

## 🏗️ **Architecture Deep Dive**

### 1. Data Flow Architecture

```
Builder → ActivitySelector → FlashcardConfig → AI Generation → Student Interface
    ↓                            ↓                     ↓              ↓
Mode Selection            cardCount             SSE Progress    5 Learning Modes
enabledModes             difficulty            Real-time        Dynamic Rendering
```

### 2. Core Components Structure

```
📦 Flashcard System
├── 🎛️ Configuration Layer
│   ├── FlashcardConfig (types/builder.ts)
│   ├── ActivitySelector UI (components/builder/steps/)
│   └── Mode Selection Cards
├── 🤖 AI Generation Layer  
│   ├── Prompt Templates (lib/openrouter.ts)
│   ├── SSE Progress (src/app/api/generate/route.ts)
│   └── Education Level Integration
├── 🎨 Student Interface Layer
│   ├── FlashcardsActivity (main component)
│   ├── FlashcardMiniNavigation (mode switcher)
│   └── 5 Mode Components
└── 🔄 State Management
    ├── Custom Events ('flashcard-mode-change')
    ├── Mode State Management
    └── Card Progress Tracking
```

---

## 📊 **Configuration System**

### FlashcardConfig Interface
```typescript
// Located: types/builder.ts
export interface FlashcardConfig extends ActivityConfig {
  cardCount: number;                           // 10-20 cards
  difficulty: 'easy' | 'medium' | 'hard';     // AI complexity
  spacedRepetitionEnabled: boolean;            // Future: SRS algorithm
  initialInterval: number;                     // Future: SRS timing
  maxInterval: number;                         // Future: SRS max
  easeFactor: number;                          // Future: SRS difficulty
  lapses: number;                              // Future: SRS forgetting
  enabledModes: ('study' | 'practice' | 'reverse' | 'write' | 'match')[];
}
```

### Builder Integration
```typescript
// Default configuration when flashcards selected
case 'flashcards':
  return {
    cardCount: 15,
    enabledModes: ['study', 'practice'] // Start with basics
  }
```

---

## 🤖 **AI Generation System**

### 1. Dynamic Prompt Generation
```typescript
// Located: lib/openrouter.ts - generateActivitySpecificPrompt()
function generateActivitySpecificPrompt(activityId: string, content: string, config: any) {
  if (activityId === 'flashcards') {
    const flashcardConfig = config.flashcards;
    return `Maak ${flashcardConfig.cardCount} flashcards over: ${content}.
    
    MODES ENABLED: ${flashcardConfig.enabledModes.join(', ')}
    ${flashcardConfig.enabledModes.includes('reverse') ? 'BIDIRECTIONAL: Include both directions' : ''}
    ${flashcardConfig.enabledModes.includes('write') ? 'SHORT ANSWERS: Keep answers concise for typing' : ''}
    ${flashcardConfig.enabledModes.includes('match') ? 'MATCHING PAIRS: Create distinct concepts and definitions' : ''}
    `;
  }
}
```

### 2. SSE Progress Integration
```typescript
// Located: src/app/api/generate/route.ts - generateFlashcardsWithProgress()
async function generateFlashcardsWithProgress(
  flashcardConfig: any,
  topic: string,
  sourceContent: string,
  educationLevel?: string,
  sessionId?: string
): Promise<any> {
  
  // Send start progress
  sendProgressUpdate(sessionId, {
    type: 'step_start',
    stepId: 'generate_flashcards',
    stepTitle: 'Flashcards genereren',
    stepDescription: `${flashcardConfig.cardCount} flashcards maken voor ${flashcardConfig.enabledModes.length} leermodi`
  });
  
  // Generate with AI
  const result = await generateLearningContent(generationRequest);
  
  // Send completion  
  sendProgressUpdate(sessionId, {
    type: 'step_complete',
    stepId: 'generate_flashcards',
    stepTitle: 'Flashcards genereren',
    stepDescription: `${flashcardsGenerated} flashcards succesvol gegenereerd`
  });
}
```

---

## 🎮 **5-Mode Learning System**

### Mode Architecture
Each mode is a self-contained React component with standardized props:

```typescript
interface ModeProps {
  cards: any[];
  primaryColor: string;
  secondaryColor: string; 
  textColor: string;
  // Mode-specific props...
}
```

### 1. 📖 Study Mode (Grid Exploration)
```typescript
// Features:
- Grid layout (1-4 columns based on screen size)
- Individual card flip state management
- 3D CSS transforms for card animations
- Viewed state tracking with visual indicators
- Free exploration, no forced sequence

// Key Implementation:
const [flippedCards, setFlippedCards] = useState<Set<number>>(new Set());
const toggleCard = (index: number) => {
  const newFlipped = new Set(flippedCards);
  if (newFlipped.has(index)) {
    newFlipped.delete(index);
  } else {
    newFlipped.add(index);
  }
  setFlippedCards(newFlipped);
};
```

### 2. 🎯 Practice Mode (Spaced Repetition)
```typescript
// Features:
- Single card focus with navigation
- Linear progression through cards
- Click-to-flip interaction
- Progress indicators (X of Y cards)
- Prepared for future SRS integration

// Key Implementation:
const [currentCard, setCurrentCard] = useState(0);
const [isFlipped, setIsFlipped] = useState(false);
const nextCard = () => {
  if (currentCard < cards.length - 1) {
    setCurrentCard(currentCard + 1);
    setIsFlipped(false); // Reset flip state
  }
};
```

### 3. 🔄 Reverse Mode (Definition → Concept)
```typescript
// Features:
- Shows definition first, concept second (reversed)
- Different color scheme (secondary → primary gradient)
- Same mechanics as Practice Mode but reversed content
- Optimized for "definition to term" learning

// Key Implementation:
// Front shows card.back (definition)
// Back shows card.front (concept/term)
<div className="front">
  <div style={{ color: secondaryColor }}>💡 Definitie</div>
  <div>{card.back}</div> {/* REVERSED! */}
</div>
<div className="back">
  <div style={{ color: primaryColor }}>📚 Begrip</div>
  <div>{card.front}</div> {/* REVERSED! */}
</div>
```

### 4. ✍️ Write Mode (AI-Powered Assessment)
```typescript
// Features:
- Text input for user answers
- Real-time AI answer checking
- 0-100 scoring system with partial credit
- Education level adapted feedback
- Hint system and skip functionality
- Dual feedback display (correct answer + AI feedback)

// Key Implementation:
const checkAnswer = async () => {
  const response = await fetch('/api/check-answer', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      question: currentCard.front,
      correctAnswer: currentCard.back,
      userAnswer: userInput,
      educationLevel: 'hbo' // From config
    })
  });
  
  const result = await response.json();
  setAiScore(result.score);
  setAiFeedback(result.feedback);
  setShowResult(true);
};
```

### 5. 🎮 Match Mode (Drag & Drop Game)
```typescript
// Features:
- Shuffled terms and definitions in separate columns
- HTML5 Drag & Drop API
- Real-time match validation
- Auto-remove incorrect matches after 2 seconds
- Score tracking and completion celebration
- Reset functionality

// Key Implementation:
const handleDrop = (e: React.DragEvent, definition: any) => {
  const draggedTerm = JSON.parse(e.dataTransfer.getData('text/plain'));
  
  if (draggedTerm.id === definition.id) {
    // Correct match
    setMatches(prev => [...prev, { term: draggedTerm, definition }]);
    setShuffledTerms(prev => prev.filter(t => t.id !== draggedTerm.id));
    setShuffledDefinitions(prev => prev.filter(d => d.id !== definition.id));
  } else {
    // Incorrect match - show feedback then remove
    setIncorrectMatches(prev => [...prev, { term: draggedTerm, definition }]);
    setTimeout(() => {
      setIncorrectMatches(prev => 
        prev.filter(m => !(m.term.id === draggedTerm.id && m.definition.id === definition.id))
      );
    }, 2000);
  }
};
```

---

## 🔄 **State Management & Communication**

### 1. Mode Switching System
```typescript
// Custom Browser Events for loose coupling
const handleModeChange = (event: CustomEvent) => {
  setCurrentMode(event.detail);
  // Reset all card-specific state
  setCurrentCard(0);
  setIsFlipped(false);
};

window.addEventListener('flashcard-mode-change', handleModeChange);

// Dispatched from FlashcardMiniNavigation
window.dispatchEvent(new CustomEvent('flashcard-mode-change', { detail: mode }));
```

### 2. Mini Navigation Component
```typescript
// FlashcardMiniNavigation - Sticky mode switcher
const flashcardModes = [
  { key: 'study', label: '📖 Leermodus', desc: 'Vrij verkennen' },
  { key: 'practice', label: '🎯 Oefenmodus', desc: 'Begrip → definitie' },
  { key: 'reverse', label: '🔄 Omgekeerde modus', desc: 'Definitie → begrip' },
  { key: 'write', label: '✍️ Schrijfmodus', desc: 'Type het antwoord' },
  { key: 'match', label: '🎮 Matchmodus', desc: 'Drag & drop spel' }
];
```

---

## 🎯 **AI Answer Checking System**

### API Endpoint: `/api/check-answer`
```typescript
// Complete AI-powered assessment with education level adaptation

const prompt = `Je bent een enthousiaste en ondersteunende docent die leerlingen helpt leren op ${educationLevel} niveau.

VRAAG: "${question}"
CORRECT ANTWOORD: "${correctAnswer}"
LEERLING ANTWOORD: "${userAnswer}"

Beoordeel het antwoord volgens deze criteria:
- Is de kern van het antwoord correct?
- Zijn de belangrijkste concepten aanwezig? 
- Accepteer verschillende formuleringen
- Accepteer spelfouten en kleine taalfouten
- Geef punten voor gedeeltelijk correcte antwoorden

FEEDBACK STRUCTUUR (altijd een hele alinea):
1. Begin ALTIJD met: "Je scoort hier [X] punten!"
2. Leg uit waarom deze score
3. Geef inhoudelijke context en verdieping
4. Voor correcte antwoorden: extra interessante feiten
5. Voor incorrecte antwoorden: wat er beter kan
6. Eindig met bemoediging of vervolgvraag

Scoring:
- 80-100: Volledig correct → isCorrect: true
- 60-79: Grotendeels correct → isCorrect: true  
- 40-59: Gedeeltelijk correct → isCorrect: false
- 0-39: Incorrect → isCorrect: false`;
```

### Response Format
```typescript
{
  "isCorrect": true/false,
  "score": 0-100,
  "feedback": "Uitgebreide alinea feedback (5-8 zinnen)",
  "explanation": "Extra interessante achtergrondinformatie"
}
```

---

## 🔧 **Progress System Integration**

### The Problem We Solved
**Issue**: Old hardcoded `FLASHCARD_GENERATION_STEPS` conflicted with new dynamic SSE system
**Symptom**: "Concepten extraheren", "Definities genereren" appeared instead of "Flashcards genereren"

### The Solution
```typescript
// REMOVED: Old hardcoded steps in components/builder/progress/types.ts
export const FLASHCARD_GENERATION_STEPS = [
  { id: 'extract_concepts', title: 'Concepten extraheren' },
  { id: 'generate_definitions', title: 'Definities genereren' }, 
  { id: 'create_flashcards', title: 'Flashcards maken' },
  { id: 'save_flashcards', title: 'Flashcards opslaan' }
];

// ADDED: Dynamic step generation in CustomizationPanel.tsx
if (formData.selectedActivities.includes('flashcards')) {
  const flashcardStep = {
    id: 'generate_flashcards', // Must match API stepId!
    title: 'Flashcards genereren',
    description: `${cardCount} flashcards maken voor ${enabledModes.length} leermodi`
  }
  allSteps.push(flashcardStep);
}
```

### Key Technical Details
1. **stepId Matching**: API uses `'generate_flashcards'`, frontend must match exactly
2. **Dynamic Description**: Shows actual card count and enabled modes
3. **SSE Integration**: Real-time updates during generation process
4. **Error Handling**: Progress indicator shows errors if generation fails

---

## 🚀 **How to Add New Learning Modes**

### Step 1: Define Mode in Config
```typescript
// types/builder.ts - Add new mode to enabledModes array
enabledModes: ('study' | 'practice' | 'reverse' | 'write' | 'match' | 'YOUR_NEW_MODE')[];
```

### Step 2: Create Mode Component
```typescript
// New file: YourNewMode.tsx
function YourNewMode({ cards, primaryColor, secondaryColor, textColor }: ModeProps) {
  // Your mode logic here
  return (
    <div className="your-mode-container">
      {/* Your mode UI here */}
    </div>
  );
}
```

### Step 3: Add to Main Component
```typescript
// StudentInterface.tsx - Add to renderModeContent()
const renderModeContent = () => {
  switch (currentMode) {
    case 'study': return <StudyMode {...props} />;
    case 'practice': return <PracticeMode {...props} />;
    case 'reverse': return <ReverseMode {...props} />;
    case 'write': return <WriteMode {...props} />;
    case 'match': return <MatchMode {...props} />;
    case 'YOUR_NEW_MODE': return <YourNewMode {...props} />; // ADD THIS
    default: return <StudyMode {...props} />;
  }
};
```

### Step 4: Add to Mini Navigation
```typescript
// FlashcardMiniNavigation - Add to flashcardModes array
const flashcardModes = [
  // ... existing modes
  { 
    key: 'YOUR_NEW_MODE', 
    label: '🎲 Your Mode', 
    desc: 'Mode description',
    category: 'basis|uitdaging|spel'
  }
];
```

### Step 5: Update AI Prompts (Optional)
```typescript
// lib/openrouter.ts - Add mode-specific AI instructions
if (flashcardConfig.enabledModes.includes('YOUR_NEW_MODE')) {
  additionalInstructions += 'SPECIFIC INSTRUCTIONS for your mode...';
}
```

---

## 📱 **UI/UX Design System**

### Color System
```typescript
// Consistent with LeerLab purple theme
primaryColor: '#7C3AED'    // LeerLab dark purple
secondaryColor: '#4F46E5'  // LeerLab light purple
textColor: 'white'         // Smart contrast adaptation
```

### Animation Standards
```typescript
// Framer Motion patterns used throughout
const cardFlipAnimation = {
  animate: { rotateY: isFlipped ? 180 : 0 },
  transition: { duration: 0.6, type: "spring", stiffness: 100 }
};

const hoverEffect = {
  whileHover: { scale: 1.02 },
  transition: { duration: 0.2 }
};
```

### Responsive Design
```typescript
// Grid system for Study Mode
className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"

// Mobile-first approach throughout
// Tailwind breakpoints: sm:640px md:768px lg:1024px xl:1280px
```

---

## 🧪 **Testing & Debugging**

### Debug Logging Pattern
```typescript
// Consistent logging throughout system
console.log('🗃️ Flashcard Mode Switch:', { from: oldMode, to: newMode });
console.log('🎯 Answer Check Result:', { score, isCorrect, feedback: feedback.substring(0, 50) });
console.log('📊 Progress Update:', { stepId, stepTitle, progress });
```

### Common Issues & Solutions

#### Issue: Cards not flipping
**Cause**: CSS `backface-visibility: hidden` missing
**Solution**: Add `backface-hidden` class to card faces

#### Issue: Progress step not showing
**Cause**: stepId mismatch between API and frontend
**Solution**: Verify `generate_flashcards` exactly matches in both places

#### Issue: AI feedback not working
**Cause**: Missing educationLevel in API request
**Solution**: Ensure educationLevel passed from form data

---

## 📈 **Performance Optimizations**

### Card Rendering
- Use `key={index}` for stable React reconciliation
- Memoize card flip states with `useState<Set<number>>`
- Lazy load card images if added in future

### AI Answer Checking
- Debounce user input to prevent excessive API calls
- Cache results for repeated questions
- Timeout handling for slow API responses

### Animation Performance
- Use CSS transforms instead of layout changes
- Hardware acceleration with `will-change: transform`
- Framer Motion's optimized animation engine

---

## 🔒 **Security Considerations**

### AI Answer Checking
- Input sanitization for user answers
- Rate limiting on `/api/check-answer` endpoint
- Proper error handling without exposing internals

### Content Generation
- Validate flashcard count limits (10-20 cards)
- Sanitize user input content
- Proper token limits for AI requests

---

## 🎯 **Future Enhancements**

### Spaced Repetition System
```typescript
// Already prepared in FlashcardConfig interface
spacedRepetitionEnabled: boolean;
initialInterval: number;      // Days until first review
maxInterval: number;          // Maximum days between reviews  
easeFactor: number;           // Difficulty multiplier
lapses: number;               // Times forgotten
```

### Analytics & Progress Tracking
- Track time spent per mode
- Success rates per learning mode
- Long-term retention metrics
- Adaptive difficulty based on performance

### Enhanced AI Features
- Generate hints for Write Mode
- Adaptive question difficulty
- Personalized feedback based on learning patterns
- Multi-language support

---

## ✅ **Deployment Checklist**

When deploying flashcard system updates:

- [ ] Test all 5 modes in different browsers
- [ ] Verify AI answer checking with different education levels
- [ ] Confirm progress integration works with SSE
- [ ] Check responsive design on mobile/tablet
- [ ] Test error handling (network failures, AI errors)
- [ ] Verify TypeScript types are correct
- [ ] Update relevant documentation
- [ ] Add changelog entry

---

## 📚 **Related Documentation**

- `docs/data-driven-architecture.md` - Overall system architecture
- `docs/leerlab-design-system.md` - UI/UX design standards  
- `docs/real-time-progress-system-architecture.md` - SSE progress system
- `CHANGELOG.md` - All system changes and versions

---

**🎉 Congratulations!** You now have a complete understanding of the LeerLab Flashcard System. This architecture is designed to be maintainable, extensible, and performant. Happy coding! 🚀 