# 🚀 Adding New Activities with Real-Time Progress

**Step-by-step guide voor het toevoegen van nieuwe leeractiviteiten (Quiz, Flashcards, etc.) met live progress tracking.**

## 📋 **Implementation Checklist**

Wanneer je een nieuwe activiteit type toevoegt, volg deze checklist:

- [ ] **1. Progress Steps** - Definieer welke stappen de gebruiker moet zien
- [ ] **2. Step Templates** - Voeg steps toe aan `CustomizationPanel.tsx`
- [ ] **3. API Progress Events** - Verstuur SSE events vanuit `/api/generate/route.ts`  
- [ ] **4. Generator Functions** - Implementeer progress-aware generation logic
- [ ] **5. UI Components** - Maak activity-specific configuration panels
- [ ] **6. Type Definitions** - Update TypeScript types
- [ ] **7. Testing** - Verificeer live progress werkt correct

---

## 📝 **Example: Adding Quiz Activity**

### **1. Define Progress Steps**

**Eerst bepalen welke stappen de gebruiker moet zien:**

```typescript
// Quiz generatie stappen:
// 1. Quiz configuratie valideren
// 2. Vraagtypen bepalen  
// 3. Vragen genereren (individueel)
// 4. Antwoordopties genereren
// 5. Quiz assembleren
```

### **2. Add Step Templates**

**In `components/builder/steps/CustomizationPanel.tsx`:**

```typescript
// Around line 240 - Add quiz steps
if (hasQuiz) {
  const quizConfig = formData.activityConfigs?.quiz
  const questionCount = quizConfig?.questionCount || 5
  
  // Base quiz steps
  allSteps.push(
    { 
      id: 'validate_quiz_config', 
      title: 'Quiz configuratie valideren', 
      type: 'validation' 
    },
    { 
      id: 'determine_question_types', 
      title: 'Vraagtypen bepalen', 
      type: 'quiz_preparation' 
    }
  )
  
  // Individual question steps (dynamic based on questionCount)
  for (let i = 1; i <= questionCount; i++) {
    allSteps.push({
      id: `generate_quiz_question_${i}`,
      title: `Vraag ${i} van ${questionCount} genereren`,
      type: 'quiz_generation'
    })
  }
  
  // Final quiz steps
  allSteps.push(
    { 
      id: 'generate_quiz_answers', 
      title: 'Antwoordopties genereren', 
      type: 'quiz_answers' 
    },
    { 
      id: 'assemble_quiz', 
      title: 'Quiz assembleren', 
      type: 'quiz_finalization' 
    }
  )
}
```

### **3. Update Type Definitions**

**In `types/builder.ts`:**

```typescript
// Add new step types
export type StepType = 
  | 'validation' 
  | 'extraction' 
  | 'preparation' 
  | 'content_generation'
  | 'quiz_preparation'     // NEW
  | 'quiz_generation'      // NEW  
  | 'quiz_answers'         // NEW
  | 'quiz_finalization'    // NEW
  | 'storage' 
  | 'finalization'

// Add quiz configuration
export interface QuizConfig {
  questionCount: number
  questionTypes: ('multiple_choice' | 'true_false' | 'open_question')[]
  difficulty: 'easy' | 'medium' | 'hard'
  includeExplanations: boolean
}

// Update ActivityConfigs  
export interface ActivityConfigs {
  theory?: TheoryConfig
  quiz?: QuizConfig      // NEW
  flashcards?: FlashcardConfig
}
```

### **4. Add API Progress Events**

**In `src/app/api/generate/route.ts`:**

