import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '../../../../lib/supabase';
import type { BuilderFormData } from '../../../../types/builder';

// 🚀 CRITICAL: Force Node.js runtime for database operations
export const runtime = 'nodejs'

interface CreateEnvironmentRequest {
  formData: BuilderFormData;
  sessionId?: string;
}

interface CreateEnvironmentResponse {
  success: boolean;
  environmentId?: string;
  shareUrl?: string;
  error?: string;
}

/**
 * POST /api/create-environment
 * Creates a new learning environment WITHOUT activities (empty shell)
 * This supports the new 3-step workflow where environment is created first
 */
export async function POST(request: NextRequest): Promise<NextResponse<CreateEnvironmentResponse>> {
  const requestStartTime = Date.now()
  console.log('🏗️ CREATE ENVIRONMENT: Starting request processing')
  
  try {
    // Parse request body
    const body: CreateEnvironmentRequest = await request.json();
    const { formData, sessionId } = body;
    
    console.log('📦 CREATE ENVIRONMENT: Parsed request:', {
      hasFormData: !!formData,
      sourceContentLength: formData?.sourceContent?.length || 0,
      selectedActivities: formData?.selectedActivities || [],
      hasCustomization: !!formData?.customization,
      sessionId
    });
    
    // Validate required fields (allow either manual text OR uploaded file content)
    const hasManualText = !!formData?.sourceContent?.trim()
    const hasUploadedFile = !!formData?.uploadedFileContent?.trim()
    if (!formData || (!hasManualText && !hasUploadedFile)) {
      console.error('❌ CREATE ENVIRONMENT: Missing content (no manual text or uploaded file)')
      return NextResponse.json(
        { success: false, error: 'Voer tekst in of upload een bestand' },
        { status: 400 }
      );
    }
    
    // Combine manual text and uploaded file content
    const combinedContent = [
      formData.sourceContent?.trim() || '',
      formData.uploadedFileContent?.trim() || ''
    ].filter(Boolean).join('\n\n---\n\n');
    
    if (!combinedContent.trim()) {
      return NextResponse.json(
        { success: false, error: 'Voer tekst in of upload een bestand' },
        { status: 400 }
      );
    }
    
    // Extract topic from content or use title
    const topic = formData.title?.trim() || 
                  extractTopicFromContent(combinedContent) || 
                  'Leeromgeving'
    
    console.log(`📚 CREATE ENVIRONMENT: Extracted topic: "${topic}"`);
    
    // Prepare enhanced customization
    const enhancedCustomization = {
      // Core info
      teacherName: formData.customization?.teacherName || 'Docent',
      schoolName: formData.customization?.schoolName || '',
      difficulty: formData.customization?.difficulty || 'medium',
      
      // Enhanced branding
      primaryColor: formData.customization?.primaryColor || '#7C3AED',
      secondaryColor: formData.customization?.secondaryColor || '#4F46E5',
      textColor: formData.customization?.textColor || 'white',
      
      // Environment identity
      environmentTitle: formData.customization?.environmentTitle?.trim() || 
                        formData.title?.trim() || 
                        `Leeromgeving: ${topic}`,
      targetAudience: formData.customization?.targetAudience?.trim() || null,
      description: formData.customization?.description?.trim() || 
                   formData.description?.trim() ||
                   `AI-gegenereerde leeromgeving over ${topic}`,
      
      // Student experience
      welcomeMessage: formData.customization?.welcomeMessage?.trim() || null,
      contextInfo: formData.customization?.contextInfo?.trim() || null,
      
      // Advanced  
      logoUrl: formData.customization?.logoUrl?.trim() || null,
      educationLevel: formData.customization?.educationLevel || null,
      
      // Activity configuration (will be used later for individual generation)
      selectedActivities: formData.selectedActivities || [],
      activityConfigs: formData.activityConfigs || {}
    };
    
    // Generate share URL for preview mode
    const shareUrl = `preview-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    console.log('💾 CREATE ENVIRONMENT: Saving to database...');
    
    // Save environment to database (WITHOUT activities - empty shell)
    const { data: learningEnvironment, error: insertError } = await supabase
      .from('learning_environments')
      .insert([
        {
          title: enhancedCustomization.environmentTitle,
          description: enhancedCustomization.description,
          source_content: combinedContent,
          source_type: formData.contentType || 'prompt',
          file_name: formData.fileName || null,
          
          // 🎯 EMPTY ACTIVITIES ARRAY - activities will be added individually
          activities: [],
          
          // Enhanced content structure for new workflow
          content: {
            sourceContent: combinedContent,
            sourceType: formData.contentType || 'prompt',
            fileName: formData.fileName,
            metadata: {
              generatedAt: new Date().toISOString(),
              contentVersion: '3.0', // New version for progressive workflow
              topic: topic
            }
          },
          
          customization: enhancedCustomization,
          share_url: shareUrl,
          created_by: enhancedCustomization.teacherName,
          
          // 🆕 Progressive generation fields
          is_finalized: false,
          generation_status: {
            theory: 'not_started',
            flashcards: 'not_started',
            quiz: 'not_started',
            escape_room: 'not_started',
            memory_game: 'not_started'
          }
        }
      ])
      .select()
      .single();

    if (insertError) {
      console.error('❌ CREATE ENVIRONMENT: Database insert error:', insertError);
      return NextResponse.json(
        { success: false, error: 'Fout bij opslaan in database' },
        { status: 500 }
      );
    }

    const totalDuration = Date.now() - requestStartTime;
    console.log('✅ CREATE ENVIRONMENT: Environment created successfully:', {
      environmentId: learningEnvironment.id,
      shareUrl: shareUrl,
      topic: topic,
      selectedActivities: enhancedCustomization.selectedActivities,
      durationMs: totalDuration
    });

    return NextResponse.json({
      success: true,
      environmentId: learningEnvironment.id,
      shareUrl: `/learn/${learningEnvironment.share_url}`,
    });

  } catch (error) {
    console.error('💥 CREATE ENVIRONMENT: Request processing error:', error);
    return NextResponse.json(
      { success: false, error: 'Fout bij het verwerken van de aanvraag' },
      { status: 500 }
    );
  }
}

/**
 * Helper function to extract topic from content
 */
function extractTopicFromContent(content: string): string {
  // Simple topic extraction - take first meaningful sentence or title-like content
  const lines = content.split('\n').filter(line => line.trim());
  
  for (const line of lines) {
    const trimmed = line.trim();
    // Look for title-like patterns
    if (trimmed.length > 5 && trimmed.length < 100) {
      // Remove markdown formatting
      const cleaned = trimmed.replace(/^#+\s*/, '').replace(/\*\*/g, '').replace(/\*/g, '');
      if (cleaned.length > 5 && cleaned.length < 80) {
        return cleaned;
      }
    }
  }
  
  // Fallback: take first 50 characters
  const firstSentence = content.split(/[.!?]/)[0];
  if (firstSentence && firstSentence.length > 10) {
    return firstSentence.substring(0, 50).trim() + (firstSentence.length > 50 ? '...' : '');
  }
  
  return 'Onderwerp';
} 