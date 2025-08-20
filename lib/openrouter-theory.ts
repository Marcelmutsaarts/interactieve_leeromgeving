/**
 * OpenRouter Theory Content Blocks Service
 * 
 * Dedicated service for generating theory content using the new contentblok system.
 * This runs parallel to the existing openrouter.ts to maintain backwards compatibility.
 */

import OpenAI from 'openai';
import type { 
  TheoryConfig, 
  TheoryContent, 
  GeneratedContentBlock, 
  ContentBlockType,
  TheorySettings 
} from '../types/builder';

import { 
  assembleTheoryPrompt,
  validatePromptAssembly,
  estimatePromptTokens 
} from './prompts/theory-prompts';

import { 
  getContentBlockById 
} from './activities/content-blocks';

import { 
  formatEducationLevelPromptForAI, 
  type EducationLevel 
} from './prompts/education-level-prompts';

// Add timeout configuration
const OPENROUTER_TIMEOUT = 30000 // 30 seconds per API call
const OPENROUTER_RETRY_ATTEMPTS = 1

// Enhanced timeout wrapper for OpenRouter requests
async function retryWithTimeout<T>(
  apiCall: () => Promise<T>,
  operation: string,
  attempts: number = OPENROUTER_RETRY_ATTEMPTS,
  customTimeoutMs?: number
): Promise<T> {
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const timeoutMs = customTimeoutMs || OPENROUTER_TIMEOUT
      console.log(`🔄 OpenRouter Theory Block (${operation}) attempt ${attempt}/${attempts}`)
      console.log(`🔥 TIMEOUT: Starting ${timeoutMs}ms timer for ${operation}`)
      
      const startTime = Date.now()
      let timeoutId: NodeJS.Timeout | undefined
      const timeoutPromise = new Promise<never>((_, reject) => {
        timeoutId = setTimeout(() => {
          console.error(`⏰ TIMEOUT TRIGGERED: ${operation} exceeded ${timeoutMs}ms`)
          reject(new Error(`⏰ OpenRouter API timeout: ${operation} exceeded ${timeoutMs}ms`))
        }, timeoutMs)
      })

      const result = await Promise.race([apiCall(), timeoutPromise])
      if (timeoutId) clearTimeout(timeoutId)
      const duration = Date.now() - startTime
      console.log(`✅ TIMEOUT: Operation ${operation} completed in ${duration}ms (before timeout)`)
      return result
      
    } catch (error) {
      const isLastAttempt = attempt === attempts
      const isTimeout = error instanceof Error && error.message.includes('timeout')
      
      if (isTimeout) {
        console.error(`🚨 OPENROUTER THEORY TIMEOUT (attempt ${attempt}): ${operation}`, {
          timeout: customTimeoutMs || OPENROUTER_TIMEOUT,
          operation,
          attempt,
          timestamp: new Date().toISOString()
        })
      }
      
      if (isLastAttempt) {
        console.error(`💥 OpenRouter Theory ${operation} failed after ${attempts} attempts:`, error)
        throw error
      }
      
      // Wait before retry (exponential backoff)
      const waitTime = Math.min(1000 * Math.pow(2, attempt - 1), 5000)
      console.warn(`⏳ Retrying Theory ${operation} in ${waitTime}ms...`)
      await new Promise(resolve => setTimeout(resolve, waitTime))
    }
  }
  
  throw new Error(`Failed after ${attempts} attempts`)
}

// OpenRouter client configuration (same as main service)
const openrouter = new OpenAI({
  baseURL: "https://openrouter.ai/api/v1", 
  apiKey: process.env.OPENROUTER_API_KEY,
  defaultHeaders: {
    "HTTP-Referer": "http://localhost:3000", 
    "X-Title": "LeerLab - Theory Content Blocks Generator",
  }
});

