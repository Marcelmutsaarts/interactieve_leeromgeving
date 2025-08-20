# Quiz Grid Implementation Plan - RTTI Learning Matrix

**LeerLab v1.24.0 - Revolutionary RTTI-Based Quiz Grid System**

## 📋 **Project Overview**

We vervangen het bestaande quiz systeem volledig met een revolutionair **6-Level RTTI Learning Grid** gebaseerd op Reproductie, Toepassing en Inzicht taxonomie. Elke quiz wordt een gamified leerreis waarbij studenten levels ontgrendelen door 80%+ scores te behalen.

### **🎯 Core Vision**
- **Input**: Gebruikt bestaande sourceContent uit Stap 1 (net zoals Theory/Flashcards)
- **Output**: Complete 6-level grid met 2 varianten per level (12 quizzen totaal)
- **Experience**: Gamified progression door RTTI-levels met special powers
- **Persistence**: Anonymous local storage per student met cross-session continuity

---

## 🏗️ **System Architecture Overview**

### **Data Flow**
```
Stap 1 Content Input → Stap 2 Quiz Knop → AI Grid Generation → Student Grid Interface → Progress Tracking → Feedback System
```

### **Core Components**
1. **QuizGridGenerator** - AI-powered 6-level content generation
2. **GridInterface** - 3×2 visual grid met unlock mechanics
3. **QuizEngine** - Level-specific quiz logic met special powers
4. **ProgressTracker** - Anonymous localStorage-based persistence
5. **FeedbackSystem** - Manual + AI feedback voor content improvement

---

## 💾 **Database Schema Design**

### **Enhanced Environments Table**
```sql
-- Extend existing environments table
ALTER TABLE environments ADD COLUMN quiz_grid_content JSONB;

-- Quiz Grid Content Structure
{
  "sourceContent": "string",
  "gridLevels": {
    "level1": { "type": "reproduction_mc", "quizA": [...], "quizB": [...] },
    "level2": { "type": "reproduction_writing", "quizA": [...], "quizB": [...] },
    "level3": { "type": "application_mc", "quizA": [...], "quizB": [...] },
    "level4": { "type": "application_writing", "quizA": [...], "quizB": [...] },
    "level5": { "type": "insight_mc", "quizA": [...], "quizB": [...] },
    "level6": { "type": "insight_writing", "quizA": [...], "quizB": [...] }
  },
  "metadata": {
    "generatedAt": "timestamp",
    "aiModel": "string",
    "tokenUsage": number,
    "subject": "extracted_subject"
  }
}
```

### **Anonymous Progress Storage (localStorage)**
```typescript
// LocalStorage Schema per shareUrl
interface QuizGridProgress {
  shareUrl: string;
  studentId: string; // UUID generated per browser
  levels: {
    [level: string]: {
      unlocked: boolean;
      completed: boolean;
      highestScore: number;
      attempts: Array<{
        variant: 'A' | 'B';
        score: number;
        timestamp: string;
        answers: Record<number, any>;
      }>;
    };
  };
  currentLevel: number;
  lastActivity: string;
  totalSessionTime: number;
}
```

---

## 🚀 **API Architecture**

### **Generation Endpoint**
```typescript
// POST /api/generate-quiz-grid
interface QuizGridGenerationRequest {
  environmentId: string;
  // sourceContent komt uit de bestaande environment data (Stap 1)
  // Geen aparte content input nodig - gebruikt gewoon environment.content.sourceContent
}

interface QuizGridGenerationResponse {
  success: boolean;
  gridContent: QuizGridContent;
  estimatedDuration: number; // Total completion time estimate
}
```

### **Progress Endpoints**
```typescript
// GET /api/quiz-grid/[shareUrl]/progress?studentId=xxx
// Backup progress to database (optional, for analytics)

// POST /api/quiz-grid/[shareUrl]/submit-answer
interface SubmitAnswerRequest {
  studentId: string;
  level: number;
  variant: 'A' | 'B';
  questionIndex: number;
  answer: string | number;
  specialPowerUsed?: 'fifty_fifty' | 'hint' | 'verify' | 'clarify' | 'check';
}
```

### **Feedback Endpoints**
```typescript
// POST /api/quiz-grid/feedback
interface GridFeedbackRequest {
  environmentId: string;
  level: number;
  variant: 'A' | 'B';
  feedbackType: 'manual' | 'ai';
  feedback: string;
  targetImprovement: 'question_quality' | 'difficulty' | 'clarity' | 'options';
}
```

