# 🚀 Real-Time Progress System Architecture

**Complete technical guide voor de live progress indicator implementation in LeerLab.**

## 📋 **System Overview**

Het Real-Time Progress System geeft gebruikers **live feedback** tijdens AI content generatie via **Server-Sent Events (SSE)**. Elke generatie stap wordt in real-time getoond met visuele updates, zonder page refreshes.

### **Key Features:**
- ⚡ **Live updates** via SSE streams  
- 🎯 **Granular progress** per content block
- ✅ **Visual feedback** (spinners → checkmarks)
- 📊 **Accurate percentages** (7 van 11 voltooid - 64%)
- 🔄 **Non-blocking UI** tijdens generatie

---

## 🏗️ **Architecture Components**

### **1. Frontend Components**

#### **A. GenerationProgressIndicator.tsx**
```typescript
// Main UI component showing progress steps
const GenerationProgressIndicator = ({ 
  sessionId, 
  initialSteps, 
  isVisible 
}) => {
  const { steps, currentStep, progress } = useSSEProgress(sessionId, initialSteps)
  
  return (
    <div className="progress-container">
      {steps.map((step, index) => (
        <ProgressStep 
          key={step.id}
          step={step}
          isActive={index === currentStep}
          isCompleted={step.status === 'completed'}
        />
      ))}
      <ProgressBar percentage={progress} />
    </div>
  )
}
```

**Responsibilities:**
- ✅ Render progress steps with visual states
- ✅ Show progress bar met real-time percentage
- ✅ Handle step transitions (pending → active → completed)
- ✅ Display completion times per step

#### **B. useSSEProgress.ts Hook**
```typescript
// Custom React hook managing SSE connection and state
const useSSEProgress = (sessionId: string, initialSteps: ProgressStep[]) => {
  const [steps, setSteps] = useState<ProgressStep[]>([])
  const [currentStep, setCurrentStep] = useState(-1)
  const stepsRef = useRef<ProgressStep[]>([])

  useEffect(() => {
    if (!sessionId) return
    
    // Establish SSE connection
    const eventSource = new EventSource(`/api/generation-progress?sessionId=${sessionId}`)
    
    eventSource.onmessage = (event) => {
      const progressEvent = JSON.parse(event.data)
      handleProgressUpdate(progressEvent)
    }
    
    return () => eventSource.close()
  }, [sessionId])
}
```

**Key Solutions:**
- 🔧 **useRef voor steps** - Prevents stale closure issues
- 🔧 **Dynamic step initialization** - Updates when initialSteps change  
- 🔧 **Cleanup handling** - Proper SSE connection lifecycle
- 🔧 **State synchronization** - Keeps UI in sync with events

---

### **2. Backend Architecture**

#### **A. SSE Progress Stream (`/api/generation-progress/route.ts`)**
```typescript
export async function GET(request: NextRequest) {
  const sessionId = request.nextUrl.searchParams.get('sessionId')
  
  const stream = new ReadableStream({
    start(controller) {
      // Register stream for this session
      registerSSEStream(sessionId, controller, cleanup)
      
      // Send initial connection event
      controller.enqueue(encoder.encode('data: {"type":"connected"}\n\n'))
    },
    cancel() {
      unregisterSSEStream(sessionId)
    }
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    }
  })
}
```

**Responsibilities:**
- ✅ **Stream registration** in global Map voor session tracking
- ✅ **Event streaming** naar specific clients
- ✅ **Connection cleanup** on client disconnect
- ✅ **CORS headers** voor browser compatibility

#### **B. Progress Update System (`lib/sse-progress.ts`)**
```typescript
// Global stream management
const activeStreams = new Map<string, {
  controller: ReadableStreamDefaultController
  cleanup: () => void
}>()

export function sendProgressUpdate(sessionId: string, event: ProgressEvent) {
  const stream = activeStreams.get(sessionId)
  
  if (!stream) {
    console.log(`📡 SSE: Stream not ready yet for session ${sessionId}`)
    return false
  }

  const eventData = `data: ${JSON.stringify(event)}\n\n`
  stream.controller.enqueue(new TextEncoder().encode(eventData))
  return true
}
```

**Key Features:**
- 🔧 **Global stream registry** - Track alle active SSE connections
- 🔧 **Event serialization** - JSON events over SSE protocol  
- 🔧 **Error handling** - Graceful degradation on stream failures
- 🔧 **Cleanup management** - Prevent memory leaks

---

### **3. Content Generation Integration**

