import { NextRequest, NextResponse } from 'next/server';
import { getLearningEnvironmentByShareUrl } from '../../../../../lib/database';

/**
 * GET /api/environments/[shareUrl]
 * Haal een leeromgeving op via share URL (voor studenten)
 * Enhanced with comprehensive error handling and data validation
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ shareUrl: string }> }
) {
  try {
    const { shareUrl } = await params;

    // Input validation
    if (!shareUrl) {
      console.error('❌ Missing share URL parameter');
      return NextResponse.json(
        { success: false, error: 'Share URL is required' },
        { status: 400 }
      );
    }

    // Validate share URL format
    if (shareUrl.length < 5 || shareUrl.includes('..') || shareUrl.includes('/')) {
      console.error('❌ Invalid share URL format:', shareUrl);
      return NextResponse.json(
        { success: false, error: 'Invalid share URL format' },
        { status: 400 }
      );
    }

    console.log('🔍 Fetching environment for share URL:', shareUrl);

    const result = await getLearningEnvironmentByShareUrl(shareUrl);

    if (!result.success) {
      console.error('❌ Database error or not found:', result.error);
      
      if (result.error === 'Learning environment not found') {
        return NextResponse.json(
          { 
            success: false, 
            error: 'Leeromgeving niet gevonden',
            code: 'ENVIRONMENT_NOT_FOUND',
            shareUrl 
          },
          { status: 404 }
        );
      }

      return NextResponse.json(
        { 
          success: false, 
          error: result.error,
          code: 'DATABASE_ERROR'
        },
        { status: 500 }
      );
    }

    // Validate environment data integrity
    const environment = result.data!;
    const validationIssues: string[] = [];

    if (!environment.content?.activities || !Array.isArray(environment.content.activities)) {
      validationIssues.push('No activities found');
    } else if (environment.content.activities.length === 0) {
      validationIssues.push('Environment has no activities');
    }

    if (!environment.customization) {
      console.warn('⚠️ Environment missing customization data');
      environment.customization = {
        teacherName: 'Docent',
        schoolName: '',
        difficulty: 'medium',
        primaryColor: '#7C3AED',
        secondaryColor: '#4F46E5',
        brandColor: '#7C3AED',
        selectedActivities: []
      };
    }

    // Ensure required customization fields have defaults
    const customization = {
      // Core fields with defaults
      teacherName: environment.customization.teacherName || 'Docent',
      schoolName: environment.customization.schoolName || '',
      difficulty: environment.customization.difficulty || 'medium',
      
      // Color fields with fallbacks
      primaryColor: environment.customization.primaryColor || 
                   environment.customization.brandColor || '#7C3AED',
      secondaryColor: environment.customization.secondaryColor || '#4F46E5',
      brandColor: environment.customization.brandColor || 
                 environment.customization.primaryColor || '#7C3AED',
      textColor: environment.customization.textColor || 'white',
      
      // Optional identity fields
      environmentTitle: environment.customization.environmentTitle || null,
      targetAudience: environment.customization.targetAudience || null,
      description: environment.customization.description || null,
      
      // Optional experience fields  
      welcomeMessage: environment.customization.welcomeMessage || null,
      contextInfo: environment.customization.contextInfo || null,
      
      // Optional branding
      logoUrl: environment.customization.logoUrl || null,
      
      // Preserve any other fields
      ...environment.customization
    };

    // Validate activities have required structure
    const validatedActivities = environment.content.activities.map((activity: any, index: number) => {
      if (!activity.id) {
        activity.id = `activity-${index}`;
      }
      if (!activity.type) {
        console.warn(`⚠️ Activity ${index} missing type, defaulting to 'theory'`);
        activity.type = 'theory';
      }
      if (!activity.title) {
        activity.title = `Activiteit ${index + 1}`;
      }
      if (!activity.description) {
        activity.description = 'Beschrijving niet beschikbaar';
      }
      if (!activity.content) {
        activity.content = {};
      }
      return activity;
    });

    // Prepare response with validated data
    const validatedEnvironment = {
      ...environment,
      customization,
      content: {
        ...environment.content,
        activities: validatedActivities
      }
    };

    // Log validation issues but don't fail
    if (validationIssues.length > 0) {
      console.warn('⚠️ Environment validation issues:', validationIssues);
    }

    console.log('✅ Environment loaded successfully:', {
      id: environment.id,
      title: environment.title,
      activitiesCount: validatedActivities.length,
      hasCustomization: !!customization,
      validationIssues: validationIssues.length
    });

    return NextResponse.json({
      success: true,
      data: validatedEnvironment,
      meta: {
        activitiesCount: validatedActivities.length,
        hasValidationIssues: validationIssues.length > 0,
        validationIssues: validationIssues.length > 0 ? validationIssues : undefined
      }
    });

  } catch (error) {
    console.error('💥 API error in environments/[shareUrl]:', error);
    
    // Handle different error types
    if (error instanceof TypeError && error.message.includes('fetch')) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Database connection error',
          code: 'DATABASE_CONNECTION_ERROR'
        },
        { status: 503 }
      );
    }

    return NextResponse.json(
      { 
        success: false, 
        error: 'Internal server error',
        code: 'INTERNAL_ERROR',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
} 