---

## 🎮 **Component Hierarchy & UI/UX**

### **Main Components Structure**
```
QuizGridActivity
├── GridInterface (3×2 visual grid)
│   ├── GridLevel (×6 - individual level cards)
│   │   ├── LevelStatus (locked/unlocked/completed)
│   │   └── VariantSelector (Quiz A/B modal)
│   └── ProgressIndicator (overall progress bar)
├── QuizInterface (level-specific quiz UI)
│   ├── MCQuizRenderer (Multiple Choice levels)
│   │   ├── QuestionDisplay
│   │   ├── OptionsGrid
│   │   └── SpecialPowerButtons (50/50, Hint)
│   ├── WritingQuizRenderer (Writing levels)
│   │   ├── QuestionDisplay  
│   │   ├── TextAreaInput
│   │   └── SpecialPowerButtons (Verify, Clarify, Check)
│   └── AIFeedbackDisplay (real-time AI responses)
├── ResultScreens
│   ├── VictoryScreen (≥80% - unlock next level)
│   └── FailureScreen (<80% - retry options)
└── ProgressDashboard (optional - student overview)
```

### **🎨 Visual Design Principles**
- **Grid Layout**: 3×2 responsive grid met visual level progression
- **Gamification**: Clear unlock states, achievement animations
- **Color Coding**: Level types (reproduction=green, application=blue, insight=purple)
- **Progress Feedback**: Real-time score tracking, level completion indicators

---

## 📊 **State Management Strategy**

### **React State Architecture**
```typescript
interface QuizGridState {
  // Grid Data
  gridContent: QuizGridContent | null;
  isGenerating: boolean;
  generationProgress: number;
  
  // Student Progress
  studentProgress: QuizGridProgress;
  currentLevel: number | null;
  currentVariant: 'A' | 'B' | null;
  currentQuizState: QuizSessionState | null;
  
  // Special Powers
  availablePowers: SpecialPowerState;
  usedPowers: string[];
  
  // UI State
  showVariantSelector: boolean;
  showResultScreen: boolean;
  resultType: 'victory' | 'failure' | null;
}

interface SpecialPowerState {
  fifty_fifty: boolean;    // MC: Remove 2 wrong answers
  hint: boolean;          // MC: Get AI focus hint
  verify: boolean;        // Writing: Ask clarifying question
  clarify: boolean;       // Writing: Get explanation
  check: boolean;         // Writing: Get intermediate feedback
}

interface QuizSessionState {
  level: number;
  variant: 'A' | 'B';
  questions: QuizQuestion[];
  currentQuestionIndex: number;
  answers: Record<number, any>;
  score: number;
  timeSpent: number;
  startTime: number;
}
```

### **localStorage Integration**
```typescript
// Custom hooks for persistence
const useQuizGridProgress = (shareUrl: string) => {
  const [progress, setProgress] = useState<QuizGridProgress>();
  
  // Auto-save on progress changes
  useEffect(() => {
    if (progress) {
      localStorage.setItem(`quizGrid_${shareUrl}`, JSON.stringify(progress));
    }
  }, [progress, shareUrl]);
  
  // Load on mount
  useEffect(() => {
    const stored = localStorage.getItem(`quizGrid_${shareUrl}`);
    if (stored) {
      setProgress(JSON.parse(stored));
    } else {
      // Initialize new student session
      setProgress(createNewStudentProgress(shareUrl));
    }
  }, [shareUrl]);
  
  return [progress, setProgress] as const;
};
```

---

## 🤖 **AI Integration & Prompt Engineering**

### **Grid Generation Master Prompt**
```typescript
const QUIZ_GRID_GENERATION_PROMPT = `
Je bent een expert onderwijskundige die een complete 6-level RTTI quiz-grid genereert.

RTTI LEVELS:
1. Reproductie - Multiple Choice: Feiten, definities, basiskennis
2. Reproductie - Schrijven: Omschrijven van geleerde concepten  
3. Toepassing - Multiple Choice: Herkennen van concepten in eenvoudige cases
4. Toepassing - Schrijven: Uitleggen waarom concepten toepasbaar zijn
5. Inzicht - Multiple Choice: Analyseren complexe situaties, voorspellen gevolgen
6. Inzicht - Schrijven: Zelfstandig analyseren, combineren, evalueren

