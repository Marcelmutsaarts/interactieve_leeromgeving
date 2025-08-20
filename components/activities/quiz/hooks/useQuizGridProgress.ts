import { useState, useEffect, useCallback } from 'react';
import type { QuizGridProgress } from '../../../../types/builder';

/**
 * useQuizGridProgress - Custom hook for localStorage-based progress tracking
 * 
 * Features:
 * - Automatic localStorage persistence
 * - Cross-session continuity
 * - Anonymous student identification
 * - Real-time progress updates
 * - Data validation and error recovery
 */
export function useQuizGridProgress(shareUrl: string): [
  QuizGridProgress | null,
  (progress: QuizGridProgress) => void
] {
  const [progress, setProgress] = useState<QuizGridProgress | null>(null);
  
  // Generate storage key for this specific quiz grid
  const storageKey = `quizGrid_${shareUrl}`;
  
  // Load progress from localStorage
  const loadProgress = useCallback(() => {
    try {
      const stored = localStorage.getItem(storageKey);
      if (stored) {
        const parsed = JSON.parse(stored) as QuizGridProgress;
        
        // Validate progress data structure
        if (validateProgressData(parsed)) {
          setProgress(parsed);
          return;
        } else {
          console.warn('Invalid quiz grid progress data, creating new session');
        }
      }
    } catch (error) {
      console.error('Error loading quiz grid progress:', error);
    }
    
    // If no valid progress exists, setProgress will remain null
    // and the main component will initialize it
  }, [storageKey]);
  
  // Save progress to localStorage
  const saveProgress = useCallback((newProgress: QuizGridProgress) => {
    try {
      // Validate before saving
      if (!validateProgressData(newProgress)) {
        console.error('Attempting to save invalid progress data');
        return;
      }
      
      // Update timestamp
      const progressWithTimestamp = {
        ...newProgress,
        lastActivity: new Date().toISOString()
      };
      
      localStorage.setItem(storageKey, JSON.stringify(progressWithTimestamp));
      setProgress(progressWithTimestamp);
      
      // Optional: Analytics tracking (anonymous)
      trackProgressEvent(progressWithTimestamp, shareUrl);
      
    } catch (error) {
      console.error('Error saving quiz grid progress:', error);
    }
  }, [storageKey, shareUrl]);
  
  // Load progress on mount and shareUrl change
  useEffect(() => {
    loadProgress();
  }, [loadProgress]);
  
  // Cleanup function (for potential future use)
  const clearProgress = useCallback(() => {
    try {
      localStorage.removeItem(storageKey);
      setProgress(null);
    } catch (error) {
      console.error('Error clearing quiz grid progress:', error);
    }
  }, [storageKey]);
  
  return [progress, saveProgress];
}

/**
 * Validate progress data structure
 */
function validateProgressData(data: any): data is QuizGridProgress {
  if (!data || typeof data !== 'object') return false;
  
  // Required fields
  if (!data.shareUrl || typeof data.shareUrl !== 'string') return false;
  if (!data.studentId || typeof data.studentId !== 'string') return false;
  if (!data.levels || typeof data.levels !== 'object') return false;
  if (typeof data.currentLevel !== 'number') return false;
  if (!data.lastActivity || typeof data.lastActivity !== 'string') return false;
  
  // Validate levels structure
  for (const [levelKey, levelData] of Object.entries(data.levels)) {
    if (!levelKey.startsWith('level')) return false;
    
    const level = levelData as any;
    if (typeof level.unlocked !== 'boolean') return false;
    if (typeof level.completed !== 'boolean') return false;
    if (typeof level.highestScore !== 'number') return false;
    if (!Array.isArray(level.attempts)) return false;
    
    // Validate attempts
    for (const attempt of level.attempts) {
      if (!attempt.variant || !['A', 'B'].includes(attempt.variant)) return false;
      if (typeof attempt.score !== 'number') return false;
      if (!attempt.timestamp) return false;
    }
  }
  
  return true;
}

