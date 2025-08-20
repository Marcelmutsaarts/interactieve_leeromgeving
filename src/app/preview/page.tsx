'use client'

import { useState } from 'react'
import StudentInterface from '../learn/[shareUrl]/StudentInterface'

// Mock learning environment data for testing
const createMockEnvironment = (customization: any) => ({
  id: 'preview-env',
  title: 'Marktvormen in de Economie',
  description: 'Leer over verschillende marktvormen in de economie',
  content: {
    sourceContent: 'Economics content about market forms...',
    sourceType: 'prompt' as const,
    activities: [
      {
        id: 'theory-1',
        type: 'theory',
        title: 'Theorie: Marktvormen',
        description: 'Leer de basis van verschillende marktvormen',
        content: {
          sections: [
            {
              title: 'Wat zijn marktvormen?',
              content: 'Marktvormen beschrijven hoe markten georganiseerd zijn...',
              examples: ['Volledige concurrentie', 'Monopolie', 'Oligopolie']
            }
          ]
        }
      },
      {
        id: 'quiz-1', 
        type: 'quiz',
        title: 'Quiz: Marktvormen Test',
        description: 'Test je kennis over marktvormen',
        content: {
          questions: [
            {
              id: 'q1',
              question: 'Wat kenmerkt een monopolie?',
              type: 'multiple-choice',
              options: ['Veel aanbieders', 'Één aanbieder', 'Weinig aanbieders'],
              correct: 1
            }
          ]
        }
      },
      {
        id: 'flashcards-1',
        type: 'flashcards', 
        title: 'Flashcards: Begrippen',
        description: 'Oefen met belangrijke begrippen',
        content: {
          cards: [
            { id: 'c1', front: 'Monopolie', back: 'Markt met één aanbieder' },
            { id: 'c2', front: 'Oligopolie', back: 'Markt met weinig aanbieders' }
          ]
        }
      }
    ]
  },
  customization,
  shareUrl: 'preview-url',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString()
})

