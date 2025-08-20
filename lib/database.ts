import { supabase, type Database } from './supabase';
import { generateShareUrl } from './utils';
import type { LearningEnvironment, GeneratedActivity, Ranking, BuilderFeedback } from '../types';

type LearningEnvironmentRow = Database['public']['Tables']['learning_environments']['Row'];
type RankingRow = Database['public']['Tables']['rankings']['Row'];
type BuilderFeedbackRow = Database['public']['Tables']['builder_feedback']['Row'];

/**
 * LEARNING ENVIRONMENTS - CRUD Operations
 */

export async function createLearningEnvironment(data: {
  title: string;
  description?: string;
  sourceContent: string;
  sourceType: 'prompt' | 'text' | 'file';
  fileName?: string;
  activities: GeneratedActivity[];
  customization: any;
}): Promise<{ success: boolean; data?: LearningEnvironment; error?: string }> {
  try {
    const shareUrl = generateShareUrl();
    
    const { data: result, error } = await supabase
      .from('learning_environments')
      .insert({
        title: data.title,
        description: data.description,
        source_content: data.sourceContent,
        source_type: data.sourceType,
        file_name: data.fileName,
        activities: data.activities,
        customization: data.customization,
        share_url: shareUrl,
      })
      .select()
      .single();

    if (error) {
      console.error('Database error creating learning environment:', error);
      return { success: false, error: error.message };
    }

    return { 
      success: true, 
      data: transformLearningEnvironment(result)
    };
  } catch (error) {
    console.error('Error creating learning environment:', error);
    return { success: false, error: 'Failed to create learning environment' };
  }
}

/**
 * Debug and troubleshooting utilities for data consistency
 */
export interface EnvironmentDiagnostics {
  environmentId: string;
  exists: boolean;
  shareUrl: string | null;
  title: string | null;
  activitiesCount: number;
  hasCustomization: boolean;
  createdAt: string | null;
  updatedAt: string | null;
  isFinalized: boolean;
  error?: string;
}

