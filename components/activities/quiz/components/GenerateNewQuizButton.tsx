'use client'

import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { RotateCcw } from 'lucide-react'

interface GenerateNewQuizButtonProps {
  primaryColor: string
  textColor: string
  environmentId?: string
  fallbackSourceContent: string
  onGenerated: (newActivity: any) => void
}

export default function GenerateNewQuizButton({
  primaryColor,
  textColor,
  environmentId,
  fallbackSourceContent,
  onGenerated
}: GenerateNewQuizButtonProps) {
  const [isGenerating, setIsGenerating] = useState(false)

  const handleGenerateNewQuiz = async () => {
    try {
      setIsGenerating(true)

      const requestBody = {
        environmentId: environmentId,
        sourceContent: fallbackSourceContent
      }

      const response = await fetch('/api/generate-millionaire-quiz', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Er is iets misgegaan bij het genereren van de nieuwe quiz')
      }

      // Call the onGenerated callback with the new activity
      if (result.activity) {
        onGenerated(result.activity)
      }

    } catch (error) {
      console.error('Failed to generate new millionaire quiz:', error)
      // You could add error UI here, for now just log
    } finally {
      setIsGenerating(false)
    }
  }

  return (
    <motion.button
      onClick={handleGenerateNewQuiz}
      disabled={isGenerating}
      className="px-6 py-3 rounded-lg font-semibold border-2 transition-all duration-200 disabled:opacity-60"
      style={{
        borderColor: String(textColor),
        color: textColor,
        backgroundColor: 'transparent'
      }}
      whileHover={!isGenerating ? { scale: 1.02 } : {}}
      whileTap={!isGenerating ? { scale: 0.98 } : {}}
    >
      <div className="flex items-center gap-2">
        {isGenerating ? (
          <>
            <div 
              className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"
              style={{ borderColor: String(textColor) }}
            />
            <span>Nieuwe quiz genereren...</span>
          </>
        ) : (
          <>
            <RotateCcw className="w-4 h-4" />
            <span>Genereer nieuwe quiz</span>
          </>
        )}
      </div>
    </motion.button>
  )
}
