// 🎯 Server-Sent Events Progress Utility
// Separated from API route to avoid Next.js export conflicts

interface ProgressEvent {
  type: 'progress' | 'step_start' | 'step_complete' | 'step_error' | 'complete' | 'error'
  stepId: string
  stepTitle: string
  stepDescription?: string
  progress: number // 0-100
  timestamp: number
  error?: string
}

// Store active streams (in production, use Redis or similar)
const activeStreams = new Map<string, {
  controller: ReadableStreamDefaultController
  cleanup: () => void
}>()

// 🎯 Register a new SSE stream
export function registerSSEStream(sessionId: string, controller: ReadableStreamDefaultController, cleanup: () => void) {
  activeStreams.set(sessionId, { controller, cleanup })
  console.log('📡 SSE: Registered stream for session:', sessionId)
}

// 🎯 Unregister an SSE stream
export function unregisterSSEStream(sessionId: string) {
  if (activeStreams.has(sessionId)) {
    activeStreams.delete(sessionId)
    console.log('🧹 SSE: Unregistered stream for session:', sessionId)
  }
}

// 🎯 Helper function to check if a stream is active
export function isStreamActive(sessionId: string): boolean {
  return activeStreams.has(sessionId)
}

// 🎯 Helper function to wait for stream to become active
export async function waitForStreamActive(sessionId: string, maxWaitMs: number = 5000): Promise<boolean> {
  const startTime = Date.now()
  while (Date.now() - startTime < maxWaitMs) {
    if (isStreamActive(sessionId)) {
      console.log(`✅ SSE: Stream confirmed active for session ${sessionId}`)
      return true
    }
    await new Promise(resolve => setTimeout(resolve, 100)) // Check every 100ms
  }
  console.warn(`⏰ SSE: Timeout waiting for stream to become active for session ${sessionId}`)
  return false
}

// 🎯 Helper function to send progress updates to a specific session
export function sendProgressUpdate(sessionId: string, event: ProgressEvent) {
  const stream = activeStreams.get(sessionId)
  
  if (!stream) {
    // Use info level instead of warn for early events (stream might still be connecting)
    console.log(`📡 SSE: Stream not ready yet for session ${sessionId}, event: ${event.type}`)
    return false
  }

  const eventData = `data: ${JSON.stringify(event)}\n\n`
  
  try {
    stream.controller.enqueue(new TextEncoder().encode(eventData))
    console.log(`📤 SSE: Sent progress update for session ${sessionId}:`, event.type, event.stepTitle)
    return true
  } catch (error) {
    console.error(`❌ SSE: Error sending progress update for session ${sessionId}:`, error)
    stream.cleanup()
    return false
  }
}

// 🎯 Helper function to complete and close a session
export function completeProgressSession(sessionId: string, success: boolean = true, error?: string) {
  const stream = activeStreams.get(sessionId)
  
  if (!stream) {
    console.warn(`⚠️ SSE: No active stream to complete for session ${sessionId}`)
    return
  }

  const finalEvent: ProgressEvent = {
    type: success ? 'complete' : 'error',
    stepId: 'final',
    stepTitle: success ? 'Generatie voltooid!' : 'Generatie gefaald',
    stepDescription: error || 'Preview is gereed voor feedback',
    progress: success ? 100 : 0,
    timestamp: Date.now(),
    ...(error && { error })
  }

  const eventData = `data: ${JSON.stringify(finalEvent)}\n\n`
  
  try {
    stream.controller.enqueue(new TextEncoder().encode(eventData))
    console.log(`✅ SSE: Completed session ${sessionId} with success: ${success}`)
  } catch (error) {
    console.error(`❌ SSE: Error sending completion event for session ${sessionId}:`, error)
  }
  
  // Close stream after a short delay
  setTimeout(() => {
    if (activeStreams.has(sessionId)) {
      const currentStream = activeStreams.get(sessionId)
      if (currentStream) {
        currentStream.cleanup()
      }
    }
  }, 1000)
}

// 🎯 Cleanup function for when server restarts
export function cleanupAllStreams() {
  console.log(`🧹 SSE: Cleaning up ${activeStreams.size} active streams`)
  activeStreams.forEach((stream, sessionId) => {
    console.log(`🧹 SSE: Cleaning up stream for session: ${sessionId}`)
    stream.cleanup()
  })
  activeStreams.clear()
} 