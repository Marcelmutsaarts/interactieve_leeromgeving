'use client'

import { useState } from 'react'
import { type BuilderFormData, type TheoryContent } from '../../../types/builder'
import { ACTIVITY_DEFINITIONS } from '../../../lib/activities/registry'
import { validateAllSteps, getValidationMessage } from '../../../lib/validation'
import TheoryContentRenderer from '../../activities/theory/TheoryContentRenderer'
import { useAudioFeedback } from '../../../lib/audio'

interface ReviewAndGenerateProps {
  formData: BuilderFormData
  onPrevious: () => void
}

interface GenerationState {
  isGenerating: boolean
  isPreview: boolean
  isSuccess: boolean
  error: string | null
  shareUrl: string | null
  generatedActivities: number
  environmentId?: string
  generatedContent?: any[]
}

interface FeedbackState {
  isSubmitting: boolean
  isSubmitted: boolean
  error: string | null
}

export default function ReviewAndGenerate({ formData, onPrevious }: ReviewAndGenerateProps) {
  // 🎵 Audio Feedback Hook
  const { playVictory } = useAudioFeedback()

  const [generation, setGeneration] = useState<GenerationState>({
    isGenerating: false,
    isPreview: false,
    isSuccess: false,
    error: null,
    shareUrl: null,
    generatedActivities: 0,
    environmentId: undefined,
    generatedContent: undefined
  })

  const [feedback, setFeedback] = useState<FeedbackState>({
    isSubmitting: false,
    isSubmitted: false,
    error: null
  })

  // Get activity details for display
  const selectedActivityDetails = formData.selectedActivities.map(activityType => 
    ACTIVITY_DEFINITIONS.find(def => def.id === activityType)
  ).filter(Boolean)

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

    setGeneration(prev => ({ ...prev, isGenerating: true, error: null }))

    try {
      console.log('🚀 NEW HANDLER: Starting generation with form data:', {
        selectedActivities: formData.selectedActivities,
        hasActivityConfigs: !!formData.activityConfigs,
        activityConfigKeys: formData.activityConfigs ? Object.keys(formData.activityConfigs) : [],
        sourceContentLength: formData.sourceContent?.length,
        HANDLER_VERSION: 'NEW_2.0'  // ← Force cache bust
      });

      // 🆕 Send complete BuilderFormData for new API
      const requestBody = {
        // Core content
        // Allow empty manual text when a file is uploaded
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
          secondaryColor: formData.customization?.secondaryColor,
          textColor: formData.customization?.textColor,
          environmentTitle: formData.customization?.environmentTitle,
          targetAudience: formData.customization?.targetAudience,
          description: formData.customization?.description,
          welcomeMessage: formData.customization?.welcomeMessage,
          contextInfo: formData.customization?.contextInfo,
          logoUrl: formData.customization?.logoUrl
        }
      }

      console.log('📤 SENDING NEW REQUEST BODY:', {
        hasSelectedActivities: !!requestBody.selectedActivities,
        selectedActivitiesCount: requestBody.selectedActivities?.length,
        hasActivityConfigs: !!requestBody.activityConfigs,
        activityConfigKeys: Object.keys(requestBody.activityConfigs || {}),
        apiDetectionHint: 'Should trigger NEW API path',
        VERIFICATION: 'THIS_IS_THE_NEW_CODE_PATH'
      });

      // 🚨 VERIFICATION: Let's prove the new code is running
      if (!requestBody.selectedActivities) {
        console.error('🚨 CRITICAL: selectedActivities is missing from requestBody!', {
          formDataSelectedActivities: formData.selectedActivities,
          formDataType: typeof formData.selectedActivities,
          requestBodyType: typeof requestBody.selectedActivities
        });
      }

      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Er is iets misgegaan')
      }

      setGeneration({
        isGenerating: false,
        isPreview: true,
        isSuccess: false,
        error: null,
        shareUrl: result.shareUrl,
        generatedActivities: result.generatedActivities,
        environmentId: result.learningEnvironmentId,
        generatedContent: result.activities || []
      })

    } catch (error) {
      console.error('Generation error:', error)
      setGeneration(prev => ({
        ...prev,
        isGenerating: false,
        error: error instanceof Error ? error.message : 'Onverwachte fout'
      }))
    }
  }

  const copyShareUrl = () => {
    if (generation.shareUrl) {
      const fullUrl = `${window.location.origin}${generation.shareUrl}`
      navigator.clipboard.writeText(fullUrl)
      // TODO: Add toast notification
    }
  }

  const handleFeedbackSubmit = async (feedbackData: { rating: number; text: string; suggestions: string[] }) => {
    if (!generation.environmentId) return

    setFeedback({ isSubmitting: true, isSubmitted: false, error: null })

    try {
      const response = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          environmentId: generation.environmentId,
          rating: feedbackData.rating,
          feedback: feedbackData.text,
          suggestedChanges: feedbackData.suggestions
        })
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Fout bij versturen feedback')
      }

      setFeedback({ isSubmitting: false, isSubmitted: true, error: null })
    } catch (error) {
      console.error('Feedback error:', error)
      setFeedback({
        isSubmitting: false,
        isSubmitted: false,
        error: error instanceof Error ? error.message : 'Onverwachte fout'
      })
    }
  }

  const handleActivityFeedback = async (activityId: string, feedback: string) => {
    if (!generation.environmentId) return

    setGeneration(prev => ({ ...prev, isGenerating: true }))

    try {
      const response = await fetch('/api/regenerate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          environmentId: generation.environmentId,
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
      setGeneration(prev => ({
        ...prev,
        isGenerating: false,
        generatedContent: prev.generatedContent?.map(activity =>
          activity.id === activityId ? result.regeneratedActivity : activity
        ) || []
      }))

    } catch (error) {
      console.error('Regeneration error:', error)
      setGeneration(prev => ({
        ...prev,
        isGenerating: false,
        error: error instanceof Error ? error.message : 'Regeneratie fout'
      }))
    }
  }

  const handleFinalApproval = async () => {
    if (!generation.environmentId) {
      console.error('No environment ID found for finalization')
      return
    }

    setGeneration(prev => ({ ...prev, isGenerating: true, error: null }))

    try {
      console.log('Finalizing with environment ID:', generation.environmentId)
      console.log('Final content:', generation.generatedContent)

      // 🆕 QUICK WIN: Merge preview editable overview data from localStorage
      let mergedCustomization = { ...formData.customization }
      try {
        const stored = localStorage.getItem(`editableData_preview`)
        if (stored) {
          const editable = JSON.parse(stored)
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

      // Create final learning environment with approved content
      const response = await fetch('/api/finalize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          environmentId: generation.environmentId,
          finalContent: generation.generatedContent || [],
          // Use merged customization for legacy fields
          teacherName: mergedCustomization.teacherName,
          schoolName: mergedCustomization.schoolName,
          difficulty: mergedCustomization.difficulty,
          colorTheme: mergedCustomization.brandColor || mergedCustomization.primaryColor,
          sourceContent: formData.sourceContent,
          activityTypes: formData.selectedActivities,
          // Provide fullCustomization explicitly for new flow parity
          fullCustomization: mergedCustomization
        })
      })

      const result = await response.json()
      console.log('Finalization result:', result)

      if (!response.ok) {
        throw new Error(result.error || 'Fout bij finaliseren')
      }

      setGeneration(prev => ({
        ...prev,
        isGenerating: false,
        isPreview: false,
        isSuccess: true,
        shareUrl: result.shareUrl
      }))

      // 🎵 AUDIO FEEDBACK: Play victory sound for successful learning environment generation
      playVictory()
      console.log('🎵 Builder: Victory sound - Learning environment generated!')

    } catch (error) {
      console.error('Finalization error:', error)
      setGeneration(prev => ({
        ...prev,
        isGenerating: false,
        error: error instanceof Error ? error.message : 'Finalisatie fout'
      }))
    }
  }

  if (generation.isPreview) {
    return (
      <div className="bg-white rounded-2xl shadow-xl border border-purple-100 p-8">
        <div className="max-w-4xl mx-auto">
          {/* Preview Header */}
          <div className="text-center mb-8">
            <div className="text-6xl mb-4">🔍</div>
            <h2 className="text-2xl font-bold text-purple-600 mb-2">Preview Je Leeromgeving</h2>
            <p className="text-gray-600 mb-4">
              Bekijk de gegenereerde activiteiten en geef feedback om ze te verbeteren.
            </p>
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
              <p className="text-blue-800 text-sm">
                💡 <strong>Tip:</strong> Klik op &quot;Verbeter deze activiteit&quot; om specifieke aanpassingen te vragen aan de AI.
              </p>
            </div>
          </div>

          {/* Activities Preview */}
          <div className="space-y-6 mb-8">
            {generation.generatedContent?.map((activity, index) => (
              <PreviewActivity
                key={activity.id}
                activity={activity}
                index={index + 1}
                onFeedback={(feedback) => handleActivityFeedback(activity.id, feedback)}
                isRegenerating={generation.isGenerating}
              />
            ))}
          </div>

          {/* Action Buttons */}
          <div className="flex justify-between items-center pt-6 border-t border-gray-200">
            <button
              onClick={onPrevious}
              className="px-6 py-3 rounded-lg font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 transition-colors"
              disabled={generation.isGenerating}
            >
              ← Terug naar aanpassingen
            </button>

            <div className="flex gap-4">
              <button
                onClick={() => setGeneration(prev => ({ ...prev, generatedContent: [] }))}
                className="px-6 py-3 rounded-lg font-medium text-purple-600 bg-purple-50 hover:bg-purple-100 transition-colors"
                disabled={generation.isGenerating}
              >
                🔄 Volledig opnieuw genereren
              </button>
              
              <button
                onClick={handleFinalApproval}
                className="px-8 py-3 rounded-lg font-medium bg-green-600 text-white hover:bg-green-700 transition-colors disabled:opacity-50"
                disabled={generation.isGenerating}
              >
                {generation.isGenerating ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Finaliseren...
                  </div>
                ) : (
                  <>✅ Goedkeuren & Link Maken</>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (generation.isSuccess) {
    return (
      <div className="bg-white rounded-2xl shadow-xl border border-purple-100 p-8">
        <div className="max-w-4xl mx-auto">
          {/* Success Header */}
          <div className="text-center mb-8">
            <div className="text-6xl mb-4">🎉</div>
            <h2 className="text-2xl font-bold text-green-600 mb-2">Leeromgeving Succesvol Aangemaakt!</h2>
            <p className="text-gray-600 mb-6">
              Je leeromgeving met {generation.generatedActivities} activiteiten is klaar voor gebruik.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {/* Share Section */}
            <div className="bg-green-50 rounded-lg p-6">
              <h3 className="font-medium text-green-800 mb-3 flex items-center">
                <span className="mr-2">🔗</span>
                Deel je leeromgeving:
              </h3>
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <input
                    type="text"
                    value={`${window.location.origin}${generation.shareUrl}`}
                    readOnly
                    className="flex-1 px-3 py-2 border border-green-200 rounded-lg bg-white text-sm"
                  />
                  <button
                    onClick={copyShareUrl}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm"
                  >
                    Kopiëren
                  </button>
                </div>
                
                <div className="flex gap-3">
                  <a
                    href={generation.shareUrl!}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 px-4 py-2 text-center rounded-lg font-medium bg-purple-600 text-white hover:bg-purple-700 transition-colors text-sm"
                  >
                    Bekijk Leeromgeving 👀
                  </a>
                  <button
                    onClick={() => window.location.reload()}
                    className="flex-1 px-4 py-2 text-center rounded-lg font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 transition-colors text-sm"
                  >
                    Nieuwe Maken ✨
                  </button>
                </div>
              </div>
            </div>

            {/* Feedback Section */}
            <div className="bg-purple-50 rounded-lg p-6">
              <h3 className="font-medium text-purple-800 mb-3 flex items-center">
                <span className="mr-2">💭</span>
                Help ons verbeteren:
              </h3>
              <BuilderFeedback 
                onSubmit={handleFeedbackSubmit}
                feedbackState={feedback}
              />
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-2xl shadow-xl border border-purple-100 p-8">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <div className="text-6xl mb-4">📋</div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Overzicht & Genereren</h2>
          <p className="text-gray-600">
            Controleer je instellingen en genereer je leeromgeving met AI
          </p>
        </div>

        {/* Review Summary */}
        <div className="space-y-6 mb-8">
          {/* Content Summary */}
          <div className="bg-gray-50 rounded-lg p-6">
            <h3 className="font-medium text-gray-900 mb-3">📝 Jouw Content</h3>
            <div className="text-sm text-gray-600">
              <p><strong>Type:</strong> {formData.contentType === 'prompt' ? 'Prompt/Tekst' : 'Bestand'}</p>
              {formData.fileName && <p><strong>Bestand:</strong> {formData.fileName}</p>}
              <p><strong>Inhoud:</strong> {formData.sourceContent.slice(0, 150)}...</p>
            </div>
          </div>

          {/* Selected Activities */}
          <div className="bg-gray-50 rounded-lg p-6">
            <h3 className="font-medium text-gray-900 mb-3">🎯 Geselecteerde Activiteiten</h3>
            <div className="grid gap-3">
                             {selectedActivityDetails.map((activity) => (
                 <div key={activity!.id} className="flex items-center gap-3 text-sm">
                   <span className="text-lg">{activity!.icon}</span>
                   <div>
                     <span className="font-medium">{activity!.name}</span>
                     <span className="text-gray-500 ml-2">({activity!.estimatedTime} min)</span>
                   </div>
                 </div>
               ))}
            </div>
          </div>

          {/* Personalization */}
          <div className="bg-gray-50 rounded-lg p-6">
            <h3 className="font-medium text-gray-900 mb-3">🎨 Personalisatie</h3>
            <div className="text-sm text-gray-600 space-y-1">
              <p><strong>Docent:</strong> {formData.customization.teacherName}</p>
              {formData.customization.schoolName && (
                <p><strong>School:</strong> {formData.customization.schoolName}</p>
              )}
              <p><strong>Moeilijkheidsgraad:</strong> {formData.customization.difficulty}</p>
              <div className="flex items-center gap-2">
                <strong>Kleurthema:</strong>
                <div 
                  className="w-4 h-4 rounded border border-gray-300"
                  style={{ backgroundColor: formData.customization.brandColor }}
                />
                <span>{formData.customization.brandColor}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Error Display */}
        {generation.error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <div className="flex items-center gap-2 text-red-700">
              <span className="text-xl">⚠️</span>
              <span className="font-medium">Fout bij genereren:</span>
            </div>
            <p className="text-red-600 mt-1">{generation.error}</p>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex justify-between">
          <button
            type="button"
            className="px-6 py-3 rounded-lg font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 transition-colors disabled:opacity-50"
            onClick={onPrevious}
            disabled={generation.isGenerating}
          >
            ← Vorige stap
          </button>
          
          <button
            type="button"
            className="px-8 py-3 rounded-lg font-medium bg-purple-600 text-white hover:bg-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            onClick={handleGenerate}
            disabled={generation.isGenerating}
          >
            {generation.isGenerating ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Genereren...
              </>
            ) : (
              <>
                <span>🚀</span>
                Leeromgeving Genereren
              </>
            )}
          </button>
        </div>

        {/* Progress Indicator during generation */}
        {generation.isGenerating && (
          <div className="mt-6 bg-purple-50 rounded-lg p-6">
            <div className="text-center">
              <div className="text-2xl mb-2">🤖</div>
              <h4 className="font-medium text-purple-800 mb-2">AI aan het werk...</h4>
              <p className="text-purple-600 text-sm mb-4">
                We genereren je activiteiten op basis van je content. Dit kan een paar seconden duren.
              </p>
              <div className="w-full bg-purple-200 rounded-full h-2">
                <div className="bg-purple-600 h-2 rounded-full animate-pulse" style={{ width: '60%' }} />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

// Builder Feedback Component
interface BuilderFeedbackProps {
  onSubmit: (data: { rating: number; text: string; suggestions: string[] }) => void
  feedbackState: FeedbackState
}

function BuilderFeedback({ onSubmit, feedbackState }: BuilderFeedbackProps) {
  const [rating, setRating] = useState<number>(0)
  const [feedbackText, setFeedbackText] = useState('')
  const [suggestions, setSuggestions] = useState<string[]>([])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (rating === 0) return

    onSubmit({
      rating,
      text: feedbackText,
      suggestions
    })
  }

  const toggleSuggestion = (suggestion: string) => {
    setSuggestions(prev => 
      prev.includes(suggestion) 
        ? prev.filter(s => s !== suggestion)
        : [...prev, suggestion]
    )
  }

  const commonSuggestions = [
    'Meer activiteiten toevoegen',
    'Betere vraagkwaliteit',
    'Moeilijkheidsgraad aanpassen',
    'Visuele verbeteringen',
    'Snellere generatie',
    'Andere activiteittypen'
  ]

  if (feedbackState.isSubmitted) {
    return (
      <div className="text-center py-4">
        <div className="text-3xl mb-2">✅</div>
        <p className="text-purple-700 font-medium">Bedankt voor je feedback!</p>
        <p className="text-purple-600 text-sm">Dit helpt ons de tool te verbeteren.</p>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Star Rating */}
      <div>
        <label className="block text-sm font-medium text-purple-700 mb-2">
          Hoe tevreden ben je met het resultaat?
        </label>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              onClick={() => setRating(star)}
              className={`text-2xl transition-colors ${
                star <= rating ? 'text-yellow-400' : 'text-gray-300 hover:text-yellow-300'
              }`}
            >
              ★
            </button>
          ))}
        </div>
      </div>

      {/* Feedback Text */}
      <div>
        <label className="block text-sm font-medium text-purple-700 mb-2">
          Aanvullende feedback (optioneel)
        </label>
        <textarea
          value={feedbackText}
          onChange={(e) => setFeedbackText(e.target.value)}
          placeholder="Wat ging goed? Wat kan beter?"
          className="w-full px-3 py-2 border border-purple-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm"
          rows={3}
        />
      </div>

      {/* Quick Suggestions */}
      <div>
        <label className="block text-sm font-medium text-purple-700 mb-2">
          Verbeterpunten (meerdere mogelijk)
        </label>
        <div className="flex flex-wrap gap-2">
          {commonSuggestions.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => toggleSuggestion(suggestion)}
              className={`px-3 py-1 rounded-full text-sm transition-colors ${
                suggestions.includes(suggestion)
                  ? 'bg-purple-600 text-white'
                  : 'bg-purple-100 text-purple-700 hover:bg-purple-200'
              }`}
            >
              {suggestion}
            </button>
          ))}
        </div>
      </div>

      {/* Error Display */}
      {feedbackState.error && (
        <div className="text-red-600 text-sm">
          ⚠️ {feedbackState.error}
        </div>
      )}

      {/* Submit Button */}
      <button
        type="submit"
        disabled={rating === 0 || feedbackState.isSubmitting}
        className={`w-full px-4 py-2 rounded-lg font-medium transition-colors ${
          rating === 0 || feedbackState.isSubmitting
            ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
            : 'bg-purple-600 text-white hover:bg-purple-700'
        }`}
      >
        {feedbackState.isSubmitting ? (
          <div className="flex items-center justify-center gap-2">
            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            Versturen...
          </div>
        ) : (
          'Feedback Versturen'
        )}
      </button>
    </form>
  )
}

