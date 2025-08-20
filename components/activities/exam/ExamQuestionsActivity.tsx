'use client'

import React, { useEffect, useMemo, useState, useRef } from 'react'
import type { ExamQuestionsContent, ExamQuestionsConfig, MCQQuestion, OpenQuestion } from '../../../types/builder'
import { motion } from 'framer-motion'
import { MessageCircle, ChevronUp, ChevronDown } from 'lucide-react'
import { useModeState } from '../../../lib/useModeState'
import ReactMarkdown from 'react-markdown'
import remarkMath from 'remark-math'
import remarkGfm from 'remark-gfm'
import rehypeKatex from 'rehype-katex'
import 'katex/dist/katex.min.css'

export interface ExamQuestionsActivityProps {
  activity: {
    id: string
    type: 'exam-questions'
    title: string
    description?: string
    content: ExamQuestionsContent & { config?: ExamQuestionsConfig }
  }
  primaryColor?: string
  secondaryColor?: string
  textColor?: 'white' | 'black' | string
  previewMode?: boolean
  shareUrl?: string
  sourceContent?: string
  educationLevel?: any
}

export default function ExamQuestionsActivity({ activity, primaryColor = '#7C3AED', secondaryColor = '#4F46E5', textColor = 'white', previewMode = false, shareUrl, sourceContent, educationLevel }: ExamQuestionsActivityProps) {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [localContent, setLocalContent] = useState<ExamQuestionsContent | undefined>(activity?.content)
  // Sync localContent if parent provides a different content object (e.g., preview refresh)
  const [hydratedFromStorage, setHydratedFromStorage] = useState(false)
  useEffect(() => {
    if (hydratedFromStorage) return
    setLocalContent(activity?.content)
  }, [activity, hydratedFromStorage])
  const content = (localContent as any) || activity?.content
  const config = content?.config
  const allQuestions = useMemo(() => {
    const cases = Array.isArray(content?.cases) ? content?.cases : []
    if (cases.length > 0) {
      return cases.flatMap((c: any) => Array.isArray(c?.questions) ? c.questions : [])
    }
    return Array.isArray(content?.questions) ? content?.questions : []
  }, [content])

  const question = allQuestions[currentIndex] as (MCQQuestion | OpenQuestion) | undefined
  // Per-vraag MCQ selectie voor one-page weergave; step-weergave gebruikt mcqSelection
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number | null>>({})
  const [openAnswers, setOpenAnswers] = useState<Record<number, string>>({})
  const [mcqSelection, setMcqSelection] = useState<number | null>(null)
  const [openAnswer, setOpenAnswer] = useState<string>('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [feedback, setFeedback] = useState<{ analysis: string; points?: number } | null>(null)
  const [perQuestionFeedback, setPerQuestionFeedback] = useState<Record<number, { analysis: string; points?: number } | null>>({})
  const [perQuestionChat, setPerQuestionChat] = useState<Record<number, Array<{ role: 'user' | 'assistant'; text: string }>>>({})
  const [perQuestionFeedbackCollapsed, setPerQuestionFeedbackCollapsed] = useState<Record<number, boolean>>({})
  const [showModel, setShowModel] = useState(false)
  const [showFeedbackPanel, setShowFeedbackPanel] = useState(false)
  const [hasUnreadTutor, setHasUnreadTutor] = useState(false)
  const [mode, setMode] = useState<'practice' | 'exam'>('practice')
  const [timerSeconds, setTimerSeconds] = useState<number | null>(
    config?.timing?.type === 'total' ? (config?.timing?.seconds ?? 20 * 60) : null
  )
  const [answers, setAnswers] = useState<Array<{ rtti: string; points: number; max: number }>>([])
  const [showResults, setShowResults] = useState(false)
  const [chat, setChat] = useState<Array<{ role: 'user' | 'assistant'; text: string }>>([])
  const [isRegenerating, setIsRegenerating] = useState(false)
  const [isGeneratingVariant, setIsGeneratingVariant] = useState(false)
  const [generatingFor, setGeneratingFor] = useState<null | 'easy' | 'hard'>(null)
  // Local adjustable settings for start screen
  const [dist, setDist] = useState<{ reproduction: number; application: number; insight: number }>(() => ({
    reproduction: content?.config?.distribution?.reproduction ?? 2,
    application: content?.config?.distribution?.application ?? 2,
    insight: content?.config?.distribution?.insight ?? 1
  }))
  const [hasCase, setHasCase] = useState<boolean>(content?.config?.includeCases ?? true)
  const [showCase, setShowCase] = useState<boolean>(true)
  const [checkingFor, setCheckingFor] = useState<number | null>(null)

  // Persist state per environment so switching tabs does not lose generated questions
  const initialPersistState: any = {
    content: activity?.content,
    selectedAnswers: {},
    openAnswers: {},
    mcqSelection: null,
    openAnswer: '',
    currentIndex: 0,
    perQuestionFeedback: {},
    perQuestionChat: {},
    perQuestionFeedbackCollapsed: {},
    mode: 'practice',
    timerSeconds: config?.timing?.type === 'total' ? (config?.timing?.seconds ?? 20 * 60) : null,
    answers: [],
    showResults: false,
    hasCase: content?.config?.includeCases ?? true,
    dist: {
      reproduction: content?.config?.distribution?.reproduction ?? 2,
      application: content?.config?.distribution?.application ?? 2,
      insight: content?.config?.distribution?.insight ?? 1
    },
    showCase: true
  }
  const modeKey = `exam-questions-${activity?.id || 'default'}`
  const { state: persistedState, setState: setPersistedState, isLoaded: isPersistedLoaded } = useModeState<any>(modeKey, initialPersistState, (shareUrl || 'preview') as string, { debounceMs: 300, autoSave: true })

  // Hydrate from persisted state once loaded
  useEffect(() => {
    if (!isPersistedLoaded) return
    if (hydratedFromStorage) return
    try {
      const ps = persistedState || {}
      const psContent = ps.content
      const hasPersistedQuestions = !!(
        (Array.isArray(psContent?.questions) && psContent.questions.length > 0) ||
        (Array.isArray(psContent?.cases) && psContent.cases.some((cs: any) => Array.isArray(cs?.questions) && cs.questions.length > 0))
      )
      if (hasPersistedQuestions) {
        setLocalContent(psContent)
        setSelectedAnswers(ps.selectedAnswers || {})
        setOpenAnswers(ps.openAnswers || {})
        setMcqSelection(ps.mcqSelection ?? null)
        setOpenAnswer(ps.openAnswer || '')
        setCurrentIndex(ps.currentIndex || 0)
        setPerQuestionFeedback(ps.perQuestionFeedback || {})
        setPerQuestionChat(ps.perQuestionChat || {})
        setPerQuestionFeedbackCollapsed(ps.perQuestionFeedbackCollapsed || {})
        setMode(ps.mode || 'practice')
        setTimerSeconds(ps.timerSeconds ?? (config?.timing?.type === 'total' ? (config?.timing?.seconds ?? 20 * 60) : null))
        setAnswers(ps.answers || [])
        setShowResults(!!ps.showResults)
        setHasCase(ps.hasCase ?? (content?.config?.includeCases ?? true))
        setDist(ps.dist || {
          reproduction: content?.config?.distribution?.reproduction ?? 2,
          application: content?.config?.distribution?.application ?? 2,
          insight: content?.config?.distribution?.insight ?? 1
        })
        setShowCase(ps.showCase ?? true)
      }
    } finally {
      setHydratedFromStorage(true)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPersistedLoaded])

  // Persist relevant state whenever it changes (after hydration to avoid clobbering)
  useEffect(() => {
    if (!isPersistedLoaded) return
    // Always save latest view of the activity
    setPersistedState((prev: any) => ({
      ...(prev || {}),
      content: localContent || activity?.content,
      selectedAnswers,
      openAnswers,
      mcqSelection,
      openAnswer,
      currentIndex,
      perQuestionFeedback,
      perQuestionChat,
      perQuestionFeedbackCollapsed,
      mode,
      timerSeconds,
      answers,
      showResults,
      hasCase,
      dist,
      showCase
    }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [localContent, selectedAnswers, openAnswers, mcqSelection, openAnswer, currentIndex, perQuestionFeedback, perQuestionChat, perQuestionFeedbackCollapsed, mode, timerSeconds, answers, showResults, hasCase, dist, showCase, isPersistedLoaded])

  // Ask parent to refresh environment after regeneration (StudentInterface listens for this event)
  const requestEnvironmentRefresh = () => {
    try {
      const evt = new CustomEvent('environment-refresh-request')
      window.dispatchEvent(evt)
    } catch {}
  }

  // Utilities for rgba from hex
  const toRgba = (hex: string, alpha: number) => {
    try {
      const c = hex.replace('#','')
      const bigint = parseInt(c.length===3 ? c.split('').map(x=>x+x).join('') : c, 16)
      const r = (bigint >> 16) & 255; const g = (bigint >> 8) & 255; const b = bigint & 255
      return `rgba(${r}, ${g}, ${b}, ${alpha})`
    } catch { return hex }
  }

  // Timer effect for exam total time
  useEffect(() => {
    if (mode !== 'exam' || timerSeconds === null) return
    if (showResults) return
    if (timerSeconds <= 0) {
      setShowResults(true)
      return
    }
    const id = setTimeout(() => setTimerSeconds(s => (s !== null ? s - 1 : s)), 1000)
    return () => clearTimeout(id)
  }, [mode, timerSeconds, showResults])

  const handleGenerateVariant = async (difficulty: 'easy' | 'hard') => {
    try {
      setIsGeneratingVariant(true)
      setGeneratingFor(difficulty)
      const total = (config?.totalQuestions && config?.totalQuestions > 0)
        ? config.totalQuestions
        : (dist.reproduction + dist.application + dist.insight)
      const variantConfig = {
        ...(config || {}),
        totalQuestions: total,
        distribution: dist,
        includeCases: hasCase,
        layout: 'one-page',
        allowedDifficulties: difficulty === 'easy' ? ['easy'] : ['hard']
      }
      const res = await fetch('/api/generate-exam', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: (content as any)?.meta?.topic || 'Onderwerp',
          sourceContent: resolvedSource,
          config: variantConfig,
          educationLevel: educationLevel || (content as any)?.meta?.educationLevel
        })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data?.error || 'Generatie mislukt')
      const raw = data.activity?.content || data.activity
      const normalized = normalizeExamContent(raw, !!variantConfig.includeCases)
      // Ensure we have questions after normalization; if cases provided but empty, fallback to questions array
      const qCount = (normalized?.questions?.length || 0) + (normalized?.cases?.reduce((s: number, cs: any) => s + (Array.isArray(cs?.questions) ? cs.questions.length : 0), 0) || 0)
      setLocalContent(normalized as any)
      // Safety: if nothing came back, keep generator visible but log a warning
      if (qCount === 0) {
        console.warn('AI returned empty exam content; staying on generator. Raw:', raw)
        return
      }
      // Update UI settings to match new config
      setHasCase(!!variantConfig.includeCases)
      setSelectedAnswers({})
      setOpenAnswers({})
      setCurrentIndex(0)
      // persist chosen config
      try { (activity as any).content.config = variantConfig } catch {}
      // Force switch to questions view
      ;(window as any).scrollTo?.({ top: 0, behavior: 'smooth' })
    } catch (e) {
      console.error('Exam variant generation failed:', e)
    } finally {
      setIsGeneratingVariant(false)
      setGeneratingFor(null)
    }
  }

  const noQuestions = !allQuestions || allQuestions.length === 0

  const isOnePage = (config?.layout || 'one-page') === 'one-page'

  // Auto-generate only when we actually have source content available to base on
  const didAutoGenerate = useRef(false)
  const resolvedSource = (sourceContent || (content as any)?.meta?.sourceContent || (activity as any)?.originalContent || '').toString()
  useEffect(() => {
    if (!hydratedFromStorage) return
    if (didAutoGenerate.current) return
    if (!noQuestions) return
    if (isGeneratingVariant) return
    if (!resolvedSource || resolvedSource.trim().length < 10) return
    didAutoGenerate.current = true
    handleGenerateVariant('easy')
  }, [noQuestions, isGeneratingVariant, resolvedSource, hydratedFromStorage])

  // Safely coerce AI fields that might be objects into strings
  const coerceToString = (val: any): string => {
    if (val === null || val === undefined) return ''
    if (typeof val === 'string') return val
    if (typeof val === 'number') return String(val)
    if (Array.isArray(val)) {
      // Recursively flatten arrays of strings/objects
      const parts = (val as any[]).map(v => coerceToString(v)).filter(Boolean) as string[]
      return parts.length > 0 ? parts.join('\n') : ''
    }
    if (typeof val === 'object') {
      // Recursively try common text-bearing keys
      const candidateKeys = ['text','content','value','raw','body','paragraphs','lines','sections','parts','children','items']
      for (const key of candidateKeys) {
        if (Object.prototype.hasOwnProperty.call(val, key)) {
          const out = coerceToString((val as any)[key])
          if (out) return out
        }
      }
    }
    return ''
  }

  const getPromptText: (q: MCQQuestion | OpenQuestion | any) => string = (q) => coerceToString((q as any)?.prompt)
  const buildFallbackCaseFromQuestions = (): string => {
    try {
      const prompts = (allQuestions || []).map((q: any) => getPromptText(q)).filter(Boolean)
      if (!prompts.length) return ''
      const snippet = prompts.slice(0, 2).join(' ')
      return `${snippet}`
    } catch { return '' }
  }

  const getSourceText = (): string => {
    try {
      const src = (sourceContent || (content as any)?.meta?.sourceContent || (activity as any)?.originalContent || '').toString()
      return src
    } catch { return '' }
  }

  // Ensure the case text is a short narrative (not a question list)
  const sanitizeNarrative = (text: string): string => {
    if (!text) return ''
    const cleaned = String(text).replace(/\s+/g, ' ').trim()
    const tooShort = cleaned.length < 80
    const startsAsQuestion = /^(Welke|Wat|Waarom|Beschrijf|Leg uit|Noem)/i.test(cleaned)
    const containsQuestion = cleaned.includes('?')
    if (tooShort || startsAsQuestion || containsQuestion) return ''
    return cleaned
  }

  const buildFallbackCaseFromSource = (): string => {
    const src = getSourceText().replace(/\s+/g, ' ').trim()
    if (!src) return ''
    // Prefer first 2 sentences; if unavailable, first ~80 words
    const sentences = src.split(/(?<=[.!?])\s+/)
    let preview = sentences.slice(0, 3).join(' ').trim()
    if (!preview || preview.length < 80) preview = src.split(/\s+/).slice(0, 120).join(' ')
    // If still question-like, drop it
    const narrative = sanitizeNarrative(preview)
    return narrative
  }

  const buildFallbackCaseFromTopic = (): string => {
    const t = ((content as any)?.meta?.topic || '').toString().trim()
    if (!t) return ''
    return `In deze casus staat het onderwerp "${t}" centraal. Een leerlingengroep werkt aan een praktische opdracht in een realistische context. Ze onderzoeken de situatie, verzamelen gegevens en onderbouwen keuzes met argumenten. Gebruik deze context om de deelvragen te beantwoorden.`
  }

  // Helper: render sticky/normal casuskaart
  const renderCaseCard = (sticky: boolean) => {
    const cs: any = Array.isArray(content?.cases) && content.cases.length > 0 ? content.cases[0] : null
    if (!cs) return null
    // Prefer explicit text-like fields; never stringify the whole object to avoid JSON blob rendering
    const textCandidate = cs?.text
      || cs?.context
      || cs?.source
      || cs?.body
      || cs?.description
      || cs?.background
      || cs?.scenario
      || cs?.details
      || cs?.content
      || cs?.paragraphs
      || cs?.lines
      || cs?.sections
      || cs?.parts
      || (content as any)?.meta?.caseText
      || (content as any)?.meta?.context
      || (content as any)?.meta?.background
      || ''
    let text = coerceToString(textCandidate) || (typeof cs === 'string' ? cs : '')
    // Enforce narrative style
    text = sanitizeNarrative(text)
    try {
      // Debug log to verify what the UI receives
      console.log('[exam-ui] case debug', {
        keys: Object.keys(cs || {}),
        textType: typeof (cs as any)?.text,
        textLen: typeof (cs as any)?.text === 'string' ? ((cs as any).text as string).length : null,
        textSample: typeof (cs as any)?.text === 'string' ? ((cs as any).text as string).slice(0, 120) : null
      })
    } catch {}
    // As last resort: stringify only if it's a simple object with 'text' nested somewhere
    if (!text && typeof cs === 'object') {
      try {
        const maybe = (cs as any).text || (cs as any)?.content || (cs as any)?.description
        text = sanitizeNarrative(coerceToString(maybe))
      } catch {}
    }
    // Fallback: derive a brief context from the source content first, then from question prompts
    if (!text) text = buildFallbackCaseFromSource()
    if (!text) text = buildFallbackCaseFromTopic()
    if (!text) text = buildFallbackCaseFromQuestions()
    const rawTitle = cs?.title || cs?.name || (content as any)?.meta?.caseTitle || 'Casus'
    const titleText = typeof rawTitle === 'string' && /casus/i.test(rawTitle) ? rawTitle : `Casus: ${rawTitle}`
    return (
      <div
        className="rounded-2xl p-4 md:p-5 border shadow-sm mb-4"
        style={{
          borderColor: textColor as string,
          // Make background more opaque so underlying content doesn't shine through
          backgroundColor: toRgba(primaryColor, 0.16),
          position: sticky ? 'sticky' : 'static',
          top: sticky ? 16 : undefined,
          zIndex: sticky ? 10 : undefined
        }}
      >
        <div className="flex items-center justify-between gap-3 mb-2">
          <div className="text-base md:text-lg font-extrabold" style={{ color: textColor }}>{titleText}</div>
          <button
            type="button"
            className="text-xs md:text-sm px-3 py-1 rounded-full border"
            style={{ borderColor: textColor as string, color: textColor as string, backgroundColor: toRgba(textColor as string, 0.06) }}
            onClick={() => setShowCase(v => !v)}
          >
            {showCase ? 'Verberg' : 'Toon'}
          </button>
        </div>
        {showCase && (
          <div className="prose prose-sm max-w-none" style={{ color: textColor }}>
            {text ? (
              <div className="whitespace-pre-wrap leading-relaxed">{text}</div>
            ) : (
              previewMode ? (
                <div className="text-xs opacity-80 whitespace-pre-wrap">
                  <div>DEBUG: geen direct tekstveld gevonden in de casus. Beschikbare keys: {Object.keys(cs || {}).join(', ')}</div>
                  <div className="mt-1">Tip: AI moet een string in cases[0].text plaatsen.</div>
                </div>
              ) : null
            )}
            {(cs as any)?.__caseSource && (
              <div className="mt-2 text-[10px] opacity-70">caseSource: {(cs as any).__caseSource}</div>
            )}
          </div>
        )}
      </div>
    )
  }

  // Very small markdown renderer for headings, bold, lists. Escapes HTML first.
  const toHtmlFromMarkdown = (md: string): string => {
    let html = (md || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
    // Headings ## and #
    html = html.replace(/^###\s?(.*)$/gim, '<h4>$1</h4>')
    html = html.replace(/^##\s?(.*)$/gim, '<h3>$1</h3>')
    html = html.replace(/^#\s?(.*)$/gim, '<h2>$1</h2>')
    // Bold **text** and italic *text*
    html = html.replace(/\*\*(.*?)\*\*/gim, '<strong>$1</strong>')
    html = html.replace(/(^|\s)\*(.*?)\*(?=\s|$)/gim, '$1<em>$2</em>')
    // Lists starting with -* or *
    const lines = html.split(/\n/) 
    let inList = false
    const out: string[] = []
    for (const line of lines) {
      if (/^\s*[-*]\s+/.test(line)) {
        if (!inList) { out.push('<ul>'); inList = true }
        out.push('<li>' + line.replace(/^\s*[-*]\s+/, '') + '</li>')
      } else {
        if (inList) { out.push('</ul>'); inList = false }
        out.push('<p>' + (line.trim() === '' ? '&nbsp;' : line) + '</p>')
      }
    }
    if (inList) out.push('</ul>')
    return out.join('\n')
  }

  const handleCheckByAI = async (q: MCQQuestion | OpenQuestion, qi: number | null) => {
    setIsSubmitting(true)
    setCheckingFor(qi)
    try {
      let studentAnswer = ''
      if (qi !== null) {
        if (q.type === 'open') {
          studentAnswer = openAnswers[qi || 0] || ''
        } else {
          const sel = selectedAnswers[qi || 0]
          studentAnswer = sel !== undefined && sel !== null ? (q as MCQQuestion).options[sel] : ''
        }
      } else {
        if (q.type === 'open') studentAnswer = openAnswer
        else studentAnswer = mcqSelection !== null ? (q as MCQQuestion).options[mcqSelection] : ''
      }

      const marking = 'modelAnswer' in (q as any) ? (q as OpenQuestion).modelAnswer : (q as MCQQuestion).explanation
      // Bepaal selectie en correctheid voor MC zodat de AI geen onnodig verbeteradvies geeft bij volledig correcte antwoorden
      const selectedIndex = q.type === 'multiple-choice'
        ? (qi !== null ? ((selectedAnswers[qi || 0] ?? null) as number | null) : (mcqSelection as number | null))
        : null
      const wasCorrect = q.type === 'multiple-choice' && selectedIndex !== null
        ? selectedIndex === (q as MCQQuestion).correctIndex
        : undefined

      const res = await fetch('/api/exam-feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionPrompt: q.prompt,
          markingGuide: marking,
          maxPoints: (q as any)?.points,
          studentAnswer,
          questionType: q.type,
          wasCorrect
        })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data?.error || 'Feedback mislukt')
      setFeedback(data.feedback)
      if (qi !== null) {
        setPerQuestionFeedback(prev => ({ ...prev, [qi]: data.feedback }))
        // Registreer score per vraag, zodat het eindrapport klopt in stapweergave
        if (typeof (q as any)?.points === 'number' && typeof data.feedback?.points === 'number') {
          setAnswers(prev => {
            const next = [...prev]
            next[qi] = { rtti: (q as any)?.rttiLevel || 'unknown', points: data.feedback.points, max: (q as any)?.points }
            return next
          })
        }
      }
      setShowFeedbackPanel(false)
      setHasUnreadTutor(false)
    } catch (e) {
      setFeedback({ analysis: 'Er ging iets mis bij het ophalen van feedback. Probeer opnieuw.', points: undefined })
      setShowFeedbackPanel(true)
    } finally {
      setIsSubmitting(false)
      setCheckingFor(null)
    }
  }

  // Normalize unpredictable AI output into a consistent ExamQuestionsContent shape
  const normalizeExamContent = (raw: any, wantCases: boolean): ExamQuestionsContent => {
    const baseQuestions = Array.isArray(raw?.questions) ? raw.questions : []
    let cases = Array.isArray(raw?.cases) ? raw.cases : []
    let questions = baseQuestions

    // If includeCases=true but API returned only questions, wrap them into a single case
    if (wantCases) {
      const flattenedCount = cases.reduce((sum: number, cs: any) => sum + (Array.isArray(cs?.questions) ? cs.questions.length : 0), 0)
      if ((!cases || cases.length === 0 || flattenedCount === 0) && questions.length > 0) {
        cases = [{ title: raw?.meta?.caseTitle || 'Casus', text: raw?.meta?.caseText || raw?.meta?.context || '', questions }]
        questions = []
      }
    } else {
      // If includeCases=false but API returned cases, flatten them to questions
      if (cases && cases.length > 0 && questions.length === 0) {
        questions = cases.flatMap((cs: any) => Array.isArray(cs?.questions) ? cs.questions : [])
        cases = []
      }
    }

    return { ...(raw || {}), questions, cases }
  }

  return (
    <div className="w-full min-h-[60vh] flex flex-col" style={{ backgroundColor: toRgba(primaryColor, 0.06), color: textColor }}>
      {(isRegenerating || isGeneratingVariant) && (
        <div className="w-full text-center text-sm py-2" style={{ backgroundColor: toRgba(primaryColor, 0.15), color: primaryColor }}>
          {isGeneratingVariant ? 'Vragen aan het genereren…' : 'Variant aan het genereren…'}
        </div>
      )}
      {/* Topbar (practice/exam/timer/progress) bewust verborgen op verzoek */}

      <div className="p-6">
        {noQuestions && (
          isGeneratingVariant ? (
            <div className="py-16 text-center">
              <div className="inline-flex items-center gap-3 px-5 py-3 rounded-xl border" style={{ borderColor: toRgba(primaryColor,0.3), color: textColor, backgroundColor: toRgba(primaryColor,0.06) }}>
                <span className="inline-block w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                Examen wordt klaargezet…
              </div>
            </div>
          ) : (
          <div className="py-8">
            <div className="text-center mb-10">
              <div className="text-3xl font-extrabold" style={{ color: textColor }}>Kies een startniveau</div>
              <div className="text-sm opacity-80 mt-1" style={{ color: textColor }}>Stel hieronder desgewenst de verdeling en casus in</div>
            </div>

            {/* Cards - volledige generator (kopie van bovenscherm) */}
            <div className="grid gap-8 md:grid-cols-2">
              {[{label:'Makkelijk', diff:'easy', subtitle:'Start met een toegankelijke set opgaven'}, {label:'Moeilijk', diff:'hard', subtitle:'Uitdagende set met lastiger opgaven'}].map((card)=> (
                <div key={card.diff} className="rounded-3xl p-6 md:p-8 shadow-xl" style={{ border: `2px solid ${textColor}`, backgroundColor: toRgba(primaryColor, 0.05) }}>
                  <div className="flex items-baseline justify-between">
                    <div>
                      <div className="text-3xl font-extrabold" style={{ color: textColor }}>{card.label}</div>
                      <div className="text-sm opacity-80" style={{ color: textColor }}>{card.subtitle}</div>
                    </div>
                    <div className="flex items-center gap-3">
                      <label className="text-xs opacity-80" style={{ color: textColor }}>Casus</label>
                      <input type="checkbox" checked={hasCase} onChange={(e)=>setHasCase(e.target.checked)} className="w-5 h-5 rounded-md" style={{ accentColor: textColor as any, outlineColor: textColor as string }} />
                    </div>
                  </div>
                  <div className="mt-6 grid grid-cols-3 gap-3">
                    {[{k:'reproduction', name:'Reproductie'},{k:'application', name:'Toepassing'},{k:'insight', name:'Inzicht'}].map((item)=> (
                      <div key={item.k} className="rounded-xl p-3 border flex flex-col items-center" style={{ borderColor: toRgba(primaryColor,0.3), backgroundColor: toRgba(primaryColor,0.03) }}>
                        <div className="text-xs mb-2" style={{ color: textColor }}>{item.name}</div>
                        <div className="flex items-center gap-2">
                          <button type="button" aria-label={`${item.name} omlaag`} className="p-1 rounded-md border" style={{ borderColor: textColor as string, color: textColor as string }} onClick={(e) => { e.preventDefault(); setDist(p=>({ ...p, [item.k]: Math.max(0, (p as any)[item.k]-1) })) }}>
                            <ChevronDown className="w-4 h-4" />
                          </button>
                          <span className="w-6 text-center font-semibold" style={{ color: textColor }}>{(dist as any)[item.k]}</span>
                          <button type="button" aria-label={`${item.name} omhoog`} className="p-1 rounded-md border" style={{ borderColor: textColor as string, color: textColor as string }} onClick={(e) => { e.preventDefault(); setDist(p=>({ ...p, [item.k]: Math.min(20, (p as any)[item.k]+1) })) }}>
                            <ChevronUp className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 text-sm opacity-90" style={{ color: textColor }}>
                    <div>• Totaal: {dist.reproduction + dist.application + dist.insight} vragen</div>
                    <div>• Verdeling: {dist.reproduction} reproductie, {dist.application} toepassing, {dist.insight} inzicht</div>
                  </div>
                  <button className="mt-8 w-full px-6 py-4 rounded-xl font-extrabold text-lg border transition transform hover:-translate-y-0.5 hover:shadow-lg active:translate-y-0 disabled:opacity-60" style={{ backgroundColor: textColor as string, color: primaryColor, borderColor: textColor as string }} disabled={isGeneratingVariant} onClick={() => handleGenerateVariant(card.diff as 'easy'|'hard')}>
                    {isGeneratingVariant && generatingFor === (card.diff as 'easy'|'hard') ? (
                      <span className="inline-flex items-center gap-2">
                        <span className="inline-block w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                        Genereert…
                      </span>
                    ) : (
                      'Genereer'
                    )}
                  </button>
                </div>
              ))}
            </div>
          </div>
          )
        )}
        {!noQuestions && (
          isOnePage ? (
          <div className="space-y-8">
            {/* Casus zichtbaar bovenaan indien aanwezig */}
            {/* Sticky case card above questions; add top spacer so it doesn't overlap first question */}
            {Array.isArray(content?.cases) && content.cases.length > 0 && (
              <div className="relative">
                <div className="h-2" />
                {renderCaseCard(true)}
                <div className="h-2" />
              </div>
            )}
            {allQuestions.map((q: MCQQuestion | OpenQuestion, qi: number) => (
              <div key={qi} className="rounded-2xl p-6 border-2 shadow-sm" style={{ borderColor: textColor as string, backgroundColor: toRgba(primaryColor, 0.06) }}>
                <div className="mb-3 font-bold" style={{ color: textColor }}>Vraag {qi + 1}</div>
                <h3 className="text-xl font-semibold mb-3" style={{ color: textColor }}>{q.prompt}</h3>
                {q.type === 'multiple-choice' ? (
                  <div className="grid gap-3">
                    {(q as MCQQuestion).options.map((opt, idx) => {
                      const selected = (selectedAnswers[qi] ?? null) === idx
                      const letter = String.fromCharCode(65 + idx)
                      return (
                        <button
                          key={idx}
                          className={`flex items-center gap-3 text-left p-4 rounded-xl border-2 transition-all ${selected ? 'shadow-lg' : ''}`}
                          style={{
                            borderColor: selected ? primaryColor : (textColor as string),
                            backgroundColor: selected ? toRgba(primaryColor, 0.12) : toRgba(primaryColor, 0.03)
                          }}
                          onClick={() => { setCurrentIndex(qi); setMcqSelection(idx); setSelectedAnswers(prev => ({ ...prev, [qi]: idx })) }}
                        >
                          <span className="w-7 h-7 flex items-center justify-center rounded-full text-sm font-bold" style={{ backgroundColor: selected ? primaryColor : toRgba(textColor as string, 0.1), color: selected ? '#fff' : (textColor as string) }}>{letter}</span>
                          <span>{coerceToString(opt)}</span>
                        </button>
                      )
                    })}
                  </div>
                ) : (
                  <textarea className="mt-3 w-full min-h-[120px] p-4 rounded-xl border-2 outline-none" style={{ borderColor: textColor as string, backgroundColor: toRgba(primaryColor, 0.03), color: textColor as string }} placeholder="Typ je antwoord hier..." value={openAnswers[qi] || ''} onChange={e => setOpenAnswers(prev => ({ ...prev, [qi]: e.target.value }))} />
                )}
                <div className="mt-4">
                  <button className="px-4 py-2 rounded-lg font-semibold border-2 transition hover:shadow" style={{ borderColor: textColor as string, color: textColor as string, backgroundColor: toRgba(primaryColor, 0.04) }} disabled={isSubmitting && checkingFor === qi} onClick={() => handleCheckByAI(q as any, qi)}>
                    {(isSubmitting && checkingFor === qi) ? 'Nakijken…' : 'Nakijken door AI-docent'}
                  </button>
                </div>

                {/* Inline feedback onder de vraag */}
                {perQuestionFeedback[qi] && (
                  <div className="mt-4 rounded-xl border bg-white p-3 text-sm" style={{ borderColor: toRgba(primaryColor, 0.25), color: '#1f2937' }}>
                    <div className="flex items-center justify-between mb-2">
                      <div className="font-semibold">Feedback</div>
                      <button type="button" className="text-xs px-2 py-1 rounded-full border" style={{ borderColor: toRgba(primaryColor,0.3), color: primaryColor, backgroundColor: toRgba(primaryColor,0.06) }} onClick={() => setPerQuestionFeedbackCollapsed(prev => ({ ...prev, [qi]: !prev[qi] }))}>
                        {perQuestionFeedbackCollapsed[qi] ? 'Toon' : 'Verberg'}
                      </button>
                    </div>
                    {!perQuestionFeedbackCollapsed[qi] && (
                      <div className="prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: toHtmlFromMarkdown(perQuestionFeedback[qi]?.analysis || '') }} />
                    )}
                    {!perQuestionFeedbackCollapsed[qi] && (
                      <div className="mt-3 text-xs text-gray-500">Tip: heb je vragen? Chat hieronder met de AI-docent over deze feedback.</div>
                    )}
                  </div>
                )}

                {/* Inline chat onder de vraag */}
                {perQuestionFeedback[qi] && (
                  <form className="mt-2 flex gap-2" onSubmit={async (e) => {
                    e.preventDefault()
                    const input = (e.currentTarget.elements.namedItem(`tutor_inline_${qi}`) as HTMLInputElement)
                    const msg = input.value.trim(); if (!msg) return
                    const cs: any = Array.isArray(content?.cases) && content.cases.length > 0 ? content.cases[0] : null
                    const caseText = coerceToString(cs?.text || cs?.context || cs?.source || cs?.body || cs?.description) || (typeof cs === 'string' ? cs : '')
                    const studentAnswer = q.type === 'open'
                      ? (openAnswers[qi] || '')
                      : ((selectedAnswers[qi] !== undefined && selectedAnswers[qi] !== null) ? coerceToString((q as MCQQuestion).options[selectedAnswers[qi] as number]) : '')
                    const marking = 'modelAnswer' in (q as any) ? coerceToString((q as any).modelAnswer) : coerceToString((q as any).explanation)
                    const systemContext = `Je bent een behulpzame AI-docent. Context:\nCasus: ${caseText}\nVraag: ${q.prompt}\nAntwoord leerling: ${studentAnswer}\nModelantwoord/richtlijn: ${marking || 'n.v.t.'}\nEerdere feedback: ${perQuestionFeedback[qi]?.analysis || ''}. Geef beknopte, duidelijke hulp.`
                    setPerQuestionChat(prev => ({ ...prev, [qi]: [...(prev[qi] || []), { role: 'user', text: msg }] }))
                    input.disabled = true
                    try {
                      const res = await fetch('/api/exam-tutor', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ systemContext, userMessage: msg }) })
                      const data = await res.json();
                      const reply = res.ok ? (data?.reply || '...') : 'De tutor is tijdelijk niet beschikbaar.'
                      setPerQuestionChat(prev => ({ ...prev, [qi]: [...(prev[qi] || []), { role: 'assistant', text: reply }] }))
                    } finally {
                      input.disabled = false; input.value = ''
                    }
                  }}>
                    <input name={`tutor_inline_${qi}`} placeholder="Stel je vraag over de vraag of feedback…" className="flex-1 text-sm p-2 rounded-lg border placeholder-gray-500" style={{ borderColor: toRgba(primaryColor, 0.3), color: '#111827', backgroundColor: '#fff' }} />
                    <button type="submit" className="text-sm px-3 py-2 rounded-lg font-semibold text-white" style={{ background: `linear-gradient(90deg, ${primaryColor}, ${secondaryColor})` }}>Stuur</button>
                  </form>
                )}

                {(perQuestionChat[qi] || []).length > 0 && (
                  <div className="mt-2 space-y-2">
                    {(perQuestionChat[qi] || []).map((m, mi) => (
                      <div
                        key={mi}
                        className={`text-sm p-2 rounded-lg ${m.role === 'user' ? 'bg-gray-50' : 'bg-white'} border`}
                        style={{ borderColor: toRgba(primaryColor, 0.15), color: '#111827' }}
                      >
                        <span className="font-semibold mr-1" style={{ color: primaryColor }}>{m.role === 'user' ? 'Jij:' : 'Tutor:'}</span>
                        <div className="mt-1">
                          <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                            {m.text}
                          </ReactMarkdown>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div>
            {/* Casus zichtbaar bovenaan indien aanwezig (stapweergave) */}
            {Array.isArray(content?.cases) && content.cases.length > 0 && (
              <div className="mb-2">{renderCaseCard(false)}</div>
            )}
            <h3 className="text-2xl font-bold mb-4" style={{ color: textColor }}>
              {question?.prompt || ''}
            </h3>
            {question?.type === 'multiple-choice' && (
              <>
              <div className="grid gap-3">
                {((question as MCQQuestion)?.options || []).map((opt, idx) => {
                  const selected = mcqSelection === idx
                  const letter = String.fromCharCode(65 + idx)
                  return (
                    <button
                      key={idx}
                      className={`flex items-center gap-3 text-left p-4 rounded-xl border-2 transition-all ${selected ? 'shadow-lg' : ''}`}
                      style={{
                        borderColor: selected ? primaryColor : (textColor as string),
                        backgroundColor: selected ? toRgba(primaryColor, 0.12) : toRgba(primaryColor, 0.03)
                      }}
                      onClick={() => setMcqSelection(idx)}
                    >
                      <span className="w-7 h-7 flex items-center justify-center rounded-full text-sm font-bold" style={{ backgroundColor: selected ? primaryColor : toRgba(textColor as string, 0.1), color: selected ? '#fff' : (textColor as string) }}>{letter}</span>
                      <span>{opt}</span>
                    </button>
                  )
                })}
              </div>
                <div className="mt-4">
                  <button
                    className="px-4 py-2 rounded-lg font-semibold border-2 transition hover:shadow"
                    style={{ borderColor: textColor as string, color: textColor as string, backgroundColor: toRgba(primaryColor, 0.04) }}
                    disabled={isSubmitting && checkingFor === currentIndex}
                    onClick={() => handleCheckByAI(question as any, currentIndex)}
                  >
                    {(isSubmitting && checkingFor === currentIndex) ? 'Nakijken…' : 'Nakijken door AI-docent'}
                  </button>
                </div>
              </>
            )}
            {question?.type === 'open' && (
              <>
                <textarea className="mt-3 w-full min-h-[160px] p-4 rounded-xl border-2 outline-none" style={{ borderColor: textColor as string, backgroundColor: toRgba(primaryColor, 0.03), color: textColor as string }} placeholder="Typ je antwoord hier..." value={openAnswer} onChange={e => setOpenAnswer(e.target.value)} />
                <div className="mt-4">
                  <button className="px-4 py-2 rounded-lg font-semibold border-2 transition hover:shadow" style={{ borderColor: textColor as string, color: textColor as string, backgroundColor: toRgba(primaryColor, 0.04) }} disabled={isSubmitting && checkingFor === currentIndex} onClick={() => handleCheckByAI(question as any, currentIndex)}>
                    {(isSubmitting && checkingFor === currentIndex) ? 'Nakijken…' : 'Nakijken door AI-docent'}
                  </button>
                </div>
              </>
            )}

            {/* Inline feedback en chat voor stapweergave */}
            {perQuestionFeedback[currentIndex] && (
              <div className="mt-6 rounded-xl border bg-white p-3 text-sm" style={{ borderColor: toRgba(primaryColor, 0.25), color: '#1f2937' }}>
                <div className="flex items-center justify-between mb-2">
                  <div className="font-semibold">Feedback</div>
                  <button
                    type="button"
                    className="text-xs px-2 py-1 rounded-full border"
                    style={{ borderColor: toRgba(primaryColor,0.3), color: primaryColor, backgroundColor: toRgba(primaryColor,0.06) }}
                    onClick={() => setPerQuestionFeedbackCollapsed(prev => ({ ...prev, [currentIndex]: !prev[currentIndex] }))}
                  >
                    {perQuestionFeedbackCollapsed[currentIndex] ? 'Toon' : 'Verberg'}
                  </button>
            </div>
                {!perQuestionFeedbackCollapsed[currentIndex] && (
                  <div className="prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: toHtmlFromMarkdown(perQuestionFeedback[currentIndex]?.analysis || '') }} />
                )}
                {!perQuestionFeedbackCollapsed[currentIndex] && (
                  <div className="mt-3 text-xs text-gray-500">Tip: heb je vragen? Chat hieronder met de AI-docent over deze feedback.</div>
            )}
          </div>
        )}

            {perQuestionFeedback[currentIndex] && (
              <form
                className="mt-2 flex gap-2"
                onSubmit={async (e) => {
                  e.preventDefault()
                  const input = (e.currentTarget.elements.namedItem(`tutor_inline_${currentIndex}`) as HTMLInputElement)
                  const msg = input.value.trim(); if (!msg) return
                  const cs: any = Array.isArray(content?.cases) && content.cases.length > 0 ? content.cases[0] : null
                  const caseText = cs?.text || cs?.context || cs?.source || cs?.body || cs?.description || (typeof cs === 'string' ? cs : '')
                  const studentAnswer = question?.type === 'open'
                    ? (openAnswer || '')
                    : ((mcqSelection !== null) ? (question as MCQQuestion).options[mcqSelection] : '')
                  const marking = 'modelAnswer' in (question as any) ? (question as OpenQuestion).modelAnswer : (question as MCQQuestion).explanation
                  const systemContext = `Je bent een behulpzame AI-docent. Context:\nCasus: ${caseText}\nVraag: ${question?.prompt}\nAntwoord leerling: ${studentAnswer}\nModelantwoord/richtlijn: ${marking || 'n.v.t.'}\nEerdere feedback: ${perQuestionFeedback[currentIndex]?.analysis || ''}. Geef beknopte, duidelijke hulp.`
                  setPerQuestionChat(prev => ({ ...prev, [currentIndex]: [...(prev[currentIndex] || []), { role: 'user', text: msg }] }))
                  input.disabled = true
                  try {
                    const res = await fetch('/api/exam-tutor', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ systemContext, userMessage: msg }) })
                    const data = await res.json();
                    const reply = res.ok ? (data?.reply || '...') : 'De tutor is tijdelijk niet beschikbaar.'
                    setPerQuestionChat(prev => ({ ...prev, [currentIndex]: [...(prev[currentIndex] || []), { role: 'assistant', text: reply }] }))
              } finally {
                    input.disabled = false; input.value = ''
                  }
                }}
              >
                <input name={`tutor_inline_${currentIndex}`} placeholder="Stel je vraag over de vraag of feedback…" className="flex-1 text-sm p-2 rounded-lg border placeholder-gray-500" style={{ borderColor: toRgba(primaryColor, 0.3), color: '#111827', backgroundColor: '#fff' }} />
                <button type="submit" className="text-sm px-3 py-2 rounded-lg font-semibold text-white" style={{ background: `linear-gradient(90deg, ${primaryColor}, ${secondaryColor})` }}>Stuur</button>
              </form>
            )}

            {(perQuestionChat[currentIndex] || []).length > 0 && (
              <div className="mt-2 space-y-2">
                {(perQuestionChat[currentIndex] || []).map((m, mi) => (
                  <div
                    key={mi}
                    className={`text-sm p-2 rounded-lg ${m.role === 'user' ? 'bg-gray-50' : 'bg-white'} border`}
                    style={{ borderColor: toRgba(primaryColor, 0.15), color: '#111827' }}
                  >
                    <span className="font-semibold mr-1" style={{ color: primaryColor }}>{m.role === 'user' ? 'Jij:' : 'Tutor:'}</span>
                    <div className="mt-1">
                      <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                        {m.text}
                      </ReactMarkdown>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Navigatie naar volgende vraag (alleen stapweergave) */}
            <div className="mt-6 flex justify-end">
              <button
                className="px-5 py-3 rounded-xl font-semibold text-white"
                style={{ background: `linear-gradient(90deg, ${primaryColor}, ${secondaryColor})` }}
                onClick={() => {
            setFeedback(null)
            setShowModel(false)
            setMcqSelection(null)
            setOpenAnswer('')
            setCurrentIndex(i => {
              const next = Math.min(i + 1, allQuestions.length - 1)
              if (next === i) setShowResults(true)
              return next
            })
                }}
              >
                Volgende
              </button>
        </div>
      </div>
        )
      )}
      </div>

      {/* Verwijderd: onderste feedbackpaneel en globale 'Antwoord inleveren'-knop; we leveren per vraag in */}

      {/* Footer regenerate UI */}
      {!noQuestions && (
        <div className="p-6">
          <div className="text-lg font-bold mb-4" style={{ color: textColor }}>Genereer een nieuwe examenopgave</div>
          <div className="grid gap-8 md:grid-cols-2">
            {[{label:'Makkelijk', diff:'easy'}, {label:'Moeilijk', diff:'hard'}].map((card)=> (
              <div key={card.diff} className="rounded-3xl p-6 shadow" style={{ border: `2px solid ${textColor}`, backgroundColor: toRgba(primaryColor, 0.05) }}>
                <div className="text-xl font-extrabold mb-2" style={{ color: textColor }}>{card.label}</div>
                <button className="w-full px-6 py-3 rounded-xl font-extrabold text-lg border transition transform hover:-translate-y-0.5 hover:shadow-lg disabled:opacity-60" style={{ backgroundColor: textColor as string, color: primaryColor, borderColor: textColor as string }} disabled={isGeneratingVariant} onClick={() => handleGenerateVariant(card.diff as 'easy'|'hard')}>
                  {isGeneratingVariant && generatingFor === (card.diff as 'easy'|'hard') ? (
                    <span className="inline-flex items-center gap-2">
                      <span className="inline-block w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                      Genereert…
                    </span>
                  ) : 'Genereer'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Slide-over for feedback and tutor chat */}
      {showFeedbackPanel && (
        <div className="fixed inset-0 z-50" aria-modal="true" role="dialog">
          {/* Donkere overlay zodat paneel goed leesbaar is */}
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowFeedbackPanel(false)} />
          <motion.div initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', stiffness: 120, damping: 18 }} className="absolute right-0 top-0 bottom-0 w-full sm:w-[520px] shadow-2xl" style={{ backgroundColor: '#ffffff', color: '#1f2937' }}>
            <div className="p-4 border-b flex items-center justify-between gap-3" style={{ borderColor: '#e5e7eb' }}>
              <div className="font-bold">AI-feedback & Tutor</div>
              {question && ('modelAnswer' in (question as any)) && (question as OpenQuestion).modelAnswer && (
                <button className="px-3 py-1.5 rounded-lg text-sm font-semibold border" style={{ borderColor: '#d1d5db', color: '#374151' }} onClick={() => setShowModel(s => !s)}>
                  {showModel ? 'Verberg modelantwoord' : 'Toon modelantwoord'}
                </button>
              )}
            </div>
            <div className="p-4 space-y-4 overflow-auto h-[calc(100%-140px)]">
              {feedback ? (
                <div className="rounded-lg p-3 border bg-white" style={{ borderColor: '#e5e7eb' }}>
                  <div className="text-sm font-semibold mb-1">Feedback</div>
                  <div className="text-sm whitespace-pre-wrap">{feedback.analysis}</div>
                </div>
              ) : (
                <div className="text-sm text-gray-500">Nog geen feedback. Lever eerst een antwoord in.</div>
              )}
              <div className="space-y-2">
                <div className="text-sm font-semibold">Tutor chat</div>
                <div className="space-y-2 max-h-[40vh] overflow-auto">
                  {chat.map((m, i) => (
                    <div key={i} className={`text-sm p-2 rounded-lg ${m.role === 'user' ? 'self-end' : ''} bg-white border`} style={{ color: '#111827', borderColor: toRgba(primaryColor, 0.15) }}>
                      <span className="font-semibold" style={{ color: primaryColor }}>{m.role === 'user' ? 'Jij: ' : 'Tutor: '}</span>
                      <div className="mt-1">
                        <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                          {m.text}
                        </ReactMarkdown>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <form className="p-4 border-t flex gap-2" style={{ borderColor: '#e5e7eb' }} onSubmit={async (e) => {
              e.preventDefault()
              const input = (e.currentTarget.elements.namedItem('tutorq2') as HTMLInputElement)
              const msg = input.value.trim(); if (!msg) return
              setChat(prev => [...prev, { role: 'user', text: msg }])
              input.disabled = true
              try {
                const res = await fetch('/api/exam-tutor', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ userMessage: msg }) })
                const data = await res.json(); if (!res.ok) throw new Error(data?.error || 'Tutor fout')
                setChat(prev => [...prev, { role: 'assistant', text: data.reply }])
              } catch {
                setChat(prev => [...prev, { role: 'assistant', text: 'De tutor is tijdelijk niet beschikbaar. Probeer later opnieuw.' }])
              } finally {
                input.disabled = false; input.value = ''
              }
            }}>
              <input name="tutorq2" placeholder="Stel je vraag aan de tutor…" className="flex-1 text-sm p-2 rounded-lg border" style={{ borderColor: '#d1d5db' }} />
              <button type="submit" className="text-sm px-3 py-2 rounded-lg font-semibold text-white" style={{ background: `linear-gradient(90deg, ${primaryColor}, ${secondaryColor})` }}>Stuur</button>
              <button type="button" className="text-sm px-3 py-2 rounded-lg font-semibold border" style={{ borderColor: '#d1d5db', color: '#374151' }} onClick={() => setShowFeedbackPanel(false)}>Sluiten</button>
            </form>
          </motion.div>
        </div>
      )}

      {/* Results overlay */}
      {showResults && (
        <div className="fixed inset-0 z-30 flex items-center justify-center" role="dialog" aria-modal="true">
          <div className="absolute inset-0" style={{ backgroundColor: toRgba(textColor as string, 0.35) }} onClick={() => setShowResults(false)} />
          <div className="relative w-full max-w-2xl rounded-2xl shadow-2xl p-6" style={{ backgroundColor: toRgba(primaryColor, 0.06), color: textColor, border: `1px solid ${toRgba(primaryColor, 0.25)}` }}>
            <div className="text-xl font-bold mb-4" style={{ color: primaryColor }}>Resultaten</div>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="rounded-lg p-4 border" style={{ borderColor: toRgba(primaryColor, 0.25) }}>
                <div className="text-sm font-semibold mb-1" style={{ color: primaryColor }}>Totaal</div>
                <div className="text-2xl font-bold">
                  {answers.reduce((s,a)=>s+a.points,0)} / {answers.reduce((s,a)=>s+a.max,0)}
                </div>
              </div>
              <div className="rounded-lg p-4 border" style={{ borderColor: toRgba(primaryColor, 0.25) }}>
                <div className="text-sm font-semibold mb-1" style={{ color: primaryColor }}>Per RTTI</div>
                {['reproduction','application','insight'].map(level => {
                  const pts = answers.filter(a=>a.rtti===level).reduce((s,a)=>s+a.points,0)
                  const mx = answers.filter(a=>a.rtti===level).reduce((s,a)=>s+a.max,0)
                  return <div key={level} className="text-sm">{level}: {pts} / {mx}</div>
                })}
              </div>
            </div>
            {/* Strengths/Weaknesses badges */}
            <div className="mt-4 flex flex-wrap gap-2">
              {['reproduction','application','insight'].map(level => {
                const pts = answers.filter(a=>a.rtti===level).reduce((s,a)=>s+a.points,0)
                const mx = answers.filter(a=>a.rtti===level).reduce((s,a)=>s+a.max,0)
                if (mx === 0) return null
                const ratio = mx ? pts / mx : 0
                const text = ratio >= 0.75 ? 'Sterk punt' : ratio <= 0.4 ? 'Verbeterpunt' : 'In ontwikkeling'
                const bg = ratio >= 0.75 ? toRgba(primaryColor, 0.2) : ratio <= 0.4 ? toRgba(primaryColor, 0.1) : toRgba(primaryColor, 0.15)
                return (
                  <span key={level} className="px-3 py-1 rounded-full text-sm font-semibold" style={{ backgroundColor: bg, color: primaryColor, border: `1px solid ${toRgba(primaryColor, 0.4)}` }}>
                    {level}: {text}
                  </span>
                )
              })}
            </div>
            <div className="mt-6 flex flex-wrap justify-end gap-3">
              <button className="px-5 py-3 rounded-xl font-semibold border" style={{ borderColor: toRgba(primaryColor, 0.5), color: primaryColor }} onClick={() => setShowResults(false)}>Sluiten</button>
              <button className="px-5 py-3 rounded-xl font-semibold border disabled:opacity-50" style={{ borderColor: toRgba(primaryColor, 0.5), color: primaryColor }} disabled={isRegenerating} onClick={async () => {
                try {
                  setIsRegenerating(true)
                  await fetch('/api/regenerate-exam', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
                    environmentId: shareUrl,
                    activityId: activity.id,
                    adaptivity: 'easier',
                    originalContent: (activity as any).originalContent,
                    config,
                    educationLevel: (activity as any).educationLevel
                  }) })
                  requestEnvironmentRefresh()
                } finally {
                  setIsRegenerating(false)
                  setCurrentIndex(0); setAnswers([]); setShowResults(false); setTimerSeconds(config?.timing?.type === 'total' ? (config?.timing?.seconds ?? 20*60) : null)
                }
              }}>Herstart (makkelijker)</button>
              <button className="px-5 py-3 rounded-xl font-semibold text-white disabled:opacity-50" style={{ background: `linear-gradient(90deg, ${primaryColor}, ${secondaryColor})` }} disabled={isRegenerating} onClick={async () => {
                try {
                  setIsRegenerating(true)
                  await fetch('/api/regenerate-exam', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
                    environmentId: shareUrl,
                    activityId: activity.id,
                    adaptivity: 'harder',
                    originalContent: (activity as any).originalContent,
                    config,
                    educationLevel: (activity as any).educationLevel
                  }) })
                  requestEnvironmentRefresh()
                } finally {
                  setIsRegenerating(false)
                  setCurrentIndex(0); setAnswers([]); setShowResults(false); setTimerSeconds(config?.timing?.type === 'total' ? (config?.timing?.seconds ?? 20*60) : null)
                }
              }}>Herstart (moeilijker)</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}


