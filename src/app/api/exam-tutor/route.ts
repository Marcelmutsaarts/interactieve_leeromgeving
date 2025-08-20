import { NextRequest, NextResponse } from 'next/server'
import { chatWithExamTutor } from '../../../../lib/openrouter'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { systemContext, userMessage } = body || {}
    if (!userMessage) {
      return NextResponse.json({ error: 'Missing userMessage' }, { status: 400 })
    }
    const system = systemContext || 'Je bent een geduldige AI-docent. Geef concrete, helpende hints en voorbeelden voor examenvragen. Antwoord kort en duidelijk.'
    const reply = await chatWithExamTutor(system, userMessage)
    return NextResponse.json({ success: true, reply })
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || 'Unexpected error' }, { status: 500 })
  }
}


