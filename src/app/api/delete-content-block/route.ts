import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '../../../../lib/supabase';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { 
      environmentId, 
      activityId, 
      blockType
    } = body;

    console.log('🗑️ Content Block Delete Request:', {
      environmentId,
      activityId,
      blockType
    });

    // Validate required fields
    if (!environmentId || !activityId || !blockType) {
      return NextResponse.json({ 
        error: 'Missing required fields' 
      }, { status: 400 });
    }

    // 🎭 PREVIEW MODE: Handle preview-environment specially
    if (environmentId === 'preview-environment') {
      console.log('🎭 Preview mode detected - simulating content block deletion');
      
      // Simulate processing delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      return NextResponse.json({
        success: true,
        deletedBlock: {
          type: blockType,
          deletedAt: new Date().toISOString()
        },
        message: `Content block "${blockType}" is succesvol verwijderd uit de preview!`
      });
    }

    // 🌐 PRODUCTION MODE: Actual database deletion
    // Get current environment and activity
    const { data: environment, error: envError } = await supabase
      .from('learning_environments')
      .select('*')
      .eq('id', environmentId)
      .single();

    if (envError || !environment) {
      console.error('Environment fetch error:', envError);
      return NextResponse.json({ 
        error: 'Environment not found' 
      }, { status: 404 });
    }

    // Find the specific activity
    const activities = environment.content?.activities || [];
    const activity = activities.find((a: any) => a.id === activityId);
    
    if (!activity || activity.type !== 'theory') {
      return NextResponse.json({ 
        error: 'Theory activity not found' 
      }, { status: 404 });
    }

    // Get the current content blocks
    const contentBlocks = activity.content?.blocks || {};
    
    if (!contentBlocks[blockType]) {
      return NextResponse.json({ 
        error: 'Content block not found' 
      }, { status: 404 });
    }

    console.log('🗑️ Deleting content block...', { blockType });

    // Remove the content block from the blocks object
    const updatedContentBlocks = { ...contentBlocks };
    delete updatedContentBlocks[blockType];

    // Update the activity content
    const updatedActivity = {
      ...activity,
      content: {
        ...activity.content,
        blocks: updatedContentBlocks
      }
    };

    // Update activities array
    const updatedActivities = activities.map((a: any) => 
      a.id === activityId ? updatedActivity : a
    );

    // Update environment content
    const updatedContent = {
      ...environment.content,
      activities: updatedActivities
    };

    // Save back to database
    const { error: updateError } = await supabase
      .from('learning_environments')
      .update({ 
        content: updatedContent,
        updated_at: new Date().toISOString()
      })
      .eq('id', environmentId);

    if (updateError) {
      console.error('Update error:', updateError);
      return NextResponse.json({ 
        error: 'Failed to update environment' 
      }, { status: 500 });
    }

    console.log('✅ Content block deletion completed');

    return NextResponse.json({
      success: true,
      updatedActivity: updatedActivity,
      deletedBlock: {
        type: blockType,
        deletedAt: new Date().toISOString()
      },
      message: `Content block "${blockType}" is succesvol verwijderd!`
    });

  } catch (error) {
    console.error('Content block deletion error:', error);
    return NextResponse.json({ 
      error: 'Internal server error' 
    }, { status: 500 });
  }
} 