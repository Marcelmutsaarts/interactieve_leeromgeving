'use client'

import { motion } from 'framer-motion'
import { CheckCircle, Sparkles } from 'lucide-react'

interface TopNavigationBarProps {
  currentStep: number
  onStepClick?: (stepId: number) => void
  onNext?: () => void
  canProceed?: boolean
  isLastStep?: boolean
}

const NAVIGATION_STEPS = [
  {
    id: 1,
    title: 'Content invoeren',
    shortTitle: 'Content'
  },
  {
    id: 2,
    title: 'LeerLab bouwen', 
    shortTitle: 'LeerLab bouwen'
  }
]

export default function TopNavigationBar({ 
  currentStep, 
  onStepClick, 
  onNext, 
  canProceed = true,
  isLastStep = false 
}: TopNavigationBarProps) {
  
  return (
    <motion.div 
      className="fixed top-0 left-0 right-0 bg-white shadow-lg border-b border-purple-200 z-[60]"
      initial={{ y: -100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: "easeOut" }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex justify-between items-center">
          
          {/* Left: LeerLab Branding - Fixed Width */}
          <div className="flex items-center w-1/4">
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-gray-900">
                <span className="text-purple-600">LeerLab</span> Builder
              </h1>
            </div>
          </div>

          {/* Center: Navigation Steps - Perfectly Centered */}
          <div className="flex items-center justify-center gap-2 w-1/2">
            {NAVIGATION_STEPS.map((step, index) => {
              const isActive = step.id === currentStep
              const isCompleted = step.id < currentStep
              const isClickable = onStepClick && (isCompleted || step.id <= currentStep)
              
              return (
                <div key={step.id} className="flex items-center">
                  {/* Step Button */}
                  <motion.button
                    onClick={() => isClickable && onStepClick?.(step.id)}
                    className={`
                      relative flex items-center gap-3 px-4 py-2 rounded-xl font-medium text-sm transition-all duration-300
                      ${isCompleted 
                        ? 'bg-green-50 text-green-700 border border-green-200 hover:bg-green-100' 
                        : isActive 
                          ? 'bg-purple-100 text-purple-800 border-2 border-purple-300 shadow-md' 
                          : 'bg-gray-50 text-gray-600 border border-gray-200 hover:bg-gray-100'
                      }
                      ${isClickable ? 'cursor-pointer hover:scale-105 hover:shadow-md' : 'cursor-default'}
                    `}
                    whileHover={isClickable ? { y: -1 } : {}}
                    whileTap={isClickable ? { scale: 0.98 } : {}}
                  >
                    {/* Step Indicator */}
                    <div className={`
                      flex items-center justify-center w-6 h-6 rounded-full border-2 transition-all duration-300
                      ${isCompleted 
                        ? 'bg-green-500 border-green-500 text-white' 
                        : isActive 
                          ? 'bg-purple-600 border-purple-600 text-white' 
                          : 'bg-gray-300 border-gray-300 text-gray-600'
                      }
                    `}>
                      {isCompleted ? (
                        <CheckCircle className="w-4 h-4" />
                      ) : (
                        <span className="text-xs font-bold">{step.id}</span>
                      )}
                    </div>

                    {/* Step Title */}
                    <span className="hidden sm:block">{step.title}</span>
                    <span className="sm:hidden">{step.shortTitle}</span>

                    {/* Active Pulse Effect */}
                    {isActive && (
                      <motion.div 
                        className="absolute inset-0 bg-purple-200 rounded-xl -z-10"
                        animate={{ 
                          scale: [1, 1.05, 1],
                          opacity: [0.3, 0.1, 0.3]
                        }}
                        transition={{ 
                          duration: 2, 
                          repeat: Infinity,
                          ease: "easeInOut"
                        }}
                      />
                    )}
                  </motion.button>

                  {/* Connection Line */}
                  {index < NAVIGATION_STEPS.length - 1 && (
                    <div className={`
                      w-8 h-0.5 mx-2 transition-all duration-500
                      ${step.id < currentStep ? 'bg-green-400' : 'bg-gray-200'}
                    `} />
                  )}
                </div>
              )
            })}
          </div>

          {/* Right: Action Button - Fixed Width */}
          <div className="flex items-center justify-end w-1/4">
            {isLastStep && onNext && (
              <motion.button
                onClick={onNext}
                disabled={!canProceed}
                className={`
                  relative px-6 py-2.5 rounded-xl font-bold text-sm transition-all duration-300 shadow-lg
                  ${canProceed 
                    ? 'bg-gradient-to-r from-purple-600 via-purple-700 to-indigo-600 hover:from-purple-700 hover:via-purple-800 hover:to-indigo-700 text-white hover:shadow-xl border-2 border-purple-500' 
                    : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                  }
                `}
                whileHover={canProceed ? { scale: 1.03, y: -1 } : {}}
                whileTap={canProceed ? { scale: 0.98 } : {}}
                animate={canProceed ? {
                  boxShadow: [
                    "0 8px 25px rgba(147, 51, 234, 0.3)",
                    "0 12px 30px rgba(147, 51, 234, 0.5)",
                    "0 8px 25px rgba(147, 51, 234, 0.3)"
                  ]
                } : {}}
                transition={{
                  boxShadow: {
                    duration: 1.5,
                    repeat: Infinity,
                    repeatType: "reverse"
                  }
                }}
              >
                {/* Background Glow Effect */}
                {canProceed && (
                  <motion.div 
                    className="absolute inset-0 bg-gradient-to-r from-purple-400 via-purple-500 to-indigo-500 rounded-xl opacity-30 -z-10"
                    animate={{ 
                      scale: [1, 1.05, 1],
                      opacity: [0.3, 0.5, 0.3]
                    }}
                    transition={{ 
                      duration: 2, 
                      repeat: Infinity,
                      ease: "easeInOut"
                    }}
                  />
                )}

                <span className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 animate-pulse" />
                  <span className="text-sm font-bold">Maak LeerLab Definitief!</span>
                  <motion.div
                    animate={{ rotate: [0, 10, -10, 0] }}
                    transition={{ 
                      duration: 0.5, 
                      repeat: Infinity,
                      repeatDelay: 2
                    }}
                    className="text-base"
                  >
                    🚀
                  </motion.div>
                </span>
              </motion.button>
            )}
          </div>

        </div>
      </div>
    </motion.div>
  )
} 