'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { type BuilderFormData } from '../../../types/builder'
import { validateCustomization, getValidationMessage } from '../../../lib/validation'
import { isValidHexColor } from '../../../lib/utils'
import { normalizeTextColor, isLightColor, getContrastRatio } from '../../../lib/color-utils'

interface PersonalizationStepProps {
  formData: BuilderFormData
  onChange: (updates: Partial<BuilderFormData>) => void
  onNext: () => void
  onPrevious: () => void
}

export default function PersonalizationStep({ formData, onChange, onNext, onPrevious }: PersonalizationStepProps) {
  // Scroll to top when component mounts
  useEffect(() => {
    setTimeout(() => {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }, 50)
  }, [])

  const updateCustomization = (field: string, value: any) => {
    onChange({
      customization: {
        ...formData.customization,
        [field]: value
      }
    })
  }

  // 🎨 PROFESSIONAL COLOR THEMES - Complete primary + text color combinations!
  const colorCombinations = [
    { 
      name: 'Paars met Wit', 
      description: 'Professioneel en elegant',
      primary: '#7C3AED', 
      textColor: 'white',
      gradient: 'from-purple-600 via-purple-500 to-indigo-600',
      isDefault: true
    },
    { 
      name: 'Rood met Wit', 
      description: 'Helder en dynamisch',
      primary: '#DC2626', 
      textColor: 'white',
      gradient: 'from-red-600 via-red-500 to-rose-600'
    },
    { 
      name: 'Zwart met Roze', 
      description: 'Modern en opvallend',
      primary: '#000000', 
      textColor: '#EC4899',
      gradient: 'from-gray-900 via-gray-800 to-pink-900'
    }
  ]

  // 🎨 COMPLETE THEME SELECTION - Sets both primary + text color!
  const selectColorPreset = (combo: typeof colorCombinations[0]) => {
    console.log('🎨 THEME SELECTED:', {
      name: combo.name,
      primary: combo.primary,
      textColor: combo.textColor,
      description: combo.description
    })
    onChange({
      customization: {
        ...formData.customization,
        primaryColor: combo.primary,
        textColor: combo.textColor
      }
    })
  }

  const handleNext = () => {
    onNext()
  }

  // Get color for theming
  const color = formData.customization.primaryColor 
    ? (isLightColor(formData.customization.primaryColor) ? 'gray' : 'purple')
    : 'purple'

  // 🎯 Convert textColor to hex for color picker
  const getTextColorHex = () => {
    const textColor = formData.customization.textColor;
    if (textColor === 'white') return '#FFFFFF';
    if (textColor === 'black') return '#000000';
    return textColor || '#FFFFFF'; // Default to white
  };

  // 🎯 Convert textColor to display string for text input
  const getTextColorDisplay = () => {
    const textColor = formData.customization.textColor;
    if (textColor === 'white') return '#FFFFFF';
    if (textColor === 'black') return '#000000';
    return textColor || '';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-indigo-50 to-violet-50">
      <motion.div 
        className="container mx-auto px-4 py-8"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        <div className="max-w-4xl mx-auto">
          {/* Color Selection Section */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="bg-white rounded-xl shadow-lg border border-purple-100 p-8 mb-8"
          >
            {/* Color Presets */}
            <div className="mb-8">
              <h3 className={`text-xl font-bold text-${color}-800 mb-3`}>Professionele Thema's</h3>
              <p className="text-gray-600 mb-6">Complete kleurcombinaties voor je leeromgeving</p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {colorCombinations.map((combo) => {
                  const isSelected = 
                    formData.customization.primaryColor === combo.primary && 
                    formData.customization.textColor === combo.textColor
                  
                  return (
                    <motion.button
                      key={combo.name}
                      type="button"
                      className={`p-4 rounded-lg border-2 transition-all duration-200 ${
                        isSelected
                          ? `border-${color}-400 bg-white shadow-md ring-2 ring-${color}-200` 
                          : 'border-gray-200 bg-white hover:border-gray-300 hover:shadow-md'
                      }`}
                      onClick={() => selectColorPreset(combo)}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                    >
                      <div className="space-y-4">
                        {/* 🎨 THEME PREVIEW HEADER - Shows actual color combination! */}
                        <div 
                          className="px-4 py-3 rounded-lg border-2 border-opacity-50"
                          style={{ 
                            backgroundColor: combo.primary,
                            borderColor: combo.primary === '#FFFFFF' ? '#E5E7EB' : combo.primary,
                            color: combo.textColor === 'white' ? '#ffffff' : 
                                   combo.textColor === 'black' ? '#000000' : combo.textColor
                          }}
                        >
                          <p className="font-semibold text-center text-sm tracking-wide">
                            {combo.name}
                          </p>
                        </div>
                        
                        {/* 🎯 THEME INFO & COLOR CIRCLES */}
                        <div className="flex items-center gap-3">
                          <div className="flex gap-2">
                            <div 
                              className="w-6 h-6 rounded-full border-2 border-gray-800"
                              style={{ backgroundColor: combo.primary }}
                              title={`Primary: ${combo.primary}`}
                            />
                            <div 
                              className="w-6 h-6 rounded-full border-2 border-gray-800"
                              style={{ 
                                backgroundColor: combo.textColor === 'white' ? '#ffffff' : 
                                                combo.textColor === 'black' ? '#000000' : combo.textColor 
                              }}
                              title={`Text: ${combo.textColor}`}
                            />
                          </div>
                          <div className="flex-1">
                            <p className="text-xs text-gray-600 text-left">{combo.description}</p>
                            {combo.isDefault && (
                              <p className="text-xs text-purple-600 text-left font-medium">⭐ Standaard</p>
                            )}
                          </div>
                        </div>
                      </div>
                    </motion.button>
                  )
                })}
              </div>
            </div>

            {/* Custom Colors */}
            <div className="space-y-6 border-t border-gray-200 pt-8">
              <div>
                <h3 className={`text-xl font-bold text-${color}-800 mb-3`}>Custom Kleuren</h3>
                <p className="text-gray-600 mb-6">Voor experts: stel je eigen kleuren in</p>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Primary Color */}
                  <div>
                    <label className={`block text-sm font-medium text-${color}-700 mb-3`}>
                      Hoofdkleur (Achtergrond)
                    </label>
                    <div className="flex gap-3 items-center">
                      <input
                        type="color"
                        value={formData.customization.primaryColor || '#7C3AED'}
                        onChange={(e) => updateCustomization('primaryColor', e.target.value)}
                        className="w-16 h-12 rounded border cursor-pointer transition-all duration-200 hover:shadow-lg hover:scale-105 hover:border-gray-400"
                      />
                      <input
                        type="text"
                        value={formData.customization.primaryColor || ''}
                        onChange={(e) => updateCustomization('primaryColor', e.target.value)}
                        className={`flex-1 px-3 py-3 border border-${color}-300 rounded text-sm text-gray-900`}
                        placeholder="#7C3AED"
                      />
                    </div>
                  </div>

                  {/* Text Color - Same format as Primary Color */}
                  <div>
                    <label className={`block text-sm font-medium text-${color}-700 mb-3`}>
                      Tekstkleur
                    </label>
                    <div className="flex gap-3 items-center">
                      <input
                        type="color"
                        value={getTextColorHex()}
                        onChange={(e) => updateCustomization('textColor', e.target.value)}
                        className="w-16 h-12 rounded border cursor-pointer transition-all duration-200 hover:shadow-lg hover:scale-105 hover:border-gray-400"
                      />
                      <input
                        type="text"
                        value={getTextColorDisplay()}
                        onChange={(e) => updateCustomization('textColor', e.target.value)}
                        className={`flex-1 px-3 py-3 border border-${color}-300 rounded text-sm text-gray-900`}
                        placeholder="#FFFFFF"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Navigation */}
            <div className="flex justify-end items-center pt-8 mt-6 border-t border-purple-200">
              <button
                onClick={handleNext}
                className="px-8 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors font-medium flex items-center space-x-2"
              >
                <span>Naar Preview & Genereren</span>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>
          </motion.div>
        </div>
      </motion.div>
    </div>
  )
} 