// Model configuration - using OpenAI gpt-oss-120b for consistency
const MODEL = "openai/gpt-oss-120b";
const FALLBACK_MODEL = "google/gemini-2.5-flash";

/**
 * REQUEST & RESPONSE INTERFACES
 */

export interface TheoryGenerationRequest {
  // Source content
  sourceContent: string
  sourceType: 'prompt' | 'text' | 'file'
  
  // Theory configuration
  theoryConfig: TheoryConfig
  
  // Context
  teacherName?: string
  educationLevel?: string
  targetAudience?: string
}

export interface TheoryGenerationResult {
  success: boolean
  theoryContent: TheoryContent
  totalTokensUsed: number
  generationTime: number // milliseconds
  metadata: {
    model: string
    generatedAt: string
    requestFingerprint: string
  }
}

export interface ContentBlockGenerationResult {
  blockType: ContentBlockType
  content: any
  prompt: string
  tokensUsed: number
  generatedAt: string
  success: boolean
  error?: string
}

/**
 * MAIN GENERATION FUNCTION
 */
export async function generateTheoryContentBlocks(
  request: TheoryGenerationRequest
): Promise<TheoryGenerationResult> {
  const startTime = Date.now()
  
  console.log('🎯 Starting theory contentblok generation...', {
    selectedBlocks: request.theoryConfig.selectedContentBlocks.length,
    detailLevel: request.theoryConfig.settings.detailLevel
  })

  try {
    // Validate request
    validateGenerationRequest(request)
    
    // Generate each content block individually
    const blockResults: ContentBlockGenerationResult[] = []
    let totalTokensUsed = 0
    
    // Process each selected content block
    for (const blockType of request.theoryConfig.selectedContentBlocks) {
      console.log(`📝 Generating ${blockType} content block...`)
      
      try {
        const blockResult = await generateSingleContentBlock(
          blockType,
          request.sourceContent,
          request.theoryConfig.settings,
          {
            teacherName: request.teacherName,
            educationLevel: request.educationLevel,
            targetAudience: request.targetAudience
          }
        )
        
        blockResults.push(blockResult)
        totalTokensUsed += blockResult.tokensUsed
        
        console.log(`✅ ${blockType} generated (${blockResult.tokensUsed} tokens)`)
        
        // Add enhanced delay for Vercel reliability (0.2 seconds)
        console.log(`⏳ Waiting 0.2s before next content block (rate limiting + container recovery)`)
        await new Promise(resolve => setTimeout(resolve, 200))
        
      } catch (error) {
        console.error(`❌ Failed to generate ${blockType}:`, error)
        
        // Add failed block result
        blockResults.push({
          blockType,
          content: null,
          prompt: '',
          tokensUsed: 0,
          generatedAt: new Date().toISOString(),
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error'
        })
      }
    }
    
    // Build theory content structure
    const theoryContent: TheoryContent = {
      config: request.theoryConfig,
      blocks: {},
      totalTokensUsed,
      generationTime: Date.now() - startTime
    }
    
    // Map results to content blocks
    blockResults.forEach(result => {
      if (result.success && result.content) {
        theoryContent.blocks[result.blockType] = {
          type: result.blockType,
          content: result.content,
          prompt: result.prompt,
          settings: request.theoryConfig.settings,
          tokensUsed: result.tokensUsed,
          generatedAt: result.generatedAt
        }
      }
    })
    
    console.log(`🎉 Theory generation completed:`, {
      totalBlocks: Object.keys(theoryContent.blocks).length,
      successfulBlocks: blockResults.filter(r => r.success).length,
      totalTokens: totalTokensUsed,
      duration: `${theoryContent.generationTime}ms`
    })

    return {
      success: true,
      theoryContent,
      totalTokensUsed,
      generationTime: theoryContent.generationTime,
      metadata: {
        model: MODEL,
        generatedAt: new Date().toISOString(),
        requestFingerprint: generateRequestFingerprint(request)
      }
    }
    
  } catch (error) {
    console.error('💥 Theory generation failed:', error)
    
    throw new Error(
      `Theory content generation failed: ${
        error instanceof Error ? error.message : 'Unknown error'
      }`
    )
  }
}

