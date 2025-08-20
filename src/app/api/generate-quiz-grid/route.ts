import { NextRequest, NextResponse } from 'next/server';

// Ensure Node.js runtime so background generation continues after returning response
export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
import { supabase } from '../../../../lib/supabase';
import OpenAI from 'openai';
import type { QuizGridContent, QuizGridLevel, QuizQuestion } from '../../../../types/builder';

// Initialize OpenRouter client
const openrouter = new OpenAI({
  apiKey: process.env.OPENROUTER_API_KEY,
  baseURL: 'https://openrouter.ai/api/v1',
});

const MODEL = process.env.QUIZ_AI_MODEL || 'openai/gpt-oss-120b';

// 🎯 IN-MEMORY STATUS TRACKING for real-time progress
const generationStatus = new Map<string, {
  status: 'generating' | 'completed' | 'failed'
  currentLevel?: string
  completedLevels: string[]
  totalLevels: number
  startedAt: string
  progress: number
  error?: string
}>()

// 🎯 GET endpoint for progress polling
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const environmentId = searchParams.get('environmentId')
  
  if (!environmentId) {
    return NextResponse.json({ error: 'Environment ID required' }, { status: 400 })
  }
  
  const status = generationStatus.get(environmentId)
  
  if (!status) {
    return NextResponse.json({ 
      status: 'not_found',
      isLive: false 
    })
  }
  
  return NextResponse.json({
    status: status.status,
    currentLevel: status.currentLevel,
    completedLevels: status.completedLevels,
    totalLevels: status.totalLevels,
    progress: status.progress,
    isLive: status.status === 'generating',
    startedAt: status.startedAt,
    error: status.error
  })
}

// Model configuration (consistent with working APIs)
// Use a currently valid OpenRouter model ID as fallback
const FALLBACK_MODEL = "google/gemini-2.5-flash";

// Timeout and retry configuration
const OPENROUTER_TIMEOUT = 30000; // 30 seconds
const OPENROUTER_RETRY_ATTEMPTS = 2;

/**
 * Clean JSON response by removing markdown formatting
 * (Same pattern as working Theory/Flashcard APIs)
 */
function cleanJsonResponse(content: string): string {
  // Remove markdown code blocks
  let cleaned = content.replace(/```json\s*/g, '').replace(/```\s*/g, '');
  
  // Remove any leading/trailing whitespace
  cleaned = cleaned.trim();
  
  // Find the first { and last } to extract JSON object
  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    cleaned = cleaned.substring(firstBrace, lastBrace + 1);
  }
  
  return cleaned;
}

// Enhanced timeout wrapper (same as working APIs)
async function retryWithTimeout<T>(
  apiCall: () => Promise<T>,
  operation: string,
  attempts: number = OPENROUTER_RETRY_ATTEMPTS
): Promise<T> {
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      console.log(`🔄 OpenRouter Quiz Grid (${operation}) attempt ${attempt}/${attempts}`)
      
      const startTime = Date.now()
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => {
          console.error(`⏰ TIMEOUT: Quiz Grid ${operation} exceeded ${OPENROUTER_TIMEOUT}ms`)
          reject(new Error(`⏰ OpenRouter API timeout: ${operation} exceeded ${OPENROUTER_TIMEOUT}ms`))
        }, OPENROUTER_TIMEOUT)
      })

      const result = await Promise.race([apiCall(), timeoutPromise])
      const duration = Date.now() - startTime
      console.log(`✅ Quiz Grid ${operation} completed in ${duration}ms`)
      return result
      
    } catch (error) {
      const isLastAttempt = attempt === attempts
      
      if (isLastAttempt) {
        console.error(`💥 Quiz Grid ${operation} failed after ${attempts} attempts:`, error)
        throw error
      }
      
      // Wait before retry (exponential backoff)
      const waitTime = Math.min(1000 * Math.pow(2, attempt - 1), 5000)
      console.warn(`⏳ Retrying Quiz Grid ${operation} in ${waitTime}ms...`)
      await new Promise(resolve => setTimeout(resolve, waitTime))
    }
  }
  
  throw new Error(`Failed after ${attempts} attempts`)
}