VEREISTEN:
- Genereer voor elk level BEIDE varianten (A en B) van 10 vragen
- MC vragen: 4 opties, 1 correct, 3 plausibele distractors
- Schrijfvragen: Open vragen + ideaal modelantwoord voor AI-beoordeling
- Level 5/6: Complexe, nieuwe situaties die hogere-orde denken vereisen

CONTENT INPUT: ${sourceContent}

Genereer complete JSON structure met alle 6 levels × 2 varianten × 10 vragen = 120 vragen totaal.
`;
```

### **Level-Specific Prompt Templates**
```typescript
const LEVEL_PROMPTS = {
  level1_mc: `Genereer 10 reproductie multiple choice vragen over ${subject}.
    Focus: Directe feiten, definities, basiskennis.
    Format: "Wat is...", "Welk kenmerk...", "Noem de..."`,
    
  level2_writing: `Genereer 10 reproductie schrijfvragen over ${subject}.
    Focus: Omschrijven van concepten in eigen woorden.
    Format: "Leg uit wat...", "Omschrijf de kenmerken van..."`,
    
  level5_mc: `Genereer 10 inzicht multiple choice vragen over ${subject}.
    Focus: Complexe nieuwe situaties, gevolgen voorspellen, diepere analyse.
    Vereist: Uitgebreide cases, 4 plausibele opties, gedetailleerde uitleg waarom andere opties fout zijn.`,
    
  // ... etc voor alle levels
};
```

### **Special Powers AI Integration**
```typescript
// AI Hint System (50/50 en Focus Hint)
const generateHint = async (question: string, options: string[]) => {
  const prompt = `Je bent een AI-docent. Geef een korte hint die helpt focussen op het kernprobleem zonder het antwoord te verklappen.
    
    Vraag: ${question}
    Hint:`;
    
  return await callOpenRouter(prompt);
};

// AI Writing Assessment
const assessWritingAnswer = async (question: string, idealAnswer: string, studentAnswer: string) => {
  const prompt = `Beoordeel dit antwoord op een schaal van 0-100 en geef constructieve feedback.
    
    Vraag: ${question}
    Ideaal antwoord: ${idealAnswer}
    Student antwoord: ${studentAnswer}
    
    Geef: Score (0-100) en gedetailleerde feedback met verbeterpunten.`;
    
  return await callOpenRouter(prompt);
};
```

---

## 📈 **Progress Tracking System**

### **Level Unlock Logic**
```typescript
const checkLevelUnlock = (progress: QuizGridProgress, level: number): boolean => {
  if (level === 1) return true; // Level 1 always unlocked
  
  const previousLevel = progress.levels[`level${level - 1}`];
  return previousLevel?.completed && previousLevel?.highestScore >= 80;
};

const updateProgress = (
  progress: QuizGridProgress, 
  level: number, 
  variant: 'A' | 'B', 
  score: number,
  answers: Record<number, any>
) => {
  const levelKey = `level${level}`;
  const attempt = {
    variant,
    score,
    timestamp: new Date().toISOString(),
    answers
  };
  
  // Update level progress
  const levelProgress = progress.levels[levelKey] || {
    unlocked: true,
    completed: false,
    highestScore: 0,
    attempts: []
  };
  
  levelProgress.attempts.push(attempt);
  levelProgress.highestScore = Math.max(levelProgress.highestScore, score);
  levelProgress.completed = score >= 80;
  
  // Unlock next level if current completed
  if (score >= 80 && level < 6) {
    const nextLevelKey = `level${level + 1}`;
    if (!progress.levels[nextLevelKey]) {
      progress.levels[nextLevelKey] = {
        unlocked: true,
        completed: false,
        highestScore: 0,
        attempts: []
      };
    } else {
      progress.levels[nextLevelKey].unlocked = true;
    }
  }
  
  progress.levels[levelKey] = levelProgress;
  progress.lastActivity = new Date().toISOString();
  
  return progress;
};
```

### **Analytics & Progress Insights**
```typescript
interface ProgressAnalytics {
  totalAttempts: number;
  averageScore: number;
  timeSpentPerLevel: Record<number, number>;
  strugglingLevels: number[]; // Levels with <80% after 3+ attempts
  completionRate: number; // Percentage of levels completed
  preferredVariant: 'A' | 'B' | 'mixed';
}

const generateProgressAnalytics = (progress: QuizGridProgress): ProgressAnalytics => {
  // Calculate insights for potential teacher dashboard
  // or student self-reflection
};
```

