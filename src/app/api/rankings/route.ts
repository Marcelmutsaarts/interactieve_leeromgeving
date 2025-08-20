import { NextRequest, NextResponse } from 'next/server';
import { addRanking } from '../../../../lib/database';

/**
 * POST /api/rankings
 * Voeg een nieuwe score toe aan de leaderboard
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    const { 
      environmentId, 
      activityId, 
      playerName, 
      score, 
      maxScore, 
      timeSpent 
    } = body;

    // Basic validation
    if (!environmentId || !activityId || !playerName || 
        score === undefined || maxScore === undefined || timeSpent === undefined) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Missing required fields: environmentId, activityId, playerName, score, maxScore, timeSpent' 
        },
        { status: 400 }
      );
    }

    // Validate data types
    if (typeof score !== 'number' || typeof maxScore !== 'number' || typeof timeSpent !== 'number') {
      return NextResponse.json(
        { success: false, error: 'Score, maxScore, and timeSpent must be numbers' },
        { status: 400 }
      );
    }

    if (score < 0 || maxScore <= 0 || timeSpent < 0) {
      return NextResponse.json(
        { success: false, error: 'Invalid score values' },
        { status: 400 }
      );
    }

    if (playerName.trim().length === 0) {
      return NextResponse.json(
        { success: false, error: 'Player name cannot be empty' },
        { status: 400 }
      );
    }

    const result = await addRanking({
      environmentId,
      activityId,
      playerName: playerName.trim(),
      score,
      maxScore,
      timeSpent,
    });

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data: result.data,
    }, { status: 201 });

  } catch (error) {
    console.error('API error adding ranking:', error);
    return NextResponse.json(
      { success: false, error: 'Invalid request body' },
      { status: 400 }
    );
  }
} 