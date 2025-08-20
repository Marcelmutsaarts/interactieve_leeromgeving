import { NextRequest, NextResponse } from 'next/server';
import { diagnoseEnvironment } from '../../../../../../lib/database';

/**
 * GET /api/debug/environment/[environmentId]
 * Debug endpoint for troubleshooting environment data consistency issues
 * Only available in development/testing
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ environmentId: string }> }
) {
  try {
    const { environmentId } = await params;

    if (!environmentId) {
      return NextResponse.json(
        { error: 'Environment ID is required' },
        { status: 400 }
      );
    }

    const diagnostics = await diagnoseEnvironment(environmentId);

    return NextResponse.json({
      success: true,
      diagnostics,
      timestamp: new Date().toISOString(),
      endpoint: 'debug/environment'
    });

  } catch (error) {
    console.error('Debug API error:', error);
    return NextResponse.json(
      { error: 'Debug API error', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
} 