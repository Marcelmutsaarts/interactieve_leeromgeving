'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { type BuilderFormData, type TheoryConfig, type ExamQuestionsConfig } from '../../../types/builder'
import { getAllActivities, getActivityById, ActivityDefinition } from '../../../lib/activities/registry'
import { validateActivitySelection, getValidationMessage } from '../../../lib/validation'
import { ChevronRight, Settings, CheckCircle2, Circle, Sliders, FileText, HelpCircle, Target, Puzzle, Gamepad2, ChevronDown, Lock, MessageCircle } from 'lucide-react'

// 🆕 Import nieuwe theorie configuratie component
import TheoryConfigPanel from '../theory/TheoryConfigPanel'
import ExamQuestionsConfigPanel from '../exam/ExamQuestionsConfigPanel'
import AIDocentConfigPanel from '../ai-docent/AIDocentConfigPanel'

interface ActivitySelectorProps {
  formData: BuilderFormData
  onChange: (updates: Partial<BuilderFormData>) => void
  onNext: () => void
  onPrevious: () => void
}

interface ActivityConfig {
  [key: string]: any
}

const activityIcons = {
  'theory': FileText,
  'quiz': Target,
  'quiz-millionaire': Target,
  'flashcards': Settings,
  'practice-questions': HelpCircle,
  'exam-questions': FileText,
  'escape-room': Puzzle,
  'memory-game': Gamepad2,
  'ai-docent': MessageCircle
}

// 🔒 Define which activities are available
const isActivityAvailable = (activityId: string): boolean => {
  // Enable new exam-questions MVP in builder + AI-docent
  return activityId === 'theory' || activityId === 'flashcards' || activityId === 'exam-questions' || activityId === 'ai-docent' || activityId === 'quiz-millionaire'
}

