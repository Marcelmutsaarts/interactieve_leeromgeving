import { NextRequest } from 'next/server'
import { registerSSEStream, unregisterSSEStream } from '../../../../lib/sse-progress'

// 🚀 VERCEL FIX: Force Node.js runtime for SSE compatibility  
// Edge Runtime doesn't support ReadableStream SSE properly
export const runtime = 'nodejs'

// 🎯 Server-Sent Events endpoint for real-time generation progress
// This endpoint streams progress updates to the client during AI generation

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const sessionId = searchParams.get('sessionId')
  
  if (!sessionId) {
    return new Response('Session ID required', { status: 400 })
  }

  console.log('🚀 SSE: Starting progress stream for session:', sessionId)

  // Define cleanup function outside stream scope
  const cleanup = (controller?: ReadableStreamDefaultController) => {
    console.log('🧹 SSE: Cleaning up stream for session:', sessionId)
    try {
      if (controller) {
        controller.close()
      }
    } catch (error) {
      console.error('Error closing SSE controller:', error)
    }
    // Remove from active streams after cleanup to avoid circular dependency
    unregisterSSEStream(sessionId)
  }

  // Create readable stream for SSE
  const stream = new ReadableStream({
    start(controller) {
      console.log('📡 SSE: Stream started for session:', sessionId)
      
      registerSSEStream(sessionId, controller, () => cleanup(controller))

      // Send initial connection event
      const welcomeEvent = `data: ${JSON.stringify({
        type: 'connected',
        sessionId,
        timestamp: Date.now(),
        message: 'Progress stream connected'
      })}\n\n`
      
      try {
        controller.enqueue(new TextEncoder().encode(welcomeEvent))
      } catch (error) {
        console.error('Error sending welcome event:', error)
        cleanup(controller)
      }
    },
    
    cancel() {
      console.log('❌ SSE: Stream cancelled for session:', sessionId)
      cleanup()
    }
  })

  // Set SSE headers
  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Cache-Control'
    }
  })
} 