interface QuizGridGenerationRequest {
  environmentId: string;
  quizConfig?: {
    questionsPerQuiz: number;    // 5-15 questions per quiz variant
    clearancePercentage: number; // Percentage needed to clear level
    autoGenerate: boolean;       // Always true
  };
}

// RTTI Level Configuration
const RTTI_LEVELS = [
  {
    level: 1,
    type: 'reproduction_mc' as const,
    name: 'Reproductie - Multiple Choice',
    description: 'Toets basiskennis met meerkeuzevragen over feiten en definities',
    prompt: `Genereer reproductie multiple choice vragen. Focus op:
    - Directe feiten, definities en basiskennis
    - Vragen beginnen vaak met "Wat is...", "Welk kenmerk...", "Noem de..."
    - 4 antwoordopties per vraag met 1 correct antwoord
    - Duidelijke uitleg waarom het juiste antwoord correct is`
  },
  {
    level: 2,
    type: 'reproduction_writing' as const,
    name: 'Reproductie - Schrijven', 
    description: 'Beschrijf concepten in eigen woorden zonder hulp van antwoordopties',
    prompt: `Genereer reproductie schrijfvragen. Focus op:
    - Omschrijven van geleerde concepten in eigen woorden
    - Vragen zoals "Leg uit wat...", "Omschrijf de kenmerken van...", "Verklaar het begrip..."
    - Open vragen zonder antwoordopties
    - Modelantwoord met cruciale elementen voor AI-beoordeling`
  }
  // 🚀 TEMPORARY: Levels 3-6 disabled for faster testing
  /*
  {
    level: 3,
    type: 'application_mc' as const,
    name: 'Toepassing - Multiple Choice',
    description: 'Pas kennis toe in herkenbare praktijksituaties',
    prompt: `Genereer toepassing multiple choice vragen. Focus op:
    - Korte situatieschets gevolgd door een vraag
    - Herkenbare, eenvoudige casussen: "Bedrijf X doet dit in markt Y..."
    - Toepassing van geleerde regels en concepten
    - Uitleg die expliciet de link legt tussen casus en juiste concept`
  },
  {
    level: 4,
    type: 'application_writing' as const,
    name: 'Toepassing - Schrijven',
    description: 'Leg uit waarom concepten van toepassing zijn met onderbouwing',
    prompt: `Genereer toepassing schrijfvragen. Focus op:
    - Casus waarbij student moet uitleggen waarom concept van toepassing is
    - Vragen zoals "Leg uit waarom...", "Beargumenteer welk model...", "Laat zien dat..."
    - Student moet redenering achter toepassing verwoorden
    - Modelantwoord met correcte toepassing én onderliggende redenering`
  },
  {
    level: 5,
    type: 'insight_mc' as const,
    name: 'Inzicht - Multiple Choice',
    description: 'Analyseer complexe nieuwe situaties en voorspel gevolgen',
    prompt: `Genereer inzicht multiple choice vragen. Focus op:
    - Complexe, nieuwe situaties die hogere-orde denken vereisen
    - Uitgebreide, onbekende casussen over gevolgen, beste strategie, diepere oorzaak
    - Vragen zoals "Wat is het meest waarschijnlijke langetermijngevolg?", "Welke conclusie is gerechtvaardigd?"
    - 4 plausibele opties gebaseerd op veelvoorkomende denkfouten
    - Gedetailleerde uitleg waarom andere opties onjuist zijn`
  },
  {
    level: 6,
    type: 'insight_writing' as const,
    name: 'Inzicht - Schrijven',
    description: 'Evalueer en combineer concepten zelfstandig met volledige onderbouwing',
    prompt: `Genereer inzicht schrijfvragen. Focus op:
    - Zeer open vragen gebaseerd op authentieke bronnen
    - Complexe situaties analyseren, concepten combineren, evalueren
    - Vragen zoals "Analyseer en schrijf onderbouwd advies...", "Vergelijk strategieën en beargumenteer..."
    - Student moet zelfstandig onderbouwd, eigen antwoord formuleren
`
  }
  */
];