// Preview Activity Component
interface PreviewActivityProps {
  activity: any
  index: number
  onFeedback: (feedback: string) => void
  isRegenerating: boolean
}

function PreviewActivity({ activity, index, onFeedback, isRegenerating }: PreviewActivityProps) {
  const [showFeedback, setShowFeedback] = useState(false)
  const [feedbackText, setFeedbackText] = useState('')

  const handleSubmitFeedback = () => {
    if (feedbackText.trim()) {
      onFeedback(feedbackText)
      setFeedbackText('')
      setShowFeedback(false)
    }
  }

  return (
    <div className="border border-gray-200 rounded-lg p-6 bg-gray-50">
      {/* Activity Header */}
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-1">
            {index}. {activity.title}
          </h3>
          <p className="text-gray-600 text-sm mb-2">{activity.description}</p>
          <span className="inline-block px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-xs font-medium">
            {activity.type}
          </span>
        </div>
        
        <button
          onClick={() => setShowFeedback(!showFeedback)}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
          disabled={isRegenerating}
        >
          💭 Verbeter deze
        </button>
      </div>

      {/* Activity Content Preview */}
      <div className="bg-white rounded-lg p-4 mb-4">
        <ActivityContentPreview activity={activity} />
      </div>

      {/* Feedback Form */}
      {showFeedback && (
        <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
          <h4 className="font-medium text-blue-900 mb-3">
            Wat wil je verbeteren aan deze activiteit?
          </h4>
          <textarea
            value={feedbackText}
            onChange={(e) => setFeedbackText(e.target.value)}
            placeholder="Bijvoorbeeld: 'Maak de vragen moeilijker', 'Voeg meer voorbeelden toe', 'Gebruik eenvoudigere taal'..."
            className="w-full px-3 py-2 border border-blue-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            rows={3}
          />
          <div className="flex gap-3 mt-3">
            <button
              onClick={handleSubmitFeedback}
              disabled={!feedbackText.trim() || isRegenerating}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 text-sm"
            >
              {isRegenerating ? 'Regenereren...' : 'Verbeteren'}
            </button>
            <button
              onClick={() => setShowFeedback(false)}
              className="px-4 py-2 text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors text-sm"
            >
              Annuleren
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

// Activity Content Preview Component
function ActivityContentPreview({ activity }: { activity: any }) {
  switch (activity.type) {
    case 'theory':
      // Check if this is the new contentblocks format
      const isNewFormat = activity.content?.blocks && typeof activity.content.blocks === 'object';
      
      if (isNewFormat) {
        // Use new content blocks renderer for preview
        return (
          <div className="max-h-96 overflow-y-auto">
            <TheoryContentRenderer 
              theoryContent={activity.content as TheoryContent}
              primaryColor="#7C3AED"
              textColor="black"
            />
          </div>
        );
      }
      
      // Legacy format
      return (
        <div>
          <h5 className="font-medium text-gray-800 mb-2">Theorie inhoud:</h5>
          <p className="text-gray-700 text-sm leading-relaxed">
            {activity.content?.text?.substring(0, 200)}
            {activity.content?.text?.length > 200 && '...'}
          </p>
          {activity.content?.keyPoints && (
            <div className="mt-3">
              <p className="text-sm text-gray-600 font-medium">Belangrijkste punten:</p>
              <ul className="text-sm text-gray-600 mt-1">
                {activity.content.keyPoints.slice(0, 3).map((point: string, index: number) => (
                  <li key={index} className="ml-4">• {point}</li>
                ))}
                {activity.content.keyPoints.length > 3 && (
                  <li className="ml-4 text-gray-500">... en {activity.content.keyPoints.length - 3} meer</li>
                )}
              </ul>
            </div>
          )}
        </div>
      )
      
    case 'quiz':
      return (
        <div>
          <h5 className="font-medium text-gray-800 mb-2">Quiz vragen:</h5>
          {activity.content?.questions?.slice(0, 2).map((q: any, index: number) => (
            <div key={index} className="mb-3 p-3 bg-gray-50 rounded">
              <p className="text-sm font-medium text-gray-800 mb-2">{index + 1}. {q.question}</p>
              <div className="space-y-1">
                {q.options?.map((option: string, optIndex: number) => (
                  <p key={optIndex} className="text-xs text-gray-600 ml-4">
                    {String.fromCharCode(65 + optIndex)}. {option}
                  </p>
                ))}
              </div>
            </div>
          ))}
          {activity.content?.questions?.length > 2 && (
            <p className="text-sm text-gray-500">... en {activity.content.questions.length - 2} meer vragen</p>
          )}
        </div>
      )
      
    case 'flashcards':
      return (
        <div>
          <h5 className="font-medium text-gray-800 mb-2">Flashcards:</h5>
          {activity.content?.cards?.slice(0, 3).map((card: any, index: number) => (
            <div key={index} className="mb-2 p-3 bg-gray-50 rounded">
              <p className="text-sm font-medium text-gray-800">Voorkant: {card.front}</p>
              <p className="text-sm text-gray-600">Achterkant: {card.back}</p>
            </div>
          ))}
          {activity.content?.cards?.length > 3 && (
            <p className="text-sm text-gray-500">... en {activity.content.cards.length - 3} meer kaarten</p>
          )}
        </div>
      )
      
    default:
      return (
        <div>
          <h5 className="font-medium text-gray-800 mb-2">Content:</h5>
          <pre className="text-xs text-gray-600 bg-gray-50 p-2 rounded overflow-auto">
            {JSON.stringify(activity.content, null, 2).substring(0, 300)}...
          </pre>
        </div>
      )
  }
} 