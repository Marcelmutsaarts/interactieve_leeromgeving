'use client'

import React from 'react'
import type { ExamQuestionsConfig } from '../../../types/builder'

interface Props {
  config: ExamQuestionsConfig
  onChange: (config: ExamQuestionsConfig) => void
}

export default function ExamQuestionsConfigPanel({ config, onChange }: Props) {
  const update = (partial: Partial<ExamQuestionsConfig>) => onChange({ ...config, ...partial })

  return (
    <div className="space-y-8" style={{ color: 'inherit' }}>
      {/* Bron & Stijl */}
      <div className="bg-gradient-to-br from-purple-25 to-indigo-25 p-6 rounded-xl border border-purple-100">
        <div className="flex items-center justify-between mb-4">
          <label className="block text-base font-bold text-purple-900">Deelvragen</label>
          <span className="text-sm text-purple-700">Totaal: {config.totalQuestions}</span>
        </div>
        <input
          type="range"
          min={2}
          max={5}
          step={1}
          value={config.totalQuestions}
          onChange={e => update({ totalQuestions: parseInt(e.target.value) })}
          className="w-full h-3 rounded-lg appearance-none cursor-pointer"
          style={{ background: 'linear-gradient(to right, rgba(124,58,237,0.35), rgba(79,70,229,0.35))' }}
        />

        <div className="grid grid-cols-3 gap-4 mt-6">
          {(['reproduction','application','insight'] as const).map(key => (
            <div key={key} className="bg-white rounded-lg p-4 border border-purple-100">
              <div className="text-sm font-semibold text-purple-900 mb-2">
                {key === 'reproduction' ? 'Reproductie' : key === 'application' ? 'Toepassing' : 'Inzicht'}
              </div>
              <input
                type="number"
                min={0}
                max={5}
                value={(config.distribution as any)[key]}
                onChange={e => update({ distribution: { ...config.distribution, [key]: parseInt(e.target.value) } })}
                className="w-full border rounded-md p-2"
              />
            </div>
          ))}
        </div>
        <p className="text-xs text-purple-600 mt-2">Tip: som van verdeling = totaal deelvragen</p>
      </div>

      {/* Moeilijkheid en beleid */}
      <div className="bg-gradient-to-br from-purple-25 to-indigo-25 p-6 rounded-xl border border-purple-100">
        <label className="block text-base font-bold text-purple-900 mb-3">Moeilijkheid</label>
        <div className="flex gap-3 mb-4">
          {(['studentSelect','teacherFixed','adaptive'] as const).map(policy => (
            <button
              key={policy}
              type="button"
              onClick={() => update({ difficultyPolicy: policy })}
              className={`px-4 py-2 rounded-lg border-2 font-semibold ${config.difficultyPolicy === policy ? 'border-purple-500 bg-purple-600 text-white' : 'border-purple-200 bg-white text-purple-800 hover:border-purple-400'}`}
            >
              {policy === 'studentSelect' ? 'Leerling kiest' : policy === 'teacherFixed' ? 'Docent vast' : 'Adaptief'}
            </button>
          ))}
        </div>
        <div className="flex gap-2 flex-wrap">
          {(['easy','medium','hard'] as const).map(d => {
            const selected = config.allowedDifficulties.includes(d)
            return (
              <button
                key={d}
                type="button"
                onClick={() => {
                  const next = selected ? config.allowedDifficulties.filter(x => x !== d) : [...config.allowedDifficulties, d]
                  update({ allowedDifficulties: next })
                }}
                className={`px-3 py-1 rounded-full border text-sm ${selected ? 'bg-purple-600 text-white border-purple-500' : 'bg-white text-purple-800 border-purple-200 hover:border-purple-400'}`}
              >
                {d === 'easy' ? 'Makkelijk' : d === 'medium' ? 'Gemiddeld' : 'Moeilijk'}
              </button>
            )
          })}
        </div>
      </div>

      {/* Modus & timing */}
      <div className="bg-gradient-to-br from-purple-25 to-indigo-25 p-6 rounded-xl border border-purple-100">
        <label className="block text-base font-bold text-purple-900 mb-4">Modus & Tijd</label>
        <div className="grid grid-cols-3 gap-4 mb-4">
          {(['practice','exam','adaptive'] as const).map(m => (
            <label key={m} className="flex items-center gap-3 bg-white p-3 rounded-lg border border-purple-100">
              <input type="checkbox" checked={config.modes[m]} onChange={e => update({ modes: { ...config.modes, [m]: e.target.checked } })} />
              <span className="font-medium text-purple-900">{m === 'practice' ? 'Practice' : m === 'exam' ? 'Examen' : 'Adaptief'}</span>
            </label>
          ))}
        </div>
        <div className="flex items-center gap-3">
          <select
            value={config.timing?.type || 'total'}
            onChange={e => update({ timing: { type: e.target.value as any, seconds: e.target.value === 'total' ? (config.timing?.seconds ?? 1200) : undefined } })}
            className="border rounded-lg p-2"
          >
            <option value="none">Geen timer</option>
            <option value="total">Totaal</option>
            <option value="perQuestion" disabled>Per vraag (later)</option>
          </select>
          {config.timing?.type === 'total' && (
            <div className="flex items-center gap-2">
              <span className="text-sm text-purple-800">Duur (min):</span>
              <input type="number" min={5} max={180} value={Math.round((config.timing.seconds || 1200) / 60)} onChange={e => update({ timing: { type: 'total', seconds: Math.max(5, Math.min(180, parseInt(e.target.value))) * 60 } })} className="w-24 border rounded-md p-2" />
            </div>
          )}
        </div>
        <div className="mt-4 flex items-center gap-3">
          <span className="text-sm text-purple-800">Layout</span>
          <select
            value={config.layout || 'one-page'}
            onChange={e => update({ layout: e.target.value as any })}
            className="border rounded-lg p-2"
          >
            <option value="one-page">Alle vragen op één pagina</option>
            <option value="step">Eén vraag per scherm</option>
          </select>
        </div>
      </div>

      {/* Feedback & rubric */}
      <div className="bg-gradient-to-br from-purple-25 to-indigo-25 p-6 rounded-xl border border-purple-100">
        <label className="block text-base font-bold text-purple-900 mb-4">Feedback & Beoordeling</label>
        <div className="flex gap-3 mb-4">
          {(['ai','manual','hybrid'] as const).map(mode => (
            <button key={mode} type="button" onClick={() => update({ feedbackMode: mode })} className={`px-4 py-2 rounded-lg border-2 font-semibold ${config.feedbackMode === mode ? 'border-purple-500 bg-purple-600 text-white' : 'border-purple-200 bg-white text-purple-800 hover:border-purple-400'}`}>
              {mode.toUpperCase()}
            </button>
          ))}
        </div>
        <div className="flex gap-4 items-center">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={config.showModelAnswers} onChange={e => update({ showModelAnswers: e.target.checked })} />
            <span className="text-purple-900 font-medium">Modelantwoorden tonen</span>
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={config.examFeedback === 'perQuestion'} onChange={e => update({ examFeedback: e.target.checked ? 'perQuestion' : 'end' })} />
            <span className="text-purple-900 font-medium">Per vraag feedback in examenmodus</span>
          </label>
        </div>
      </div>

      {/* Casus */}
      <div className="bg-gradient-to-br from-purple-25 to-indigo-25 p-6 rounded-xl border border-purple-100">
        <label className="block text-base font-bold text-purple-900 mb-3">Casus</label>
        <label className="flex items-center gap-3 mb-3">
          <input type="checkbox" checked={config.includeCases} onChange={e => update({ includeCases: e.target.checked })} />
          <span className="text-purple-900 font-medium">Casus opnemen (MVP standaard uit)</span>
        </label>
        {config.includeCases && (
          <div className="grid grid-cols-3 gap-4">
            <div>
              <div className="text-sm text-purple-900 font-medium mb-1">Aantal casussen</div>
              <input type="number" min={1} max={3} value={config.numberOfCases || 1} onChange={e => update({ numberOfCases: parseInt(e.target.value) || 1 })} className="w-full border rounded-md p-2" />
            </div>
            <div>
              <div className="text-sm text-purple-900 font-medium mb-1">Subvragen per casus</div>
              <input type="number" min={1} max={5} value={config.questionsPerCase || 2} onChange={e => update({ questionsPerCase: parseInt(e.target.value) || 2 })} className="w-full border rounded-md p-2" />
            </div>
            <div>
              <div className="text-sm text-purple-900 font-medium mb-1">Casuslengte</div>
              <select value={config.caseLength || 'short'} onChange={e => update({ caseLength: e.target.value as any })} className="w-full border rounded-md p-2">
                <option value="short">Kort</option>
                <option value="medium">Middel</option>
                <option value="long">Lang</option>
              </select>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}


