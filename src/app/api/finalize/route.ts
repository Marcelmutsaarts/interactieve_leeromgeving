import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '../../../../lib/supabase';
import { generateShareUrl } from '../../../../lib/utils';

/**
 * POST /api/finalize
 * Finalize the learning environment with approved content and create final share URL
 * Enhanced version with proper data consistency handling
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    const { 
      environmentId, 
      finalContent,
      fullCustomization, // 🆕 Complete customization object
      teacherName,
      schoolName,
      difficulty,
      colorTheme,
      sourceContent,
      activityTypes
    } = body;

    // Enhanced validation
    if (!environmentId || !finalContent) {
      console.error('Missing required fields:', { environmentId: !!environmentId, finalContent: !!finalContent });
      return NextResponse.json(
        { error: 'environmentId and finalContent are required' },
        { status: 400 }
      );
    }

    if (!Array.isArray(finalContent) || finalContent.length === 0) {
      console.error('Invalid finalContent:', finalContent);
      return NextResponse.json(
        { error: 'finalContent must be a non-empty array of activities' },
        { status: 400 }
      );
    }

    console.log('🔄 Starting finalization process for environment:', environmentId);
    console.log('📊 Final content activities:', finalContent.length);

    // First, fetch the existing environment to preserve original data
    const { data: existingEnv, error: fetchError } = await supabase
      .from('learning_environments')
      .select('*')
      .eq('id', environmentId)
      .single();

    if (fetchError || !existingEnv) {
      console.error('❌ Environment not found:', fetchError?.message || 'No data returned');
      return NextResponse.json(
        { error: `Environment not found: ${fetchError?.message || 'Invalid ID'}` },
        { status: 404 }
      );
    }

    console.log('✅ Found existing environment:', {
      id: existingEnv.id,
      title: existingEnv.title,
      originalShareUrl: existingEnv.share_url,
      activitiesCount: existingEnv.activities?.length || 0
    });

    // Generate final share URL with 'final' prefix for clarity
    const finalShareUrl = `final-${generateShareUrl()}`;
    console.log('🔗 Generated final share URL:', finalShareUrl);

    // Prepare enhanced customization object
    const enhancedCustomization = fullCustomization ? {
      // 🚀 USE COMPLETE CUSTOMIZATION - Exact match met preview!
      ...fullCustomization,
      // Ensure legacy compatibility
      brandColor: fullCustomization.primaryColor || fullCustomization.brandColor || '#7C3AED',
      activityTypes: activityTypes || fullCustomization.activityTypes || []
    } : {
      // 🔄 FALLBACK: Legacy mode - preserve existing behavior
      ...existingEnv.customization,
      // Override/add new values from finalization
      teacherName: teacherName || existingEnv.customization?.teacherName || 'Docent',
      schoolName: schoolName || existingEnv.customization?.schoolName || '',
      difficulty: difficulty || existingEnv.customization?.difficulty || 'medium',
      // Color handling - prioritize new values but fall back to existing
      primaryColor: colorTheme || existingEnv.customization?.primaryColor || existingEnv.customization?.brandColor || '#7C3AED',
      secondaryColor: existingEnv.customization?.secondaryColor || '#4F46E5',
      brandColor: colorTheme || existingEnv.customization?.brandColor || '#7C3AED',
      activityTypes: activityTypes || existingEnv.customization?.activityTypes || []
    };

    console.log('🎨 Enhanced customization prepared:', {
      teacherName: enhancedCustomization.teacherName,
      schoolName: enhancedCustomization.schoolName,
      primaryColor: enhancedCustomization.primaryColor,
      hasExistingData: !!existingEnv.customization
    });

    // Method 1: Try using the new database function
    console.log('🚀 Attempting to use finalize_environment function...');
    
    try {
      const { data: functionResult, error: functionError } = await supabase
        .rpc('finalize_environment', {
          env_id: environmentId,
          final_activities: finalContent,
          final_customization: enhancedCustomization,
          final_share_url: finalShareUrl
        });

      if (functionError) {
        console.log('⚠️ Database function failed:', functionError.message);
        throw new Error(functionError.message);
      }

      if (functionResult) {
        console.log('✅ Successfully updated via database function');
        // 🆕 Ensure is_finalized flag is set even when using RPC
        try {
          await supabase
            .from('learning_environments')
            .update({ is_finalized: true, updated_at: new Date().toISOString() })
            .eq('id', environmentId);
        } catch (e) {
          console.warn('⚠️ Failed to set is_finalized after RPC update:', e);
        }
        
        return NextResponse.json({
          success: true,
          shareUrl: `/learn/${finalShareUrl}`,
          environmentId: functionResult,
          finalizedActivities: finalContent.length,
          message: 'Learning environment finalized and ready to share!',
          method: 'database_function_update'
        });
      }
    } catch (functionErr) {
      console.log('⚠️ Database function approach failed, trying direct update...');
    }

    // Method 2: Try direct update with new RLS policies
    console.log('🔄 Attempting direct update with new RLS policies...');
    
    const updateData = {
      activities: finalContent,
      customization: enhancedCustomization,
      share_url: finalShareUrl,
      is_finalized: true,
      updated_at: new Date().toISOString(),
      // Preserve original data
      title: existingEnv.title,
      description: existingEnv.description || `Finalized version with ${finalContent.length} activities`,
      source_content: sourceContent || existingEnv.source_content,
      source_type: existingEnv.source_type
    };

    const { data: updatedEnv, error: updateError } = await supabase
      .from('learning_environments')
      .update(updateData)
      .eq('id', environmentId)
      .select()
      .single();

    if (!updateError && updatedEnv) {
      console.log('✅ Successfully updated via direct update');
      
      return NextResponse.json({
        success: true,
        shareUrl: `/learn/${finalShareUrl}`,
        environmentId: updatedEnv.id,
        finalizedActivities: finalContent.length,
        message: 'Learning environment finalized and ready to share!',
        method: 'direct_update'
      });
    }

    console.log('⚠️ Direct update failed:', updateError?.message || 'No data returned');

    // Method 3: Fallback - create new finalized environment (but maintain data integrity)
    console.log('🆕 Fallback: Creating new finalized environment with preserved data...');
    
    const fallbackData = {
      title: `${existingEnv.title} (Final)`,
      description: existingEnv.description || `Finalized version with ${finalContent.length} activities`,
      source_content: sourceContent || existingEnv.source_content,
      source_type: existingEnv.source_type || 'prompt',
      file_name: existingEnv.file_name,
      activities: finalContent,
      customization: enhancedCustomization,
      share_url: finalShareUrl,
      is_finalized: true
    };

    const { data: newEnv, error: insertError } = await supabase
      .from('learning_environments')
      .insert(fallbackData)
      .select()
      .single();

    if (insertError || !newEnv) {
      console.error('❌ All methods failed. Insert error:', insertError?.message);
      return NextResponse.json(
        { error: `Failed to finalize environment: ${insertError?.message || 'Unknown error'}` },
        { status: 500 }
      );
    }

    console.log('✅ Fallback successful - created new finalized environment');
    
    return NextResponse.json({
      success: true,
      shareUrl: `/learn/${finalShareUrl}`,
      environmentId: newEnv.id,
      finalizedActivities: finalContent.length,
      message: 'Learning environment finalized and ready to share!',
      method: 'fallback_create',
      note: 'Created new environment due to update restrictions, but data integrity maintained'
    });

  } catch (error) {
    console.error('💥 Finalization error:', error);
    
    return NextResponse.json(
      { error: `Finalization failed: ${error instanceof Error ? error.message : 'Unknown error'}` },
      { status: 500 }
    );
  }
}

/**
 * GET /api/finalize
 * Get the current finalization status of a learning environment
 */
export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const environmentId = url.searchParams.get('environmentId');

    if (!environmentId) {
      return NextResponse.json(
        { error: 'Environment ID is required as query parameter' },
        { status: 400 }
      );
    }

    const { data: environment, error } = await supabase
      .from('learning_environments')
      .select('id, title, share_url, activities, customization, created_at, updated_at')
      .eq('id', environmentId)
      .single();

    if (error || !environment) {
      return NextResponse.json(
        { error: 'Environment not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      environment: {
        id: environment.id,
        title: environment.title,
        shareUrl: `/learn/${environment.share_url}`,
        activitiesCount: Array.isArray(environment.activities) ? environment.activities.length : 0,
        isFinalized: !!environment.share_url && !environment.share_url.includes('share-'),
        customization: environment.customization,
        createdAt: environment.created_at,
        updatedAt: environment.updated_at
      }
    });

  } catch (error) {
    console.error('Error fetching finalization status:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
} 