import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '../../../../lib/supabase';
import { generateTheoryContentBlocks, TheoryGenerationRequest } from '../../../../lib/openrouter-theory';
import type { TheoryConfig } from '../../../../types/builder';

// 🚀 CRITICAL: Force Node.js runtime for AI operations
export const runtime = 'nodejs'

// 🎯 IN-MEMORY STATUS TRACKING for real-time progress
const generationStatus = new Map<string, {
  status: 'generating' | 'completed' | 'failed'
  currentBlock?: string
  completedBlocks: string[]
  totalBlocks: number
  startedAt: string
  progress: number
  error?: string
}>()

// 🎯 PROGRESS-AWARE GENERATION FUNCTION
async function generateTheoryContentBlocksWithProgress(
  request: TheoryGenerationRequest,
  environmentId: string,
  statusMap: Map<string, any>
) {
  const { generateSingleContentBlock } = await import('../../../../lib/openrouter-theory')
  
  const startTime = Date.now()
  const blockResults: any[] = []
  let totalTokensUsed = 0
  
  console.log('🎯 Starting theory generation with real-time progress...', {
    selectedBlocks: request.theoryConfig.selectedContentBlocks.length,
    environmentId
  })

  try {
    // Process each selected content block with progress updates
    for (let i = 0; i < request.theoryConfig.selectedContentBlocks.length; i++) {
      const blockType = request.theoryConfig.selectedContentBlocks[i]
      
      // Update status to current block
      const currentStatus = statusMap.get(environmentId)
      if (currentStatus) {
        currentStatus.currentBlock = blockType
        currentStatus.progress = Math.round(((i + 0.5) / currentStatus.totalBlocks) * 100)
        statusMap.set(environmentId, currentStatus)
      }
      
      console.log(`📝 Generating ${blockType} content block... (${i + 1}/${request.theoryConfig.selectedContentBlocks.length})`)
      
      try {
        // Adaptive timeout: heavier blocks get a bit more time
        const adaptiveTimeout = (blockType === 'analogie' || blockType === 'uitgewerkt-voorbeeld') ? 45000 : 30000
        const blockResult = await generateSingleContentBlock(
          blockType,
          request.sourceContent,
          request.theoryConfig.settings,
          {
            teacherName: request.teacherName,
            educationLevel: request.educationLevel,
            targetAudience: request.targetAudience
          },
          adaptiveTimeout
        )
        
        blockResults.push(blockResult)
        totalTokensUsed += blockResult.tokensUsed
        
        // Update status - block completed
        const updatedStatus = statusMap.get(environmentId)
        if (updatedStatus) {
          updatedStatus.completedBlocks.push(blockType)
          updatedStatus.progress = Math.round(((i + 1) / updatedStatus.totalBlocks) * 100)
          statusMap.set(environmentId, updatedStatus)
        }
        
        console.log(`✅ ${blockType} generated (${blockResult.tokensUsed} tokens)`)
        
        // Add delay between blocks
        await new Promise(resolve => setTimeout(resolve, 200))
        
      } catch (error) {
        console.error(`❌ Failed to generate ${blockType}:`, error)
        // Timeout fallback + one quick retry
        const isTimeout = error instanceof Error && /timeout/i.test(error.message)
        const preferFallbackFirst = blockType === 'sleutelbegrippen'
        if (isTimeout || preferFallbackFirst) {
          try {
            const retryTimeout = (blockType === 'analogie' || blockType === 'uitgewerkt-voorbeeld') ? 45000 : 30000
            await new Promise(r => setTimeout(r, 350))
            const retryResult = await generateSingleContentBlock(
              blockType,
              request.sourceContent,
              request.theoryConfig.settings,
              {
                teacherName: request.teacherName,
                educationLevel: request.educationLevel,
                targetAudience: request.targetAudience
              },
              retryTimeout
            )
            blockResults.push(retryResult)
            totalTokensUsed += retryResult.tokensUsed
            const updatedStatus = statusMap.get(environmentId)
            if (updatedStatus) {
              updatedStatus.completedBlocks.push(blockType)
              updatedStatus.progress = Math.round(((i + 1) / updatedStatus.totalBlocks) * 100)
              statusMap.set(environmentId, updatedStatus)
            }
            console.log(`✅ ${blockType} generated on retry (${retryResult.tokensUsed} tokens)`)            
            await new Promise(resolve => setTimeout(resolve, 350))
            continue
          } catch (retryErr) {
            console.error(`❌ Retry also failed for ${blockType}:`, retryErr)
          }
        }
        blockResults.push({
          blockType,
          content: null,
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error'
        })
      }
    }
    
    // Mark as completed
    const finalStatus = statusMap.get(environmentId)
    if (finalStatus) {
      finalStatus.status = 'completed'
      finalStatus.progress = 100
      finalStatus.currentBlock = undefined
      statusMap.set(environmentId, finalStatus)
    }
    
    // Build result similar to original function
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
          tokensUsed: result.tokensUsed,
          generatedAt: result.generatedAt
        }
      }
    })
    
    return {
      success: true,
      theoryContent,
      totalTokensUsed, // Add this for compatibility
      metadata: {
        model: 'openai/gpt-oss-120b',
        totalTokensUsed,
        generationTime: Date.now() - startTime
      }
    }
    
  } catch (error) {
    // Mark as failed
    const errorStatus = statusMap.get(environmentId)
    if (errorStatus) {
      errorStatus.status = 'failed'
      errorStatus.error = error instanceof Error ? error.message : 'Unknown error'
      statusMap.set(environmentId, errorStatus)
    }
    
    throw error
  }
}