export async function diagnoseEnvironment(environmentId: string): Promise<EnvironmentDiagnostics> {
  try {
    const { data, error } = await supabase
      .from('learning_environments')
      .select('*')
      .eq('id', environmentId)
      .single();

    if (error) {
      return {
        environmentId,
        exists: false,
        shareUrl: null,
        title: null,
        activitiesCount: 0,
        hasCustomization: false,
        createdAt: null,
        updatedAt: null,
        isFinalized: false,
        error: error.message
      };
    }

    return {
      environmentId,
      exists: true,
      shareUrl: data.share_url,
      title: data.title,
      activitiesCount: Array.isArray(data.activities) ? data.activities.length : 0,
      hasCustomization: !!data.customization && Object.keys(data.customization).length > 0,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
      isFinalized: !!data.share_url && data.share_url.startsWith('final-')
    };
  } catch (error) {
    return {
      environmentId,
      exists: false,
      shareUrl: null,
      title: null,
      activitiesCount: 0,
      hasCustomization: false,
      createdAt: null,
      updatedAt: null,
      isFinalized: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

/**
 * Get learning environment by share URL with enhanced error handling
 */
export async function getLearningEnvironmentByShareUrl(shareUrl: string): Promise<{
  success: boolean;
  data?: LearningEnvironment;
  error?: string;
}> {
  try {
    console.log('🔍 Fetching environment by share URL:', shareUrl);

    const { data, error } = await supabase
      .from('learning_environments')
      .select('*')
      .eq('share_url', shareUrl)
      .single();

    if (error) {
      console.error('❌ Database error:', error.message);
      if (error.code === 'PGRST116') {
        return {
          success: false,
          error: 'Learning environment not found'
        };
      }
      return {
        success: false,
        error: error.message
      };
    }

    if (!data) {
      console.error('❌ No data returned for share URL:', shareUrl);
      return {
        success: false,
        error: 'Learning environment not found'
      };
    }

    console.log('✅ Found environment:', {
      id: data.id,
      title: data.title,
      activitiesCount: data.activities?.length || 0,
      hasCustomization: !!data.customization
    });

    // Transform database result to LearningEnvironment interface
    // Use the same transformer used elsewhere to ensure quiz_grid_content is surfaced
    const learningEnvironment: LearningEnvironment = transformLearningEnvironment(data as any);

    return {
      success: true,
      data: learningEnvironment
    };

  } catch (error) {
    console.error('💥 Unexpected error in getLearningEnvironmentByShareUrl:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unexpected error'
    };
  }
}

export async function getAllLearningEnvironments(): Promise<{
  success: boolean;
  data?: LearningEnvironment[];
  error?: string;
}> {
  try {
    const { data, error } = await supabase
      .from('learning_environments')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Database error:', error);
      return { success: false, error: error.message };
    }

    return { 
      success: true, 
      data: data.map(transformLearningEnvironment)
    };
  } catch (error) {
    console.error('Error fetching learning environments:', error);
    return { success: false, error: 'Failed to fetch learning environments' };
  }
}

/**
 * RANKINGS - Score tracking
 */

export async function addRanking(data: {
  environmentId: string;
  activityId: string;
  playerName: string;
  score: number;
  maxScore: number;
  timeSpent: number;
}): Promise<{ success: boolean; data?: Ranking; error?: string }> {
  try {
    const { data: result, error } = await supabase
      .from('rankings')
      .insert({
        environment_id: data.environmentId,
        activity_id: data.activityId,
        player_name: data.playerName,
        score: data.score,
        max_score: data.maxScore,
        time_spent: data.timeSpent,
      })
      .select()
      .single();

    if (error) {
      console.error('Database error adding ranking:', error);
      return { success: false, error: error.message };
    }

    return { 
      success: true, 
      data: transformRanking(result)
    };
  } catch (error) {
    console.error('Error adding ranking:', error);
    return { success: false, error: 'Failed to add ranking' };
  }
}

export async function getActivityLeaderboard(
  environmentId: string, 
  activityId: string, 
  limit: number = 10
): Promise<{ success: boolean; data?: Ranking[]; error?: string }> {
  try {
    const { data, error } = await supabase
      .from('rankings')
      .select('*')
      .eq('environment_id', environmentId)
      .eq('activity_id', activityId)
      .order('score', { ascending: false })
      .order('completed_at', { ascending: true })
      .limit(limit);

    if (error) {
      console.error('Database error:', error);
      return { success: false, error: error.message };
    }

    return { 
      success: true, 
      data: data.map(transformRanking)
    };
  } catch (error) {
    console.error('Error fetching leaderboard:', error);
    return { success: false, error: 'Failed to fetch leaderboard' };
  }
}

/**
 * BUILDER FEEDBACK - Iterative improvement
 */

export async function addBuilderFeedback(data: {
  environmentId: string;
  version: number;
  feedback: string;
  suggestedChanges?: string[];
}): Promise<{ success: boolean; data?: BuilderFeedback; error?: string }> {
  try {
    const { data: result, error } = await supabase
      .from('builder_feedback')
      .insert({
        environment_id: data.environmentId,
        version: data.version,
        feedback: data.feedback,
        suggested_changes: data.suggestedChanges,
      })
      .select()
      .single();

    if (error) {
      console.error('Database error adding feedback:', error);
      return { success: false, error: error.message };
    }

    return { 
      success: true, 
      data: transformBuilderFeedback(result)
    };
  } catch (error) {
    console.error('Error adding feedback:', error);
    return { success: false, error: 'Failed to add feedback' };
  }
}

export async function addBuilderRatingFeedback(data: {
  environmentId: string;
  rating: number;
  feedback: string;
  suggestedChanges: string[];
}): Promise<{ success: boolean; data?: BuilderFeedback; error?: string }> {
  try {
    // Format feedback text to include rating
    const feedbackWithRating = `Rating: ${data.rating}/5 stars\n\n${data.feedback}`;
    
    const { data: result, error } = await supabase
      .from('builder_feedback')
      .insert({
        environment_id: data.environmentId,
        version: 1, // Default version for rating feedback
        feedback: feedbackWithRating,
        suggested_changes: data.suggestedChanges.length > 0 ? data.suggestedChanges : null,
      })
      .select()
      .single();

    if (error) {
      console.error('Database error adding rating feedback:', error);
      return { success: false, error: error.message };
    }

    return { 
      success: true, 
      data: transformBuilderFeedback(result)
    };
  } catch (error) {
    console.error('Error adding rating feedback:', error);
    return { success: false, error: 'Failed to add rating feedback' };
  }
}

export async function getBuilderFeedback(environmentId: string): Promise<{
  success: boolean;
  data?: BuilderFeedback[];
  error?: string;
}> {
  try {
    const { data, error } = await supabase
      .from('builder_feedback')
      .select('*')
      .eq('environment_id', environmentId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Database error:', error);
      return { success: false, error: error.message };
    }

    return { 
      success: true, 
      data: data.map(transformBuilderFeedback)
    };
  } catch (error) {
    console.error('Error fetching feedback:', error);
    return { success: false, error: 'Failed to fetch feedback' };
  }
}

/**
 * HELPER FUNCTIONS - Transform database rows to app types
 */

function transformLearningEnvironment(row: LearningEnvironmentRow): LearningEnvironment {
  return {
    id: row.id,
    title: row.title,
    description: row.description || undefined,
    content: {
      sourceContent: row.source_content,
      sourceType: row.source_type as 'prompt' | 'text' | 'file',
      fileName: row.file_name || undefined,
      activities: (row.activities as GeneratedActivity[]) || [],
      // Grid content deprecated; kept for legacy environments only
      quizGridContent: undefined,
    },
    customization: (row.customization as any) || {},
    shareUrl: row.share_url,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  };
}

function transformRanking(row: RankingRow): Ranking {
  return {
    id: row.id,
    environmentId: row.environment_id,
    activityId: row.activity_id,
    playerName: row.player_name,
    score: row.score,
    maxScore: row.max_score,
    timeSpent: row.time_spent,
    completedAt: new Date(row.completed_at),
  };
}

function transformBuilderFeedback(row: BuilderFeedbackRow): BuilderFeedback {
  return {
    id: row.id,
    environmentId: row.environment_id,
    version: row.version,
    feedback: row.feedback,
    suggestedChanges: row.suggested_changes || undefined,
    createdAt: new Date(row.created_at),
  };
}

/**
 * HEALTH CHECK - Test database connection
 */
export async function testDatabaseConnection(): Promise<{ success: boolean; error?: string }> {
  try {
    // Simple test query to check database connectivity
    const { data, error } = await supabase
      .from('learning_environments')
      .select('id')
      .limit(1);

    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (error) {
    console.error('Database connection test failed:', error);
    return { success: false, error: 'Database connection failed' };
  }
} 