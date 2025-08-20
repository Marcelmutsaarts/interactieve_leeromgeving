import { NextResponse } from 'next/server';
import { testDatabaseConnection } from '../../../../lib/database';

/**
 * GET /api/health
 * Health check endpoint - test database connectivity
 */
export async function GET() {
  try {
    const dbTest = await testDatabaseConnection();
    
    const health = {
      status: 'ok',
      timestamp: new Date().toISOString(),
      database: dbTest.success ? 'connected' : 'disconnected',
      environment: process.env.NODE_ENV || 'unknown',
    };

    if (!dbTest.success) {
      return NextResponse.json({
        ...health,
        status: 'error',
        error: dbTest.error,
      }, { status: 503 });
    }

    return NextResponse.json(health);

  } catch (error) {
    console.error('Health check error:', error);
    return NextResponse.json({
      status: 'error',
      timestamp: new Date().toISOString(),
      error: 'Health check failed',
    }, { status: 500 });
  }
} 