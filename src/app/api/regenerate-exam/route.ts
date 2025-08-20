import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '../../../../lib/supabase'
import { generateLearningContent } from '../../../../lib/openrouter'

export async function POST(request: NextRequest) {
  try {
    const { environmentId, activityId, adaptivity, originalContent, config, educationLevel } = await request.json()
    if (!environmentId || !activityId || !adaptivity) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // Fetch environment
    const { data: environment, error: envError } = await supabase
      .from('learning_environments')
      .select('*')
      .eq('id', environmentId)
      .single()

    if (envError || !environment) {
      return NextResponse.json({ error: 'Environment not found' }, { status: 404 })
    }

    const activities = environment.content?.activities || []
    const examActivity = activities.find((a: any) => a.id === activityId)
    if (!examActivity) {
      return NextResponse.json({ error: 'Exam activity not found' }, { status: 404 })
    }

    const sourceContent = originalContent || environment.content?.sourceContent || environment.source_content || environment.title || ''

    // Generate new variant with adaptivity hint in config
    const req = {
      content: sourceContent,
      activityTypes: ['exam-questions'],
      teacherName: environment.customization?.teacherName || 'Docent',
      schoolName: environment.customization?.schoolName,
      difficulty: environment.customization?.difficulty || 'medium',
      colorTheme: environment.customization?.primaryColor || '#7C3AED',
      educationLevel,
      activityConfigs: {
        'exam-questions': { ...(config || {}), adaptivity }
      }
    }

    const result = await generateLearningContent(req as any)
    const regenerated = result.activities.find(a => a.type === 'exam-questions')
    if (!regenerated) {
      return NextResponse.json({ error: 'Failed to regenerate exam activity' }, { status: 500 })
    }

    // Keep same activity id and title for continuity
    const regeneratedActivity = {
      ...examActivity,
      content: regenerated.content
    }

    const updatedActivities = activities.map((a: any) => a.id === activityId ? regeneratedActivity : a)
    const updatedContent = { ...environment.content, activities: updatedActivities }

    const { error: updateError } = await supabase
      .from('learning_environments')
      .update({ content: updatedContent, updated_at: new Date().toISOString() })
      .eq('id', environmentId)

    if (updateError) {
      return NextResponse.json({ error: 'Failed to update environment' }, { status: 500 })
    }

    return NextResponse.json({ success: true, regeneratedActivity, message: 'Nieuwe variant gegenereerd' })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Internal error' }, { status: 500 })
  }
}


