import { NextRequest, NextResponse } from 'next/server';

export async function GET() {
  console.log('🧪 TEST ENDPOINT - /api/check-answer-test called');
  
  return NextResponse.json({
    success: true,
    message: 'API is working!',
    timestamp: new Date().toISOString(),
    hasOpenRouterKey: !!process.env.OPENROUTER_API_KEY
  });
}

export async function POST(request: NextRequest) {
  console.log('🧪 TEST ENDPOINT - POST /api/check-answer-test called');
  
  try {
    const body = await request.json();
    console.log('✅ Body parsed:', body);
    
    return NextResponse.json({
      success: true,
      message: 'POST test successful!',
      receivedBody: body,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('❌ Test endpoint error:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : String(error)
    }, { status: 500 });
  }
} 