/**
 * POST /api/generate-quiz-grid
 * 
 * Generates complete 6-level RTTI Quiz Grid with configurable questions per variant
 * (6 levels × 2 variants × configured questions each)
 */
export async function POST(_request: NextRequest) {
  // Quiz Grid generatie tijdelijk uitgeschakeld
  return NextResponse.json({ success: false, error: 'Quiz Grid generatie is tijdelijk uitgeschakeld' }, { status: 503 })
}

/**
 * Generate complete 6-level RTTI quiz grid with AI and progress tracking
 */
async function generateCompleteQuizGrid(sourceContent: string, config: { questionsPerQuiz: number; clearancePercentage: number; autoGenerate: boolean }, environmentId: string): Promise<QuizGridContent> {
  const startTime = Date.now();
  let totalTokensUsed = 0;
  
  // Extract subject from content
  const subject = await extractSubject(sourceContent);
  
  // Generate levels sequentially with progress updates
  const generatedLevels: QuizGridLevel[] = [];
  
  for (let i = 0; i < RTTI_LEVELS.length; i++) {
    const levelConfig = RTTI_LEVELS[i];
    
    // Update progress status
    const currentStatus = generationStatus.get(environmentId);
    if (currentStatus) {
      currentStatus.currentLevel = `Level ${levelConfig.level}: ${levelConfig.name}`;
      currentStatus.progress = Math.round(((i + 0.5) / currentStatus.totalLevels) * 100);
      generationStatus.set(environmentId, currentStatus);
    }
    
    console.log(`🎯 Generating Level ${levelConfig.level}: ${levelConfig.name} (${i + 1}/${RTTI_LEVELS.length})`);
    
    try {
      const level = await generateLevel(levelConfig, sourceContent, subject, config);
      generatedLevels.push(level);
      
      // Update completion status
      const updatedStatus = generationStatus.get(environmentId);
      if (updatedStatus) {
        updatedStatus.completedLevels.push(`Level ${levelConfig.level}`);
        updatedStatus.progress = Math.round(((i + 1) / updatedStatus.totalLevels) * 100);
        generationStatus.set(environmentId, updatedStatus);
      }
      
      console.log(`✅ Level ${levelConfig.level} completed`);
      
      // Add delay between levels
      await new Promise(resolve => setTimeout(resolve, 500));
      
    } catch (error) {
      console.error(`❌ Failed to generate Level ${levelConfig.level}:`, error);
      // Continue with other levels even if one fails
    }
  }
  
  // Calculate total tokens and duration
  generatedLevels.forEach(level => {
    if (level.quizA.questions[0]) {
      totalTokensUsed += estimateTokensForLevel(level);
    }
  });
  
  const generationTime = Date.now() - startTime;
  const estimatedTotalDuration = calculateTotalDuration(generatedLevels);
  
  // Diagnostics logging for empty variants
  const diag = {
    hasLevel1A: !!(generatedLevels[0]?.quizA?.questions?.length),
    hasLevel1B: !!(generatedLevels[0]?.quizB?.questions?.length),
    hasLevel2A: !!(generatedLevels[1]?.quizA?.questions?.length),
    hasLevel2B: !!(generatedLevels[1]?.quizB?.questions?.length)
  }
  console.log('🧪 QuizGrid generation diagnostics:', diag)

  // Build grid content with only the generated levels
  const gridContent: QuizGridContent = {
    sourceContent,
    subject,
    gridLevels: {
      level1: generatedLevels[0] || {
        type: 'reproduction_mc',
        name: 'Reproductie - Multiple Choice',
        description: 'Fallback niveau (AI faalde)',
        quizA: generateFallbackVariant(RTTI_LEVELS[0] as any, 'A', subject, config),
        quizB: generateFallbackVariant(RTTI_LEVELS[0] as any, 'B', subject, config)
      },
      level2: generatedLevels[1] || {
        type: 'reproduction_writing',
        name: 'Reproductie - Schrijven',
        description: 'Fallback niveau (AI faalde)',
        quizA: generateFallbackVariant(RTTI_LEVELS[1] as any, 'A', subject, config),
        quizB: generateFallbackVariant(RTTI_LEVELS[1] as any, 'B', subject, config)
      }, 
      level3: generatedLevels[2] || null,
      level4: generatedLevels[3] || null,
      level5: generatedLevels[4] || null,
      level6: generatedLevels[5] || null
    },
    metadata: {
      generatedAt: new Date().toISOString(),
      aiModel: 'openai/gpt-oss-120b',
      tokenUsage: totalTokensUsed,
      subject,
      totalQuestions: RTTI_LEVELS.length * 2 * config.questionsPerQuiz, // Dynamic based on actual levels
      estimatedTotalDuration,
      difficultyDistribution: {
        level1: generatedLevels[0] ? 1 : 0,
        level2: generatedLevels[1] ? 2 : 0,
        level3: generatedLevels[2] ? 3 : 0, 
        level4: generatedLevels[3] ? 4 : 0,
        level5: generatedLevels[4] ? 5 : 0,
        level6: generatedLevels[5] ? 5 : 0
      }
    }
  };
  
  return gridContent;
}

