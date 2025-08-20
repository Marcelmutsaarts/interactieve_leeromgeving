'use client'

import { useEffect, useMemo, useState } from 'react'
import type { BuilderFormData, GeneratedActivity } from '../../../types/builder'
import GenerationProgressIndicator from '../progress/GenerationProgressIndicator'

interface QuickAutoGenerateProps {
  formData: BuilderFormData
  onChange: (updates: Partial<BuilderFormData>) => void
  onPrevious: () => void
}

type StepStatus = 'pending' | 'active' | 'completed' | 'error'

interface StepItem {
  id: string
  title: string
  description?: string
  status: StepStatus
  startTime?: number
  endTime?: number
  error?: string
}

export default function QuickAutoGenerate({ formData, onChange, onPrevious }: QuickAutoGenerateProps) {
  console.log('🔥 DEBUG CURSOR: QuickAutoGenerate component render started')
  console.log('🎨 DEBUG QuickAutoGenerate: formData received:', {
    customization: formData.customization,
    primaryColor: formData.customization?.primaryColor,
    textColor: formData.customization?.textColor,
    brandColor: formData.customization?.brandColor
  })
  
  // Progress steps for Quick Mode
  const [steps, setSteps] = useState<StepItem[]>([ 
    { id: 'create_env', title: 'Omgeving aanmaken', description: 'Basis leeromgeving voorbereiden', status: 'pending' },
    { id: 'gen_theory', title: 'Theorie genereren', description: 'Contentblokken maken', status: 'pending' },
    { id: 'gen_flashcards', title: 'Flashcards genereren', description: 'Kernbegrippenkaartjes maken', status: 'pending' },
    { id: 'gen_millionaire', title: 'Miljonairs-quiz genereren', description: '15 oplopende vragen', status: 'pending' },
    { id: 'gen_quiz_grid', title: 'RTTI Quiz Grid genereren', description: 'Niveaus aanmaken', status: 'pending' },
    { id: 'gen_exam', title: 'Examenvragen genereren', description: 'Meerdelige vraag', status: 'pending' }
  ])

  const [environmentId, setEnvironmentId] = useState<string | null>(null)
  const [previewShareUrl, setPreviewShareUrl] = useState<string | null>(null)
  const [finalShareUrl, setFinalShareUrl] = useState<string | null>(null)
  const [generatedActivities, setGeneratedActivities] = useState<GeneratedActivity[]>([])

  // 🎯 FIXED: Use formData.customization directly to prevent double re-renders
  // Get customization from formData with reliable color fallbacks
  const getCustomizationWithFallbacks = () => {
    const baseCustomization = formData.customization || {}
    console.log('🎨 DEBUG QuickAutoGenerate: baseCustomization from formData:', baseCustomization)
    
    // 🔧 FIXED: Always prioritize formData over localStorage
    const getReliableColors = () => {
      // Check if formData has ANY colors (prioritize current session)
      const hasFormDataColors = baseCustomization.primaryColor && baseCustomization.textColor
      
      if (hasFormDataColors) {
        console.log('🎨 DEBUG QuickAutoGenerate: ✅ Using formData colors (session priority)')
        return {
          primaryColor: baseCustomization.primaryColor,
          textColor: baseCustomization.textColor,
          brandColor: baseCustomization.brandColor || baseCustomization.primaryColor
        }
      }
      
      // Only fallback to localStorage if formData is completely empty
      try {
        const storedColors = localStorage.getItem('environment_colors_preview')
        console.log('🎨 DEBUG QuickAutoGenerate: ⚠️ Checking localStorage (formData empty):', storedColors)
        
        if (storedColors) {
          const parsedColors = JSON.parse(storedColors)
          console.log('🎨 DEBUG QuickAutoGenerate: Using localStorage fallback:', parsedColors)
          return {
            primaryColor: parsedColors.primaryColor || '#7C3AED',
            textColor: parsedColors.textColor || 'white',
            brandColor: parsedColors.primaryColor || '#7C3AED'
          }
        }
      } catch (e) {
        console.warn('🎨 DEBUG QuickAutoGenerate: localStorage fallback failed:', e)
      }
      
      // Final defaults
      console.log('🎨 DEBUG QuickAutoGenerate: Using default colors (no formData, no localStorage)')
      return {
        primaryColor: '#7C3AED',
        textColor: 'white',
        brandColor: '#7C3AED'
      }
    }
    
    const reliableColors = getReliableColors()
    const mergedCustomization = {
      ...baseCustomization,
      ...reliableColors
    }
    
    console.log('🎨 DEBUG QuickAutoGenerate: Final merged customization:', mergedCustomization)
    return mergedCustomization
  }

  // Get current customization (no local state to prevent double updates)
  const customization = getCustomizationWithFallbacks()

  // 🔥 DEBUG: Track component re-renders and customization changes
  useEffect(() => {
    console.log('🔥 DEBUG CURSOR: QuickAutoGenerate component rendered/re-rendered')
    console.log('🔥 DEBUG CURSOR: Current customization state:', customization)
    console.log('🔥 DEBUG CURSOR: FormData customization:', formData.customization)
  })

  // 🔥 DEBUG: Track specific field values
  useEffect(() => {
    console.log('🔥 DEBUG CURSOR: welcomeMessage changed to:', customization.welcomeMessage)
  }, [customization.welcomeMessage])

  useEffect(() => {
    console.log('🔥 DEBUG CURSOR: contextInfo changed to:', customization.contextInfo)
  }, [customization.contextInfo])

  const updateStep = (id: string, status: StepStatus, extra?: Partial<StepItem>) => {
    setSteps(prev => prev.map(s => s.id === id ? { ...s, status, ...(status === 'active' ? { startTime: Date.now() } : {}), ...(status === 'completed' ? { endTime: Date.now() } : {}), ...extra } : s))
  }

  const storeEditablePreview = () => {
    try {
      const editable = {
        environmentTitle: customization.environmentTitle || '',
        targetAudience: customization.targetAudience || '',
        teacherName: customization.teacherName || 'Docent',
        schoolName: customization.schoolName || '',
        logoUrl: customization.logoUrl || '',
        welcomeMessage: customization.welcomeMessage || '',
        contextInfo: customization.contextInfo || '',
        // labels & extras preserved if they already exist
        targetAudienceLabel: (customization as any).targetAudienceLabel,
        teacherNameLabel: (customization as any).teacherNameLabel,
        schoolNameLabel: (customization as any).schoolNameLabel,
        welcomeMessageLabel: (customization as any).welcomeMessageLabel,
        contextInfoLabel: (customization as any).contextInfoLabel,
        extraBadge1: (customization as any).extraBadge1,
        extraBadge1Label: (customization as any).extraBadge1Label,
        extraBadge2: (customization as any).extraBadge2,
        extraBadge2Label: (customization as any).extraBadge2Label,
        extraTextBlock1: (customization as any).extraTextBlock1,
        extraTextBlock1Label: (customization as any).extraTextBlock1Label,
        extraTextBlock2: (customization as any).extraTextBlock2,
        extraTextBlock2Label: (customization as any).extraTextBlock2Label,
        extraTextBlock3: (customization as any).extraTextBlock3,
        extraTextBlock3Label: (customization as any).extraTextBlock3Label
      }
      localStorage.setItem('editableData_preview', JSON.stringify(editable))
      const colors = {
        primaryColor: customization.primaryColor || customization.brandColor || '#7C3AED',
        textColor: customization.textColor || 'white'
      }
      localStorage.setItem('environment_colors_preview', JSON.stringify(colors))
    } catch {}
  }

  // Kick off quick generation on mount
  useEffect(() => {
    let cancelled = false
    // Prevent duplicate auto-runs (StrictMode/dev) and concurrent starts
    const inProgressKey = 'quick_autogen_in_progress'
    if (typeof window !== 'undefined') {
      const already = sessionStorage.getItem(inProgressKey)
      if (already === '1') return
      sessionStorage.setItem(inProgressKey, '1')
    }

    const run = async () => {
      try {
        // 1) Create environment
        updateStep('create_env', 'active')
        const createRes = await fetch('/api/create-environment', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ formData })
        })
        const created = await createRes.json()
        if (!createRes.ok || !created.environmentId) {
          throw new Error(created.error || 'Aanmaken omgeving mislukt')
        }
        if (cancelled) return
        setEnvironmentId(created.environmentId)
        setPreviewShareUrl(created.shareUrl || null)
        updateStep('create_env', 'completed')

        // 2) Parallel generation (exclude YouTube) - only selected activities
        const tasks: Array<Promise<any>> = []
        const selected = Array.isArray(formData.selectedActivities) ? formData.selectedActivities : []

        // theory
        if (selected.includes('theory')) tasks.push((async () => {
          updateStep('gen_theory', 'active')
          const theoryConfig = formData.activityConfigs?.theory || {
            selectedContentBlocks: [
              'kernconcept','sleutelbegrippen','praktijkvoorbeeld','uitgewerkt-voorbeeld','analogie','misvattingen'
            ],
            settings: { detailLevel: 3, numberOfExamples: 2 }
          }
          const res = await fetch('/api/generate-theory', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ environmentId: created.environmentId, theoryConfig })
          })
          const data = await res.json()
          if (!res.ok) throw new Error(data.error || 'Theorie generatie mislukt')
          setGeneratedActivities(prev => {
            const newActivities = [...prev, data.activity]
            // 🔄 Sync met parent component voor handleFinalize
            onChange({ generatedActivities: newActivities })
            return newActivities
          })
          updateStep('gen_theory', 'completed')
        })().catch((e) => { updateStep('gen_theory', 'error', { error: String(e?.message || e) }) }))

        // flashcards - ALWAYS use Gemini 2.5 Flash for quick generation
        if (selected.includes('flashcards')) tasks.push((async () => {
          updateStep('gen_flashcards', 'active')
          const flashcardConfig = formData.activityConfigs?.flashcards || { cardCount: 12, enabledModes: ['study','practice','write','match'] }
          const res = await fetch('/api/generate-flashcards', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
              environmentId: created.environmentId, 
              flashcardConfig,
              preferredModel: 'google/gemini-2.5-flash' // 🎯 Force Gemini 2.5 Flash for flashcards in quick generation
            })
          })
          const data = await res.json()
          if (!res.ok) throw new Error(data.error || 'Flashcards generatie mislukt')
          setGeneratedActivities(prev => {
            const newActivities = [...prev, data.activity]
            // 🔄 Sync met parent component voor handleFinalize
            onChange({ generatedActivities: newActivities })
            return newActivities
          })
          updateStep('gen_flashcards', 'completed')
        })().catch((e) => { updateStep('gen_flashcards', 'error', { error: String(e?.message || e) }) }))

        // millionaire quiz: run AFTER theory with longer backoff to reduce concurrency
        if (selected.includes('quiz-millionaire')) tasks.push((async () => {
          try {
            // wacht op theory taak in deze batch
            const theoryTask = tasks.find(p => true) // tasks[0] is theory als aanwezig
            if (theoryTask) { try { await theoryTask } catch {} }
          } catch {}
          await new Promise(r => setTimeout(r, 1000))
          updateStep('gen_millionaire', 'active')
          // Combine source content as explicit fallback for API (mirrors manual button behavior)
          const combinedContentForQuiz = [
            formData.sourceContent?.trim() || '',
            formData.uploadedFileContent?.trim() || ''
          ].filter(Boolean).join('\n\n---\n\n')
          const res = await fetch('/api/generate-millionaire-quiz', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
              environmentId: created.environmentId, 
              preferredModel: 'google/gemini-2.5-flash',
              sourceContent: combinedContentForQuiz
            })
          })
          const data = await res.json()
          if (!res.ok) throw new Error(data.error || 'Miljonairs-quiz generatie mislukt')
          setGeneratedActivities(prev => {
            const newActivities = [...prev, data.activity]
            // 🔄 Sync met parent component voor handleFinalize
            onChange({ generatedActivities: newActivities })
            return newActivities
          })
          updateStep('gen_millionaire', 'completed')
        })().catch((e) => { updateStep('gen_millionaire', 'error', { error: String(e?.message || e) }) }))

        // quiz grid (uitgeschakeld)

        // exam questions (API returns activity but does not store; include in finalContent)
        if (selected.includes('exam-questions')) tasks.push((async () => {
          updateStep('gen_exam', 'active')
          // Use combined content (manual + uploaded file) if available
          const combinedContent = [
            formData.sourceContent?.trim() || '',
            formData.uploadedFileContent?.trim() || ''
          ].filter(Boolean).join('\n\n---\n\n')
          const topic = (formData.title && formData.title.trim()) || combinedContent.slice(0, 60)
          const educationLevel = formData.customization?.educationLevel
          const config = formData.activityConfigs?.['exam-questions'] || { totalQuestions: 6 }
          const res = await fetch('/api/generate-exam', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ topic, config, educationLevel, sourceContent: combinedContent, environmentId: created.environmentId })
          })
          const data = await res.json()
          if (!res.ok || !data.success || !data.activity) throw new Error(data.error || 'Examenvragen generatie mislukt')
          setGeneratedActivities(prev => {
            const newActivities = [...prev, data.activity]
            // 🔄 Sync met parent component voor handleFinalize
            onChange({ generatedActivities: newActivities })
            return newActivities
          })
          updateStep('gen_exam', 'completed')
        })().catch((e) => { updateStep('gen_exam', 'error', { error: String(e?.message || e) }) }))

        // Wait for all tasks
        await Promise.allSettled(tasks)
        if (cancelled) return

        // 3) Klaar met genereren - niet automatisch finaliseren
        // Bewaar overzicht edits zodat de preview ze gebruikt; toon preview link
        storeEditablePreview()

      } catch (e: any) {
        // Markeer de meest recente actieve stap als fout; zo niet, markeer create_env
        setSteps(prev => {
          const active = [...prev].reverse().find(s => s.status === 'active')?.id || 'create_env'
          return prev.map(s => s.id === active ? { ...s, status: 'error', endTime: Date.now(), error: String(e?.message || e) } : s)
        })
      }
    }

    run()
    return () => { 
      cancelled = true 
      try { sessionStorage.removeItem(inProgressKey) } catch {}
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // 🎯 FIXED: Simplified updateCustomization to prevent double re-renders
  const updateCustomization = (updates: Partial<BuilderFormData['customization']>) => {
    console.log('🔥 DEBUG CURSOR: updateCustomization called with updates:', updates)
    console.log('🔥 DEBUG CURSOR: Current customization before update:', customization)
    const next = { ...customization, ...updates }
    console.log('🔥 DEBUG CURSOR: Next customization after merge:', next)
    
    // Track which field is being updated
    const fieldBeingUpdated = Object.keys(updates)[0]
    console.log('🔥 DEBUG CURSOR: Field being updated:', fieldBeingUpdated)
    
    // 🎯 CRITICAL FIX: Only update parent component (no local state)
    // This prevents double re-renders that cause cursor jumping
    console.log('🔥 DEBUG CURSOR: About to call onChange with new customization')
    onChange({ customization: next })
    console.log('🔥 DEBUG CURSOR: onChange called successfully')
    
    // Persist to preview stores so finalize can consume
    try {
      const prev = JSON.parse(localStorage.getItem('editableData_preview') || '{}')
      const merged = {
        ...prev,
        environmentTitle: next.environmentTitle || prev.environmentTitle,
        targetAudience: next.targetAudience || prev.targetAudience,
        teacherName: next.teacherName || prev.teacherName,
        schoolName: next.schoolName || prev.schoolName,
        logoUrl: next.logoUrl || prev.logoUrl,
        welcomeMessage: next.welcomeMessage || prev.welcomeMessage,
        contextInfo: next.contextInfo || prev.contextInfo
      }
      localStorage.setItem('editableData_preview', JSON.stringify(merged))
      
      // 🎨 CRITICAL FIX: Only save colors if user explicitly changed them
      if (updates.primaryColor || updates.textColor || updates.brandColor) {
        // 🚫 NEVER FALLBACK TO DEFAULTS - only save what user actually chose
        const colors = {
          primaryColor: next.primaryColor || next.brandColor, // Remove default fallback
          textColor: next.textColor // Remove default fallback
        }
        
        // Only save if we have valid colors (not undefined)
        if (colors.primaryColor && colors.textColor) {
          console.log('🎨 DEBUG: 🎯 USER CHANGED COLORS - Saving to localStorage:', colors)
          localStorage.setItem('environment_colors_preview', JSON.stringify(colors))
          console.log('🎨 DEBUG: Colors saved successfully')
        } else {
          console.log('🎨 DEBUG: Incomplete color data - not saving to prevent reset')
        }
      } else {
        console.log('🎨 DEBUG: No color changes - localStorage unchanged')
      }
    } catch (e) {
      console.error('🎨 DEBUG: Error saving to localStorage:', e)
    }
  }

  const isGenerating = steps.some(s => s.status === 'active' || s.status === 'pending') && !finalShareUrl

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Left: Progress and actions */}
      <div className="lg:col-span-2">
        <div className="bg-white rounded-2xl shadow-xl border border-purple-100 p-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Automatisch genereren</h2>
          <p className="text-gray-600 mb-6">We bouwen nu je leeractiviteiten. Je kunt rechts de overzichtsgegevens alvast finetunen.</p>

          <GenerationProgressIndicator 
            steps={steps}
            currentStep={Math.max(1, steps.findIndex(s => s.status === 'active') + 1)}
            isVisible={isGenerating}
            title={isGenerating ? '🚀 Generatie bezig…' : finalShareUrl ? '✅ Gereed!' : '⚠️ Fout'}
          />

          {/* Result actions */}
          {finalShareUrl && (
            <div className="mt-6">
              <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4">
                <div className="text-green-800 font-medium">Je leeromgeving is klaar! 🎉</div>
                <div className="text-green-700 text-sm mt-1">Deelbare link is aangemaakt.</div>
              </div>
              <div className="flex flex-wrap gap-3">
                <a href={finalShareUrl} target="_blank" rel="noopener noreferrer" className="px-5 py-3 rounded-lg bg-purple-600 text-white hover:bg-purple-700">Bekijk Leeromgeving</a>
                <button 
                  className="px-5 py-3 rounded-lg bg-gray-100 text-gray-800 hover:bg-gray-200"
                  onClick={() => navigator.clipboard.writeText(`${window.location.origin}${finalShareUrl}`)}
                >Kopieer link</button>
              </div>
            </div>
          )}

          {/* Back button if needed */}
          {!finalShareUrl && (
            <div className="mt-6 flex justify-between">
              <button onClick={onPrevious} className="px-4 py-2 rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200">← Terug</button>
              {previewShareUrl && (
                <a href={previewShareUrl} target="_blank" rel="noopener noreferrer" className="px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700">Preview openen</a>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right: Overview Editor */}
      <div className="lg:col-span-1">
        <div className="bg-white rounded-2xl shadow-xl border border-purple-100 p-6">
          <h3 className="text-xl font-semibold text-purple-900 mb-4">Overzicht aanpassen</h3>

          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-gray-700">Titel</label>
              <input className="mt-1 w-full px-3 py-2 border rounded-lg" value={customization.environmentTitle || ''} onChange={e => updateCustomization({ environmentTitle: e.target.value })} />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Doelgroep</label>
              <input className="mt-1 w-full px-3 py-2 border rounded-lg" value={customization.targetAudience || ''} onChange={e => updateCustomization({ targetAudience: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium text-gray-700">Docent</label>
                <input 
                  className="mt-1 w-full px-3 py-2 border rounded-lg" 
                  value={customization.teacherName || ''} 
                  onChange={e => {
                    console.log('🔥 DEBUG CURSOR DOCENT (WORKING): onChange triggered with value:', e.target.value)
                    console.log('🔥 DEBUG CURSOR DOCENT (WORKING): Selection start:', e.target.selectionStart)
                    updateCustomization({ teacherName: e.target.value })
                  }}
                />
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700">School</label>
                <input 
                  className="mt-1 w-full px-3 py-2 border rounded-lg" 
                  value={customization.schoolName || ''} 
                  onChange={e => {
                    console.log('🔥 DEBUG CURSOR SCHOOL (WORKING): onChange triggered with value:', e.target.value)
                    console.log('🔥 DEBUG CURSOR SCHOOL (WORKING): Selection start:', e.target.selectionStart)
                    updateCustomization({ schoolName: e.target.value })
                  }}
                />
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Welkomtekst</label>
              <textarea 
                rows={2} 
                className="mt-1 w-full px-3 py-2 border rounded-lg" 
                value={customization.welcomeMessage || ''} 
                onChange={e => {
                  console.log('🔥 DEBUG CURSOR WELKOMST: onChange triggered with value:', e.target.value)
                  console.log('🔥 DEBUG CURSOR WELKOMST: Current value before change:', customization.welcomeMessage)
                  console.log('🔥 DEBUG CURSOR WELKOMST: Selection start:', e.target.selectionStart)
                  console.log('🔥 DEBUG CURSOR WELKOMST: Selection end:', e.target.selectionEnd)
                  updateCustomization({ welcomeMessage: e.target.value })
                }}
                onFocus={e => {
                  console.log('🔥 DEBUG CURSOR WELKOMST: onFocus triggered')
                  console.log('🔥 DEBUG CURSOR WELKOMST: Focus selection start:', e.target.selectionStart)
                }}
                onBlur={e => {
                  console.log('🔥 DEBUG CURSOR WELKOMST: onBlur triggered')
                }}
              />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Context</label>
              <textarea 
                rows={2} 
                className="mt-1 w-full px-3 py-2 border rounded-lg" 
                value={customization.contextInfo || ''} 
                onChange={e => {
                  console.log('🔥 DEBUG CURSOR CONTEXT: onChange triggered with value:', e.target.value)
                  console.log('🔥 DEBUG CURSOR CONTEXT: Current value before change:', customization.contextInfo)
                  console.log('🔥 DEBUG CURSOR CONTEXT: Selection start:', e.target.selectionStart)
                  console.log('🔥 DEBUG CURSOR CONTEXT: Selection end:', e.target.selectionEnd)
                  updateCustomization({ contextInfo: e.target.value })
                }}
                onFocus={e => {
                  console.log('🔥 DEBUG CURSOR CONTEXT: onFocus triggered')
                  console.log('🔥 DEBUG CURSOR CONTEXT: Focus selection start:', e.target.selectionStart)
                }}
                onBlur={e => {
                  console.log('🔥 DEBUG CURSOR CONTEXT: onBlur triggered')
                }}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium text-gray-700">Primaire kleur</label>
                <input type="color" className="mt-1 w-full h-10 p-0 border rounded" value={customization.primaryColor || customization.brandColor || '#7C3AED'} onChange={e => updateCustomization({ primaryColor: e.target.value, brandColor: e.target.value })} />
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700">Tekstkleur</label>
                <select className="mt-1 w-full px-3 py-2 border rounded-lg" value={customization.textColor || 'white'} onChange={e => updateCustomization({ textColor: e.target.value })}>
                  <option value="white">Wit</option>
                  <option value="black">Zwart</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}