export default function PreviewPage() {
  const [customization, setCustomization] = useState({
    // Environment Identity
    environmentTitle: 'Marktvormen Economie',
    targetAudience: 'HAVO 3',
    description: 'Leer de vier verschillende marktvormen kennen en pas ze toe in praktijksituaties',
    
    // Teacher/School Info
    teacherName: 'Mevrouw Jansen',
    schoolName: 'Gymnasium Erasmianum',
    
    // Student Experience
    welcomeMessage: 'Welkom bij deze leeromgeving over marktvormen! Neem de tijd om alles goed door te nemen.',
    contextInfo: 'Dit hoort bij hoofdstuk 4 van je studieboek - voorbereiding op de toets volgende week',
    
    // Styling
    primaryColor: '#7C3AED',
    secondaryColor: '#4F46E5',
    textColor: 'white',
    
    // Config
    difficulty: 'medium'
  })

  const mockEnvironment = createMockEnvironment(customization)

  const updateCustomization = (field: string, value: string | 'white' | 'black') => {
    setCustomization(prev => ({
      ...prev,
      [field]: value
    }))
  }

  const colorPresets = [
    { name: 'LeerLab (Paars)', primary: '#7C3AED', secondary: '#4F46E5' },
    { name: 'Blauw', primary: '#2563EB', secondary: '#0EA5E9' },
    { name: 'Groen', primary: '#059669', secondary: '#10B981' },
    { name: 'Oranje', primary: '#EA580C', secondary: '#F97316' },
    { name: 'Roze', primary: '#DC2626', secondary: '#EC4899' },
    { name: 'Teal', primary: '#0D9488', secondary: '#14B8A6' }
  ]

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Development Controls */}
      <div className="bg-white border-b shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-2xl font-bold text-gray-900">
              🔧 StudentInterface Preview & Testing
            </h1>
            <a
              href="/builder" 
              className="text-purple-600 hover:text-purple-700 font-medium"
            >
              ← Terug naar Builder
            </a>
          </div>
          
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Environment Identity */}
            <div className="space-y-3">
              <h3 className="font-semibold text-purple-900">Leeromgeving Identiteit</h3>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Titel
                </label>
                <input
                  type="text"
                  value={customization.environmentTitle}
                  onChange={(e) => updateCustomization('environmentTitle', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Doelgroep
                </label>
                <input
                  type="text"
                  value={customization.targetAudience}
                  onChange={(e) => updateCustomization('targetAudience', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Docent
                </label>
                <input
                  type="text"
                  value={customization.teacherName}
                  onChange={(e) => updateCustomization('teacherName', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  School
                </label>
                <input
                  type="text"
                  value={customization.schoolName}
                  onChange={(e) => updateCustomization('schoolName', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900"
                />
              </div>
            </div>

            {/* Student Experience */}
            <div className="space-y-3">
              <h3 className="font-semibold text-blue-900">Student Ervaring</h3>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Welkomstbericht
                </label>
                <textarea
                  value={customization.welcomeMessage}
                  onChange={(e) => updateCustomization('welcomeMessage', e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Context Info
                </label>
                <textarea
                  value={customization.contextInfo}
                  onChange={(e) => updateCustomization('contextInfo', e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900"
                />
              </div>
            </div>

            {/* Color Presets */}
            <div className="space-y-3">
              <h3 className="font-semibold text-orange-900">Kleur Presets</h3>
              <div className="grid grid-cols-2 gap-2">
                {colorPresets.map((preset) => (
                  <button
                    key={preset.name}
                    onClick={() => {
                      updateCustomization('primaryColor', preset.primary)
                      updateCustomization('secondaryColor', preset.secondary)
                    }}
                    className={`p-2 rounded-lg border text-xs font-medium transition-all ${
                      customization.primaryColor === preset.primary
                        ? 'border-purple-400 bg-purple-50'
                        : 'border-gray-200 bg-white hover:border-gray-300'
                    }`}
                  >
                    <div className="flex gap-1 mb-1">
                      <div 
                        className="w-4 h-4 rounded"
                        style={{ backgroundColor: preset.primary }}
                      />
                      <div 
                        className="w-3 h-3 rounded"
                        style={{ backgroundColor: preset.secondary }}
                      />
                    </div>
                    {preset.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Colors */}
            <div className="space-y-3">
              <h3 className="font-semibold text-indigo-900">Custom Kleuren</h3>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Hoofdkleur
                </label>
                <div className="flex gap-2">
                  <input
                    type="color"
                    value={customization.primaryColor}
                    onChange={(e) => updateCustomization('primaryColor', e.target.value)}
                    className="w-8 h-8 rounded border"
                  />
                  <input
                    type="text"
                    value={customization.primaryColor}
                    onChange={(e) => updateCustomization('primaryColor', e.target.value)}
                    className="flex-1 px-2 py-1 border border-gray-300 rounded text-sm text-gray-900"
                  />
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Accentkleur
                </label>
                <div className="flex gap-2">
                  <input
                    type="color"
                    value={customization.secondaryColor}
                    onChange={(e) => updateCustomization('secondaryColor', e.target.value)}
                    className="w-8 h-8 rounded border"
                  />
                  <input
                    type="text"
                    value={customization.secondaryColor}
                    onChange={(e) => updateCustomization('secondaryColor', e.target.value)}
                    className="flex-1 px-2 py-1 border border-gray-300 rounded text-sm text-gray-900"
                  />
                </div>
              </div>
              
              {/* Text Color */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Tekstkleur
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => updateCustomization('textColor', 'white')}
                    className={`p-2 rounded-lg border text-xs font-medium transition-all ${
                      customization.textColor === 'white'
                        ? 'border-purple-400 bg-purple-50'
                        : 'border-gray-200 bg-white hover:border-gray-300'
                    }`}
                  >
                    <div className="w-4 h-4 bg-white border border-gray-300 rounded mb-1 mx-auto"></div>
                    Wit
                  </button>
                  <button
                    onClick={() => updateCustomization('textColor', 'black')}
                    className={`p-2 rounded-lg border text-xs font-medium transition-all ${
                      customization.textColor === 'black'
                        ? 'border-purple-400 bg-purple-50'
                        : 'border-gray-200 bg-white hover:border-gray-300'
                    }`}
                  >
                    <div className="w-4 h-4 bg-black rounded mb-1 mx-auto"></div>
                    Zwart
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Preview Area */}
      <div className="bg-gray-100">
        <div className="max-w-full">
          <StudentInterface shareUrl="preview" mockEnvironment={mockEnvironment} />
        </div>
      </div>
    </div>
  )
} 