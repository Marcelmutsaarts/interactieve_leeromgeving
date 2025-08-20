import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '../../../../lib/supabase';
import { generateLearningContent, GenerationRequest } from '../../../../lib/openrouter';
import { getCachedResponse, setCachedResponse } from '../../../../lib/ai-cache';
import type { FlashcardConfig } from '../../../../types/builder';

// 🚀 CRITICAL: Force Node.js runtime for AI operations
export const runtime = 'nodejs'

// 🎯 IN-MEMORY STATUS TRACKING for real-time progress (same as theory)
const flashcardGenerationStatus = new Map<string, {
  status: 'generating' | 'completed' | 'failed'
  currentStep?: string
  progress: number
  startedAt: string
  cardCount: number
  error?: string
}>()

// 🎯 PROGRESS-AWARE FLASHCARD GENERATION FUNCTION
async function generateFlashcardsWithProgress(
  request: GenerationRequest,
  environmentId: string
) {
  const startTime = Date.now()
  
  console.log('🎯 Starting flashcard generation with real-time progress...', {
    environmentId,
    cardCount: request.activityConfigs?.flashcards?.cardCount || 12
  })

  try {
    // Update status - starting generation
    const currentStatus = flashcardGenerationStatus.get(environmentId)
    if (currentStatus) {
      currentStatus.currentStep = 'AI generatie starten...'
      currentStatus.progress = 25
      flashcardGenerationStatus.set(environmentId, currentStatus)
    }

    // Progress: Analyzing content
    setTimeout(() => {
      const status = flashcardGenerationStatus.get(environmentId)
      if (status && status.status === 'generating') {
        status.currentStep = 'Content analyseren...'
        status.progress = 50
        flashcardGenerationStatus.set(environmentId, status)
      }
    }, 1000)

    // Progress: Creating flashcards
    setTimeout(() => {
      const status = flashcardGenerationStatus.get(environmentId)
      if (status && status.status === 'generating') {
        status.currentStep = 'Flashcards maken...'
        status.progress = 75
        flashcardGenerationStatus.set(environmentId, status)
      }
    }, 3000)

    // 🚀 PERFORMANCE: Check cache first
    const sourceContent = request.prompt || '';
    const cacheKey = { cardCount: request.activityConfigs?.flashcards?.cardCount || 12 };
    
    let result = getCachedResponse(sourceContent, 'flashcards', cacheKey);
    
    if (result) {
      console.log('⚡ CACHE HIT: Using cached flashcards, returning instantly!');
      // Fast path - simulate minimal progress for UX
      setTimeout(() => {
        const status = flashcardGenerationStatus.get(environmentId)
        if (status && status.status === 'generating') {
          status.currentStep = 'Cache gevonden...'
          status.progress = 90
          flashcardGenerationStatus.set(environmentId, status)
        }
      }, 200);
    } else {
      console.log('🔄 CACHE MISS: Generating new flashcards...');
      // Generate with AI
      result = await generateLearningContent(request);
      
      // Cache the result
      setCachedResponse(sourceContent, 'flashcards', result, cacheKey);
    }
    
    // Mark as completed
    const finalStatus = flashcardGenerationStatus.get(environmentId)
    if (finalStatus) {
      finalStatus.status = 'completed'
      finalStatus.currentStep = 'Voltooid!'
      finalStatus.progress = 100
      flashcardGenerationStatus.set(environmentId, finalStatus)
    }
    
    return result
    
  } catch (error) {
    // Mark as failed
    const errorStatus = flashcardGenerationStatus.get(environmentId)
    if (errorStatus) {
      errorStatus.status = 'failed'
      errorStatus.currentStep = 'Fout opgetreden'
      errorStatus.error = error instanceof Error ? error.message : 'Unknown error'
      flashcardGenerationStatus.set(environmentId, errorStatus)
    }
    
    throw error
  }
}

interface GenerateFlashcardsRequest {
  environmentId: string;
  flashcardConfig: FlashcardConfig;
  sessionId?: string;
  preferredModel?: string; // 🆕 Allow specifying AI model for flashcard generation
}

interface GenerateFlashcardsResponse {
  success: boolean;
  activity?: any;
  error?: string;
  metadata?: {
    tokensUsed: number;
    generationTime: number;
    model: string;
    cardsGenerated: number;
  };
}

/**
 * POST /api/generate-flashcards
 * Generates flashcard activity for a specific environment
 * Uses progressive generation - individual activity creation
 */
