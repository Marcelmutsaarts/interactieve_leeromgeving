import { useState, useEffect, useCallback, useRef } from 'react'
import { type ProgressStep, updateStepStatus } from './types'

interface SSEProgressEvent {
  type: 'connected' | 'progress' | 'step_start' | 'step_complete' | 'step_error' | 'complete' | 'error'
  stepId?: string
  stepTitle?: string
  stepDescription?: string
  progress?: number
  timestamp: number
  error?: string
  sessionId?: string
  message?: string
}

interface UseSSEProgressOptions {
  sessionId: string
  initialSteps: ProgressStep[]
  onComplete?: (success: boolean, error?: string) => void
  onError?: (error: string) => void
}

export function useSSEProgress({
  sessionId,
  initialSteps,
  onComplete,
  onError
}: UseSSEProgressOptions) {
  // 🔍 Debug what we receive
  console.log('🎬 useSSEProgress HOOK INIT:', {
    sessionId,
    initialStepsLength: initialSteps.length,
    initialSteps,
    timestamp: new Date().toISOString()
  })
  
  const [steps, setSteps] = useState<ProgressStep[]>(initialSteps)
  const [isConnected, setIsConnected] = useState(false)
  const [isComplete, setIsComplete] = useState(false)
  const [hasError, setHasError] = useState(false)

  // 🚀 CRITICAL FIX: Update steps when initialSteps changes
  useEffect(() => {
    if (initialSteps && initialSteps.length > 0) {
      console.log('🔄 useSSEProgress: Updating steps from initialSteps:', {
        previousLength: steps.length,
        newLength: initialSteps.length,
        newSteps: initialSteps
      })
      setSteps(initialSteps)
    }
  }, [initialSteps]) // Re-run when initialSteps changes
  
  // Use refs to track connection state and prevent multiple connections
  const eventSourceRef = useRef<EventSource | null>(null)
  const isConnectingRef = useRef(false)
  
  // 🎯 CRITICAL FIX: Use ref for steps to avoid closure issues in SSE handler
  const stepsRef = useRef<ProgressStep[]>(steps)
  
  // Update ref whenever steps state changes
  useEffect(() => {
    stepsRef.current = steps
    console.log('🔄 stepsRef updated:', {
      length: steps.length,
      stepIds: steps.map(s => s.id)
    })
  }, [steps])

  // 🚀 VERCEL FIX: Polling fallback function
  const startPollingMode = useCallback(() => {
    console.log('📊 Starting polling mode as SSE fallback')
    // Simple polling every 2 seconds until complete
    const pollInterval = setInterval(async () => {
      try {
        const response = await fetch(`/api/finalize?sessionId=${sessionId}&check=progress`)
        if (response.ok) {
          const data = await response.json()
          if (data.complete) {
            clearInterval(pollInterval)
            setIsComplete(true)
            onComplete?.(true)
          }
        }
      } catch (error) {
        console.error('Polling error:', error)
      }
    }, 2000)
    
    // Timeout after 2 minutes
    setTimeout(() => clearInterval(pollInterval), 120000)
  }, [sessionId, onComplete])

  // 🎯 Safe connection establishment with error handling
  const connectToSSE = useCallback(() => {
    if (isConnectingRef.current || eventSourceRef.current) {
      console.log('🔄 SSE: Already connecting or connected, skipping...')
      return
    }

    if (!sessionId) {
      console.log('⚠️ SSE: No sessionId provided, skipping connection')
      return
    }

    console.log('🚀 SSE: Establishing connection for session:', sessionId)
    isConnectingRef.current = true

    // 🚀 VERCEL FIX: SSE timeout fallback
    const sseTimeout = setTimeout(() => {
      if (!isConnected) {
        console.log('⏰ SSE: Connection timeout after 10s, falling back to polling')
        eventSourceRef.current?.close()
        eventSourceRef.current = null
        isConnectingRef.current = false
        startPollingMode()
      }
    }, 10000)

    try {
      const eventSource = new EventSource(`/api/generation-progress?sessionId=${sessionId}`)
      eventSourceRef.current = eventSource

      eventSource.onopen = () => {
        console.log('✅ SSE: Connection established for session:', sessionId)
        setIsConnected(true)
        isConnectingRef.current = false
        clearTimeout(sseTimeout) // Clear timeout on success
      }

      eventSource.onmessage = (event) => {
        try {
          const data: SSEProgressEvent = JSON.parse(event.data)
          console.log('📥 SSE: Received event:', data.type, data.stepTitle)

          switch (data.type) {
            case 'connected':
              console.log('🎉 SSE: Successfully connected to progress stream')
              break

            case 'step_start':
              if (data.stepId) {
                // 🎯 Use current steps from ref to avoid closure issues
                const currentSteps = stepsRef.current
                console.log('🏁 SSE: Starting step:', {
                  stepId: data.stepId,
                  stepTitle: data.stepTitle,
                  availableStepIds: currentSteps.map(s => s.id),
                  stepExists: currentSteps.some(s => s.id === data.stepId)
                })
                setSteps(prev => {
                  const updated = updateStepStatus(prev, data.stepId!, 'active', Date.now())
                  console.log('🔄 SSE: Updated steps for step_start:', {
                    stepId: data.stepId,
                    beforeCount: prev.length,
                    afterCount: updated.length,
                    activeSteps: updated.filter(s => s.status === 'active').map(s => s.id)
                  })
                  return updated
                })
              }
              break

            case 'step_complete':
              if (data.stepId) {
                // 🎯 Use current steps from ref to avoid closure issues
                const currentSteps = stepsRef.current
                console.log('✅ SSE: Completing step:', {
                  stepId: data.stepId,
                  stepTitle: data.stepTitle,
                  availableStepIds: currentSteps.map(s => s.id),
                  stepExists: currentSteps.some(s => s.id === data.stepId)
                })
                setSteps(prev => {
                  const updated = updateStepStatus(prev, data.stepId!, 'completed', undefined, Date.now())
                  console.log('🔄 SSE: Updated steps for step_complete:', {
                    stepId: data.stepId,
                    beforeCompleted: prev.filter(s => s.status === 'completed').length,
                    afterCompleted: updated.filter(s => s.status === 'completed').length,
                    completedSteps: updated.filter(s => s.status === 'completed').map(s => s.id)
                  })
                  return updated
                })
              }
              break

            case 'step_error':
              if (data.stepId) {
                setSteps(prev => updateStepStatus(prev, data.stepId!, 'error'))
                setHasError(true)
                onError?.(data.error || 'Stap gefaald')
              }
              break

            case 'complete':
              console.log('🎊 SSE: Generation completed successfully')
              setIsComplete(true)
              onComplete?.(true)
              break

            case 'error':
              console.error('❌ SSE: Generation failed:', data.error)
              setHasError(true)
              setIsComplete(true)
              onComplete?.(false, data.error)
              break
          }
        } catch (parseError) {
          console.error('❌ SSE: Error parsing event data:', parseError)
        }
      }

      eventSource.onerror = (error) => {
        console.error('❌ SSE: Connection error for session:', sessionId, error)
        setIsConnected(false)
        isConnectingRef.current = false
        
        // Don't immediately retry - let the caller handle reconnection
        if (!isComplete && !hasError) {
          onError?.('Connection lost tijdens generatie')
        }
      }

    } catch (error) {
      console.error('❌ SSE: Failed to establish connection:', error)
      isConnectingRef.current = false
      onError?.('Kon geen verbinding maken met progress updates')
    }
  }, [sessionId]) // Only depend on sessionId to prevent connection thrashing

  // 🎯 Safe cleanup function with error catching
  const cleanup = useCallback(() => {
    console.log('🧹 SSE: Cleaning up connection for session:', sessionId)
    
    if (eventSourceRef.current) {
      try {
        eventSourceRef.current.close()
        console.log('✅ SSE: Connection closed successfully')
      } catch (error) {
        console.error('❌ SSE: Error closing connection:', error)
      } finally {
        eventSourceRef.current = null
        setIsConnected(false)
        isConnectingRef.current = false
      }
    }
  }, []) // No dependencies to prevent recreation

  // 🎯 Effect to establish connection (only when sessionId changes)
  useEffect(() => {
    if (!sessionId) return
    
    connectToSSE()
    
    return cleanup
  }, [sessionId]) // Only depend on sessionId

  // 🎯 Reconnection function for manual retry
  const reconnect = useCallback(() => {
    cleanup()
    setTimeout(connectToSSE, 1000) // Small delay before reconnecting
  }, [cleanup, connectToSSE])

  return {
    steps,
    isConnected,
    isComplete,
    hasError,
    reconnect,
    cleanup,
    // Helper computed values
    completedSteps: steps.filter(s => s.status === 'completed').length,
    totalSteps: steps.length,
    progressPercentage: Math.round((steps.filter(s => s.status === 'completed').length / steps.length) * 100)
  }
} 