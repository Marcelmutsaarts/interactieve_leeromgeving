import { NextRequest, NextResponse } from 'next/server';
import { generateLearningContent, GenerationRequest, GeneratedActivity } from '../../../../lib/openrouter';
import { generateTheoryContentBlocks, TheoryGenerationRequest } from '../../../../lib/openrouter-theory';
import { supabase } from '../../../../lib/supabase';
import type { BuilderFormData, TheoryConfig, EnhancedContent } from '../../../../types/builder';
// 🆕 Import SSE progress functions
import { sendProgressUpdate, completeProgressSession } from '../../../../lib/sse-progress';
import { getContentBlockById } from '../../../../lib/activities/content-blocks';

// 🚀 CRITICAL: Force Node.js runtime for SSE support
export const runtime = 'nodejs'

// Add backend timeout configuration for Vercel
const GENERATION_TIMEOUT = 420000 // 7 minutes (allows for slower Vercel performance)

// Backend timeout wrapper for the entire generation process
async function withGenerationTimeout<T>(
  promise: Promise<T>,
  operation: string
): Promise<T> {
  console.log(`🔥 BACKEND TIMEOUT: Starting ${GENERATION_TIMEOUT}ms timer for ${operation}`)
  const startTime = Date.now()
  
  const timeoutPromise = new Promise<never>((_, reject) => {
    setTimeout(() => {
      console.error(`⏰ BACKEND TIMEOUT TRIGGERED: ${operation} exceeded ${GENERATION_TIMEOUT}ms`)
      reject(new Error(`⏰ BACKEND TIMEOUT: ${operation} exceeded ${GENERATION_TIMEOUT}ms`))
    }, GENERATION_TIMEOUT)
  })

  try {
    const result = await Promise.race([promise, timeoutPromise])
    const duration = Date.now() - startTime
    console.log(`✅ BACKEND TIMEOUT: Operation ${operation} completed in ${duration}ms (before timeout)`)
    return result
  } catch (error) {
    if (error instanceof Error && error.message.includes('BACKEND TIMEOUT')) {
      console.error(`🚨 BACKEND GENERATION TIMEOUT: ${operation}`, {
        timeout: GENERATION_TIMEOUT,
        operation,
        timestamp: new Date().toISOString()
      })
    }
    throw error
  }
}

// Enhanced Vercel debugging function
function vercelLog(message: string, data?: any) {
  const timestamp = new Date().toISOString()
  const memory = process.memoryUsage()
  const memoryFormatted = {
    heapUsed: `${Math.round(memory.heapUsed / 1024 / 1024)}MB`,
    heapTotal: `${Math.round(memory.heapTotal / 1024 / 1024)}MB`,
    rss: `${Math.round(memory.rss / 1024 / 1024)}MB`
  }
  
  console.log(`🏗️ VERCEL DEBUG [${timestamp}] ${message}`, {
    ...data,
    memory: memoryFormatted
  })
}

// 🔍 VERCEL DEBUG: Request payload analysis
function analyzeRequestPayload(body: any) {
  const jsonString = JSON.stringify(body)
  const sizeKB = Math.round(new Blob([jsonString]).size / 1024)
  
  vercelLog('Request payload analysis', {
    sizeKB,
    selectedActivities: body.selectedActivities?.length || 0,
    hasTheory: body.selectedActivities?.includes('theory'),
    hasFlashcards: body.selectedActivities?.includes('flashcards'),
    flashcardCount: body.activityConfigs?.flashcards?.cardCount || 0,
    contentLength: body.sourceContent?.length || 0
  })
  
  return { sizeKB, activities: body.selectedActivities || [] }
}

// 🎯 Helper function to get content block display name
function getContentBlockName(blockType: string): string {
  const blockDef = getContentBlockById(blockType as any)
  return blockDef?.name || blockType
}

