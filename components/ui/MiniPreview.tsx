'use client'

import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { type ActivityDefinition } from '../../lib/activities/registry'

interface MiniPreviewProps {
  activity: ActivityDefinition
  isActive: boolean
}

export function MiniPreview({ activity, isActive }: MiniPreviewProps) {
  switch (activity.id) {
    case 'theory':
      return <MiniTheoryPreview isActive={isActive} />
    case 'flashcards':
      return <MiniFlashcardPreview isActive={isActive} />
    case 'quiz':
      return <MiniQuizPreview isActive={isActive} />
    case 'escape_room':
      return <MiniEscapeRoomPreview isActive={isActive} />
    case 'practice_questions':
      return <MiniPracticePreview isActive={isActive} />
    case 'memory_game':
      return <MiniMemoryPreview isActive={isActive} />
    default:
      return <DefaultPreview activity={activity} isActive={isActive} />
  }
}

function MiniTheoryPreview({ isActive }: { isActive: boolean }) {
  return (
    <div className="bg-white/10 backdrop-blur-lg border border-gray-200 rounded-lg p-4 h-32">
      <div className="space-y-2">
        <div className="flex items-center space-x-2">
          <div className="w-3 h-3 bg-purple-500 rounded-full" />
          <div className="h-2 bg-purple-200 rounded flex-1" />
        </div>
        <div className="space-y-1">
          <div className="h-2 bg-gray-200 rounded w-full" />
          <div className="h-2 bg-gray-200 rounded w-4/5" />
          <div className="h-2 bg-gray-200 rounded w-3/5" />
        </div>
        {isActive && (
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: '100%' }}
            className="h-1 bg-purple-gradient-2 rounded mt-2"
          />
        )}
      </div>
    </div>
  )
}

function MiniFlashcardPreview({ isActive }: { isActive: boolean }) {
  const [isFlipped, setIsFlipped] = useState(false)

  useEffect(() => {
    if (isActive) {
      const interval = setInterval(() => {
        setIsFlipped(prev => !prev)
      }, 2000)
      return () => clearInterval(interval)
    }
  }, [isActive])

  return (
    <div className="h-32 perspective-1000">
      <motion.div
        className="w-full h-full relative transform-style-3d cursor-pointer"
        animate={{ rotateY: isFlipped ? 180 : 0 }}
        transition={{ duration: 0.6 }}
        onClick={() => setIsFlipped(!isFlipped)}
      >
        {/* Front */}
        <div className="absolute inset-0 w-full h-full backface-hidden">
                     <div className="bg-purple-100/50 backdrop-blur-lg border border-purple-200 rounded-lg p-4 h-full flex items-center justify-center">
            <div className="text-center">
              <div className="text-2xl mb-2">🤔</div>
              <div className="text-sm text-purple-700 font-medium">Vraag</div>
            </div>
          </div>
        </div>
        
        {/* Back */}
        <div className="absolute inset-0 w-full h-full backface-hidden" style={{ transform: 'rotateY(180deg)' }}>
                     <div className="bg-white/10 backdrop-blur-lg border border-gray-200 rounded-lg p-4 h-full flex items-center justify-center">
            <div className="text-center">
              <div className="text-2xl mb-2">💡</div>
              <div className="text-sm text-green-700 font-medium">Antwoord</div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  )
}

function MiniQuizPreview({ isActive }: { isActive: boolean }) {
  const [selectedOption, setSelectedOption] = useState<number | null>(null)
  const [showResult, setShowResult] = useState(false)

  const options = ['Optie A', 'Optie B', 'Optie C', 'Optie D']

  useEffect(() => {
    if (isActive && !showResult) {
      const timer = setTimeout(() => {
        setSelectedOption(1) // Auto-select correct answer
        setShowResult(true)
      }, 1500)
      return () => clearTimeout(timer)
    }
  }, [isActive, showResult])

  return (
    <div className="bg-white/10 backdrop-blur-lg border border-gray-200 rounded-lg p-3 h-32">
      <div className="text-xs font-medium text-purple-700 mb-2">Welke optie is correct?</div>
      <div className="space-y-1">
        {options.map((option, index) => (
          <motion.div
            key={index}
            className={`
              text-xs p-2 rounded cursor-pointer transition-all
              ${selectedOption === index 
                ? index === 1 
                  ? 'bg-green-100 text-green-700 border border-green-300' 
                  : 'bg-red-100 text-red-700 border border-red-300'
                : 'bg-gray-50 text-gray-600 hover:bg-purple-50'
              }
            `}
            onClick={() => !showResult && setSelectedOption(index)}
            whileHover={{ scale: 1.02 }}
          >
            {option}
            {selectedOption === index && showResult && (
              <span className="ml-2">
                {index === 1 ? '✓' : '✗'}
              </span>
            )}
          </motion.div>
        ))}
      </div>
    </div>
  )
}