export async function POST(request: NextRequest): Promise<NextResponse<GenerateFlashcardsResponse>> {
  const requestStartTime = Date.now()
  console.log('🗃️ GENERATE FLASHCARDS: Starting individual flashcard generation')
  
  try {
    // Parse request body
    const body: GenerateFlashcardsRequest = await request.json();
    const { environmentId, flashcardConfig, sessionId, preferredModel } = body;
    
    console.log('📦 GENERATE FLASHCARDS: Parsed request:', {
      environmentId,
      cardCount: flashcardConfig?.cardCount || 0,
      enabledModes: flashcardConfig?.enabledModes?.length || 0,
      hasSessionId: !!sessionId,
      preferredModel: preferredModel || 'default'
    });
    
    // Validate required fields
    if (!environmentId || !flashcardConfig) {
      console.error('❌ GENERATE FLASHCARDS: Missing required fields')
      return NextResponse.json(
        { success: false, error: 'Environment ID en flashcard configuratie zijn vereist' },
        { status: 400 }
      );
    }
    
    // Get environment data from database
    console.log('🔍 GENERATE FLASHCARDS: Fetching environment data...')
    const { data: environment, error: fetchError } = await supabase
      .from('learning_environments')
      .select('*')
      .eq('id', environmentId)
      .single();
    
    if (fetchError || !environment) {
      console.error('❌ GENERATE FLASHCARDS: Environment not found:', fetchError);
      return NextResponse.json(
        { success: false, error: 'Leeromgeving niet gevonden' },
        { status: 404 }
      );
    }
    
    // Start generation tracking in database  
    const modelToUse = preferredModel || 'openai/gpt-oss-120b';
    console.log('🚀 GENERATE FLASHCARDS: Starting generation tracking...', { model: modelToUse })
    const { data: generationRecord, error: trackingError } = await supabase
      .rpc('start_activity_generation', {
        p_env_id: environmentId,
        p_activity_type: 'flashcards',
        p_ai_model: modelToUse
      });
    
    if (trackingError) {
      console.error('❌ GENERATE FLASHCARDS: Failed to start tracking:', trackingError);
      // Continue anyway - tracking is nice to have but not critical
    }
    
    try {
      // 🎯 Initialize in-memory status tracking
      flashcardGenerationStatus.set(environmentId, {
        status: 'generating',
        currentStep: 'Flashcards voorbereiden...',
        progress: 0,
        startedAt: new Date().toISOString(),
        cardCount: flashcardConfig.cardCount || 12
      })

      // Prepare flashcard generation request
      const customization = environment.customization || {};
      const content = environment.content || {};
      
      const generationRequest: GenerationRequest = {
        content: environment.source_content,
        activityTypes: ['flashcards'],
        teacherName: customization.teacherName || 'Docent',
        schoolName: customization.schoolName || '',
        difficulty: customization.difficulty || 'medium',
        colorTheme: customization.primaryColor || '#7C3AED',
        educationLevel: customization.educationLevel,
        preferredModel: modelToUse, // 🆕 Pass preferred model to AI generation
        activityConfigs: {
          flashcards: flashcardConfig
        }
      };
      
      console.log('🤖 GENERATE FLASHCARDS: Calling AI generation with config:', {
        cardCount: flashcardConfig.cardCount,
        enabledModes: flashcardConfig.enabledModes,
        topic: content.metadata?.topic || environment.title
      });
      
      // Generate flashcards with AI and real-time progress updates
      const result = await generateFlashcardsWithProgress(
        generationRequest,
        environmentId
      );
      
      const flashcardActivity = result.activities.find((a: any) => a.type === 'flashcards');
      if (!flashcardActivity) {
        throw new Error('No flashcard activity generated');
      }

      // 🎯 Clean up in-memory status after completion
      setTimeout(() => {
        flashcardGenerationStatus.delete(environmentId)
        console.log('🧹 Cleaned up flashcard status for:', environmentId)
      }, 60000) // Keep for 1 minute for final status checks
      
      // Enhance activity data
      const topic = content.metadata?.topic || environment.title;
      const flashcardsGenerated = flashcardActivity.content.flashcards?.length || 0;
      
      // Fix flashcard activity title and description for consistent UI
      flashcardActivity.title = 'Flashcards';
      flashcardActivity.description = `Oefen met ${flashcardsGenerated} begrippen via verschillende interactieve leermodi voor optimale kennis-inprenting.`;
      
      console.log('💾 GENERATE FLASHCARDS: Saving generated activity to database...')
      
      // Complete generation tracking and save activity
      const { error: completeError } = await supabase
        .rpc('complete_activity_generation', {
          p_env_id: environmentId,
          p_activity_type: 'flashcards',
          p_activity_content: JSON.stringify([flashcardActivity]), // Array format for compatibility
          p_tokens_used: 0, // Token counting not implemented for flashcards yet
          p_generation_time_ms: Date.now() - requestStartTime
        });
      
      if (completeError) {
        console.error('❌ GENERATE FLASHCARDS: Failed to complete generation tracking:', completeError);
        // Continue anyway - we have the generated content
      }
      
      const totalDuration = Date.now() - requestStartTime;
      console.log('✅ GENERATE FLASHCARDS: Flashcard generation completed successfully:', {
        environmentId,
        cardsGenerated: flashcardsGenerated,
        durationMs: totalDuration
      });
      
      return NextResponse.json({
        success: true,
        activity: flashcardActivity,
        metadata: {
          tokensUsed: 0, // Token counting not implemented for flashcards yet
          generationTime: totalDuration,
          model: modelToUse, // 🆕 Show the actual model used
          cardsGenerated: flashcardsGenerated
        }
      });
      
    } catch (generationError) {
      console.error('❌ GENERATE FLASHCARDS: AI generation failed:', generationError);
      
      // Mark generation as failed in database
      const { error: failError } = await supabase
        .from('activity_generations')
        .update({
          generation_status: 'failed',
          failed_at: new Date().toISOString(),
          error_message: generationError instanceof Error ? generationError.message : 'Unknown error'
        })
        .eq('environment_id', environmentId)
        .eq('activity_type', 'flashcards');
      
      if (failError) {
        console.error('❌ GENERATE FLASHCARDS: Failed to mark as failed:', failError);
      }
      
      return NextResponse.json(
        { 
          success: false, 
          error: generationError instanceof Error 
            ? generationError.message 
            : 'Flashcard generatie gefaald' 
        },
        { status: 500 }
      );
    }

  } catch (error) {
    console.error('💥 GENERATE FLASHCARDS: Request processing error:', error);
    return NextResponse.json(
      { success: false, error: 'Fout bij het verwerken van de aanvraag' },
      { status: 500 }
    );
  }
}

