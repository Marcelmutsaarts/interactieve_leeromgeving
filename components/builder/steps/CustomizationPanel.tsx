'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { type BuilderFormData } from '../../../types/builder'
import { validateCustomization, getValidationMessage, validateAllSteps } from '../../../lib/validation'
import { isValidHexColor } from '../../../lib/utils'
import { normalizeTextColor, isLightColor, getContrastRatio } from '../../../lib/color-utils'
import { Palette } from 'lucide-react'
import BuilderPreview from '../BuilderPreview'
import type { TheoryConfig } from '../../../types/builder'
import { getContentBlockById } from '../../../lib/activities/content-blocks'
// 🆕 Import progress indicator components
import GenerationProgressIndicator from '../progress/GenerationProgressIndicator'
import { useSSEProgress } from '../progress/useSSEProgress'
import { useAudioFeedback } from '../../../lib/audio'
import { 
  type ProgressStep, 
  createInitialSteps, 
  updateStepStatus,
  THEORY_GENERATION_STEPS,
  QUIZ_GENERATION_STEPS
} from '../progress/types'

interface CustomizationPanelProps {
  formData: BuilderFormData
  onChange: (updates: Partial<BuilderFormData>) => void
  onNext: () => void
  onPrevious: () => void
  onPreviewGenerated?: (previewData: {
    environmentId?: string
    generatedContent?: any[]
    shareUrl?: string
  }) => void
}

interface GenerationState {
  isGenerating: boolean
  isSuccess: boolean
  error: string | null
  shareUrl: string | null
}

// Personalization options
const personalizationOptions = [
  {
    id: 'identity' as const,
    title: 'Leeromgeving identiteit',
    description: 'Titel, doelgroep, docent info en welkomstbericht',
    icon: '📚',
    color: 'purple'
  },
  {
    id: 'branding' as const,
    title: 'Kleuren en huisstijl', 
    description: 'Logo en kleuren voor je leeromgeving',
    icon: '🎨',
    color: 'purple'
  }
]

// 🎯 Helper function to get content block display name
function getContentBlockDisplayName(blockType: string): string {
  const blockDef = getContentBlockById(blockType as any)
  return blockDef?.name || blockType
}