function MiniEscapeRoomPreview({ isActive }: { isActive: boolean }) {
  const [currentScene, setCurrentScene] = useState(0)
  const scenes = ['🏰', '🔑', '🚪', '🎉']

  useEffect(() => {
    if (isActive) {
      const interval = setInterval(() => {
        setCurrentScene(prev => (prev + 1) % scenes.length)
      }, 1500)
      return () => clearInterval(interval)
    }
  }, [isActive])

  return (
    <div className="bg-white/10 backdrop-blur-lg border border-gray-200 rounded-lg p-4 h-32">
      <div className="text-center h-full flex flex-col justify-center">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentScene}
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 1.2, opacity: 0 }}
            className="text-4xl mb-2"
          >
            {scenes[currentScene]}
          </motion.div>
        </AnimatePresence>
        <div className="text-xs text-purple-700">
          Verhaal stap {currentScene + 1}/4
        </div>
        <div className="flex justify-center mt-2 space-x-1">
          {scenes.map((_, index) => (
            <div
              key={index}
              className={`w-1.5 h-1.5 rounded-full transition-colors ${
                index <= currentScene ? 'bg-purple-500' : 'bg-gray-300'
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

function MiniPracticePreview({ isActive }: { isActive: boolean }) {
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    if (isActive) {
      const interval = setInterval(() => {
        setProgress(prev => (prev + 20) % 120)
      }, 800)
      return () => clearInterval(interval)
    }
  }, [isActive])

  return (
    <div className="bg-white/10 backdrop-blur-lg border border-gray-200 rounded-lg p-4 h-32">
      <div className="space-y-3">
        <div className="text-xs font-medium text-purple-700">Oefenvragen</div>
        <div className="space-y-2">
          <div className="flex items-center space-x-2">
            <div className="w-4 h-4 bg-green-100 rounded border border-green-300 flex items-center justify-center">
              <div className="w-2 h-2 bg-green-500 rounded" />
            </div>
            <div className="flex-1 h-2 bg-gray-200 rounded" />
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-4 h-4 bg-purple-100 rounded border border-purple-300 flex items-center justify-center">
              <motion.div 
                className="w-2 h-2 bg-purple-500 rounded"
                animate={{ scale: isActive ? [1, 1.2, 1] : 1 }}
                transition={{ repeat: Infinity, duration: 1 }}
              />
            </div>
            <div className="flex-1 h-2 bg-gray-200 rounded">
              <motion.div
                className="h-full bg-purple-gradient-2 rounded"
                animate={{ width: `${Math.min(progress, 100)}%` }}
              />
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-4 h-4 bg-gray-100 rounded border border-gray-300" />
            <div className="flex-1 h-2 bg-gray-200 rounded" />
          </div>
        </div>
      </div>
    </div>
  )
}

function MiniMemoryPreview({ isActive }: { isActive: boolean }) {
  const [flippedCards, setFlippedCards] = useState<number[]>([])
  
  useEffect(() => {
    if (isActive) {
      const sequence = [0, 1, 2, 3]
      sequence.forEach((cardIndex, index) => {
        setTimeout(() => {
          setFlippedCards(prev => [...prev, cardIndex])
          setTimeout(() => {
            setFlippedCards(prev => prev.filter(i => i !== cardIndex))
          }, 800)
        }, index * 600)
      })
    }
  }, [isActive])

  return (
    <div className="bg-white/10 backdrop-blur-lg border border-gray-200 rounded-lg p-4 h-32">
      <div className="grid grid-cols-2 gap-2 h-full">
        {[0, 1, 2, 3].map((index) => (
          <motion.div
            key={index}
            className={`
              rounded border-2 flex items-center justify-center text-lg
              ${flippedCards.includes(index)
                ? 'bg-purple-100 border-purple-300 text-purple-700'
                : 'bg-gray-100 border-gray-300 text-gray-400'
              }
            `}
            animate={{ 
              scale: flippedCards.includes(index) ? [1, 1.1, 1] : 1,
              rotateY: flippedCards.includes(index) ? [0, 180, 0] : 0
            }}
            transition={{ duration: 0.6 }}
          >
            {flippedCards.includes(index) ? '🎯' : '?'}
          </motion.div>
        ))}
      </div>
    </div>
  )
}

function DefaultPreview({ activity, isActive }: { activity: ActivityDefinition, isActive: boolean }) {
  return (
    <div className="bg-white/10 backdrop-blur-lg border border-gray-200 rounded-lg p-4 h-32 flex items-center justify-center">
      <div className="text-center">
        <motion.div 
          className="text-3xl mb-2"
          animate={{ scale: isActive ? [1, 1.1, 1] : 1 }}
          transition={{ repeat: Infinity, duration: 2 }}
        >
          {activity.icon}
        </motion.div>
        <div className="text-sm text-purple-700">
          {activity.name}
        </div>
      </div>
    </div>
  )
} 