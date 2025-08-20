/**
 * Loading Skeleton Components
 * Provides immediate visual feedback while content loads
 */

'use client'

import React from 'react'
import { motion } from 'framer-motion'

interface LoadingSkeletonProps {
  className?: string
  variant?: 'card' | 'text' | 'button' | 'activity'
  count?: number
}

export function LoadingSkeleton({ 
  className = '', 
  variant = 'card', 
  count = 1 
}: LoadingSkeletonProps) {
  const skeletons = Array(count).fill(0).map((_, index) => (
    <SkeletonItem key={index} variant={variant} className={className} />
  ))

  return <>{skeletons}</>
}

function SkeletonItem({ variant, className }: { variant: string; className: string }) {
  const baseClasses = "animate-pulse bg-gradient-to-r from-gray-200 via-gray-300 to-gray-200 bg-[length:200%_100%] rounded"
  
  switch (variant) {
    case 'card':
      return (
        <div className={`${baseClasses} h-48 w-full ${className}`}>
          <div className="p-6 space-y-4">
            <div className="h-4 bg-gray-300 rounded w-3/4"></div>
            <div className="space-y-2">
              <div className="h-3 bg-gray-300 rounded"></div>
              <div className="h-3 bg-gray-300 rounded w-5/6"></div>
            </div>
          </div>
        </div>
      )
    
    case 'activity':
      return (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className={`${baseClasses} h-64 w-full border border-gray-200 ${className}`}
        >
          <div className="p-6 space-y-4">
            {/* Header */}
            <div className="flex items-center space-x-3">
              <div className="h-8 w-8 bg-gray-300 rounded-full"></div>
              <div className="h-5 bg-gray-300 rounded w-32"></div>
            </div>
            
            {/* Content */}
            <div className="space-y-3">
              <div className="h-4 bg-gray-300 rounded w-full"></div>
              <div className="h-4 bg-gray-300 rounded w-4/5"></div>
              <div className="h-4 bg-gray-300 rounded w-3/5"></div>
            </div>
            
            {/* Button */}
            <div className="pt-4">
              <div className="h-10 bg-gray-300 rounded w-24"></div>
            </div>
          </div>
        </motion.div>
      )
    
    case 'text':
      return (
        <div className={`space-y-2 ${className}`}>
          <div className={`${baseClasses} h-4 w-full`}></div>
          <div className={`${baseClasses} h-4 w-4/5`}></div>
          <div className={`${baseClasses} h-4 w-3/5`}></div>
        </div>
      )
    
    case 'button':
      return (
        <div className={`${baseClasses} h-10 w-24 ${className}`}></div>
      )
    
    default:
      return (
        <div className={`${baseClasses} h-4 w-full ${className}`}></div>
      )
  }
}

/**
 * Activity Cards Loading State
 */
export function ActivityLoadingCards() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <LoadingSkeleton variant="activity" count={4} />
    </div>
  )
}

/**
 * Progressive Loading Container
 * Shows skeleton, then partial content, then full content
 */
interface ProgressiveLoadingProps {
  isLoading: boolean
  hasPartialContent: boolean
  children: React.ReactNode
  skeletonVariant?: 'card' | 'activity'
  skeletonCount?: number
}

export function ProgressiveLoading({
  isLoading,
  hasPartialContent,
  children,
  skeletonVariant = 'activity',
  skeletonCount = 1
}: ProgressiveLoadingProps) {
  if (isLoading && !hasPartialContent) {
    return <LoadingSkeleton variant={skeletonVariant} count={skeletonCount} />
  }
  
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
    >
      {children}
    </motion.div>
  )
}

/**
 * Smart Loading State Hook
 */
export function useProgressiveLoading(totalItems: number) {
  const [loadedItems, setLoadedItems] = React.useState(0)
  const [isComplete, setIsComplete] = React.useState(false)
  
  const markItemLoaded = React.useCallback(() => {
    setLoadedItems(prev => {
      const next = prev + 1
      if (next >= totalItems) {
        setIsComplete(true)
      }
      return next
    })
  }, [totalItems])
  
  const reset = React.useCallback(() => {
    setLoadedItems(0)
    setIsComplete(false)
  }, [])
  
  return {
    loadedItems,
    totalItems,
    progress: totalItems > 0 ? (loadedItems / totalItems) * 100 : 0,
    isComplete,
    hasPartialContent: loadedItems > 0,
    markItemLoaded,
    reset
  }
}