export default function CustomizationPanel({ formData, onChange, onNext, onPrevious, onPreviewGenerated }: CustomizationPanelProps) {
  // 🎵 Audio Feedback Hook
  const { playVictory } = useAudioFeedback()

  const [validationError, setValidationError] = useState<string>('')
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set(['identity', 'branding']))
  const [generation, setGeneration] = useState<GenerationState>({
    isGenerating: false,
    isSuccess: false,
    error: null,
    shareUrl: null
  })
  
  // 🆕 Progress indicator state
  const [sessionId, setSessionId] = useState<string>('')
  const [initialSteps, setInitialSteps] = useState<ProgressStep[]>([])
  const [showProgress, setShowProgress] = useState(false)
  
  // ✅ Scroll to top when component mounts
  useEffect(() => {
    // Immediate scroll to top
    window.scrollTo(0, 0)
    // Also try smooth scroll as backup
    setTimeout(() => {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }, 50)
  }, [])
  
  // 🚀 SSE Progress Hook (only active when showProgress is true)
  const sseProgress = useSSEProgress({
    sessionId: showProgress ? sessionId : '', // Only connect when showProgress is true
    initialSteps,
    onComplete: (success, error) => {
      console.log('🎊 Generation completed:', success, error)
      setShowProgress(false)
      if (success) {
        // Navigate to next step on success
        onNext()
      } else {
        setGeneration(prev => ({
          ...prev,
          isGenerating: false,
          error: error || 'Generatie gefaald'
        }))
      }
    },
    onError: (error) => {
      console.error('❌ SSE Error:', error)
      setGeneration(prev => ({
        ...prev,
        error: `Verbinding error: ${error}`
      }))
    }
  })
  
  // 🎨 PROFESSIONAL COLOR THEMES - Complete primary + text color combinations!
  const colorCombinations = [
    { 
      name: 'Paars met Wit', 
      description: 'Professioneel en elegant',
      primary: '#7C3AED', 
      textColor: 'white',
      gradient: 'from-purple-600 via-purple-500 to-indigo-600',
      isDefault: true
    },
    { 
      name: 'Rood met Wit', 
      description: 'Helder en dynamisch',
      primary: '#DC2626', 
      textColor: 'white',
      gradient: 'from-red-600 via-red-500 to-rose-600'
    },
    { 
      name: 'Zwart met Roze', 
      description: 'Modern en opvallend',
      primary: '#000000', 
      textColor: '#EC4899',
      gradient: 'from-gray-900 via-gray-800 to-pink-900'
    }
  ]

  const updateCustomization = (field: keyof BuilderFormData['customization'], value: string | number | undefined) => {
    onChange({
      customization: {
        ...formData.customization,
        [field]: value
      }
    })
  }

  // 🎨 COMPLETE THEME SELECTION - Sets both primary + text color!
  const selectColorPreset = (combo: typeof colorCombinations[0]) => {
    console.log('🎨 THEME SELECTED:', {
      name: combo.name,
      primary: combo.primary,
      textColor: combo.textColor,
      description: combo.description
    });
    
    onChange({
      customization: {
        ...formData.customization,
        primaryColor: combo.primary,
        textColor: combo.textColor,
        brandColor: combo.primary // Legacy compatibility
      }
    })
  }



  // Handle section expansion
  const toggleSection = (sectionId: string) => {
    const newExpanded = new Set(expandedSections)
    if (newExpanded.has(sectionId)) {
      newExpanded.delete(sectionId)
    } else {
      newExpanded.add(sectionId)
    }
    setExpandedSections(newExpanded)
  }

  // AI generation for environment title
  const generateEnvironmentTitle = async () => {
    if (!formData.sourceContent || formData.sourceContent.trim().length === 0) {
      return 'Interactieve Leeromgeving' // Fallback
    }

    try {
      // Extract first few words or main topic from source content
      const content = formData.sourceContent.trim()
      const firstSentence = content.split(/[.!?]/)[0]
      const words = firstSentence.split(' ').slice(0, 4).join(' ')
      
      // Simple title generation based on content
      if (words.length > 5) {
        return words.charAt(0).toUpperCase() + words.slice(1)
      }
      
      return 'Interactieve Leeromgeving'
    } catch (error) {
      console.error('Error generating title:', error)
      return 'Interactieve Leeromgeving'
    }
  }

  const handleGenerate = async () => {
    // First validate all steps
    const fullValidation = validateAllSteps(formData)
    if (!fullValidation.isValid) {
      setGeneration(prev => ({ 
        ...prev, 
        error: `Validatie fout:\n${getValidationMessage(fullValidation)}`
      }))
      return
    }

    // 🚀 Initialize progress steps based on selected activities  
    // 🎯 FIXED: Use only the steps that the API actually sends
    console.log('🎯 PROGRESS DEBUG: Initializing steps for activities:', {
      selectedActivities: formData.selectedActivities,
      hasTheory: formData.selectedActivities.includes('theory'),
      hasQuiz: formData.selectedActivities.includes('quiz'),
      hasFlashcards: formData.selectedActivities.includes('flashcards')
    })

    const allSteps = []
    
    // 🧠 Theory steps that API actually sends - now with individual content blocks!
    if (formData.selectedActivities.includes('theory')) {
      const baseTheorySteps = [
        { id: 'validate_content', title: 'Content valideren', description: 'Controleren of de broninhoud geschikt is voor AI-generatie' },
        { id: 'extract_topic', title: 'Onderwerp extraheren', description: 'Hoofdonderwerp bepalen uit de broninhoud' },
        { id: 'prepare_prompts', title: 'AI prompts voorbereiden', description: 'Content block prompts samenstellen voor AI-generatie' }
      ]
      
      // 🎯 Add individual content block steps based on selection
      const theoryConfig = formData.activityConfigs?.theory as TheoryConfig | undefined
      const selectedBlocks = theoryConfig?.selectedContentBlocks || []
      
      const contentBlockSteps = selectedBlocks.map(blockType => ({
        id: `generate_${blockType}`,
        title: `${getContentBlockDisplayName(blockType)} genereren`,
        description: `AI genereert ${blockType} content block`
      }))
      
      console.log('🧠 Adding theory steps:', {
        baseSteps: baseTheorySteps.length,
        contentBlockSteps: contentBlockSteps.length,
        selectedBlocks,
        totalTheorySteps: baseTheorySteps.length + contentBlockSteps.length
      })
      
      allSteps.push(...baseTheorySteps, ...contentBlockSteps)
    }
    
    if (formData.selectedActivities.includes('quiz')) {
      console.log('❓ Adding quiz steps:', QUIZ_GENERATION_STEPS)
      allSteps.push(...QUIZ_GENERATION_STEPS)
    }
    
    // 🗃️ Flashcards now use dynamic SSE progress (add single step for SSE updates)
    if (formData.selectedActivities.includes('flashcards')) {
      console.log('🗃️ Adding dynamic flashcard step for SSE progress system')
      const flashcardStep = {
        id: 'generate_flashcards',
        title: 'Flashcards genereren',
        description: `${formData.activityConfigs?.flashcards?.cardCount || 12} flashcards maken voor ${formData.activityConfigs?.flashcards?.enabledModes?.length || 5} leermodi`
      }
      allSteps.push(flashcardStep)
      console.log('🗃️ Added flashcard step:', flashcardStep)
    }
    
    // Add common steps (these are always sent by API)
    const commonSteps = [
      { id: 'save_to_database', title: 'Opslaan in database', description: 'Content veilig opslaan' },
      { id: 'finalize_preview', title: 'Preview finaliseren', description: 'Preview gereed maken' }
    ]
    console.log('🔧 Adding common steps:', commonSteps)
    allSteps.push(...commonSteps)

    console.log('📋 PROGRESS DEBUG: Final allSteps array (individual content blocks):', {
      length: allSteps.length,
      steps: allSteps,
      stepTypes: allSteps.map(s => s.id)
    })

    // 🎯 Generate session ID and setup SSE progress
    const newSessionId = `session-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
    console.log('🎭 Creating initial steps from allSteps:', allSteps)
    const steps = createInitialSteps(allSteps)
    console.log('✨ Created progress steps:', {
      length: steps.length,
      steps: steps
    })
    
    setSessionId(newSessionId)
    setInitialSteps(steps)
    setShowProgress(true)
    console.log('🚀 PROGRESS SETUP: Progress indicator with individual content blocks:', {
      totalSteps: steps.length,
      stepIds: steps.map(s => s.id),
      hasTheoryBlocks: formData.selectedActivities.includes('theory')
    })
    setGeneration(prev => ({ ...prev, isGenerating: true, error: null }))

    try {
      // Generate environment title if empty
      let finalEnvironmentTitle = formData.customization.environmentTitle
      if (!finalEnvironmentTitle?.trim()) {
        finalEnvironmentTitle = await generateEnvironmentTitle()
        updateCustomization('environmentTitle', finalEnvironmentTitle)
      }

      console.log('🚀 CUSTOMIZATION PANEL: Starting generation with form data:', {
        selectedActivities: formData.selectedActivities,
        hasActivityConfigs: !!formData.activityConfigs,
        activityConfigKeys: formData.activityConfigs ? Object.keys(formData.activityConfigs) : [],
        sourceContentLength: formData.sourceContent?.length,
        HANDLER_VERSION: 'CUSTOMIZATION_NEW_2.0'
      });

      // 🆕 Send complete BuilderFormData for new API
      const requestBody = {
        // Core content
        sourceContent: formData.sourceContent,
        uploadedFileContent: formData.uploadedFileContent, // 🆕 Include uploaded file content
        contentType: formData.contentType || 'prompt',
        fileName: formData.fileName,
        title: formData.title,
        description: formData.description,
        
        // Selected activities & configs  
        selectedActivities: formData.selectedActivities,
        activityConfigs: formData.activityConfigs || {},
        
        // Customization
        customization: {
          teacherName: formData.customization?.teacherName || 'Docent',
          schoolName: formData.customization?.schoolName,
          difficulty: formData.customization?.difficulty || 'medium',
          educationLevel: formData.customization?.educationLevel, // 🎯 FIX: Add missing education level!
          primaryColor: formData.customization?.brandColor || formData.customization?.primaryColor || '#7C3AED',
          textColor: formData.customization?.textColor,
          environmentTitle: finalEnvironmentTitle || formData.customization?.environmentTitle,
          targetAudience: formData.customization?.targetAudience,
          description: formData.customization?.description,
          welcomeMessage: formData.customization?.welcomeMessage,
          contextInfo: formData.customization?.contextInfo,
          logoUrl: formData.customization?.logoUrl
        }
      }

      // 🎯 Pass the session ID to the API for SSE progress updates
      const requestBodyWithSession = {
        ...requestBody,
        sessionId: newSessionId
      }

      console.log('📤 CUSTOMIZATION PANEL: Sending request body with SSE:', {
        hasSelectedActivities: !!requestBodyWithSession.selectedActivities,
        selectedActivitiesCount: requestBodyWithSession.selectedActivities?.length,
        hasActivityConfigs: !!requestBodyWithSession.activityConfigs,
        activityConfigKeys: Object.keys(requestBodyWithSession.activityConfigs || {}),
        sessionId: newSessionId,
        VERIFICATION: 'THIS_IS_THE_CUSTOMIZATION_SSE_CODE_PATH'
      });

      // 🧪 DEBUG MODE: Check for debug parameters in URL
      const debugParams = new URLSearchParams(window.location.search)
      const debugMode = debugParams.get('debug')
      
      let apiUrl = '/api/generate'
      if (debugMode) {
        apiUrl += `?debug=${debugMode}`
        console.log(`🧪 DEBUG MODE: ${debugMode} detected, using API URL: ${apiUrl}`)
      }

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBodyWithSession),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Er is iets misgegaan')
      }

      // 🔍 Debug what we're passing to preview
      console.log('🎯 DEBUG: Passing to onPreviewGenerated:', {
        environmentId: result.learningEnvironmentId,
        generatedContentLength: (result.activities || []).length,
        generatedContent: result.activities || [],
        shareUrl: result.shareUrl,
        fullResult: result
      })

      // Pass preview data to parent (SSE hook will handle navigation)
      onPreviewGenerated?.({
        environmentId: result.learningEnvironmentId,
        generatedContent: result.activities || [],
        shareUrl: result.shareUrl
      })

      setGeneration({
        isGenerating: false,
        isSuccess: true,
        error: null,
        shareUrl: result.shareUrl
      })

      // 🎵 AUDIO FEEDBACK: Play victory sound for successful preview generation
      playVictory()
      console.log('🎵 Builder: Victory sound - Preview generated!')

    } catch (error) {
      console.error('Generation error:', error)
      
      setGeneration(prev => ({
        ...prev,
        isGenerating: false,
        error: error instanceof Error ? error.message : 'Onverwachte fout'
      }))
      
      // Hide progress on error - SSE hook will handle step error marking
      setTimeout(() => setShowProgress(false), 2000)
    }
  }

  // Render section content based on type
  const renderSectionContent = (sectionId: string, color: string) => {
    switch (sectionId) {
      case 'identity':
        return (
          <div className="space-y-6">
              {/* Environment Title */}
              <div>
                <label htmlFor="environmentTitle" className={`block text-sm font-medium text-${color}-800 mb-2`}>
                  Titel van de leeromgeving
                </label>
                <input
                  type="text"
                  id="environmentTitle"
                  className={`w-full px-4 py-3 border border-${color}-300 rounded-lg focus:ring-2 focus:ring-${color}-500 focus:border-transparent bg-white text-gray-900`}
                  placeholder="Bijv. 'Marktvormen Economie' of 'Franse Revolutie'"
                  value={formData.customization.environmentTitle || ''}
                  onChange={(e) => updateCustomization('environmentTitle', e.target.value)}
                  maxLength={100}
                />
              </div>

              {/* Target Audience */}
              <div>
                <label htmlFor="targetAudience" className={`block text-sm font-medium text-${color}-800 mb-2`}>
                  Doelgroep
                </label>
                <input
                  type="text"
                  id="targetAudience"
                  className={`w-full px-4 py-3 border border-${color}-300 rounded-lg focus:ring-2 focus:ring-${color}-500 focus:border-transparent bg-white text-gray-900`}
                  placeholder="Bijv. 'HAVO 3', 'HBO jaar 1', 'VWO 5'"
                  value={formData.customization.targetAudience || ''}
                  onChange={(e) => updateCustomization('targetAudience', e.target.value)}
                  maxLength={50}
                />
              </div>

              {/* Teacher Name */}
              <div>
                <label htmlFor="teacherName" className={`block text-sm font-medium text-${color}-800 mb-2`}>
                  Jouw naam
                </label>
                <input
                  type="text"
                  id="teacherName"
                  className={`w-full px-4 py-3 border border-${color}-300 rounded-lg focus:ring-2 focus:ring-${color}-500 focus:border-transparent bg-white text-gray-900`}
                  placeholder="Bijv. 'Mevrouw Jansen'"
                  value={formData.customization.teacherName || ''}
                  onChange={(e) => updateCustomization('teacherName', e.target.value)}
                />
              </div>

              {/* School Name */}
              <div>
                <label htmlFor="schoolName" className={`block text-sm font-medium text-${color}-800 mb-2`}>
                  School/organisatie
                </label>
                <input
                  type="text"
                  id="schoolName"
                  className={`w-full px-4 py-3 border border-${color}-300 rounded-lg focus:ring-2 focus:ring-${color}-500 focus:border-transparent bg-white text-gray-900`}
                  placeholder="Bijv. 'Gymnasium Erasmianum'"
                  value={formData.customization.schoolName || ''}
                  onChange={(e) => updateCustomization('schoolName', e.target.value)}
                />
              </div>

              {/* Logo URL */}
              <div>
                <label htmlFor="logoUrl" className={`block text-sm font-medium text-${color}-800 mb-2`}>
                  Logo (URL link)
                </label>
                <input
                  type="url"
                  id="logoUrl"
                  className={`w-full px-4 py-3 border border-${color}-300 rounded-lg focus:ring-2 focus:ring-${color}-500 focus:border-transparent bg-white text-gray-900`}
                  placeholder="https://voorbeeld.nl/logo.png"
                  value={formData.customization.logoUrl || ''}
                  onChange={(e) => updateCustomization('logoUrl', e.target.value)}
                />
                <p className={`mt-2 text-xs text-${color}-600`}>
                  💡 <strong>Google Images:</strong> Rechts-klik → "Afbeeldingskoppeling kopiëren" → plakken hier werkt perfect! ✨
                </p>
                {formData.customization.logoUrl?.trim() && 
                 !formData.customization.logoUrl.trim().startsWith('http://') && 
                 !formData.customization.logoUrl.trim().startsWith('https://') &&
                 !formData.customization.logoUrl.trim().startsWith('data:image/') && (
                  <p className="mt-1 text-xs text-red-600">
                    ⚠️ Logo URL moet beginnen met http://, https:// of data:image/ (bijv. https://voorbeeld.nl/logo.png)
                  </p>
                )}
              </div>

            {/* Welkomstbericht sectie */}
            <div className="mt-8 pt-6 border-t border-purple-200">
              <h4 className={`text-lg font-semibold text-${color}-800 mb-4`}>
                Welkomstbericht en context
              </h4>
              
              <div className="space-y-6">
                {/* Welcome Message */}
                <div>
                  <label htmlFor="welcomeMessage" className={`block text-sm font-medium text-${color}-800 mb-2`}>
                    Welkomstbericht
                  </label>
                  <textarea
                    id="welcomeMessage"
                    rows={3}
                    className={`w-full px-4 py-3 border border-${color}-300 rounded-lg focus:ring-2 focus:ring-${color}-500 focus:border-transparent bg-white resize-none text-gray-900`}
                    placeholder="Bijv. 'Welkom bij deze leeromgeving! Neem de tijd om alles goed door te nemen.'"
                    value={formData.customization.welcomeMessage || ''}
                    onChange={(e) => updateCustomization('welcomeMessage', e.target.value)}
                    maxLength={250}
                  />
                </div>

                {/* Context Info */}
                <div>
                  <label htmlFor="contextInfo" className={`block text-sm font-medium text-${color}-800 mb-2`}>
                    Context informatie
                  </label>
                  <textarea
                    id="contextInfo"
                    rows={3}
                    className={`w-full px-4 py-3 border border-${color}-300 rounded-lg focus:ring-2 focus:ring-${color}-500 focus:border-transparent bg-white resize-none text-gray-900`}
                    placeholder="Bijv. 'Dit hoort bij hoofdstuk 4 van je studieboek' of 'Voorbereiding op de toets volgende week'"
                    value={formData.customization.contextInfo || ''}
                    onChange={(e) => updateCustomization('contextInfo', e.target.value)}
                    maxLength={300}
                  />
                </div>
              </div>
            </div>
          </div>
        )

      case 'branding':
        return (
          <div className="space-y-6">
            {/* Color Presets */}
            <div>
              <h4 className={`text-sm font-medium text-${color}-800 mb-2`}>Professionele Thema's</h4>
              <p className="text-xs text-gray-600 mb-4">Complete kleurcombinaties voor je leeromgeving</p>
              <div className="grid grid-cols-1 gap-3">
                {colorCombinations.map((combo) => {
                  const isSelected = 
                    formData.customization.primaryColor === combo.primary && 
                    formData.customization.textColor === combo.textColor
                  
                  return (
                    <motion.button
                      key={combo.name}
                      type="button"
                      className={`p-3 rounded-lg border-2 transition-all duration-200 ${
                        isSelected
                          ? `border-${color}-400 bg-white shadow-md` 
                          : 'border-gray-200 bg-white hover:border-gray-300'
                      }`}
                      onClick={() => selectColorPreset(combo)}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                    >
                      <div className="space-y-3">
                        {/* 🎨 THEME PREVIEW HEADER - Shows actual color combination! */}
                        <div 
                          className="px-4 py-3 rounded-lg border-2 border-opacity-50"
                          style={{ 
                            backgroundColor: combo.primary,
                            borderColor: combo.primary === '#FFFFFF' ? '#E5E7EB' : combo.primary,
                            color: combo.textColor === 'white' ? '#ffffff' : 
                                   combo.textColor === 'black' ? '#000000' : combo.textColor
                          }}
                        >
                          <p className="font-semibold text-center text-sm tracking-wide">
                            {combo.name}
                          </p>
                        </div>
                        
                        {/* 🎯 THEME INFO & COLOR CIRCLES */}
                        <div className="flex items-center gap-3">
                          <div className="flex gap-1">
                            <div 
                              className="w-6 h-6 rounded-full border-2 border-gray-800"
                              style={{ backgroundColor: combo.primary }}
                              title={`Primary: ${combo.primary}`}
                            />
                            <div 
                              className="w-6 h-6 rounded-full border-2 border-gray-800"
                              style={{ 
                                backgroundColor: combo.textColor === 'white' ? '#ffffff' : 
                                                combo.textColor === 'black' ? '#000000' : combo.textColor 
                              }}
                              title={`Text: ${combo.textColor}`}
                            />
                          </div>
                          <div className="flex-1">
                            <p className="text-xs text-gray-600 text-left">{combo.description}</p>
                            {combo.isDefault && (
                              <p className="text-xs text-purple-600 text-left font-medium">⭐ Standaard</p>
                            )}
                          </div>
                        </div>
                      </div>
                    </motion.button>
                  )
                })}
              </div>
            </div>

            {/* Custom Colors */}
            <div className="space-y-3">
              <h4 className={`text-sm font-medium text-${color}-800`}>Custom Kleuren</h4>
              <p className="text-xs text-gray-600">Voor experts: stel je eigen kleuren in</p>
              
              <div>
                <label className={`block text-sm font-medium text-${color}-700 mb-1`}>
                  Hoofdkleur
                </label>
                <div className="flex gap-2 items-center">
                  <input
                    type="color"
                    value={formData.customization.primaryColor || '#7C3AED'}
                    onChange={(e) => updateCustomization('primaryColor', e.target.value)}
                    className="w-16 h-10 rounded border cursor-pointer transition-all duration-200 hover:shadow-lg hover:scale-105 hover:border-gray-400"
                  />
                  <input
                    type="text"
                    value={formData.customization.primaryColor || ''}
                    onChange={(e) => updateCustomization('primaryColor', e.target.value)}
                    className={`w-24 px-2 py-2 border border-${color}-300 rounded text-sm text-gray-900`}
                    placeholder="#7C3AED"
                  />
                </div>
              </div>
              

            </div>

            {/* Text Color Selection */}
            <div>
              <label className={`block text-sm font-medium text-${color}-800 mb-4`}>Tekstkleur</label>
              <div className="space-y-3">
                {/* Preset Color Options */}
                {[
                  { value: 'white', label: 'Wit', preview: '#FFFFFF', desc: 'Voor donkere achtergronden' },
                  { value: 'black', label: 'Zwart', preview: '#000000', desc: 'Voor lichte achtergronden' }
                ].map((option) => {
                  // 🎯 Default to 'white' if textColor is not set
                  const currentTextColor = formData.customization.textColor || 'white';
                  const isSelected = currentTextColor === option.value;
                  
                  return (
                    <motion.button
                      key={option.value}
                      type="button"
                      className={`w-full p-3 rounded-lg border-2 transition-all duration-200 ${
                        isSelected
                          ? `border-${color}-400 bg-white shadow-md` 
                          : 'border-gray-200 bg-white hover:border-gray-300'
                      }`}
                      onClick={() => updateCustomization('textColor', option.value)}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                    >
                      <div className="flex items-center gap-3">
                        <div 
                          className="w-6 h-6 rounded-full border border-gray-300"
                          style={{ backgroundColor: option.preview }}
                        />
                        <div className="flex-1 text-left">
                          <span className="font-medium text-gray-700 block">{option.label}</span>
                          <p className="text-xs text-gray-500">{option.desc}</p>
                        </div>
                      </div>
                    </motion.button>
                  );
                })}

                {/* Custom Color Option */}
                {(() => {
                  const currentTextColor = formData.customization.textColor || 'white';
                  const isCustomColor = !['white', 'black'].includes(currentTextColor);
                  // Smart logic: if current textColor is custom, show it; otherwise show saved custom or default
                  const customHex = (() => {
                    // If currently using a custom color, show that
                    if (isCustomColor) {
                      return currentTextColor;
                    }
                    // Otherwise show the saved custom color, or purple default
                    return formData.customization.customTextColor || '#7C3AED';
                  })();
                  
                  return (
                    <div 
                      className={`p-3 rounded-lg border-2 transition-all duration-200 cursor-pointer hover:border-purple-300 ${
                        isCustomColor
                          ? `border-${color}-400 bg-white shadow-md` 
                          : 'border-gray-200 bg-white hover:border-gray-300'
                      }`}
                      onClick={() => {
                        // Only activate custom color, don't open picker
                        if (!isCustomColor) {
                          // Update both fields atomically to prevent race conditions
                          onChange({
                            customization: {
                              ...formData.customization,
                              textColor: customHex,
                              customTextColor: customHex
                            }
                          });
                        }
                      }}
                    >
                      <div className="flex items-center gap-3">
                        {/* Hidden Color Input for proper positioning */}
                        <div className="relative">
                          <input
                            id="custom-color-input"
                            type="color"
                            value={customHex}
                            onChange={(e) => {
                              const newColor = e.target.value;
                              // Update both fields in a single onChange call to prevent race conditions
                              onChange({
                                customization: {
                                  ...formData.customization,
                                  textColor: newColor,
                                  customTextColor: newColor
                                }
                              });
                            }}
                            className="absolute inset-0 w-6 h-6 opacity-0 cursor-pointer"
                          />
                          <div 
                            className="w-6 h-6 rounded-full border border-gray-300 flex-shrink-0 cursor-pointer hover:border-gray-400 transition-colors"
                            style={{ backgroundColor: customHex }}
                            onClick={(e) => {
                              e.stopPropagation(); // Prevent box click
                              const colorInput = document.getElementById('custom-color-input') as HTMLInputElement;
                              if (colorInput) {
                                colorInput.click();
                              }
                            }}
                          />
                        </div>
                        
                        <div className="flex-1">
                          <span className="font-medium text-gray-700 block mb-2">Custom Kleur</span>
                          
                          {/* Hex Input */}
                          <input
                            type="text"
                            value={customHex}
                            onChange={(e) => {
                              const value = e.target.value;
                              // 🔥 FIX: Allow typing - update state immediately for responsive typing
                              onChange({
                                customization: {
                                  ...formData.customization,
                                  textColor: value,
                                  customTextColor: value
                                }
                              });
                            }}
                            onClick={(e) => {
                              e.stopPropagation(); // Prevent box click when editing hex
                            }}
                            placeholder="#7C3AED"
                            className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-purple-500 focus:border-purple-500 font-mono text-black"
                          />
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>


          </div>
        )

      default:
        return null
    }
  }



  // Animation variants
  const containerVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { 
      opacity: 1, 
      y: 0,
      transition: {
        duration: 0.5,
        staggerChildren: 0.1
      }
    }
  }

  const sectionVariants = {
    hidden: { opacity: 0, y: 10 },
    visible: { 
      opacity: 1, 
      y: 0,
      transition: { duration: 0.4 }
    }
  }

  const accordionVariants = {
    collapsed: { height: 0, opacity: 0 },
    expanded: { 
      height: 'auto', 
      opacity: 1,
      transition: {
        duration: 0.3
      }
    }
  }

  return (
    <motion.div 
      className="bg-white rounded-2xl shadow-xl border border-purple-100 p-10 relative"
      initial="hidden"
      animate="visible"
      variants={containerVariants}
    >
      {/* Premium Background Pattern */}
      <div className="absolute inset-0 bg-gradient-to-br from-purple-50/30 via-transparent to-indigo-50/30 pointer-events-none" />
      <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-purple-100/20 to-indigo-100/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-48 h-48 bg-gradient-to-tr from-indigo-100/20 to-violet-100/20 rounded-full blur-3xl pointer-events-none" />
      
      <div className="max-w-7xl mx-auto relative z-10">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold bg-gradient-to-r from-purple-900 via-indigo-900 to-violet-900 bg-clip-text text-transparent mb-3">
            Personaliseer je leeromgeving
            <span className="text-xl font-normal text-gray-500 ml-2">(optioneel)</span>
          </h2>
          <p className="text-gray-600 text-lg max-w-2xl mx-auto">
            Personaliseer je leeromgeving en bekijk het resultaat live in de preview
          </p>
        </div>

        {/* Main Grid Layout: 1/3 Settings, 2/3 Preview */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          
          {/* Left Side: Personalization Settings (1/3) */}
          <div className="lg:col-span-1 space-y-6">
            


            {/* Accordion Sections */}
            <div className="space-y-4">
              {personalizationOptions.map((option) => (
                <motion.div
                  key={option.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.3 }}
                  className="bg-gradient-to-br from-purple-50 to-indigo-50 rounded-xl border border-purple-200 shadow-lg overflow-hidden"
                >
                    {/* Premium Accordion Header */}
                    <button
                      onClick={() => toggleSection(option.id)}
                      className="group w-full p-4 text-left flex items-center justify-between hover:bg-purple-100/30 transition-all duration-300 rounded-lg relative overflow-hidden"
                    >
                      {/* Background Gradient on Hover */}
                      <div className="absolute inset-0 bg-gradient-to-r from-purple-500/5 to-indigo-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                      
                      <div className="flex items-center gap-3 relative z-10">
                        <div className="flex items-center justify-center w-8 h-8 bg-gradient-to-r from-purple-600 to-indigo-600 rounded-lg shadow-md">
                          <span className="text-sm text-white">{option.icon}</span>
                        </div>
                        <div>
                          <h3 className="text-base font-bold text-purple-900 group-hover:text-purple-800 transition-colors duration-300">
                            {option.title}
                          </h3>
                        </div>
                      </div>
                      
                      <motion.div
                        animate={{ rotate: expandedSections.has(option.id) ? 180 : 0 }}
                        transition={{ duration: 0.3, ease: "easeInOut" }}
                        className="relative z-10"
                      >
                        <div className="w-6 h-6 bg-purple-100 group-hover:bg-purple-200 rounded-lg flex items-center justify-center transition-colors duration-300">
                          <svg className="w-4 h-4 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
                          </svg>
                        </div>
                      </motion.div>
                    </button>

                    {/* Accordion Content */}
                    <AnimatePresence>
                      {expandedSections.has(option.id) && (
                        <motion.div
                          initial="collapsed"
                          animate="expanded"
                          exit="collapsed"
                          variants={accordionVariants}
                          className="overflow-hidden"
                        >
                          <div className="px-4 pb-4">
                            {renderSectionContent(option.id, option.color)}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                ))}
            </div>

            {/* Error Display */}
            {validationError && (
              <motion.div 
                className="bg-red-50 border border-red-200 rounded-lg p-4"
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
              >
                <div className="flex items-center gap-2 text-red-700">
                  <span className="text-xl">⚠️</span>
                  <span className="font-medium">Er zijn nog enkele velden die aandacht nodig hebben:</span>
                </div>
                <div className="text-red-600 mt-1 whitespace-pre-line">{validationError}</div>
              </motion.div>
            )}
          </div>

          {/* Right Side: Live Preview (2/3) */}
          <div className="lg:col-span-2 lg:sticky lg:top-4 lg:self-start lg:h-fit">
              <motion.div
                initial={{ opacity: 0, x: 30 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.4, duration: 0.6 }}
              >
                <div className="text-center mb-6">
                  <h3 className="text-2xl font-bold bg-gradient-to-r from-purple-900 via-indigo-900 to-violet-900 bg-clip-text text-transparent mb-2">
                    Live Preview
                  </h3>
                  <p className="text-gray-600 text-base">
                    Zo ziet jouw leeromgeving eruit voor studenten
                  </p>
                </div>
                
                <div className="bg-gradient-to-br from-purple-50 via-indigo-50 to-violet-50 rounded-2xl p-4 shadow-lg border border-purple-100">
                  {/* Viewport Container with Dynamic Aspect Ratio */}
                  <div className="relative w-full" style={{ 
                    aspectRatio: (() => {
                      // 🎯 Calculate dynamic aspect ratio based on content
                      const hasWelcome = formData.customization?.welcomeMessage?.trim();
                      const hasContext = formData.customization?.contextInfo?.trim();
                      
                      // Base ratio for minimal content + logo space
                      if (!hasWelcome && !hasContext) return '16/10';
                      
                      // More content = taller preview (with logo space)
                      if (hasWelcome && hasContext) return '16/12'; // Both messages + logo
                      if (hasWelcome || hasContext) return '16/11'; // One message + logo
                      
                      return '16/9'; // Fallback
                    })()
                  }}>
                    <div className="absolute inset-0 bg-gray-800 rounded-lg overflow-hidden shadow-2xl">
                      {/* Browser-like header */}
                      <div className="bg-gray-700 h-6 flex items-center px-3 gap-2">
                        <div className="flex gap-1">
                          <div className="w-2 h-2 bg-red-400 rounded-full"></div>
                          <div className="w-2 h-2 bg-yellow-400 rounded-full"></div>
                          <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                        </div>
                        <div className="bg-gray-600 rounded-sm flex-1 h-3 mx-2"></div>
                      </div>
                      {/* Content area with proper scaling */}
                      <div className="h-[calc(100%-24px)] w-full transform scale-[0.25] origin-top-left">
                        <div style={{ width: '400%', height: '400%' }}>
                          <BuilderPreview formData={formData} />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                
                {/* Genereer Nu Knop - sticky onder preview */}
                <motion.div 
                  className="mt-6"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.6, duration: 0.5 }}
                >
                  <motion.button
                    type="button"
                    className={`w-full px-6 py-4 rounded-xl font-semibold text-lg transition-all duration-300 focus:outline-none focus:ring-4 ${
                      generation.isGenerating
                        ? 'bg-gray-400 cursor-not-allowed text-white'
                        : 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white hover:from-purple-700 hover:to-indigo-700 shadow-lg hover:shadow-xl focus:ring-purple-500/50'
                    }`}
                    onClick={handleGenerate}
                    disabled={generation.isGenerating}
                    whileHover={!generation.isGenerating ? { 
                      scale: 1.02,
                      y: -2,
                      transition: { duration: 0.2 }
                    } : {}}
                    whileTap={!generation.isGenerating ? { scale: 0.98 } : {}}
                    animate={!generation.isGenerating ? {
                      boxShadow: [
                        "0 10px 25px rgba(147, 51, 234, 0.3)",
                        "0 15px 35px rgba(147, 51, 234, 0.4)",
                        "0 10px 25px rgba(147, 51, 234, 0.3)"
                      ]
                    } : {}}
                    transition={{
                      boxShadow: {
                        duration: 2,
                        repeat: Infinity,
                        repeatType: "reverse"
                      }
                    }}
                  >
                    {generation.isGenerating ? (
                      <div className="flex items-center justify-center gap-2">
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        Preview genereren...
                      </div>
                    ) : (
                      '👁️ Genereer Preview Versie'
                    )}
                  </motion.button>
                </motion.div>
              </motion.div>
          </div>
        </div>

        {/* Error Display */}
        {generation.error && (
          <motion.div 
            className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="flex items-center gap-2 text-red-700">
              <span className="text-xl">⚠️</span>
              <span className="font-medium">Fout bij genereren:</span>
            </div>
            <p className="text-red-600 mt-1">{generation.error}</p>
          </motion.div>
        )}

        

        {/* Navigation Button */}
        <motion.div 
          className="flex justify-start mt-8"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8, duration: 0.5 }}
        >
          <motion.button
            type="button"
            className="px-8 py-4 rounded-xl font-semibold text-lg text-gray-700 bg-gray-100 hover:bg-gray-200 transition-all duration-300 focus:outline-none focus:ring-4 focus:ring-gray-300/50"
            onClick={onPrevious}
            whileHover={{ 
              scale: 1.02,
              y: -2,
              transition: { duration: 0.2 }
            }}
            whileTap={{ scale: 0.98 }}
          >
            ← Vorige stap
          </motion.button>
        </motion.div>
      </div>

      {/* 🚀 Progress Indicator Overlay */}
      <GenerationProgressIndicator
        steps={sseProgress.steps}
        currentStep={sseProgress.steps.findIndex(s => s.status === 'active')}
        isVisible={showProgress}
        title="🚀 Preview aan het genereren..."
      />
    </motion.div>
  )
} 