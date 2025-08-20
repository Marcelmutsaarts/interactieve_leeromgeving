# Content Block Implementation Guide

## 🎯 **Overzicht**

Deze guide toont je stap-voor-stap hoe je nieuwe activiteiten (quiz, flashcards, memory games, etc.) kunt toevoegen aan het Content Block System. We gebruiken de **theorie implementatie** als template en basis.

## 📋 **Prerequisites**

Voordat je begint, zorg ervoor dat je:
- ✅ De [Content Block System Architecture](./content-block-system-architecture.md) hebt gelezen
- ✅ De huidige theorie implementatie begrijpt
- ✅ TypeScript en React kennis hebt
- ✅ Basis begrip van AI prompt engineering hebt

## 🗺️ **Implementation Roadmap**

### **Phase 1: Planning & Design**
1. **Content Block Types definiëren** - Welke content blocks heeft jouw activiteit nodig?
2. **Settings configuratie** - Welke instellingen kunnen docenten aanpassen?
3. **AI Prompts ontwerpen** - Hoe moet de AI jouw content genereren?
4. **UI/UX schetsen** - Hoe ziet de configuratie en preview eruit?

### **Phase 2: Backend Implementation**
1. **TypeScript interfaces** - Data structures definiëren
2. **AI Service** - Dedicated service voor jouw activiteit  
3. **Prompt System** - Modulaire prompts met dynamic assembly
4. **API Integration** - Uitbreiden van generate endpoint

### **Phase 3: Frontend Implementation**
1. **Config Panel** - UI voor content block selectie
2. **Renderer Component** - Student interface voor jouw activiteit
3. **Builder Integration** - Koppeling met ActivitySelector
4. **Preview Integration** - Live preview in builder

### **Phase 4: Testing & Polish**
1. **End-to-end testing** - Complete workflow testen
2. **Error handling** - Robuuste error handling toevoegen
3. **Documentation** - Inline docs en guides updaten
4. **Performance optimization** - Token usage en loading optimaliseren

---

## 🚀 **Stap-voor-Stap Implementatie**

### **STAP 1: Content Block Types Definiëren**

**Voorbeeld: Quiz Activiteit**

```typescript
// types/builder.ts - Voeg toe aan bestaande types

export type QuizContentBlockType = 
  | 'multiple-choice'      // Multiple choice vragen
  | 'true-false'          // Waar/onwaar vragen  
  | 'open-questions'      // Open vragen
  | 'matching'            // Koppel begrippen
  | 'fill-in-blanks'      // Invuloefeningen
  | 'scenario-questions'  // Situatie-gebaseerde vragen

export interface QuizConfig extends ActivityConfig {
  selectedContentBlocks: QuizContentBlockType[]
  settings: QuizSettings
}

export interface QuizSettings {
  difficulty: 1 | 2 | 3 | 4 | 5           // Moeilijkheidsgraad
  questionsPerBlock: number               // Aantal vragen per content block
  timeLimit?: number                      // Tijdslimiet in minuten  
  showFeedback: boolean                   // Direct feedback tonen
  allowRetry: boolean                     // Herkansing toestaan
  questionContext?: string                // Context voor situatie-vragen
}

export interface QuizContent {
  blocks: GeneratedQuizBlock[]
  metadata: {
    totalQuestions: number
    estimatedDuration: number
    generatedAt: string
  }
}

export interface GeneratedQuizBlock {
  type: QuizContentBlockType
  questions: QuizQuestion[]
  metadata: ContentBlockMetadata
}

export interface QuizQuestion {
  id: string
  type: 'multiple-choice' | 'true-false' | 'open' | 'matching' | 'fill-in'
  question: string
  options?: string[]                      // Voor multiple choice
  correctAnswer: string | string[]       // Correct antwoord(en)
  explanation?: string                    // Uitleg bij antwoord
  difficulty: number                      // 1-5 moeilijkheidsgraad
  points: number                          // Punten voor correct antwoord
}
```

### **STAP 2: AI Service Implementeren**

