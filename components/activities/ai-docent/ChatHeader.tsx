'use client'

import React from 'react'
import { motion } from 'framer-motion'
import { RotateCcw, Settings } from 'lucide-react'
import { getUIColors } from '../../../lib/color-utils'

interface ChatHeaderProps {
  primaryColor: string
  textColor: 'white' | 'black' | string
  onReset: () => void
  onOpenSettings: () => void
}

const ChatHeader = React.memo(function ChatHeader({ 
  primaryColor, 
  textColor, 
  onReset, 
  onOpenSettings 
}: ChatHeaderProps) {
  const ui = getUIColors(textColor, primaryColor)

  return (
    <div className="sticky top-2 z-10">
      <div
        className="flex items-center justify-between rounded-2xl px-5 py-3 border"
        style={{
          background: 'rgba(255,255,255,0.10)',
          backdropFilter: 'blur(8px)',
          WebkitBackdropFilter: 'blur(8px)',
          borderColor: ui.text,
          boxShadow: `0 8px 24px ${primaryColor}26`
        }}
      >
        <div className="flex items-center gap-3">
          <div 
            className="w-10 h-10 rounded-xl flex items-center justify-center" 
            style={{ 
              backgroundColor: primaryColor, 
              boxShadow: `0 6px 16px ${primaryColor}33, 0 0 0 2px ${primaryColor}26 inset` 
            }}
          >
            <span className="text-2xl">🤖</span>
          </div>
          <div>
            <div className="text-lg font-bold" style={{ color: ui.text }}>AI‑docent</div>
            <div className="text-xs" style={{ color: ui.textMuted }}>
              Je persoonlijke leercoach: stelt vragen, geeft hints en bouwt samen met jou kennis op • Gesprek blijft bewaard tussen activiteiten
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <motion.button
            onClick={onReset}
            whileHover={{ scale: 1.04 }} 
            whileTap={{ scale: 0.98 }}
            className="px-3 py-2 rounded-xl border text-sm flex items-center gap-2"
            style={{ borderColor: ui.text, color: ui.text }}
          >
            <RotateCcw className="w-4 h-4" /> Reset
          </motion.button>
          <motion.button
            onClick={onOpenSettings}
            whileHover={{ scale: 1.04 }} 
            whileTap={{ scale: 0.98 }}
            className="px-3 py-2 rounded-xl border text-sm flex items-center gap-2"
            style={{ borderColor: ui.text, color: ui.text }}
            title="Instellingen"
          >
            <Settings className="w-4 h-4" />
          </motion.button>
        </div>
      </div>
    </div>
  )
})

export default ChatHeader