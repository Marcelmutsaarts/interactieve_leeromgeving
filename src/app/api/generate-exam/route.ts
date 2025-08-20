import { NextRequest, NextResponse } from 'next/server'
import { generateExamCaseNarrative, generateExamQuestionsFromCase } from '../../../../lib/openrouter'
import { supabase } from '../../../../lib/supabase'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    let { topic, config, educationLevel, sourceContent, environmentId } = body as {
      topic?: string
      config?: any
      educationLevel?: string
      sourceContent?: string
      environmentId?: string
    }

    // Attempt to hydrate from environment if provided or if fields are missing
    if ((!topic || !sourceContent) && environmentId) {
      const { data: env, error } = await supabase
        .from('learning_environments')
        .select('*')
        .eq('id', environmentId)
        .single()
      if (!error && env) {
        const envContent = (env.content && env.content.sourceContent) || env.source_content || ''
        const envTopic = (env.content?.metadata?.topic) || env.title || ''
        topic = topic && topic.trim() ? topic : (envTopic || '').toString()
        sourceContent = sourceContent && sourceContent.trim() ? sourceContent : (envContent || '').toString()
      }
    }

    console.log('[exam] generate-exam: request received', {
      hasSourceContent: !!sourceContent,
      sourceContentLen: sourceContent ? String(sourceContent).length : 0,
      topicPreview: topic ? String(topic).slice(0, 60) : null,
      distribution: config?.distribution,
      includeCases: config?.includeCases
    })
    if (!topic) {
      return NextResponse.json({ error: 'Missing topic' }, { status: 400 })
    }

    // --- Two-phase generation: case -> questions ---
    const includeCases = config?.includeCases === undefined ? true : !!config?.includeCases
    const dist = config?.distribution || { reproduction: 2, application: 2, insight: 1 }
    const total = (config?.totalQuestions && config.totalQuestions > 0) ? config.totalQuestions : (dist.reproduction + dist.application + dist.insight)

    // Phase A: narrative case (with simple retry validation)
    // Derive keyword anchors from sourceContent (simple heuristic)
    const deriveKeywords = (text?: string): string[] => {
      const src = String(text || '')
      const words = src.replace(/[^\p{L}0-9\s-]/gu, ' ').split(/\s+/).filter(w => w.length > 3)
      // take frequent-ish terms
      const counts: Record<string, number> = {}
      for (const w of words) counts[w.toLowerCase()] = (counts[w.toLowerCase()] || 0) + 1
      return Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([w])=>w)
    }
    const keywordAnchors = deriveKeywords(sourceContent)

    let { caseText, title } = await generateExamCaseNarrative({ topic, sourceContent, educationLevel, preferredModel: 'google/gemini-2.5-flash', requiredKeywords: keywordAnchors })
    const sanitize = (s: string) => String(s || '').replace(/\s+/g, ' ').trim()
    const isQuestionLike = (s: string) => /\?|^(Welke|Wat|Waarom|Beschrijf|Leg uit|Noem)/i.test(s.trim())
    const wc = (s: string) => sanitize(s).split(/\s+/).filter(Boolean).length
    let tries = 0
    while (tries < 2 && (!caseText || isQuestionLike(caseText) || wc(caseText) < 110)) {
      tries++
      const regen = await generateExamCaseNarrative({ topic, sourceContent, educationLevel, preferredModel: 'google/gemini-2.5-flash' })
      caseText = regen.caseText
      title = regen.title
    }
    caseText = sanitize(caseText) || sanitize(String(sourceContent || topic || ''))

    // Phase B: questions from case
    const { questions } = await generateExamQuestionsFromCase({
      caseText,
      topic,
      sourceContent,
      distribution: dist,
      allowedDifficulties: config?.allowedDifficulties,
      totalQuestions: total,
      educationLevel,
      preferredModel: 'google/gemini-2.5-flash',
      requiredKeywords: keywordAnchors
    })

    const content = {
      meta: { topic, educationLevel, sourceContent },
      cases: includeCases ? [{ id: 'case-1', title: title || 'Casus', text: caseText, questions }] : [],
      questions: includeCases ? [] : questions,
      config
    }
    const activity = { id: 'exam-1', type: 'exam-questions', title: 'Examenvragen', description: 'Samengestelde examenopdracht', content }
    return NextResponse.json({ success: true, activity })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Internal error' }, { status: 500 })
  }
}


