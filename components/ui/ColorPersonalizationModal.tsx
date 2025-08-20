'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Palette, Check } from 'lucide-react';
import { isValidHexColor } from '../../lib/utils';
import { normalizeTextColor, isLightColor } from '../../lib/color-utils';

interface ColorPersonalizationModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentPrimaryColor: string;
  currentTextColor: string;
  onColorChange: (primaryColor: string, textColor: string) => void;
}

export default function ColorPersonalizationModal({
  isOpen,
  onClose,
  currentPrimaryColor,
  currentTextColor,
  onColorChange
}: ColorPersonalizationModalProps) {
  const [primaryColor, setPrimaryColor] = useState(currentPrimaryColor);
  const [textColor, setTextColor] = useState(currentTextColor);

  // Update local state when props change
  useEffect(() => {
    setPrimaryColor(currentPrimaryColor);
    setTextColor(currentTextColor);
  }, [currentPrimaryColor, currentTextColor]);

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
  ];

  // 🎨 COMPLETE THEME SELECTION - Sets both primary + text color!
  const selectColorPreset = (combo: typeof colorCombinations[0]) => {
    setPrimaryColor(combo.primary);
    setTextColor(combo.textColor);
    // Apply changes immediately for live preview
    onColorChange(combo.primary, combo.textColor);
  };

  // 🎯 Convert textColor to hex for color picker
  const getTextColorHex = () => {
    if (textColor === 'white') return '#FFFFFF';
    if (textColor === 'black') return '#000000';
    return textColor || '#FFFFFF'; // Default to white
  };

  // 🎯 Convert textColor to display string for text input
  const getTextColorDisplay = () => {
    if (textColor === 'white') return '#FFFFFF';
    if (textColor === 'black') return '#000000';
    return textColor || '';
  };

  const handlePrimaryColorChange = (newColor: string) => {
    setPrimaryColor(newColor);
    onColorChange(newColor, textColor);
  };

  const handleTextColorChange = (newColor: string) => {
    setTextColor(newColor);
    onColorChange(primaryColor, newColor);
  };

  const handleClose = () => {
    onClose();
  };

  // Escape key to close
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClose();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      return () => document.removeEventListener('keydown', handleEscape);
    }
  }, [isOpen]);

  // Get color for theming
  const color = primaryColor 
    ? (isLightColor(primaryColor) ? 'gray' : 'purple')
    : 'purple';

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[9999]"
            onClick={handleClose}
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="fixed inset-0 z-[10000] flex items-center justify-center p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-white rounded-3xl shadow-2xl border border-gray-200 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              {/* Header */}
              <div className="flex items-center justify-between p-6 border-b border-gray-200">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-purple-100 rounded-xl">
                    <Palette className="w-6 h-6 text-purple-600" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900">Kleuren Aanpassen</h2>
                    <p className="text-gray-600">Kies kleuren voor jouw leeromgeving</p>
                  </div>
                </div>
                <button
                  onClick={handleClose}
                  className="p-2 hover:bg-gray-100 rounded-xl transition-colors"
                >
                  <X className="w-6 h-6 text-gray-600" />
                </button>
              </div>

              {/* Content */}
              <div className="p-6 space-y-8">
                {/* Professional Color Themes */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Professionele Thema's</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {colorCombinations.map((combo, index) => (
                      <motion.button
                        key={combo.name}
                        onClick={() => selectColorPreset(combo)}
                        className={`relative p-4 rounded-2xl text-left transition-all duration-300 border-2 ${
                          primaryColor === combo.primary && textColor === combo.textColor
                            ? 'border-purple-500 shadow-lg shadow-purple-200'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                      >
                        {/* Selected indicator */}
                        {primaryColor === combo.primary && textColor === combo.textColor && (
                          <div className="absolute top-2 right-2 p-1 bg-purple-500 rounded-full">
                            <Check className="w-4 h-4 text-white" />
                          </div>
                        )}

                        {/* Color preview */}
                        <div 
                          className={`w-full h-12 rounded-xl mb-3 bg-gradient-to-r ${combo.gradient} border shadow-inner`}
                          style={{ backgroundColor: combo.primary }}
                        >
                          <div className="w-full h-full flex items-center justify-center">
                            <div 
                              className="w-6 h-6 rounded-full border-2 border-white/30"
                              style={{ backgroundColor: combo.textColor === 'white' ? '#FFFFFF' : combo.textColor }}
                            />
                          </div>
                        </div>

                        <h4 className="font-semibold text-gray-900 mb-1">{combo.name}</h4>
                        <p className="text-sm text-gray-600">{combo.description}</p>
                      </motion.button>
                    ))}
                  </div>
                </div>

                {/* Custom Colors */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Primary Color */}
                  <div>
                    <label className={`block text-sm font-medium text-${color}-700 mb-3`}>
                      Hoofdkleur
                    </label>
                    <div className="flex gap-3 items-center">
                      <input
                        type="color"
                        value={primaryColor}
                        onChange={(e) => handlePrimaryColorChange(e.target.value)}
                        className="w-16 h-12 rounded border cursor-pointer transition-all duration-200 hover:shadow-lg hover:scale-105 hover:border-gray-400"
                      />
                      <input
                        type="text"
                        value={primaryColor}
                        onChange={(e) => handlePrimaryColorChange(e.target.value)}
                        className={`flex-1 px-3 py-3 border border-${color}-300 rounded text-sm text-gray-900`}
                        placeholder="#7C3AED"
                      />
                    </div>
                  </div>

                  {/* Text Color */}
                  <div>
                    <label className={`block text-sm font-medium text-${color}-700 mb-3`}>
                      Tekstkleur
                    </label>
                    <div className="flex gap-3 items-center">
                      <input
                        type="color"
                        value={getTextColorHex()}
                        onChange={(e) => handleTextColorChange(e.target.value)}
                        className="w-16 h-12 rounded border cursor-pointer transition-all duration-200 hover:shadow-lg hover:scale-105 hover:border-gray-400"
                      />
                      <input
                        type="text"
                        value={getTextColorDisplay()}
                        onChange={(e) => handleTextColorChange(e.target.value)}
                        className={`flex-1 px-3 py-3 border border-${color}-300 rounded text-sm text-gray-900`}
                        placeholder="#FFFFFF"
                      />
                    </div>
                  </div>
                </div>

                {/* Bottom Note + Apply Button */}
                <div className="flex items-center justify-between pt-4 border-t border-gray-200">
                  <p className="text-sm text-gray-500">
                    Leerlab werkt het best met een donkere hoofdkleur en een lichte tekstkleur, maar test het vooral zelf
                  </p>
                  <motion.button
                    onClick={handleClose}
                    className="px-6 py-3 bg-purple-600 text-white rounded-xl font-semibold hover:bg-purple-700 transition-colors"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    Toepassen
                  </motion.button>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
} 