interface GenerateTheoryRequest {
  environmentId: string;
  theoryConfig: TheoryConfig;
  sessionId?: string;
}

interface GenerateTheoryResponse {
  success: boolean;
  activity?: any;
  error?: string;
  metadata?: {
    tokensUsed: number;
    generationTime: number;
    model: string;
  };
}

/**
 * POST /api/generate-theory
 * Generates theory activity for a specific environment
 * Uses progressive generation - individual activity creation
 */
export async function POST(request: NextRequest): Promise<NextResponse<GenerateTheoryResponse>> {
  const requestStartTime = Date.now()
  console.log('🎓 GENERATE THEORY: Starting individual theory generation')
  
  try {
    // Parse request body
    const body: GenerateTheoryRequest = await request.json();
    const { environmentId, theoryConfig, sessionId } = body;
    
    console.log('📦 GENERATE THEORY: Parsed request:', {
      environmentId,
      selectedBlocks: theoryConfig?.selectedContentBlocks?.length || 0,
      hasSessionId: !!sessionId
    });
    
    // Validate required fields
    if (!environmentId || !theoryConfig) {
      console.error('❌ GENERATE THEORY: Missing required fields')
      return NextResponse.json(
        { success: false, error: 'Environment ID en theory configuratie zijn vereist' },
        { status: 400 }
      );
    }
    
    // Get environment data from database
    console.log('🔍 GENERATE THEORY: Fetching environment data...')
    const { data: environment, error: fetchError } = await supabase
      .from('learning_environments')
      .select('*')
      .eq('id', environmentId)
      .single();
    
    if (fetchError || !environment) {
      console.error('❌ GENERATE THEORY: Environment not found:', fetchError);
      return NextResponse.json(
        { success: false, error: 'Leeromgeving niet gevonden' },
        { status: 404 }
      );
    }
    
    // Start generation tracking in database
    console.log('🚀 GENERATE THEORY: Starting generation tracking...')
    const { data: generationRecord, error: trackingError } = await supabase
      .rpc('start_activity_generation', {
        p_env_id: environmentId,
        p_activity_type: 'theory',
        p_ai_model: 'openai/gpt-oss-120b'
      });
    
    if (trackingError) {
      console.error('❌ GENERATE THEORY: Failed to start tracking:', trackingError);
      // Continue anyway - tracking is nice to have but not critical
    }
    
    try {
      // 🎯 Initialize in-memory status tracking
      const selectedBlocks = theoryConfig.selectedContentBlocks || []
      generationStatus.set(environmentId, {
        status: 'generating',
        currentBlock: 'voorbereiden',
        completedBlocks: [],
        totalBlocks: selectedBlocks.length,
        startedAt: new Date().toISOString(),
        progress: 0
      })

      // Prepare theory generation request
      const customization = environment.customization || {};
      const content = environment.content || {};
      
      const theoryRequest: TheoryGenerationRequest = {
        sourceContent: environment.source_content,
        sourceType: environment.source_type || 'prompt',
        theoryConfig,
        teacherName: customization.teacherName || 'Docent',
        educationLevel: customization.educationLevel,
        targetAudience: customization.targetAudience
      }
      
      console.log('🤖 GENERATE THEORY: Calling AI generation with config:', {
        selectedBlocks: theoryConfig.selectedContentBlocks.length,
        detailLevel: theoryConfig.settings?.detailLevel || 3
      });
      
      // Generate theory content with AI and real-time status updates
      const theoryResult = await generateTheoryContentBlocksWithProgress(
        theoryRequest, 
        environmentId,
        generationStatus
      );
      
      if (!theoryResult.success) {
        throw new Error('Theory generation failed');
      }
      
      // 🎯 Clean up in-memory status after completion
      setTimeout(() => {
        generationStatus.delete(environmentId)
        console.log('🧹 Cleaned up in-memory status for:', environmentId)
      }, 60000) // Keep for 1 minute for final status checks
      
      // Create activity object for database
      const theoryActivity = {
        id: 'theory-' + Date.now(),
        type: 'theory',
        title: `Theorie`,
        description: `Leer de theoretische basis en belangrijke concepten door gestructureerde uitleg met voorbeelden en definities.`,
        content: theoryResult.theoryContent,
        estimatedDuration: Math.max(15, Object.keys(theoryResult.theoryContent?.blocks || {}).length * 5)
      };
      
      console.log('💾 GENERATE THEORY: Saving generated activity to database...')
      
      // Complete generation tracking and save activity
      const { error: completeError } = await supabase
        .rpc('complete_activity_generation', {
          p_env_id: environmentId,
          p_activity_type: 'theory',
          p_activity_content: JSON.stringify([theoryActivity]), // Array format for compatibility
          p_tokens_used: theoryResult.totalTokensUsed || 0,
          p_generation_time_ms: Date.now() - requestStartTime
        });
      
      if (completeError) {
        console.error('❌ GENERATE THEORY: Failed to complete generation tracking:', completeError);
        // Continue anyway - we have the generated content
      }
      
      const totalDuration = Date.now() - requestStartTime;
      console.log('✅ GENERATE THEORY: Theory generation completed successfully:', {
        environmentId,
        blocksGenerated: Object.keys(theoryResult.theoryContent?.blocks || {}).length,
        tokensUsed: theoryResult.totalTokensUsed,
        durationMs: totalDuration
      });
      
      return NextResponse.json({
        success: true,
        activity: theoryActivity,
        metadata: {
          tokensUsed: theoryResult.totalTokensUsed || 0,
          generationTime: totalDuration,
          model: theoryResult.metadata?.model || 'openai/gpt-oss-120b'
        }
      });
      
    } catch (generationError) {
      console.error('❌ GENERATE THEORY: AI generation failed:', generationError);
      
      // Mark generation as failed in database
      const { error: failError } = await supabase
        .from('activity_generations')
        .update({
          generation_status: 'failed',
          failed_at: new Date().toISOString(),
          error_message: generationError instanceof Error ? generationError.message : 'Unknown error'
        })
        .eq('environment_id', environmentId)
        .eq('activity_type', 'theory');
      
      if (failError) {
        console.error('❌ GENERATE THEORY: Failed to mark as failed:', failError);
      }
      
      return NextResponse.json(
        { 
          success: false, 
          error: generationError instanceof Error 
            ? generationError.message 
            : 'Theory generatie gefaald' 
        },
        { status: 500 }
      );
    }

  } catch (error) {
    console.error('💥 GENERATE THEORY: Request processing error:', error);
    return NextResponse.json(
      { success: false, error: 'Fout bij het verwerken van de aanvraag' },
      { status: 500 }
    );
  }
}

