/**
 * Performance Monitor Component
 * Shows performance metrics in development mode
 */

'use client'

import React, { useState, useEffect, useRef } from 'react'
import { logger } from '@/utils/logger'

interface PerformanceMetrics {
  bundleSize: string
  initialLoad: number
  componentMounts: number
  rerenders: number
  memoryUsage: string
}

export function PerformanceMonitor() {
  const [metrics, setMetrics] = useState<PerformanceMetrics>({
    bundleSize: 'Calculating...',
    initialLoad: 0,
    componentMounts: 0,
    rerenders: 0,
    memoryUsage: '0 MB'
  })

  const mountCountRef = useRef(0)
  const rerenderCountRef = useRef(0)
  const startTimeRef = useRef(Date.now())

  // Track component mounts
  useEffect(() => {
    mountCountRef.current += 1
    setMetrics(prev => ({
      ...prev,
      componentMounts: mountCountRef.current
    }))

    // Log mount for development
    logger.debug('PerformanceMonitor: Component mounted', {
      mountCount: mountCountRef.current
    })

    return () => {
      logger.debug('PerformanceMonitor: Component unmounted')
    }
  }, [])

  // Track rerenders
  useEffect(() => {
    rerenderCountRef.current += 1
    setMetrics(prev => ({
      ...prev,
      rerenders: rerenderCountRef.current
    }))
  })

  // Monitor performance metrics
  useEffect(() => {
    const measurePerformance = () => {
      // Initial load time
      if (typeof window !== 'undefined') {
        const loadTime = Date.now() - startTimeRef.current
        
        // Memory usage (approximation)
        let memoryUsage = '0 MB'
        if ('memory' in performance) {
          const memory = (performance as any).memory
          if (memory && memory.usedJSHeapSize) {
            memoryUsage = `${Math.round(memory.usedJSHeapSize / 1024 / 1024)} MB`
          }
        }

        // Bundle size estimation (rough approximation)
        const bundleSize = document.scripts.length > 0 
          ? `~${Math.round(document.scripts.length * 50)}KB (estimated)` 
          : 'Unknown'

        setMetrics(prev => ({
          ...prev,
          bundleSize,
          initialLoad: loadTime,
          memoryUsage
        }))
      }
    }

    measurePerformance()
    const interval = setInterval(measurePerformance, 2000)

    return () => clearInterval(interval)
  }, [])

  // Only show in development
  if (process.env.NODE_ENV !== 'development') {
    return null
  }

  return (
    <div className="fixed bottom-4 right-4 bg-black/80 text-white text-xs p-3 rounded-lg font-mono z-50 max-w-xs">
      <div className="font-bold text-green-400 mb-2">⚡ Performance Metrics</div>
      <div className="space-y-1">
        <div>Bundle: {metrics.bundleSize}</div>
        <div>Load: {metrics.initialLoad}ms</div>
        <div>Mounts: {metrics.componentMounts}</div>
        <div>Renders: {metrics.rerenders}</div>
        <div>Memory: {metrics.memoryUsage}</div>
      </div>
      <div className="text-gray-400 text-xs mt-2">
        Dev mode only
      </div>
    </div>
  )
}