**Maak: `lib/openrouter-quiz.ts`**

```typescript
/**
 * OpenRouter Quiz Content Blocks Service
 * 
 * Dedicated service for generating quiz content using the content block system.
 */

import OpenAI from 'openai';
import type { 
  QuizConfig, 
  QuizContent, 
  GeneratedQuizBlock,
  QuizContentBlockType,
  QuizSettings 
} from '../types/builder';

import { 
  assembleQuizPrompt,
  validatePromptAssembly,
  estimatePromptTokens 
} from './prompts/quiz-prompts';

// OpenRouter client (hergebruik configuratie)
const openrouter = new OpenAI({
  baseURL: "https://openrouter.ai/api/v1", 
  apiKey: process.env.OPENROUTER_API_KEY,
  defaultHeaders: {
    "HTTP-Referer": "http://localhost:3000", 
    "X-Title": "LeerLab - Quiz Content Blocks Generator",
  }
});

const MODEL = "google/gemini-2.0-flash-001";
const FALLBACK_MODEL = "google/gemini-flash-1.5";

export interface QuizGenerationRequest {
  sourceContent: string
  topic: string
  selectedContentBlocks: QuizContentBlockType[]
  settings: QuizSettings
}

/**
 * Main function: Generate quiz content blocks
 */
export async function generateQuizContentBlocks(
  request: QuizGenerationRequest
): Promise<QuizContent> {
  console.log('🎯 Starting quiz contentblok generation...', {
    topic: request.topic,
    selectedBlocks: request.selectedContentBlocks.length,
    difficulty: request.settings.difficulty,
    questionsPerBlock: request.settings.questionsPerBlock
  });

  const startTime = Date.now();
  const results: GeneratedQuizBlock[] = [];

  // Generate each content block sequentially
  for (const blockType of request.selectedContentBlocks) {
    try {
      console.log(`📝 Generating ${blockType} content block...`);
      
      const block = await generateSingleQuizBlock(
        blockType,
        request.topic,
        request.sourceContent, 
        request.settings
      );
      
      results.push(block);
      console.log(`✅ ${blockType} generated (${block.questions.length} questions)`);
      
    } catch (error) {
      console.error(`❌ Failed to generate ${blockType}:`, error);
      // Continue with other blocks
    }
  }

  const totalQuestions = results.reduce((sum, block) => sum + block.questions.length, 0);
  const totalTokens = results.reduce((sum, block) => sum + (block.metadata.tokens || 0), 0);

  console.log('🎉 Quiz generation completed:', {
    totalBlocks: results.length,
    successfulBlocks: results.filter(r => r.questions.length > 0).length,
    totalQuestions,
    totalTokens,
    duration: `${Date.now() - startTime}ms`
  });

  return {
    blocks: results,
    metadata: {
      totalQuestions,
      estimatedDuration: Math.ceil(totalQuestions * 1.5), // 1.5 min per question
      generatedAt: new Date().toISOString()
    }
  };
}

/**
 * Generate single quiz content block
 */
async function generateSingleQuizBlock(
  blockType: QuizContentBlockType,
  topic: string,
  sourceContent: string,
  settings: QuizSettings
): Promise<GeneratedQuizBlock> {
  
  // 1. Assemble prompt
  const prompt = assembleQuizPrompt(blockType, topic, sourceContent, settings);
  
  // 2. Validate prompt
  const validation = validatePromptAssembly(prompt);
  if (!validation.isValid) {
    throw new Error(`Prompt assembly failed: ${validation.missingPlaceholders.join(', ')}`);
  }
  
  // 3. Estimate tokens
  const estimatedTokens = estimatePromptTokens(prompt);
  console.log(`📏 ${blockType} prompt: ~${estimatedTokens} tokens`);
  
  // 4. Generate with AI
  try {
    const response = await openrouter.chat.completions.create({
      model: MODEL,
      messages: [
        {
          role: 'system',
          content: 'Je bent een expert docent en vragenmaker. Genereer hoogwaardige quiz vragen die perfect aansluiten bij de leerdoelen.'
        },
        {
          role: 'user', 
          content: prompt
        }
      ],
      temperature: 0.7,
      max_tokens: 2000
    });

    const rawContent = response.choices[0]?.message?.content || '';
    const tokens = response.usage?.total_tokens || 0;

    // 5. Parse response based on block type
    const questions = parseQuizContent(blockType, rawContent);
    
    console.log(`✅ ${blockType} generated (${tokens} tokens)`);

    return {
      type: blockType,
      questions,
      metadata: {
        tokens,
        generatedAt: new Date().toISOString(),
        aiModel: MODEL
      }
    };

  } catch (error) {
    console.error(`❌ API error for ${blockType}:`, error);
    throw error;
  }
}

/**
 * Parse AI response into structured quiz questions
 */
function parseQuizContent(blockType: QuizContentBlockType, rawContent: string): QuizQuestion[] {
  // Remove markdown code blocks
  let content = rawContent.trim().replace(/^```(?:json|markdown|text)?\n/, '').replace(/\n```$/, '');
  
  switch (blockType) {
    case 'multiple-choice':
      return parseMultipleChoiceQuestions(content);
    case 'true-false':
      return parseTrueFalseQuestions(content);
    case 'open-questions':
      return parseOpenQuestions(content);
    case 'matching':
      return parseMatchingQuestions(content);
    case 'fill-in-blanks':
      return parseFillInBlanksQuestions(content);
    case 'scenario-questions':
      return parseScenarioQuestions(content);
    default:
      console.warn(`Unknown quiz block type: ${blockType}`);
      return [];
  }
}

// Parsing helpers voor elke content block type
function parseMultipleChoiceQuestions(content: string): QuizQuestion[] {
  try {
    const parsed = JSON.parse(content);
    if (Array.isArray(parsed)) {
      return parsed.map((q, index) => ({
        id: `mc-${index + 1}`,
        type: 'multiple-choice' as const,
        question: q.question || '',
        options: q.options || [],
        correctAnswer: q.correctAnswer || '',
        explanation: q.explanation || '',
        difficulty: q.difficulty || 3,
        points: q.points || 1
      }));
    }
  } catch {
    // Fallback: extract from text format
    return extractQuestionsFromText(content, 'multiple-choice');
  }
  return [];
}

// ... Implementeer andere parsing functies voor elke content block type
```

### **STAP 3: Prompt System Implementeren**

**Maak: `lib/prompts/quiz-prompts.ts`**

```typescript
/**
 * Quiz Content Block Prompts - AI Prompt Templates
 */

import type { QuizContentBlockType, QuizSettings } from '../../types/builder';

export const QUIZ_CONTENT_BLOCK_PROMPTS: Record<QuizContentBlockType, string> = {
  
  'multiple-choice': `# ROL & CONTEXT
Jij bent een ervaren docent en vragenmaker. Je maakt multiple choice vragen die kennis, begrip en toepassing testen.

# INPUT  
- Onderwerp: "{topic}"
- Brontekst: "{source_text}"
- Configuratie: "{config_instructions}"
- Aantal vragen: {questions_count}

# TAAK
Maak {questions_count} multiple choice vragen over het onderwerp "{topic}" gebaseerd op de brontekst. Elke vraag moet 4 antwoordopties hebben waarvan er exact 1 correct is.

# OUTPUT INSTRUCTIES
- Produceer de output als een valide JSON-array
- Elk object moet deze structuur hebben: question, options (array van 4 strings), correctAnswer (string), explanation (korte uitleg), difficulty (1-5), points (meestal 1)
- Zorg dat de vragen logisch opbouwen van makkelijk naar moeilijk
- De incorrecte opties moeten plausibel zijn maar duidelijk fout`,

  'true-false': `# ROL & CONTEXT
Jij bent een expert in het maken van waar/onwaar vragen die misvattingen blootleggen en begrip testen.

# INPUT
- Onderwerp: "{topic}" 
- Brontekst: "{source_text}"
- Configuratie: "{config_instructions}"
- Aantal vragen: {questions_count}

# TAAK
Maak {questions_count} waar/onwaar vragen over "{topic}". Focus op feiten, principes en concepten uit de brontekst.

# OUTPUT INSTRUCTIES  
- Produceer JSON-array met question, correctAnswer (true/false), explanation, difficulty, points
- Vermijd vragen die te obvious zijn
- Include subtiele nuances die echte begrip testen`,

  'open-questions': `# ROL & CONTEXT
Jij bent een didacticus die open vragen maakt die dieper denken stimuleren en toepassing vereisen.

# INPUT
- Onderwerp: "{topic}"
- Brontekst: "{source_text}" 
- Configuratie: "{config_instructions}"
- Aantal vragen: {questions_count}

# TAAK
Maak {questions_count} open vragen over "{topic}" die studenten aanzetten tot nadenken, analyseren en toepassen van kennis.

# OUTPUT INSTRUCTIES
- JSON-array met question, correctAnswer (voorbeeldantwoord), explanation (wat wordt verwacht), difficulty, points  
- Vragen moeten verschillende cognitieve niveaus bestrijken
- Geef concrete, uitgewerkte voorbeeldantwoorden`,

  // ... Implementeer andere content block prompts
};

export function assembleQuizPrompt(
  blockType: QuizContentBlockType,
  topic: string,
  sourceText: string,
  settings: QuizSettings
): string {
  const basePrompt = QUIZ_CONTENT_BLOCK_PROMPTS[blockType];
  
  if (!basePrompt) {
    throw new Error(`No prompt found for quiz content block type: ${blockType}`);
  }
  
  // Build configuration instructions
  const configInstructions: string[] = [];
  
  // Add difficulty level
  configInstructions.push(getDifficultyFragment(settings.difficulty));
  
  // Add context if provided
  if (settings.questionContext) {
    configInstructions.push(`Focus op de volgende context: ${settings.questionContext}`);
  }
  
  // Add feedback setting
  if (settings.showFeedback) {
    configInstructions.push('Geef duidelijke uitleg bij elk antwoord voor leerwaarde');
  }
  
  const combinedConfig = configInstructions.join(' ');
  
  // Replace placeholders
  return basePrompt
    .replace(/\{topic\}/g, topic)
    .replace(/\{source_text\}/g, sourceText)
    .replace(/\{config_instructions\}/g, combinedConfig)
    .replace(/\{questions_count\}/g, settings.questionsPerBlock.toString());
}

function getDifficultyFragment(difficulty: number): string {
  const levels = {
    1: "Maak makkelijke vragen die basiskennis testen. Gebruik eenvoudige taal.",
    2: "Maak vragen van laag niveau die begrip en herkenning testen.",  
    3: "Maak vragen van gemiddeld niveau die begrip en toepassing combineren.",
    4: "Maak uitdagende vragen die analyse en synthese vereisen.",
    5: "Maak complexe vragen die evaluatie en kritisch denken vereisen."
  };
  return levels[difficulty] || levels[3];
}

// Validation en helper functies (hergebruik van theory-prompts.ts)
export function validatePromptAssembly(prompt: string) {
  const placeholderPattern = /\{([^}]+)\}/g;
  const matches = prompt.match(placeholderPattern) || [];
  
  return {
    isValid: matches.length === 0,
    missingPlaceholders: matches
  };
}

export function estimatePromptTokens(prompt: string): number {
  return Math.ceil(prompt.length / 4);
}
```

### **STAP 4: Frontend Config Panel**

**Maak: `components/builder/quiz/QuizConfigPanel.tsx`**

```typescript
'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import type { QuizConfig, QuizContentBlockType, QuizSettings } from '../../../types/builder'

interface QuizConfigPanelProps {
  config?: QuizConfig
  onChange: (config: QuizConfig) => void
}

export default function QuizConfigPanel({ config, onChange }: QuizConfigPanelProps) {
  const [selectedBlocks, setSelectedBlocks] = useState<QuizContentBlockType[]>(
    config?.selectedContentBlocks || []
  )
  
  const [settings, setSettings] = useState<QuizSettings>(
    config?.settings || {
      difficulty: 3,
      questionsPerBlock: 3,
      showFeedback: true,
      allowRetry: true
    }
  )

  // Sync with parent
  useEffect(() => {
    onChange({
      selectedContentBlocks: selectedBlocks,
      settings: settings
    })
  }, [selectedBlocks, settings, onChange])

  const handleBlockToggle = (blockType: QuizContentBlockType) => {
    setSelectedBlocks(prev => 
      prev.includes(blockType)
        ? prev.filter(b => b !== blockType)
        : [...prev, blockType]
    )
  }

  const handleSettingChange = (key: keyof QuizSettings, value: any) => {
    setSettings(prev => ({ ...prev, [key]: value }))
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          Quiz Configuratie
        </h3>
        <p className="text-gray-600">
          Selecteer de quiz types die je wilt genereren en pas instellingen aan.
        </p>
      </div>

      {/* Content Block Selection */}
      <div>
        <h4 className="font-medium text-gray-900 mb-4">
          Quiz Types Selecteren ({selectedBlocks.length}/6 geselecteerd)
        </h4>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {QUIZ_BLOCK_CONFIGS.map(blockConfig => (
            <QuizBlockCard
              key={blockConfig.type}
              config={blockConfig}
              isSelected={selectedBlocks.includes(blockConfig.type)}
              onToggle={() => handleBlockToggle(blockConfig.type)}
            />
          ))}
        </div>
      </div>

      {/* Settings Panel */}
      <div>
        <h4 className="font-medium text-gray-900 mb-4">Instellingen</h4>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Difficulty Level */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Moeilijkheidsgraad: {settings.difficulty}/5
            </label>
            <input
              type="range"
              min="1"
              max="5"
              value={settings.difficulty}
              onChange={(e) => handleSettingChange('difficulty', parseInt(e.target.value))}
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
            />
            <div className="flex justify-between text-xs text-gray-500 mt-1">
              <span>Makkelijk</span>
              <span>Gemiddeld</span>
              <span>Moeilijk</span>
            </div>
          </div>

          {/* Questions per Block */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Vragen per Type
            </label>
            <select
              value={settings.questionsPerBlock}
              onChange={(e) => handleSettingChange('questionsPerBlock', parseInt(e.target.value))}
              className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            >
              <option value={2}>2 vragen</option>
              <option value={3}>3 vragen</option>
              <option value={4}>4 vragen</option>
              <option value={5}>5 vragen</option>
            </select>
          </div>

          {/* Show Feedback */}
          <div className="flex items-center">
            <input
              id="showFeedback"
              type="checkbox"
              checked={settings.showFeedback}
              onChange={(e) => handleSettingChange('showFeedback', e.target.checked)}
              className="h-4 w-4 text-purple-600 border-gray-300 rounded focus:ring-purple-500"
            />
            <label htmlFor="showFeedback" className="ml-2 text-sm text-gray-700">
              Direct feedback tonen
            </label>
          </div>

          {/* Allow Retry */}
          <div className="flex items-center">
            <input
              id="allowRetry"
              type="checkbox"
              checked={settings.allowRetry}
              onChange={(e) => handleSettingChange('allowRetry', e.target.checked)}
              className="h-4 w-4 text-purple-600 border-gray-300 rounded focus:ring-purple-500"
            />
            <label htmlFor="allowRetry" className="ml-2 text-sm text-gray-700">
              Herkansing toestaan
            </label>
          </div>
        </div>

        {/* Context Input */}
        <div className="mt-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Context voor vragen (optioneel)
          </label>
          <input
            type="text"
            value={settings.questionContext || ''}
            onChange={(e) => handleSettingChange('questionContext', e.target.value)}
            placeholder="bijv. 'zakelijke situaties', 'medische context'"
            className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
          />
        </div>
      </div>

      {/* Preview Stats */}
      {selectedBlocks.length > 0 && (
        <div className="bg-purple-50 p-4 rounded-lg">
          <h5 className="font-medium text-purple-900 mb-2">Verwachte Output</h5>
          <div className="text-sm text-purple-700 space-y-1">
            <p>• {selectedBlocks.length} quiz types geselecteerd</p>
            <p>• ~{selectedBlocks.length * settings.questionsPerBlock} vragen totaal</p>
            <p>• Geschatte tijd: {Math.ceil(selectedBlocks.length * settings.questionsPerBlock * 1.5)} minuten</p>
          </div>
        </div>
      )}
    </div>
  )
}

// Quiz Block Card Component
function QuizBlockCard({ config, isSelected, onToggle }) {
  return (
    <motion.div
      whileHover={{ scale: 1.02 }}
      className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${
        isSelected 
          ? 'border-purple-500 bg-purple-50' 
          : 'border-gray-200 bg-white hover:border-purple-300'
      }`}
      onClick={onToggle}
    >
      <div className="flex items-start gap-3">
        <config.icon className={`w-6 h-6 mt-1 ${config.iconColor}`} />
        <div className="flex-1">
          <h5 className="font-medium text-gray-900">{config.title}</h5>
          <p className="text-sm text-gray-600 mt-1">{config.description}</p>
          <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
            <span>{config.difficulty}</span>
            <span>~{config.estimatedTokens} tokens</span>
          </div>
        </div>
        {isSelected && (
          <div className="w-5 h-5 bg-purple-500 rounded-full flex items-center justify-center">
            <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
            </svg>
          </div>
        )}
      </div>
    </motion.div>
  )
}

