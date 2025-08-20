import { useEffect, useCallback } from 'react'
import { preloadActivity } from '../src/components/activities/activity-loader'

interface UseIdlePreloaderOptions {
  activityTypes: string[]
  idleTime?: number // milliseconds to wait before preloading
  disabled?: boolean
}

export function useIdlePreloader({ 
  activityTypes, 
  idleTime = 5000, // 5 seconds default
  disabled = false 
}: UseIdlePreloaderOptions) {
  const preloadActivities = useCallback(() => {
    if (disabled) return
    
    console.log('🚀 IDLE PRELOAD: Starting preload for activities:', activityTypes)
    
    activityTypes.forEach(type => {
      try {
        preloadActivity(type)
        console.log(`✅ IDLE PRELOAD: Queued ${type}`)
      } catch (error) {
        console.warn(`⚠️ IDLE PRELOAD: Failed to preload ${type}:`, error)
      }
    })
  }, [activityTypes, disabled])

  useEffect(() => {
    if (disabled) return

    let timeoutId: NodeJS.Timeout
    let lastActivity = Date.now()

    const resetTimer = () => {
      clearTimeout(timeoutId)
      lastActivity = Date.now()
      
      timeoutId = setTimeout(() => {
        const timeSinceLastActivity = Date.now() - lastActivity
        
        if (timeSinceLastActivity >= idleTime) {
          preloadActivities()
        }
      }, idleTime)
    }

    // Events that indicate user activity
    const events = [
      'mousedown',
      'mousemove', 
      'keypress',
      'scroll',
      'touchstart',
      'click'
    ]

    // Start initial timer
    resetTimer()

    // Add event listeners
    events.forEach(event => {
      document.addEventListener(event, resetTimer, true)
    })

    return () => {
      clearTimeout(timeoutId)
      events.forEach(event => {
        document.removeEventListener(event, resetTimer, true)
      })
    }
  }, [idleTime, preloadActivities, disabled])

  return { preloadActivities }
}

export default useIdlePreloader