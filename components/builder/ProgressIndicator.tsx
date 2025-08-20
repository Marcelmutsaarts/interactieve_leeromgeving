'use client'

import { type BuilderStep } from '../../types/builder'

interface ProgressIndicatorProps {
  steps: BuilderStep[]
  currentStep: number
  onStepClick?: (stepId: number) => void
}

export default function ProgressIndicator({ steps, currentStep, onStepClick }: ProgressIndicatorProps) {
  return (
    <div className="bg-gradient-to-br from-purple-600 via-purple-700 to-indigo-800 rounded-2xl shadow-lg border border-purple-500 p-8 mb-8">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h2 className="text-xl font-bold text-white mb-2">Bouw je LeerLab in 4 stappen</h2>
          <p className="text-purple-100">Volg het proces om je perfecte interactieve leeromgeving te maken</p>
        </div>

        {/* Progress Steps */}
        <div className="relative">
          {/* Background Progress Line */}
          <div className="absolute top-1/2 left-0 right-0 h-1 bg-purple-400/30 rounded-full transform -translate-y-1/2 z-0" />
          
          {/* Active Progress Line */}
          <div 
            className="absolute top-1/2 left-0 h-1 bg-gradient-to-r from-white to-purple-200 rounded-full transform -translate-y-1/2 z-0 transition-all duration-500"
            style={{ width: `${((currentStep - 1) / (steps.length - 1)) * 100}%` }}
          />

          {/* Steps */}
          <div className="relative z-10 flex justify-between items-center">
        {steps.map((step, index) => {
          const isActive = step.id === currentStep
          const isCompleted = step.isComplete
          const isClickable = onStepClick && (isCompleted || step.id <= currentStep)
          
          return (
                <div key={step.id} className="flex flex-col items-center max-w-[200px]">
              {/* Step Circle */}
              <div 
                className={`
                      relative flex items-center justify-center w-14 h-14 rounded-full border-4 transition-all duration-300 mb-4
                  ${isCompleted 
                        ? 'bg-gradient-to-r from-green-500 to-green-600 border-green-400 text-white shadow-lg' 
                    : isActive 
                          ? 'bg-white border-white text-purple-700 shadow-lg' 
                          : 'bg-purple-500/30 border-purple-400/50 text-purple-200'
                  }
                      ${isClickable ? 'cursor-pointer hover:scale-110 hover:shadow-xl' : ''}
                `}
                onClick={() => isClickable && onStepClick?.(step.id)}
              >
                {isCompleted ? (
                      <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                  </svg>
                ) : (
                      <span className="text-lg font-bold">{step.id}</span>
                    )}
                    
                    {/* Active Pulse Effect */}
                    {isActive && (
                      <div className="absolute inset-0 rounded-full bg-white animate-ping opacity-25" />
                )}
              </div>
              
              {/* Step Info */}
                  <div className="text-center">
                    <h3 className={`font-semibold text-sm mb-1 ${
                      isActive ? 'text-white' : 
                      isCompleted ? 'text-green-200' : 
                      'text-purple-200'
                    }`}>
                  {step.title}
                    </h3>
                    <p className="text-xs text-purple-100/80 leading-relaxed max-w-[180px]">
                      {step.description}
                </p>
              </div>
            </div>
          )
        })}
          </div>
        </div>
      </div>
    </div>
  )
} 