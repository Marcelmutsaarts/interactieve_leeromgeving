import { NextRequest, NextResponse } from 'next/server';
import { generateLearningContent, GenerationRequest } from '../../../../lib/openrouter';
import { getLearningEnvironmentByShareUrl } from '../../../../lib/database';

/**
 * POST /api/regenerate
 * Regenerate a specific activity based on feedback
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    const { 
      environmentId, 
      activityId, 
      feedback, 
      originalContent 
    } = body;

    // Basic validation
    if (!environmentId || !activityId || !feedback) {
      return NextResponse.json(
        { error: 'environmentId, activityId, and feedback are required' },
        { status: 400 }
      );
    }

    // Create a focused regeneration request based on feedback
    // We'll use the original content and feedback to regenerate
    const regenerationPrompt = `
You are helping a teacher improve their learning activity. Here's the situation:

ORIGINAL SOURCE CONTENT:
${originalContent}

FEEDBACK FROM TEACHER:
"${feedback}"

ACTIVITY ID TO IMPROVE: ${activityId}

Based on this feedback, please regenerate an improved version of the activity. Make specific improvements based on the teacher's feedback while keeping the same activity structure and type.

Generate exactly ONE activity that addresses the feedback provided.
    `;

    // Use a simple generation request focused on improvement
    const generationRequest: GenerationRequest = {
      content: regenerationPrompt,
      activityTypes: ['theory'], // Default type, will be overridden by AI based on context
      teacherName: 'Teacher',
      schoolName: undefined,
      difficulty: 'medium',
      colorTheme: '#8B5CF6'
    };

    console.log('Regenerating activity with feedback:', feedback);
    const generationResult = await generateLearningContent(generationRequest);

    if (!generationResult.activities || generationResult.activities.length === 0) {
      return NextResponse.json(
        { error: 'Failed to regenerate activity' },
        { status: 500 }
      );
    }

    // Get the regenerated activity and preserve the original ID
    const regeneratedActivity = {
      ...generationResult.activities[0],
      id: activityId // Keep the same ID for consistency
    };

    console.log('Activity regenerated successfully');

    return NextResponse.json({
      success: true,
      regeneratedActivity: regeneratedActivity,
      message: 'Activity successfully regenerated based on feedback'
    });

  } catch (error) {
    console.error('Regeneration error:', error);
    
    if (error instanceof Error) {
      return NextResponse.json(
        { error: `Regeneration failed: ${error.message}` },
        { status: 500 }
      );
    }
    
    return NextResponse.json(
      { error: 'Unexpected error during regeneration' },
      { status: 500 }
    );
  }
} 