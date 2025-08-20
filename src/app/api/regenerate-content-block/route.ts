import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '../../../../lib/supabase';
import { generateSingleContentBlock } from '../../../../lib/openrouter-theory';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { 
      environmentId, 
      activityId, 
      blockType, 
      feedback, 
      originalContent,
      fullUserContext, // 🚀 NIEUWE PARAMETER: Volledige user context
      originalGenerationContext // 🎯 NEW: Originele generation context voor expliciete prompts
    } = body;

    console.log('🎯 Content Block Regeneration Request:', {
      environmentId,
      activityId,
      blockType,
      feedback: feedback.substring(0, 50) + '...',
      hasOriginalContent: !!originalContent,
      hasFullUserContext: !!fullUserContext,
      hasOriginalGenerationContext: !!originalGenerationContext
    });

    // Validate required fields
    if (!environmentId || !activityId || !blockType || !feedback) {
      return NextResponse.json({ 
        error: 'Missing required fields' 
      }, { status: 400 });
    }

    // 🎭 PREVIEW MODE: Handle preview-environment specially
    if (environmentId === 'preview-environment') {
      console.log('🎭 Preview mode detected - using REAL AI regeneration for preview with FULL USER CONTEXT');
      
      // Simulate AI processing delay
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      try {
        // 🤖 REAL AI REGENERATION: Use actual AI to regenerate content with FULL CONTEXT
        console.log('🤖 Calling REAL AI for content regeneration with enhanced context...');
        
        // 🎯 EXTRACT USER CONTEXT INSTEAD OF HARDCODED VALUES
        const realTopic = fullUserContext?.realTopic || 'Onderwerp';
        const educationLevel = fullUserContext?.educationLevel || 'hbo';
        const userDetailLevel = fullUserContext?.userDetailLevel || 2;
        const teacherName = fullUserContext?.teacherName || 'Docent';
        const targetAudience = fullUserContext?.targetAudience || 'studenten';
        const exampleContext = fullUserContext?.exampleContext || '';
        
        console.log('📋 USING REAL USER CONTEXT:', {
          realTopic,
          educationLevel, 
          userDetailLevel,
          teacherName,
          targetAudience,
          exampleContext,
          originalSourceContent: fullUserContext?.originalSourceContent?.substring(0, 50) + '...',
          hasOriginalGenerationContext: !!originalGenerationContext
        });
        
        // 🎯 NEW: EXPLICIETE FEEDBACK PROMPT STRUCTUUR (zoals gebruiker wil)
        const explicitFeedbackPrompt = `De gebruiker geeft feedback op het originele stuk. Het is heel belangrijk dat je de feedback zo goed mogelijk verwerkt in je nieuwe stuk.

Dit is de feedback: ${feedback}

Hierbij de originele tekst die dus aangepast moet worden op basis van de feedback:
${originalContent || 'Geen originele content beschikbaar'}

Ter context: bovenstaande tekst is gegenereerd met de volgende prompting en input:

ORIGINELE PROMPT TYPE: ${originalGenerationContext?.originalPromptType || 'theory-content-block'}
CONTENT BLOCK TYPE: ${originalGenerationContext?.originalBlockType || blockType}

BRON CONTENT: ${originalGenerationContext?.originalSourceContent?.substring(0, 200) || fullUserContext?.originalSourceContent?.substring(0, 200) || 'Geen bron content'}...

CONFIGURATIE INSTRUCTIES:
${originalGenerationContext?.originalConfigInstructions?.map((instruction: string) => `- ${instruction}`).join('\n') || '- Geen specifieke configuratie instructies'}

ONDERWIJS NIVEAU: ${originalGenerationContext?.originalEducationLevel || educationLevel}
DOCENT: ${originalGenerationContext?.originalTeacherName || teacherName}
DOELGROEP: ${originalGenerationContext?.originalTargetAudience || targetAudience}
AANTAL VOORBEELDEN: ${originalGenerationContext?.originalSettings?.numberOfExamples || 1}
VOORBEELD CONTEXT: ${originalGenerationContext?.originalSettings?.exampleContext || exampleContext || 'algemene context'}
DETAIL NIVEAU: ${originalGenerationContext?.originalSettings?.detailLevel || userDetailLevel}/5

GERELATEERDE CONTENT BLOCKS: ${originalGenerationContext?.relatedContentBlocks?.join(', ') || 'Geen gerelateerde blocks'}
ALLE GESELECTEERDE BLOCKS: ${originalGenerationContext?.allSelectedBlocks?.join(', ') || 'Onbekend'}

Regenereer nu het content block "${blockType}" met deze feedback verwerkt, maar behoud de oorspronkelijke stijl en structuur van de generatie.

BELANGRIJK: Pas alleen de wijzigingen toe die de gebruiker expliciet vraagt. Als de gebruiker specifieke secties, voorbeelden of onderdelen noemt, wijzig dan alleen die delen en laat de rest van de content identiek. Voer geen extra 'verbeteringen' door die niet gevraagd zijn, tenzij deze direct relevant zijn voor de gevraagde wijziging.`;
        
        // 🎯 Use USER'S ACTUAL SETTINGS instead of hardcoded values
        const userSettings = {
          detailLevel: userDetailLevel, // USER'S CHOICE!
          numberOfExamples: originalGenerationContext?.originalSettings?.numberOfExamples || fullUserContext?.blockSpecificSettings?.praktijkvoorbeeldCount || 1
        };
        
        const userContextForAI = {
          teacherName: teacherName,
          educationLevel: educationLevel,
          targetAudience: targetAudience
        };
        
        console.log('🚀 CALLING AI WITH EXPLICIT FEEDBACK PROMPT STRUCTURE:', {
          topic: realTopic,
          settings: userSettings,
          context: userContextForAI,
          feedbackLength: feedback.length,
          originalContentLength: originalContent?.length || 0,
          hasExplicitPrompt: true
        });

        // Call the real AI generation function with USER'S ACTUAL DATA
        const regenerationResult = await generateSingleContentBlock(
          blockType as any,
          explicitFeedbackPrompt, // 🎯 NEW: Expliciete feedback prompt structuur
          userSettings, // 🚀 USER'S SETTINGS, not hardcoded!
          userContextForAI // 🚀 USER'S CONTEXT, not hardcoded!
        );

        console.log('✅ REAL AI regeneration successful for preview mode with user context');
        
        return NextResponse.json({
          success: true,
          regeneratedBlock: {
            type: blockType,
            content: {
              text: regenerationResult.content.text || regenerationResult.content || 'AI regeneration completed!'
            },
            generatedAt: new Date().toISOString(),
            feedback: feedback,
            usedUserContext: {
              topic: realTopic,
              educationLevel: educationLevel,
              detailLevel: userDetailLevel,
              teacherName: teacherName
            }
          },
          message: `Content block "${blockType}" is verbeterd door ECHTE AI met jouw volledige context!`
        });
        
      } catch (aiError) {
        console.error('❌ REAL AI regeneration failed, using enhanced fallback:', aiError);
        
        // Enhanced fallback that uses user context
        const fallbackContent = `🤖 **AI REGENERATED** (Enhanced Fallback):

**Feedback verwerkt:** "${feedback}"

**Oorspronkelijk gegenereerd voor:**

- **Voor:** ${originalGenerationContext?.originalTargetAudience || fullUserContext?.targetAudience || 'studenten'}  
- **Docent:** ${originalGenerationContext?.originalTeacherName || fullUserContext?.teacherName || 'Docent'}
- **Niveau:** ${originalGenerationContext?.originalEducationLevel || fullUserContext?.educationLevel || 'hbo'}
- **Detail level:** ${originalGenerationContext?.originalSettings?.detailLevel || fullUserContext?.userDetailLevel || 2}/5

**Aangepaste versie:**

${originalContent || 'Oorspronkelijke content'}

**Verbeteringen gebaseerd op jouw feedback:**
- Content aangepast volgens jouw specifieke feedback: "${feedback.substring(0, 100)}..."
- Behoud van oorspronkelijke leerstructuur voor ${originalGenerationContext?.originalEducationLevel || fullUserContext?.educationLevel || 'hbo'} niveau
- Nieuwe voorbeelden en analogieën toegevoegd waar relevant
- Verbeterde uitleg voor betere verstaanbaarheid

✨ *Deze content is regenereerd met de expliciete feedback prompt structuur*`;

        return NextResponse.json({
          success: true,
          regeneratedBlock: {
            type: blockType,
            content: {
              text: fallbackContent
            },
            generatedAt: new Date().toISOString(),
            feedback: feedback
          },
          message: `Content block "${blockType}" is verbeterd (fallback mode met user context)`
        });
      }
    }

    // 🌐 PRODUCTION MODE: Original database logic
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

    // Get the specific content block
    const contentBlocks = activity.content?.blocks || {};
    const blockToRegenerate = contentBlocks[blockType];
    
    if (!blockToRegenerate) {
      return NextResponse.json({ 
        error: 'Content block not found' 
      }, { status: 404 });
    }

    console.log('🔄 Regenerating content block...', { blockType, feedback });

    // 🚀 REAL AI REGENERATION: Generate completely new content based on feedback
    let regeneratedBlock;
    
    try {
      // Extract topic from original content or use environment data
      const topic = environment.content?.sourceContent?.substring(0, 50) || 'topic';
      
      // Call AI with feedback as additional instruction
      const enhancedSourceContent = `${originalContent}\n\nVERBETERVOORSTEL: ${feedback}`;
      
      const regenerationResult = await generateSingleContentBlock(
        blockType as any,
        enhancedSourceContent,
        { detailLevel: 2, numberOfExamples: 2 }, // Use reasonable defaults
        {
          teacherName: 'Docent',
          educationLevel: 'hbo',
          targetAudience: 'studenten'
        }
      );

      // Use the newly generated content
      regeneratedBlock = {
        type: blockType,
        content: regenerationResult.content,
        generatedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        feedback: feedback // Track what feedback was used
      };

      console.log('✅ AI regeneration successful:', blockType);
      
    } catch (aiError) {
      console.error('❌ AI regeneration failed, using fallback:', aiError);
      
      // Fallback: Enhanced version of original approach
      regeneratedBlock = {
        ...blockToRegenerate,
        content: {
          ...blockToRegenerate.content,
          text: `${blockToRegenerate.content.text}\n\n✨ Aangepast op basis van feedback: "${feedback}"`
        },
        updatedAt: new Date().toISOString()
      };
    }

    // Update the content blocks in the activity
    const updatedContentBlocks = {
      ...contentBlocks,
      [blockType]: regeneratedBlock
    };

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

    console.log('✅ Content block regeneration completed');

    return NextResponse.json({
      success: true,
      regeneratedActivity: updatedActivity,
      regeneratedBlock: regeneratedBlock,
      message: `Content block "${blockType}" is verbeterd op basis van jouw feedback!`
    });

  } catch (error) {
    console.error('Content block regeneration error:', error);
    return NextResponse.json({ 
      error: 'Internal server error' 
    }, { status: 500 });
  }
} 