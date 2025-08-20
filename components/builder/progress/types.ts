// 🎯 Progress Indicator Types & Interfaces
// Dedicated types file for generation progress tracking

export interface ProgressStep {
  id: string
  status: 'pending' | 'active' | 'completed' | 'error'
  title: string
  description?: string
  startTime?: number
  endTime?: number
}

export interface GenerationProgress {
  steps: ProgressStep[]
  currentStepIndex: number
  isComplete: boolean
  hasError: boolean
  totalSteps: number
  completedSteps: number
  progressPercentage: number
}

export interface SSEProgressEvent {
  type: 'progress' | 'step_start' | 'step_complete' | 'step_error' | 'complete' | 'error'
  stepId: string
  stepTitle: string
  stepDescription?: string
  progress: number // 0-100
  timestamp: number
  error?: string
}

// 🎯 Predefined steps for different generation types
export const THEORY_GENERATION_STEPS: Omit<ProgressStep, 'status' | 'startTime' | 'endTime'>[] = [
  {
    id: 'validate_content',
    title: 'Content valideren',
    description: 'Controleren of de broninhoud geschikt is voor AI-generatie'
  },
  {
    id: 'extract_topic',
    title: 'Onderwerp extraheren',
    description: 'Hoofdonderwerp bepalen uit de broninhoud'
  },
  {
    id: 'prepare_prompts',
    title: 'AI prompts voorbereiden',
    description: 'Content block prompts samenstellen voor AI-generatie'
  },
  {
    id: 'generate_kernconcept',
    title: 'Kernconcept genereren',
    description: 'AI genereert hoofdbegrippen en uitleg'
  },
  {
    id: 'generate_sleutelbegrippen',
    title: 'Sleutelbegrippen genereren',
    description: 'AI genereert belangrijke termen en definities'
  },
  {
    id: 'generate_praktijkvoorbeeld',
    title: 'Praktijkvoorbeeld genereren',
    description: 'AI genereert realistische toepassingen'
  },
  {
    id: 'generate_analogie',
    title: 'Analogie genereren',
    description: 'AI genereert verhelderende vergelijkingen'
  },
  {
    id: 'save_to_database',
    title: 'Opslaan in database',
    description: 'Gegenereerde content veilig opslaan'
  },
  {
    id: 'finalize_preview',
    title: 'Preview finaliseren',
    description: 'Preview gereed maken voor docent feedback'
  }
]

export const QUIZ_GENERATION_STEPS: Omit<ProgressStep, 'status' | 'startTime' | 'endTime'>[] = [
  {
    id: 'analyze_content',
    title: 'Content analyseren',
    description: 'Bronmateriaal doorlezen voor vraagstellingen'
  },
  {
    id: 'generate_questions',
    title: 'Vragen genereren',
    description: 'AI genereert multiple choice vragen'
  },
  {
    id: 'create_distractors',
    title: 'Antwoordopties maken',
    description: 'Realistische verkeerde antwoorden genereren'
  },
  {
    id: 'validate_quiz',
    title: 'Quiz valideren',
    description: 'Controleren op kwaliteit en moeilijkheid'
  },
  {
    id: 'save_quiz',
    title: 'Quiz opslaan',
    description: 'Quiz veilig opslaan in database'
  }
]

// 🗃️ FLASHCARD_GENERATION_STEPS removed - now using dynamic SSE progress system

// 🎯 Helper functions for progress management
export function createInitialSteps(stepTemplates: Omit<ProgressStep, 'status' | 'startTime' | 'endTime'>[]): ProgressStep[] {
  console.log('🏭 createInitialSteps: Input templates:', {
    length: stepTemplates.length,
    templates: stepTemplates
  })
  
  const result = stepTemplates.map(template => ({
    ...template,
    status: 'pending' as const
  }))
  
  console.log('🏭 createInitialSteps: Output steps:', {
    length: result.length,
    steps: result
  })
  
  return result
}

export function updateStepStatus(
  steps: ProgressStep[], 
  stepId: string, 
  status: ProgressStep['status'],
  startTime?: number,
  endTime?: number
): ProgressStep[] {
  return steps.map(step => 
    step.id === stepId 
      ? { 
          ...step, 
          status, 
          ...(startTime && { startTime }),
          ...(endTime && { endTime })
        }
      : step
  )
}

export function calculateProgress(steps: ProgressStep[]): GenerationProgress {
  const completedSteps = steps.filter(s => s.status === 'completed').length
  const totalSteps = steps.length
  const currentStepIndex = steps.findIndex(s => s.status === 'active')
  
  return {
    steps,
    currentStepIndex: currentStepIndex >= 0 ? currentStepIndex : totalSteps,
    isComplete: completedSteps === totalSteps,
    hasError: steps.some(s => s.status === 'error'),
    totalSteps,
    completedSteps,
    progressPercentage: Math.round((completedSteps / totalSteps) * 100)
  }
} 