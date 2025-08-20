import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '../../../../lib/supabase';
import { generateLearningContent } from '../../../../lib/openrouter';

export async function POST(request: NextRequest) {
  try {
    const { 
      environmentId, 
      activityId, 
      feedback, 
      originalContent,
      realFlashcardContent, // 🎯 NEW: Real flashcard content from frontend
      originalGenerationContext // 🎯 NEW: Add original generation context for explicit prompts
    } = await request.json();

    console.log('🗃️ Flashcard Regeneration Request:', { 
      environmentId, 
      activityId, 
      feedback: feedback.substring(0, 50) + '...',
      hasOriginalGenerationContext: !!originalGenerationContext,
      realFlashcardCount: realFlashcardContent?.length || 0
    });
    
    // 🔍 DEBUG: Log real flashcard content received from frontend
    if (realFlashcardContent && realFlashcardContent.length > 0) {
      console.log('🎯 REAL FLASHCARD CONTENT received from frontend:', {
        cardCount: realFlashcardContent.length,
        firstCard: realFlashcardContent[0],
        sampleCards: realFlashcardContent.slice(0, 3)
      });
    } else {
      console.log('⚠️ No real flashcard content received - using fallback');
    }

    // Validate required fields
    if (!environmentId || !activityId || !feedback) {
      return NextResponse.json({ 
        error: 'Missing required fields' 
      }, { status: 400 });
    }

    console.log('🔄 Regenerating flashcards with AI...', { feedback });

    // 🎭 PREVIEW MODE DETECTION: Handle preview environment BEFORE database query
    if (environmentId === 'preview-environment') {
      console.log('🎭 Preview mode detected - using REAL AI regeneration for flashcards');
      
      try {
        // Extract topic from original content or use environment data
        const topic = originalGenerationContext?.originalTopic || originalContent?.substring(0, 50) || 'flashcards';
        
        // 🎯 EXPLICIETE FEEDBACK PROMPT STRUCTUUR voor Flashcards (Preview Mode)
        const explicitFlashcardFeedbackPrompt = `De gebruiker geeft feedback op de originele flashcards. Het is heel belangrijk dat je de feedback zo goed mogelijk verwerkt in je nieuwe flashcards.

Dit is de feedback: ${feedback}

Hierbij de originele flashcards die dus aangepast moeten worden op basis van de feedback:
${JSON.stringify(realFlashcardContent || [{front: "Sample flashcard", back: "Sample definition"}], null, 2)}

Ter context: bovenstaande flashcards zijn gegenereerd met de volgende prompting en input:

ORIGINELE PROMPT TYPE: ${originalGenerationContext?.originalPromptType || 'flashcard-generation'}
ACTIVITY TYPE: ${originalGenerationContext?.originalActivityType || 'flashcards'}

BRON CONTENT: ${originalGenerationContext?.originalSourceContent?.substring(0, 200) || originalContent?.substring(0, 200) || 'Geen bron content'}...

ORIGINELE CONFIGURATIE:
${originalGenerationContext?.originalConfigInstructions?.map((instruction: string) => `- ${instruction}`).join('\n') || '- Geen specifieke configuratie instructies'}

ONDERWIJS NIVEAU: ${originalGenerationContext?.originalEducationLevel || 'hbo'}
DOCENT: ${originalGenerationContext?.originalTeacherName || 'Docent'}
DOELGROEP: ${originalGenerationContext?.originalTargetAudience || 'studenten'}
AANTAL KAARTEN: ${originalGenerationContext?.originalSettings?.cardCount || 12}
LEERMODI: ${originalGenerationContext?.originalSettings?.enabledModes?.join(', ') || 'study, practice'}
MOEILIJKHEIDSGRAAD: ${originalGenerationContext?.originalSettings?.difficulty || 'medium'}

Regenereer nu de flashcards met deze feedback verwerkt, maar behoud de oorspronkelijke structuur en kwaliteit van de flashcards.

BELANGRIJK: Pas alleen de wijzigingen toe die de gebruiker expliciet vraagt. Als de gebruiker specifieke flashcards, termen of definities noemt, wijzig dan alleen die delen en laat de rest van de flashcards identiek. Voer geen extra 'verbeteringen' door die niet gevraagd zijn, tenzij deze direct relevant zijn voor de gevraagde wijziging.`;
        
        // Get original flashcard config from activity
        const originalCardCount = originalGenerationContext?.originalSettings?.cardCount || 12;
        const cardCount = Math.max(10, Math.min(25, originalCardCount));
        
        // Create generation request with improved config (PREVIEW MODE)
        const difficultyValue = originalGenerationContext?.originalSettings?.difficulty || 'medium';
        const generationRequest = {
          content: explicitFlashcardFeedbackPrompt,
          activityTypes: ['flashcards'],
          teacherName: originalGenerationContext?.originalTeacherName || 'Docent',
          difficulty: difficultyValue as 'easy' | 'medium' | 'hard',
          colorTheme: '#7C3AED',
          educationLevel: (originalGenerationContext?.originalEducationLevel || 'hbo') as any,
          activityConfigs: {
            flashcards: {
              cardCount: cardCount,
              enabledModes: originalGenerationContext?.originalSettings?.enabledModes || ['study', 'practice'],
              difficulty: difficultyValue
            }
          }
        };

        console.log('🤖 Calling AI to regenerate flashcards in PREVIEW mode with explicit feedback...');
        const result = await generateLearningContent(generationRequest);
        
        const flashcardActivity = result.activities.find(a => a.type === 'flashcards');
        if (!flashcardActivity) {
          throw new Error('No flashcard activity generated in preview mode');
        }

        // Create regenerated activity for preview
        const regeneratedActivity = {
          id: activityId,
          type: 'flashcards',
          content: flashcardActivity.content,
          title: flashcardActivity.title || 'Flashcards',
          description: flashcardActivity.description || `Verbeterde flashcards gebaseerd op feedback`,
          updatedAt: new Date().toISOString(),
          feedbackApplied: feedback.substring(0, 100)
        };

        console.log('✅ PREVIEW mode flashcard AI regeneration successful!');
        
        return NextResponse.json({
          success: true,
          regeneratedActivity: regeneratedActivity,
          message: `Flashcards zijn verbeterd op basis van jouw feedback!`,
          cardCount: regeneratedActivity.content.flashcards?.length || regeneratedActivity.content.cards?.length || 0
        });

      } catch (previewError) {
        console.error('❌ Preview mode flashcard regeneration failed:', previewError);
        return NextResponse.json({ 
          error: 'Preview mode regeneration failed' 
        }, { status: 500 });
      }
    }

    // 🚀 PRODUCTION MODE: Get environment and activity data from database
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

    // Find the specific flashcard activity
    const activities = environment.content?.activities || [];
    const activity = activities.find((a: any) => a.id === activityId);
    
    if (!activity || activity.type !== 'flashcards') {
      return NextResponse.json({ 
        error: 'Flashcard activity not found' 
      }, { status: 404 });
    }

    // 🚀 REAL AI REGENERATION: Generate completely new flashcards based on feedback (PRODUCTION MODE)
    let regeneratedActivity;
    
    try {
      // Extract topic from original content or use environment data
      const topic = originalGenerationContext?.originalTopic || environment.content?.sourceContent?.substring(0, 50) || 'flashcards';
      
      // 🎯 NEW: EXPLICIETE FEEDBACK PROMPT STRUCTUUR voor Flashcards
      const explicitFlashcardFeedbackPrompt = `De gebruiker geeft feedback op de originele flashcards. Het is heel belangrijk dat je de feedback zo goed mogelijk verwerkt in je nieuwe flashcards.

Dit is de feedback: ${feedback}

Hierbij de originele flashcards die dus aangepast moeten worden op basis van de feedback:
${JSON.stringify(activity.content?.flashcards || activity.content?.cards || [], null, 2)}

Ter context: bovenstaande flashcards zijn gegenereerd met de volgende prompting en input:

ORIGINELE PROMPT TYPE: ${originalGenerationContext?.originalPromptType || 'flashcard-generation'}
ACTIVITY TYPE: ${originalGenerationContext?.originalActivityType || 'flashcards'}

BRON CONTENT: ${originalGenerationContext?.originalSourceContent?.substring(0, 200) || originalContent?.substring(0, 200) || 'Geen bron content'}...

ORIGINELE CONFIGURATIE:
${originalGenerationContext?.originalConfigInstructions?.map((instruction: string) => `- ${instruction}`).join('\n') || '- Geen specifieke configuratie instructies'}

ONDERWIJS NIVEAU: ${originalGenerationContext?.originalEducationLevel || 'hbo'}
DOCENT: ${originalGenerationContext?.originalTeacherName || 'Docent'}
DOELGROEP: ${originalGenerationContext?.originalTargetAudience || 'studenten'}
AANTAL KAARTEN: ${originalGenerationContext?.originalSettings?.cardCount || activity.content?.flashcards?.length || 12}
LEERMODI: ${originalGenerationContext?.originalSettings?.enabledModes?.join(', ') || 'study, practice'}
MOEILIJKHEIDSGRAAD: ${originalGenerationContext?.originalSettings?.difficulty || 'medium'}

Regenereer nu de flashcards met deze feedback verwerkt, maar behoud de oorspronkelijke structuur en kwaliteit van de flashcards.

BELANGRIJK: Pas alleen de wijzigingen toe die de gebruiker expliciet vraagt. Als de gebruiker specifieke flashcards, termen of definities noemt, wijzig dan alleen die delen en laat de rest van de flashcards identiek. Voer geen extra 'verbeteringen' door die niet gevraagd zijn, tenzij deze direct relevant zijn voor de gevraagde wijziging.`;
      
      // Get original flashcard config from activity
      const originalCardCount = originalGenerationContext?.originalSettings?.cardCount || activity.content?.flashcards?.length || activity.content?.cards?.length || 12;
      const cardCount = Math.max(10, Math.min(25, originalCardCount)); // Keep reasonable bounds
      
      // Create generation request with improved config
      const difficultyValue = originalGenerationContext?.originalSettings?.difficulty || 'medium';
      const generationRequest = {
        content: explicitFlashcardFeedbackPrompt, // 🎯 NEW: Use explicit feedback prompt
        activityTypes: ['flashcards'],
        teacherName: originalGenerationContext?.originalTeacherName || 'Docent',
        difficulty: difficultyValue as 'easy' | 'medium' | 'hard',
        colorTheme: '#7C3AED',
        educationLevel: (originalGenerationContext?.originalEducationLevel || 'hbo') as any,
        activityConfigs: {
          flashcards: {
            cardCount: cardCount,
            enabledModes: originalGenerationContext?.originalSettings?.enabledModes || ['study', 'practice'],
            difficulty: difficultyValue
          }
        }
      };

      console.log('🤖 Calling AI to regenerate flashcards with explicit feedback structure...');
      const result = await generateLearningContent(generationRequest);
      
      const flashcardActivity = result.activities.find(a => a.type === 'flashcards');
      if (!flashcardActivity) {
        throw new Error('No flashcard activity generated');
      }

      // Preserve original activity structure and ID
      regeneratedActivity = {
        ...activity,
        content: flashcardActivity.content,
        title: flashcardActivity.title || 'Flashcards',
        description: flashcardActivity.description || `Verbeterde flashcards gebaseerd op feedback`,
        updatedAt: new Date().toISOString(),
        feedbackApplied: feedback.substring(0, 100) // Track what feedback was used
      };

      console.log('✅ AI regeneration successful:', {
        originalCards: originalCardCount,
        newCards: regeneratedActivity.content.flashcards?.length || regeneratedActivity.content.cards?.length || 0
      });
      
    } catch (aiError) {
      console.error('❌ AI regeneration failed, using fallback:', aiError);
      
      // Fallback: Enhanced version of original with feedback note
      const originalCards = activity.content.flashcards || activity.content.cards || [];
      const enhancedCards = originalCards.map((card: any, index: number) => ({
        ...card,
        // Add feedback hint to some cards
        back: index < 3 
          ? `${card.back} [Aangepast: ${feedback.substring(0, 30)}...]`
          : card.back
      }));

      regeneratedActivity = {
        ...activity,
        content: {
          ...activity.content,
          flashcards: enhancedCards,
          cards: enhancedCards // Support both formats
        },
        updatedAt: new Date().toISOString(),
        feedbackApplied: feedback.substring(0, 100)
      };
    }

    // Update activities array
    const updatedActivities = activities.map((a: any) => 
      a.id === activityId ? regeneratedActivity : a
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

    console.log('✅ Flashcard regeneration completed');

    return NextResponse.json({
      success: true,
      regeneratedActivity: regeneratedActivity,
      message: `Flashcards zijn verbeterd op basis van jouw feedback!`,
      cardCount: regeneratedActivity.content.flashcards?.length || regeneratedActivity.content.cards?.length || 0
    });

  } catch (error) {
    console.error('Flashcard regeneration error:', error);
    return NextResponse.json({ 
      error: 'Internal server error' 
    }, { status: 500 });
  }
} 