/**
 * Generate single level with variants A and B
 */
async function generateLevel(
  levelConfig: typeof RTTI_LEVELS[0], 
  sourceContent: string, 
  subject: string,
  config: { questionsPerQuiz: number; clearancePercentage: number; autoGenerate: boolean }
): Promise<QuizGridLevel> {
  
  console.log(`🎯 Generating Level ${levelConfig.level}: ${levelConfig.name}`);
  
  // Generate both variants with fault tolerance
  const [resA, resB] = await Promise.allSettled([
    generateVariant(levelConfig, sourceContent, subject, 'A', config),
    generateVariant(levelConfig, sourceContent, subject, 'B', config)
  ]);

  const variantA = resA.status === 'fulfilled'
    ? resA.value
    : (() => {
        console.warn(`⚠️ Variant A failed for level ${levelConfig.level}, using fallback`);
        return generateFallbackVariant(levelConfig, 'A', subject, config);
      })();

  const variantB = resB.status === 'fulfilled'
    ? resB.value
    : (() => {
        console.warn(`⚠️ Variant B failed for level ${levelConfig.level}, using fallback`);
        return generateFallbackVariant(levelConfig, 'B', subject, config);
      })();
  
  // Resolve in case fallback functions returned a plain object synchronously
  const [finalA, finalB] = await Promise.all([
    Promise.resolve(variantA as any),
    Promise.resolve(variantB as any)
  ]);

  return {
    type: levelConfig.type,
    name: levelConfig.name,
    description: levelConfig.description,
    quizA: finalA,
    quizB: finalB
  };
}

/**
 * Generate single quiz variant (A or B) for a level
 */
