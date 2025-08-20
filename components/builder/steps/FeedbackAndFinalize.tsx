'use client'

import { useState, useMemo, useEffect } from 'react'
import { motion } from 'framer-motion'
import { type BuilderFormData, type TheoryContent, type BuilderStep } from '../../../types/builder'
import { AnimatePresence } from 'framer-motion'
// 🆕 Import StudentInterface for preview mode
import StudentInterface from '../../../src/app/learn/[shareUrl]/StudentInterface'
// 🆕 Import ProgressIndicator for success page
import ProgressIndicator from '../ProgressIndicator'

interface FeedbackAndFinalizeProps {
  formData: BuilderFormData
  previewData: {
    environmentId?: string
    generatedContent?: any[]
    shareUrl?: string
  }
  onPrevious: () => void
  onStepClick?: (stepId: number) => void // 🆕 Add step navigation
}

interface FinalizeState {
  isFinalizing: boolean
  isSuccess: boolean
  error: string | null
  finalShareUrl: string | null
}

export default function FeedbackAndFinalize({ formData, previewData, onPrevious, onStepClick }: FeedbackAndFinalizeProps) {
  // 🔍 Debug what preview data we receive
  console.log('🎯 FeedbackAndFinalize RENDER: Component rendered with previewData:', {
    hasEnvironmentId: !!previewData.environmentId,
    hasShareUrl: !!previewData.shareUrl,
    generatedContentLength: (previewData.generatedContent || []).length,
    generatedContent: previewData.generatedContent,
    timestamp: new Date().toISOString()
  })

  const [finalizeState, setFinalizeState] = useState<FinalizeState>({
    isFinalizing: false,
    isSuccess: false,
    error: null,
    finalShareUrl: null
  })

  const [isRegenerating, setIsRegenerating] = useState(false)
  const [generatedContent, setGeneratedContent] = useState(() => {
    const initialContent = previewData.generatedContent || []
    console.log('🏁 FeedbackAndFinalize STATE INIT: Setting initial generatedContent:', {
      length: initialContent.length,
      content: initialContent
    })
    return initialContent
  })
  const [regeneratingBlocks, setRegeneratingBlocks] = useState<Set<string>>(new Set())
  const [regenerationMessage, setRegenerationMessage] = useState<string>('')
  const [regenerationCounter, setRegenerationCounter] = useState(0) // 🆕 Force re-render counter
  // 🗑️ Delete functionality state
  const [deletingBlocks, setDeletingBlocks] = useState<Set<string>>(new Set())
  const [deletionMessage, setDeletionMessage] = useState<string>('')

  // ✅ Scroll to top when component mounts
  useEffect(() => {
    // Immediate scroll to top
    window.scrollTo(0, 0)
    // Also try smooth scroll as backup
    setTimeout(() => {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }, 50)
  }, [])

  // 🚀 CRITICAL FIX: Update generatedContent when previewData changes
  // This ensures the preview shows activities on first generation, not just second click
  useEffect(() => {
    if (previewData.generatedContent && previewData.generatedContent.length > 0) {
      console.log('🔄 FeedbackAndFinalize: Updating generatedContent from previewData:', {
        previousLength: generatedContent.length,
        newLength: previewData.generatedContent.length,
        newContent: previewData.generatedContent
      })
      setGeneratedContent(previewData.generatedContent)
    }
  }, [previewData.generatedContent]) // Only trigger when previewData.generatedContent changes

  // 🆕 Create mock environment for StudentInterface preview - MEMOIZED for proper updates!
  const mockEnvironment = useMemo(() => {
    return {
      id: previewData.environmentId || 'preview-env',
      title: formData.customization.environmentTitle || 'Preview Environment',
      description: formData.customization.description || '',
      content: {
        sourceContent: formData.sourceContent,
        sourceType: formData.contentType as 'prompt' | 'text' | 'file',
        fileName: formData.fileName,
        activities: generatedContent // 🚀 This is the key - when this changes, mock environment updates!
      },
      customization: {
        // 🎨 CRITICAL FIX: Never override existing colors with fallbacks!
        // Only use formData.customization values directly to prevent automatic resets
        primaryColor: formData.customization.primaryColor, 
        secondaryColor: formData.customization.secondaryColor,
        textColor: formData.customization.textColor,
        // Keep all other customization fields
        ...formData.customization
      },
      shareUrl: previewData.shareUrl || 'preview-url',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
  }, [
    formData.sourceContent, 
    formData.contentType, 
    formData.fileName, 
    formData.customization,
    previewData.environmentId, 
    previewData.shareUrl,
    generatedContent, // 🎯 KEY DEPENDENCY: When this changes, preview updates!
    regenerationCounter // 🚀 FORCE DEPENDENCY: Ensures mockEnvironment recalculates after regeneration
  ]);

  const handleActivityFeedback = async (activityId: string, feedback: string) => {
    if (!previewData.environmentId) return

    setIsRegenerating(true)

    try {
      const response = await fetch('/api/regenerate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          environmentId: previewData.environmentId,
          activityId,
          feedback,
          originalContent: formData.sourceContent
        })
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Fout bij regeneratie')
      }

      // Update the specific activity in generated content
      setGeneratedContent(prev =>
        prev.map(activity =>
          activity.id === activityId ? result.regeneratedActivity : activity
        )
      )

    } catch (error) {
      console.error('Regeneration error:', error)
      setFinalizeState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Regeneratie fout'
      }))
      throw error // Re-throw so the PreviewActivity component can handle it
    } finally {
      setIsRegenerating(false)
    }
  }

  // 🆕 Handle content block feedback from StudentInterface
  const handleContentBlockFeedback = async (blockType: any, blockId: string, feedback: string) => {
    if (!previewData.environmentId || !feedback || !feedback.trim()) return;

    const blockKey = `${blockType}`;
    
    // Add to regenerating blocks set
    setRegeneratingBlocks(prev => new Set(prev.add(blockKey)));
    setRegenerationMessage(`🔄 Verbeteren van "${blockType}" blok...`);

    try {
      console.log('🎯 Starting content block regeneration:', { blockType, feedback });

      // Find the activity (assuming first theory activity for now)
      const theoryActivity = generatedContent.find(activity => activity.type === 'theory');
      if (!theoryActivity) {
        throw new Error('Theory activity not found');
      }

      const response = await fetch('/api/regenerate-content-block', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          environmentId: previewData.environmentId,
          activityId: theoryActivity.id,
          blockType,
          blockId,
          feedback,
          originalContent: formData.sourceContent
        })
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Regeneratie fout');
      }

      // 🚀 LIVE UPDATE: Update the content in generatedContent
      setGeneratedContent(prev =>
        prev.map(activity =>
          activity.id === theoryActivity.id ? result.regeneratedActivity : activity
        )
      );

      // 🆕 DON'T force full re-render - let React handle the state change naturally
      // setRegenerationCounter(prev => prev + 1);

      // Show success message
      setRegenerationMessage(`✅ ${result.message}`);
      
      // Clear success message after 3 seconds
      setTimeout(() => {
        setRegenerationMessage('');
      }, 3000);

      console.log('✅ Content block regeneration completed successfully');
      
      // 🚀 FORCE MOCKENV UPDATE: Add regeneration counter to force useMemo recalculation
      setRegenerationCounter(prev => prev + 1);

    } catch (error) {
      console.error('Content block regeneration error:', error);
      setRegenerationMessage(`❌ Fout bij verbeteren: ${error instanceof Error ? error.message : 'Onbekende fout'}`);
      
      // Clear error message after 5 seconds
      setTimeout(() => {
        setRegenerationMessage('');
      }, 5000);
    } finally {
      // Remove from regenerating blocks set
      setRegeneratingBlocks(prev => {
        const newSet = new Set(prev);
        newSet.delete(blockKey);
        return newSet;
      });
    }
  };

  // 🗑️ Handle content block deletion from StudentInterface
  const handleContentBlockDelete = async (blockType: any) => {
    if (!previewData.environmentId) return;

    const blockKey = `${blockType}`;
    
    // Add to deleting blocks set
    setDeletingBlocks(prev => new Set(prev.add(blockKey)));
    setDeletionMessage(`🗑️ Verwijderen van "${blockType}" blok...`);

    try {
      console.log('🗑️ Starting content block deletion:', { blockType });

      // Find the activity (assuming first theory activity for now)
      const theoryActivity = generatedContent.find(activity => activity.type === 'theory');
      if (!theoryActivity) {
        throw new Error('Theory activity not found');
      }

      const response = await fetch('/api/delete-content-block', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          environmentId: previewData.environmentId,
          activityId: theoryActivity.id,
          blockType
        })
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Verwijder fout');
      }

      // 🚀 LIVE UPDATE: Update the content in generatedContent
      setGeneratedContent(prev =>
        prev.map(activity =>
          activity.id === theoryActivity.id ? result.updatedActivity : activity
        )
      );

      // Show success message
      setDeletionMessage(`✅ ${result.message}`);
      
      // Clear success message after 3 seconds
      setTimeout(() => {
        setDeletionMessage('');
      }, 3000);

      console.log('✅ Content block deletion completed successfully');
      
      // 🚀 FORCE MOCKENV UPDATE: Add regeneration counter to force useMemo recalculation
      setRegenerationCounter(prev => prev + 1);

    } catch (error) {
      console.error('Content block deletion error:', error);
      setDeletionMessage(`❌ Fout bij verwijderen: ${error instanceof Error ? error.message : 'Onbekende fout'}`);
      
      // Clear error message after 5 seconds
      setTimeout(() => {
        setDeletionMessage('');
      }, 5000);
    } finally {
      // Remove from deleting blocks set
      setDeletingBlocks(prev => {
        const newSet = new Set(prev);
        newSet.delete(blockKey);
        return newSet;
      });
    }
  }

  // 🗃️ Handle flashcard feedback from StudentInterface
  const handleFlashcardFeedback = async (activityType: string, activityId: string, feedback: string) => {
    if (!previewData.environmentId || !feedback || !feedback.trim()) return;

    const flashcardKey = 'flashcards';
    
    // Add to regenerating blocks set
    setRegeneratingBlocks(prev => new Set(prev.add(flashcardKey)));
    setRegenerationMessage(`🔄 Verbeteren van flashcards...`);

    try {
      console.log('🗃️ Starting flashcard regeneration:', { activityId, feedback });

      // Find the flashcard activity
      const flashcardActivity = generatedContent.find(activity => activity.id === activityId && activity.type === 'flashcards');
      if (!flashcardActivity) {
        throw new Error('Flashcard activity not found');
      }

      const response = await fetch('/api/regenerate-flashcards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          environmentId: previewData.environmentId,
          activityId: flashcardActivity.id,
          feedback,
          originalContent: formData.sourceContent
        })
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Flashcard regeneratie fout');
      }

      // 🚀 LIVE UPDATE: Update the flashcard content in generatedContent
      setGeneratedContent(prev =>
        prev.map(activity =>
          activity.id === flashcardActivity.id ? result.regeneratedActivity : activity
        )
      );

      // Show success message
      setRegenerationMessage(`✅ ${result.message}`);
      
      // Clear success message after 3 seconds
      setTimeout(() => {
        setRegenerationMessage('');
      }, 3000);

      console.log('✅ Flashcard regeneration completed successfully');
      
      // 🚀 FORCE MOCKENV UPDATE: Add regeneration counter to force useMemo recalculation
      setRegenerationCounter(prev => prev + 1);

    } catch (error) {
      console.error('Flashcard regeneration error:', error);
      setRegenerationMessage(`❌ Fout bij verbeteren flashcards: ${error instanceof Error ? error.message : 'Onbekende fout'}`);
      
      // Clear error message after 5 seconds
      setTimeout(() => {
        setRegenerationMessage('');
      }, 5000);
    } finally {
      // Remove from regenerating blocks set
      setRegeneratingBlocks(prev => {
        const newSet = new Set(prev);
        newSet.delete(flashcardKey);
        return newSet;
      });
    }
  }

  // 🔄 Unified feedback handler - routes to correct handler based on feedback type
  const handleUnifiedFeedback = async (feedbackType: string, feedbackId: string, feedback: string) => {
    console.log('🔄 Unified feedback received:', { feedbackType, feedbackId, feedback: feedback.substring(0, 50) + '...' });
    
    // Check if this is a flashcard activity feedback (feedbackType = 'flashcards')
    if (feedbackType === 'flashcards') {
      return handleFlashcardFeedback(feedbackType, feedbackId, feedback);
    }
    
    // Otherwise, treat it as theory content block feedback
    return handleContentBlockFeedback(feedbackType, feedbackId, feedback);
  };

  const handleFinalApproval = async () => {
    if (!previewData.environmentId) {
      console.error('No environment ID found for finalization')
      return
    }

    setFinalizeState(prev => ({ ...prev, isFinalizing: true, error: null }))

    try {
      // 🆕 QUICK WIN: Merge preview editable overview data from localStorage
      let mergedCustomization = { ...formData.customization }
      try {
        const stored = localStorage.getItem(`editableData_preview`)
        if (stored) {
          const editable = JSON.parse(stored)
          // Map editableData fields into customization persistently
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
            targetAudienceLabel: editable.targetAudienceLabel || mergedCustomization.targetAudienceLabel,
            teacherNameLabel: editable.teacherNameLabel || mergedCustomization.teacherNameLabel,
            schoolNameLabel: editable.schoolNameLabel || mergedCustomization.schoolNameLabel,
            welcomeMessageLabel: editable.welcomeMessageLabel || mergedCustomization.welcomeMessageLabel,
            contextInfoLabel: editable.contextInfoLabel || mergedCustomization.contextInfoLabel,
            // Extra badges
            extraBadge1: editable.extraBadge1 || mergedCustomization.extraBadge1,
            extraBadge1Label: editable.extraBadge1Label || mergedCustomization.extraBadge1Label,
            extraBadge2: editable.extraBadge2 || mergedCustomization.extraBadge2,
            extraBadge2Label: editable.extraBadge2Label || mergedCustomization.extraBadge2Label,
            // Extra text blocks
            extraTextBlock1: editable.extraTextBlock1 || mergedCustomization.extraTextBlock1,
            extraTextBlock1Label: editable.extraTextBlock1Label || mergedCustomization.extraTextBlock1Label,
            extraTextBlock2: editable.extraTextBlock2 || mergedCustomization.extraTextBlock2,
            extraTextBlock2Label: editable.extraTextBlock2Label || mergedCustomization.extraTextBlock2Label,
            extraTextBlock3: editable.extraTextBlock3 || mergedCustomization.extraTextBlock3,
            extraTextBlock3Label: editable.extraTextBlock3Label || mergedCustomization.extraTextBlock3Label,
            // Extra logos
            extraLogo1: editable.extraLogo1 || mergedCustomization.extraLogo1,
            extraLogo2: editable.extraLogo2 || mergedCustomization.extraLogo2,
            extraLogo3: editable.extraLogo3 || mergedCustomization.extraLogo3,
            extraLogo4: editable.extraLogo4 || mergedCustomization.extraLogo4,
            // Logo sizes (optional)
            logoSizes: mergedCustomization.logoSizes, // set below from dedicated storage if available
          }
        }
        // 🎨 Also merge color selection from preview if present
        try {
          const storedColors = localStorage.getItem(`environment_colors_preview`)
          if (storedColors) {
            const parsedColors = JSON.parse(storedColors)
            mergedCustomization = {
              ...mergedCustomization,
              primaryColor: parsedColors.primaryColor || mergedCustomization.primaryColor,
              textColor: parsedColors.textColor || mergedCustomization.textColor,
              brandColor: parsedColors.primaryColor || mergedCustomization.brandColor
            }
          }
        } catch {}
        // Also merge logo sizes if present (stored separately)
        const storedSizes = localStorage.getItem(`logoSizes_preview`)
        if (storedSizes) {
          try {
            const parsedSizes = JSON.parse(storedSizes)
            mergedCustomization = {
              ...mergedCustomization,
              logoSizes: parsedSizes
            }
          } catch {}
        }
      } catch (e) {
        console.warn('Could not merge editableData_preview from localStorage:', e)
      }

      const response = await fetch('/api/finalize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          environmentId: previewData.environmentId,
          finalContent: generatedContent,
          // 🚀 COMPLETE CUSTOMIZATION - Exact hetzelfde als preview!
          fullCustomization: mergedCustomization,
          // Legacy fields voor backwards compatibility
          teacherName: mergedCustomization.teacherName || 'Docent',
          schoolName: mergedCustomization.schoolName || '',
          difficulty: mergedCustomization.difficulty || 'medium',
          colorTheme: mergedCustomization.brandColor || mergedCustomization.primaryColor || '#7C3AED',
          sourceContent: formData.sourceContent,
          activityTypes: formData.selectedActivities
        })
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Fout bij finaliseren')
      }

      setFinalizeState({
        isFinalizing: false,
        isSuccess: true,
        error: null,
        finalShareUrl: result.shareUrl
      })

    } catch (error) {
      console.error('Finalization error:', error)
      setFinalizeState(prev => ({
        ...prev,
        isFinalizing: false,
        error: error instanceof Error ? error.message : 'Finalisatie fout'
      }))
    }
  }

  const copyShareUrl = () => {
    if (finalizeState.finalShareUrl) {
      const fullUrl = `${window.location.origin}${finalizeState.finalShareUrl}`
      navigator.clipboard.writeText(fullUrl)
    }
  }

  // 🆕 Define completed steps for success page
  const completedSteps: BuilderStep[] = [
    {
      id: 1,
      title: 'Content invoeren',
      description: 'Geef je onderwijsinhoud op',
      component: 'ContentInput',
      isComplete: true
    },
    {
      id: 2,
      title: 'Activiteiten kiezen',
      description: 'Selecteer leeractiviteiten',
      component: 'ActivitySelector',
      isComplete: true
    },
    {
      id: 3,
      title: 'Personaliseren',
      description: 'Pas je leeromgeving aan',
      component: 'CustomizationPanel',
      isComplete: true
    },
    {
      id: 4,
      title: 'Feedback & Finaliseren',
      description: 'Verbeter en maak definitieve versie',
      component: 'FeedbackAndFinalize',
      isComplete: true
    }
  ]

  if (finalizeState.isSuccess) {
    return (
      <motion.div 
        className="bg-white rounded-2xl shadow-xl border border-purple-100 p-8"
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.6 }}
      >
        <div className="max-w-4xl mx-auto">
          {/* 🆕 4-Step Progress Indicator - All Complete */}
          <motion.div 
            className="mb-12"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <ProgressIndicator
              steps={completedSteps}
              currentStep={4}
              onStepClick={onStepClick || (() => {})} // 🎯 Enable step navigation
            />
          </motion.div>

          {/* Success Header */}
          <motion.div 
            className="text-center mb-12"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.6 }}
          >
            <motion.div 
              className="text-6xl mb-6"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.4, duration: 0.5, type: "spring", stiffness: 200 }}
            >
              🎉
            </motion.div>
            <h2 className="text-4xl font-bold bg-gradient-to-r from-purple-600 via-purple-700 to-indigo-700 bg-clip-text text-transparent mb-8">
              Leeromgeving Succesvol Aangemaakt!
            </h2>
          </motion.div>

          {/* Integrated Success Block */}
          <motion.div 
            className="bg-gradient-to-br from-purple-50 to-indigo-50 border-2 border-purple-200 rounded-2xl p-8 max-w-2xl mx-auto"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.6 }}
          >
            {/* Share Section */}
            <div className="mb-8">
              <h3 className="font-bold text-purple-800 mb-6 flex items-center justify-center text-xl">
                <div className="w-8 h-8 bg-gradient-to-r from-purple-600 to-indigo-600 rounded-lg flex items-center justify-center mr-3">
                  <span className="text-white text-sm">🔗</span>
                </div>
                Deel je leeromgeving:
              </h3>
              <div className="space-y-6">
                <div className="flex items-center gap-3 bg-white rounded-xl p-4 border-2 border-purple-200 shadow-sm">
                  <input
                    type="text"
                    value={`${window.location.origin}${finalizeState.finalShareUrl}`}
                    readOnly
                    className="flex-1 px-3 py-2 text-sm bg-transparent border-none outline-none font-mono text-gray-700"
                  />
                  <motion.button
                    onClick={copyShareUrl}
                    className="px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-lg hover:from-purple-700 hover:to-indigo-700 transition-all duration-300 text-sm font-semibold"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    📋 Kopiëren
                  </motion.button>
                </div>
                
                <motion.a
                  href={finalizeState.finalShareUrl!}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full block px-6 py-4 text-center rounded-xl font-bold text-lg bg-gradient-to-r from-purple-600 to-indigo-600 text-white hover:from-purple-700 hover:to-indigo-700 transition-all duration-300 shadow-lg hover:shadow-xl"
                  whileHover={{ scale: 1.02, y: -2 }}
                  whileTap={{ scale: 0.98 }}
                >
                  👀 Bekijk Leeromgeving
                </motion.a>
              </div>
            </div>

            {/* Thank You Section */}
            <div className="border-t-2 border-purple-200 pt-8">
              <h3 className="font-bold text-purple-800 mb-4 flex items-center justify-center text-xl">
                <div className="w-8 h-8 bg-gradient-to-r from-purple-600 to-indigo-600 rounded-lg flex items-center justify-center mr-3">
                  <span className="text-white text-sm">💭</span>
                </div>
                Bedankt voor het gebruik van LeerLab!
              </h3>
              <div className="text-center space-y-4">
                <p className="text-purple-700 leading-relaxed">
                  Je hebt succesvol een <span className="font-semibold">interactieve leeromgeving</span> gemaakt met de kracht van AI.
                </p>
                <p className="text-purple-600 font-medium">
                  Deel de link met je studenten en laat ze leren! 🚀
                </p>
                <motion.div 
                  className="bg-white/70 rounded-lg p-4 border border-purple-200"
                  whileHover={{ scale: 1.02 }}
                >
                  <p className="text-purple-800 text-sm font-medium">
                    💡 <strong>Tip:</strong> Bookmark deze pagina om later nieuwe leeromgevingen te maken!
                  </p>
                </motion.div>
              </div>
            </div>
          </motion.div>
        </div>
      </motion.div>
    )
  }

  return (
    <div className="bg-white rounded-2xl shadow-xl border border-purple-100 p-8">
      <div className="max-w-4xl mx-auto">
        {/* Preview Header - Modern LeerLab Style */}
        <motion.div 
          className="text-center mb-12"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <h2 className="text-3xl font-bold bg-gradient-to-r from-purple-900 via-indigo-900 to-violet-900 bg-clip-text text-transparent mb-4">
            Preview Je Leeromgeving
          </h2>
          <p className="text-gray-600 text-lg mb-6">
            Bekijk de gegenereerde activiteiten en geef feedback om ze te verbeteren.
          </p>
          <motion.div 
            className="bg-gradient-to-r from-purple-50 to-indigo-50 border border-purple-200 rounded-xl p-6 max-w-2xl mx-auto"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.3, duration: 0.5 }}
          >
            <div className="flex items-center gap-3 justify-center">
              <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-indigo-500 rounded-lg flex items-center justify-center">
                <span className="text-white text-sm font-bold">💡</span>
              </div>
              <p className="text-purple-800 font-medium">
                Klik op <span className="bg-purple-200 px-2 py-1 rounded font-semibold">"Verbeter deze activiteit"</span> om specifieke aanpassingen te vragen aan de AI.
              </p>
            </div>
          </motion.div>
        </motion.div>

        {/* 🚀 REVOLUTIE: StudentInterface Preview - Echte Student Experience */}
        <motion.div 
          className="mb-12"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4, duration: 0.6 }}
        >
          <div className="bg-white rounded-2xl shadow-2xl border-4 border-purple-200 overflow-hidden">
            {/* Preview Header */}
            <div className="bg-gradient-to-r from-purple-100 to-indigo-100 p-6 border-b-2 border-purple-200">
              <div className="flex items-center justify-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-indigo-500 rounded-xl flex items-center justify-center">
                  <span className="text-white text-lg">👁️</span>
                </div>
                <h3 className="text-2xl font-bold text-purple-900">
                  Live Preview - Studenten Ervaring
                </h3>
              </div>
              <p className="text-center text-purple-700 mt-2 font-medium">
                Dit is exact wat je studenten gaan zien. Klik op "💭 Verbeter dit blok" om specifieke feedback te geven.
              </p>
            </div>

            {/* StudentInterface in Preview Mode */}
            <div className="p-0"> {/* No padding - StudentInterface handles its own styling */}
              <StudentInterface
                key={mockEnvironment.id} // Stable key - let React handle natural updates
                shareUrl="preview"
                mockEnvironment={mockEnvironment}
                previewMode={true}
                feedbackMode={true} // 🗑️ CRITICAL FIX: Enable feedback mode to show delete buttons
                onContentBlockFeedback={handleUnifiedFeedback}
                onContentBlockDelete={handleContentBlockDelete}
                regeneratingBlocks={regeneratingBlocks}
                deletingBlocks={deletingBlocks}
              />
            </div>

            {/* 🆕 Loading Bar onderaan - Regeneration & Deletion Operations */}
            {(regeneratingBlocks.size > 0 || regenerationMessage || deletingBlocks.size > 0 || deletionMessage) && (
              <motion.div
                className={`border-t-2 p-4 ${
                  deletingBlocks.size > 0 || deletionMessage.includes('🗑️') || deletionMessage.includes('❌') 
                    ? 'bg-gradient-to-r from-red-50 to-pink-50 border-red-200' 
                    : 'bg-gradient-to-r from-purple-50 to-indigo-50 border-purple-200'
                }`}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                transition={{ duration: 0.3 }}
              >
                <div className="flex items-center justify-center gap-3">
                  {(regeneratingBlocks.size > 0 || deletingBlocks.size > 0) && (
                    <>
                      <div className={`w-6 h-6 border-2 border-t-transparent rounded-full animate-spin ${
                        deletingBlocks.size > 0 ? 'border-red-600' : 'border-purple-600'
                      }`} />
                      <div className="flex-1 max-w-md">
                        <div className={`w-full rounded-full h-3 overflow-hidden ${
                          deletingBlocks.size > 0 ? 'bg-red-200' : 'bg-purple-200'
                        }`}>
                          <motion.div
                            className={`h-full rounded-full ${
                              deletingBlocks.size > 0 
                                ? 'bg-gradient-to-r from-red-600 to-pink-600' 
                                : 'bg-gradient-to-r from-purple-600 to-indigo-600'
                            }`}
                            initial={{ width: "0%" }}
                            animate={{ width: "100%" }}
                            transition={{ 
                              duration: deletingBlocks.size > 0 ? 2 : 3,
                              ease: "easeInOut",
                              repeat: Infinity,
                              repeatType: "loop"
                            }}
                          />
                        </div>
                      </div>
                    </>
                  )}
                  <span className={`font-semibold ${
                    deletingBlocks.size > 0 || deletionMessage.includes('🗑️') || deletionMessage.includes('❌')
                      ? 'text-red-800' 
                      : 'text-purple-800'
                  }`}>
                    {deletionMessage || regenerationMessage}
                  </span>
                </div>
              </motion.div>
            )}
          </div>
        </motion.div>

        {/* Error Display */}
        {finalizeState.error && (
          <motion.div 
            className="bg-gradient-to-r from-red-50 to-pink-50 border-2 border-red-200 rounded-xl p-6 mb-8"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="flex items-center gap-3 text-red-700 mb-2">
              <div className="w-8 h-8 bg-gradient-to-r from-red-500 to-pink-500 rounded-lg flex items-center justify-center">
                <span className="text-white text-lg">⚠️</span>
              </div>
              <span className="font-bold text-lg">Er is een fout opgetreden:</span>
            </div>
            <p className="text-red-600 ml-11 leading-relaxed">{finalizeState.error}</p>
          </motion.div>
        )}

        {/* Action Buttons */}
        <motion.div 
          className="flex flex-col sm:flex-row justify-between items-center pt-8 border-t-2 border-gradient-to-r from-purple-100 to-indigo-100 gap-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.5 }}
        >
          <motion.button
            onClick={onPrevious}
            className="px-8 py-4 rounded-xl font-semibold text-lg text-gray-700 bg-gray-100 hover:bg-gray-200 transition-all duration-300 focus:outline-none focus:ring-4 focus:ring-gray-300/50 border-2 border-gray-200 hover:border-gray-300"
            disabled={finalizeState.isFinalizing}
            whileHover={{ 
              scale: 1.02,
              y: -2,
              transition: { duration: 0.2 }
            }}
            whileTap={{ scale: 0.98 }}
          >
            ← Terug naar personalisatie
          </motion.button>

          <motion.button
              onClick={handleFinalApproval}
              className="px-8 py-4 rounded-xl font-semibold text-lg bg-gradient-to-r from-purple-700 to-purple-900 text-white hover:from-purple-800 hover:to-purple-950 shadow-lg hover:shadow-xl transition-all duration-300 focus:outline-none focus:ring-4 focus:ring-purple-500/50 disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={finalizeState.isFinalizing}
              whileHover={!finalizeState.isFinalizing ? { 
                scale: 1.02,
                y: -2,
                transition: { duration: 0.2 }
              } : {}}
              whileTap={{ scale: 0.98 }}
              animate={!finalizeState.isFinalizing ? {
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
              {finalizeState.isFinalizing ? (
                <div className="flex items-center gap-3">
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Finaliseren...
                </div>
              ) : (
                <>✅ Maak Definitieve Versie</>
              )}
            </motion.button>
        </motion.div>
      </div>
    </div>
  )
}

// Helper function to get readable activity type labels
function getActivityTypeLabel(type: string): string {
  switch (type) {
    case 'theory':
      return 'Theorie'
    case 'quiz':
      return 'Quiz'
    case 'flashcards':
      return 'Flashcards'
    case 'escape-room':
      return 'Escape Room'
    case 'memory-game':
      return 'Memory Game'
    default:
      return type.charAt(0).toUpperCase() + type.slice(1)
  }
} 