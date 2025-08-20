'use client'

import { useState, useEffect, useMemo, useRef } from 'react'
import { motion } from 'framer-motion'
import { type BuilderFormData, type ExamQuestionsConfig } from '../../../types/builder'
import StudentInterface from '../../../src/app/learn/[shareUrl]/StudentInterface'
import { getAutomaticCounts } from '../../../lib/activities/content-blocks'
import { useAudioFeedback } from '../../../lib/audio'
import { Target } from 'lucide-react'
import ExamQuestionsConfigPanel from '../exam/ExamQuestionsConfigPanel'

interface ProgressivePreviewProps {
  formData: BuilderFormData
  onChange: (updates: Partial<BuilderFormData>) => void
  onNext: () => void
  onPrevious: () => void
}

export default function ProgressivePreview({ formData, onChange, onNext, onPrevious }: ProgressivePreviewProps) {
  // 🎵 Audio Feedback Hook
  const { playVictory } = useAudioFeedback()

  // 🔧 Ref to store sessionStorage clearing function from StudentInterface
  const clearFlashcardSessionStorageRef = useRef<(() => void) | null>(null)

  // 🔧 Callback to receive the clearSessionStorage function from StudentInterface
  const handleFlashcardRegenerated = (clearFunction: () => void) => {
    clearFlashcardSessionStorageRef.current = clearFunction
    // 🎯 REMOVED: Debug log that was causing console spam
  }

  const [showAddActivityModal, setShowAddActivityModal] = useState(false)
  const [selectedActivityType, setSelectedActivityType] = useState<string | null>(null)
  const [showConfigModal, setShowConfigModal] = useState(false)
  const [autoNavigateToActivity, setAutoNavigateToActivity] = useState<number | null>(null)
  
  // 🆕 Use persistent activities from parent state instead of local state
  const activities = formData.generatedActivities || []
  const activitiesRef = useRef<any[]>(activities)
  useEffect(() => { activitiesRef.current = activities }, [activities])
  // Guard to prevent double auto-run in dev StrictMode
  const autoRunStartedRef = useRef<boolean>(false)
  
  // 🆕 Helper function to update activities in parent state
  const updateActivities = (newActivities: any[]) => {
    onChange({
      generatedActivities: newActivities
    })
  }

  const appendActivity = (activity: any) => {
    if (!activity) return
    const current = activitiesRef.current || []
    
    // De-duplicate by both id AND type to prevent duplicates
    const existingIndex = current.findIndex((a: any) => 
      (a?.id === activity.id) || (a?.type === activity.type && activity.type !== 'overview')
    )
    
    if (existingIndex >= 0) {
      // Replace existing activity
      const next = [...current]
      next[existingIndex] = activity
      activitiesRef.current = next
      updateActivities(next)
    } else {
      // Add new activity
      const next = [...current, activity]
      activitiesRef.current = next
      updateActivities(next)
    }
  }

  // 🆕 QUICK MODE: Automatisch genereren op mount als er nog geen activiteiten zijn en er een flag is gezet
  useEffect(() => {
    const quick = (typeof window !== 'undefined') && localStorage.getItem('quick_mode_autogen') === '1'
    if (!quick) return
    if (activities && activities.length > 0) return
    // Cross-mount guard using localStorage lock to avoid duplicate environment creation
    try {
      if (localStorage.getItem('quick_mode_autogen_lock') === '1') return
      localStorage.setItem('quick_mode_autogen_lock', '1')
    } catch {}
    // Guard against React StrictMode double-invocation in development
    if (autoRunStartedRef.current) return
    autoRunStartedRef.current = true

    ;(async () => {
      try {
        // 1) Create preview environment shell
        const createRes = await fetch('/api/create-environment', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ formData })
        })
        const created = await createRes.json()
        if (!createRes.ok || !created.environmentId) {
          console.warn('Quick auto-gen: create-environment failed', created)
          return
        }

        const envId = created.environmentId

        // 2) Parallel generate selected core activities (no YouTube)
        const tasks: Array<Promise<void>> = []
        const selected = Array.isArray(formData.selectedActivities) ? formData.selectedActivities : []

        // Theory (ensure unique type title and id)
        if (selected.includes('theory')) tasks.push((async () => {
          const theoryConfig = formData.activityConfigs?.theory || {
            selectedContentBlocks: [
              'kernconcept','sleutelbegrippen','praktijkvoorbeeld','uitgewerkt-voorbeeld','analogie','misvattingen'
            ],
            settings: { detailLevel: 3, numberOfExamples: 2 }
          }
          const res = await fetch('/api/generate-theory', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ environmentId: envId, theoryConfig })
          })
          const data = await res.json()
          if (res.ok && data?.activity) {
            const normalized = {
              ...data.activity,
              type: 'theory',
              title: 'Theorie',
              id: data.activity.id || `theory-${Date.now()}`
            }
            appendActivity(normalized)
          }
        })())

        // Flashcards (ensure unique id)
        if (selected.includes('flashcards')) tasks.push((async () => {
          const flashcardConfig = formData.activityConfigs?.flashcards || { cardCount: 12, enabledModes: ['study','practice','write','match'] }
          const res = await fetch('/api/generate-flashcards', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
              environmentId: envId, 
              flashcardConfig,
              preferredModel: 'google/gemini-2.5-flash' // 🎯 Use same reliable model as QuickAutoGenerate
            })
          })
          const data = await res.json()
          if (res.ok && data?.activity) {
            const normalized = { ...data.activity, id: data.activity.id || `flashcards-${Date.now()}` }
            appendActivity(normalized)
          }
        })())

        // Millionaire (rename to Quiz and unique id) - run AFTER theory with longer backoff
        if (selected.includes('quiz-millionaire')) tasks.push((async () => {
          // Wait for theory result in this autogen batch
          try {
            const theoryGen = tasks[0]
            if (theoryGen) { try { await theoryGen } catch {} }
          } catch {}
          await new Promise(r => setTimeout(r, 1000))
          const combinedContentForQuiz = [
            formData.sourceContent?.trim() || '',
            formData.uploadedFileContent?.trim() || ''
          ].filter(Boolean).join('\n\n---\n\n')
          const res = await fetch('/api/generate-millionaire-quiz', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ environmentId: envId, preferredModel: 'google/gemini-2.5-flash', sourceContent: combinedContentForQuiz })
          })
          const data = await res.json()
          if (res.ok && data?.activity) {
            const normalized = { 
              ...data.activity, 
              title: 'Quiz',
              id: data.activity.id || `quiz-${Date.now()}`
            }
            appendActivity(normalized)
          }
        })())

        // Quiz Grid (uitgeschakeld)

        // Exam (ensure unique id)
        if (selected.includes('exam-questions')) tasks.push((async () => {
          const topic = (formData.title && formData.title.trim()) || formData.sourceContent.slice(0, 60)
          const educationLevel = formData.customization?.educationLevel
          const config = formData.activityConfigs?.['exam-questions'] || { totalQuestions: 6 }
          const res = await fetch('/api/generate-exam', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ topic, config, educationLevel, sourceContent: formData.sourceContent, environmentId: envId })
          })
          const data = await res.json()
          if (res.ok && data?.activity) {
            const normalized = { ...data.activity, id: data.activity.id || `exam-${Date.now()}` }
            appendActivity(normalized)
          }
        })())

        await Promise.allSettled(tasks)

        // AI-docent altijd toevoegen als vierde item (als nog niet aanwezig)
        const hasAIDocent = (activitiesRef.current || []).some(a => a?.type === 'ai-docent')
        if (!hasAIDocent) {
          const aiDocentActivity: any = {
            id: `ai-docent-${Date.now()}`,
            type: 'ai-docent',
            title: 'AI-docent',
            description: 'Chat met een vriendelijke AI-docent over deze leerstof',
            content: {
              sourceContent: formData.sourceContent || formData.title || '',
              topicHint: formData.customization?.environmentTitle || formData.title || '',
              targetAudience: formData.customization?.targetAudience || undefined,
              starterPrompts: [
                'Leg de kern in 3 stappen uit',
                'Geef een analogie die hierbij past',
                'Test me met 3 korte vragen'
              ]
            }
          }
          appendActivity(aiDocentActivity)
        }

        // Sort final activities in the desired order WITHOUT calling updateActivities again
        const desiredOrder = ['theory', 'flashcards', 'ai-docent', 'quiz-millionaire', 'exam-questions']
        const sortedActivities = [...(activitiesRef.current || [])].sort((a, b) => {
          const aIndex = desiredOrder.indexOf(a.type)
          const bIndex = desiredOrder.indexOf(b.type)
          return (aIndex === -1 ? 999 : aIndex) - (bIndex === -1 ? 999 : bIndex)
        })
        
        // Only update if order actually changed to prevent unnecessary re-renders
        const currentOrder = (activitiesRef.current || []).map(a => a.type).join(',')
        const newOrder = sortedActivities.map(a => a.type).join(',')
        if (currentOrder !== newOrder) {
          activitiesRef.current = sortedActivities
          updateActivities(sortedActivities)
        }

      } catch (e) {
        console.warn('Quick auto-gen error (non-blocking):', e)
      } finally {
        try { localStorage.removeItem('quick_mode_autogen') } catch {}
        try { localStorage.removeItem('quick_mode_autogen_lock') } catch {}
      }
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  
  // 🗑️ Helper function to remove an activity by ID
  const removeActivity = (activityId: string) => {
    console.log('🗑️ Removing activity with ID:', activityId)
    
    // 🔧 IMPROVED: Handle both real IDs and index-based fallbacks
    let newActivities;
    
    // Check if it's a numeric index (fallback case)
    if (/^\d+$/.test(activityId)) {
      const index = parseInt(activityId);
      console.log('🗑️ Using index-based removal for index:', index);
      newActivities = activities.filter((activity, i) => i !== index);
    } else {
      // Use ID-based filtering (normal case)
      console.log('🗑️ Using ID-based removal for ID:', activityId);
      newActivities = activities.filter(activity => activity?.id !== activityId);
    }
    
    console.log('🔄 Activities before removal:', activities);
    console.log('🔄 Activities after removal:', newActivities);
    updateActivities(newActivities);
  }
  
  // 🔄 Removed refreshCounter - not needed with parent state management
  
  // Activity configuration state
  const [theoryConfig, setTheoryConfig] = useState({
    selectedContentBlocks: [
      'kernconcept', 
      'sleutelbegrippen', 
      'praktijkvoorbeeld', 
      'uitgewerkt-voorbeeld', 
      'analogie', 
      'misvattingen'
    ], // Alle 6 blokken standaard aan
    settings: {
      detailLevel: 3,
      sleutelbegrippenCount: 7,
      praktijkvoorbeeldCount: 2,
      analogieCount: 2,
      misvattingenCount: 2,
      exampleContext: '',
      analogieContext: '',
      misvattingenContext: ''
    }
  })
  
  const [flashcardsConfig, setFlashcardsConfig] = useState({
    modes: ['study', 'practice', 'write', 'match'],
    cardCount: 8,
    difficultyRange: [1, 3]
  })
  // 📝 Exam Questions configuration state (defaults: 2/2/1 + casus + one-page)
  const [examConfig, setExamConfig] = useState<ExamQuestionsConfig>({
    totalQuestions: 5,
    distribution: { reproduction: 2, application: 2, insight: 1 },
    difficultyPolicy: 'studentSelect',
    allowedDifficulties: ['easy','medium','hard'],
    includeCases: true,
    modes: { practice: true, exam: true, adaptive: true },
    timing: { type: 'total', seconds: 20 * 60 },
    examFeedback: 'perQuestion',
    feedbackMode: 'ai',
    showModelAnswers: true,
    shuffle: { questions: true, answers: true },
    layout: 'one-page'
  })

  // 📺 YouTube Video configuration state
  const [youtubeConfig, setYoutubeConfig] = useState({
    title: '',
    youtubeUrl: '',
    description: '',
    studentInstructions: '',
    estimatedDuration: 10,
    educationalLevel: 'intermediate' as 'beginner' | 'intermediate' | 'advanced'
  })

  // 🎯 Quiz Grid configuration state
  const [quizConfig, setQuizConfig] = useState({
    questionsPerQuiz: 10,        // Default: 10 questions per quiz
    clearancePercentage: 80,     // Default: 80% needed to clear level
    autoGenerate: true           // Always auto-generate from source content
  })

  // Scroll to top when component mounts
  useEffect(() => {
    setTimeout(() => {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }, 50)
  }, [])

  // Create simple preview data that matches what StudentInterface expects
  console.log('🎨 DEBUG ProgressivePreview: formData.customization incoming:', formData.customization)
  
  // 🔧 FIXED: Smart color resolution - prioriteer formData altijd
  const getReliableColors = () => {
    const formDataColors = {
      primaryColor: formData.customization?.primaryColor,
      textColor: formData.customization?.textColor
    }
    
    console.log('🎨 DEBUG ProgressivePreview: formData colors check:', formDataColors)
    
    // 🚀 NEW LOGIC: Always use formData if it has ANY colors (including defaults)
    // This prevents localStorage from overriding current session
    if (formDataColors.primaryColor && formDataColors.textColor) {
      console.log('🎨 DEBUG ProgressivePreview: ✅ Using formData colors (session priority):', formDataColors)
      return formDataColors
    }
    
    // Only use localStorage if formData is completely empty (rare case)
    try {
      const storedColors = localStorage.getItem('environment_colors_preview')
      if (storedColors) {
        const parsedColors = JSON.parse(storedColors)
        
        // Skip problematic "Wit met Rood" preset
        if (!(parsedColors.primaryColor === '#FFFFFF' && parsedColors.textColor === '#DC2626')) {
          console.log('🎨 DEBUG ProgressivePreview: ⚠️ Fallback to valid localStorage (formData empty):', parsedColors)
          return {
            primaryColor: parsedColors.primaryColor || '#7C3AED',
            textColor: parsedColors.textColor || 'white'
          }
        } else {
          console.log('🎨 DEBUG ProgressivePreview: Skipping problematic "Wit met Rood" preset')
        }
      }
    } catch (e) {
      console.warn('🎨 DEBUG ProgressivePreview: localStorage fallback failed:', e)
    }
    
    // Final fallback to defaults
    console.log('🎨 DEBUG ProgressivePreview: Using default colors (no formData, no localStorage)')
    return {
      primaryColor: '#7C3AED',
      textColor: 'white'
    }
  }
  
  // 🎯 CRITICAL FIX: Memoize reliable colors to prevent unnecessary re-calculations
  const reliableColors = useMemo(() => getReliableColors(), [
    formData.customization?.primaryColor,
    formData.customization?.textColor,
    formData.customization?.brandColor
  ])
  
  // 🎯 CRITICAL FIX: Memoize previewData to prevent unnecessary StudentInterface re-mounts
  const previewData = useMemo(() => {
    return {
      id: 'preview-environment',
      title: formData.title || 'Voorbeeld Leeromgeving',
      description: formData.description || '',
      content: {
        sourceContent: formData.sourceContent || formData.title || '',
        sourceType: 'prompt' as const,
        metadata: {
          generatedAt: new Date().toISOString(),
          aiModel: 'preview',
          contentVersion: '1.0.0'
        },
        activities: activities || [] // Ensure activities is always an array
      },
      customization: {
        environmentTitle: formData.customization?.environmentTitle,
        teacherName: formData.customization?.teacherName,
        schoolName: formData.customization?.schoolName,
        targetAudience: formData.customization?.targetAudience,
        welcomeMessage: formData.customization?.welcomeMessage,
        contextInfo: formData.customization?.contextInfo,
        primaryColor: reliableColors.primaryColor,
        textColor: reliableColors.textColor,
        logoUrl: formData.customization?.logoUrl
      },
      shareUrl: 'preview',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
  }, [
    formData.title,
    formData.description, 
    formData.sourceContent,
    formData.customization?.environmentTitle,
    formData.customization?.teacherName,
    formData.customization?.schoolName,
    formData.customization?.targetAudience,
    formData.customization?.welcomeMessage,
    formData.customization?.contextInfo,
    formData.customization?.logoUrl,
    reliableColors.primaryColor,
    reliableColors.textColor,
    activities
  ]);
  
  // 🎯 FIXED: Removed debug logs that caused excessive console output during typing

  // Handle activity selection flow
  const handleActivityTypeSelect = (activityType: string) => {
    // AI-docent: direct toevoegen (geen voorafgaande generatie nodig)
    if (activityType === 'ai-docent') {
      setShowAddActivityModal(false)
      const aiDocentActivity = {
        id: `ai-docent-${Date.now()}`,
        type: 'ai-docent',
        title: 'AI-docent',
        description: 'Chat met een vriendelijke AI-docent over deze leerstof',
        content: {
          // Bewaar brontekst zodat AI‑docent in preview het onderwerp begrijpt
          sourceContent: formData.sourceContent || formData.title || '',
          topicHint: formData.customization?.environmentTitle || formData.title || '',
          targetAudience: formData.customization?.targetAudience || undefined,
          starterPrompts: [
            'Leg de kern in 3 stappen uit',
            'Geef een analogie die hierbij past',
            'Test me met 3 korte vragen'
          ]
        }
      } as any
      const newActivities = [...activities, aiDocentActivity]
      updateActivities(newActivities)
      setSelectedActivityType(null)
      setShowConfigModal(false)
      setAutoNavigateToActivity(newActivities.length - 1)
      return
    }
    // Voor exam-questions slaan we de configuratiemodal over en voegen we direct toe
    if (activityType === 'exam-questions') {
      setShowAddActivityModal(false)
      const emptyExamActivity = {
        id: `exam-${Date.now()}`,
        type: 'exam-questions',
        title: 'Examenvragen',
        description: 'Kies Makkelijk of Moeilijk om 5 vragen (2/2/1) te starten',
        content: {
          questions: [],
          cases: [],
          config: examConfig,
          meta: {
            sourceContent: formData.sourceContent || formData.title || '',
            educationLevel: (formData as any)?.customization?.educationLevel
          }
        }
      } as any
      const newActivities = [...activities, emptyExamActivity]
      updateActivities(newActivities)
      setSelectedActivityType(null)
      setShowConfigModal(false)
      setAutoNavigateToActivity(newActivities.length - 1)
      return
    }
    setSelectedActivityType(activityType)
    setShowAddActivityModal(false)
    setShowConfigModal(true)
  }

  // State for generation process
  const [isGenerating, setIsGenerating] = useState(false)
  const [generationProgress, setGenerationProgress] = useState<{
    currentStep: string
    progress: number
    totalSteps: number
  }>({
    currentStep: '',
    progress: 0,
    totalSteps: 0
  })

  const handleConfigComplete = async () => {
    if (!selectedActivityType) return
    
    if (selectedActivityType === 'theory') {
      // Start real AI generation for theory
      await handleTheoryGeneration()
    } else if (selectedActivityType === 'flashcards') {
      // Start real AI generation for flashcards
      await handleFlashcardsGeneration()
    } else if (selectedActivityType === 'quiz' || selectedActivityType === 'quiz-millionaire') {
      // Start Miljonairs Quiz generatie
      await handleQuizGeneration()
    } else if (selectedActivityType === 'youtube-videos') {
      // Start real AI generation for YouTube videos
      await handleYouTubeVideosGeneration()
    } else if (selectedActivityType === 'exam-questions') {
      // Geen vooraf AI-generatie meer: voeg een lege placeholder-activiteit toe.
      const emptyExamActivity = {
        id: `exam-${Date.now()}`,
        type: 'exam-questions',
        title: 'Examenvragen',
        description: 'Kies Makkelijk of Moeilijk om 5 vragen (2/2/1) te starten',
        content: {
          questions: [],
          cases: [],
          config: examConfig
        }
      } as any
      const newActivities = [...activities, emptyExamActivity]
      updateActivities(newActivities)
      setShowConfigModal(false)
      setSelectedActivityType(null)
      setAutoNavigateToActivity(newActivities.length - 1)
    }
  }

  const handleTheoryGeneration = async () => {
    let pollInterval: NodeJS.Timeout | undefined
    
    try {
      setIsGenerating(true)
      setGenerationProgress({
        currentStep: 'Voorbereiden...',
        progress: 0,
        totalSteps: theoryConfig.selectedContentBlocks.length + 3
      })

            console.log('🚀 Starting theory generation via API with config:', theoryConfig)

      // First create a temporary environment for this preview generation
      const createEnvResponse = await fetch('/api/create-environment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          formData: {
            sourceContent: formData.sourceContent || 'Algemene theorie inhoud',
            contentType: formData.contentType || 'prompt',
            title: formData.title || formData.customization?.environmentTitle || 'Preview Theorie',
            selectedActivities: ['theory'],
            activityConfigs: { theory: theoryConfig },
            customization: formData.customization || {}
          }
        })
      })

      if (!createEnvResponse.ok) {
        throw new Error('Failed to create preview environment')
      }

      const envResult = await createEnvResponse.json()
      console.log('✅ Created preview environment:', envResult.environmentId)

      // Now generate theory using the API
      const theoryRequest = {
        environmentId: envResult.environmentId,
        theoryConfig: {
          selectedContentBlocks: theoryConfig.selectedContentBlocks as any,
          settings: {
            detailLevel: theoryConfig.settings.detailLevel as 1 | 2 | 3 | 4 | 5,
            numberOfExamples: theoryConfig.settings.praktijkvoorbeeldCount || 2,
            exampleContext: theoryConfig.settings.exampleContext || ''
          }
        }
      }

      // Update progress
      setGenerationProgress(prev => ({
        ...prev,
        currentStep: 'AI generatie starten...',
        progress: 1
      }))

             // Simulate progress for each content block being generated
       let progressStep = 2
       const totalBlocks = theoryConfig.selectedContentBlocks.length
       
       // Start generation with progress simulation
       const updateProgress = (stepText: string, increment: boolean = false) => {
         if (increment) progressStep++
         setGenerationProgress(prev => ({
           ...prev,
           currentStep: stepText,
           progress: progressStep
         }))
       }

       // Start real-time polling for progress updates
       updateProgress('Content blocks voorbereiden...')
       
       const pollProgress = async () => {
         try {
           const statusResponse = await fetch(`/api/generate-theory?environmentId=${envResult.environmentId}`)
           if (statusResponse.ok) {
             const status = await statusResponse.json()
             
             if (status.isLive && status.currentBlock) {
               // Real-time update from backend
               setGenerationProgress(prev => ({
                 ...prev,
                 currentStep: `🤖 ${status.currentBlock} genereren...`,
                 progress: status.progress || Math.min(prev.progress + 1, prev.totalSteps - 1)
               }))
             }
             
             // Stop polling when completed
             if (status.status === 'completed' || status.status === 'failed') {
               clearInterval(pollInterval)
               setGenerationProgress(prev => ({
                 ...prev,
                 currentStep: status.status === 'completed' ? 'Voltooid!' : 'Fout opgetreden',
                 progress: status.status === 'completed' ? 100 : prev.progress
               }))
             }
           }
         } catch (error) {
           console.warn('⚠️ Progress polling error (non-critical):', error)
         }
       }
       
       // Poll every 2 seconds for real-time updates
       pollInterval = setInterval(pollProgress, 2000)
       
       // Initial poll
       pollProgress()

       // Make API call to generate theory
       const generationResponse = await fetch('/api/generate-theory', {
         method: 'POST',
         headers: { 'Content-Type': 'application/json' },
         body: JSON.stringify(theoryRequest)
       })
       
       clearInterval(pollInterval) // Clean up polling

       if (!generationResponse.ok) {
         throw new Error('Failed to generate theory via API')
       }

       const result = await generationResponse.json()

      if (result.success) {
        console.log('✅ Theory generation successful via API:', result)
        
        // Use the generated activity from the API response
        const theoryActivity = {
          ...result.activity,
          id: `theory-${Date.now()}`, // Ensure unique ID for local preview
        }

                 // Add to persistent activities
        const newActivities = [...activities, theoryActivity]
        updateActivities(newActivities)
        
        // 🚀 Auto-navigate to the newly added activity
        setTimeout(() => {
          // Use a callback to notify StudentInterface to switch to the new activity
          setAutoNavigateToActivity(newActivities.length - 1) // Index of new activity
        }, 100)
         
         console.log('🎯 Theory activity added to local state:', theoryActivity)
        
        // Update progress to complete (only if not already at 100%)
        setGenerationProgress(prev => ({
          ...prev,
          currentStep: 'Voltooid!',
          progress: Math.max(prev.progress, 100) // Ensure it stays at 100%
        }))

        // 🎵 AUDIO FEEDBACK: Play victory sound for successful theory generation
        playVictory()
        console.log('🎵 Builder: Victory sound - Theory activity generated!')

        // Close modals after a brief delay
        setTimeout(() => {
          setShowConfigModal(false)
          setSelectedActivityType(null)
          setIsGenerating(false)
        }, 1500)

      } else {
        throw new Error('Theory generation failed')
      }

    } catch (error) {
      console.error('❌ Theory generation error:', error)
      
      // Clean up polling if it exists
      if (pollInterval) {
        clearInterval(pollInterval)
      }
      
      setGenerationProgress(prev => ({
        ...prev,
        currentStep: 'Fout opgetreden',
        progress: 0
      }))
      
      // Show error for a moment, then allow retry
      setTimeout(() => {
        setIsGenerating(false)
      }, 2000)
    }
  }

  const handleFlashcardsGeneration = async () => {
    let pollInterval: NodeJS.Timeout | undefined
    
    try {
      setIsGenerating(true)
      setGenerationProgress({
        currentStep: 'Voorbereiden...',
        progress: 0,
        totalSteps: 5 // Simplified for flashcards
      })

      const updateProgress = (stepText: string, increment = false) => {
        let progressStep = generationProgress.progress
        if (increment) progressStep++
        setGenerationProgress(prev => ({
          ...prev,
          currentStep: stepText,
          progress: progressStep
        }))
      }

      // Create environment first
      updateProgress('Environment aanmaken...')
      
      const envResult = await fetch('/api/create-environment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          formData: {
            sourceContent: formData.sourceContent || 'Algemene flashcards inhoud',
            contentType: formData.contentType || 'prompt',
            title: formData.title || formData.customization?.environmentTitle || 'Preview Flashcards',
            selectedActivities: ['flashcards'],
            activityConfigs: { flashcards: flashcardsConfig },
            customization: formData.customization || {}
          }
        })
      })

      const envResponse = envResult.ok ? await envResult.json() : { success: false }
      if (!envResponse?.success) {
        // Fallback: generate directly without environment
        const generationResponse = await fetch('/api/generate-millionaire-quiz', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sourceContent: formData.sourceContent || '' })
        })
        if (!generationResponse.ok) throw new Error('Failed to generate quiz')
        const attach = await generationResponse.json()
        if (attach?.activity) {
          const newActivities = [...activities, attach.activity]
          updateActivities(newActivities)
          setShowConfigModal(false)
          setSelectedActivityType(null)
          setIsGenerating(false)
          setTimeout(() => setAutoNavigateToActivity(newActivities.length - 1), 100)
          return
        }
        throw new Error('Failed to create activity')
      }
      console.log('✅ Environment created for flashcards:', envResponse)

      // Start real-time polling for progress updates
      updateProgress('Flashcards voorbereiden...')
      
      const pollProgress = async () => {
        try {
          const statusResponse = await fetch(`/api/generate-flashcards?environmentId=${envResponse.environmentId}`)
          if (statusResponse.ok) {
            const status = await statusResponse.json()
            
            if (status.isLive && status.currentStep) {
              // Real-time update from backend
              setGenerationProgress(prev => ({
                ...prev,
                currentStep: `🗃️ ${status.currentStep}`,
                progress: status.progress || Math.min(prev.progress + 1, prev.totalSteps - 1)
              }))
            }
            
            // Stop polling when completed
            if (status.status === 'completed' || status.status === 'failed') {
              clearInterval(pollInterval)
              setGenerationProgress(prev => ({
                ...prev,
                currentStep: status.status === 'completed' ? 'Voltooid!' : 'Fout opgetreden',
                progress: status.status === 'completed' ? 100 : prev.progress
              }))
            }
          }
        } catch (error) {
          console.warn('⚠️ Flashcard progress polling error (non-critical):', error)
        }
      }
      
      // Poll every 2 seconds for real-time updates
      pollInterval = setInterval(pollProgress, 2000)
      
      // Initial poll
      pollProgress()

      // Make API call to generate flashcards
      const generationResponse = await fetch('/api/generate-flashcards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          environmentId: envResponse.environmentId,
          flashcardConfig: flashcardsConfig
        })
      })
      
      clearInterval(pollInterval) // Clean up polling

      if (!generationResponse.ok) {
        throw new Error('Failed to generate flashcards via API')
      }

      const result = await generationResponse.json()
      console.log('🔍 DEBUG: Full API response for flashcard generation:', result)

      if (result.success) {
        console.log('✅ Flashcard generation successful via API:', result)
        
        // Use the generated activity from the API response
        const flashcardActivity = {
          ...result.activity,
          id: `flashcards-${Date.now()}`, // Ensure unique ID for local preview
        }

        // Add to persistent activities
        console.log('🔍 DEBUG: Previous activities before adding flashcards:', activities)
        const newActivities = [...activities, flashcardActivity]
        console.log('🔍 DEBUG: New activities after adding flashcards:', newActivities)
        updateActivities(newActivities)
        
        // 🚀 Auto-navigate to the newly added activity
        setTimeout(() => {
          setAutoNavigateToActivity(newActivities.length - 1) // Index of new activity
        }, 100)
        
        console.log('🎯 Flashcard activity added to local state:', flashcardActivity)
        
        // Update progress to complete (only if not already at 100%)
        setGenerationProgress(prev => ({
          ...prev,
          currentStep: 'Voltooid!',
          progress: Math.max(prev.progress, 100) // Ensure it stays at 100%
        }))

        // 🎵 AUDIO FEEDBACK: Play victory sound for successful flashcard generation
        playVictory()
        console.log('🎵 Builder: Victory sound - Flashcard activity generated!')

        // Close modals after a brief delay
        setTimeout(() => {
          setShowConfigModal(false)
          setSelectedActivityType(null)
          setIsGenerating(false)
        }, 1500)

      } else {
        throw new Error(result.error || 'Flashcard generation failed')
      }
      
    } catch (error) {
      console.error('❌ Flashcard generation error:', error)
      
      // Clean up polling if it exists
      if (pollInterval) {
        clearInterval(pollInterval)
      }
      
      setGenerationProgress(prev => ({
        ...prev,
        currentStep: 'Fout opgetreden',
        progress: 0
      }))
      
      // Show error for a moment, then allow retry
      setTimeout(() => {
        setIsGenerating(false)
      }, 2000)
    }
  }

  const handleYouTubeVideosGeneration = async () => {
    try {
      setIsGenerating(true)
      setGenerationProgress({
        currentStep: 'YouTube video voorbereiden...',
        progress: 0,
        totalSteps: 3
      })

      // Simulate progress for user feedback
      setTimeout(() => {
        setGenerationProgress(prev => ({
          ...prev,
          currentStep: 'Video configuratie valideren...',
          progress: 1
        }))
      }, 500)

      setTimeout(() => {
        setGenerationProgress(prev => ({
          ...prev,
          currentStep: 'Activity aanmaken...',
          progress: 2
        }))
      }, 1000)

      // Wait a moment for visual feedback
      await new Promise(resolve => setTimeout(resolve, 1500))

      // Extract YouTube video ID for metadata
      const extractYouTubeId = (url: string): string | null => {
        if (!url) return null;
        const regex = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/;
        const match = url.match(regex);
        return match ? match[1] : null;
      };

      const videoId = extractYouTubeId(youtubeConfig.youtubeUrl || '');

      // Create YouTube video activity directly (no API needed)
      const youTubeVideoActivity = {
        id: `youtube-videos-${Date.now()}`,
        type: 'youtube-videos',
        title: youtubeConfig.title || 'YouTube Video',
        description: youtubeConfig.description || 'Educatieve video content',
        content: {
          config: {
            title: youtubeConfig.title || 'YouTube Video',
            youtubeUrl: youtubeConfig.youtubeUrl || '',
            description: youtubeConfig.description || '',
            studentInstructions: youtubeConfig.studentInstructions || '',
            estimatedDuration: youtubeConfig.estimatedDuration || 10,
            educationalLevel: youtubeConfig.educationalLevel || 'intermediate'
          },
          videoMetadata: videoId ? {
            videoId: videoId,
            thumbnailUrl: `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`
          } : undefined,
          generatedAt: new Date().toISOString(),
          sourceContent: formData.sourceContent || ''
        }
      }

      // Add to persistent activities
      console.log('🔍 DEBUG: Previous activities before adding YouTube videos:', activities)
      const newActivities = [...activities, youTubeVideoActivity]
      console.log('🔍 DEBUG: New activities after adding YouTube videos:', newActivities)
      updateActivities(newActivities)
      
      // Update progress to complete
      setGenerationProgress(prev => ({
        ...prev,
        currentStep: 'Voltooid!',
        progress: 3
      }))

      // 🎵 AUDIO FEEDBACK: Play victory sound for successful YouTube video generation
      playVictory()
      console.log('🎵 Builder: Victory sound - YouTube video activity generated!')

      // 🚀 Auto-navigate to the newly added activity
      setTimeout(() => {
        setAutoNavigateToActivity(newActivities.length - 1) // Index of new activity
      }, 100)
      
      console.log('🎯 YouTube video activity added to local state:', youTubeVideoActivity)

      // Close modals after a brief delay
      setTimeout(() => {
        setShowConfigModal(false)
        setSelectedActivityType(null)
        setIsGenerating(false)
      }, 1500)

    } catch (error) {
      console.error('❌ YouTube video generation error:', error)
      
      setGenerationProgress(prev => ({
        ...prev,
        currentStep: 'Fout opgetreden',
        progress: 0
      }))
      
      // Show error for a moment, then allow retry
      setTimeout(() => {
        setIsGenerating(false)
      }, 2000)
    }
  }

  const handleQuizGeneration = async () => {
    let pollInterval: NodeJS.Timeout | undefined
    
    try {
      setIsGenerating(true)
      setGenerationProgress({
        currentStep: 'Quiz voorbereiden...',
        progress: 0,
        totalSteps: 4
      })

      const updateProgress = (stepText: string, increment = false) => {
        let progressStep = generationProgress.progress
        if (increment) progressStep++
        setGenerationProgress(prev => ({
          ...prev,
          currentStep: stepText,
          progress: progressStep
        }))
      }

      // Create environment first
      updateProgress('Environment aanmaken...', true)
      
      const envResult = await fetch('/api/create-environment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          formData: {
            sourceContent: formData.sourceContent || 'Algemene quiz inhoud',
            contentType: formData.contentType || 'prompt',
            title: formData.title || formData.customization?.environmentTitle || 'Preview Quiz',
           selectedActivities: ['quiz-millionaire'],
           activityConfigs: { 'quiz-millionaire': quizConfig },
            customization: formData.customization || {}
          }
        })
      })

      const envResponse = envResult.ok ? await envResult.json() : { success: false }
      if (!envResponse?.success) {
        // Fallback: generate directly without environment
        const generationResponse = await fetch('/api/generate-millionaire-quiz', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sourceContent: formData.sourceContent || '' })
        })
        if (!generationResponse.ok) throw new Error('Failed to generate quiz')
        const attachDirect = await generationResponse.json()
        if (attachDirect?.activity) {
          const newActivities = [...activities, attachDirect.activity]
          updateActivities(newActivities)
          setTimeout(() => setAutoNavigateToActivity(newActivities.length - 1), 100)
          setShowConfigModal(false)
          setSelectedActivityType(null)
          setIsGenerating(false)
          return
        }
        throw new Error('Failed to create activity')
      }
      console.log('✅ Environment created for quiz:', envResponse)

      // Quiz Grid progress polling uitgeschakeld
      updateProgress('Miljonairs-quiz voorbereiden...')

      // Start quiz generation
      updateProgress('Miljonairs-quiz generatie starten...', true)
      
      const generationResponse = await fetch('/api/generate-millionaire-quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          environmentId: envResponse.environmentId,
          quizConfig: quizConfig
        })
      })

      if (!generationResponse.ok) {
        throw new Error('Failed to generate quiz')
      }

      const attach = await generationResponse.json()
      if (attach?.activity) {
        const newActivities = [...activities, attach.activity]
        updateActivities(newActivities)
        setTimeout(() => setAutoNavigateToActivity(newActivities.length - 1), 100)
        setShowConfigModal(false)
        setSelectedActivityType(null)
        setIsGenerating(false)
      }

      // Log completion
      console.log('🎯 Quiz grid processing complete (activity ensured)')

      // 🎵 Play victory sound
      try {
        playVictory()
        console.log('🎵 Builder: Victory sound - Quiz generated!')
      } catch (audioError) {
        console.warn('🎵 Could not play victory sound:', audioError)
      }

      // Already closed above when attaching

    } catch (error) {
      console.error('❌ Quiz generation error:', error)
      
      if (pollInterval) {
        clearInterval(pollInterval)
      }
      
      setGenerationProgress(prev => ({
        ...prev,
        currentStep: 'Fout opgetreden',
        progress: 0
      }))
      
      // Show error for a moment, then allow retry
      setTimeout(() => {
        setIsGenerating(false)
      }, 2000)
    }
  }

  // 🚀 Smart Activity Filtering - Only show activities that aren't already added
  const allActivities = [
    { 
      id: 'theory', 
      name: 'Theorie', 
      icon: '📚', 
      description: 'Interactieve leerinhoud met verschillende blokken',
      color: 'blue',
      gradient: 'from-blue-500 to-indigo-600'
    },
    { 
      id: 'flashcards', 
      name: 'Flashcards', 
      icon: '🗃️', 
      description: 'Leerkaarten met 4 verschillende leermodi',
      color: 'purple',
      gradient: 'from-purple-500 to-pink-600'
    },
    { 
      id: 'ai-docent', 
      name: 'AI-docent', 
      icon: '🤖', 
      description: 'Vriendelijke chatbot: stel vragen over de leerstof en krijg duidelijke uitleg',
      color: 'purple',
      gradient: 'from-purple-600 to-indigo-600'
    },
    { 
      id: 'exam-questions', 
      name: 'Examenvragen', 
      icon: '📝', 
      description: 'RTTI-examenvragen met casusoptie en examenmodus',
      color: 'purple',
      gradient: 'from-purple-600 to-indigo-600'
    },
    { 
      id: 'quiz', 
      name: 'Quiz', 
      icon: '🎯', 
      description: 'Speel een interactieve quiz met slimme AI feedback! Krijg directe hulp en tips terwijl je leert. 🎮🤖',
      color: 'purple',
      gradient: 'from-purple-600 to-indigo-700'
    },
    { 
      id: 'youtube-videos', 
      name: 'YouTube Videos', 
      icon: '🎥', 
      description: 'Interactieve YouTube videos om te leren',
      color: 'green',
      gradient: 'from-green-500 to-teal-600'
    }
  ]

  // Filter out activities that are already added to the local preview
  const addedActivityTypes = (activities || []).map(activity => activity?.type).filter(Boolean)
  // Treat different internal quiz type variants as the same logical activity
  const hasQuizAlready = addedActivityTypes.some((t: string) => 
    t === 'quiz' || t === 'quiz-millionaire' || t === 'millionaire-quiz' || t === 'quiz_grid' || t === 'quiz-grid'
  )
  const availableActivities = allActivities.filter(activity => {
    if (activity.id === 'quiz') {
      return !hasQuizAlready
    }
    return !addedActivityTypes.includes(activity.id)
  })

  // 🔄 Add regenerating states for all activity types
  const [regeneratingFlashcards, setRegeneratingFlashcards] = useState<Set<string>>(new Set());
  const [regeneratingTheory, setRegeneratingTheory] = useState<Set<string>>(new Set());
  const [regeneratingYouTubeVideos, setRegeneratingYouTubeVideos] = useState<Set<string>>(new Set());
  
  // 🗑️ Add deleting state for content blocks
  const [deletingBlocks, setDeletingBlocks] = useState<Set<string>>(new Set());

  // 🚀 UNIFIED FEEDBACK HANDLER: Handle both theory and flashcard feedback
  const handleUnifiedContentBlockFeedback = async (blockType: string, blockId: string, feedback: string) => {
    console.log('🔄 UNIFIED Feedback Received:', { blockType, blockId, feedback });
    
    // Determine if this is theory or flashcard feedback
    if (blockType === 'flashcards') {
      return handleFlashcardFeedback(blockType, blockId, feedback);
    } else {
      // Handle theory content block feedback
      return handleTheoryFeedback(blockType, blockId, feedback);
    }
  };

  // 🚀 REAL AI REGENERATION: Handle theory feedback and regenerate with AI
  const handleTheoryFeedback = async (blockType: string, blockId: string, feedback: string) => {
    console.log('📚 Real AI Regeneration - Theory Feedback Received:', { blockType, blockId, feedback });
    
    // Find the theory activity in current activities state
    const theoryActivity = (activities || []).find((activity: any) => activity?.type === 'theory');
    if (!theoryActivity) {
      console.error('❌ No theory activity found for regeneration');
      return;
    }

    // 🔧 FIX: Add to regenerating set using BLOCK TYPE, not activity ID
    setRegeneratingTheory(prev => new Set(prev).add(blockType)); // ✅ Use blockType instead of theoryActivity.id

    try {
      console.log('🤖 Calling REAL AI regeneration API for theory...');
      
      // 🎭 PREVIEW MODE: Use real AI regeneration with context + feedback
      if (previewData.id === 'preview-environment') {
        console.log('🎭 Preview mode detected - using REAL AI regeneration with FULL USER CONTEXT');
        
        // 📋 VERZAMEL ALLE BESCHIKBARE USER CONTEXT - NO MORE HARDCODED SHIT!
        const originalContent = theoryActivity.content?.blocks?.[blockType];
        
        // 🎯 VOLLEDIG USER CONTEXT OBJECT
        const fullUserContext = {
          // 📚 CORE CONTENT CONTEXT
          realTopic: formData.title || formData.customization?.environmentTitle || 'Onderwerp',
          originalSourceContent: formData.sourceContent,
          contentType: formData.contentType || 'prompt',
          
          // 🎓 EDUCATION CONTEXT (USER'S ACTUAL CHOICES!)
          educationLevel: formData.customization?.educationLevel || 'hbo',
          targetAudience: formData.customization?.targetAudience,
          difficulty: formData.customization?.difficulty || 'medium',
          
          // 👥 PERSONALIZATION CONTEXT
          teacherName: formData.customization?.teacherName,
          schoolName: formData.customization?.schoolName,
          welcomeMessage: formData.customization?.welcomeMessage,
          contextInfo: formData.customization?.contextInfo,
          
          // ⚙️ ACTIVITY CONFIGURATION (USER'S ACTUAL SETTINGS!)
          userDetailLevel: theoryConfig.settings.detailLevel, // USER'S CHOICE, not hardcoded!
          exampleContext: theoryConfig.settings.exampleContext,
          blockSpecificSettings: {
            praktijkvoorbeeldCount: theoryConfig.settings.praktijkvoorbeeldCount,
            analogieCount: theoryConfig.settings.analogieCount,
            misvattingenCount: theoryConfig.settings.misvattingenCount,
            // Add context-specific settings
            [`${blockType}Context`]: theoryConfig.settings[`${blockType}Context` as keyof typeof theoryConfig.settings]
          },
          
          // 🎨 BRANDING CONTEXT
          primaryColor: formData.customization?.primaryColor,
          textColor: formData.customization?.textColor,
          logoUrl: formData.customization?.logoUrl,
          
          // 📚 RELATED CONTENT CONTEXT (for consistency)
          otherContentBlocks: Object.keys(theoryActivity.content?.blocks || {}).filter(key => key !== blockType),
          selectedContentBlocks: theoryConfig.selectedContentBlocks,
          
          // 🔄 REGENERATION CONTEXT
          blockType: blockType,
          originalBlockContent: originalContent?.content?.text || '',
          userFeedback: feedback
        };
        
        console.log('🎯 FULL USER CONTEXT ASSEMBLED:', {
          topic: fullUserContext.realTopic,
          educationLevel: fullUserContext.educationLevel,
          targetAudience: fullUserContext.targetAudience,
          userDetailLevel: fullUserContext.userDetailLevel,
          teacherName: fullUserContext.teacherName,
          blockType: fullUserContext.blockType,
          hasExampleContext: !!fullUserContext.exampleContext,
          hasBlockSpecificContext: !!fullUserContext.blockSpecificSettings[`${blockType}Context`],
          otherBlocksCount: fullUserContext.otherContentBlocks.length
        });
        
        // 🤖 Call real AI regeneration API with FULL CONTEXT
        const regenerationRequest = {
          environmentId: 'preview-environment',
          activityId: theoryActivity.id,
          blockType: blockType,
          feedback: feedback,
          originalContent: originalContent?.content?.text || '',
          // 🚀 NIEUWE VOLLEDIG CONTEXT
          fullUserContext: fullUserContext,
          // 🎯 NEW: ORIGINELE GENERATION CONTEXT voor expliciete feedback prompts
          originalGenerationContext: {
            // Basis prompt info
            originalPromptType: 'theory-content-block',
            originalBlockType: blockType,
            
            // Topic en bron content
            originalTopic: fullUserContext.realTopic,
            originalSourceContent: fullUserContext.originalSourceContent,
            
            // User settings die gebruikt werden voor originele generatie
            originalSettings: {
              detailLevel: fullUserContext.userDetailLevel,
              numberOfExamples: fullUserContext.blockSpecificSettings?.praktijkvoorbeeldCount || 1,
              exampleContext: fullUserContext.exampleContext || 'algemene context'
            },
            
            // Education & personalization context
            originalEducationLevel: fullUserContext.educationLevel,
            originalTargetAudience: fullUserContext.targetAudience,
            originalTeacherName: fullUserContext.teacherName,
            originalSchoolName: fullUserContext.schoolName,
            
            // Configuratie instructies die gebruikt werden
            originalConfigInstructions: [
              `Detailniveau ${fullUserContext.userDetailLevel}/5: ${getDetailLevelDescription(fullUserContext.userDetailLevel)}`,
              fullUserContext.exampleContext ? `Gebruik "${fullUserContext.exampleContext}" context voor voorbeelden` : '',
              fullUserContext.targetAudience ? `Doelgroep: ${fullUserContext.targetAudience}` : '',
              fullUserContext.contextInfo ? `Extra context: ${fullUserContext.contextInfo}` : ''
            ].filter(Boolean),
            
            // Welke andere content blocks werden gegenereerd (voor consistentie)
            relatedContentBlocks: fullUserContext.otherContentBlocks,
            allSelectedBlocks: fullUserContext.selectedContentBlocks
          }
        };

        console.log('🚀 Sending ENHANCED AI regeneration request with full user context');

        const response = await fetch('/api/regenerate-content-block', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(regenerationRequest)
        });

        if (!response.ok) {
          throw new Error(`AI regeneration failed: ${response.status}`);
        }

        const result = await response.json();
        console.log('✅ ENHANCED AI regeneration successful:', result);

        // 🔄 Update persistent activities state with new AI-generated content
        const newActivities = activities.map(activity => {
          if (activity?.id === theoryActivity.id) {
            const updatedBlocks = {
              ...activity.content.blocks,
              [blockType]: {
                ...activity.content.blocks[blockType],
                content: {
                  ...activity.content.blocks[blockType].content,
                  text: result.regeneratedBlock?.content?.text || result.content || result.text || 'Content regenerated successfully!'
                }
              }
            };
            
            const updatedActivity = {
              ...activity,
              content: {
                ...activity.content,
                blocks: updatedBlocks
              }
            };
            
            console.log('🎯 Theory activity updated with ENHANCED AI content:', updatedActivity);
            return updatedActivity;
          }
          return activity;
        });
        
        console.log('🎉 Activities state updated with ENHANCED AI regeneration!');
        updateActivities(newActivities);

      } else {
        // 🌐 PRODUCTION MODE: Use real environment ID for database updates
        console.log('🌐 Production mode - using real environment regeneration with full context');
        
        // Same full context approach for production
        const fullUserContext = {
          realTopic: formData.title || formData.customization?.environmentTitle || 'Onderwerp',
          originalSourceContent: formData.sourceContent,
          educationLevel: formData.customization?.educationLevel || 'hbo',
          targetAudience: formData.customization?.targetAudience,
          teacherName: formData.customization?.teacherName,
          userDetailLevel: theoryConfig.settings.detailLevel,
          exampleContext: theoryConfig.settings.exampleContext,
          // ... add all the same context fields
        };
        
        const regenerationRequest = {
          environmentId: previewData.id,
          activityType: 'theory',
          blockType: blockType,
          feedback: feedback,
          fullUserContext: fullUserContext
        };

        const response = await fetch('/api/regenerate-content-block', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(regenerationRequest)
        });

        if (!response.ok) {
          throw new Error(`AI regeneration failed: ${response.status}`);
        }

        const result = await response.json();
        console.log('✅ Production regeneration successful with full context:', result);
        
        // In production, the API should update the database
        // We might need to refetch or update local state accordingly
      }

    } catch (error) {
      console.error('❌ ENHANCED Theory AI regeneration failed:', error);
      alert(`Regeneration failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      // 🔧 FIX: Remove from regenerating set using BLOCK TYPE, not activity ID
      setRegeneratingTheory(prev => {
        const newSet = new Set(prev);
        newSet.delete(blockType); // ✅ Use blockType instead of theoryActivity.id
        return newSet;
      });
    }
  };

  // 🗑️ CONTENT BLOCK DELETE: Handle content block deletion
  const handleContentBlockDelete = async (blockType: string) => {
    console.log('🗑️ Content Block Delete Request:', { blockType });
    
    // Find the theory activity in current activities state
    const theoryActivity = (activities || []).find((activity: any) => activity?.type === 'theory');
    if (!theoryActivity) {
      console.error('❌ No theory activity found for deletion');
      return;
    }

    // Add to deleting set
    setDeletingBlocks(prev => new Set(prev).add(blockType));

    try {
      console.log('🗑️ Calling delete API for content block...');
      
      const deleteRequest = {
        environmentId: 'preview-environment',
        activityId: theoryActivity.id,
        blockType: blockType
      };

      const response = await fetch('/api/delete-content-block', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(deleteRequest)
      });

      if (!response.ok) {
        throw new Error(`Content block deletion failed: ${response.status}`);
      }

      const result = await response.json();
      console.log('✅ Content block deletion successful:', result);

      // Update persistent activities state by removing the content block
      const newActivities = activities.map(activity => {
        if (activity?.id === theoryActivity.id) {
          const updatedBlocks = { ...activity.content.blocks };
          delete updatedBlocks[blockType];
          
          const updatedActivity = {
            ...activity,
            content: {
              ...activity.content,
              blocks: updatedBlocks
            }
          };
          
          console.log('🎯 Theory activity updated with deleted content block:', updatedActivity);
          return updatedActivity;
        }
        return activity;
      });
      
      console.log('🎉 Activities state updated with content block deletion!');
      updateActivities(newActivities);

    } catch (error) {
      console.error('❌ Content block deletion failed:', error);
      alert(`Content block deletion failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      // Remove from deleting set
      setDeletingBlocks(prev => {
        const newSet = new Set(prev);
        newSet.delete(blockType);
        return newSet;
      });
    }
  };

  // ✏️ NEW: CONTENT BLOCK EDIT: Handle manual content block editing
  const handleContentBlockEdit = async (blockType: string, newContent: string) => {
    console.log('✏️ Content Block Edit Request:', { blockType, newContent });
    
    // Find the theory activity in current activities state
    const theoryActivity = (activities || []).find((activity: any) => activity?.type === 'theory');
    if (!theoryActivity) {
      console.error('❌ No theory activity found for editing');
      return;
    }

    try {
      console.log('✏️ Updating content block locally...');

      // Update persistent activities state with new content
      const newActivities = activities.map(activity => {
        if (activity?.id === theoryActivity.id) {
          const updatedBlocks = {
            ...activity.content.blocks,
            [blockType]: {
              ...activity.content.blocks[blockType],
              content: { text: newContent }
            }
          };
          
          const updatedActivity = {
            ...activity,
            content: {
              ...activity.content,
              blocks: updatedBlocks
            }
          };
          
          console.log('✏️ Theory activity updated with edited content:', updatedActivity);
          return updatedActivity;
        }
        return activity;
      });
      
      console.log('🎉 Activities state updated with manual edits!');
      updateActivities(newActivities);

      // 💾 Optional: Save to backend for persistence (for now, just local state)
      console.log('✅ Content block manual edit completed successfully');

    } catch (error) {
      console.error('❌ Content block edit failed:', error);
      alert(`Content block edit failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  // 🚀 FLASHCARD FEEDBACK: Handle flashcard regeneration (renamed for clarity)
  const handleFlashcardFeedback = async (blockType: string, blockId: string, feedback: string) => {
    console.log('🗃️ Flashcard Feedback Received:', { blockType, blockId, feedback });
    
    // Find the flashcard activity in current activities state
    const flashcardActivity = (activities || []).find((activity: any) => activity?.type === 'flashcards');
    if (!flashcardActivity) {
      console.error('❌ No flashcard activity found for regeneration');
      return;
    }

    // Add to regenerating set to show loading state
    setRegeneratingFlashcards(prev => new Set(prev).add('flashcards')); // 🎯 FIX: Use 'flashcards' instead of activity ID

          try {
      console.log('🤖 Calling AI regeneration API for flashcards...');
      
      // 🔍 DEBUG: Log the real flashcard content being sent to AI
      const realCards = flashcardActivity.content?.flashcards || flashcardActivity.content?.cards || [];
      console.log('🎯 REAL FLASHCARD CONTENT being sent to AI:', {
        cardCount: realCards.length,
        firstCard: realCards[0],
        allCards: realCards
      });
      
      // 🚀 REAL AI REGENERATION: Use explicit feedback prompt structure for flashcards
      const regenerationRequest = {
        environmentId: 'preview-environment', // 🎯 FIXED: Always use preview-environment for preview mode
        activityId: flashcardActivity.id,
        feedback: feedback,
        originalContent: formData.sourceContent || formData.title || '',
        // 🎯 NEW: Add the REAL flashcard content so AI knows what to improve!
        realFlashcardContent: flashcardActivity.content?.flashcards || flashcardActivity.content?.cards || [],
        // 🎯 NEW: Add originalGenerationContext for flashcards too
        originalGenerationContext: {
          originalPromptType: 'flashcard-generation',
          originalActivityType: 'flashcards',
          
          // Flashcard-specific generation context
          originalSourceContent: formData.sourceContent,
          originalTopic: formData.title || formData.customization?.environmentTitle || 'Flashcards',
          
          // Flashcard settings used for original generation
          originalSettings: {
            cardCount: flashcardsConfig.cardCount,
            enabledModes: flashcardsConfig.modes,
            difficultyRange: flashcardsConfig.difficultyRange,
            difficulty: formData.customization?.difficulty || 'medium'
          },
          
          // Education & personalization context
          originalEducationLevel: formData.customization?.educationLevel || 'hbo',
          originalTargetAudience: formData.customization?.targetAudience,
          originalTeacherName: formData.customization?.teacherName,
          originalSchoolName: formData.customization?.schoolName,
          
          // Original flashcard generation instructions
          originalConfigInstructions: [
            `Genereer exact ${flashcardsConfig.cardCount} flashcards`,
            `Leermodi: ${flashcardsConfig.modes.join(', ')}`,
            `Moeilijkheidsgraad: ${formData.customization?.difficulty || 'medium'}`,
            `Doelgroep: ${formData.customization?.targetAudience || 'studenten'}`,
            'FRONT: begrip/term (max 50 chars), BACK: definitie (max 200 chars)'
          ]
        }
      };

      // Call the regenerate-flashcards API
      const response = await fetch('/api/regenerate-flashcards', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(regenerationRequest)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'AI regeneration failed');
      }

      const result = await response.json();
      console.log('✅ AI Regeneration successful:', { 
        cardCount: result.cardCount,
        message: result.message 
      });

      // 🔄 Update persistent activities state with regenerated flashcards
      const updatedActivity = result.regeneratedActivity;
      const newActivities = activities.map(activity => 
        activity?.id === flashcardActivity.id ? updatedActivity : activity
      );
      updateActivities(newActivities);

      // 🔧 Clear sessionStorage for all flashcard modes after successful regeneration
      if (clearFlashcardSessionStorageRef.current) {
        console.log('🔧 TIMING: About to clear sessionStorage after AI regeneration');
        clearFlashcardSessionStorageRef.current();
        console.log('🧹 TIMING: SessionStorage cleared after AI regeneration');
        
        // 🔄 Force re-render to ensure all components pick up the cleared sessionStorage
        setTimeout(() => {
          console.log('🔄 TIMING: Forcing re-render after sessionStorage clear');
          // Trigger a small state change to force all components to re-render
          updateActivities([...newActivities]);
        }, 100);
      } else {
        console.warn('⚠️ clearFlashcardSessionStorageRef not available');
      }

      // 🔄 Re-render will happen automatically due to parent state change

      // 🎉 Show success message
      console.log('🎉 Flashcards successfully improved with AI!');

    } catch (error) {
      console.error('❌ Flashcard AI regeneration failed:', error);
      
      // 🚨 Show error to user (could be replaced with toast notification)
      alert(`Er is een fout opgetreden bij het verbeteren van de flashcards: ${error instanceof Error ? error.message : 'Onbekende fout'}. Probeer het later opnieuw.`);
    } finally {
      // Remove from regenerating set
      setRegeneratingFlashcards(prev => {
        const newSet = new Set(prev);
        newSet.delete('flashcards');
        return newSet;
      });
    }
  };

  // 🎭 Mock flashcard improvement function for preview mode
  const generateMockImprovedFlashcards = (originalCards: any[], feedback: string) => {
    const feedbackLower = feedback.toLowerCase();
    console.log('🎭 Generating mock improvements based on feedback:', feedback);
    
    // Smart feedback processing with more dramatic changes
    if (feedbackLower.includes('voeg') && feedbackLower.includes('toe')) {
      // Add multiple new cards for dramatic effect
      const newCards = [
        {
          front: '🆕 Nieuwe Term (AI)',
          back: `Definitie gebaseerd op jouw feedback: "${feedback.substring(0, 50)}..."`
        },
        {
          front: '✨ Extra Begrip',
          back: 'Extra flashcard toegevoegd door AI verbetering!'
        }
      ];
      console.log('🎭 Adding new cards:', newCards.length);
      return [...originalCards, ...newCards];
    }
    
    if (feedbackLower.includes('vervang') || feedbackLower.includes('verander')) {
      // Dramatically improve multiple cards
      const improvedCards = originalCards.map((card, index) => {
        if (index < 3) {
          return {
            ...card,
            front: `🔄 ${card.front}`,
            back: `✨ VERBETERD: ${card.back}\n\n💡 AI Feedback: "${feedback.substring(0, 40)}..."`
          };
        }
        return card;
      });
      console.log('🎭 Improved cards:', improvedCards.length);
      return improvedCards;
    }
    
    // Default: enhance ALL cards dramatically
    const enhancedCards = originalCards.map((card, index) => ({
      ...card,
      front: `⭐ ${card.front}`,
      back: `🤖 AI ENHANCED: ${card.back}\n\n📝 Feedback toegepast: "${feedback.substring(0, 30)}..."`
    }));
    
    console.log('🎭 Enhanced all cards with feedback');
    return enhancedCards;
  };



  // 🎭 Mock theory improvement function for preview mode - INTELLIGENT CONTENT GENERATION
  const generateMockImprovedTheoryContent = (currentContent: any, blockType: string, feedback: string) => {
    console.log('📚 Generating INTELLIGENT mock theory improvements for blockType:', blockType, 'with feedback:', feedback);
    
    const blocks = { ...currentContent.blocks };
    const feedbackLower = feedback.toLowerCase();
    
    // Find the specific block to improve
    if (blocks[blockType]) {
      const originalBlock = blocks[blockType];
      console.log('📚 Found block to improve:', blockType, originalBlock);
      
      // 🎯 INTELLIGENT CONTENT REPLACEMENT based on feedback keywords
      if (feedbackLower.includes('taylor swift')) {
        blocks[blockType] = {
          ...originalBlock,
          content: {
            ...originalBlock.content,
            text: generateTaylorSwiftAnalogy(blockType)
          }
        };
      } else if (feedbackLower.includes('sport') || feedbackLower.includes('voetbal') || feedbackLower.includes('tennis')) {
        blocks[blockType] = {
          ...originalBlock,
          content: {
            ...originalBlock.content,
            text: generateSportsAnalogy(blockType)
          }
        };
      } else if (feedbackLower.includes('koken') || feedbackLower.includes('recepten') || feedbackLower.includes('eten')) {
        blocks[blockType] = {
          ...originalBlock,
          content: {
            ...originalBlock.content,
            text: generateCookingAnalogy(blockType)
          }
        };
      } else if (feedbackLower.includes('eenvoudiger') || feedbackLower.includes('simpel')) {
        blocks[blockType] = {
          ...originalBlock,
          content: {
            ...originalBlock.content,
            text: `🔄 **VEREENVOUDIGD** (AI Regenerated):\n\n${simplifyContent(originalBlock.content?.text || '')}`
          }
        };
      } else if (feedbackLower.includes('uitgebreid') || feedbackLower.includes('meer detail')) {
        blocks[blockType] = {
          ...originalBlock,
          content: {
            ...originalBlock.content,
            text: `📚 **UITGEBREID** (AI Enhanced):\n\n${expandContent(originalBlock.content?.text || '')}`
          }
        };
      } else {
        // Generic improvement with completely new content
        blocks[blockType] = {
          ...originalBlock,
          content: {
            ...originalBlock.content,
            text: `🤖 **AI REGENERATED** (New Version):\n\n${generateGenericImprovement(originalBlock.content?.text || '', feedback)}`
          }
        };
      }
      
      console.log('✨ Block content COMPLETELY REPLACED for:', blockType);
    }
    
    return { blocks };
  };

  // 🎵 Generate Taylor Swift themed analogy
  const generateTaylorSwiftAnalogy = (blockType: string) => {
    if (blockType === 'analogie') {
      return `## Analogie 1: Taylor Swift's Albumreleases 🎵

**Vergelijking:** Preview Theorie is net als het bekijken van Taylor Swift's album tracklist voordat je het hele album beluistert.

**Uitleg:** Een tracklist geeft je een voorproefje van de belangrijkste songs, thema's en emoties zonder alles te onthullen. Zo geeft Preview Theorie je een kader of verwachting van wat je kunt verwachten voordat je iets grondig bestudeerd. Het helpt je om de grote lijnen te begrijpen en te bepalen of het de moeite waard is om je tijd en energie erin te investeren.

**Beperkingen:** Een tracklist is een samenvatting en kan misleiden. Bepaalde aspecten kunnen over- of onderbelicht worden, net zoals een preview een vertekend beeld kan geven van de werkelijke diepte van het onderwerp. 🎤✨`;
    }
    return "Taylor Swift themed content generated!";
  };

  // ⚽ Generate sports themed analogy  
  const generateSportsAnalogy = (blockType: string) => {
    if (blockType === 'analogie') {
      return `## Analogie 1: Voetbalwedstrijd Highlights ⚽

**Vergelijking:** Preview Theorie is net als het bekijken van voetbal highlights voordat je de hele wedstrijd ziet.

**Uitleg:** Highlights tonen je de belangrijkste momenten, doelpunten en cruciale wendingen zonder dat je 90 minuten hoeft te kijken. Zo geeft Preview Theorie je de kernpunten van een onderwerp zodat je snel begrijpt waar het over gaat en of je dieper wilt duiken.

**Beperkingen:** Highlights missen de opbouw, spanning en context tussen de belangrijke momenten. Net zo kan een preview de nuances en verbindingen tussen concepten over het hoofd zien. 🏆`;
    }
    return "Sports themed content generated!";
  };

  // 👩‍🍳 Generate cooking themed analogy
  const generateCookingAnalogy = (blockType: string) => {
    if (blockType === 'analogie') {
      return `## Analogie 1: Recept Sneak Peek 👩‍🍳

**Vergelijking:** Preview Theorie is net als het bekijken van de ingrediëntenlijst en foto van een gerecht voordat je gaat koken.

**Uitleg:** Een recept preview toont je de hoofdingrediënten en eindresultaat, zodat je kunt inschatten of het bij je smaak past en of je de benodigde vaardigheden hebt. Preview Theorie geeft je op dezelfde manier een voorproefje van de belangrijkste concepten.

**Beperkingen:** Je ziet niet de exacte bereidingswijze, timing of mogelijke valkuilen. Zo mist een preview ook de gedetailleerde uitleg en praktische toepassingen. 🍳✨`;
    }
    return "Cooking themed content generated!";
  };

  // 🔄 Simplify existing content  
  const simplifyContent = (originalText: string) => {
    return `Dit concept kun je het beste begrijpen als een soort vooruitblik. 

Het belangrijkste idee is: je krijgt alvast een beeld van wat er komt, zodat je beter voorbereid bent.

**Voordelen:**
- Sneller begrip
- Betere voorbereiding  
- Efficiënter leren

**Nadelen:**  
- Soms onvolledig
- Kan misleidend zijn`;
  };

  // 📚 Expand existing content
  const expandContent = (originalText: string) => {
    return `${originalText}

**EXTRA DETAILS (AI Enhanced):**

**Wetenschappelijke Achtergrond:**
Preview Theorie is gebaseerd op cognitieve psychologie en toont aan dat voorkennis de leereffectiviteit met 40-60% kan verhogen.

**Praktische Toepassingen:**
- Onderwijs: Overzichten voor complexe onderwerpen
- Business: Executive summaries van rapporten  
- Media: Trailers en previews voor entertainment
- Technologie: Demo's van nieuwe software

**Neurologische Basis:**
Het brein gebruikt 'schema's' - mentale frameworks die helpen nieuwe informatie te categoriseren en begrijpen. Previews activeren relevante schema's.

**Best Practices:**
1. Houd previews kort maar informatief
2. Highlight de belangrijkste voordelen
3. Wees eerlijk over beperkingen
4. Gebruik visuele elementen waar mogelijk`;
  };

  // 🤖 Generate generic improvement based on feedback
  const generateGenericImprovement = (originalText: string, feedback: string) => {
    return `Gebaseerd op jouw feedback: "${feedback.substring(0, 100)}..."

**Nieuwe Verbeterde Versie:**

Dit concept werkt als een intelligente vooruitblik die je helpt om complexe onderwerpen beter te begrijpen voordat je erin duikt.

**Kernprincipe:** Door eerst een overzicht te krijgen, kan je brein betere verbindingen maken en informatie efficiënter verwerken.

**Waarom dit werkt:**
- Activeert voorkennis
- Creëert mentale frameworks  
- Verbetert focus en aandacht
- Reduceert cognitieve belasting

**Praktisch voorbeeld:** Net als een routekaart bij een roadtrip - je weet waar je naartoe gaat en kunt onderweg betere beslissingen maken.

✨ *Deze content is aangepast op basis van jouw specifieke feedback!*`;
  };

  // 🎯 Helper function to convert detail level to description for generation context
  const getDetailLevelDescription = (level: number): string => {
    switch (level) {
      case 1: return "Zeer beknopt, focus op hoofdlijnen, korte zinnen";
      case 2: return "Compacte tekst met belangrijkste punten, directe taal";
      case 3: return "Gebalanceerde tekst van gemiddelde lengte met toelichting";
      case 4: return "Uitgebreid en gedetailleerd, dieper ingaan op nuances";
      case 5: return "Zeer uitgebreid en gedetailleerd, complexe zinnen, alle achtergronden";
      default: return "Gemiddeld detailniveau";
    }
  };

  // 🎮 ESC key functionality for modals
  useEffect(() => {
    const handleEscapeKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (showAddActivityModal) {
          setShowAddActivityModal(false)
        } else if (showConfigModal) {
          setShowConfigModal(false)
        }
      }
    }

    if (showAddActivityModal || showConfigModal) {
      document.addEventListener('keydown', handleEscapeKey)
    }

    return () => {
      document.removeEventListener('keydown', handleEscapeKey)
    }
  }, [showAddActivityModal, showConfigModal])

  return (
    <div className="relative">
      {/* 🆕 Removed: Navigation Bar - now handled by TopNavigationBar */}

      {/* Professional Activity Selection Modal */}
      {showAddActivityModal && (
        <motion.div 
          className="fixed inset-0 bg-black bg-opacity-60 backdrop-blur-sm z-[100] flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div 
            className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
            initial={{ scale: 0.8, opacity: 0, y: 30 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.8, opacity: 0, y: 30 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
          >
            {/* Header */}
            <div className="p-8 pb-6 text-center border-b border-gray-100">
              <motion.div
                className="w-16 h-16 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-2xl mx-auto mb-4 flex items-center justify-center"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.2, type: "spring" }}
              >
                <span className="text-3xl">✨</span>
              </motion.div>
              <h2 className="text-3xl font-bold text-gray-900 mb-2">Leeractiviteit Toevoegen</h2>
              <p className="text-gray-600 text-lg">Kies het type activiteit dat je wilt toevoegen aan je leeromgeving</p>
            </div>
            
            {/* Activity Cards or Empty State */}
            <div className="p-8 space-y-4">
              {availableActivities.length === 0 ? (
                /* 🎉 Empty State - All activities added! */
                <div className="text-center py-8">
                  <motion.div
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.5 }}
                    className="mb-6"
                  >
                    <div className="w-20 h-20 bg-gradient-to-br from-green-500 to-emerald-600 rounded-3xl mx-auto mb-4 flex items-center justify-center">
                      <span className="text-4xl">🎉</span>
                    </div>
                    <h3 className="text-2xl font-bold text-gray-900 mb-3">
                      Alle activiteiten toegevoegd!
                    </h3>
                    <p className="text-gray-600 text-lg">
                      Je hebt alle beschikbare activiteiten toegevoegd aan je leeromgeving.
                    </p>
                  </motion.div>
                </div>
              ) : (
                /* Regular Activity Cards */
                availableActivities.map((activity, index) => (
                <motion.button
                  key={activity.id}
                  onClick={() => handleActivityTypeSelect(activity.id)}
                  className="w-full group relative overflow-hidden rounded-2xl border-2 border-gray-200 hover:border-transparent transition-all duration-300 hover:shadow-2xl hover:scale-[1.02]"
                  initial={{ opacity: 0, x: -30 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.1 * index, duration: 0.4 }}
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                >
                  {/* Gradient Background on Hover */}
                  <div className={`absolute inset-0 bg-gradient-to-r ${activity.gradient} opacity-0 group-hover:opacity-10 transition-opacity duration-300`} />
                  
                  <div className="relative p-6 flex items-center gap-6">
                    {/* Icon Container */}
                    <div className={`w-16 h-16 bg-gradient-to-br ${activity.gradient} rounded-2xl flex items-center justify-center text-white text-2xl shadow-lg group-hover:scale-110 transition-transform duration-300`}>
                      {activity.icon}
                    </div>
                    
                    {/* Content */}
                    <div className="flex-1 text-left">
                      <h3 className="text-xl font-bold text-gray-900 mb-1 group-hover:text-gray-800">
                        {activity.name}
                      </h3>
                      <p className="text-gray-600 group-hover:text-gray-700">
                        {activity.description}
                      </p>
                    </div>
                    
                    {/* Arrow */}
                    <div className="w-8 h-8 rounded-full bg-gray-100 group-hover:bg-white flex items-center justify-center transition-all duration-300 group-hover:scale-110">
                      <svg className="w-4 h-4 text-gray-600 group-hover:text-gray-800" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </div>
                  </div>
                </motion.button>
                ))
              )}
            </div>
            
            {/* Footer */}
            <div className="p-8 pt-4 border-t border-gray-100">
              <button
                onClick={() => setShowAddActivityModal(false)}
                className="w-full px-6 py-3 text-gray-600 hover:text-gray-800 font-medium transition-colors rounded-xl hover:bg-gray-50"
              >
                Annuleren
              </button>
            </div>
          </motion.div>
        </motion.div>
              )}

      {/* Configuration Modal */}
      {showConfigModal && selectedActivityType && !isGenerating && (
        <motion.div 
          className="fixed inset-0 bg-black bg-opacity-60 backdrop-blur-sm z-[100] flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div 
            className="bg-white rounded-3xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto"
            initial={{ scale: 0.8, opacity: 0, y: 30 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.8, opacity: 0, y: 30 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
          >
            {selectedActivityType === 'theory' ? (
              <TheoryConfigurationPanel 
                config={theoryConfig}
                onChange={setTheoryConfig}
                onComplete={handleConfigComplete}
                onCancel={() => {
                  setShowConfigModal(false)
                  setSelectedActivityType(null)
                }}
              />
            ) : selectedActivityType === 'flashcards' ? (
              <FlashcardsConfigurationPanel 
                config={flashcardsConfig}
                onChange={setFlashcardsConfig}
                onComplete={handleConfigComplete}
                onCancel={() => {
                  setShowConfigModal(false)
                  setSelectedActivityType(null)
                }}
              />
            ) : selectedActivityType === 'exam-questions' ? (
              <div>
                {/* Header */}
                <div className="p-8 pb-6 text-center border-b border-gray-100">
                  <div className="w-16 h-16 bg-gradient-to-br from-purple-600 to-indigo-600 rounded-2xl mx-auto mb-4 flex items-center justify-center">
                    <span className="text-3xl">📝</span>
                  </div>
                  <h2 className="text-3xl font-bold text-gray-900 mb-2">Examenvragen Configureren</h2>
                  <p className="text-gray-600 text-lg">Stel de opdracht in: verdeling, modus en tijd</p>
                </div>
                <div className="p-8">
                  <ExamQuestionsConfigPanel config={examConfig} onChange={setExamConfig} />
                  <div className="mt-8 flex justify-end gap-3">
                    <button onClick={() => { setShowConfigModal(false); setSelectedActivityType(null) }} className="px-5 py-3 rounded-xl font-semibold border border-gray-300 text-gray-700">Annuleren</button>
                    <button onClick={handleConfigComplete} className="px-5 py-3 rounded-xl font-semibold text-white bg-gradient-to-r from-purple-600 to-indigo-600">Examenvragen toevoegen</button>
                  </div>
                </div>
              </div>
            ) : selectedActivityType === 'youtube-videos' ? (
              <YouTubeConfigurationPanel 
                config={youtubeConfig}
                onChange={setYoutubeConfig}
                onComplete={handleConfigComplete}
                onCancel={() => {
                  setShowConfigModal(false)
                  setSelectedActivityType(null)
                }}
              />
            ) : selectedActivityType === 'quiz' ? (
              <QuizConfigurationPanel 
                config={quizConfig}
                onChange={setQuizConfig}
                onComplete={handleConfigComplete}
                onCancel={() => {
                  setShowConfigModal(false)
                  setSelectedActivityType(null)
                }}
              />
            ) : null}
          </motion.div>
        </motion.div>
      )}

      {/* Generation Progress Modal */}
      {isGenerating && (
        <motion.div 
          className="fixed inset-0 bg-black bg-opacity-70 backdrop-blur-sm z-[110] flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div 
            className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full p-8 text-center"
            initial={{ scale: 0.8, opacity: 0, y: 30 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.8, opacity: 0, y: 30 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
          >
            {/* Header */}
            <div className="mb-8">
              <div className="w-20 h-20 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-2xl mx-auto mb-6 flex items-center justify-center">
                <span className="text-3xl">
                  {generationProgress.currentStep.includes('Quiz') ? '🎯' : '🤖'}
                </span>
              </div>
              <h3 className="text-3xl font-bold text-gray-900 mb-4">
                {generationProgress.currentStep.includes('Quiz') ? 'Miljonairs-quiz wordt klaargezet…' : 'AI Generatie'}
              </h3>
              <p className="text-lg text-gray-600">
                {generationProgress.currentStep.includes('Quiz') 
                  ? 'We bouwen 15 MC‑vragen, geldladder en 2 hulplijnen (50/50, Check)' 
                  : 'Theorie inhoud wordt gegenereerd...'
                }
              </p>
            </div>

            {/* Progress */}
            <div className="mb-8">
              {/* Progress Bar */}
              <div className="w-full bg-gray-200 rounded-full h-4 mb-4 overflow-hidden">
                <motion.div 
                  className="h-full bg-gradient-to-r from-purple-500 to-indigo-600 rounded-full"
                  initial={{ width: '0%' }}
                  animate={{ 
                    width: `${generationProgress.progress}%` 
                  }}
                  transition={{ duration: 0.5, ease: "easeOut" }}
                />
              </div>

              {/* Current Step */}
              <p className="text-lg font-medium text-purple-600 mb-2">
                {generationProgress.currentStep}
              </p>
              
              <p className="text-sm text-gray-500">
                {generationProgress.progress === 100 
                  ? '🎉 Generatie voltooid!' 
                  : '⏳ Dit duurt ongeveer 30-60 seconden...'
                }
              </p>
            </div>

            {/* Quiz Feature Preview (only show during quiz generation) */}
            {generationProgress.currentStep.includes('Quiz') && (
              <div className="grid grid-cols-2 gap-4 mb-6 text-left">
                <div className="p-3 rounded-lg bg-gray-50 border">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-purple-600">🏆</span>
                    <span className="font-medium text-gray-800 text-sm">15 Vragen Geldladder</span>
                  </div>
                  <p className="text-xs text-gray-600">Checkpoints bij vraag 5 en 10</p>
                </div>

                <div className="p-3 rounded-lg bg-gray-50 border">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-purple-600">⚡</span>
                    <span className="font-medium text-gray-800 text-sm">Hulplijnen</span>
                  </div>
                  <p className="text-xs text-gray-600">50/50 en Check (elk 1× per quiz)</p>
                </div>

                <div className="p-3 rounded-lg bg-gray-50 border">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-purple-600">⭐</span>
                    <span className="font-medium text-gray-800 text-sm">2:00 minuut per vraag</span>
                  </div>
                  <p className="text-xs text-gray-600">Strakke tijdsdruk voor focus</p>
                </div>

                <div className="p-3 rounded-lg bg-gray-50 border">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-purple-600">📊</span>
                    <span className="font-medium text-gray-800 text-sm">Leerfeedback</span>
                  </div>
                  <p className="text-xs text-gray-600">Uitleg na elk antwoord</p>
                </div>
              </div>
            )}

            {/* Animated Dots */}
            <div className="flex justify-center space-x-1">
              {[0, 1, 2].map((i) => (
                <motion.div
                  key={i}
                  className="w-2 h-2 bg-purple-500 rounded-full"
                  animate={{
                    scale: [1, 1.2, 1],
                    opacity: [0.7, 1, 0.7]
                  }}
                  transition={{
                    duration: 1.5,
                    repeat: Infinity,
                    delay: i * 0.2
                  }}
                />
              ))}
            </div>
          </motion.div>
        </motion.div>
      )}

      {/* StudentInterface with Add Activity Button */}
      <div> {/* 🆕 Removed pt-20 offset - handled by main layout */}
        <div style={{ position: 'relative' }}>
          <StudentInterface
            shareUrl="preview"
            mockEnvironment={previewData}
            previewMode={true}
            feedbackMode={true}
            onAddActivity={() => setShowAddActivityModal(true)}
            onRemoveActivity={removeActivity}
            onContentBlockFeedback={handleUnifiedContentBlockFeedback}
            onContentBlockDelete={handleContentBlockDelete}
            onContentBlockEdit={handleContentBlockEdit}
            regeneratingBlocks={new Set([...regeneratingFlashcards, ...regeneratingTheory, ...regeneratingYouTubeVideos])}
            deletingBlocks={deletingBlocks}
            autoNavigateToActivity={autoNavigateToActivity}
            onNavigationComplete={() => setAutoNavigateToActivity(null)}
            onFlashcardRegenerated={handleFlashcardRegenerated}
    
          />
          

        </div>
      </div>
    </div>
  )
}

// 🆕 NIEUWE THEORY CONFIGURATION PANEL - 3x2 Grid met Automatic Counts 🎨
function TheoryConfigurationPanel({ 
  config, 
  onChange, 
  onComplete, 
  onCancel 
}: {
  config: any
  onChange: (config: any) => void
  onComplete: () => void
  onCancel: () => void
}) {
  // 🆕 AUTOMATISCHE COUNTS: Bereken op basis van detailLevel
  const automaticCounts = getAutomaticCounts(config.settings?.detailLevel || 3);

  const updateSettings = (updates: any) => {
    onChange({
      ...config,
      settings: { ...config.settings, ...updates }
    })
  }

  // 🆕 ALLE CONTENT BLOKKEN ZIJN ALTIJD ACTIEF - Met juiste iconen zoals in origineel
  const allBlocks = [
    { 
      id: 'kernconcept', 
      name: 'Kernconcept & Uitleg', 
      icon: '🎯', 
      description: 'De ruggengraat van de les - heldere, fundamentele uitleg van het onderwerp'
    },
    { 
      id: 'sleutelbegrippen', 
      name: 'Sleutelbegrippen & Definities', 
      icon: '📖', 
      description: 'Belangrijkste terminologie voor een duidelijke begrippenlijst'
    },
    { 
      id: 'praktijkvoorbeeld', 
      name: 'Praktijkvoorbeeld', 
      icon: '🌍', 
      description: 'Verbind abstracte theorie met herkenbare, concrete situaties uit de praktijk'
    },
    { 
      id: 'uitgewerkt-voorbeeld', 
      name: 'Uitgewerkte Oefenopgave', 
      icon: '🔧', 
      description: 'Stap-voor-stap uitgewerkte oefenopgave die studenten kunnen volgen en leren'
    },
    { 
      id: 'analogie', 
      name: 'Analogie', 
      icon: '🔗', 
      description: 'Vergelijkingen en metaforen om moeilijke concepten begrijpelijk te maken'
    },
    { 
      id: 'misvattingen', 
      name: 'Misvattingen & Samenvatting', 
      icon: '✅', 
      description: 'Veelgemaakte fouten corrigeren en kernpunten samenvatten'
    }
  ];

  // 🆕 ZORG ERVOOR DAT ALLE BLOKKEN ALTIJD GESELECTEERD ZIJN
  const selectedBlocks = allBlocks.map(block => block.id);
  
  // Update config als selectedContentBlocks niet alle blokken bevat
  if (!config.selectedContentBlocks || config.selectedContentBlocks.length !== allBlocks.length) {
    onChange({
      ...config,
      selectedContentBlocks: selectedBlocks
    });
  }

  return (
    <div>
      {/* Header */}
      <div className="p-8 pb-6 text-center border-b border-gray-100">
        <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl mx-auto mb-4 flex items-center justify-center">
          <span className="text-3xl">📚</span>
        </div>
        <h2 className="text-3xl font-bold text-gray-900 mb-2">Theorie Configureren</h2>
        <p className="text-gray-600 text-lg">Stel de theorie-inhoud in naar jouw wensen</p>
      </div>

      {/* Configuration Content */}
      <div className="p-8 space-y-8">
        
        {/* AI Instruction Container */}
        <div className="bg-gradient-to-r from-purple-50 to-indigo-50 rounded-xl p-6 border border-purple-200 backdrop-blur-sm hover:shadow-lg hover:shadow-purple-500/10 transition-all duration-300"
             style={{
               background: 'linear-gradient(135deg, rgba(147, 51, 234, 0.08) 0%, rgba(79, 70, 229, 0.05) 100%)',
               backdropFilter: 'blur(8px)',
               WebkitBackdropFilter: 'blur(8px)',
               boxShadow: '0 4px 16px 0 rgba(147, 51, 234, 0.1), inset 0 1px 0 rgba(255, 255, 255, 0.2)'
             }}
        >
          <h4 className="font-semibold text-purple-900 mb-2">Help de AI het beste resultaat te geven</h4>
          <p className="text-sm text-purple-800 leading-relaxed">
            Laat de AI zo goed mogelijk weten wat je in het theorie-onderdeel wilt hebben. 
            Selecteer hieronder welke content-blokken je wilt en stel de instellingen af op jouw doelgroep en context.
          </p>
        </div>

        {/* Detail Level Slider */}
        <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 border border-gray-200"
             style={{
               backdropFilter: 'blur(6px)',
               WebkitBackdropFilter: 'blur(6px)',
               boxShadow: '0 2px 12px 0 rgba(0, 0, 0, 0.05), inset 0 1px 0 rgba(255, 255, 255, 0.3)'
             }}
        >
          <h4 className="font-medium text-gray-900 mb-4">Detailniveau (bepaalt diepgang van alle theorie onderdelen)</h4>
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-600 min-w-[60px]">Beknopt</span>
            <div className="flex-1">
              <input
                type="range"
                min="1"
                max="5"
                value={config.settings?.detailLevel || 3}
                onChange={(e) => updateSettings({ detailLevel: Number(e.target.value) })}
                className="w-full h-3 rounded-lg appearance-none cursor-pointer transition-all duration-300 hover:h-4"
                style={{
                  background: `linear-gradient(90deg, 
                    rgba(147, 51, 234, 0.8) 0%, 
                    rgba(168, 85, 247, 0.6) ${((config.settings?.detailLevel || 3) - 1) / 4 * 100}%, 
                    rgba(229, 231, 235, 0.5) ${((config.settings?.detailLevel || 3) - 1) / 4 * 100}%, 
                    rgba(229, 231, 235, 0.5) 100%)`,
                  boxShadow: '0 2px 8px -1px rgba(147, 51, 234, 0.2), inset 0 1px 2px rgba(0, 0, 0, 0.1)'
                }}
              />
            </div>
            <span className="text-sm text-gray-600 min-w-[70px]">{config.settings?.detailLevel || 3}/5</span>
            <span className="text-sm text-gray-600 min-w-[80px]">Uitgebreid</span>
          </div>
        </div>

        {/* 🆕 UNIVERSEEL CONTEXT VELD - Direct onder detailniveau slider */}
        <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 border border-gray-200"
             style={{
               backdropFilter: 'blur(6px)',
               WebkitBackdropFilter: 'blur(6px)',
               boxShadow: '0 2px 12px 0 rgba(0, 0, 0, 0.05), inset 0 1px 0 rgba(255, 255, 255, 0.3)'
             }}
        >
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Context voor voorbeelden/analogieën/misvattingen (optioneel)
          </label>
          <input
            type="text"
            value={config.settings?.exampleContext || ''}
            onChange={(e) => updateSettings({ exampleContext: e.target.value })}
            placeholder="bijv. 'de zorgsector', 'onderwijs', 'de technische industrie'"
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 hover:border-purple-300 hover:shadow-sm transition-all duration-200 text-sm text-gray-900"
          />
          <p className="mt-2 text-xs text-gray-500">
            Deze context wordt gebruikt bij het genereren van praktijkvoorbeelden, analogieën en misvattingen om ze relevanter te maken voor jouw doelgroep.
          </p>
        </div>

        {/* 🆕 CONTENT BLOKKEN - 3x2 GRID LAYOUT */}
        <div className="space-y-4">
          <h4 className="text-xl font-bold text-gray-900">Content Blokken (6/6)</h4>
          
          <div className="grid grid-cols-2 gap-4">
            {allBlocks.map((block, index) => (
              <div key={block.id} 
                   className="bg-purple-50 border border-purple-200 rounded-lg p-4 transition-all duration-300 hover:shadow-lg hover:shadow-purple-500/10"
                   style={{
                     background: 'linear-gradient(135deg, rgba(147, 51, 234, 0.08) 0%, rgba(79, 70, 229, 0.05) 100%)',
                     backdropFilter: 'blur(8px)',
                     WebkitBackdropFilter: 'blur(8px)',
                     boxShadow: '0 2px 12px 0 rgba(147, 51, 234, 0.1), inset 0 1px 0 rgba(255, 255, 255, 0.2)'
                   }}
              >
                <div className="flex items-center justify-between w-full">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center text-white">
                      <span className="text-sm">{block.icon}</span>
                    </div>
                    <div className="flex-1">
                      <h6 className="font-semibold text-purple-900 text-sm">{block.name}</h6>
                      <p className="text-xs text-purple-700 mt-1">{block.description}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-green-500 flex items-center justify-center">
                      <span className="text-white text-xs">✓</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="p-8 pt-4 border-t border-gray-100 flex gap-4">
        <button
          onClick={onCancel}
          className="flex-1 px-6 py-3 text-gray-600 hover:text-gray-800 font-medium transition-colors rounded-xl hover:bg-gray-50"
        >
          Annuleren
        </button>
        <button
          onClick={onComplete}
          className="flex-1 px-6 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-medium rounded-xl hover:from-purple-700 hover:to-indigo-700 transition-all duration-300 shadow-lg"
        >
          Theorie Toevoegen
        </button>
      </div>
    </div>
  )
}

// Flashcards Configuration Panel Component
function FlashcardsConfigurationPanel({ 
  config, 
  onChange, 
  onComplete, 
  onCancel 
}: {
  config: any
  onChange: (config: any) => void
  onComplete: () => void
  onCancel: () => void
}) {
  const updateConfig = (updates: any) => {
    onChange({ ...config, ...updates })
  }

  return (
    <div>
      {/* Header */}
      <div className="p-8 pb-6 text-center border-b border-gray-100">
        <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-pink-600 rounded-2xl mx-auto mb-4 flex items-center justify-center">
          <span className="text-3xl">🗃️</span>
        </div>
        <h2 className="text-3xl font-bold text-gray-900 mb-2">Flashcards Configureren</h2>
        <p className="text-gray-600 text-lg">Stel je leerkaarten in met verschillende leermodi</p>
      </div>

      {/* Configuration Content */}
      <div className="p-8 space-y-8">
        
        {/* Card Count - Nu bovenaan! */}
        <div>
          <h4 className="text-xl font-bold text-gray-900 mb-4">Aantal flashcards</h4>
          <input
            type="range"
            min="5"
            max="15"
            value={config.cardCount}
            onChange={(e) => updateConfig({ cardCount: parseInt(e.target.value) })}
            className="w-full h-3 bg-gray-200 rounded-lg appearance-none cursor-pointer"
            style={{
              background: `linear-gradient(to right, #A855F7 0%, #A855F7 ${((config.cardCount - 5) / 10) * 100}%, #E5E7EB ${((config.cardCount - 5) / 10) * 100}%, #E5E7EB 100%)`
            }}
          />
          <div className="flex justify-between text-sm text-gray-600 mt-2">
            <span>5 kaarten</span>
            <span className="font-semibold text-purple-600">{config.cardCount} kaarten</span>
            <span>15 kaarten</span>
          </div>
        </div>

        {/* Learning Modes */}
        <div>
          <h4 className="text-xl font-bold text-gray-900 mb-6">Leermodi (allemaal inbegrepen)</h4>
          <div className="grid grid-cols-2 gap-4">
            {[
              { key: 'study', name: 'Leermodus', icon: '📖', description: 'Verken alle kaarten in je eigen tempo' },
              { key: 'practice', name: 'Oefenmodus', icon: '🎯', description: 'Test jezelf met willekeurige kaarten' },
              { key: 'write', name: 'Schrijfmodus', icon: '✍️', description: 'Type de antwoorden uit je hoofd' },
                              { key: 'match', name: 'Gamemodus', icon: '🧩', description: 'Spannend geheugenspel met uitdagende levels - match alle paren en word een echte Memory Master!' }
            ].map((mode) => (
              <div
                key={mode.key}
                className="p-4 rounded-xl bg-purple-50 border border-purple-200"
              >
                <div className="flex items-center gap-3 mb-2">
                  <span className="text-xl">{mode.icon}</span>
                  <h5 className="font-semibold text-purple-900">{mode.name}</h5>
                </div>
                <p className="text-sm text-purple-700">{mode.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="p-8 pt-4 border-t border-gray-100 flex gap-4">
        <button
          onClick={onCancel}
          className="flex-1 px-6 py-3 text-gray-600 hover:text-gray-800 font-medium transition-colors rounded-xl hover:bg-gray-50"
        >
          Annuleren
        </button>
        <button
          onClick={onComplete}
          className="flex-1 px-6 py-3 bg-purple-600 text-white font-medium rounded-xl hover:bg-purple-700 transition-colors"
        >
          Flashcards Toevoegen
        </button>
      </div>
    </div>
  )
} 

// 📺 YouTube Video Configuration Panel Component
function YouTubeConfigurationPanel({ 
  config, 
  onChange, 
  onComplete, 
  onCancel 
}: {
  config: any
  onChange: (config: any) => void
  onComplete: () => void
  onCancel: () => void
}) {
  const updateConfig = (updates: any) => {
    onChange({ ...config, ...updates })
  }

  // YouTube URL validation en ID extractie
  const extractYouTubeId = (url: string): string | null => {
    if (!url) return null;
    const regex = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/;
    const match = url.match(regex);
    return match ? match[1] : null;
  }

  const isValidYouTubeUrl = (url: string): boolean => {
    return extractYouTubeId(url) !== null;
  }

  const videoId = extractYouTubeId(config.youtubeUrl || '');
  const isUrlValid = isValidYouTubeUrl(config.youtubeUrl || '');

  return (
    <div>
      {/* Header */}
      <div className="p-8 pb-6 text-center border-b border-gray-100">
        <div className="w-16 h-16 bg-gradient-to-br from-red-500 to-pink-600 rounded-2xl mx-auto mb-4 flex items-center justify-center">
          <span className="text-3xl">📺</span>
        </div>
        <h2 className="text-3xl font-bold text-gray-900 mb-2">YouTube Video Toevoegen</h2>
        <p className="text-gray-600 text-lg">Voeg een educatieve YouTube video toe aan je leeromgeving</p>
      </div>

      {/* Configuration Content */}
      <div className="p-8 space-y-8">
        {/* Video Titel */}
        <div>
          <label className="block text-lg font-semibold text-gray-900 mb-3">
            Video Titel <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={config.title || ''}
            onChange={(e) => updateConfig({ title: e.target.value })}
            placeholder="Bijv. Introductie tot Fotosynthese"
            className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-red-500 focus:border-red-500 text-lg text-gray-900"
          />
          <p className="text-sm text-gray-500 mt-2">Geef de video een duidelijke titel die studenten begrijpen</p>
        </div>

        {/* YouTube URL */}
        <div>
          <label className="block text-lg font-semibold text-gray-900 mb-3">
            YouTube URL <span className="text-red-500">*</span>
          </label>
          <input
            type="url"
            value={config.youtubeUrl || ''}
            onChange={(e) => updateConfig({ youtubeUrl: e.target.value })}
            placeholder="https://www.youtube.com/watch?v=VIDEO_ID of https://youtu.be/VIDEO_ID"
            className={`w-full px-4 py-3 border rounded-xl focus:ring-2 text-lg text-gray-900 ${
              config.youtubeUrl && !isUrlValid 
                ? 'border-red-300 focus:ring-red-500 focus:border-red-500' 
                : 'border-gray-300 focus:ring-red-500 focus:border-red-500'
            }`}
          />
          {config.youtubeUrl && !isUrlValid && (
            <p className="text-sm text-red-600 mt-2">⚠️ Dit lijkt geen geldige YouTube URL te zijn</p>
          )}
          {isUrlValid && (
            <p className="text-sm text-green-600 mt-2">✅ Geldige YouTube URL gedetecteerd</p>
          )}
          <p className="text-sm text-gray-500 mt-2">Plak hier de volledige YouTube URL</p>
        </div>

        {/* Video Preview (indien URL geldig is) */}
        {isUrlValid && videoId && (
          <div className="border border-gray-200 rounded-xl p-4 bg-gray-50">
            <h4 className="text-lg font-semibold text-gray-900 mb-3">Video Preview</h4>
            <div className="aspect-video rounded-lg overflow-hidden">
              <iframe
                src={`https://www.youtube.com/embed/${videoId}`}
                title="Video Preview"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="w-full h-full"
              />
            </div>
          </div>
        )}

        {/* Optionele Beschrijving */}
        <div>
          <label className="block text-lg font-semibold text-gray-900 mb-3">
            Beschrijving (optioneel)
          </label>
          <textarea
            value={config.description || ''}
            onChange={(e) => updateConfig({ description: e.target.value })}
            placeholder="Korte uitleg over wat studenten in deze video gaan leren..."
            className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-red-500 focus:border-red-500 text-lg text-gray-900 h-24 resize-none"
          />
          <p className="text-sm text-gray-500 mt-2">Geef context aan studenten over de video content</p>
        </div>

        {/* Kijkinstructies */}
        <div>
          <label className="block text-lg font-semibold text-gray-900 mb-3">
            Instructies voor Studenten (optioneel)
          </label>
          <textarea
            value={config.studentInstructions || ''}
            onChange={(e) => updateConfig({ studentInstructions: e.target.value })}
            placeholder="Bijv. Let vooral op de voorbeelden die gegeven worden en noteer de belangrijkste begrippen..."
            className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-red-500 focus:border-red-500 text-lg text-gray-900 h-32 resize-none"
          />
          <p className="text-sm text-gray-500 mt-2">Geef studenten specifieke aandachtspunten tijdens het kijken</p>
        </div>
      </div>

      {/* Footer */}
      <div className="p-8 pt-4 border-t border-gray-100 flex gap-4">
        <button
          onClick={onCancel}
          className="flex-1 px-6 py-3 text-gray-600 hover:text-gray-800 font-medium transition-colors rounded-xl hover:bg-gray-50"
        >
          Annuleren
        </button>
        <button
          onClick={onComplete}
          disabled={!config.title || !isUrlValid}
          className={`flex-1 px-6 py-3 font-medium rounded-xl transition-colors ${
            config.title && isUrlValid
              ? 'bg-red-600 text-white hover:bg-red-700'
              : 'bg-gray-300 text-gray-500 cursor-not-allowed'
          }`}
        >
          YouTube Video Toevoegen
        </button>
      </div>
    </div>
  )
} 

// 🎯 Quiz Grid Configuration Panel Component
function QuizConfigurationPanel({ 
  config, 
  onChange, 
  onComplete, 
  onCancel 
}: {
  config: any
  onChange: (config: any) => void
  onComplete: () => void
  onCancel: () => void
}) {
  const updateConfig = (updates: any) => {
    onChange({ ...config, ...updates })
  }

  // 🎮 ESC key functionality for cancel
  useEffect(() => {
    const handleEscapeKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCancel()
      }
    }

    document.addEventListener('keydown', handleEscapeKey)
    return () => {
      document.removeEventListener('keydown', handleEscapeKey)
    }
  }, [onCancel])

  return (
    <div className="max-h-[80vh] overflow-y-auto">
      <div className="p-8 pb-6">
        <div className="flex items-center mb-6">
          <div className="p-3 bg-gradient-to-br from-purple-200 to-purple-300 rounded-xl mr-4">
            <Target className="w-6 h-6 text-purple-800" />
          </div>
          <div>
            <h3 className="text-2xl font-bold text-gray-900">Quiz Configureren</h3>
            <p className="text-gray-600 mt-1">Stel de quiz-inhoud in naar jouw wensen</p>
          </div>
        </div>

        {/* Aantal vragen - vast 15 (Miljonairs) */}
        <div className="mb-8">
          <h4 className="text-xl font-bold text-gray-900 mb-2">Aantal vragen</h4>
          <div className="text-gray-700">Altijd 15 vragen in Miljonairs-stijl.</div>
        </div>

        {/* Percentage goed antwoorden - niet van toepassing */}
        <div className="mb-8">
          <h4 className="text-xl font-bold text-gray-900 mb-2">Drempel</h4>
          <div className="text-gray-700">Niet van toepassing: de quiz stopt bij een fout antwoord. Checkpoints op vraag 5 en 10.</div>
        </div>
      </div>

      {/* Footer */}
      <div className="p-8 pt-4 border-t border-gray-100 flex gap-4">
        <button
          onClick={onCancel}
          className="flex-1 px-6 py-3 bg-purple-100 text-purple-700 hover:bg-purple-200 hover:text-purple-800 font-medium transition-colors rounded-xl border border-purple-300"
        >
          Annuleren
        </button>
        <button
          onClick={onComplete}
          className="flex-1 px-6 py-3 bg-purple-600 text-white font-medium rounded-xl hover:bg-purple-700 transition-colors"
        >
          Quiz Toevoegen
        </button>
      </div>
    </div>
  )
} 