async function generateVariant(
  levelConfig: typeof RTTI_LEVELS[0],
  sourceContent: string,
  subject: string,
  variant: 'A' | 'B',
  config: { questionsPerQuiz: number; clearancePercentage: number; autoGenerate: boolean }
): Promise<any> {
  
  const isWriting = levelConfig.type.includes('writing');
  
  const prompt = `Je bent een expert onderwijskundige die RTTI-gebaseerde quiz vragen genereert.

ONDERWERP: ${subject}
BRON MATERIAAL: ${sourceContent}

LEVEL SPECIFICATIE:
${levelConfig.prompt}

VARIANT: ${variant} (Maak andere vragen dan variant ${variant === 'A' ? 'B' : 'A'})

VEREISTEN:
- Genereer precies ${config.questionsPerQuiz} unieke vragen voor ${levelConfig.name}
- ${isWriting ? 'Open schrijfvragen met modelantwoorden' : 'Multiple choice met 4 opties per vraag'}
- Gebruik alleen informatie uit het bronmateriaal
- Moeilijkheidsgraad: Level ${levelConfig.level} van 6
- Alle vragen in het Nederlands

${isWriting ? `
SCHRIJFVRAGEN FORMAT:
{
  "questions": [
    {
      "id": "l${levelConfig.level}${variant.toLowerCase()}_q1",
      "questionType": "writing",
      "question": "Open vraag hier...",
      "idealAnswer": "Uitgebreid modelantwoord met alle cruciale elementen...",
      "assessmentCriteria": ["Criterium 1", "Criterium 2", "Criterium 3"],
      "difficulty": ${levelConfig.level},
      "points": ${15 + levelConfig.level * 5},
      "timeEstimate": ${90 + levelConfig.level * 30}
    }
  ]
}` : `
MULTIPLE CHOICE FORMAT:
{
  "questions": [
    {
      "id": "l${levelConfig.level}${variant.toLowerCase()}_q1", 
      "questionType": "multiple_choice",
      "question": "Vraag hier...",
      "options": ["Optie A", "Optie B", "Optie C", "Optie D"],
      "correctAnswer": "Correcte optie tekst",
      "explanation": "Waarom dit antwoord correct is en waarom andere opties fout zijn...",
      "difficulty": ${levelConfig.level},
      "points": ${10 + levelConfig.level * 5},
      "timeEstimate": ${30 + levelConfig.level * 15}
    }
  ]
}`}

Antwoord ALLEEN met geldige JSON, geen extra tekst.`;

  try {
    // Use OpenAI SDK with retry logic (same as working APIs)
    const response = await retryWithTimeout(
      () => openrouter.chat.completions.create({
        model: MODEL,
        messages: [
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: 4000,
        top_p: 0.9,
        response_format: { type: 'json_object' }
      }),
      `Quiz Generation Level ${levelConfig.level} Variant ${variant}`
    );
    
    const rawContent = response.choices[0]?.message?.content;
    if (!rawContent) {
      throw new Error('Empty response from AI model');
    }
    
    // Clean markdown formatting from AI response
    const cleanedContent = cleanJsonResponse(rawContent);
    let parsedResponse: any;
    try {
      parsedResponse = JSON.parse(cleanedContent);
    } catch (e) {
      // As a safety net, try to extract JSON object boundaries again
      const first = cleanedContent.indexOf('{');
      const last = cleanedContent.lastIndexOf('}');
      if (first !== -1 && last !== -1 && last > first) {
        parsedResponse = JSON.parse(cleanedContent.substring(first, last + 1));
      } else {
        throw e;
      }
    }
    
    if (!parsedResponse.questions || !Array.isArray(parsedResponse.questions)) {
      throw new Error('Invalid AI response format: missing questions array');
    }

    // Validate non-empty and minimal schema; if empty, trigger fallback flow
    const rawQuestions = parsedResponse.questions as any[];
    if (rawQuestions.length === 0) {
      throw new Error(`AI returned empty questions array for Level ${levelConfig.level} Variant ${variant}`);
    }

    console.log(`✅ Successfully generated ${rawQuestions.length} questions for Level ${levelConfig.level} Variant ${variant}`);
    
    return {
      id: variant,
      questions: rawQuestions,
      estimatedDuration: Math.round(rawQuestions.reduce((sum: number, q: any) => sum + (q.timeEstimate || 60), 0) / 60),
      generatedAt: new Date().toISOString()
    };
    
  } catch (error) {
    console.error(`❌ Error generating variant ${variant} for level ${levelConfig.level}:`, error);
    
    // Try fallback model before giving up
    try {
      console.log(`🔄 Trying fallback model for Level ${levelConfig.level} Variant ${variant}...`);
      
      const fallbackResponse = await retryWithTimeout(
        () => openrouter.chat.completions.create({
          model: FALLBACK_MODEL,
          messages: [
            {
              role: 'user',
              content: prompt
            }
          ],
          temperature: 0.7,
          max_tokens: 4000,
          top_p: 0.9,
          response_format: { type: 'json_object' }
        }),
        `Quiz Generation Fallback Level ${levelConfig.level} Variant ${variant}`
      );
      
      const fallbackContent = fallbackResponse.choices[0]?.message?.content;
      if (fallbackContent) {
        const cleanedFallback = cleanJsonResponse(fallbackContent);
        const parsedFallback = JSON.parse(cleanedFallback);
        if (parsedFallback.questions && Array.isArray(parsedFallback.questions) && parsedFallback.questions.length > 0) {
          console.log(`✅ Fallback model success for Level ${levelConfig.level} Variant ${variant} with ${parsedFallback.questions.length} questions`);
          return {
            id: variant,
            questions: parsedFallback.questions,
            estimatedDuration: Math.round(parsedFallback.questions.reduce((sum: number, q: any) => sum + (q.timeEstimate || 60), 0) / 60),
            generatedAt: new Date().toISOString()
          };
        } else {
          console.warn(`⚠️ Fallback model returned empty/invalid questions for Level ${levelConfig.level} Variant ${variant}`)
        }
      }
    } catch (fallbackError) {
      console.error(`❌ Fallback model also failed for Level ${levelConfig.level} Variant ${variant}:`, fallbackError);
    }
    
    // Final fallback: generate basic questions to prevent complete failure
    console.log(`🆘 Using emergency fallback questions for Level ${levelConfig.level} Variant ${variant}`);
    return generateFallbackVariant(levelConfig, variant, subject, config);
  }
}

/**
 * Extract subject from source content using AI
 */
async function extractSubject(sourceContent: string): Promise<string> {
  // Lokale, snelle heuristiek zonder extra AI-call
  const text = (sourceContent || '').trim();
  if (!text) return 'Onbekend Onderwerp';

  // Neem de eerste zin/regel
  const firstPiece = text.split(/[.!?\n]+/).find(s => s && s.trim().length > 0) || text;

  // Verwijder veelvoorkomende beginfrasen
  const cleaned = firstPiece.replace(/^(Ik wil|Maak|Creëer|Genereer|Schrijf over|Het onderwerp is|Dit gaat over|Onderwerp:)\s+/i, '').trim();

  // Beperk tot maximaal 3 woorden of 60 karakters
  const words = cleaned.split(/\s+/).filter(Boolean);
  let subject = words.slice(0, 3).join(' ');
  if (subject.length > 60) subject = subject.slice(0, 60);

  return subject || 'Onbekend Onderwerp';
}

/**
 * Call OpenRouter API for AI generation
 */
// Verwijderd: externe OpenRouter-subjectextractie (niet meer nodig)

/**
 * Generate fallback questions if AI generation fails
 */
function generateFallbackVariant(levelConfig: typeof RTTI_LEVELS[0], variant: 'A' | 'B', subject: string, config: { questionsPerQuiz: number; clearancePercentage: number; autoGenerate: boolean }): any {
  const isWriting = levelConfig.type.includes('writing');
  
  const fallbackQuestions = Array.from({ length: config.questionsPerQuiz }, (_, i) => ({
    id: `l${levelConfig.level}${variant.toLowerCase()}_q${i + 1}`,
    questionType: isWriting ? 'writing' : 'multiple_choice',
    question: `Fallback vraag ${i + 1} voor ${levelConfig.name} over ${subject}`,
    ...(isWriting ? {
      idealAnswer: `Modelantwoord voor vraag ${i + 1}`,
      assessmentCriteria: ['Criterium 1', 'Criterium 2']
    } : {
      options: ['Optie A', 'Optie B', 'Optie C', 'Optie D'],
      correctAnswer: 'Optie A',
      explanation: 'Uitleg voor correct antwoord'
    }),
    difficulty: levelConfig.level,
    points: 10 + levelConfig.level * 5,
    timeEstimate: isWriting ? 120 : 60
  }));
  
  return {
    id: variant,
    questions: fallbackQuestions,
    estimatedDuration: isWriting ? 20 : 10,
    generatedAt: new Date().toISOString()
  };
}

/**
 * Utility functions
 */
function estimateTokensForLevel(level: QuizGridLevel): number {
  // Rough estimation: ~50 tokens per question
  const questionsCount = (level.quizA.questions?.length || 0) + (level.quizB.questions?.length || 0);
  return questionsCount * 50;
}

function calculateTotalDuration(levels: QuizGridLevel[]): number {
  return levels.reduce((total, level) => {
    return total + (level.quizA.estimatedDuration || 0) + (level.quizB.estimatedDuration || 0);
  }, 0);
}