'use client'

import { useState, useCallback, useMemo } from 'react'
import { type BuilderFormData } from '../../../types/builder'
import { validateContentInput, getValidationMessage } from '../../../lib/validation'
import { parseFileContent, isSupportedFileType } from '../../../lib/file-parser'
import { 
  calculateTotalTokens, 
  getTokenUsageMessage, 
  getTokenProgressColor,
  MAX_TOTAL_TOKENS 
} from '../../../lib/token-counter'
import { getEducationLevelDescription } from '../../../lib/prompts/education-level-prompts'

interface ContentInputProps {
  formData: BuilderFormData
  onChange: (updates: Partial<BuilderFormData>) => void
  onNext: () => void
}

export default function ContentInput({ formData, onChange, onNext }: ContentInputProps) {
  const [dragActive, setDragActive] = useState(false)
  const [validationError, setValidationError] = useState<string>('')
  const [isProcessingFile, setIsProcessingFile] = useState(false)
  const [uploadHover, setUploadHover] = useState(false)
  const [textareaFocused, setTextareaFocused] = useState(false)
  const [tooltipVisible, setTooltipVisible] = useState(false)

  // 🎯 REAL-TIME TOKEN COUNTING
  const tokenInfo = useMemo(() => {
    return calculateTotalTokens(
      formData.sourceContent || '',
      formData.uploadedFileContent || ''
    );
  }, [formData.sourceContent, formData.uploadedFileContent]);

  const tokenMessage = getTokenUsageMessage(tokenInfo);
  const tokenPercentage = Math.round((tokenInfo.totalTokens / MAX_TOTAL_TOKENS) * 100);
  const progressColors = getTokenProgressColor(tokenPercentage);

  const handleFileUpload = useCallback(async (file: File) => {
    setIsProcessingFile(true)
    setValidationError('')
    
    try {
      // Quick check for supported file types
      if (!isSupportedFileType(file.name)) {
        const extension = file.name.substring(file.name.lastIndexOf('.'))
        setValidationError(`Bestandstype "${extension}" wordt niet ondersteund. Ondersteunde formaten: .txt, .md, .docx, .pdf`)
        return
      }

      // Parse file content using our new parser
      const result = await parseFileContent(file)
      
      if (result.success) {
        // Success - store in separate uploadedFileContent field, don't overwrite sourceContent
        onChange({
          uploadedFileContent: result.content,
          fileName: result.fileName || file.name
        })
        
        // Clear any existing validation errors
        setValidationError('')
        
        console.log(`📄 Successfully parsed ${file.name} (${Math.round(file.size / 1024)}KB)`)
        console.log(`📋 File content stored separately from manual text input`)
      } else {
        // Parsing failed - show error to user
        setValidationError(result.error || 'Er is een fout opgetreden bij het verwerken van het bestand.')
        console.error('File parsing failed:', result.error)
      }
    } catch (error) {
      console.error('Unexpected error during file upload:', error)
      setValidationError('Er is een onverwachte fout opgetreden bij het lezen van het bestand.')
    } finally {
      setIsProcessingFile(false)
    }
  }, [onChange])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
    
    const files = Array.from(e.dataTransfer.files)
    if (files.length > 0) {
      handleFileUpload(files[0])
    }
  }, [handleFileUpload])

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
  }, [])

  // Validation logic
  const validation = validateContentInput(formData)
  const isValid = validation.isValid && !tokenInfo.isOverLimit

  const handleNext = () => {
    // Check token limit first
    if (tokenInfo.isOverLimit) {
      setValidationError(tokenMessage)
      return
    }

    const currentValidation = validateContentInput(formData)
    if (!currentValidation.isValid) {
      setValidationError(getValidationMessage(currentValidation))
      return
    }
    
    setValidationError('')
    onNext()
  }

  return (
    <div className="bg-white rounded-2xl shadow-xl border border-purple-100 p-8 animate-in slide-in-from-bottom-4 duration-700">
      <div className="max-w-4xl mx-auto">
        
        {/* Header Section */}
        <div className="text-center mb-10 mt-10 animate-in fade-in duration-1000">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">Wat is de leerinhoud?</h2>
        </div>

        {/* 🆕 NIEUWE: Gecombineerde Content Input Section - EEN GROTE CONTAINER MET TWEE SECTIES */}
        <div className="mb-8 animate-in slide-in-from-left-4 duration-1000 delay-200">
          {/* Een grote container met twee secties */}
          <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-2xl border-2 border-purple-200 p-8">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              
              {/* LINKS: Tekstveld (2/3 width op desktop) */}
              <div className="lg:col-span-2">
                <div className="mb-6">
                  <div className="flex items-center justify-between mb-3">
                    <label htmlFor="content" className="block text-lg font-semibold text-purple-800">
                      📝 Beschrijf wat er geleerd moet worden
                    </label>
                    {tokenInfo.manualTokens > 0 && (
                      <span className="text-sm font-medium text-purple-600 bg-purple-100 px-3 py-1 rounded-full">
                        {tokenInfo.manualTokens.toLocaleString()} tokens
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-purple-600 font-medium">
                    Hier kan je een korte omschrijving geven van wat er geleerd moet worden, maar een uitgebreide samenvatting van de leerstof werkt nog beter.
                  </p>
                </div>
                
                {/* Enhanced Textarea */}
                <div className="mb-6 relative">
                  <textarea
                    id="content"
                    rows={16}
                    className={`w-full px-6 py-4 border-2 rounded-xl transition-all duration-300 text-gray-900 placeholder-gray-500 bg-white resize-none ${
                      textareaFocused 
                        ? 'border-purple-500 ring-4 ring-purple-500/20 shadow-lg transform scale-[1.01]'
                        : 'border-purple-300 hover:border-purple-400 hover:shadow-md'
                    } ${dragActive ? 'border-purple-500 bg-purple-50 ring-4 ring-purple-200' : ''}`}
                    placeholder={`📝 Beschrijf hier wat de leerlingen moeten leren:

KORTE BESCHRIJVING:
'Marktvormen bij economie. De leerlingen moeten de verschillende marktvormen uit elkaar kunnen halen en de kennis kunnen toepassen op voorbeelden in de praktijk.'

UITGEBREIDE TEKST:
Plak hier je bestaande lesmateriaal, tekst uit een boek of andere content.

💡 TIP: Upload daarnaast je Word/PDF bestanden rechts voor extra context!`}
                    value={formData.sourceContent}
                    onChange={(e) => onChange({ sourceContent: e.target.value })}
                    onFocus={() => setTextareaFocused(true)}
                    onBlur={() => setTextareaFocused(false)}
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                  />
                  {dragActive && (
                    <div className="absolute inset-0 bg-purple-100/80 backdrop-blur-sm rounded-xl border-2 border-dashed border-purple-400 flex items-center justify-center pointer-events-none animate-pulse">
                      <div className="text-center text-purple-700 font-semibold">
                        <div className="text-4xl mb-2">📁</div>
                        <p>Sleep je bestand hier naartoe!</p>
                      </div>
                    </div>
                  )}
                </div>

                {/* 🎯 INTEGRATED TOKEN COUNTER */}
                <div className="space-y-3 pt-4 border-t border-purple-200">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-purple-700">Content Gebruik</span>
                    <span className="text-sm font-bold text-purple-900">
                      {tokenInfo.totalTokens.toLocaleString()} / 20.000 tokens
                    </span>
                  </div>
                  
                  {/* PREMIUM COMPACT SLIDER */}
                  <div className="relative">
                    <div className="w-full h-2 bg-purple-200 rounded-full overflow-hidden">
                      <div 
                        className="h-full rounded-full transition-all duration-500 ease-out"
                        style={{
                          width: `${Math.min(tokenPercentage, 100)}%`,
                          background: tokenInfo.isOverLimit 
                            ? 'linear-gradient(to right, rgb(239 68 68), rgb(220 38 38))' 
                            : 'linear-gradient(to right, rgb(147 51 234), rgb(168 85 247))'
                        }}
                      />
                    </div>
                    
                    {/* Compact Thumb */}
                    <div 
                      className="absolute top-1/2 transform -translate-y-1/2 -translate-x-1/2 w-4 h-4 rounded-full border-2 border-white shadow-md transition-all duration-500"
                      style={{
                        left: `${Math.min(tokenPercentage, 100)}%`,
                        background: tokenInfo.isOverLimit 
                          ? 'linear-gradient(135deg, rgb(239 68 68), rgb(220 38 38))' 
                          : 'linear-gradient(135deg, rgb(147 51 234), rgb(168 85 247))'
                      }}
                    />
                  </div>
                  
                  {/* Simple Percentage */}
                  <div className="text-center">
                    <span className={`text-sm font-semibold px-3 py-1 rounded-full ${
                      tokenInfo.isOverLimit 
                        ? 'bg-red-100 text-red-800'
                        : tokenPercentage < 70
                        ? 'bg-purple-100 text-purple-800'
                        : 'bg-orange-100 text-orange-800'
                    }`}>
                      {tokenPercentage}% gebruikt
                    </span>
                  </div>
                  
                  {/* Over Limit Warning */}
                  {tokenInfo.isOverLimit && (
                    <div className="bg-red-50 border border-red-200 rounded-lg p-3 mt-2">
                      <div className="text-red-800 text-sm font-medium text-center">
                        <p className="mb-1">🚨 Te veel content! Verkort je tekst of bestand.</p>
                        <p className="text-red-600">Sorry voor dit limiet! Op dit moment betaalt Tom voor al jullie generaties dus we kunnen dit niet limietloos aanbieden.</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* RECHTS: File Upload (1/3 width op desktop) */}
              <div className="lg:col-span-1 lg:border-l lg:border-purple-200 lg:pl-8">
                <div className="flex flex-col h-full">
                  <div className="mb-6">
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="text-lg font-semibold text-purple-800">
                        💡 Upload je bestand
                      </h4>
                      {tokenInfo.fileTokens > 0 && (
                        <span className="text-sm font-medium text-purple-600 bg-purple-100 px-3 py-1 rounded-full">
                          {tokenInfo.fileTokens.toLocaleString()} tokens
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-purple-600 font-medium">
                      Voor de beste resultaten upload je hier je Word of PDF bestand
                    </p>
                  </div>
                  
                  {/* File Upload Area */}
                  <div className="flex-1 flex flex-col">
                    <div 
                      className={`border-2 border-dashed rounded-xl p-6 text-center transition-all duration-300 cursor-pointer group flex-1 flex flex-col justify-center ${
                        uploadHover || dragActive
                          ? 'border-purple-400 bg-purple-50 shadow-lg transform scale-[1.02]'
                          : 'border-purple-300 hover:border-purple-400 hover:bg-purple-25'
                      }`}
                      onDrop={handleDrop}
                      onDragOver={handleDragOver}
                      onDragLeave={handleDragLeave}
                      onMouseEnter={() => setUploadHover(true)}
                      onMouseLeave={() => setUploadHover(false)}
                      onClick={() => document.getElementById('file-upload')?.click()}
                    >
                      <input
                        id="file-upload"
                        type="file"
                        className="hidden"
                        accept=".txt,.md,.pdf,.doc,.docx"
                        onChange={(e) => {
                          const file = e.target.files?.[0]
                          if (file) {
                            handleFileUpload(file)
                          }
                        }}
                      />
                      <div className={`text-purple-600 mb-4 transition-transform duration-300 ${uploadHover ? 'scale-110' : ''}`}>
                        <svg className="w-12 h-12 mx-auto mb-3 animate-bounce" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                        </svg>
                      </div>
                      <p className="text-purple-700 font-medium mb-2 group-hover:text-purple-800 transition-colors">
                        Sleep bestanden hierheen of klik om te uploaden
                      </p>
                      <p className="text-purple-500 text-sm">Word (.docx), PDF, Tekst (.txt) of Markdown (.md)</p>
                    </div>

                    {/* Loading State */}
                    {isProcessingFile && (
                      <div className="mt-4 p-3 bg-blue-100 rounded-lg border border-blue-200 animate-in slide-in-from-bottom-2 duration-500">
                        <div className="flex items-center gap-3">
                          <div className="animate-spin rounded-full h-4 w-4 border-2 border-blue-600 border-t-transparent"></div>
                          <p className="text-blue-800 font-medium text-sm">
                            📄 Bestand wordt verwerkt...
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Error Message */}
                    {validationError && (
                      <div className="mt-4 p-3 bg-red-100 rounded-lg border border-red-200 animate-in slide-in-from-bottom-2 duration-500">
                        <p className="text-red-800 font-medium text-sm">
                          ❌ {validationError}
                        </p>
                      </div>
                    )}

                    {/* Success Message */}
                    {formData.fileName && formData.uploadedFileContent && !isProcessingFile && !validationError && (
                      <div className="mt-4 p-3 bg-green-100 rounded-lg border border-green-200 animate-in slide-in-from-bottom-2 duration-500">
                        <div className="text-center">
                          <p className="text-green-800 font-medium mb-1 text-sm">
                            Bestand geüpload als extra context
                          </p>
                          <p className="text-green-700 text-sm">
                            📁 <span className="font-mono">{formData.fileName}</span>
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Tips sectie */}
                    <div className="mt-6 pt-4 border-t border-purple-200">
                      <div className="flex items-start gap-3">
                        <div className="flex-shrink-0">
                          <svg className="w-5 h-5 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                          </svg>
                        </div>
                        <div className="flex-1">
                          <p className="text-sm text-purple-800 leading-relaxed">
                            <span className="font-semibold">Hoe beter je input, hoe beter de leeromgeving wordt!</span> Beschrijf concreet wat er geleerd moet worden.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>



        {/* 🆕 VERBETERD: Education Level met paarse kleuren en duidelijke impact uitleg */}
        <div className="mb-8">
          <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-2xl p-8 border-2 border-purple-200">
            <div className="text-center mb-6">
              <h3 className="text-xl font-semibold text-purple-900 mb-3">
                🎯 Onderwijsniveau - Pas AI-generatie aan jouw doelgroep aan
              </h3>
              <p className="text-purple-700 max-w-3xl mx-auto mb-4">
                <strong>Dit bepaalt hoe de AI je content schrijft!</strong> Selecteer het onderwijsniveau en we passen automatisch het taalgebruik, de voorbeelden en de diepgang aan.
              </p>
              
              {/* Impact voorbeelden */}
              <div className="bg-purple-200/50 rounded-xl p-4 max-w-4xl mx-auto">
                <p className="text-sm text-purple-800 font-medium mb-2">💡 Bijvoorbeeld voor het onderwerp &quot;fotosynthese&quot;:</p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                  <div className="bg-white/70 rounded-lg p-3">
                    <span className="font-bold text-purple-900">Basisschool:</span> 
                                          <span className="text-purple-700"> &quot;Planten eten zonlicht, net als jij een boterham eet!&quot;</span>
                  </div>
                  <div className="bg-white/70 rounded-lg p-3">
                    <span className="font-bold text-purple-900">HAVO:</span> 
                                          <span className="text-purple-700"> &quot;Fotosynthese werkt zoals een fabriek die suiker maakt...&quot;</span>
                  </div>
                  <div className="bg-white/70 rounded-lg p-3">
                    <span className="font-bold text-purple-900">Universiteit:</span> 
                                          <span className="text-purple-700"> &quot;De Calvin-cyclus en lichtreacties vormen...&quot;</span>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="max-w-5xl mx-auto">
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3 mb-6">
                {[
                  { display: 'BASIS\nSCHOOL', key: 'basisschool' },
                  { display: 'VMBO', key: 'vmbo' },
                  { display: 'HAVO', key: 'havo' },
                  { display: 'VWO', key: 'vwo' },
                  { display: 'MBO', key: 'mbo' },
                  { display: 'HBO', key: 'hbo' },
                  { display: 'UNIVER\nSITEIT', key: 'universiteit' }
                ].map(({ display, key }, index) => {
                  const isSelected = (formData.customization?.educationLevel || '') === key
                  return (
                    <button
                      key={key}
                      type="button"
                      className={`relative p-3 rounded-xl transition-all duration-300 text-center min-h-[80px] flex flex-col justify-center hover:-translate-y-1 ${
                        isSelected
                          ? 'bg-gradient-to-br from-purple-600 to-purple-700 text-white shadow-lg shadow-purple-500/30 border-2 border-purple-500' 
                          : 'bg-white text-purple-700 hover:bg-purple-50 hover:text-purple-800 border-2 border-purple-300 hover:border-purple-400 hover:shadow-md'
                      }`}
                      onClick={() => onChange({
                        customization: {
                          // 🎯 ONLY send the field that actually changes - not all customization data
                          ...formData.customization,
                          educationLevel: key as 'basisschool' | 'vmbo' | 'havo' | 'vwo' | 'mbo' | 'hbo' | 'universiteit'
                          // 🚫 Removed: difficulty: formData.customization?.difficulty || 'medium' - this was unnecessary
                        }
                      })}
                    >
                      {/* Selection Indicator */}
                      {isSelected && (
                        <div className="absolute -top-2 -right-2 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center border-2 border-white">
                          <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                          </svg>
                        </div>
                      )}
                      
                      <span className="font-bold text-xs leading-tight tracking-wide whitespace-pre-line">
                        {display}
                      </span>
                    </button>
                  )
                })}
              </div>
              
              {/* Enhanced Level descriptions */}
              <div className="text-center">
                <div className="bg-white/60 rounded-xl p-4 max-w-4xl mx-auto">
                  <p className="text-sm text-purple-800 font-semibold mb-2">
                    {(formData.customization?.educationLevel || '') === 'basisschool' && '🎈 AI gebruikt speelse taal met concrete voorbeelden uit hun leefwereld (huisdieren, speelgoed, natuur)'}
                    {(formData.customization?.educationLevel || '') === 'vmbo' && '⚡ AI focust op praktische toepassingen en "wat heb je eraan" met voorbeelden uit bijbanen en dagelijks leven'}
                    {(formData.customization?.educationLevel || '') === 'havo' && '🌟 AI verbindt theorie met sociale realiteit en maatschappelijke onderwerpen die ze herkennen'}
                    {(formData.customization?.educationLevel || '') === 'vwo' && '🧠 AI gebruikt analytische taal met focus op onderliggende systemen en intellectuele uitdaging'}
                    {(formData.customization?.educationLevel || '') === 'mbo' && '🔧 AI gebruikt vakjargon en realistische werkvloer casussen voor professionele ontwikkeling'}
                    {(formData.customization?.educationLevel || '') === 'hbo' && '💼 AI richt zich op complexe problemen oplossen met professionele en pragmatische benadering'}
                    {(formData.customization?.educationLevel || '') === 'universiteit' && '🎓 AI gebruikt academisch taalgebruik met wetenschappelijke diepgang en theoretische analyse'}
                    {!(formData.customization?.educationLevel) && '👆 Selecteer een niveau hierboven om te zien hoe de AI zijn taalgebruik aanpast'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Enhanced Validation Error */}
        {validationError && (
          <div className="mb-6 p-6 bg-gradient-to-r from-red-50 to-rose-50 border-l-4 border-red-400 rounded-lg animate-in slide-in-from-left-4 duration-500">
            <div className="flex items-start gap-3">
              <svg className="w-6 h-6 text-red-500 flex-shrink-0 mt-0.5 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
              <div>
                <h4 className="font-semibold text-red-800 mb-1">Controleer je invoer</h4>
                <p className="text-red-700 whitespace-pre-line">{validationError}</p>
              </div>
            </div>
          </div>
        )}

        {/* Enhanced Next Button */}
        <div className="flex justify-end animate-in slide-in-from-bottom-4 duration-700 delay-500">
          <div 
            className="relative"
            onMouseEnter={() => !isValid && setTooltipVisible(true)}
            onMouseLeave={() => setTooltipVisible(false)}
          >
            <button
              type="button"
              className={`px-8 py-4 rounded-xl font-semibold text-lg transition-all duration-300 group ${
                isValid
                  ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white hover:from-purple-700 hover:to-indigo-700 shadow-lg hover:shadow-xl hover:-translate-y-1 hover:scale-105'
                  : 'bg-gray-300 text-gray-500 cursor-not-allowed opacity-50'
              }`}
              onClick={handleNext}
              disabled={!isValid}
            >
              <span className="flex items-center gap-2">
                Verder naar activiteiten selectie 
                <svg className={`w-5 h-5 transition-transform duration-300 ${isValid ? 'group-hover:translate-x-1' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
              </span>
            </button>
            
            {/* Tooltip voor disabled button */}
            {!isValid && tooltipVisible && (
              <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-4 py-3 bg-gray-900 text-white text-sm rounded-lg shadow-xl z-[9999] max-w-xs">
                <div className="text-center leading-relaxed">
                  Zonder content weet de AI niet waar de leeractiviteiten over moeten gaan, vul dus content in
                </div>
                {/* Tooltip arrow */}
                <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900"></div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
} 