import { NextRequest, NextResponse } from 'next/server'
import { getExamFeedback } from '../../../../lib/openrouter'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { questionPrompt, markingGuide, maxPoints, studentAnswer, questionType, wasCorrect } = body || {}
    if (!questionPrompt || !studentAnswer) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }
    const result = await getExamFeedback({ questionPrompt, markingGuide, maxPoints, studentAnswer, questionType, wasCorrect })
    return NextResponse.json({ success: true, feedback: result })
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || 'Unexpected error' }, { status: 500 })
  }
}


