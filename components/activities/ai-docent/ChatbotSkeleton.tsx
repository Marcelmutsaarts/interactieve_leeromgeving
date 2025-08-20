'use client'

import React from 'react'
import { motion } from 'framer-motion'

interface ChatbotSkeletonProps {
  primaryColor: string
  textColor: 'white' | 'black' | string
}

const ChatbotSkeleton = React.memo(function ChatbotSkeleton({ 
  primaryColor, 
  textColor 
}: ChatbotSkeletonProps) {
  const isDark = textColor === 'white'
  const skeletonBg = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'
  const pulseAnimation = {
    opacity: [0.5, 0.8, 0.5],
    transition: { 
      repeat: Infinity, 
      duration: 1.5, 
      ease: 'easeInOut' 
    }
  }

  return (
    <div className="space-y-4 animate-pulse">
      {/* Header Skeleton */}
      <div className="sticky top-2 z-10">
        <motion.div
          animate={pulseAnimation}
          className="flex items-center justify-between rounded-2xl px-5 py-3 border"
          style={{
            background: 'rgba(255,255,255,0.10)',
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
            borderColor: skeletonBg
          }}
        >
          <div className="flex items-center gap-3">
            <div 
              className="w-10 h-10 rounded-xl flex items-center justify-center" 
              style={{ backgroundColor: primaryColor, opacity: 0.3 }}
            >
              <span className="text-2xl opacity-50">🤖</span>
            </div>
            <div>
              <motion.div 
                animate={pulseAnimation}
                className="h-5 w-20 rounded"
                style={{ backgroundColor: skeletonBg }}
              />
              <motion.div 
                animate={pulseAnimation}
                className="h-3 w-64 rounded mt-1"
                style={{ backgroundColor: skeletonBg }}
              />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <motion.div 
              animate={pulseAnimation}
              className="w-16 h-8 rounded-xl"
              style={{ backgroundColor: skeletonBg }}
            />
            <motion.div 
              animate={pulseAnimation}
              className="w-8 h-8 rounded-xl"
              style={{ backgroundColor: skeletonBg }}
            />
          </div>
        </motion.div>

        {/* Quick Actions Skeleton */}
        <div className="mt-3 flex items-center gap-2 overflow-x-auto pb-1">
          {[1, 2, 3, 4, 5].map((i) => (
            <motion.div
              key={i}
              animate={pulseAnimation}
              className="flex items-center gap-2 whitespace-nowrap px-3 py-2 rounded-xl border"
              style={{ backgroundColor: skeletonBg, borderColor: skeletonBg }}
            >
              <div className="w-4 h-4 rounded" style={{ backgroundColor: skeletonBg }} />
              <div className="w-20 h-4 rounded" style={{ backgroundColor: skeletonBg }} />
            </motion.div>
          ))}
        </div>
      </div>

      {/* Message Area Skeleton */}
      <div className="space-y-4">
        {[1, 2].map((i) => (
          <motion.div 
            key={i} 
            animate={pulseAnimation}
            className="flex"
          >
            <div
              className="max-w-[900px] rounded-2xl px-5 py-4 border"
              style={{ 
                background: primaryColor, 
                borderColor: skeletonBg, 
                opacity: 0.3 
              }}
            >
              <div className="flex items-start gap-3">
                <div className="text-2xl leading-none opacity-50">🤖</div>
                <div className="flex-1 space-y-2">
                  <div className="h-4 rounded" style={{ backgroundColor: skeletonBg }} />
                  <div className="h-4 w-3/4 rounded" style={{ backgroundColor: skeletonBg }} />
                  <div className="h-4 w-1/2 rounded" style={{ backgroundColor: skeletonBg }} />
                </div>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Input Area Skeleton */}
      <div className="space-y-2">
        <div className="flex items-end gap-2">
          <motion.div
            animate={pulseAnimation}
            className="flex-1 h-12 rounded-2xl border"
            style={{ backgroundColor: skeletonBg, borderColor: skeletonBg }}
          />
          <motion.div 
            animate={pulseAnimation}
            className="w-24 h-12 rounded-2xl"
            style={{ backgroundColor: primaryColor, opacity: 0.3 }}
          />
        </div>
      </div>

      {/* Loading Text */}
      <div className="text-center">
        <motion.p
          animate={pulseAnimation}
          className="text-sm"
          style={{ color: textColor, opacity: 0.6 }}
        >
          AI-docent wordt geladen...
        </motion.p>
      </div>
    </div>
  )
})

export default ChatbotSkeleton