#### **A. Individual Content Block Generation**
```typescript
async function generateTheoryContentBlocksWithProgress(request, sessionId) {
  for (const blockType of request.theoryConfig.selectedContentBlocks) {
    // Send start event
    sendProgressUpdate(sessionId, {
      type: 'step_start',
      stepId: `generate_${blockType}`,
      stepTitle: `${getContentBlockName(blockType)} genereren`,
      progress: 0
    })
    
    // Generate content block
    const result = await generateSingleContentBlock(blockType, ...)
    
    // Send completion event  
    sendProgressUpdate(sessionId, {
      type: 'step_complete', 
      stepId: `generate_${blockType}`,
      stepTitle: `${getContentBlockName(blockType)} genereren`,
      progress: 100
    })
    
    // Small delay for UI updates
    await new Promise(resolve => setTimeout(resolve, 500))
  }
}
```

**Process Flow:**
1. **📡 SSE Stream Setup** - Frontend establishes connection
2. **🚀 API Generation Start** - Backend begins content creation  
3. **📤 Progress Events** - Real-time updates per content block
4. **🎯 UI Updates** - Frontend receives events and updates state
5. **✅ Completion** - Final event closes progress indicator

---

## 🎯 **Progress Step Configuration**

### **Dynamic Step Creation**
```typescript
// CustomizationPanel.tsx - Dynamic step calculation
function createProgressSteps(selectedActivities: string[], theoryConfig?: TheoryConfig) {
  const allSteps: ProgressStepTemplate[] = []
  
  // Base steps (always present)
  allSteps.push(
    { id: 'validate_content', title: 'Content valideren', type: 'validation' },
    { id: 'extract_subject', title: 'Onderwerp extraheren', type: 'extraction' },
    { id: 'prepare_prompts', title: 'AI prompts voorbereiden', type: 'preparation' }
  )
  
  // Theory content block steps (dynamic based on selection)
  if (hasTheory && theoryConfig?.selectedContentBlocks) {
    theoryConfig.selectedContentBlocks.forEach(blockType => {
      allSteps.push({
        id: `generate_${blockType}`,
        title: `${getContentBlockName(blockType)} genereren`,
        type: 'content_generation'
      })
    })
  }
  
  // Common final steps
  allSteps.push(
    { id: 'save_content', title: 'Opslaan in database', type: 'storage' },
    { id: 'finalize_preview', title: 'Preview finaliseren', type: 'finalization' }
  )
  
  return allSteps.map(createInitialSteps)
}
```

### **Content Block Display Names**
```typescript
// Helper function voor consistent naming
function getContentBlockName(blockType: string): string {
  const names = {
    'kernconcept': 'Kernconcept & Uitleg',
    'sleutelbegrippen': 'Sleutelbegrippen & Definities', 
    'praktijkvoorbeeld': 'Praktijkvoorbeeld',
    'uitgewerkt-voorbeeld': 'Uitgewerkte Oefenopgave',
    'analogie': 'Analogie',
    'misvattingen': 'Misvattingen & Samenvatting'
  }
  return names[blockType] || blockType
}
```

---

## 🔧 **Implementation Challenges & Solutions**

### **1. React Closure Issues**
**Problem:** SSE event handlers had stale state closures
```typescript
// ❌ BROKEN - Stale closure
const [steps, setSteps] = useState([])
eventSource.onmessage = (event) => {
  // steps is always [] here (stale closure)
  const updatedSteps = updateStep(steps, newData)
}

// ✅ FIXED - Using ref
const stepsRef = useRef([])
eventSource.onmessage = (event) => {
  // stepsRef.current is always current
  const updatedSteps = updateStep(stepsRef.current, newData)
  setSteps(updatedSteps)
  stepsRef.current = updatedSteps
}
```

### **2. SSE Race Conditions**
**Problem:** API sent events before SSE stream was ready
```typescript
// ❌ BROKEN - Race condition
async function POST(request) {
  // Start immediately - stream not ready yet!
  sendProgressUpdate(sessionId, startEvent)
}

// ✅ FIXED - Smart timing
async function POST(request) {
  if (sessionId) {
    // Give frontend time to establish connection
    await new Promise(resolve => setTimeout(resolve, 500))
  }
  sendProgressUpdate(sessionId, startEvent)
}
```

### **3. Dynamic Step Counting**
**Problem:** Progress percentage was wrong (0 van 0 - NaN%)
```typescript
// ❌ BROKEN - Static step count
const totalSteps = 5 // Fixed number

// ✅ FIXED - Dynamic based on selected activities
const totalSteps = useMemo(() => {
  let count = 3 // Base steps
  if (hasTheory) count += theoryConfig.selectedContentBlocks.length
  if (hasQuiz) count += 2
  count += 2 // Final steps
  return count
}, [selectedActivities, theoryConfig])
```

---

## 🚀 **Adding New Activity Types**

### **Step-by-Step Guide voor Quiz/Flashcards**

#### **1. Add Progress Steps** 
```typescript
// CustomizationPanel.tsx
if (hasQuiz) {
  allSteps.push(
    { id: 'generate_quiz_questions', title: 'Quiz vragen genereren', type: 'quiz' },
    { id: 'generate_quiz_answers', title: 'Antwoordopties genereren', type: 'quiz' }
  )
}

if (hasFlashcards) {
  allSteps.push(
    { id: 'generate_flashcard_pairs', title: 'Flashcard paren genereren', type: 'flashcards' }
  )
}
```