/**
 * SINGLE CONTENT BLOCK GENERATION
 */
export async function generateSingleContentBlock(
  blockType: ContentBlockType,
  sourceContent: string,
  settings: TheorySettings,
  context: {
    teacherName?: string
    educationLevel?: string
    targetAudience?: string
  },
  adaptiveTimeoutMs?: number
): Promise<ContentBlockGenerationResult> {
  
  // Get block definition for validation
  const blockDef = getContentBlockById(blockType)
  if (!blockDef) {
    throw new Error(`Unknown content block type: ${blockType}`)
  }
  
  // Assemble the prompt for this specific block
  const prompt = assembleTheoryPrompt(blockType, sourceContent, settings)
  
  // Validate prompt assembly
  const validation = validatePromptAssembly(prompt)
  if (!validation.isValid) {
    throw new Error(`Prompt assembly failed: ${validation.missingPlaceholders.join(', ')}`)
  }
  
  // Estimate token usage
  const estimatedTokens = estimatePromptTokens(prompt)
  console.log(`📏 ${blockType} prompt: ~${estimatedTokens} tokens`)
  
  // 🎯 Build enhanced system prompt with education level instructions
  const educationLevelPrompt = formatEducationLevelPromptForAI(context.educationLevel as EducationLevel)
  const systemPrompt = `Je bent een expert AI assistent voor het genereren van educatieve content. 

🚀 KRITIEKE INSTRUCTIE: Produceer ALTIJD complete, volledige en afgeronde content. Stop NOOIT vroegtijdig. Schrijf elke sectie volledig uit tot het natuurlijke einde.

Volg de instructies nauwkeurig op en produceer hoogwaardige, leerzame content.${educationLevelPrompt}`
  
  console.log(`🎓 Education level for ${blockType}:`, context.educationLevel || 'geen specifiek niveau')
  
  try {
    
    // Make API call to OpenRouter
    const response = await retryWithTimeout(
      () => openrouter.chat.completions.create({
        model: MODEL,
        messages: [
          {
            role: 'system',
            content: systemPrompt
          },
          {
            role: 'user', 
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: blockDef.estimatedTokens * 4, // 🚀 OSS 120B FIX: Veel meer ruimte voor complete output
        top_p: 0.9
      }),
      `OpenRouter Theory Block (${blockType})`,
      1,
      adaptiveTimeoutMs
    )
    
    const rawContent = response.choices[0]?.message?.content
    if (!rawContent) {
      throw new Error('Empty response from AI model')
    }
    
    // 🚀 OSS 120B FIX: Detecteer incomplete output
    const isIncomplete = detectIncompleteOutput(rawContent, blockType)
    if (isIncomplete) {
      console.warn(`⚠️ Incomplete output detected for ${blockType}, retrying...`)
      throw new Error('Incomplete output detected - model stopped prematurely')
    }
    
    // Parse the content based on block type
    const parsedContent = parseContentBlockResponse(blockType, rawContent)
    
    // Calculate actual token usage
    const actualTokens = response.usage?.total_tokens || estimatedTokens
    
    return {
      blockType,
      content: parsedContent,
      prompt,
      tokensUsed: actualTokens,
      generatedAt: new Date().toISOString(),
      success: true
    }
    
  } catch (error) {
    console.error(`❌ API error for ${blockType}:`, error)
    
    // Try fallback model if primary fails
    if (error instanceof Error && error.message.includes('model')) {
      console.log(`🔄 Retrying ${blockType} with fallback model...`)
      
      try {
        const fallbackResponse = await retryWithTimeout(
          () => openrouter.chat.completions.create({
            model: FALLBACK_MODEL,
            messages: [
              {
                role: 'system',
                content: systemPrompt // 🎯 Use same enhanced prompt for fallback
              },
              {
                role: 'user',
                content: prompt
              }
            ],
            temperature: 0.7,
            max_tokens: blockDef.estimatedTokens * 4 // 🚀 OSS 120B FIX: Consistente token limit
          }),
          `OpenRouter Theory Block (${blockType}) Fallback`
        )
        
        const fallbackContent = fallbackResponse.choices[0]?.message?.content
        if (fallbackContent) {
          // 🚀 OSS 120B FIX: Ook fallback content checken op volledigheid
          const isFallbackIncomplete = detectIncompleteOutput(fallbackContent, blockType)
          if (isFallbackIncomplete) {
            console.warn(`⚠️ Fallback model also produced incomplete output for ${blockType}`)
            throw new Error('Both primary and fallback models produced incomplete output')
          }
          
          const parsedContent = parseContentBlockResponse(blockType, fallbackContent)
          
          return {
            blockType,
            content: parsedContent,
            prompt,
            tokensUsed: fallbackResponse.usage?.total_tokens || estimatedTokens,
            generatedAt: new Date().toISOString(),
            success: true
          }
        }
      } catch (fallbackError) {
        console.error(`❌ Fallback also failed for ${blockType}:`, fallbackError)
      }
    }
    
    throw error
  }
}

/**
 * CONTENT PARSING BY BLOCK TYPE
 */
function parseContentBlockResponse(blockType: ContentBlockType, rawContent: string): any {
  // Clean up the content
  let content = rawContent.trim()
  
  // Remove markdown code blocks if present
  content = content.replace(/^```(?:json|markdown|text)?\n/, '').replace(/\n```$/, '')
  
  switch (blockType) {
    case 'sleutelbegrippen':
      // Expected JSON format for key terms
      try {
        const parsed = JSON.parse(content)
        if (Array.isArray(parsed)) {
          return { terms: parsed }
        }
        return parsed
      } catch {
        // Fallback: try to extract terms from text
        return parseTermsFromText(content)
      }
      
    case 'kernconcept':
    case 'praktijkvoorbeeld':
    case 'uitgewerkt-voorbeeld':
    case 'analogie':
    case 'misvattingen':
      // Text-based content blocks
      return { text: content }
      
    default:
      return { text: content }
  }
}

/**
 * HELPER FUNCTIONS
 */

function validateGenerationRequest(request: TheoryGenerationRequest): void {
  if (!request.sourceContent?.trim()) {
    throw new Error('Source content is required')
  }
  

  
  if (!request.theoryConfig?.selectedContentBlocks?.length) {
    throw new Error('No content blocks selected')
  }
  
  if (!request.theoryConfig.settings) {
    throw new Error('Theory settings are required')
  }
}

function parseTermsFromText(content: string): { terms: Array<{term: string, definition: string}> } {
  const terms: Array<{term: string, definition: string}> = []
  
  // Try to extract term-definition pairs from structured text
  const lines = content.split('\n').filter(line => line.trim())
  
  for (const line of lines) {
    // Look for patterns like "Term: Definition" or "**Term**: Definition"
    const match = line.match(/^(?:\*\*)?([^:*]+?)(?:\*\*)?:\s*(.+)$/)
    if (match) {
      terms.push({
        term: match[1].trim(),
        definition: match[2].trim()
      })
    }
  }
  
  return { terms }
}

function generateRequestFingerprint(request: TheoryGenerationRequest): string {
  const key = `${request.theoryConfig.selectedContentBlocks.join(',')}-${request.theoryConfig.settings.detailLevel}`
  return Buffer.from(key).toString('base64').substring(0, 16)
}

/**
 * 🚀 OSS 120B FIX: INCOMPLETE OUTPUT DETECTION
 * Detecteert wanneer het model vroegtijdig is gestopt
 */
function detectIncompleteOutput(content: string, blockType: ContentBlockType): boolean {
  const trimmedContent = content.trim()
  
  // Special-case: sleutelbegrippen expects strict JSON array; validate JSON first
  if (blockType === 'sleutelbegrippen') {
    try {
      const cleaned = content.replace(/^```(?:json)?\n/, '').replace(/\n```$/, '')
      const parsed = JSON.parse(cleaned)
      if (Array.isArray(parsed) && parsed.length >= 3 && parsed.every((x: any) => typeof x === 'object')) {
        return false // valid JSON list of terms => not incomplete
      }
    } catch {}
    // fall through to generic/length checks below only if JSON parse failed
  }

  // Te kort voor zinvolle content
  if (trimmedContent.length < 100) {
    console.log(`🚨 Content too short: ${trimmedContent.length} characters`)
    return true
  }
  
  // Eindigt abrupt (geen punt, uitroepteken of afsluitende markdown)
  const lastChar = trimmedContent.slice(-1)
  const endsNaturally = ['.', '!', '?', '`', '*', '>', '-', ']'].includes(lastChar) || 
                        trimmedContent.endsWith('```') ||
                        trimmedContent.match(/\*\*$/) ||
                        trimmedContent.match(/\n---\s*$/)
  
  if (!endsNaturally) {
    console.log(`🚨 Content ends abruptly: "${trimmedContent.slice(-50)}"`)
    return true
  }
  
  // Content block specifieke checks
  switch (blockType) {
    case 'kernconcept':
      // Kernconcept moet minimaal 300 tekens hebben
      if (trimmedContent.length < 300) {
        console.log(`🚨 Kernconcept too short: ${trimmedContent.length} characters`)
        return true
      }
      break
      
    case 'sleutelbegrippen':
      // Sleutelbegrippen moet JSON zijn met meerdere termen
      try {
        const parsed = JSON.parse(content.replace(/^```(?:json)?\n/, '').replace(/\n```$/, ''))
        if (!parsed || !Array.isArray(parsed) || parsed.length < 3) {
          console.log(`🚨 Sleutelbegrippen incomplete: ${parsed?.length || 0} terms`)
          return true
        }
      } catch {
        // Als het geen JSON is, check op basis van tekst lengte
        if (trimmedContent.length < 200) {
          console.log(`🚨 Sleutelbegrippen text too short: ${trimmedContent.length} characters`)
          return true
        }
      }
      break
      
    case 'praktijkvoorbeeld':
    case 'uitgewerkt-voorbeeld':
      // Voorbeelden moeten minimaal 400 tekens hebben
      if (trimmedContent.length < 400) {
        console.log(`🚨 ${blockType} too short: ${trimmedContent.length} characters`)
        return true
      }
      break
      
    case 'analogie':
      // Analogie moet minimaal 300 tekens hebben
      if (trimmedContent.length < 300) {
        console.log(`🚨 Analogie too short: ${trimmedContent.length} characters`)
        return true
      }
      break
      
    case 'misvattingen':
      // Misvattingen moet beide secties hebben: misvattingen + samenvatting
      const hasMisvattingen = trimmedContent.includes('misvattingen') || trimmedContent.includes('Misvatting')
      const hasSamenvatting = trimmedContent.includes('samenvatting') || trimmedContent.includes('Samenvatting') || trimmedContent.includes('kernpunten')
      
      if (!hasMisvattingen || !hasSamenvatting || trimmedContent.length < 500) {
        console.log(`🚨 Misvattingen incomplete: misvattingen=${hasMisvattingen}, samenvatting=${hasSamenvatting}, length=${trimmedContent.length}`)
        return true
      }
      break
  }
  
  return false
}

/**
 * UTILITY EXPORTS
 */
export { 
  MODEL as THEORY_MODEL,
  FALLBACK_MODEL as THEORY_FALLBACK_MODEL 
} 