/**
 * Anonymous analytics tracking (optional)
 */
function trackProgressEvent(progress: QuizGridProgress, shareUrl: string) {
  // This could be enhanced to send anonymous analytics to your backend
  // For now, we just log locally for debugging
  
  if (process.env.NODE_ENV === 'development') {
    console.log('📊 Quiz Grid Progress Update:', {
      shareUrl,
      studentId: progress.studentId.substring(0, 8) + '...', // Partial ID for privacy
      completedLevels: Object.values(progress.levels).filter(l => l.completed).length,
      totalAttempts: Object.values(progress.levels).reduce((sum, l) => sum + l.attempts.length, 0),
      lastActivity: progress.lastActivity
    });
  }
}

/**
 * Utility hook for progress analytics
 */
export function useQuizGridAnalytics(progress: QuizGridProgress | null) {
  const analytics = {
    completedLevels: progress ? Object.values(progress.levels).filter(l => l.completed).length : 0,
    totalAttempts: progress ? Object.values(progress.levels).reduce((sum, l) => sum + l.attempts.length, 0) : 0,
    averageScore: 0,
    timeSpent: progress?.totalSessionTime || 0,
    progressPercentage: 0,
    strugglingLevels: [] as number[],
    preferredVariants: { A: 0, B: 0 }
  };
  
  if (progress) {
    // Calculate average score
    const allAttempts = Object.values(progress.levels).flatMap(l => l.attempts);
    if (allAttempts.length > 0) {
      analytics.averageScore = Math.round(
        allAttempts.reduce((sum, attempt) => sum + attempt.score, 0) / allAttempts.length
      );
    }
    
    // Calculate progress percentage
    analytics.progressPercentage = Math.round((analytics.completedLevels / 6) * 100);
    
    // Find struggling levels (3+ attempts without completion)
    Object.entries(progress.levels).forEach(([levelKey, levelData]) => {
      if (levelData.attempts.length >= 3 && !levelData.completed) {
        const levelNumber = parseInt(levelKey.replace('level', ''));
        analytics.strugglingLevels.push(levelNumber);
      }
    });
    
    // Calculate variant preferences
    allAttempts.forEach(attempt => {
      analytics.preferredVariants[attempt.variant]++;
    });
  }
  
  return analytics;
}

/**
 * Progress migration utility (for future version upgrades)
 */
export function migrateProgressData(oldData: any, targetVersion: string): QuizGridProgress | null {
  try {
    // Handle version 1.0 format (current)
    if (!oldData.version || oldData.version === '1.0') {
      return {
        ...oldData,
        version: targetVersion,
        // Add any new fields with defaults
        totalSessionTime: oldData.totalSessionTime || 0,
        createdAt: oldData.createdAt || new Date().toISOString()
      };
    }
    
    // Future version migrations would go here
    
    return null;
  } catch (error) {
    console.error('Error migrating progress data:', error);
    return null;
  }
}

/**
 * Utility to export progress data (for debugging or backup)
 */
export function exportProgressData(shareUrl: string): string | null {
  try {
    const storageKey = `quizGrid_${shareUrl}`;
    const data = localStorage.getItem(storageKey);
    
    if (data) {
      // Pretty print for readability
      const parsed = JSON.parse(data);
      return JSON.stringify(parsed, null, 2);
    }
    
    return null;
  } catch (error) {
    console.error('Error exporting progress data:', error);
    return null;
  }
}

/**
 * Utility to import progress data (for debugging or restore)
 */
export function importProgressData(shareUrl: string, dataString: string): boolean {
  try {
    const data = JSON.parse(dataString);
    
    if (validateProgressData(data)) {
      const storageKey = `quizGrid_${shareUrl}`;
      localStorage.setItem(storageKey, JSON.stringify(data));
      return true;
    } else {
      console.error('Invalid progress data format');
      return false;
    }
  } catch (error) {
    console.error('Error importing progress data:', error);
    return false;
  }
}