export default function ActivitySelector({ formData, onChange, onNext, onPrevious }: ActivitySelectorProps) {
  const [activeAccordionId, setActiveAccordionId] = useState<string | null>(null)
  const [activityConfigs, setActivityConfigs] = useState<{[key: string]: ActivityConfig}>(
    formData.activityConfigs || {}
  )
  // 🆕 Memory system to remember settings when toggling activities
  const [savedConfigs, setSavedConfigs] = useState<{[key: string]: ActivityConfig}>({})
  const [validationError, setValidationError] = useState<string>('')
  
  // ✅ FIX 1: Scroll to top when component mounts
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])
  
  const allActivities = getAllActivities()
  const selectedActivities = formData.selectedActivities

  // Pure toggle functionality for left panel - only allow available activities
  const toggleActivity = (activityId: string) => {
    // 🔒 Block disabled activities
    if (!isActivityAvailable(activityId)) {
      return // Do nothing for disabled activities
    }
    
    console.log('🎯 ActivitySelector: toggleActivity called for', activityId)
    
    const currentSelection = [...formData.selectedActivities]
    const index = currentSelection.indexOf(activityId)
    
    if (index > -1) {
      // Remove activity
      console.log('❌ Removing activity:', activityId)
      currentSelection.splice(index, 1)
      
      // 💾 Save current config before removing
      if (activityConfigs[activityId]) {
        setSavedConfigs(prev => ({
          ...prev,
          [activityId]: activityConfigs[activityId]
        }))
        console.log('💾 Saved config for', activityId, ':', activityConfigs[activityId])
      }
      
      // Remove from active configs
      const newConfigs = {...activityConfigs}
      delete newConfigs[activityId]
      setActivityConfigs(newConfigs)
      
      // Close accordion if it was open
      if (activeAccordionId === activityId) {
        setActiveAccordionId(null)
      }
      
      // Update selectedActivities when removing
      onChange({ selectedActivities: currentSelection })
    } else {
      // Add activity
      console.log('✅ Adding activity:', activityId)
      currentSelection.push(activityId)
      
      // 🔄 Try to restore saved config, otherwise use default
      const restoredConfig = savedConfigs[activityId] || getDefaultConfig(activityId)
      const newConfigs = {
        ...activityConfigs,
        [activityId]: restoredConfig
      }
      
      if (savedConfigs[activityId]) {
        console.log('🔄 Restored saved config for', activityId, ':', restoredConfig)
      } else {
        console.log('🔧 Using default config for', activityId, ':', restoredConfig)
      }
      
      setActivityConfigs(newConfigs)
      // Automatically open the newly added activity in accordion
      setActiveAccordionId(activityId)
      
      console.log('📤 Calling parent onChange with both selectedActivities and activityConfigs:', {
        selectedActivities: currentSelection,
        activityConfigs: newConfigs
      })
      
      // 🆕 Update both selectedActivities and activityConfigs
      onChange({ 
        selectedActivities: currentSelection,
        activityConfigs: newConfigs
      })
    }
  }

  // Accordion functionality for right panel
  const toggleAccordion = (activityId: string) => {
    if (activeAccordionId === activityId) {
      setActiveAccordionId(null) // Close if already open
    } else {
      setActiveAccordionId(activityId) // Open this one (closes others)
    }
  }

  const getDefaultConfig = (activityId: string): ActivityConfig => {
    switch (activityId) {
      case 'theory':
        // 🎯 Alle 6 contentblokken standaard aangevinkt
        return {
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
        } as TheoryConfig
      case 'quiz':
        return {
          questionCount: 10,
          questionTypes: ['multiple-choice'],
          difficulty: 'medium'
        }
      case 'flashcards':
        return {
          cardCount: 12,
          enabledModes: ['study', 'practice', 'write', 'match'] // 🎯 Alle 4 leermodi standaard aangevinkt
        }
      case 'exam-questions':
        return {
          totalQuestions: 5,
          distribution: { reproduction: 2, application: 2, insight: 1 },
          difficultyPolicy: 'studentSelect',
          allowedDifficulties: ['easy','medium','hard'],
          includeCases: true,
          modes: { practice: true, exam: true, adaptive: true },
          timing: { type: 'total', seconds: 20 * 60 }, // 3) totaal
          examFeedback: 'perQuestion', // per vraag AI docent feedback + sparren
          layout: 'one-page',
          feedbackMode: 'ai',
          showModelAnswers: true,
          shuffle: { questions: true, answers: true }
        } as ExamQuestionsConfig
      case 'ai-docent':
        return {
          answerLength: 'normaal',
          tone: 'vriendelijk',
          includeSource: 'theory-only',
          temperature: 0.4,
          starterPrompts: [
            'Leg de kern in 3 stappen uit',
            'Geef een analogie die hierbij past',
            'Test me met 3 korte vragen'
          ]
        }
      case 'practice-questions':
        return {
          questionCount: 5,
          feedbackType: 'detailed',
          includeModelAnswers: true
        }
      case 'escape-room':
        return {
          puzzleCount: 5,
          storyComplexity: 'medium',
          thematic: true
        }
      case 'memory-game':
        return {
          pairCount: 12,
          matchType: 'term-definition',
          difficulty: 'medium'
        }
      default:
        return {}
    }
  }

  const isSelected = (activityId: string) => formData.selectedActivities.includes(activityId)

  const updateActivityConfig = (activityId: string, updates: Partial<ActivityConfig>) => {
    const currentConfig = activityConfigs[activityId] || {}
    const newConfig = { ...currentConfig, ...updates }
    
    console.log('🔧 ActivitySelector: updateActivityConfig called', {
      activityId,
      updates,
      currentConfig,
      newConfig,
      hasChanged: JSON.stringify(currentConfig) !== JSON.stringify(newConfig)
    })
    
    // 🔧 Only update if there's actually a change
    const hasChanged = JSON.stringify(currentConfig) !== JSON.stringify(newConfig)
    
    if (hasChanged) {
      const newConfigs = {
        ...activityConfigs,
        [activityId]: newConfig
      }
      setActivityConfigs(newConfigs)
      
      console.log('📤 ActivitySelector: Calling parent onChange with:', {
        activityConfigs: newConfigs,
        totalConfigs: Object.keys(newConfigs).length
      })
      
      // 🆕 Sync met parent formData
      onChange({ activityConfigs: newConfigs })
    }
  }

  // Validation logic
  const validation = validateActivitySelection(formData)
  const isValid = validation.isValid

  const handleNext = () => {
    const currentValidation = validateActivitySelection(formData)
    if (!currentValidation.isValid) {
      setValidationError(getValidationMessage(currentValidation))
      return
    }
    
    setValidationError('')
    onNext()
  }

  return (
    <div className="bg-white rounded-2xl shadow-xl border border-purple-100 p-8">
        <div className="max-w-4xl mx-auto">
        
        {/* Header */}
        <div className="text-center mb-10">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">Kies je leeractiviteiten</h2>
          <p className="text-lg text-gray-600 max-w-3xl mx-auto">
            Selecteer links je activiteiten en personaliseer rechts de instellingen.
          </p>
        </div>

        {/* Main Layout: 1/3 - 2/3 */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
          
          {/* Left Side: Activity Toggle List (1/3) */}
          <div className="lg:col-span-1">
            <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-6 sticky top-4 border border-purple-200">
              <h3 className="text-lg font-semibold text-purple-900 mb-4">Beschikbare activiteiten</h3>
              
              <div className="space-y-3">
                {allActivities.map((activity, index) => {
                  const selected = isSelected(activity.id)
                  const available = isActivityAvailable(activity.id)
                  const IconComponent = activityIcons[activity.id as keyof typeof activityIcons] || Settings
                  
                  return (
                    <motion.div
                      key={activity.id}
                      className={`relative ${available ? 'group' : ''}`}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ 
                        duration: 0.5, 
                        delay: index * 0.05,
                        type: "spring",
                        stiffness: 100
                      }}
                    >
                      {/* Hover tooltip for disabled activities */}
                      {!available && (
                        <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-4 py-3 bg-gray-900 text-white text-sm font-semibold rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-50 whitespace-nowrap shadow-xl">
                          🔒 Nog niet beschikbaar
                          <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-6 border-r-6 border-t-6 border-transparent border-t-gray-900"></div>
                        </div>
                      )}
                      
                      {/* Disabled overlay */}
                      {!available && (
                        <div className="absolute inset-0 bg-gray-400 bg-opacity-20 rounded-xl flex items-center justify-center pointer-events-none z-10">
                          <div className="bg-gray-600 bg-opacity-90 rounded-full p-3 shadow-lg">
                            <Lock className="w-8 h-8 text-white" />
                          </div>
                        </div>
                      )}
                      
                      <motion.button
                        type="button"
                        className={`w-full text-left p-4 rounded-xl border-2 transition-all duration-500 ${
                          !available 
                            ? 'border-gray-300 bg-gray-200 cursor-not-allowed opacity-50 hover:border-gray-300 hover:bg-gray-200 hover:opacity-50'
                            : selected
                            ? 'border-purple-500 bg-gradient-to-br from-purple-50 to-purple-100 shadow-lg shadow-purple-500/20 focus:ring-4 focus:ring-purple-500/20 focus:ring-offset-2 group'
                            : 'border-gray-200 hover:border-purple-300 hover:bg-white hover:shadow-lg hover:shadow-purple-500/5 focus:ring-4 focus:ring-purple-500/20 focus:ring-offset-2 group'
                        }`}
                        onClick={() => toggleActivity(activity.id)}
                        disabled={!available}
                        whileHover={available ? { 
                          scale: 1.02,
                          y: -1,
                          transition: { duration: 0.2 }
                        } : {}}
                        whileTap={available ? { scale: 0.98 } : {}}
                        style={{
                          pointerEvents: !available ? 'none' : 'auto'
                        }}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center flex-1 min-w-0">
                              <motion.div 
                                className={`p-3 rounded-xl mr-4 transition-all duration-300 flex-shrink-0 ${
                                  !available
                                    ? 'bg-gradient-to-br from-gray-300 to-gray-400 opacity-60'
                                    : selected 
                                    ? 'bg-gradient-to-br from-purple-200 to-purple-300 shadow-md' 
                                    : 'bg-gradient-to-br from-gray-200 to-gray-300 group-hover:from-purple-100 group-hover:to-purple-200'
                                }`}
                                animate={selected && available ? { 
                                  scale: [1, 1.05, 1],
                                  transition: { 
                                    duration: 2,
                                    repeat: Infinity,
                                    repeatType: "reverse"
                                  }
                                } : {}}
                              >
                                <IconComponent className={`w-5 h-5 transition-all duration-300 ${
                                  !available 
                                    ? 'text-gray-500 opacity-60'
                                    : selected 
                                    ? 'text-purple-800' 
                                    : 'text-gray-600 group-hover:text-purple-700'
                                }`} />
                              </motion.div>
                              <div className="flex-1 min-w-0">
                                <h4 className={`font-semibold transition-colors duration-300 break-words leading-tight ${
                                  !available
                                    ? 'text-gray-500'
                                    : selected 
                                    ? 'text-purple-900' 
                                    : 'text-gray-900 group-hover:text-purple-800'
                                }`}>
                                  {activity.name}
                                </h4>
                              </div>
                            </div>
                            
                            <motion.div 
                              className="flex items-center"
                              animate={selected && available ? { 
                                scale: [1, 1.1, 1],
                                transition: { 
                                  duration: 1.5,
                                  repeat: Infinity,
                                  repeatType: "reverse"
                                }
                              } : {}}
                            >
                              {!available ? (
                                <div className="relative">
                                  <Circle className="w-5 h-5 text-gray-400" />
                                  <Lock className="w-3 h-3 text-gray-600 absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2" />
                                </div>
                              ) : selected ? (
                                <CheckCircle2 className="w-6 h-6 text-green-500" />
                              ) : (
                                <Circle className="w-5 h-5 text-gray-400 group-hover:text-purple-400 transition-colors duration-300" />
                              )}
                            </motion.div>
                          </div>
                        </motion.button>
                      </motion.div>
                    )
                  })}
              </div>
            </div>
          </div>

          {/* Right Side: Selected Activities Accordion (2/3) */}
          <div className="lg:col-span-2">
            {selectedActivities.length === 0 ? (
              <motion.div 
                className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-2xl p-12 border-2 border-dashed border-purple-300 text-center"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5, type: "spring", stiffness: 100 }}
              >
                <motion.div
                  animate={{ 
                    rotate: [0, -10, 10, -10, 0],
                    scale: [1, 1.1, 1]
                  }}
                  transition={{ 
                    duration: 4,
                    repeat: Infinity,
                    repeatType: "reverse"
                  }}
                  className="inline-block"
                >
                  <Sliders className="w-16 h-16 text-purple-400 mx-auto mb-4" />
                </motion.div>
                <motion.h3 
                  className="text-xl font-semibold text-purple-600 mb-2"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2, duration: 0.4 }}
                >
                  Geen activiteiten geselecteerd
                </motion.h3>
                <motion.p 
                  className="text-purple-500"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3, duration: 0.4 }}
                >
                  Selecteer links activiteiten om ze hier te configureren
                </motion.p>
              </motion.div>
            ) : (
              <motion.div 
                className="space-y-4"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.3 }}
              >
                <motion.h3 
                  className="text-lg font-semibold text-gray-900 mb-4"
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: 0.1 }}
                >
                  Geselecteerde activiteiten ({selectedActivities.length})
                </motion.h3>
                
                {selectedActivities
                  .slice()
                  .sort((a, b) => {
                    const indexA = allActivities.findIndex(activity => activity.id === a)
                    const indexB = allActivities.findIndex(activity => activity.id === b)
                    return indexA - indexB
                  })
                  .map((activityId, index) => {
                  const activity = getActivityById(activityId)
                  const isOpen = activeAccordionId === activityId
                  const IconComponent = activityIcons[activityId as keyof typeof activityIcons] || Settings
                  
                  if (!activity) return null
                  
                  return (
                    <motion.div 
                      key={activityId} 
                      className="border border-purple-200/60 rounded-2xl overflow-hidden shadow-sm hover:shadow-xl hover:shadow-purple-500/10 transition-all duration-500 group"
                      initial={{ opacity: 0, y: 20, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ 
                        duration: 0.5, 
                        delay: index * 0.1,
                        type: "spring",
                        stiffness: 100,
                        damping: 15
                      }}
                      whileHover={{ 
                        y: -2,
                        transition: { duration: 0.2 }
                      }}
                    >
                      {/* Accordion Header */}
                      <motion.button
                        type="button"
                        className="w-full p-6 bg-gradient-to-br from-purple-50 via-purple-50 to-indigo-100 hover:from-purple-100 hover:via-purple-100 hover:to-indigo-150 transition-all duration-300 text-left group/button focus:outline-none focus:ring-4 focus:ring-purple-500/20 focus:ring-offset-2"
                        onClick={() => toggleAccordion(activityId)}
                        whileHover={{ scale: 1.005 }}
                        whileTap={{ scale: 0.995 }}
                        animate={isOpen ? { backgroundColor: "rgb(237, 233, 254)" } : {}}
                        transition={{ duration: 0.3 }}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center">
                            <div className="p-3 bg-gradient-to-br from-purple-200 to-purple-300 rounded-xl mr-5 shadow-sm group-hover:shadow-md transition-all duration-300">
                              <IconComponent className="w-6 h-6 text-purple-800" />
                            </div>
                            <div className="flex-1">
                              <div className="flex items-center gap-3 mb-2">
                                <h4 className="text-lg font-bold text-purple-900">{activity.name}</h4>
                                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800 border border-green-200">
                                  ✓ Geconfigureerd
                                </span>
                              </div>
                              <p className="text-purple-700 text-sm font-medium">{activity.description}</p>
                            </div>
                          </div>
                          <div className="flex items-center">
                            <motion.div
                              animate={{ 
                                rotate: isOpen ? 180 : 0,
                                scale: isOpen ? 1.1 : 1
                              }}
                              transition={{ duration: 0.3, type: "spring", stiffness: 200 }}
                            >
                              <ChevronDown className="w-6 h-6 text-purple-600 group-hover/button:text-purple-800 transition-colors duration-300" />
                            </motion.div>
                          </div>
                                                  </div>
                        </motion.button>
                      
                      {/* Accordion Content */}
                      <AnimatePresence>
                        {isOpen && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.3, ease: 'easeInOut' }}
                            className="overflow-hidden"
                          >
                            <motion.div 
                              className="p-6 bg-white border-t border-purple-100"
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              transition={{ delay: 0.1, duration: 0.3 }}
                            >
                              <ActivityConfigPanel
                                activity={activity}
                                config={activityConfigs[activityId] || {}}
                                onConfigChange={(updates) => updateActivityConfig(activityId, updates)}
                              />
                            </motion.div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.div>
                  )
                })}
              </motion.div>
            )}
          </div>
        </div>

        {/* Validation Error */}
        {validationError && (
          <div className="mb-6 p-6 bg-gradient-to-r from-red-50 to-rose-50 border-l-4 border-red-400 rounded-lg">
            <div className="flex items-start gap-3">
              <svg className="w-6 h-6 text-red-500 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
              <div>
                <h4 className="font-semibold text-red-800 mb-1">Controleer je selectie</h4>
                <p className="text-red-700 whitespace-pre-line">{validationError}</p>
              </div>
            </div>
          </div>
        )}

        {/* Navigation */}
        <motion.div 
          className="flex justify-between"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6, duration: 0.5 }}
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
          
          <motion.button
            type="button"
            className={`px-8 py-4 rounded-xl font-semibold text-lg transition-all duration-300 focus:outline-none ${
              isValid
                ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white hover:from-purple-700 hover:to-indigo-700 shadow-lg hover:shadow-xl focus:ring-4 focus:ring-purple-500/50'
                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
            }`}
            onClick={handleNext}
            disabled={!isValid}
            whileHover={isValid ? { 
              scale: 1.02,
              y: -2,
              transition: { duration: 0.2 }
            } : {}}
            whileTap={isValid ? { scale: 0.98 } : {}}
            animate={isValid ? {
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
            Verder naar personalisatie →
          </motion.button>
        </motion.div>
      </div>
    </div>
  )
}

