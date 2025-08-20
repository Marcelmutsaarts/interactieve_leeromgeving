'use client'

import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { type ActivityDefinition } from '../../lib/activities/registry'
import { MiniPreview } from './MiniPreview'

interface ActivityPreviewCardProps {
  activity: ActivityDefinition
  index: number
  category?: string
}

export function ActivityPreviewCard({ activity, index, category }: ActivityPreviewCardProps) {
  const [isHovered, setIsHovered] = useState(false)

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'easy': return 'text-green-600 bg-green-100'
      case 'medium': return 'text-orange-600 bg-orange-100'
      case 'hard': return 'text-red-600 bg-red-100'
      default: return 'text-gray-600 bg-gray-100'
    }
  }

  const getCategoryColor = (cat: string) => {
    switch (cat) {
      case 'learn': return 'text-blue-600 bg-blue-100'
      case 'practice': return 'text-purple-600 bg-purple-100'
      case 'play': return 'text-green-600 bg-green-100'
      default: return 'text-gray-600 bg-gray-100'
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 50 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1, duration: 0.5 }}
      className="perspective-1000 h-full"
    >
      <div
        className={`
          group relative h-full min-h-[320px] rounded-xl overflow-hidden
          bg-white/10 backdrop-blur-lg border border-purple-200 shadow-lg transition-all duration-500
          hover:shadow-xl hover:-translate-y-1 hover:bg-white/20
          ${isHovered ? 'perspective-1000' : ''}
        `}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        {/* Purple Gradient Background */}
        <div className="absolute inset-0 bg-purple-gradient-2 opacity-5 group-hover:opacity-10 transition-opacity duration-500" />
        
        {/* Floating Background Pattern */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute -top-10 -right-10 w-32 h-32 bg-purple-300 rounded-full opacity-10 animate-float" />
          <div className="absolute -bottom-10 -left-10 w-24 h-24 bg-blue-300 rounded-full opacity-10 animate-float" style={{ animationDelay: '2s' }} />
        </div>

        {/* Content Container */}
        <div className="relative z-10 p-6 h-full flex flex-col">
          {/* Header */}
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center space-x-3">
              <div className="text-4xl animate-scale-in">
                {activity.icon}
              </div>
              <div>
                <h3 className="font-bold text-gray-900 text-lg group-hover:text-purple-700 transition-colors">
                  {activity.name}
                </h3>
                <div className="flex items-center space-x-2 mt-1">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${getCategoryColor(activity.category)}`}>
                    {activity.category}
                  </span>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${getDifficultyColor(activity.difficulty)}`}>
                    {activity.difficulty}
                  </span>
                </div>
              </div>
            </div>


          </div>

          {/* Description */}
          <p className="text-gray-600 text-sm mb-6 flex-shrink-0">
            {activity.description}
          </p>

          {/* Interactive Preview Area */}
          <div className="flex-1 flex items-center justify-center mb-6">
            <div className="w-full">
              <MiniPreview 
                activity={activity} 
                isActive={isHovered}
              />
            </div>
          </div>

          {/* Features List */}
          <div className="space-y-2 mb-6">
            {getActivityFeatures(activity.id).map((feature, idx) => (
              <div key={idx} className="flex items-center space-x-2">
                <div className="w-1.5 h-1.5 bg-purple-500 rounded-full" />
                <span className="text-sm text-gray-600">{feature}</span>
              </div>
            ))}
          </div>

          {/* Action Button */}
          <button className="
            w-full py-3 px-4 rounded-lg font-medium text-sm
            bg-purple-gradient-2 text-white
            hover:shadow-purple-glow hover:scale-105
            transition-all duration-300
            group-hover:shadow-lg
          ">
            <span className="flex items-center justify-center space-x-2">
              <span>Probeer {activity.name}</span>
              <svg className="w-4 h-4 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </span>
          </button>
        </div>

        {/* Hover Glow Effect */}
        <div className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none">
          <div className="absolute inset-0 rounded-2xl bg-purple-gradient-2 opacity-5" />
        </div>
      </div>
    </motion.div>
  )
}

// Helper function to get activity-specific features
function getActivityFeatures(activityId: string): string[] {
  const features: Record<string, string[]> = {
    theory: ['Interactieve uitleg', 'Gestructureerde content', 'Visuele ondersteuning'],
    flashcards: ['Spaced repetition', 'Flip animaties', 'Progress tracking'],
    quiz: ['Multiple choice', 'Instant feedback', 'Score berekening'],
    escape_room: ['Verhaal-gedreven', 'Puzzel elementen', 'Immersive ervaring'],
    practice_questions: ['Gevarieerde vragen', 'Uitgebreide feedback', 'Adaptive learning'],
    memory_game: ['Geheugen training', 'Visuele matching', 'Timed challenges']
  }
  
  return features[activityId] || ['Interactieve ervaring', 'AI-gegenereerd', 'Student-vriendelijk']
} 