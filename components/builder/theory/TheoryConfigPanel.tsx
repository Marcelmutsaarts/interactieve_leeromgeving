'use client'

import { useState, useEffect } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { Check, Settings, BookOpen, Target, Users, Code, GraduationCap, Lightbulb, ChevronRight, CheckCircle2 } from 'lucide-react'

import type { 
  TheoryConfig, 
  TheorySettings, 
  ContentBlockType 
} from '../../../types/builder'

import { 
  getAllContentBlocks,
  getContentBlocksByCategory,
  calculateEstimatedTokensWithAutomaticCounts,
  getAutomaticCounts
} from '../../../lib/activities/content-blocks'

interface TheoryConfigPanelProps {
  config: TheoryConfig
  onChange: (config: TheoryConfig) => void
  isOpen: boolean
  onToggle: () => void
}

export default function TheoryConfigPanel({ 
  config, 
  onChange, 
  isOpen, 
  onToggle 
}: TheoryConfigPanelProps) {
  console.log('🎛️ TheoryConfigPanel: Rendering with props:', {
    config,
    isOpen,
    hasOnChange: !!onChange
  })
  
  // 🆕 NIEUWE STATE STRUCTUUR - Alle content blokken zijn altijd actief
  const [settings, setSettings] = useState<TheorySettings>(
    config.settings || {
      detailLevel: 3,
      numberOfExamples: 2,  // Legacy field for compatibility
      exampleContext: ''
    }
  )

  const allBlocks = getAllContentBlocks()
  
  // 🆕 ALLE CONTENT BLOKKEN ZIJN ALTIJD GESELECTEERD
  const selectedBlocks: ContentBlockType[] = allBlocks.map(block => block.id)

  // Update parent when settings change
  useEffect(() => {
    const newConfig: TheoryConfig = {
      selectedContentBlocks: selectedBlocks,  // Altijd alle blokken
      settings: settings
    }
    
    console.log('🎛️ TheoryConfigPanel: Updating parent with config:', newConfig)
    
    onChange(newConfig)
  }, [settings, onChange])

  const updateSettings = (updates: Partial<TheorySettings>) => {
    setSettings(prev => ({ ...prev, ...updates }))
  }

  // 🎯 Krijg de automatische counts voor display doeleinden
  const automaticCounts = getAutomaticCounts(settings.detailLevel)

  if (!isOpen) {
    return (
      <div className="text-center py-4">
        <button
          onClick={onToggle}
          className="text-purple-600 hover:text-purple-800 font-medium"
        >
          🎛️ Configure Theory Activity
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-6 mt-4">
        {/* AI Instruction Container */}
        <div className="bg-gradient-to-r from-purple-50 to-indigo-50 rounded-xl p-4 border border-purple-200 backdrop-blur-sm hover:shadow-lg hover:shadow-purple-500/10 transition-all duration-300"
             style={{
               background: 'linear-gradient(135deg, rgba(147, 51, 234, 0.08) 0%, rgba(79, 70, 229, 0.05) 100%)',
               backdropFilter: 'blur(8px)',
               WebkitBackdropFilter: 'blur(8px)',
               boxShadow: '0 4px 16px 0 rgba(147, 51, 234, 0.1), inset 0 1px 0 rgba(255, 255, 255, 0.2)'
             }}
        >
          <div>
            <h4 className="font-semibold text-purple-900 mb-2">Help de AI het beste resultaat te geven</h4>
            <p className="text-sm text-purple-800 leading-relaxed">
              Laat de AI zo goed mogelijk weten wat je in het theorie-onderdeel wilt hebben. 
              Selecteer hieronder welke content-blokken je wilt en stel de instellingen af op jouw doelgroep en context.
            </p>
          </div>
        </div>

        {/* Detail Level Slider */}
        <div className="bg-white/80 rounded-lg p-4 border border-white/30 backdrop-blur-sm hover:shadow-lg hover:shadow-purple-500/10 transition-all duration-300"
             style={{
               backdropFilter: 'blur(6px)',
               WebkitBackdropFilter: 'blur(6px)',
               boxShadow: '0 2px 12px 0 rgba(0, 0, 0, 0.05), inset 0 1px 0 rgba(255, 255, 255, 0.3)'
             }}
        >
          <h4 className="font-medium text-gray-900 mb-3">Detailniveau (bepaalt diepgang van alle theorie onderdelen)</h4>
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-600 min-w-[60px]">Beknopt</span>
            <div className="flex-1">
              <input
                type="range"
                min="1"
                max="5"
                value={settings.detailLevel}
                onChange={(e) => updateSettings({ detailLevel: Number(e.target.value) as 1|2|3|4|5 })}
                className="w-full h-3 rounded-lg appearance-none cursor-pointer transition-all duration-300 hover:h-4"
                style={{
                  background: `linear-gradient(90deg, 
                    rgba(147, 51, 234, 0.8) 0%, 
                    rgba(168, 85, 247, 0.6) ${(settings.detailLevel - 1) / 4 * 100}%, 
                    rgba(229, 231, 235, 0.5) ${(settings.detailLevel - 1) / 4 * 100}%, 
                    rgba(229, 231, 235, 0.5) 100%)`,
                  boxShadow: '0 2px 8px -1px rgba(147, 51, 234, 0.2), inset 0 1px 2px rgba(0, 0, 0, 0.1)'
                }}
              />
            </div>
            <span className="text-sm text-gray-600 min-w-[70px]">{settings.detailLevel}/5</span>
            <span className="text-sm text-gray-600 min-w-[80px]">Uitgebreid</span>
          </div>
          
          {/* 🆕 AUTOMATISCHE WAARDES PREVIEW */}
          <div className="mt-4 p-3 bg-purple-50/60 rounded-lg">
            <h5 className="text-sm font-medium text-purple-900 mb-2">Automatische instellingen voor dit detailniveau:</h5>
            <div className="grid grid-cols-2 gap-2 text-xs text-purple-800">
              <div>📖 {automaticCounts.sleutelbegrippen} sleutelbegrippen</div>
              <div>🌍 {automaticCounts.praktijkvoorbeelden} praktijkvoorbeeld{automaticCounts.praktijkvoorbeelden > 1 ? 'en' : ''}</div>
              <div>🔧 {automaticCounts.uitgewerktVoorbeelden} oefenopga{automaticCounts.uitgewerktVoorbeelden > 1 ? 'ven' : 've'}</div>
              <div>🔗 {automaticCounts.analogieen} analogie{automaticCounts.analogieen > 1 ? 'ën' : ''}</div>
              <div>✅ {automaticCounts.misvattingen} misvatting{automaticCounts.misvattingen > 1 ? 'en' : ''}</div>
            </div>
          </div>
        </div>

        {/* 🆕 CONTENT BLOKKEN - 3x2 GRID LAYOUT */}
        <div className="space-y-4">
          <h4 className="font-medium text-gray-900">Content Blokken (6/6)</h4>
          
          <div className="grid grid-cols-2 gap-4">
            {allBlocks.map((block, index) => (
              <div key={block.id} 
                   className="bg-purple-50 border border-purple-200 rounded-lg p-4 transition-all duration-300 hover:shadow-lg hover:shadow-purple-500/10"
                   style={{
                     background: 'linear-gradient(135deg, rgba(147, 51, 234, 0.08) 0%, rgba(79, 70, 229, 0.05) 100%)',
                     backdropFilter: 'blur(8px)',
                     WebkitBackdropFilter: 'blur(8px)',
                     boxShadow: '0 2px 12px 0 rgba(147, 51, 234, 0.1), inset 0 1px 0 rgba(255, 255, 255, 0.2)'
                   }}
              >
                <div className="flex items-center justify-between w-full">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center text-white">
                      <span className="text-sm">{block.icon}</span>
                    </div>
                    <div className="flex-1">
                      <h6 className="font-semibold text-purple-900 text-sm">{block.name}</h6>
                      <p className="text-xs text-purple-700 mt-1">{block.description}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-green-500 flex items-center justify-center">
                      <CheckCircle2 className="w-4 h-4 text-white" />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 🆕 UNIVERSEEL CONTEXT VELD */}
        <div className="bg-white/80 rounded-lg p-4 border border-white/30 backdrop-blur-sm hover:shadow-lg hover:shadow-purple-500/10 transition-all duration-300"
             style={{
               backdropFilter: 'blur(6px)',
               WebkitBackdropFilter: 'blur(6px)',
               boxShadow: '0 2px 12px 0 rgba(0, 0, 0, 0.05), inset 0 1px 0 rgba(255, 255, 255, 0.3)'
             }}
        >
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Context voor voorbeelden/analogieën/misvattingen (optioneel)
          </label>
          <input
            type="text"
            value={settings.exampleContext || ''}
            onChange={(e) => updateSettings({ exampleContext: e.target.value })}
            placeholder="bijv. 'de zorgsector', 'onderwijs', 'de technische industrie'"
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 hover:border-purple-300 hover:shadow-sm transition-all duration-200 text-sm text-gray-900"
          />
          <p className="mt-2 text-xs text-gray-500">
            Deze context wordt gebruikt bij het genereren van praktijkvoorbeelden, analogieën en misvattingen om ze relevanter te maken voor jouw doelgroep.
          </p>
        </div>
      </div>
  )
} 