/**
 * GET /api/generate-flashcards?environmentId=xxx
 * Get flashcard generation status for an environment
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const { searchParams } = new URL(request.url);
    const environmentId = searchParams.get('environmentId');
    
    if (!environmentId) {
      return NextResponse.json(
        { error: 'Environment ID is required' },
        { status: 400 }
      );
    }
    
    // 🎯 First check in-memory status for real-time updates
    const liveStatus = flashcardGenerationStatus.get(environmentId)
    
    if (liveStatus) {
      console.log('🔄 GET FLASHCARD STATUS: Returning live status:', liveStatus);
      return NextResponse.json({
        environmentId,
        activityType: 'flashcards',
        status: liveStatus.status,
        currentStep: liveStatus.currentStep,
        progress: liveStatus.progress,
        startedAt: liveStatus.startedAt,
        cardCount: liveStatus.cardCount,
        errorMessage: liveStatus.error || null,
        isLive: true // Indicates this is real-time data
      });
    }

    // 🗃️ Fallback to database status if not in memory
    const { data: dbStatus, error } = await supabase
      .from('activity_generations')
      .select('*')
      .eq('environment_id', environmentId)
      .eq('activity_type', 'flashcards')
      .single();
    
    if (error && error.code !== 'PGRST116') { // PGRST116 = no rows found
      console.error('❌ GET FLASHCARD STATUS: Database error:', error);
      // Don't fail - just return not_started status
    }
    
    console.log('📊 GET FLASHCARD STATUS: Returning database status or not_started');
    return NextResponse.json({
      environmentId,
      activityType: 'flashcards',
      status: dbStatus?.generation_status || 'not_started',
      startedAt: dbStatus?.started_at || null,
      completedAt: dbStatus?.completed_at || null,
      failedAt: dbStatus?.failed_at || null,
      errorMessage: dbStatus?.error_message || null,
      tokensUsed: dbStatus?.tokens_used || 0,
      generationTimeMs: dbStatus?.generation_time_ms || 0,
      progress: dbStatus?.generation_status === 'completed' ? 100 : 0,
      isLive: false // Indicates this is database data
    });
    
  } catch (error) {
    console.error('💥 GET FLASHCARDS STATUS: Error:', error);
    return NextResponse.json(
      { error: 'Server error' },
      { status: 500 }
    );
  }
} 