'use client'

import React, { lazy } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { getUIColors, getSmartContainerColors } from '../../../lib/color-utils'

interface Settings {
  answerLength: 'kort' | 'normaal' | 'uitgebreid'
  temperature: number
  persona: 'pirate' | 'rapper' | 'professor' | 'storyteller' | 'custom'
  customPersonaText?: string
}

interface SettingsModalProps {
  isOpen: boolean
  onClose: () => void
  settings: Settings
  onSettingsChange: (settings: Settings) => void
  primaryColor: string
  textColor: 'white' | 'black' | string
}

const SettingsModal = React.memo(function SettingsModal({ 
  isOpen, 
  onClose, 
  settings, 
  onSettingsChange, 
  primaryColor, 
  textColor 
}: SettingsModalProps) {
  const ui = getUIColors(textColor, primaryColor)
  const bubbleAI = getSmartContainerColors(primaryColor, 'middle')

  const updateSettings = (updates: Partial<Settings>) => {
    onSettingsChange({ ...settings, ...updates })
  }

  if (!isOpen) return null

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-20 flex items-end md:items-center md:justify-center"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        style={{ background: 'rgba(0,0,0,0.3)' }}
      >
        <motion.div
          className="w-full md:max-w-xl md:rounded-2xl p-6 border"
          initial={{ y: 30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 30, opacity: 0 }}
          onClick={(e) => e.stopPropagation()}
          style={{ 
            background: 'rgba(255,255,255,0.15)', 
            backdropFilter: 'blur(10px)', 
            WebkitBackdropFilter: 'blur(10px)', 
            borderColor: ui.text 
          }}
        >
          <div className="flex items-center justify-between mb-4">
            <div className="text-lg font-bold" style={{ color: ui.text }}>Instellingen</div>
            <button 
              onClick={onClose} 
              className="text-sm px-3 py-1 rounded-lg border" 
              style={{ borderColor: ui.text, color: ui.text }}
            >
              Sluiten
            </button>
          </div>
          
          <div className="space-y-5" style={{ color: ui.text }}>
            <div>
              <div className="font-semibold mb-2">Karakters</div>
              <div className="flex gap-2 flex-wrap">
                {[
                  { id: 'pirate', label: 'Piraat' },
                  { id: 'rapper', label: 'Rapper' },
                  { id: 'professor', label: 'Professor' },
                  { id: 'storyteller', label: 'Verteller' },
                  { id: 'custom', label: 'Zelf bepalen' }
                ].map(k => (
                  <button
                    key={k.id}
                    onClick={() => updateSettings({ persona: k.id as any })}
                    className="px-3 py-2 rounded-xl border-2 text-sm"
                    style={{
                      borderColor: settings.persona === k.id ? primaryColor : ui.text,
                      color: ui.text,
                      background: settings.persona === k.id ? bubbleAI.background : 'transparent',
                      boxShadow: settings.persona === k.id ? `0 0 0 3px ${primaryColor}55` : 'none'
                    }}
                  >
                    {k.label}
                  </button>
                ))}
              </div>
              {settings.persona === 'custom' && (
                <textarea 
                  rows={2} 
                  className="mt-2 w-full px-3 py-2 rounded-xl border text-sm" 
                  style={{ borderColor: ui.text, color: ui.text, background: 'transparent' }} 
                  placeholder="Beschrijf kort hoe de AI‑docent moet klinken (toon/stijl)" 
                  value={settings.customPersonaText || ''} 
                  onChange={e => updateSettings({ customPersonaText: e.target.value })} 
                />
              )}
            </div>
            
            <div>
              <div className="font-semibold mb-2">Antwoordlengte</div>
              <div className="flex gap-2 flex-wrap">
                {(['kort', 'normaal', 'uitgebreid'] as const).map(l => (
                  <button
                    key={l}
                    onClick={() => updateSettings({ answerLength: l })}
                    className="px-3 py-2 rounded-xl border-2 text-sm"
                    style={{
                      borderColor: settings.answerLength === l ? primaryColor : ui.text,
                      color: ui.text,
                      background: settings.answerLength === l ? bubbleAI.background : 'transparent',
                      boxShadow: settings.answerLength === l ? `0 0 0 3px ${primaryColor}55` : 'none'
                    }}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button 
                onClick={onClose} 
                className="px-4 py-2 rounded-xl border-2 font-semibold" 
                style={{ borderColor: ui.text, color: ui.text }}
              >
                Bevestig keuzes
              </button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
})

export default SettingsModal