// Content block configurations
const QUIZ_BLOCK_CONFIGS = [
  {
    type: 'multiple-choice' as QuizContentBlockType,
    title: 'Multiple Choice',
    description: 'Klassieke meerkeuzevragen met 4 opties',
    difficulty: 'basic',
    estimatedTokens: 400,
    icon: CheckCircleIcon,
    iconColor: 'text-green-500'
  },
  // ... andere configuraties
]
```

### **STAP 5: Student Interface Renderer**

**Maak: `components/activities/quiz/QuizContentRenderer.tsx`**

```typescript
'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import type { QuizContent, QuizQuestion } from '../../../types/builder'

interface QuizContentRendererProps {
  content: QuizContent
  onComplete?: (results: QuizResults) => void
}

interface QuizResults {
  totalQuestions: number
  correctAnswers: number
  timeSpent: number
  answers: QuestionAnswer[]
}

export default function QuizContentRenderer({ content, onComplete }: QuizContentRendererProps) {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0)
  const [userAnswers, setUserAnswers] = useState<Record<string, string>>({})
  const [showResults, setShowResults] = useState(false)
  const [startTime] = useState(Date.now())

  // Flatten all questions from all blocks
  const allQuestions = content.blocks.flatMap(block => block.questions)
  const currentQuestion = allQuestions[currentQuestionIndex]

  const handleAnswer = (questionId: string, answer: string) => {
    setUserAnswers(prev => ({ ...prev, [questionId]: answer }))
  }

  const handleNext = () => {
    if (currentQuestionIndex < allQuestions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1)
    } else {
      // Quiz completed
      setShowResults(true)
      if (onComplete) {
        const results = calculateResults()
        onComplete(results)
      }
    }
  }

  const calculateResults = (): QuizResults => {
    const correctAnswers = allQuestions.filter(q => 
      userAnswers[q.id] === q.correctAnswer
    ).length
    
    return {
      totalQuestions: allQuestions.length,
      correctAnswers,
      timeSpent: Math.round((Date.now() - startTime) / 1000 / 60),
      answers: allQuestions.map(q => ({
        questionId: q.id,
        userAnswer: userAnswers[q.id],
        correctAnswer: q.correctAnswer,
        isCorrect: userAnswers[q.id] === q.correctAnswer
      }))
    }
  }

  if (showResults) {
    return <QuizResults results={calculateResults()} questions={allQuestions} />
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      {/* Progress Bar */}
      <div className="mb-8">
        <div className="flex justify-between text-sm text-gray-600 mb-2">
          <span>Vraag {currentQuestionIndex + 1} van {allQuestions.length}</span>
          <span>{Math.round(((currentQuestionIndex + 1) / allQuestions.length) * 100)}% voltooid</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div 
            className="bg-purple-600 h-2 rounded-full transition-all duration-300"
            style={{ width: `${((currentQuestionIndex + 1) / allQuestions.length) * 100}%` }}
          />
        </div>
      </div>

      {/* Question */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentQuestion.id}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          className="bg-white rounded-xl shadow-lg p-8"
        >
          <QuestionRenderer
            question={currentQuestion}
            userAnswer={userAnswers[currentQuestion.id]}
            onAnswer={(answer) => handleAnswer(currentQuestion.id, answer)}
          />

          {/* Navigation */}
          <div className="flex justify-between mt-8">
            <button
              onClick={() => setCurrentQuestionIndex(prev => Math.max(0, prev - 1))}
              disabled={currentQuestionIndex === 0}
              className="px-4 py-2 text-gray-600 hover:text-gray-800 disabled:opacity-50"
            >
              ← Vorige
            </button>
            
            <button
              onClick={handleNext}
              disabled={!userAnswers[currentQuestion.id]}
              className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {currentQuestionIndex === allQuestions.length - 1 ? 'Voltooien' : 'Volgende →'}
            </button>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

// Question type renderers
function QuestionRenderer({ question, userAnswer, onAnswer }) {
  switch (question.type) {
    case 'multiple-choice':
      return <MultipleChoiceQuestion question={question} userAnswer={userAnswer} onAnswer={onAnswer} />
    case 'true-false':
      return <TrueFalseQuestion question={question} userAnswer={userAnswer} onAnswer={onAnswer} />
    case 'open':
      return <OpenQuestion question={question} userAnswer={userAnswer} onAnswer={onAnswer} />
    default:
      return <div>Onbekend vraag type: {question.type}</div>
  }
}

function MultipleChoiceQuestion({ question, userAnswer, onAnswer }) {
  return (
    <div>
      <h3 className="text-xl font-semibold text-gray-900 mb-6">
        {question.question}
      </h3>
      
      <div className="space-y-3">
        {question.options?.map((option, index) => (
          <label
            key={index}
            className={`flex items-center p-4 rounded-lg border-2 cursor-pointer transition-all ${
              userAnswer === option
                ? 'border-purple-500 bg-purple-50'
                : 'border-gray-200 hover:border-purple-300'
            }`}
          >
            <input
              type="radio"
              name={question.id}
              value={option}
              checked={userAnswer === option}
              onChange={(e) => onAnswer(e.target.value)}
              className="sr-only"
            />
            <div className={`w-4 h-4 rounded-full border-2 mr-3 flex items-center justify-center ${
              userAnswer === option ? 'border-purple-500' : 'border-gray-300'
            }`}>
              {userAnswer === option && (
                <div className="w-2 h-2 bg-purple-500 rounded-full" />
              )}
            </div>
            <span className="text-gray-900">{option}</span>
          </label>
        ))}
      </div>
    </div>
  )
}

// ... Implementeer andere question renderers
```

### **STAP 6: Builder Integration**

**Update: `components/builder/steps/ActivitySelector.tsx`**

```typescript
// Voeg toe aan de imports
import QuizConfigPanel from '../quiz/QuizConfigPanel'

// Voeg toe aan de activity configs object
const activityConfigs = {
  quiz: {
    icon: QuestionMarkCircleIcon,
    title: "Quiz", 
    description: "Interactieve vragen om kennis te testen",
    color: "bg-green-50 border-green-200",
    iconColor: "text-green-600",
    configPanel: QuizConfigPanel
  },
  // ... andere activities
}

// De rest van de component blijft hetzelfde - het systeem herkent automatisch nieuwe activities
```

### **STAP 7: API Integration**

**Update: `src/app/api/generate/route.ts`**

```typescript
// Voeg toe aan imports
import { generateQuizContentBlocks } from '../../../../lib/openrouter-quiz'

// Voeg toe aan handleNewBuilderRequest functie
async function handleNewBuilderRequest(body: any): Promise<any> {
  // ... bestaande code voor topic extraction

  const generatedActivities = []

  for (const activityType of body.selectedActivities) {
    switch (activityType) {
      case 'theory':
        // ... bestaande theorie code
        break
        
      case 'quiz':
        if (body.activityConfigs?.quiz) {
          console.log('🎯 Processing quiz with contentblocks...')
          
          const quizConfig = body.activityConfigs.quiz
          const quizContent = await generateQuizContentBlocks({
            sourceContent: body.sourceContent,
            topic: extractedTopic,
            selectedContentBlocks: quizConfig.selectedContentBlocks,
            settings: quizConfig.settings
          })
          
          generatedActivities.push({
            id: `quiz-${Date.now()}`,
            type: 'quiz',
            title: `Quiz: ${extractedTopic}`,
            description: `Interactieve quiz met ${quizContent.metadata.totalQuestions} vragen`,
            content: quizContent
          })
          
          console.log('✅ Quiz generated with content blocks')
        }
        break
        
      // ... Voeg hier andere activity types toe in de toekomst
        
      default:
        console.warn(`Unknown activity type: ${activityType}`)
    }
  }

  // ... rest van functie blijft hetzelfde
}
```

---

## 🧪 **Testing Checklist**

### **Backend Testing**
- [ ] AI service genereert correct content voor alle block types
- [ ] Prompt assembly werkt zonder missing placeholders  
- [ ] Error handling werkt bij AI failures
- [ ] Token estimation is accuraat
- [ ] Database storage werkt correct

### **Frontend Testing**
- [ ] Config panel toont alle content blocks
- [ ] Settings worden correct opgeslagen in form state
- [ ] State synchronisatie werkt tussen components
- [ ] Preview toont gegenereerde content blocks
- [ ] Student interface rendert quiz correct

### **Integration Testing**
- [ ] Complete workflow van builder naar student werkt
- [ ] Generated content wordt correct opgeslagen
- [ ] Share URLs werken voor nieuwe quiz activiteiten
- [ ] Backwards compatibility blijft intact
- [ ] Error states worden graceful afgehandeld

### **User Experience Testing**
- [ ] UI is intuïtief en consistent met theorie implementatie
- [ ] Loading states en feedback zijn duidelijk
- [ ] Mobile responsive design werkt goed
- [ ] Accessibility vereisten zijn vervuld

---

## 📚 **Next Steps**

### **Na Implementatie**
1. **Documentation updaten** - README en CHANGELOG bijwerken
2. **Performance monitoring** - Token usage en generation times meten
3. **User feedback verzamelen** - Docenten testen de nieuwe functionaliteit
4. **Iteratie en verbetering** - Prompts optimaliseren op basis van resultaten

### **Toekomstige Uitbreidingen**
1. **Flashcards implementeren** - Volg hetzelfde patroon als quiz
2. **Memory Games toevoegen** - Matching en associatie games
3. **Escape Room scenarios** - Story-driven content blocks
4. **Advanced Analytics** - Track student performance per content block
5. **Template System** - Pre-made content block combinaties

---

## 🏆 **Conclusie**

Door deze implementatie guide te volgen, kun je elke nieuwe activiteit toevoegen aan het Content Block System. Het patroon is consistent:

1. **Definieer** je content block types en settings
2. **Implementeer** de AI service en prompts  
3. **Bouw** de config panel en renderer components
4. **Integreer** met de bestaande builder architectuur
5. **Test** en optimaliseer de complete workflow

Het systeem is ontworpen voor uitbreiding - elke nieuwe activiteit volgt hetzelfde patroon en hergebruikt de bestaande infrastructuur. Dit maakt ontwikkeling snel en consistent.

**Succes met je implementatie! 🚀** 