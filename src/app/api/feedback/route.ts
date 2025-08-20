import { NextRequest, NextResponse } from 'next/server';
import { addBuilderRatingFeedback } from '../../../../lib/database';

/**
 * POST /api/feedback
 * Submit builder feedback for a learning environment
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    const { 
      environmentId, 
      rating, 
      feedback, 
      suggestedChanges 
    } = body;

    // Basic validation
    if (!environmentId || typeof rating !== 'number') {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Missing required fields: environmentId and rating are required' 
        },
        { status: 400 }
      );
    }

    if (rating < 1 || rating > 5) {
      return NextResponse.json(
        { success: false, error: 'Rating must be between 1 and 5' },
        { status: 400 }
      );
    }

    // Ensure arrays are properly formatted
    const cleanSuggestedChanges = Array.isArray(suggestedChanges) ? suggestedChanges : [];
    const cleanFeedback = typeof feedback === 'string' ? feedback : '';

    const result = await addBuilderRatingFeedback({
      environmentId,
      rating,
      feedback: cleanFeedback,
      suggestedChanges: cleanSuggestedChanges,
    });

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Feedback succesvol ontvangen',
      data: result.data,
    }, { status: 201 });

  } catch (error) {
    console.error('API error submitting feedback:', error);
    return NextResponse.json(
      { success: false, error: 'Invalid request body' },
      { status: 400 }
    );
  }
}

/**
 * GET /api/feedback?environmentId={id}
 * Get feedback for a learning environment (optional for admin use)
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const environmentId = searchParams.get('environmentId');

    if (!environmentId) {
      return NextResponse.json(
        { success: false, error: 'environmentId parameter is required' },
        { status: 400 }
      );
    }

    // Import here to avoid circular dependency issues
    const { getBuilderFeedback } = await import('../../../../lib/database');
    const result = await getBuilderFeedback(environmentId);

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data: result.data,
    });

  } catch (error) {
    console.error('API error fetching feedback:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
} 