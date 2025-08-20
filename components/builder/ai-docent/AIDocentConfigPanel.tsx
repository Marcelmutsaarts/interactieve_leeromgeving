'use client'

import React from 'react'
import type { AIDocentConfig } from '../../../types/builder'

interface Props {
  config: AIDocentConfig
  onChange: (updates: Partial<AIDocentConfig>) => void
}

export default function AIDocentConfigPanel({ config, onChange }: Props) {
  const set = (k: keyof AIDocentConfig, v: any) => onChange({ [k]: v } as any)
  return (
    <div className="space-y-6">
      <div>
        <label className="block text-sm font-semibold text-purple-900 mb-2">Toon</label>
        <div className="grid grid-cols-3 gap-3">
          {(['vriendelijk','coachend','super-geduldig'] as const).map(t => (
            <button key={t} type="button" onClick={() => set('tone', t)}
              className={`px-4 py-3 rounded-xl border-2 ${config.tone===t? 'border-purple-500 bg-purple-600 text-white':'border-purple-200 hover:border-purple-400'}`}>{t}</button>
          ))}
        </div>
      </div>
      <div>
        <label className="block text-sm font-semibold text-purple-900 mb-2">Antwoordlengte</label>
        <div className="grid grid-cols-3 gap-3">
          {(['kort','normaal','uitgebreid'] as const).map(l => (
            <button key={l} type="button" onClick={() => set('answerLength', l)}
              className={`px-4 py-3 rounded-xl border-2 ${config.answerLength===l? 'border-purple-500 bg-purple-600 text-white':'border-purple-200 hover:border-purple-400'}`}>{l}</button>
          ))}
        </div>
      </div>
      <div>
        <label className="block text-sm font-semibold text-purple-900 mb-2">Contextgebruik</label>
        <div className="grid grid-cols-3 gap-3">
          {(['theory-only','all','none'] as const).map(i => (
            <button key={i} type="button" onClick={() => set('includeSource', i)}
              className={`px-4 py-3 rounded-xl border-2 ${config.includeSource===i? 'border-purple-500 bg-purple-600 text-white':'border-purple-200 hover:border-purple-400'}`}>{i}</button>
          ))}
        </div>
      </div>
      <div>
        <label className="block text-sm font-semibold text-purple-900 mb-2">Creativiteit (temperature)</label>
        <input type="range" min={0} max={1} step={0.1} value={config.temperature ?? 0.4}
          onChange={(e)=> set('temperature', parseFloat(e.target.value))}
          className="w-full" />
      </div>
    </div>
  )
}