#### **2. Add API Progress Events**
```typescript
// /api/generate/route.ts
if (hasQuiz) {
  sendProgress('generate_quiz_questions', 'Quiz vragen genereren', 'step_start')
  const quizResult = await generateQuizWithProgress(quizRequest, sessionId)
  sendProgress('generate_quiz_questions', 'Quiz vragen genereren', 'step_complete')
}
```

#### **3. Implement Progress-Aware Generation**
```typescript
// lib/quiz-generator.ts
async function generateQuizWithProgress(request, sessionId) {
  // Send individual question progress
  for (let i = 0; i < questionCount; i++) {
    sendProgressUpdate(sessionId, {
      type: 'step_start',
      stepId: `quiz_question_${i}`,
      stepTitle: `Vraag ${i+1} van ${questionCount} genereren`
    })
    
    const question = await generateSingleQuestion(...)
    
    sendProgressUpdate(sessionId, {
      type: 'step_complete', 
      stepId: `quiz_question_${i}`,
      stepTitle: `Vraag ${i+1} voltooid`
    })
  }
}
```

#### **4. Update Progress Calculation**
```typescript
// types.ts - Add new step types
type StepType = 'validation' | 'extraction' | 'preparation' | 
                'content_generation' | 'quiz' | 'flashcards' | 
                'storage' | 'finalization'
```

---

## 📊 **Performance Considerations**

### **1. SSE Connection Management**
- ✅ **One connection per session** - No connection pooling needed
- ✅ **Automatic cleanup** on component unmount  
- ✅ **Graceful error handling** on connection failures
- ✅ **Memory leak prevention** via proper stream unregistration

### **2. Event Frequency**
- ✅ **Batched updates** - 500ms delays between content blocks
- ✅ **Minimal payload** - Only essential progress data
- ✅ **Client-side throttling** - UI updates every 100ms max
- ✅ **Progressive enhancement** - Works without SSE (fallback)

### **3. Browser Compatibility**
- ✅ **Modern browsers** - SSE supported in 95%+ browsers
- ✅ **Polyfill available** voor older browsers
- ✅ **Graceful degradation** - Static progress as fallback  
- ✅ **Mobile optimized** - Works on alle devices

---

## 🧪 **Testing & Debugging**

### **Debug Console Outputs**
```typescript
// Enable debug mode voor detailed logging
console.log('🎬 useSSEProgress HOOK INIT:', { sessionId, initialStepsLength })
console.log('📊 GenerationProgressIndicator RENDER:', { stepsLength, currentStep }) 
console.log('📤 SSE: Sent progress update:', event.type, event.stepTitle)
console.log('📥 SSE: Received event:', event.type, event.stepId)
```

### **Common Issues & Solutions**

#### **"0 van 0 voltooid" Error**
```typescript
// Check: Are initialSteps being passed correctly?
console.log('Initial steps length:', initialSteps.length)

// Check: Is useEffect updating steps from initialSteps?
useEffect(() => {
  if (initialSteps.length > 0) {
    setSteps(initialSteps)
    stepsRef.current = initialSteps
  }
}, [initialSteps])
```

#### **Progress Not Updating**
```typescript
// Check: Is SSE stream connected?
eventSource.onopen = () => console.log('✅ SSE Connected')
eventSource.onerror = (error) => console.error('❌ SSE Error:', error)

// Check: Are progress events being sent from API?
sendProgressUpdate(sessionId, {
  type: 'step_complete',
  stepId: 'test_step',
  progress: 50
})
```

#### **Race Condition Debugging**
```typescript
// Check: Is stream ready before sending events?
console.log('Stream active:', isStreamActive(sessionId))

// Add delay if needed
if (sessionId) {
  await new Promise(resolve => setTimeout(resolve, 500))
}
```

---

## 🎯 **Future Enhancements**

### **Potential Improvements**
- 🔮 **WebSocket upgrade** - Bidirectional communication
- 🔮 **Progress persistence** - Resume after browser refresh  
- 🔮 **Batch operations** - Multiple environments at once
- 🔮 **Real-time collaboration** - Multiple teachers on same environment
- 🔮 **Advanced analytics** - Generation time tracking and optimization

### **Architecture Extensibility**
- ✅ **Modular design** - Easy to add new activity types
- ✅ **Type-safe events** - TypeScript interfaces voor all progress events
- ✅ **Reusable components** - Progress UI works voor any async operation
- ✅ **Configurable steps** - Dynamic step creation based on selections
- ✅ **Error recovery** - Robust handling of generation failures

---

**🎉 This system provides a solid foundation voor expanding LeerLab with more interactive features while maintaining excellent user experience!** 