// 🎯 Enhanced theory generation with individual progress updates
async function generateTheoryContentBlocksWithProgress(
  request: TheoryGenerationRequest, 
  sessionId?: string
): Promise<any> {
  // Import the individual generation function
  const { generateSingleContentBlock } = await import('../../../../lib/openrouter-theory')
  
  const startTime = Date.now()
  console.log('🎯 Starting individual content block generation with SSE progress...', {
    selectedBlocks: request.theoryConfig.selectedContentBlocks.length,
    sessionId
  })

  try {
    // Generate each content block individually with progress updates
    const blockResults: any[] = []
    let totalTokensUsed = 0
    
    // Process each selected content block with SSE updates
    for (const blockType of request.theoryConfig.selectedContentBlocks) {
      console.log(`📝 Generating ${blockType} content block with SSE...`)
      
             if (sessionId) {
         sendProgressUpdate(sessionId, {
           type: 'step_start',
           stepId: `generate_${blockType}`,
           stepTitle: `${getContentBlockName(blockType)} genereren`,
           stepDescription: `AI genereert ${blockType} content block`,
           progress: 0,
           timestamp: Date.now()
         } as any)
       }
      
      try {
        // Memory cleanup before heavy operation
        if (global.gc) {
          global.gc()
          console.log(`🧹 Garbage collection triggered before ${blockType}`)
        }
        
        const blockStartTime = Date.now()
        console.log(`🚀 Starting ${blockType} content block generation...`)
        
        // Single-attempt logic per content block (retries disabled by default)
        let blockResult: any = null
        let lastError: Error | null = null
        
        try {
          console.log(`🔄 ${blockType} attempt 1/1`)
          
          blockResult = await generateSingleContentBlock(
            blockType as any,
            request.sourceContent,
            request.theoryConfig.settings,
            {
              teacherName: request.teacherName,
              educationLevel: request.educationLevel,
              targetAudience: request.targetAudience
            }
          )
          
          console.log(`✅ ${blockType} succeeded on attempt 1`)
        } catch (error) {
          lastError = error instanceof Error ? error : new Error('Unknown error')
          console.warn(`⚠️ ${blockType} failed:`, lastError.message)
        }
        
        // If all attempts failed, throw the last error
        if (!blockResult) {
          throw lastError || new Error(`Failed to generate ${blockType} after 2 attempts`)
        }
        
        const blockDuration = Date.now() - blockStartTime
        console.log(`⚡ ${blockType} completed in ${blockDuration}ms`)
        
        blockResults.push(blockResult)
        totalTokensUsed += blockResult.tokensUsed
        
        console.log(`✅ ${blockType} generated with SSE (${blockResult.tokensUsed} tokens)`)
        
                 if (sessionId) {
           sendProgressUpdate(sessionId, {
             type: 'step_complete',
             stepId: `generate_${blockType}`,
             stepTitle: `${getContentBlockName(blockType)} genereren`,
             stepDescription: `${blockType} content block voltooid`,
             progress: 100,
             timestamp: Date.now()
           } as any)
         }
        
        // Add enhanced delay for Vercel reliability (0.2 seconds)
        console.log(`⏳ Waiting 0.2s before next content block (rate limiting + container recovery)`)
        
        // Send intermediate progress update during delay
        if (sessionId) {
          sendProgressUpdate(sessionId, {
            type: 'step_start',
            stepId: `prepare_next_block`,
            stepTitle: `Voorbereiden volgende content block`,
            stepDescription: `Optimalisatie voor betrouwbare generatie...`,
            progress: 50,
            timestamp: Date.now()
          } as any)
        }
        
        await new Promise(resolve => setTimeout(resolve, 200))
        
      } catch (error) {
        console.error(`❌ Failed to generate ${blockType} with SSE:`, error)
        
                 if (sessionId) {
           sendProgressUpdate(sessionId, {
             type: 'step_error',
             stepId: `generate_${blockType}`,
             stepTitle: `${getContentBlockName(blockType)} genereren`,
             stepDescription: `${blockType} content block gefaald`,
             progress: 0,
             timestamp: Date.now(),
             error: error instanceof Error ? error.message : 'Unknown error'
           } as any)
         }
        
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
    
    // Build theory content structure (same as original)
    const theoryContent: any = {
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
    
    console.log(`🎉 Individual content block generation completed:`, {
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
        model: 'openai/gpt-oss-120b', // Default model
        blocksGenerated: Object.keys(theoryContent.blocks).length,
        totalBlocks: request.theoryConfig.selectedContentBlocks.length
      }
    }
    
  } catch (error) {
    console.error('❌ Individual content block generation failed:', error)
    throw error
  }
}

// 🔥 NEW: Enhanced flashcard generation with individual progress updates
async function generateFlashcardsWithProgress(
  flashcardConfig: any,
  topic: string,
  sourceContent: string,
  educationLevel?: string,
  sessionId?: string
): Promise<any> {
  const startTime = Date.now()
  console.log('🗃️ Starting flashcard generation with SSE progress...', {
    topic,
    cardCount: flashcardConfig.cardCount,
    enabledModes: flashcardConfig.enabledModes,
    sessionId
  })

  try {
    // Send start progress
    if (sessionId) {
      sendProgressUpdate(sessionId, {
        type: 'step_start',
        stepId: 'generate_flashcards',
        stepTitle: 'Flashcards genereren',
        stepDescription: `${flashcardConfig.cardCount} flashcards maken voor ${flashcardConfig.enabledModes.length} leermodi`,
        progress: 0,
        timestamp: Date.now()
      } as any)
    }

    // Import generation functions
    const { generateLearningContent } = await import('../../../../lib/openrouter')
    
    // Convert to legacy format for generation
    const generationRequest = {
      content: sourceContent,
      activityTypes: ['flashcards'],
      teacherName: 'Docent',
      difficulty: 'medium' as const,
      colorTheme: '#7C3AED',
      educationLevel: educationLevel as any,
      activityConfigs: {
        flashcards: flashcardConfig
      }
    }

    console.log('🤖 Generating flashcards with AI...')
    const result = await generateLearningContent(generationRequest)
    
    const flashcardActivity = result.activities.find(a => a.type === 'flashcards')
    if (!flashcardActivity) {
      throw new Error('No flashcard activity generated')
    }

    const generationTime = Date.now() - startTime
    const flashcardsGenerated = flashcardActivity.content.flashcards?.length || 0

    console.log(`✅ Flashcards generated: ${flashcardsGenerated} cards in ${generationTime}ms`)

    // 🎯 Fix flashcard activity title and description for consistent UI
    flashcardActivity.title = 'Flashcards'
    flashcardActivity.description = `Oefen met ${flashcardsGenerated} begrippen via verschillende interactieve leermodi voor optimale kennis-inprenting.`

    // Send completion progress
    if (sessionId) {
      sendProgressUpdate(sessionId, {
        type: 'step_complete',
        stepId: 'generate_flashcards', 
        stepTitle: 'Flashcards genereren',
        stepDescription: `${flashcardsGenerated} flashcards succesvol gegenereerd`,
        progress: 100,
        timestamp: Date.now()
      } as any)
    }

    return {
      success: true,
      activity: flashcardActivity,
      flashcardsGenerated,
      generationTime,
      metadata: {
        model: 'openai/gpt-oss-120b',
        generatedAt: new Date().toISOString()
      }
    }

  } catch (error) {
    console.error('❌ Flashcard generation failed:', error)
    
    if (sessionId) {
      sendProgressUpdate(sessionId, {
        type: 'step_error',
        stepId: 'generate_flashcards',
        stepTitle: 'Flashcards genereren', 
        stepDescription: 'Flashcard generatie gefaald',
        progress: 0,
        timestamp: Date.now(),
        error: error instanceof Error ? error.message : 'Unknown error'
      } as any)
    }
    
    throw error
  }
}

export async function POST(request: NextRequest) {
  const requestStartTime = Date.now()
  vercelLog('🚀 POST REQUEST STARTED')
  
  try {
    // Parse request body with timing
    const parseStart = Date.now()
    const body = await request.json();
    const parseTime = Date.now() - parseStart
    
    vercelLog('📦 Request body parsed', { parseTimeMs: parseTime })
    
    // Check for debug mode from URL parameters
    const url = new URL(request.url)
    const debugMode = url.searchParams.get('debug')
    const isSimpleMode = debugMode === 'simple'
    const isFlashcardsOnly = debugMode === 'flashcards'
    
    if (isSimpleMode || isFlashcardsOnly) {
      vercelLog('🧪 DEBUG MODE DETECTED', { 
        debugMode, 
        isSimpleMode, 
        isFlashcardsOnly 
      })
    }
    
    // Analyze payload size and complexity
    const payloadAnalysis = analyzeRequestPayload(body)
    
    console.log('🔍 FULL REQUEST BODY DEBUG:', {
      // Check all possible fields
      hasContent: !!body.content,
      hasSourceContent: !!body.sourceContent,
      hasActivityTypes: !!body.activityTypes,
      hasSelectedActivities: !!body.selectedActivities,
      hasActivityConfigs: !!body.activityConfigs,
      hasCustomization: !!body.customization,
      
      // Show actual values
      activityTypes: body.activityTypes,
      selectedActivities: body.selectedActivities,
      activityConfigs: body.activityConfigs,
      
      // Show full body structure (limited)
      bodyKeys: Object.keys(body),
      bodyStructure: {
        ...body,
        content: body.content ? `${body.content.substring(0, 50)}...` : undefined,
        sourceContent: body.sourceContent ? `${body.sourceContent.substring(0, 50)}...` : undefined
      }
    });
    
    console.log('🔍 Analyzing request type...', {
      hasActivityConfigs: !!body.activityConfigs,
      hasNewFormData: !!body.selectedActivities,
      hasLegacyFields: !!(body.activityTypes && body.content)
    });
    
    // 🆕 NEW: Detect if this is a new BuilderFormData request with contentblocks
    if (body.selectedActivities && body.activityConfigs) {
      // Add debug mode to body for processing
      const bodyWithDebug = { ...body, debugMode }
      return await withGenerationTimeout(
        handleNewBuilderRequest(bodyWithDebug as BuilderFormData & { sessionId?: string; debugMode?: string }),
        'New Builder Request Generation'
      );
    }
    
    // 🔄 LEGACY: Handle old-style requests for backwards compatibility
    return await withGenerationTimeout(
      handleLegacyRequest(body),
      'Legacy Request Generation'
    );
  } catch (error) {
    console.error('💥 Request processing error:', error);
    return NextResponse.json(
      { error: 'Fout bij het verwerken van de aanvraag' },
      { status: 500 }
    );
  }
}

/**
 * 🆕 NEW REQUEST HANDLER - For BuilderFormData with contentblocks
 */
async function handleNewBuilderRequest(formData: BuilderFormData & { sessionId?: string; debugMode?: string }) {
  const functionStartTime = Date.now()
  const { sessionId, debugMode, ...builderData } = formData;
  
  // 🧪 DEBUG MODE: Modify selected activities based on debug mode
  if (debugMode === 'flashcards') {
    console.log('🧪 FLASHCARDS-ONLY MODE: Removing theory from selected activities')
    builderData.selectedActivities = builderData.selectedActivities.filter(activity => activity !== 'theory')
    vercelLog('🧪 FLASHCARDS-ONLY MODE APPLIED', { 
      originalActivities: formData.selectedActivities,
      filteredActivities: builderData.selectedActivities 
    })
  }

  vercelLog('🆕 NEW BUILDER REQUEST START', {
    selectedActivities: builderData.selectedActivities.length,
    hasActivityConfigs: Object.keys(builderData.activityConfigs || {}).length,
    hasSSESession: !!sessionId,
    sessionId: sessionId,
    debugMode: debugMode || 'normal'
  })
  
  console.log('🆕 Processing new builder request...', {
    selectedActivities: builderData.selectedActivities.length,
    hasActivityConfigs: Object.keys(builderData.activityConfigs || {}).length,
    hasSSESession: !!sessionId
  });

  // 🎯 Helper function to send progress updates if SSE is active
  const sendProgress = (stepId: string, stepTitle: string, type: 'step_start' | 'step_complete' | 'step_error' = 'step_start', description?: string, error?: string) => {
    if (sessionId) {
      sendProgressUpdate(sessionId, {
        type,
        stepId,
        stepTitle,
        stepDescription: description,
        progress: type === 'step_complete' ? 100 : 50,
        timestamp: Date.now(),
        ...(error && { error })
      });
    }
  };

  try {
    // 🎯 SSE PROGRESS: Start sending events immediately (events are ignored if stream not ready yet)
    if (sessionId) {
      console.log('🚀 Starting generation with live SSE progress for session:', sessionId)
      // Give frontend a moment to establish SSE connection (non-blocking)
      await new Promise(resolve => setTimeout(resolve, 500))
    }

    // 🚀 Step 1: Validate content
    sendProgress('validate_content', 'Content valideren', 'step_start', 'Controleren of de broninhoud geschikt is voor AI-generatie');
    
    // Combine manual text and uploaded file content
    const combinedContent = [
      builderData.sourceContent?.trim() || '',
      builderData.uploadedFileContent?.trim() || ''
    ].filter(Boolean).join('\n\n---\n\n');
    
    if (!combinedContent.trim()) {
      sendProgress('validate_content', 'Content valideren', 'step_error', 'Broninhoud is vereist', 'Voer tekst in of upload een bestand');
      if (sessionId) completeProgressSession(sessionId, false, 'Voer tekst in of upload een bestand');
      return NextResponse.json(
        { error: 'Voer tekst in of upload een bestand' },
        { status: 400 }
      );
    }
    
    console.log('📝 Content sources combined:', {
      hasManualText: !!builderData.sourceContent?.trim(),
      hasUploadedFile: !!builderData.uploadedFileContent?.trim(),
      totalLength: combinedContent.length
    });

    if (!builderData.selectedActivities?.length) {
      sendProgress('validate_content', 'Content valideren', 'step_error', 'Geen activiteiten geselecteerd', 'Geen activiteiten geselecteerd');
      if (sessionId) completeProgressSession(sessionId, false, 'Geen activiteiten geselecteerd');
      return NextResponse.json(
        { error: 'Geen activiteiten geselecteerd' },
        { status: 400 }
      );
    }

    sendProgress('validate_content', 'Content valideren', 'step_complete', 'Content is geldig en geschikt voor generatie');

    // 🚀 Step 2: Extract topic
    sendProgress('extract_topic', 'Onderwerp extraheren', 'step_start', 'Hoofdonderwerp bepalen uit de broninhoud');
    
    const topic = builderData.title?.trim() || 
                  extractTopicFromContent(combinedContent) || 
                  'Onderwerp'
    
    console.log(`📚 Extracted topic: "${topic}"`);
    sendProgress('extract_topic', 'Onderwerp extraheren', 'step_complete', `Onderwerp bepaald: "${topic}"`);

    // 🚀 Step 3: Prepare prompts
    sendProgress('prepare_prompts', 'AI prompts voorbereiden', 'step_start', 'Content block prompts samenstellen voor AI-generatie');

    // Process activities - new contentblok system + legacy fallback
    const processedActivities: GeneratedActivity[] = []
    const enhancedContent: Partial<EnhancedContent> = {
      sourceContent: combinedContent, // Use combined content from manual text + uploaded files
      sourceType: builderData.contentType || 'prompt',
      fileName: builderData.fileName,
      activities: [], // Will be populated
      metadata: {
        generatedAt: new Date().toISOString(),
        aiModel: 'mixed', // Will be updated
        contentVersion: '2.0', // New version with contentblocks
      }
    }

    sendProgress('prepare_prompts', 'AI prompts voorbereiden', 'step_complete', 'Prompts zijn klaar voor AI-generatie');

    // Check for theory with contentblocks
    const theoryConfig = builderData.activityConfigs?.theory as TheoryConfig | undefined;
    
    // 🧪 DEBUG MODE: Modify theory config based on debug mode
    if (debugMode === 'simple' && theoryConfig?.selectedContentBlocks?.length) {
      console.log('🧪 SIMPLE MODE: Reducing theory to 1 content block for debugging')
      theoryConfig.selectedContentBlocks = [theoryConfig.selectedContentBlocks[0]] // Only first block
      vercelLog('🧪 SIMPLE MODE APPLIED', { 
        originalBlocks: builderData.activityConfigs?.theory?.selectedContentBlocks?.length,
        reducedBlocks: theoryConfig.selectedContentBlocks.length 
      })
    }
    
    if (builderData.selectedActivities.includes('theory') && theoryConfig?.selectedContentBlocks?.length) {
      vercelLog('🎯 THEORY GENERATION START', { 
        selectedBlocks: theoryConfig.selectedContentBlocks.length,
        topic,
        debugMode: debugMode || 'normal'
      })
      console.log('🎯 Processing theory with contentblocks...');
      
      // 🚀 Step 4-X: Generate individual theory content blocks with live SSE progress
      console.log('🚀 Starting theory generation with individual content block progress...')
      
      const theoryRequest: TheoryGenerationRequest = {
        sourceContent: combinedContent, // Use combined content from manual text + uploaded files
        sourceType: builderData.contentType || 'prompt',
        theoryConfig,
        teacherName: builderData.customization?.teacherName,
        educationLevel: builderData.customization?.educationLevel,
        targetAudience: builderData.customization?.targetAudience
      }

      vercelLog('🚀 CALLING generateTheoryContentBlocksWithProgress', { sessionId })
      
      // This function now handles all individual SSE progress updates internally
      const theoryResult = await generateTheoryContentBlocksWithProgress(theoryRequest, sessionId);
      
      vercelLog('✅ THEORY GENERATION COMPLETED', { 
        success: theoryResult.success,
        blocksGenerated: theoryResult.success ? Object.keys(theoryResult.theoryContent?.blocks || {}).length : 0 
      })
      
      console.log('🎯 Theory generation completed, processing result...', {
        success: theoryResult.success,
        blocksGenerated: theoryResult.success ? Object.keys(theoryResult.theoryContent.blocks).length : 0
      })
      
      if (theoryResult.success) {
        
        // Store theory content in enhanced structure
        enhancedContent.theoryContent = theoryResult.theoryContent;
        enhancedContent.metadata!.aiModel = theoryResult.metadata.model;
        
        // Create activity entry for compatibility
        processedActivities.push({
          id: 'theory-' + Date.now(),
          type: 'theory',
          title: `Theorie: ${topic}`,
          description: `Leer de theoretische basis en belangrijke concepten door gestructureerde uitleg met voorbeelden en definities.`,
          content: theoryResult.theoryContent, // New structure
          estimatedDuration: Math.max(15, Object.keys(theoryResult.theoryContent.blocks).length * 5)
        });

        console.log(`✅ Theory generated successfully with ${Object.keys(theoryResult.theoryContent.blocks).length} blocks`);
      } else {
        console.error('❌ Theory generation failed, but individual block errors already sent via SSE');
        // Individual block errors are already sent by generateTheoryContentBlocksWithProgress
      }
    }

    // 🗃️ Check for flashcards with new progress system
    const flashcardConfig = builderData.activityConfigs?.flashcards;
    if (builderData.selectedActivities.includes('flashcards') && flashcardConfig) {
      vercelLog('🗃️ FLASHCARD GENERATION START', { 
        cardCount: flashcardConfig.cardCount,
        enabledModes: flashcardConfig.enabledModes 
      })
      console.log('🗃️ Processing flashcards with new progress system...');
      
      vercelLog('🚀 CALLING generateFlashcardsWithProgress', { sessionId })
      
      const flashcardResult = await generateFlashcardsWithProgress(
        flashcardConfig,
        topic,
        combinedContent,
        builderData.customization?.educationLevel,
        sessionId
      );
      
      vercelLog('✅ FLASHCARD GENERATION COMPLETED', { 
        success: flashcardResult.success,
        cardsGenerated: flashcardResult.success ? flashcardResult.flashcardsGenerated : 0 
      })
      
      if (flashcardResult.success) {
        processedActivities.push(flashcardResult.activity);
        console.log(`✅ Flashcards generated successfully: ${flashcardResult.flashcardsGenerated} cards`);
      } else {
        console.error('❌ Flashcard generation failed');
      }
    }

    // Process other activities with legacy system (exclude theory with contentblocks and flashcards)
    const otherActivities = formData.selectedActivities.filter(id => {
      // Exclude theory if it has contentblocks
      if (id === 'theory' && theoryConfig?.selectedContentBlocks?.length) {
        return false;
      }
      // Exclude flashcards (now using new progress system)
      if (id === 'flashcards') {
        return false;
      }
      return true;
    });
    
    if (otherActivities.length > 0) {
      console.log('🔄 Processing other activities with legacy system...', otherActivities);
      
      // Convert to legacy format for other activities with enhanced config support
      const legacyRequest: GenerationRequest = {
        content: combinedContent, // Use combined content from manual text + uploaded files
        activityTypes: otherActivities,
        teacherName: formData.customization?.teacherName || 'Docent',
        schoolName: formData.customization?.schoolName,
        difficulty: formData.customization?.difficulty || 'medium',
        colorTheme: formData.customization?.primaryColor || '#7C3AED',
        educationLevel: formData.customization?.educationLevel, // 🎯 Add education level support
        activityConfigs: formData.activityConfigs // 🆕 Add activity-specific configurations
      };

      const legacyResult = await generateLearningContent(legacyRequest);
      processedActivities.push(...legacyResult.activities);
    }

    // Populate the activities array
    enhancedContent.activities = processedActivities;

    // 🚀 Step 5: Save to database
    sendProgress('save_to_database', 'Opslaan in database', 'step_start', 'Gegenereerde content wordt opgeslagen');

    // Prepare enhanced customization
    const enhancedCustomization = {
      // Core info
      teacherName: builderData.customization?.teacherName || 'Docent',
      schoolName: builderData.customization?.schoolName || '',
      difficulty: builderData.customization?.difficulty || 'medium',
      
      // Enhanced branding
      primaryColor: builderData.customization?.primaryColor || '#7C3AED',
      secondaryColor: builderData.customization?.secondaryColor || '#4F46E5',
      textColor: builderData.customization?.textColor || 'white',
      
      // Environment identity
      environmentTitle: builderData.customization?.environmentTitle?.trim() || 
                        builderData.title?.trim() || 
                        `Leeromgeving: ${topic}`,
      targetAudience: builderData.customization?.targetAudience?.trim(),
      description: builderData.customization?.description?.trim() || 
                   builderData.description?.trim() ||
                   `AI-gegenereerde leeromgeving met ${processedActivities.length} activiteiten`,
      
      // Student experience
      welcomeMessage: builderData.customization?.welcomeMessage?.trim(),
      contextInfo: builderData.customization?.contextInfo?.trim(),
      
      // Advanced  
      logoUrl: builderData.customization?.logoUrl?.trim() || null, // 🔥 FIX: Empty string → null for database constraint
      
      // Activity configuration
      activityTypes: builderData.selectedActivities,
      activityConfigs: builderData.activityConfigs
    };

    // Generate share URL
    const shareUrl = `share-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    vercelLog('💾 DATABASE SAVE START', { 
      activitiesCount: processedActivities.length,
      hasTheoryContent: !!enhancedContent.theoryContent,
      shareUrl 
    })
    
    console.log('💾 Saving enhanced content to database...');

    // Save to database with new content structure
    const { data: learningEnvironment, error: insertError } = await supabase
      .from('learning_environments')
      .insert([
        {
          title: enhancedCustomization.environmentTitle,
          description: enhancedCustomization.description,
          source_content: combinedContent, // Store combined content
          source_type: builderData.contentType || 'prompt',
          file_name: builderData.fileName,
          activities: processedActivities, // Legacy compatibility
          content: enhancedContent, // 🆕 New enhanced content
          customization: enhancedCustomization,
          share_url: shareUrl,
          created_by: enhancedCustomization.teacherName,
          is_finalized: false
        }
      ])
      .select()
      .single();

    if (insertError) {
      console.error('❌ Database insert error:', insertError);
      sendProgress('save_to_database', 'Opslaan in database', 'step_error', 'Database opslaan gefaald', insertError.message);
      if (sessionId) completeProgressSession(sessionId, false, 'Database fout');
      return NextResponse.json(
        { error: 'Fout bij opslaan in database' },
        { status: 500 }
      );
    }

    sendProgress('save_to_database', 'Opslaan in database', 'step_complete', 'Content succesvol opgeslagen in database');

    // 🚀 Step 6: Finalize preview
    sendProgress('finalize_preview', 'Preview finaliseren', 'step_start', 'Preview wordt gereedgemaakt voor feedback');
    sendProgress('finalize_preview', 'Preview finaliseren', 'step_complete', 'Preview is klaar voor docent feedback');

    vercelLog('✅ ENTIRE GENERATION COMPLETED SUCCESSFULLY', {
      environmentId: learningEnvironment.id,
      shareUrl: shareUrl,
      activitiesCount: processedActivities.length,
      hasTheoryContent: !!enhancedContent.theoryContent,
      totalDurationMs: Date.now() - functionStartTime
    })

    console.log('✅ Enhanced content saved successfully:', {
      environmentId: learningEnvironment.id,
      shareUrl: shareUrl,
      activitiesCount: processedActivities.length,
      hasTheoryContent: !!enhancedContent.theoryContent
    });

    // 🎊 Complete SSE progress session
    if (sessionId) {
      completeProgressSession(sessionId, true);
    }

    return NextResponse.json({
      success: true,
      learningEnvironmentId: learningEnvironment.id,
      shareUrl: `/learn/${learningEnvironment.share_url}`,
      generatedActivities: processedActivities.length,
      activities: processedActivities,
      content: enhancedContent, // 🆕 Include enhanced content
      customization: enhancedCustomization,
      message: 'Leeromgeving succesvol gegenereerd met nieuwe contentblokken!'
    });

  } catch (error) {
    console.error('💥 New builder request failed:', error);
    
    // 🚨 Complete SSE progress session with error
    if (sessionId) {
      completeProgressSession(sessionId, false, error instanceof Error ? error.message : 'Onbekende fout');
    }
    
    throw error;
  }
}

/**
 * 🔄 LEGACY REQUEST HANDLER - For backwards compatibility
 */
async function handleLegacyRequest(body: any) {
  console.log('🔄 Processing legacy request...');
  
  try {
    // Original validation logic
    const { 
      content, 
      activityTypes, 
      teacherName, 
      difficulty, 
      colorTheme,
      customization 
    } = body;
    
    if (!content || !activityTypes || !teacherName || !difficulty) {
      return NextResponse.json(
        { error: 'Verplichte velden ontbreken' },
        { status: 400 }
      );
    }

    if (!Array.isArray(activityTypes) || activityTypes.length === 0) {
      return NextResponse.json(
        { error: 'Geen activiteiten geselecteerd' },
        { status: 400 }
      );
    }

    console.log('🚀 Starting legacy content generation...');
    console.log('📊 Request data:', {
      contentLength: content.length,
      activityCount: activityTypes.length,
      hasCustomization: !!customization
    });

    // Prepare generation request for OpenRouter
    const generationRequest: GenerationRequest = {
      content,
      activityTypes,
      teacherName,
      schoolName: body.schoolName,
      difficulty,
      colorTheme,
      educationLevel: customization?.educationLevel // 🎯 Add education level support
    };

    // Generate content using OpenRouter
    console.log('🤖 Generating content with OpenRouter...');
    const generationResult = await generateLearningContent(generationRequest);

    console.log(`✅ Generated ${generationResult.activities.length} activities`);

    // Prepare enhanced customization object with all user input
    const enhancedCustomization = {
      // Core teacher/school info
      teacherName: teacherName || 'Docent',
      schoolName: body.schoolName || '',
      difficulty: difficulty || 'medium',
      
      // Color theming (multiple formats for compatibility)
      brandColor: colorTheme || '#7C3AED', // Legacy support
      primaryColor: customization?.primaryColor || colorTheme || '#7C3AED',
      secondaryColor: customization?.secondaryColor || '#4F46E5',
      textColor: customization?.textColor || 'white',
      
      // Environment identity
      environmentTitle: customization?.environmentTitle?.trim() || null,
      targetAudience: customization?.targetAudience?.trim() || null,
      description: customization?.description?.trim() || null,
      
      // Student experience
      welcomeMessage: customization?.welcomeMessage?.trim() || null,
      contextInfo: customization?.contextInfo?.trim() || null,
      
      // Advanced branding
      logoUrl: customization?.logoUrl?.trim() || null,
      
      // Activity configuration
      activityTypes: activityTypes
    };

    console.log('🎨 Enhanced customization prepared:', {
      hasEnvironmentTitle: !!enhancedCustomization.environmentTitle,
      hasWelcomeMessage: !!enhancedCustomization.welcomeMessage,
      hasContextInfo: !!enhancedCustomization.contextInfo,
      primaryColor: enhancedCustomization.primaryColor,
      textColor: enhancedCustomization.textColor
    });

    // Generate a preview share URL
    const shareUrl = `share-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    // Save to database with all customization data
    console.log('💾 Saving to database...');
    
    const { data: learningEnvironment, error: insertError } = await supabase
      .from('learning_environments')
      .insert([
        {
          title: enhancedCustomization.environmentTitle || `Leeromgeving door ${teacherName}`,
          description: enhancedCustomization.description || `AI-gegenereerde leeromgeving met ${generationResult.activities.length} activiteiten`,
          source_content: content,
          source_type: 'prompt', // Since this comes from the builder
          file_name: null, // TODO: Handle file uploads later
          activities: generationResult.activities,
          customization: enhancedCustomization,
          share_url: shareUrl
        }
      ])
      .select()
      .single();

    if (insertError) {
      console.error('❌ Database insert error:', insertError);
      return NextResponse.json(
        { error: 'Fout bij opslaan in database' },
        { status: 500 }
      );
    }

    console.log('✅ Successfully saved to database:', {
      environmentId: learningEnvironment.id,
      shareUrl: shareUrl,
      activitiesCount: generationResult.activities.length
    });

    // Return success response with all data for preview
    return NextResponse.json({
      success: true,
      learningEnvironmentId: learningEnvironment.id,
      shareUrl: `/learn/${learningEnvironment.share_url}`,
      generatedActivities: generationResult.activities.length,
      activities: generationResult.activities, // Include activities for preview mode
      customization: enhancedCustomization, // Include customization for preview
      message: 'Leeromgeving succesvol gegenereerd!'
    });

  } catch (error) {
    console.error('💥 Generation error:', error);
    
    // Handle specific error types
    if (error instanceof Error) {
      if (error.message.includes('API key')) {
        return NextResponse.json(
          { error: 'OpenRouter API configuratie ontbreekt' },
          { status: 500 }
        );
      }
      
      if (error.message.includes('JSON')) {
        return NextResponse.json(
          { error: 'Fout bij het verwerken van AI response' },
          { status: 500 }
        );
      }
    }

    return NextResponse.json(
      { error: 'Onverwachte fout bij het genereren van content' },
      { status: 500 }
    );
  }
}

/**
 * UTILITY FUNCTIONS
 */

function extractTopicFromContent(content: string): string {
  // Simple topic extraction - take first sentence or meaningful phrase
  const sentences = content.split(/[.!?]+/).filter(s => s.trim().length > 0);
  if (sentences.length > 0) {
    let firstSentence = sentences[0].trim();
    // Remove common starting words
    firstSentence = firstSentence.replace(/^(Ik wil|Maak|Creëer|Genereer|Schrijf over|Het onderwerp is|Dit gaat over)\s+/i, '');
    // Take first 50 characters max
    if (firstSentence.length > 50) {
      firstSentence = firstSentence.substring(0, 47) + '...';
    }
    return firstSentence;
  }
  return 'Onderwerp';
} 