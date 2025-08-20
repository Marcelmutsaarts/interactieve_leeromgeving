import { NextRequest, NextResponse } from 'next/server';
import { getActivityLeaderboard } from '../../../../../../lib/database';

/**
 * GET /api/leaderboard/[environmentId]/[activityId]
 * Haal de leaderboard op voor een specifieke activiteit
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ environmentId: string; activityId: string }> }
) {
  try {
    const { environmentId, activityId } = await params;
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '10');

    if (!environmentId || !activityId) {
      return NextResponse.json(
        { success: false, error: 'Environment ID and Activity ID are required' },
        { status: 400 }
      );
    }

    if (limit < 1 || limit > 100) {
      return NextResponse.json(
        { success: false, error: 'Limit must be between 1 and 100' },
        { status: 400 }
      );
    }

    const result = await getActivityLeaderboard(environmentId, activityId, limit);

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
    console.error('API error fetching leaderboard:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
} 