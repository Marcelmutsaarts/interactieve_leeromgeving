'use client'

import { logger } from '@/utils/logger';
import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Link from 'next/link'
import { type BuilderFormData, type BuilderStep } from '../../../types/builder'
import TopNavigationBar from '../../../components/builder/TopNavigationBar'
import ContentInput from '../../../components/builder/steps/ContentInput'
import ProgressivePreview from '../../../components/builder/steps/ProgressivePreview'
import QuickAutoGenerate from '../../../components/builder/steps/QuickAutoGenerate'
import { Sparkles } from 'lucide-react'

const BUILDER_STEPS: BuilderStep[] = [
  {
    id: 1,
    title: 'Content invoeren',
    description: 'Geef je onderwijsinhoud op',
    component: 'ContentInput',
    isComplete: false
  },
  {
    id: 2,
    title: 'LeerLab bouwen',
    description: 'Bouw en genereer je leeractiviteiten',
    component: 'ProgressivePreview',
    isComplete: false
  }
]

export default function BuilderPage() {
  const [selectedVariant, setSelectedVariant] = useState<'quick' | 'advanced' | null>('quick')
  const [currentStep, setCurrentStep] = useState(1)
  const [steps, setSteps] = useState<BuilderStep[]>(BUILDER_STEPS)
  const [showQuickGreeting, setShowQuickGreeting] = useState(false)
  
  // Always run in quick mode: set flag so ProgressivePreview autogenerates on first visit
  useEffect(() => {
    try { localStorage.setItem('quick_mode_autogen', '1') } catch {}
  }, [])
  
  // 🔍 ENHANCED DEBUGGING: Track localStorage changes + listen for preview color changes
  useEffect(() => {
    try {
      const storedColors = localStorage.getItem('environment_colors_preview')
      if (storedColors) {
        const parsedColors = JSON.parse(storedColors)
        
        // Only clear if it's the "Wit met Rood" preset that was causing problems
        if (parsedColors.primaryColor === '#FFFFFF' && parsedColors.textColor === '#DC2626') {
          logger.log('🧹 DEBUG: Found problematic "Wit met Rood" preset - clearing it')
          localStorage.removeItem('environment_colors_preview')
          logger.log('🧹 DEBUG: Problematic colors cleared successfully')
        } else {
          logger.log('🧹 DEBUG: Found valid colors in localStorage - keeping them:', parsedColors)
        }
      } else {
        logger.log('🧹 DEBUG: No localStorage colors found')
      }
      
      // 🚀 NEW: Listen for color changes from preview
      const handleColorChangeFromPreview = (event: any) => {
        const { primaryColor, textColor } = event.detail
        logger.log('🎨 BUILDER: Received color change from preview:', { primaryColor, textColor })
        
        // Update builder formData immediately
        setFormData(prev => ({
          ...prev,
          customization: {
            ...prev.customization,
            primaryColor,
            textColor,
            brandColor: primaryColor // Legacy support
          }
        }))
      }
      
      // 🚀 NEW: Listen for localStorage changes (from other tabs/preview)
      const handleStorageChange = (event: StorageEvent) => {
        if (event.key === 'environment_colors_preview' && event.newValue) {
          try {
            const newColors = JSON.parse(event.newValue)
            logger.log('🎨 BUILDER: localStorage color change detected:', newColors)
            
            setFormData(prev => ({
              ...prev,
              customization: {
                ...prev.customization,
                primaryColor: newColors.primaryColor,
                textColor: newColors.textColor,
                brandColor: newColors.primaryColor
              }
            }))
          } catch (e) {
            logger.warn('🎨 BUILDER: Error parsing storage color change:', e)
          }
        }
      }
      
      // Add event listeners
      window.addEventListener('builder-color-change', handleColorChangeFromPreview)
      window.addEventListener('storage', handleStorageChange)
      
      // 🕵️ MONITOR localStorage changes with observer
      const originalSetItem = localStorage.setItem
      localStorage.setItem = function(key, value) {
        if (key.includes('environment_colors')) {
          logger.log('🚨 CRITICAL: localStorage OVERWRITE detected!')
          logger.log('🚨 Key:', key)
          logger.log('🚨 New value being written:', value)
          console.trace('🚨 Call stack trace:')
        }
        return originalSetItem.apply(this, arguments)
      }
      
      logger.log('🕵️ localStorage monitor installed')
      
      // Cleanup
      return () => {
        window.removeEventListener('builder-color-change', handleColorChangeFromPreview)
        window.removeEventListener('storage', handleStorageChange)
      }
      
    } catch (e) {
      logger.warn('🧹 DEBUG: Could not setup localStorage monitoring:', e)
    }
  }, []) // Empty dependency array to avoid infinite loops
  
  // State for preview data from step 2
  const [previewData, setPreviewData] = useState<{
    environmentId?: string
    generatedContent?: any[]
    shareUrl?: string
  }>({})
  
  // 🎨 IMPROVED: Smart color loading - only load from localStorage if valid, otherwise return minimal defaults
  const loadPersistedColors = () => {
    logger.log('🎨 DEBUG: loadPersistedColors - IMPROVED LOGIC')
    
    try {
      // Safe localStorage check for client-side only
      if (typeof window === 'undefined') {
        logger.log('🎨 DEBUG: Server-side render, skipping localStorage')
        return {}
      }
      const storedColors = localStorage.getItem('environment_colors_preview')
      logger.log('🎨 DEBUG: localStorage check:', storedColors)
      
      if (storedColors) {
        const parsedColors = JSON.parse(storedColors)
        logger.log('🎨 DEBUG: parsedColors found:', parsedColors)
        
        // Only use localStorage colors if they're not the problematic preset
        if (!(parsedColors.primaryColor === '#FFFFFF' && parsedColors.textColor === '#DC2626')) {
          // 🎨 CRITICAL FIX: Only return stored colors if both are present, otherwise return empty object
          if (parsedColors.primaryColor && parsedColors.textColor) {
            const resultColors = {
              brandColor: parsedColors.primaryColor, // No fallback - use exact stored value
              primaryColor: parsedColors.primaryColor, // No fallback - use exact stored value  
              textColor: parsedColors.textColor // No fallback - use exact stored value
            }
            logger.log('🎨 DEBUG: Using complete localStorage colors:', resultColors)
            return resultColors
          } else {
            logger.log('🎨 DEBUG: Incomplete localStorage colors - returning empty to prevent partial override')
            return {} // Return empty so formData defaults apply naturally
          }
        } else {
          logger.log('🎨 DEBUG: Skipping problematic "Wit met Rood" preset')
        }
      }
    } catch (e) {
      logger.warn('🎨 DEBUG: Error loading colors from localStorage:', e)
    }
    
    // 🎨 CRITICAL: Return empty object instead of forcing defaults
    // This allows the formData initialization to handle defaults naturally
    logger.log('🎨 DEBUG: No valid localStorage colors - returning empty object')
    return {}
  }

  const [formData, setFormData] = useState<BuilderFormData>(() => {
    // 🚀 CRITICAL FIX: Use lazy initial state to prevent re-execution on every render
    logger.log('🎨 CRITICAL: formData lazy initialization started - this should only happen ONCE')
    
    const persistedColors = loadPersistedColors()
    logger.log('🎨 CRITICAL: persistedColors in lazy init:', persistedColors)
    
    return {
      // contentType weggelaten - niet meer nodig met unified interface
      title: '',
      description: '',
      sourceContent: '',
      fileName: undefined,
      selectedActivities: ['theory', 'flashcards', 'quiz-millionaire', 'exam-questions'], // 🎯 Standaard: theorie, flashcards, quiz en examenvragen
      activityConfigs: {
        // 🎯 Standaard configuraties voor de geselecteerde activiteiten
        theory: {
          selectedContentBlocks: [
            'kernconcept', 
            'sleutelbegrippen', 
            'praktijkvoorbeeld', 
            'uitgewerkt-voorbeeld', 
            'analogie', 
            'misvattingen'
          ], // Alle 6 blokken standaard aangevinkt
          settings: {
            detailLevel: 3,
            numberOfExamples: 2,
            exampleContext: ''
          }
        },
        flashcards: {
          cardCount: 12,
          enabledModes: ['study', 'practice', 'write', 'match'] // Alle 4 leermodi standaard aangevinkt
        },
        'quiz-millionaire': {
          // eenvoudige defaults; server valideert verder
          difficultyCurve: 'ascending',
          includeRationales: true
        },
        'exam-questions': {
          totalQuestions: 6,
          distribution: { reproduction: 2, application: 2, insight: 2 },
          includeCases: true
        }
      },
      
      // 🆕 PERSISTENT ACTIVITIES - v1.20.1
      // Opslag van gegenereerde activiteiten die behouden blijven tussen stappen
      generatedActivities: [],
      customization: {
        // 👥 Docent/School Info 
        teacherName: '',
        schoolName: '',
        
        // 🎨 Styling - safe one-time loading
        ...(Object.keys(persistedColors).length > 0 ? persistedColors : {
          brandColor: '#7C3AED', // LeerLab dark purple (legacy support)
          primaryColor: '#7C3AED', // LeerLab dark purple (hoofdkleur)  
          textColor: 'white' // Default text color
        }),
        secondaryColor: '#4F46E5', // LeerLab light purple (accentkleur)
        difficulty: 'medium',
        educationLevel: undefined,
        
        // 🆕 Environment Identity (nieuwe velden)
        environmentTitle: '',
        targetAudience: '',
        description: '',
        
        // 🆕 Student Experience (nieuwe velden)
        welcomeMessage: '',
        contextInfo: '',
        
        // 🆕 Advanced Branding (nieuwe velden)
        logoUrl: undefined,
        
        // Legacy velden (deprecated maar behouden)
        estimatedTime: undefined,
        studentInstructions: ''
      }
    }
  })

  const updateFormData = (updates: Partial<BuilderFormData>) => {
    logger.log('🏗️ Builder: updateFormData called with:', {
      updates,
      hasActivityConfigs: !!updates.activityConfigs,
      activityConfigKeys: updates.activityConfigs ? Object.keys(updates.activityConfigs) : [],
      currentStep,
      // 🎨 COLOR DEBUG: Track color changes
      hasCustomization: !!updates.customization,
      customizationKeys: updates.customization ? Object.keys(updates.customization) : [],
      colorsInUpdate: updates.customization ? {
        primaryColor: updates.customization.primaryColor,
        textColor: updates.customization.textColor,
        brandColor: updates.customization.brandColor
      } : null
    })
    
    setFormData(prev => {
      // 🚀 CRITICAL FIX: Preserve explicit color changes and prevent localStorage override
      let finalUpdates = { ...updates }
      
      // 🎯 SMART COLOR CHANGE DETECTION: Only detect ACTUAL color changes
      if (updates.customization && (updates.customization.primaryColor || updates.customization.textColor)) {
        const currentPrimary = prev.customization?.primaryColor
        const currentText = prev.customization?.textColor
        const newPrimary = updates.customization.primaryColor
        const newText = updates.customization.textColor
        
        // 🎯 Check if colors actually CHANGED (not just present in update)
        const primaryChanged = newPrimary && newPrimary !== currentPrimary
        const textChanged = newText && newText !== currentText
        const actualColorChange = primaryChanged || textChanged
        
        logger.log('🎯 COLOR CHANGE ANALYSIS:', {
          currentColors: { primaryColor: currentPrimary, textColor: currentText },
          newColors: { primaryColor: newPrimary, textColor: newText },
          changes: { primaryChanged, textChanged, actualColorChange }
        })
        
        if (actualColorChange) {
          logger.log('✅ GENUINE COLOR CHANGE DETECTED - User intentionally changed colors!')
          
          // Save to localStorage only for genuine user color changes
          if (newPrimary && newText) {
            const userColors = {
              primaryColor: newPrimary,
              textColor: newText
            }
            logger.log('💾 Saving genuine user color choice to localStorage:', userColors)
            localStorage.setItem('environment_colors_preview', JSON.stringify(userColors))
          }
        } else {
          logger.log('👻 FALSE ALARM: Colors in update but no actual change - ignoring')
        }
        
        // Always preserve the update structure
        finalUpdates = {
          ...updates,
          customization: {
            ...prev.customization,
            ...updates.customization
          }
        }
      }
      
      const newFormData = { ...prev, ...finalUpdates }
      
      logger.log('📋 Builder: Updated formData:', {
        selectedActivities: newFormData.selectedActivities,
        hasActivityConfigs: !!newFormData.activityConfigs,
        activityConfigKeys: newFormData.activityConfigs ? Object.keys(newFormData.activityConfigs) : [],
        activityConfigs: newFormData.activityConfigs,
        // 🎨 COLOR DEBUG: Track final colors after update
        finalColors: {
          primaryColor: newFormData.customization?.primaryColor,
          textColor: newFormData.customization?.textColor,
          brandColor: newFormData.customization?.brandColor
        }
      })
      
      return newFormData
    })
  }

  const markStepComplete = (stepId: number) => {
    setSteps(prev => prev.map(step => 
      step.id === stepId ? { ...step, isComplete: true } : step
    ))
  }

  const goToStep = (stepId: number) => {
    setCurrentStep(stepId)
  }

  const goToNextStep = () => {
    markStepComplete(currentStep)
    if (currentStep < steps.length) {
      setCurrentStep(currentStep + 1)
    }
  }

  const goToPreviousStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1)
    }
  }

  // 🎉 Feestelijke begroeting wanneer je in snelle variant naar stap 2 gaat
  useEffect(() => {
    if (selectedVariant === 'quick' && currentStep === 2) {
      try {
        const hasShown = sessionStorage.getItem('quick_greeting_shown') === '1'
        if (!hasShown) {
          setShowQuickGreeting(true)
          sessionStorage.setItem('quick_greeting_shown', '1')
        }
      } catch {}
    }
  }, [selectedVariant, currentStep])

  const handleCloseQuickGreeting = () => {
    setShowQuickGreeting(false)
  }

  // Variant selection removed: default is quick

  const renderCurrentStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <ContentInput
            formData={formData}
            onChange={updateFormData}
            onNext={goToNextStep}
          />
        )
      case 2:
        return (
          <ProgressivePreview
            formData={formData}
            onChange={updateFormData}
            onNext={goToNextStep}
            onPrevious={goToPreviousStep}
          />
        )
      default:
        return null
    }
  }

  // 🆕 Finalize handler for 2-step builder
  const handleFinalize = async () => {
    try {
      // Basic validation
      const finalActivities = formData.generatedActivities || []
      if (finalActivities.length === 0) {
        logger.warn('Geen activiteiten om te finaliseren')
        alert('Voeg eerst minimaal één activiteit toe voordat je finaliseert.')
        return
      }

      // Merge preview overview data from localStorage (quick win)
      let mergedCustomization = { ...formData.customization }
      try {
        const storedOverview = localStorage.getItem('editableData_preview')
        if (storedOverview) {
          const editable = JSON.parse(storedOverview)
          mergedCustomization = {
            ...mergedCustomization,
            environmentTitle: editable.environmentTitle || mergedCustomization.environmentTitle,
            targetAudience: editable.targetAudience || mergedCustomization.targetAudience,
            teacherName: editable.teacherName || mergedCustomization.teacherName,
            schoolName: editable.schoolName || mergedCustomization.schoolName,
            logoUrl: editable.logoUrl || mergedCustomization.logoUrl,
            welcomeMessage: editable.welcomeMessage || mergedCustomization.welcomeMessage,
            contextInfo: editable.contextInfo || mergedCustomization.contextInfo,
            // Labels
            targetAudienceLabel: editable.targetAudienceLabel || (mergedCustomization as any).targetAudienceLabel,
            teacherNameLabel: editable.teacherNameLabel || (mergedCustomization as any).teacherNameLabel,
            schoolNameLabel: editable.schoolNameLabel || (mergedCustomization as any).schoolNameLabel,
            welcomeMessageLabel: editable.welcomeMessageLabel || (mergedCustomization as any).welcomeMessageLabel,
            contextInfoLabel: editable.contextInfoLabel || (mergedCustomization as any).contextInfoLabel,
            // Extra badges
            extraBadge1: editable.extraBadge1 || (mergedCustomization as any).extraBadge1,
            extraBadge1Label: editable.extraBadge1Label || (mergedCustomization as any).extraBadge1Label,
            extraBadge2: editable.extraBadge2 || (mergedCustomization as any).extraBadge2,
            extraBadge2Label: editable.extraBadge2Label || (mergedCustomization as any).extraBadge2Label,
            // Extra text blocks
            extraTextBlock1: editable.extraTextBlock1 || (mergedCustomization as any).extraTextBlock1,
            extraTextBlock1Label: editable.extraTextBlock1Label || (mergedCustomization as any).extraTextBlock1Label,
            extraTextBlock2: editable.extraTextBlock2 || (mergedCustomization as any).extraTextBlock2,
            extraTextBlock2Label: editable.extraTextBlock2Label || (mergedCustomization as any).extraTextBlock2Label,
            extraTextBlock3: editable.extraTextBlock3 || (mergedCustomization as any).extraTextBlock3,
            extraTextBlock3Label: editable.extraTextBlock3Label || (mergedCustomization as any).extraTextBlock3Label,
            // Extra logos
            extraLogo1: editable.extraLogo1 || (mergedCustomization as any).extraLogo1,
            extraLogo2: editable.extraLogo2 || (mergedCustomization as any).extraLogo2,
            extraLogo3: editable.extraLogo3 || (mergedCustomization as any).extraLogo3,
            extraLogo4: editable.extraLogo4 || (mergedCustomization as any).extraLogo4,
          } as any
        }
        // 🎨 Merge color selection if present from preview
        try {
          const storedColors = localStorage.getItem('environment_colors_preview')
          if (storedColors) {
            const parsedColors = JSON.parse(storedColors)
            mergedCustomization = {
              ...mergedCustomization,
              primaryColor: parsedColors.primaryColor || (mergedCustomization as any).primaryColor,
              textColor: parsedColors.textColor || (mergedCustomization as any).textColor,
              brandColor: parsedColors.primaryColor || (mergedCustomization as any).brandColor
            } as any
          }
        } catch {}

        const storedSizes = localStorage.getItem('logoSizes_preview')
        if (storedSizes) {
          try {
            const parsedSizes = JSON.parse(storedSizes)
            ;(mergedCustomization as any).logoSizes = parsedSizes
          } catch {}
        }
      } catch (e) {
        logger.warn('Kon preview-overzicht niet mergen uit localStorage:', e)
      }

      // 1) Create environment shell
      const createRes = await fetch('/api/create-environment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          formData: {
            ...formData,
            customization: mergedCustomization
          }
        })
      })
      const created = await createRes.json()
      if (!createRes.ok || !created.environmentId) {
        throw new Error(created.error || 'Aanmaken omgeving mislukt')
      }

      // 2) Finalize with all activities + merged customization
      const finalizeRes = await fetch('/api/finalize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          environmentId: created.environmentId,
          finalContent: finalActivities,
          fullCustomization: mergedCustomization,
          teacherName: (mergedCustomization as any).teacherName || 'Docent',
          schoolName: (mergedCustomization as any).schoolName || '',
          difficulty: (mergedCustomization as any).difficulty || 'medium',
          colorTheme: (mergedCustomization as any).brandColor || (mergedCustomization as any).primaryColor || '#7C3AED',
          sourceContent: formData.sourceContent,
          activityTypes: formData.selectedActivities
        })
      })
      const result = await finalizeRes.json()
      if (!finalizeRes.ok) {
        throw new Error(result.error || 'Finaliseren mislukt')
      }

      // 3) Open the finalized share link in a new tab
      if (result.shareUrl) {
        window.open(result.shareUrl, '_blank')
      }
    } catch (error) {
      console.error('Finalize fout:', error)
      alert(error instanceof Error ? error.message : 'Onbekende fout bij finaliseren')
    }
  }

  // Variant selector step skipped: always quick flow

  // Show advanced workflow with new navigation
  if (selectedVariant === 'advanced') {
    return (
      <div className="w-full">
        {/* 🆕 NEW: Top Navigation Bar - Consistent across all steps */}
        <TopNavigationBar 
          currentStep={currentStep}
          onStepClick={goToStep}
          onNext={currentStep === 2 ? handleFinalize : undefined}
          canProceed={true}
          isLastStep={currentStep === 2}
        />

        {/* Main Content - with proper padding for fixed nav */}
        <div className="pt-0 min-h-screen bg-gradient-to-br from-purple-50 via-indigo-50 to-blue-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            {/* Current Step Content */}
            {renderCurrentStep()}
          </div>
        </div>
      </div>
    )
  }

  // Quick variant flow: 2 stappen (ContentInput -> QuickAutoGenerate)
  if (selectedVariant === 'quick') {
    return (
      <div className="w-full">
        {/* 🆕 Top Navigation Bar reused; finalize handler ook beschikbaar in quick variant */}
        <TopNavigationBar 
          currentStep={currentStep}
          onStepClick={goToStep}
          onNext={currentStep === 2 ? handleFinalize : undefined}
          canProceed={true}
          isLastStep={currentStep === 2}
        />

        {/* 🎉 Quick variant greeting modal */}
        <AnimatePresence>
          {showQuickGreeting && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[9999]"
                onClick={handleCloseQuickGreeting}
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.96, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: 12 }}
                transition={{ type: 'spring', stiffness: 260, damping: 22 }}
                className="fixed inset-0 z-[10000] flex items-center justify-center p-4"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="max-w-xl w-full bg-white rounded-3xl shadow-2xl border border-gray-200 overflow-hidden">
                  <div className="p-6 sm:p-8">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="p-2 rounded-xl" style={{ backgroundColor: '#F3E8FF' }}>
                        <Sparkles className="w-6 h-6" style={{ color: '#7C3AED' }} />
                      </div>
                      <h2 className="text-2xl font-bold text-gray-900">Wat leuk!</h2>
                    </div>
                    <p className="text-gray-800 leading-relaxed text-lg">
                      Wat leuk dat je een leerlab komt bouwen! Je hebt zojuist de leerinhoud gedeeld, de AI gaat nu allerlei leeractiviteiten genereren. Dit duurt meestal slechts een minuut. Je kunt alvast de overzichtspagina aanpassen terwijl je wacht. Veel plezier!
                    </p>
                    <div className="mt-6">
                      <button
                        onClick={handleCloseQuickGreeting}
                        className="w-full px-5 py-3 rounded-xl font-semibold shadow-sm hover:shadow transition"
                        style={{
                          backgroundColor: (typeof window !== 'undefined' ? (JSON.parse(localStorage.getItem('environment_colors_preview') || 'null')?.primaryColor) : null) || '#7C3AED',
                          color: (typeof window !== 'undefined' ? (JSON.parse(localStorage.getItem('environment_colors_preview') || 'null')?.textColor) : null) || '#FFFFFF'
                        }}
                      >
                        Ga naar de leerlab
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>

        <div className="pt-0 min-h-screen bg-gradient-to-br from-purple-50 via-indigo-50 to-blue-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            {currentStep === 1 && (
              <ContentInput
                formData={formData}
                onChange={updateFormData}
                onNext={goToNextStep}
              />
            )}
            {currentStep === 2 && (
              <ProgressivePreview
                formData={formData}
                onChange={updateFormData}
                onNext={() => {}}
                onPrevious={goToPreviousStep}
              />
            )}
          </div>
        </div>
      </div>
    )
  }

  return null
} 