---

## ⚡ **Special Powers System**

### **Power Implementation**
```typescript
interface SpecialPower {
  id: string;
  name: string;
  description: string;
  applicable: ('mc' | 'writing')[];
  usesPerQuiz: number;
  cooldown?: number;
}

const SPECIAL_POWERS: Record<string, SpecialPower> = {
  fifty_fifty: {
    id: 'fifty_fifty',
    name: '50/50',
    description: 'Verwijder 2 foute antwoorden',
    applicable: ['mc'],
    usesPerQuiz: 1
  },
  hint: {
    id: 'hint', 
    name: 'Vraag de AI-docent',
    description: 'Krijg een focus hint van de AI',
    applicable: ['mc'],
    usesPerQuiz: 1
  },
  clarify: {
    id: 'clarify',
    name: 'Verheldering',
    description: 'Vraag om uitleg van de opdracht',
    applicable: ['writing'],
    usesPerQuiz: 1
  },
  check: {
    id: 'check',
    name: 'Controleer mijn Antwoord',
    description: 'Krijg tussentijdse feedback op je concept',
    applicable: ['writing'],
    usesPerQuiz: 1
  }
};

// Power Usage Logic
const useSpecialPower = async (
  powerId: string,
  context: QuestionContext,
  usedPowers: string[]
): Promise<SpecialPowerResult> => {
  if (usedPowers.includes(powerId)) {
    throw new Error('Power already used in this quiz');
  }
  
  switch (powerId) {
    case 'fifty_fifty':
      return applyFiftyFifty(context.options, context.correctAnswer);
    case 'hint':
      return await generateAIHint(context.question);
    case 'clarify':
      return await getAIClarification(context.question, context.userQuestion);
    case 'check':
      return await getIntermediateFeedback(context.question, context.idealAnswer, context.draftAnswer);
  }
};
```

---

## 🔄 **Feedback System (Manual + AI)**

### **Dual Feedback Architecture**
```typescript
interface FeedbackMode {
  type: 'manual' | 'ai';
  enabled: boolean;
}

interface QuizFeedbackSystem {
  mode: FeedbackMode;
  feedbackHistory: FeedbackEntry[];
  pendingFeedback: PendingFeedback[];
}

// Manual Feedback: Like Flashcards/Theory
const manualFeedback = {
  // Per-question editing
  editQuestion: (level: number, variant: 'A'|'B', questionIndex: number) => void;
  
  // Bulk improvements
  improveLevel: (level: number, improvements: string[]) => void;
  
  // Content regeneration
  regenerateVariant: (level: number, variant: 'A'|'B') => void;
};

// AI Feedback: Intelligent content improvement
const aiFeedback = {
  // Quality assessment
  assessQuestionQuality: async (questions: QuizQuestion[]) => {
    // AI analyzes question clarity, difficulty appropriateness, etc.
  },
  
  // Automatic improvements
  improveQuestionClarity: async (question: QuizQuestion) => {
    // AI rewrites unclear questions
  },
  
  // Difficulty balancing
  adjustDifficulty: async (level: number, direction: 'easier' | 'harder') => {
    // AI regenerates with adjusted complexity
  }
};
```

### **Feedback Integration in UI**
```typescript
// Feedback buttons per level/variant (zoals bij Theory content blocks)
<GridLevel level={1} variant="A">
  <FeedbackControls>
    <button onClick={() => openManualFeedback(1, 'A')}>
      ✏️ Verbeter Vragen
    </button>
    <button onClick={() => openAIFeedback(1, 'A')}>
      🤖 AI Verbetering
    </button>
    <button onClick={() => regenerateVariant(1, 'A')}>
      🔄 Nieuwe Variatie
    </button>
  </FeedbackControls>
</GridLevel>
```

---

## 🔧 **Integration Roadmap**

### **Phase 1: Core Infrastructure (Week 1)**
1. **Database Schema Updates**
   - Extend environments table met quiz_grid_content
   - Test localStorage integration patterns
   
2. **Basic Component Structure**
   - QuizGridActivity base component
   - GridInterface 3×2 layout
   - Basic navigation between grid and quiz