/**
 * GET /api/generate-theory?environmentId=xxx
 * Get theory generation status for an environment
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
    const liveStatus = generationStatus.get(environmentId)
    
    if (liveStatus) {
      console.log('🔄 GET THEORY STATUS: Returning live status:', liveStatus);
      return NextResponse.json({
        environmentId,
        activityType: 'theory',
        status: liveStatus.status,
        currentBlock: liveStatus.currentBlock,
        completedBlocks: liveStatus.completedBlocks,
        totalBlocks: liveStatus.totalBlocks,
        progress: liveStatus.progress,
        startedAt: liveStatus.startedAt,
        errorMessage: liveStatus.error || null,
        isLive: true // Indicates this is real-time data
      });
    }

    // 🗃️ Fallback to database status if not in memory
    const { data: dbStatus, error } = await supabase
      .from('activity_generations')
      .select('*')
      .eq('environment_id', environmentId)
      .eq('activity_type', 'theory')
      .single();
    
    if (error && error.code !== 'PGRST116') { // PGRST116 = no rows found
      console.error('❌ GET THEORY STATUS: Database error:', error);
      // Don't fail - just return not_started status
    }
    
    console.log('📊 GET THEORY STATUS: Returning database status or not_started');
    return NextResponse.json({
      environmentId,
      activityType: 'theory',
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
    console.error('💥 GET THEORY STATUS: Error:', error);
    return NextResponse.json(
      { error: 'Server error' },
      { status: 500 }
    );
  }
} 