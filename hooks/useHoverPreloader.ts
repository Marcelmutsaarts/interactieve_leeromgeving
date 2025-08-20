import { useCallback, useRef } from 'react'
import { preloadActivity } from '../src/components/activities/activity-loader'

interface UseHoverPreloaderOptions {
  activityType: string
  delay?: number // milliseconds to delay preload
  disabled?: boolean
}

export function useHoverPreloader({ 
  activityType, 
  delay = 200, // 200ms default
  disabled = false 
}: UseHoverPreloaderOptions) {
  const timeoutRef = useRef<NodeJS.Timeout | null>(null)
  const preloadedRef = useRef(false)

  const handleMouseEnter = useCallback(() => {
    if (disabled || preloadedRef.current) return

    timeoutRef.current = setTimeout(() => {
      try {
        console.log(`🎯 HOVER PRELOAD: Starting preload for ${activityType}`)
        preloadActivity(activityType)
        preloadedRef.current = true
        console.log(`✅ HOVER PRELOAD: Completed for ${activityType}`)
      } catch (error) {
        console.warn(`⚠️ HOVER PRELOAD: Failed for ${activityType}:`, error)
      }
    }, delay)
  }, [activityType, delay, disabled])

  const handleMouseLeave = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
      timeoutRef.current = null
    }
  }, [])

  const forcePreload = useCallback(() => {
    if (disabled || preloadedRef.current) return
    
    try {
      preloadActivity(activityType)
      preloadedRef.current = true
      console.log(`🔥 FORCE PRELOAD: Completed for ${activityType}`)
    } catch (error) {
      console.warn(`⚠️ FORCE PRELOAD: Failed for ${activityType}:`, error)
    }
  }, [activityType, disabled])

  return { 
    handleMouseEnter, 
    handleMouseLeave, 
    forcePreload,
    isPreloaded: preloadedRef.current
  }
}

export default useHoverPreloader