3. **AI Generation Foundation**
   - Master generation prompt
   - Basic 6-level content structure
   - Initial API endpoint

### **Phase 2: Grid Logic & Progress (Week 2)**
1. **Progress Tracking System**
   - localStorage persistence
   - Level unlock mechanics
   - Cross-session continuity
   
2. **Quiz Engine Core**
   - Level-specific quiz renderers
   - Answer submission & scoring
   - Victory/Failure screens

3. **Special Powers Framework**
   - Power availability tracking
   - Basic power implementations
   - Usage restrictions

### **Phase 3: AI Enhancement & Polish (Week 3)**
1. **Advanced AI Integration**
   - Special power AI responses
   - Writing assessment system
   - Hint generation system

2. **Feedback System**
   - Manual feedback interface
   - AI feedback integration
   - Content regeneration

3. **UI/UX Polish**
   - Gamification animations
   - Visual feedback systems
   - Mobile responsiveness
   - Performance optimization

### **Phase 4: Testing & Launch (Week 4)**
1. **Comprehensive Testing**
   - Cross-browser localStorage testing
   - AI response quality validation
   - Performance under load

2. **Documentation & Training**
   - Teacher guidance materials
   - Student instruction flows
   - Technical documentation

---

## 🎯 **Implementation Priorities**

### **Must-Have (MVP)**
- [ ] Complete 6-level grid generation
- [ ] Basic unlock progression (80% threshold)
- [ ] localStorage progress persistence
- [ ] A/B variant selection
- [ ] Victory/Failure result screens

### **Should-Have (V1.0)**
- [ ] All 5 special powers implemented
- [ ] AI writing assessment
- [ ] Manual feedback system
- [ ] Mobile-responsive design

### **Could-Have (V1.1)**
- [ ] AI feedback system
- [ ] Progress analytics dashboard
- [ ] Teacher insight tools
- [ ] Advanced gamification (XP, badges)

### **Won't-Have (Future)**
- [ ] User accounts/authentication
- [ ] Multi-student classrooms
- [ ] Advanced AI tutoring
- [ ] Video/audio content integration

---

## 📊 **Success Metrics**

### **Technical Metrics**
- **Generation Time**: <30 seconds voor complete 6-level grid
- **Progress Persistence**: 100% reliability across sessions
- **AI Response Quality**: >90% teacher satisfaction op feedback
- **Performance**: <2s load time voor grid interface

### **Educational Metrics**
- **Student Engagement**: Time spent per level
- **Learning Progression**: % students reaching Level 6
- **Difficulty Balance**: Average attempts per level unlock
- **Teacher Adoption**: Feedback system usage rates

---

## ⚠️ **Risk Management**

### **Technical Risks**
1. **AI Generation Complexity**: Level 5/6 might be too complex → Fallback prompts
2. **localStorage Limits**: Large progress data → Compression strategies
3. **Cross-browser Compatibility**: Safari localStorage issues → Polyfills

### **Educational Risks**
1. **Difficulty Spikes**: Level progression too hard → Adaptive difficulty
2. **Content Quality**: AI-generated questions poor quality → Human review system
3. **Motivation Loss**: Students stuck on levels → Hint systems, alternative paths

### **Mitigation Strategies**
- **Extensive Testing**: Multi-browser, multi-student scenarios
- **Teacher Feedback Loops**: Regular content quality assessment
- **Analytics Monitoring**: Track student drop-off points
- **Fallback Systems**: Manual override options for teachers

---

## 🚀 **Conclusion**

Dit **RTTI Quiz Grid systeem** wordt een revolutionaire toevoeging aan LeerLab. Het combineert evidence-based pedagogie met moderne gamification en AI-powered personalization. 

**Key Innovation Points:**
- **Taxonomie-Driven**: RTTI levels zorgen voor meaningful learning progression
- **Gamified Experience**: Unlock mechanics motiveren student engagement
- **AI-Enhanced**: Special powers en feedback geven next-level learning support
- **Anonymous & Persistent**: Eenvoudige maar krachtige progress tracking

**Ready for Implementation!** 🎯

---

**Status**: 📋 Ready for Development  
**Estimated Timeline**: 3-4 weeks full implementation  
**Team Requirements**: 1 Full-stack developer + AI prompt engineering  
**Last Updated**: Januari 2025