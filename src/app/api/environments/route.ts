import { NextRequest, NextResponse } from 'next/server';
import { createLearningEnvironment } from '../../../../lib/database';

/**
 * POST /api/environments
 * Maak een nieuwe leeromgeving aan
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    const { 
      title, 
      description, 
      sourceContent, 
      sourceType, 
      fileName, 
      activities, 
      customization 
    } = body;

    // Basic validation
    if (!title || !sourceContent || !sourceType || !activities || !customization) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Missing required fields: title, sourceContent, sourceType, activities, customization' 
        },
        { status: 400 }
      );
    }

    if (!['prompt', 'text', 'file'].includes(sourceType)) {
      return NextResponse.json(
        { success: false, error: 'Invalid sourceType. Must be prompt, text, or file' },
        { status: 400 }
      );
    }

    const result = await createLearningEnvironment({
      title,
      description,
      sourceContent,
      sourceType,
      fileName,
      activities,
      customization,
    });

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data: result.data,
    }, { status: 201 });

  } catch (error) {
    console.error('API error creating environment:', error);
    return NextResponse.json(
      { success: false, error: 'Invalid request body' },
      { status: 400 }
    );
  }
} 