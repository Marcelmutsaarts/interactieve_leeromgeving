'use client'

import { motion, AnimatePresence } from 'framer-motion'

// 🎯 Progress step states and types
export interface ProgressStep {
  id: string
  status: 'pending' | 'active' | 'completed' | 'error'
  title: string
  description?: string
  startTime?: number
  endTime?: number
}

interface GenerationProgressIndicatorProps {
  steps: ProgressStep[]
  currentStep: number
  isVisible: boolean
  title?: string
}

export default function GenerationProgressIndicator({ 
  steps, 
  currentStep, 
  isVisible,
  title = "🚀 Preview aan het genereren..."
}: GenerationProgressIndicatorProps) {
  // 🔍 Debug progress indicator props
  console.log('📊 GenerationProgressIndicator RENDER:', {
    isVisible,
    stepsLength: steps.length,
    currentStep,
    steps: steps,
    completedCount: steps.filter(s => s.status === 'completed').length
  })

  if (!isVisible) return null

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.3 }}
      >
        <motion.div
          className="bg-white rounded-2xl shadow-2xl border-4 border-purple-200 max-w-md w-full max-h-[80vh] overflow-hidden"
          initial={{ scale: 0.8, y: 50 }}
          animate={{ scale: 1, y: 0 }}
          exit={{ scale: 0.8, y: 50 }}
          transition={{ type: "spring", duration: 0.5 }}
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-purple-600 to-indigo-600 p-6 text-white">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                <motion.div
                  className="w-6 h-6 border-2 border-white border-t-transparent rounded-full"
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                />
              </div>
              <div>
                <h3 className="text-xl font-bold">{title}</h3>
                <p className="text-purple-100 text-sm">
                  AI genereert je content blocks...
                </p>
              </div>
            </div>
          </div>

          {/* Progress Steps */}
          <div className="p-6 space-y-4 max-h-96 overflow-y-auto">
            {steps.map((step, index) => {
              const isActive = step.status === 'active'
              const isCompleted = step.status === 'completed'
              const isError = step.status === 'error'
              const isPending = step.status === 'pending'

              return (
                <motion.div
                  key={`progress-step-${step.id}`}
                  className="flex items-start gap-4"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                >
                  {/* Status Icon */}
                  <div className="flex-shrink-0 mt-1">
                    {isCompleted && (
                      <motion.div
                        className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center"
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ type: "spring", duration: 0.5 }}
                      >
                        <span className="text-white text-sm">✓</span>
                      </motion.div>
                    )}
                    {isActive && (
                      <motion.div
                        className="w-6 h-6 bg-purple-500 rounded-full flex items-center justify-center"
                        animate={{ scale: [1, 1.1, 1] }}
                        transition={{ duration: 1, repeat: Infinity }}
                      >
                        <motion.div
                          className="w-3 h-3 border border-white border-t-transparent rounded-full"
                          animate={{ rotate: 360 }}
                          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                        />
                      </motion.div>
                    )}
                    {isError && (
                      <motion.div
                        className="w-6 h-6 bg-red-500 rounded-full flex items-center justify-center"
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ type: "spring", duration: 0.5 }}
                      >
                        <span className="text-white text-sm">✗</span>
                      </motion.div>
                    )}
                    {isPending && (
                      <div className="w-6 h-6 bg-gray-200 rounded-full flex items-center justify-center">
                        <div className="w-2 h-2 bg-gray-400 rounded-full" />
                      </div>
                    )}
                  </div>

                  {/* Step Content */}
                  <div className="flex-grow min-w-0">
                    <div className="flex items-center gap-2">
                      <h4 className={`font-semibold text-sm ${
                        isCompleted ? 'text-green-700' :
                        isActive ? 'text-purple-700' :
                        isError ? 'text-red-700' :
                        'text-gray-500'
                      }`}>
                        {step.title}
                      </h4>
                      {isActive && (
                        <motion.div
                          className="text-purple-500 text-xs"
                          animate={{ opacity: [0.5, 1, 0.5] }}
                          transition={{ duration: 1.5, repeat: Infinity }}
                        >
                          ●
                        </motion.div>
                      )}
                    </div>
                    {step.description && (
                      <p className="text-gray-600 text-xs mt-1">
                        {step.description}
                      </p>
                    )}
                    {(isCompleted && step.endTime && step.startTime) && (
                      <p className="text-green-600 text-xs mt-1">
                        Voltooid in {Math.round((step.endTime - step.startTime) / 1000)}s
                      </p>
                    )}
                  </div>
                </motion.div>
              )
            })}
          </div>

          {/* Footer */}
          <div className="bg-gray-50 p-4 border-t">
            <div className="flex items-center justify-between text-sm text-gray-600">
              <span>
                {steps.filter(s => s.status === 'completed').length} van {steps.length} voltooid
              </span>
              <span className="text-purple-600 font-medium">
                {steps.length > 0 ? Math.round((steps.filter(s => s.status === 'completed').length / steps.length) * 100) : 0}%
              </span>
            </div>
            
            {/* Progress Bar */}
            <div className="mt-2 w-full bg-gray-200 rounded-full h-2 overflow-hidden">
              <motion.div
                className="h-full bg-gradient-to-r from-purple-500 to-indigo-500 rounded-full"
                initial={{ width: 0 }}
                animate={{ 
                  width: `${steps.length > 0 ? (steps.filter(s => s.status === 'completed').length / steps.length) * 100 : 0}%` 
                }}
                transition={{ duration: 0.5, ease: "easeOut" }}
              />
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
} 