```typescript
// Around line 350 - Add quiz processing
if (selectedActivities.includes('quiz')) {
  console.log('🧠 Processing quiz with progress tracking...')
  
  const quizConfig = builderData.activityConfigs?.quiz
  if (!quizConfig) {
    sendProgress('validate_quiz_config', 'Quiz configuratie valideren', 'step_error', 'Quiz configuratie ontbreekt')
    throw new Error('Quiz configuratie is vereist')
  }
  
  // Step 1: Validate quiz config
  sendProgress('validate_quiz_config', 'Quiz configuratie valideren', 'step_start')
  
  const quizRequest = {
    sourceContent: builderData.sourceContent,
    topic,
    quizConfig,
    teacherName: builderData.customization?.teacherName,
    educationLevel: builderData.customization?.educationLevel
  }
  
  sendProgress('validate_quiz_config', 'Quiz configuratie valideren', 'step_complete', 'Quiz configuratie gevalideerd')
  
  // Step 2: Generate quiz with progress
  const quizResult = await generateQuizWithProgress(quizRequest, sessionId)
  
  if (quizResult.success) {
    // Store quiz in generated content
    generatedContent.push({
      type: 'quiz',
      content: quizResult.quizContent,
      metadata: {
        questionCount: quizResult.questionCount,
        generationTime: quizResult.generationTime
      }
    })
    
    console.log(`✅ Quiz generated with ${quizResult.questionCount} questions`)
  } else {
    console.error('❌ Quiz generation failed')
    sendProgress('assemble_quiz', 'Quiz assembleren', 'step_error', 'Quiz generatie mislukt')
  }
}
```

### **5. Implement Progress-Aware Generation**

**Create `lib/quiz-generator.ts`:**

```typescript
import { sendProgressUpdate } from './sse-progress'

export interface QuizGenerationRequest {
  sourceContent: string
  topic: string
  quizConfig: QuizConfig
  teacherName?: string
  educationLevel?: string
}

export async function generateQuizWithProgress(
  request: QuizGenerationRequest, 
  sessionId?: string
): Promise<any> {
  const startTime = Date.now()
  
  try {
    // Step 1: Determine question types
    if (sessionId) {
      sendProgressUpdate(sessionId, {
        type: 'step_start',
        stepId: 'determine_question_types',
        stepTitle: 'Vraagtypen bepalen',
        progress: 0,
        timestamp: Date.now()
      } as any)
    }
    
    const questionTypes = await determineQuestionTypes(request)
    
    if (sessionId) {
      sendProgressUpdate(sessionId, {
        type: 'step_complete',
        stepId: 'determine_question_types', 
        stepTitle: 'Vraagtypen bepalen',
        progress: 100,
        timestamp: Date.now()
      } as any)
    }
    
    // Step 2: Generate individual questions with progress
    const questions = []
    const questionCount = request.quizConfig.questionCount
    
    for (let i = 1; i <= questionCount; i++) {
      const stepId = `generate_quiz_question_${i}`
      
      if (sessionId) {
        sendProgressUpdate(sessionId, {
          type: 'step_start',
          stepId,
          stepTitle: `Vraag ${i} van ${questionCount} genereren`,
          progress: 0,
          timestamp: Date.now()
        } as any)
      }
      
      const question = await generateSingleQuestion(
        request.sourceContent,
        request.topic,
        questionTypes[i - 1] || 'multiple_choice',
        request.quizConfig
      )
      
      questions.push(question)
      
      if (sessionId) {
        sendProgressUpdate(sessionId, {
          type: 'step_complete',
          stepId,
          stepTitle: `Vraag ${i} voltooid`,
          progress: 100,
          timestamp: Date.now()
        } as any)
      }
      
      // Small delay for UI updates
      await new Promise(resolve => setTimeout(resolve, 300))
    }
    
    // Step 3: Generate answer options
    if (sessionId) {
      sendProgressUpdate(sessionId, {
        type: 'step_start',
        stepId: 'generate_quiz_answers',
        stepTitle: 'Antwoordopties genereren', 
        progress: 0,
        timestamp: Date.now()
      } as any)
    }
    
    const questionsWithAnswers = await generateAnswerOptions(questions, request.quizConfig)
    
    if (sessionId) {
      sendProgressUpdate(sessionId, {
        type: 'step_complete',
        stepId: 'generate_quiz_answers',
        stepTitle: 'Antwoordopties voltooid',
        progress: 100,
        timestamp: Date.now()
      } as any)
    }
    
    // Step 4: Assemble final quiz
    if (sessionId) {
      sendProgressUpdate(sessionId, {
        type: 'step_start',
        stepId: 'assemble_quiz',
        stepTitle: 'Quiz assembleren',
        progress: 0,
        timestamp: Date.now()
      } as any)
    }
    
    const quizContent = {
      title: `Quiz: ${request.topic}`,
      questions: questionsWithAnswers,
      config: request.quizConfig,
      metadata: {
        generatedAt: new Date().toISOString(),
        questionCount: questions.length,
        generationTime: Date.now() - startTime
      }
    }
    
    if (sessionId) {
      sendProgressUpdate(sessionId, {
        type: 'step_complete',
        stepId: 'assemble_quiz',
        stepTitle: 'Quiz gereed!',
        progress: 100,
        timestamp: Date.now()
      } as any)
    }
    
    return {
      success: true,
      quizContent,
      questionCount: questions.length,
      generationTime: Date.now() - startTime
    }
    
  } catch (error) {
    console.error('❌ Quiz generation failed:', error)
    
    // Send error event for current step
    if (sessionId) {
      sendProgressUpdate(sessionId, {
        type: 'step_error',
        stepId: 'generate_quiz',
        stepTitle: 'Quiz generatie gefaald',
        progress: 0,
        timestamp: Date.now(),
        error: error instanceof Error ? error.message : 'Unknown error'
      } as any)
    }
    
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Helper functions
async function determineQuestionTypes(request: QuizGenerationRequest) {
  // Implementation for determining question types based on content
  return request.quizConfig.questionTypes
}

async function generateSingleQuestion(sourceContent: string, topic: string, type: string, config: QuizConfig) {
  // Implementation for generating a single question
  // This would use OpenRouter API similar to theory content blocks
  return {
    type,
    question: `Generated question for ${topic}`,
    explanation: config.includeExplanations ? 'Explanation...' : undefined
  }
}

async function generateAnswerOptions(questions: any[], config: QuizConfig) {
  // Implementation for generating answer options for each question
  return questions.map(q => ({
    ...q,
    options: ['Option A', 'Option B', 'Option C', 'Option D'],
    correctAnswer: 0
  }))
}
```

