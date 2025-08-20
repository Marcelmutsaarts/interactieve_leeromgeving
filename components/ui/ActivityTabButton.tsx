'use client'

import React from 'react'
import { motion } from 'framer-motion'
import { CheckCircle } from 'lucide-react'
import useHoverPreloader from '../../hooks/useHoverPreloader'

interface ActivityTabButtonProps {
  activity: { id?: string; type: string; title: string }
  index: number
  isActive: boolean
  isCompleted: boolean
  onClick: () => void
  activeStyle: any
  inactiveStyle: any
  textColor: string
  primaryColor: string
  previewMode?: boolean
}

const ActivityTabButton = React.memo(function ActivityTabButton({
  activity,
  index,
  isActive,
  isCompleted,
  onClick,
  activeStyle,
  inactiveStyle,
  textColor,
  primaryColor,
  previewMode = false
}: ActivityTabButtonProps) {
  // Only preload ai-docent activities on hover
  const { handleMouseEnter, handleMouseLeave } = useHoverPreloader({
    activityType: activity.type,
    delay: 300, // 300ms hover delay
    disabled: previewMode || activity.type !== 'ai-docent' // Only for chatbot
  })

  const buttonStyle = isActive 
    ? {
        backgroundColor: activeStyle.background,
        color: activeStyle.text,
        boxShadow: `0 8px 25px rgba(0,0,0,0.15), 0 0 20px ${primaryColor}30`,
        border: `2px solid ${textColor}`
      }
    : isCompleted 
    ? {
        backgroundColor: inactiveStyle.background,
        color: inactiveStyle.text,
        boxShadow: '0 6px 20px rgba(16, 185, 129, 0.2)',
        border: `2px solid ${textColor}`
      } 
    : {
        backgroundColor: inactiveStyle.background,
        color: inactiveStyle.text,
        border: `2px solid ${textColor}`,
        boxShadow: '0 4px 15px rgba(0,0,0,0.1)'
      }

  return (
    <motion.button
      key={activity?.id || `activity-${index}`}
      onClick={onClick}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className="flex items-center px-6 py-3 rounded-2xl font-semibold text-sm transition-all duration-300 max-w-xs backdrop-blur-md shadow-lg"
      style={buttonStyle}
      whileHover={{ scale: 1.05, y: -2 }}
      whileTap={{ scale: 0.95 }}
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: 0.2 + index * 0.1 }}
    >
      <span className="truncate mr-2">
        {activity.title || `Activiteit ${index + 1}`}
      </span>
      {isCompleted && (
        <CheckCircle 
          className="w-4 h-4 flex-shrink-0" 
          style={{ color: '#10B981' }}
        />
      )}
      {activity.type === 'ai-docent' && (
        <span className="ml-1 text-xs opacity-75">🤖</span>
      )}
    </motion.button>
  )
})

export default ActivityTabButton