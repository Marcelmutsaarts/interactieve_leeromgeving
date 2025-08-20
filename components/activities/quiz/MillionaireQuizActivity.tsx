'use client'

import React, { useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { CheckCircle, XCircle, RotateCcw, ArrowRight, Star } from 'lucide-react'
import type { MillionaireQuizContent, MillionaireQuestion, MillionaireLifelinesConfig } from '../../../types/builder'
import { useAudioFeedback } from '../../../lib/audio'
import GenerateNewQuizButton from './components/GenerateNewQuizButton'

interface MillionaireQuizActivityProps {
  activity: {
    id: string
    type: 'quiz-millionaire'
    title: string
    description?: string
    content: MillionaireQuizContent
  }
  primaryColor?: string
  secondaryColor?: string
  textColor?: 'white' | 'black' | string
  onComplete?: (result: { reachedQuestion: number; wonAmount: number; usedLifelines: string[] }) => void
  // Optioneel: nodig om nieuwe quiz te kunnen genereren
  environmentId?: string
  sourceContent?: string
}

const DEFAULT_MONEY_TREE: number[] = [
  100, 200, 300, 500, 1000,
  2000, 4000, 8000, 16000, 32000,
  64000, 125000, 250000, 500000, 1000000
]

export default function MillionaireQuizActivity({ activity, primaryColor = '#7C3AED', textColor = 'white', onComplete, environmentId, sourceContent }: MillionaireQuizActivityProps) {
  const { playSuccess, playError, playVictory, playFailure, playStart } = useAudioFeedback()

  const quiz = activity.content
  
  // 🔄 LOCAL STATE: Use local state for quiz data so we can update it when generating new quiz
  const [questions, setQuestions] = useState<MillionaireQuestion[]>(quiz.questions || [])
  const [moneyTree, setMoneyTree] = useState(quiz.moneyTree && quiz.moneyTree.length === 15 ? quiz.moneyTree : DEFAULT_MONEY_TREE)
  const [guaranteed, setGuaranteed] = useState(quiz.guaranteedCheckpoints && quiz.guaranteedCheckpoints.length ? quiz.guaranteedCheckpoints : [5, 10])
  const [lifelines, setLifelines] = useState<MillionaireLifelinesConfig>(quiz.lifelines || { fiftyFifty: true, checkAnswer: true })

  const [index, setIndex] = useState(0)
  const [selected, setSelected] = useState<string | null>(null)
  const [locked, setLocked] = useState(false)
  const [eliminated, setEliminated] = useState<string[]>([])
  const [used, setUsed] = useState<string[]>([])
  const [checkMessage, setCheckMessage] = useState<string | null>(null)
  const [finished, setFinished] = useState<{ won: number; reached: number } | null>(null)
  const TIME_PER_QUESTION = 120 // seconds
  const [secondsLeft, setSecondsLeft] = useState(TIME_PER_QUESTION)
  const [feedbackOpen, setFeedbackOpen] = useState(false)
  const [wasCorrect, setWasCorrect] = useState<boolean | null>(null)
  // No confirm overlay (requested)
  const [hasStarted, setHasStarted] = useState(false)
  const [hasSaved, setHasSaved] = useState(false)
  const [stateLoaded, setStateLoaded] = useState(false)

  // 🔒 Persistent progress (per environment/activity)
  const envKey = environmentId || (activity as any).environmentId || (activity as any).shareUrl || activity.id
  const storageKey = `millionaire_state_${envKey}`
  
  // Debug storage key on component mount
  React.useEffect(() => {
    console.log('🔑 Millionaire storage key:', { 
      storageKey, 
      envKey, 
      environmentId, 
      activityId: activity.id,
      activityEnvId: (activity as any).environmentId,
      activityShareUrl: (activity as any).shareUrl 
    })
  }, [storageKey, envKey, environmentId, activity.id])
  const [selectedByIndex, setSelectedByIndex] = useState<Record<number, string | null>>({})
  const [eliminatedByIndex, setEliminatedByIndex] = useState<Record<number, string[]>>({})
  const [secondsLeftByIndex, setSecondsLeftByIndex] = useState<Record<number, number>>({})

  const current = questions[index]
  const reachedAmount = moneyTree[Math.max(0, index - 1)] || 0
  const isGuaranteed = (qIdx: number) => guaranteed.includes(qIdx)
  const lastGuaranteedAmount = useMemo(() => {
    // vraagindex is 1-based voor checkpoints
    const reachedQ = Math.max(0, index)
    const checkpointsPassed = guaranteed.filter(c => c <= reachedQ)
    if (checkpointsPassed.length === 0) return 0
    const highest = checkpointsPassed[checkpointsPassed.length - 1]
    return moneyTree[highest - 1]
  }, [index, guaranteed, moneyTree])

  const canUseFifty = lifelines.fiftyFifty && !used.includes('fifty') && !locked
  const canUseCheck = lifelines.checkAnswer && !used.includes('check') && !locked

  // 🔄 SYNC LOCAL STATE: Update local state when activity prop changes (but don't reset progress)
  React.useEffect(() => {
    const newQuiz = activity.content
    setQuestions(newQuiz.questions || [])
    setMoneyTree(newQuiz.moneyTree && newQuiz.moneyTree.length === 15 ? newQuiz.moneyTree : DEFAULT_MONEY_TREE)
    setGuaranteed(newQuiz.guaranteedCheckpoints && newQuiz.guaranteedCheckpoints.length ? newQuiz.guaranteedCheckpoints : [5, 10])
    setLifelines(newQuiz.lifelines || { fiftyFifty: true, checkAnswer: true })
    
    // Only reset state loading flag to allow fresh state loading with new questions
    setStateLoaded(false)
  }, [activity])

  // 🔧 ROBUST ANSWER VALIDATION - works with both letter-based and full-text answers
  const isAnswerCorrect = (userAnswer: string, correctAnswer: string, options: string[]): boolean => {
    // Direct match (ideal case)
    if (userAnswer === correctAnswer) {
      console.log('✅ Direct match:', { userAnswer, correctAnswer })
      return true
    }
    
    // If correctAnswer is a letter (A, B, C, D), convert to actual option text
    if (['A', 'B', 'C', 'D'].includes(correctAnswer)) {
      const letterIndex = correctAnswer.charCodeAt(0) - 65 // A=0, B=1, C=2, D=3
      const actualCorrectAnswer = options[letterIndex]
      console.log('🔄 Letter-based correctAnswer detected:', { correctAnswer, actualCorrectAnswer, userAnswer })
      return userAnswer === actualCorrectAnswer
    }
    
    // If userAnswer is a letter, convert to actual option text
    if (['A', 'B', 'C', 'D'].includes(userAnswer)) {
      const letterIndex = userAnswer.charCodeAt(0) - 65
      const actualUserAnswer = options[letterIndex]
      console.log('🔄 Letter-based userAnswer detected:', { userAnswer, actualUserAnswer, correctAnswer })
      return actualUserAnswer === correctAnswer
    }
    
    // Case-insensitive comparison as fallback
    const match = userAnswer.toLowerCase().trim() === correctAnswer.toLowerCase().trim()
    console.log('🔍 Case-insensitive comparison:', { userAnswer, correctAnswer, match })
    return match
  }

  const applyFifty = () => {
    if (!current) return
    const wrong = current.options.filter(o => !isAnswerCorrect(o, current.correctAnswer, current.options))
    const toRemove = wrong.slice(0, 2)
    setEliminated(toRemove)
    setUsed(prev => [...prev, 'fifty'])
    setEliminatedByIndex(prev => ({ ...prev, [index]: toRemove }))
  }

  const startCheck = (opt: string) => {
    if (!current) return
    const ok = isAnswerCorrect(opt, current.correctAnswer, current.options)
    console.log('🔍 CHECK LIFELINE:', { selectedOption: opt, correctAnswer: current.correctAnswer, isCorrect: ok, options: current.options })
    setCheckMessage(ok ? '✅ Dit antwoord is correct.' : '❌ Dit antwoord is niet correct.')
    setUsed(prev => [...prev, 'check'])
    if (ok) playSuccess(); else playError()
  }

  const lockIn = () => {
    if (!current || !selected || locked) return
    setLocked(true)
    const ok = isAnswerCorrect(selected, current.correctAnswer, current.options)
    console.log('🔒 LOCK IN ANSWER:', { selectedAnswer: selected, correctAnswer: current.correctAnswer, isCorrect: ok, options: current.options })
    if (ok) playSuccess(); else playError()
    setWasCorrect(ok)
    setFeedbackOpen(true)
  }

  const proceedAfterFeedback = () => {
    if (!current) return
    if (wasCorrect) {
      const next = index + 1
      if (next >= questions.length) {
        playVictory()
        setFinished({ won: moneyTree[moneyTree.length - 1], reached: next })
        onComplete?.({ reachedQuestion: next, wonAmount: moneyTree[moneyTree.length - 1], usedLifelines: used })
      } else {
        setIndex(next)
        setSelected(null)
        setLocked(false)
        setEliminated([])
        setCheckMessage(null)
        setSecondsLeft(TIME_PER_QUESTION)
        setFeedbackOpen(false)
        setWasCorrect(null)
      }
    } else {
      // Onjuist: toon eindscherm na feedback
      playFailure()
      const won = lastGuaranteedAmount || 0
      setFinished({ won, reached: index })
      onComplete?.({ reachedQuestion: index, wonAmount: won, usedLifelines: used })
    }
  }

  // ⏱️ Timer: reset bij nieuwe vraag en telt af; bij 0 => fout (tijd voorbij)
  // 🔄 Load persisted state on mount and when questions change
  React.useEffect(() => {
    if (!questions.length || stateLoaded) return // Wait for questions and only load once
    
    try {
      const raw = localStorage.getItem(storageKey)
      console.log('🔍 Loading millionaire state:', { storageKey, raw: !!raw, questionsLength: questions.length })
      
      if (raw) {
        const s = JSON.parse(raw)
        console.log('📂 Parsed state:', s)
        
        // Restore all state at once
        if (typeof s.index === 'number' && s.index >= 0 && s.index < questions.length) {
          setIndex(s.index)
          console.log('✅ Restored index:', s.index)
        }
        if (Array.isArray(s.used)) setUsed(s.used)
        if (s.selectedByIndex && typeof s.selectedByIndex === 'object') setSelectedByIndex(s.selectedByIndex)
        if (s.eliminatedByIndex && typeof s.eliminatedByIndex === 'object') setEliminatedByIndex(s.eliminatedByIndex)
        if (s.secondsLeftByIndex && typeof s.secondsLeftByIndex === 'object') setSecondsLeftByIndex(s.secondsLeftByIndex)
        setHasSaved(true)
        console.log('✅ State loaded successfully')
      } else {
        console.log('ℹ️ No saved state found')
      }
      
      setStateLoaded(true) // Mark as loaded to prevent re-loading
    } catch (error) {
      console.error('❌ Error loading state:', error)
      setStateLoaded(true) // Still mark as loaded to prevent infinite attempts
    }
  }, [storageKey, questions.length, stateLoaded])

  // 🔁 Sync question-local state when index changes
  React.useEffect(() => {
    setLocked(false)
    setSelected(selectedByIndex[index] ?? null)
    setEliminated(eliminatedByIndex[index] ?? [])
    setCheckMessage(null)
    setFeedbackOpen(false)
    setWasCorrect(null)
    setSecondsLeft(secondsLeftByIndex[index] ?? TIME_PER_QUESTION)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index])

  React.useEffect(() => {
    if (finished) return
    if (!hasStarted || locked || feedbackOpen) return // pauzeer timer vóór start en tijdens feedback
    const id = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          clearInterval(id)
          // tijd op → fout
          playFailure()
          const won = lastGuaranteedAmount || 0
          setFinished({ won, reached: index })
          onComplete?.({ reachedQuestion: index, wonAmount: won, usedLifelines: used })
          return 0
        }
        const nextVal = s - 1
        setSecondsLeftByIndex(prev => ({ ...prev, [index]: nextVal }))
        return nextVal
      })
    }, 1000)
    return () => clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, locked, finished, feedbackOpen, hasStarted])

  // Persist selection changes
  React.useEffect(() => {
    if (selected != null) {
      setSelectedByIndex(prev => ({ ...prev, [index]: selected }))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected])

  // Save to localStorage (only after state has been loaded to prevent overwriting loaded state)
  React.useEffect(() => {
    if (!questions.length || !stateLoaded) return // Don't save if questions aren't loaded or state hasn't been loaded yet
    
    try {
      const state = {
        index,
        used,
        selectedByIndex,
        eliminatedByIndex,
        secondsLeftByIndex
      }
      localStorage.setItem(storageKey, JSON.stringify(state))
      console.log('💾 Saved millionaire state:', { storageKey, index, state })
    } catch (error) {
      console.error('❌ Error saving state:', error)
    }
  }, [storageKey, index, used, selectedByIndex, eliminatedByIndex, secondsLeftByIndex, questions.length, stateLoaded])

  const formatTime = (total: number) => {
    const m = Math.floor(total / 60).toString().padStart(2, '0')
    const s = (total % 60).toString().padStart(2, '0')
    return `${m}:${s}`
  }

  if (!current || finished) {
    const won = finished?.won ?? 0
    return (
      <div className="max-w-3xl mx-auto p-6 text-center">
        <div className="mb-4">
          {won > 0 ? (
            <CheckCircle className="w-16 h-16 mx-auto text-green-600" />
          ) : (
            <XCircle className="w-16 h-16 mx-auto text-red-600" />
          )}
        </div>
        <h2 className="text-2xl font-bold mb-2" style={{ color: textColor }}>Einde van het spel</h2>
        <p className="mb-6" style={{ color: textColor }}>Gewonnen bedrag: € {won.toLocaleString('nl-NL')}</p>
        <div className="flex items-center justify-center gap-3 flex-wrap">
          <button
            onClick={() => { 
              // Reset all state for replay
              setIndex(0)
              setSelected(null)
              setLocked(false)
              setEliminated([])
              setUsed([])
              setCheckMessage(null)
              setFinished(null)
              setHasSaved(false)
              setSelectedByIndex({})
              setEliminatedByIndex({})
              setSecondsLeftByIndex({})
              setFeedbackOpen(false)
              setWasCorrect(null)
              setStateLoaded(false) // Allow state to be loaded again
              setHasStarted(true) // Start immediately
              try { localStorage.removeItem(storageKey) } catch {}
              playStart()
            }}
            className="px-6 py-3 rounded-lg text-white font-semibold"
            style={{ backgroundColor: primaryColor }}
          >Huidige quiz opnieuw spelen</button>
          <GenerateNewQuizButton
            primaryColor={primaryColor}
            textColor={textColor}
            onGenerated={(newActivity) => {
              // Reset ALL state and load new quiz data
              setIndex(0)
              setSelected(null)
              setLocked(false)
              setEliminated([])
              setUsed([])
              setCheckMessage(null)
              setFinished(null)
              setHasSaved(false)
              setSelectedByIndex({})
              setEliminatedByIndex({})
              setSecondsLeftByIndex({})
              setFeedbackOpen(false)
              setWasCorrect(null)
              setStateLoaded(false) // Allow state to be loaded again
              setHasStarted(false)
              try { localStorage.removeItem(storageKey) } catch {}
              
              // 🔄 UPDATE LOCAL STATE: Load new quiz data into local state
              const newContent = newActivity?.content
              if (newContent?.questions) {
                setQuestions(newContent.questions)
                setMoneyTree(newContent.moneyTree && newContent.moneyTree.length === 15 ? newContent.moneyTree : DEFAULT_MONEY_TREE)
                setGuaranteed(newContent.guaranteedCheckpoints && newContent.guaranteedCheckpoints.length ? newContent.guaranteedCheckpoints : [5, 10])
                setLifelines(newContent.lifelines || { fiftyFifty: true, checkAnswer: true })
                
                // Also update the original activity for consistency (optional)
                try {
                  (activity as any).content = newContent
                } catch {}
                
                // Start the new quiz immediately
                setHasStarted(true)
                playStart()
              }
            }}
            environmentId={environmentId}
            fallbackSourceContent={sourceContent || quiz.sourceContent || ''}
          />
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto p-6">
      {/* Start / Welcome Page */}
      {!hasStarted && !finished && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="grid md:grid-cols-3 gap-6">
          <div className="md:col-span-2">
            <div className="rounded-xl border-2 p-6" style={{ borderColor: String(textColor) }}>
              <h2 className="text-2xl font-bold mb-3" style={{ color: textColor }}>Welkom bij de Leerlab Miljonairs Quiz</h2>
              <ul className="space-y-2 text-sm" style={{ color: textColor }}>
                <li>• 15 meerkeuzevragen met oplopende moeilijkheid</li>
                <li>• 2 minuten per vraag</li>
                <li>• 2 hulplijnen: 50/50 en Check <span className="font-semibold">(elk 1× per quiz)</span></li>
                <li>• Fout antwoord = einde; je krijgt het bedrag van de laatste checkpoint (vraag 5 of 10)</li>
              </ul>
              <p className="mt-4 text-sm font-semibold" style={{ color: textColor }}>Ben je klaar om je kennis te laten zien?! 🎉</p>
              <div className="flex gap-3 mt-6">
                {hasSaved && (
                  <button 
                    onClick={() => {
                      console.log('🎯 Resuming quiz at question:', index + 1)
                      setHasStarted(true)
                    }} 
                    className="px-5 py-3 rounded-lg font-semibold border-2" 
                    style={{ borderColor: String(textColor), color: textColor }}
                  >
                    Doorgaan waar je was (vraag {index + 1})
                  </button>
                )}
                <button
                  onClick={() => {
                    // Reset naar begin en start
                    console.log('🔄 Starting fresh quiz')
                    setIndex(0)
                    setSelected(null)
                    setSelectedByIndex({})
                    setEliminated([])
                    setEliminatedByIndex({})
                    setUsed([])
                    setSecondsLeft(TIME_PER_QUESTION)
                    setSecondsLeftByIndex({})
                    setHasSaved(false)
                    setStateLoaded(false) // Allow state to be loaded again
                    try { 
                      localStorage.removeItem(storageKey)
                      console.log('🗑️ Cleared localStorage for:', storageKey)
                    } catch {}
                    setHasStarted(true)
                  }}
                  className="px-5 py-3 rounded-lg font-semibold border-2"
                  style={{ borderColor: String(textColor), color: textColor }}
                >
                  Start nieuwe quiz
                </button>
              </div>
            </div>
          </div>
          {/* Ladder preview rechts */}
          <aside>
            <div className="rounded-xl border-2 p-4" style={{ borderColor: String(textColor), color: textColor }}>
              <div className="font-bold mb-3">Geldladder</div>
              <div className="flex flex-col gap-2">
                {[...moneyTree].map((amt, idx) => ({ level: idx + 1, amount: amt })).reverse().map(item => {
                  const isCheckpoint = guaranteed.includes(item.level)
                  return (
                    <div key={item.level} className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm"
                         style={{ borderColor: isCheckpoint ? primaryColor : String(textColor), background: isCheckpoint ? `${primaryColor}0F` : 'transparent' }}>
                      <span>{item.level}</span>
                      <span>€ {item.amount.toLocaleString('nl-NL')}</span>
                      {isCheckpoint && (
                        <span className="ml-2 text-xs px-2 py-0.5 rounded-full" style={{ border: `1px solid ${primaryColor}`, color: primaryColor }}>checkpoint</span>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          </aside>
        </motion.div>
      )}

      {hasStarted && (
      <div className="md:grid md:grid-cols-3 gap-6">
        <div className="md:col-span-2">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="text-sm font-semibold px-3 py-1 rounded-full border" style={{ borderColor: String(textColor), color: textColor }}>
          Vraag {index + 1} / {questions.length}
        </div>
        <div className="text-sm font-bold" style={{ color: textColor }}>
          Huidig doel: € {moneyTree[index].toLocaleString('nl-NL')}
        </div>
        <div className="text-sm font-bold px-3 py-1 rounded-full border" style={{ borderColor: String(textColor), color: textColor }}>
          ⏱️ {formatTime(secondsLeft)}
        </div>
      </div>

      {/* Vraag */}
      <motion.div
        className="rounded-xl border-2 p-6 mb-4"
        style={{ borderColor: String(textColor), color: textColor }}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
      >
        <motion.h3 className="text-xl font-semibold mb-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}>
          {current.question}
        </motion.h3>
        <div className="grid gap-3">
            {current.options.map((opt, i) => {
            if (eliminated.includes(opt)) return null
            const isSelected = selected === opt
            const isCorrect = locked && isAnswerCorrect(opt, current.correctAnswer, current.options)
            const isWrongSelected = locked && isSelected && !isCorrect
              const letter = String.fromCharCode(65 + i)
              return (
                <motion.button
                  key={i}
                  className={`relative text-left p-4 rounded-lg border-2 transition-all ${isSelected ? 'shadow' : ''}`}
                  style={{
                    borderColor: locked
                      ? (isCorrect ? '#10B981' : isWrongSelected ? '#EF4444' : String(textColor))
                      : (isSelected ? '#FFFFFF' : String(textColor)),
                    backgroundColor: locked
                      ? (isCorrect ? 'rgba(16,185,129,0.15)' : isWrongSelected ? 'rgba(239,68,68,0.15)' : 'transparent')
                      : (isSelected ? `${primaryColor}D9` /* ~85% */ : `${primaryColor}12` /* ~7% subtle track */),
                    color: isSelected && !locked ? '#FFFFFF' : textColor
                  }}
                  disabled={locked || feedbackOpen}
                  onClick={() => setSelected(opt)}
                  whileHover={!locked && !feedbackOpen ? { scale: 1.01 } : {}}
                  whileTap={!locked && !feedbackOpen ? { scale: 0.99 } : {}}
                >
                  {/* Pulsing ring overlay for selected state (pre‑confirm) */}
                  {isSelected && !locked && (
                    <motion.span
                      className="absolute -inset-1 rounded-xl pointer-events-none"
                      animate={{ opacity: [0.35, 0.7, 0.35] }}
                      transition={{ repeat: Infinity, duration: 1.2 }}
                      style={{ boxShadow: `0 0 0 3px #ffffff66` }}
                    />
                  )}
                  <div className="flex items-center gap-3">
                    {/* Left letter badge */}
                    <div
                      className="w-8 h-8 rounded-full flex items-center justify-center font-extrabold text-sm"
                      style={{
                        border: `2px solid ${isSelected && !locked ? '#FFFFFF' : String(textColor)}`,
                        color: isSelected && !locked ? '#FFFFFF' : String(textColor),
                        background: isSelected && !locked ? `${primaryColor}44` : 'transparent'
                      }}
                    >
                      {letter}
                    </div>
                    {/* Option text */}
                    <span className="flex-1">{opt}</span>
                    {/* Right "gekozen" pill when selected */}
                    {isSelected && !locked && (
                      <motion.span
                        initial={{ opacity: 0, y: -2 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="text-[11px] px-2 py-1 rounded-full"
                        style={{ background: '#ffffff1a', border: '1px solid #ffffff66', color: '#fff' }}
                      >
                        Gekozen
                      </motion.span>
                    )}
                  </div>
                </motion.button>
              )
          })}
        </div>
      </motion.div>

      {/* Lifelines */}
      {!feedbackOpen && !locked && (
        <div className="grid grid-cols-2 gap-3 mb-4">
          <button
            onClick={applyFifty}
            disabled={!canUseFifty}
            className="p-3 rounded-lg border-2 font-semibold"
            style={{ borderColor: String(textColor), color: textColor, opacity: canUseFifty ? 1 : 0.5 }}
          >🎯 50/50</button>

          <button
            onClick={() => selected ? startCheck(selected) : setCheckMessage('Kies eerst een antwoord om te checken…')}
            disabled={!canUseCheck}
            className="p-3 rounded-lg border-2 font-semibold"
            style={{ borderColor: String(textColor), color: textColor, opacity: canUseCheck ? 1 : 0.5 }}
          >✅ Check</button>
        </div>
      )}

      {/* Check message */}
      <AnimatePresence>
        {checkMessage && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="mb-4 p-3 rounded-lg border" style={{ borderColor: String(textColor), color: textColor }}>
            {checkMessage}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Feedback / Controls */}
      {!feedbackOpen ? (
        <div className="flex items-center justify-between">
          <button
            onClick={() => { setSelected(null); setSelectedByIndex(prev => ({ ...prev, [index]: null })); setEliminated([]); setEliminatedByIndex(prev => ({ ...prev, [index]: [] })); setCheckMessage(null) }}
            className="px-4 py-2 rounded-lg border-2 font-semibold"
            style={{ borderColor: String(textColor), color: textColor }}
            disabled={locked}
          >Reset keuze</button>

          <button
            onClick={lockIn}
            className="px-6 py-3 rounded-lg text-white font-semibold flex items-center gap-2 border-2"
            style={{ backgroundColor: primaryColor, borderColor: String(textColor), opacity: selected && !locked ? 1 : 0.6 }}
            disabled={!selected || locked}
          >
            Definitief antwoord
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div className="mt-4">
          <div className={`p-4 rounded-lg border mb-3`} style={{ borderColor: String(textColor), color: textColor }}>
            <div className="font-bold mb-2">{wasCorrect ? '✅ Correct!' : '❌ Niet correct'}</div>
            {!wasCorrect && (
              <div className="mb-2 text-sm">Juiste antwoord: <span className="font-semibold">{
                // Display the actual correct option text, even if correctAnswer is stored as a letter
                ['A', 'B', 'C', 'D'].includes(current.correctAnswer) 
                  ? current.options[current.correctAnswer.charCodeAt(0) - 65] || current.correctAnswer
                  : current.correctAnswer
              }</span></div>
            )}

            {/* MC-specifieke rationals (Plan 1) */}
            {(() => {
              const correctOptionText = ['A', 'B', 'C', 'D'].includes(current.correctAnswer)
                ? (current.options[current.correctAnswer.charCodeAt(0) - 65] || current.correctAnswer)
                : current.correctAnswer
              const selectedOptionText = selected || ''
              const rationales = current.optionRationales || {}

              if (Object.keys(rationales).length > 0) {
                return (
                  <div className="space-y-1 text-sm leading-relaxed">
                    {wasCorrect ? (
                      // Correct: toon alleen korte bevestiging/rationale voor de juiste optie
                      rationales[correctOptionText] ? (
                        <div>{rationales[correctOptionText]}</div>
                      ) : null
                    ) : (
                      // Fout: toon rationale voor gekozen optie (waarom fout) en voor de juiste (waarom goed)
                      <>
                        {selectedOptionText && rationales[selectedOptionText] ? (
                          <div>{rationales[selectedOptionText]}</div>
                        ) : null}
                        {rationales[correctOptionText] ? (
                          <div>{rationales[correctOptionText]}</div>
                        ) : null}
                      </>
                    )}
                  </div>
                )
              }
              return null
            })()}

            {/* Fallback: algemene uitleg indien beschikbaar */}
            {current.explanation && (
              <div className="text-sm leading-relaxed mt-2">{current.explanation}</div>
            )}
          </div>
          <div className="flex justify-end">
            <button
              onClick={proceedAfterFeedback}
              className="px-6 py-3 rounded-lg text-white font-semibold"
              style={{ backgroundColor: primaryColor }}
            >{wasCorrect ? (index + 1 >= questions.length ? 'Naar eindscherm' : 'Volgende vraag') : 'Bekijk eindresultaat'}</button>
          </div>
        </div>
      )}
        </div>

        {/* Geldladder */}
        <aside className="mt-6 md:mt-0">
          <motion.div className="rounded-xl border-2 p-4" style={{ borderColor: String(textColor), color: textColor }} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.2 }}>
            <div className="font-bold mb-3">Geldladder</div>
            <div className="flex flex-col gap-2">
              {[...moneyTree].map((amt, idx) => ({ level: idx + 1, amount: amt })).reverse().map(item => {
                const isCurrent = item.level - 1 === index
                const isCompleted = item.level - 1 < index
                const isCheckpoint = guaranteed.includes(item.level)
                return (
                  <motion.div key={item.level}
                       className={`flex items-center justify-between rounded-lg border px-3 py-2 text-sm ${isCurrent ? 'font-extrabold' : 'font-semibold'}`}
                       style={{
                         borderColor: isCurrent ? primaryColor : isCheckpoint ? `${primaryColor}` : String(textColor),
                         background: isCurrent ? `${primaryColor}1A` : isCheckpoint ? `${primaryColor}0F` : 'transparent',
                         boxShadow: isCurrent ? `0 0 0 3px ${primaryColor}33` : isCheckpoint ? `inset 0 0 0 1px ${primaryColor}55` : 'none',
                         opacity: isCompleted && !isCurrent ? 0.75 : 1,
                         color: textColor,
                         position: 'relative'
                       }}
                       initial={{ opacity: 0, x: 5 }}
                       animate={{ opacity: 1, x: 0 }}
                       transition={{ duration: 0.15, delay: (moneyTree.length - item.level) * 0.02 }}
                  >
                    <span>{item.level}</span>
                    <span>€ {item.amount.toLocaleString('nl-NL')}</span>
                    {isCheckpoint && (
                      <span className="ml-2 text-xs px-2 py-0.5 rounded-full"
                            style={{ border: `1px solid ${primaryColor}`, color: primaryColor }}>
                        checkpoint
                      </span>
                    )}
                  </motion.div>
                )
              })}
            </div>
          </motion.div>
        </aside>
      </div>
      )}

      {/* hooks verplaatst naar boven */}

    </div>
  )
}