// Configuration Panel Component
interface ActivityConfigPanelProps {
  activity: ActivityDefinition
  config: ActivityConfig
  onConfigChange: (updates: Partial<ActivityConfig>) => void
}

function ActivityConfigPanel({ activity, config, onConfigChange }: ActivityConfigPanelProps) {
  const IconComponent = activityIcons[activity.id as keyof typeof activityIcons] || Settings

  const renderConfigOptions = () => {
    switch (activity.id) {
      case 'theory':
        // 🆕 Nieuwe contentblokken-gebaseerde theorie configuratie
        return (
          <TheoryConfigPanel
            config={config as TheoryConfig}
            onChange={(updatedConfig) => onConfigChange(updatedConfig)}
            isOpen={true}
            onToggle={() => {}} // Altijd open in deze context
          />
        )

      case 'quiz-millionaire':
        return (
          <div className="space-y-8">
            {/* Fixed question count: 15 */}
            <div className="bg-gradient-to-br from-purple-25 to-indigo-25 p-6 rounded-xl border border-purple-100">
              <div className="text-base font-bold text-purple-900 mb-2">Aantal vragen</div>
              <div className="text-purple-800">Altijd 15 vragen, oplopend in moeilijkheid.</div>
            </div>

            {/* Difficulty */}
            <div className="bg-gradient-to-br from-purple-25 to-indigo-25 p-6 rounded-xl border border-purple-100">
              <label className="block text-base font-bold text-purple-900 mb-5">
                Moeilijkheidsgraad
              </label>
              <div className="grid grid-cols-3 gap-4">
                {['easy', 'medium', 'hard'].map((level) => (
                  <button
                    key={level}
                    type="button"
                    className={`p-4 rounded-xl border-2 transition-all duration-300 font-semibold ${
                      config.difficulty === level
                        ? 'border-purple-500 bg-gradient-to-br from-purple-500 to-purple-600 text-white shadow-lg transform scale-105'
                        : 'border-purple-200 bg-white hover:border-purple-400 hover:bg-purple-50 text-purple-700 hover:shadow-md hover:scale-102'
                    }`}
                    onClick={() => onConfigChange({ difficulty: level, questionCount: 15 })}
                  >
                    <div className="text-center">
                      <div className="text-base">
                        {level === 'easy' ? '🟢 Makkelijk' : level === 'medium' ? '🟡 Gemiddeld' : '🔴 Moeilijk'}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )

      case 'flashcards':
        return (
          <div className="space-y-8">
            {/* Card Count */}
            <div className="bg-gradient-to-br from-purple-25 to-indigo-25 p-6 rounded-xl border border-purple-100">
              <label className="block text-base font-bold text-purple-900 mb-4">
                Aantal kaarten: <span className="text-purple-600 bg-purple-100 px-3 py-1 rounded-full text-sm">{config.cardCount || 12}</span>
              </label>
              <div className="relative">
                <input
                  type="range"
                  min="8"
                  max="25"
                  step="1"
                  value={config.cardCount || 12}
                  onChange={(e) => onConfigChange({ cardCount: parseInt(e.target.value) })}
                  className="w-full h-3 bg-gradient-to-r from-purple-200 to-indigo-200 rounded-lg appearance-none cursor-pointer slider-thumb"
                  style={{
                    background: `linear-gradient(to right, rgb(147, 51, 234) 0%, rgb(147, 51, 234) ${((config.cardCount || 12) - 8) * 5.88}%, rgb(196, 181, 253) ${((config.cardCount || 12) - 8) * 5.88}%, rgb(196, 181, 253) 100%)`
                  }}
                />
              </div>
              <div className="flex justify-between text-sm font-medium text-purple-700 mt-3">
                <span className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-purple-400 rounded-full"></div>
                  Beknopt (8)
                </span>
                <span className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-indigo-400 rounded-full"></div>
                  Uitgebreid (25)
                </span>
              </div>
            </div>

            {/* Vijf Leermodi */}
            <div className="bg-gradient-to-br from-purple-25 to-indigo-25 p-6 rounded-xl border border-purple-100">
              <label className="block text-base font-bold text-purple-900 mb-5">
                Beschikbare leermodi (selecteer minimaal 2)
              </label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  { 
                    key: 'study', 
                    label: '📖 Leermodus', 
                    desc: 'Vrij door kaarten bladeren en verkennen',
                    category: 'basis'
                  },
                  { 
                    key: 'practice', 
                    label: '🎯 Oefenmodus', 
                    desc: 'Begrip zien → definitie raden',
                    category: 'basis'
                  },

                  { 
                    key: 'write', 
                    label: '✍️ Schrijfmodus', 
                    desc: 'Type het antwoord zelf uit',
                    category: 'uitdaging'
                  },
                  { 
                    key: 'match', 
                    label: '🎮 Matchmodus', 
                    desc: 'Drag & drop spel met begrippen',
                    category: 'spel'
                  }
                ].map((mode) => {
                  const isSelected = (config.enabledModes || []).includes(mode.key);
                  return (
                  <button
                      key={mode.key}
                    type="button"
                      className={`p-6 rounded-2xl border-2 text-left transition-all duration-300 shadow-sm ${
                        isSelected
                          ? 'border-purple-400 bg-gradient-to-br from-purple-500 to-purple-600 text-white shadow-xl transform scale-105 ring-4 ring-purple-200'
                          : 'border-purple-100 bg-gradient-to-br from-white to-purple-25 hover:border-purple-300 hover:shadow-lg hover:scale-102 hover:from-purple-25 hover:to-purple-50'
                    }`}
                      onClick={() => {
                        const currentModes = config.enabledModes || [];
                        const newModes = isSelected 
                          ? currentModes.filter((m: string) => m !== mode.key)
                          : [...currentModes, mode.key];
                        onConfigChange({ enabledModes: newModes });
                      }}
                  >
                      <div className={`font-bold text-lg mb-2 ${
                        isSelected ? 'text-white' : 'text-purple-900'
                    }`}>
                        {mode.label}
                    </div>
                      <div className={`text-sm leading-relaxed mb-3 ${
                        isSelected ? 'text-purple-50' : 'text-purple-700'
                    }`}>
                        {mode.desc}
                    </div>

                  </button>
                  );
                })}
              </div>

            </div>
          </div>
        )

      case 'exam-questions':
        return (
          <ExamQuestionsConfigPanel
            config={config as any}
            onChange={(updated) => onConfigChange(updated)}
          />
        )
      case 'ai-docent':
        return (
          <AIDocentConfigPanel
            // @ts-expect-error narrow later
            config={config as any}
            onChange={(updated) => onConfigChange(updated)}
          />
        )

      default:
        return (
          <div className="text-center py-8">
            <Settings className="w-12 h-12 text-purple-400 mx-auto mb-4" />
            <h4 className="text-lg font-semibold text-purple-800 mb-2">
              Configuratie opties komen binnenkort
            </h4>
            <p className="text-purple-600">
              De personalisatie-opties voor {activity.name} worden nog uitgewerkt.
            </p>
          </div>
        )
    }
  }

  return (
    <div>
      {/* Configuration Options */}
      {renderConfigOptions()}
    </div>
  )
} 