### **6. Create Quiz Configuration UI**

**Create `components/builder/quiz/QuizConfigPanel.tsx`:**

```typescript
import { QuizConfig } from '../../../types/builder'

interface QuizConfigPanelProps {
  config: QuizConfig
  onChange: (config: QuizConfig) => void
  isOpen: boolean
}

export default function QuizConfigPanel({ config, onChange, isOpen }: QuizConfigPanelProps) {
  if (!isOpen) return null
  
  return (
    <div className="bg-white rounded-lg border p-6 space-y-6">
      <h3 className="text-lg font-semibold text-gray-900">Quiz Configuratie</h3>
      
      {/* Question Count */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Aantal vragen
        </label>
        <input
          type="number"
          min="1"
          max="20"
          value={config.questionCount}
          onChange={(e) => onChange({
            ...config,
            questionCount: parseInt(e.target.value) || 5
          })}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-purple-500 focus:border-purple-500"
        />
      </div>
      
      {/* Question Types */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Vraagtypen
        </label>
        <div className="space-y-2">
          {[
            { id: 'multiple_choice', label: 'Meerkeuzevragen' },
            { id: 'true_false', label: 'Waar/Onwaar vragen' },
            { id: 'open_question', label: 'Open vragen' }
          ].map(type => (
            <label key={type.id} className="flex items-center">
              <input
                type="checkbox"
                checked={config.questionTypes.includes(type.id as any)}
                onChange={(e) => {
                  const types = e.target.checked
                    ? [...config.questionTypes, type.id as any]
                    : config.questionTypes.filter(t => t !== type.id)
                  onChange({ ...config, questionTypes: types })
                }}
                className="mr-2 text-purple-600 focus:ring-purple-500"
              />
              {type.label}
            </label>
          ))}
        </div>
      </div>
      
      {/* Include Explanations */}
      <div>
        <label className="flex items-center">
          <input
            type="checkbox"
            checked={config.includeExplanations}
            onChange={(e) => onChange({
              ...config,
              includeExplanations: e.target.checked
            })}
            className="mr-2 text-purple-600 focus:ring-purple-500"
          />
          Uitleg bij antwoorden toevoegen
        </label>
      </div>
    </div>
  )
}
```

### **7. Update Activity Selector**

**In `components/builder/steps/ActivitySelector.tsx`:**

```typescript
// Add quiz to activity options (around line 30)
const activityOptions = [
  {
    id: 'theory',
    icon: BookOpenIcon,
    title: 'Theory',
    description: 'Uitgebreide theoretische uitleg met content blocks'
  },
  {
    id: 'quiz',           // NEW
    icon: QuestionMarkCircleIcon,  // NEW
    title: 'Quiz',       // NEW
    description: 'Interactieve vragen om kennis te toetsen'  // NEW
  },
  {
    id: 'flashcards',
    icon: RectangleStackIcon,
    title: 'Flashcards', 
    description: 'Flashcards voor het inoefenen van begrippen'
  }
]

// Add default quiz config (around line 80)
const getDefaultConfig = (activityId: string) => {
  switch (activityId) {
    case 'theory':
      return {
        selectedContentBlocks: ['kernconcept'],
        settings: { detailLevel: 3, includeExamples: true }
      }
    case 'quiz':           // NEW
      return {             // NEW
        questionCount: 5,  // NEW
        questionTypes: ['multiple_choice'], // NEW
        difficulty: 'medium',               // NEW
        includeExplanations: true           // NEW
      }                    // NEW
    case 'flashcards':
      return {
        cardCount: 10,
        includeDefinitions: true
      }
    default:
      return {}
  }
}

// Add quiz config panel rendering (around line 200)
{activityId === 'quiz' && (
  <QuizConfigPanel
    config={config as QuizConfig}
    onChange={(newConfig) => updateActivityConfig(activityId, newConfig)}
    isOpen={expandedActivities.includes(activityId)}
  />
)}
```

---

## 🔧 **Common Patterns & Best Practices**

### **1. Progress Step Naming**
```typescript
// ✅ GOOD - Descriptive and user-friendly
'quiz_vragen_genereren' -> 'Quiz vragen genereren'
'flashcard_paren_maken' -> 'Flashcard paren maken'

// ❌ BAD - Technical or unclear
'process_quiz_data' -> 'Quiz data verwerken'
'step_3_quiz' -> 'Stap 3'
```

### **2. Error Handling**
```typescript
try {
  const result = await generateActivity(...)
  sendProgress(stepId, 'Activity genereren', 'step_complete', 'Activity voltooid')
} catch (error) {
  console.error(`❌ Activity generation failed:`, error)
  sendProgress(stepId, 'Activity genereren', 'step_error', 'Activity generatie mislukt', error.message)
  throw error // Re-throw to stop further processing
}
```

### **3. Progress Timing**
```typescript
// Add delays between steps voor better UX
await new Promise(resolve => setTimeout(resolve, 300)) // Quick steps
await new Promise(resolve => setTimeout(resolve, 500)) // Heavy AI operations

// Use realistic progress indicators
const progress = Math.round((currentStep / totalSteps) * 100)
```

### **4. Step Types for Consistency**
```typescript
// Use consistent step type categories
type StepType = 
  | 'validation'        // Input validation, config checks
  | 'preparation'       // Setup, planning, analysis  
  | 'generation'        // AI content creation
  | 'processing'        // Data transformation, assembly
  | 'storage'           // Database operations
  | 'finalization'      // Final steps, cleanup
```

---

## 🧪 **Testing Checklist**

### **Frontend Testing**
- [ ] Progress indicator shows correct total steps
- [ ] Steps transition from pending → active → completed  
- [ ] Progress percentage updates correctly
- [ ] Activity configuration UI works properly
- [ ] Error states display correctly

### **Backend Testing**  
- [ ] SSE events are sent in correct order
- [ ] All progress steps have matching API events
- [ ] Error handling doesn't break progress flow
- [ ] Generation completes successfully
- [ ] Database storage works correctly

### **Integration Testing**
- [ ] End-to-end generation flow works
- [ ] Progress updates match actual generation
- [ ] Multiple activities work together
- [ ] SSE connection cleanup works properly
- [ ] Browser refresh doesn't break system

---

## 📋 **File Checklist**

**When adding a new activity, modify these files:**

- [ ] `types/builder.ts` - Add activity config types
- [ ] `components/builder/steps/CustomizationPanel.tsx` - Add progress steps
- [ ] `components/builder/steps/ActivitySelector.tsx` - Add activity option & config
- [ ] `src/app/api/generate/route.ts` - Add API progress events  
- [ ] `lib/[activity]-generator.ts` - Create progress-aware generator
- [ ] `components/builder/[activity]/[Activity]ConfigPanel.tsx` - Create config UI
- [ ] `components/activities/[activity]/` - Create activity render components
- [ ] `src/app/learn/[shareUrl]/StudentInterface.tsx` - Add student interface
- [ ] `docs/` - Update documentation

---

**🎉 Following this guide ensures consistent, high-quality implementation van nieuwe activiteiten met perfect real-time progress tracking!** 