'use client';

import { useState, useEffect, useCallback } from 'react';

// 📝 Custom Feedback Data Structure
export interface CustomQuestionFeedback {
  questionId: string;
  questionText: string;
  correctFeedback: string;
  incorrectFeedback: string;
  hints: string[];
  modelAnswer?: string; // For writing questions
  isConfigured: boolean;
}

export interface QuizCustomFeedback {
  [questionId: string]: CustomQuestionFeedback;
}

// 🎯 Custom Feedback Management Hook
export function useQuizCustomFeedback(shareUrl: string, activityId?: string) {
  const [customFeedback, setCustomFeedback] = useState<QuizCustomFeedback>({});
  const [isLoading, setIsLoading] = useState(true);

  // 🔑 Generate storage key for this specific quiz
  const storageKey = `quiz-custom-feedback-${shareUrl}-${activityId || 'default'}`;

  // 💾 Load custom feedback from localStorage
  const loadCustomFeedback = useCallback(() => {
    try {
      const stored = localStorage.getItem(storageKey);
      if (stored) {
        const parsed = JSON.parse(stored);
        setCustomFeedback(parsed);
      }
    } catch (error) {
      console.error('Failed to load custom feedback:', error);
      setCustomFeedback({});
    } finally {
      setIsLoading(false);
    }
  }, [storageKey]);

  // 💾 Save custom feedback to localStorage
  const saveCustomFeedback = useCallback((feedback: QuizCustomFeedback) => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(feedback));
      setCustomFeedback(feedback);
    } catch (error) {
      console.error('Failed to save custom feedback:', error);
    }
  }, [storageKey]);

  // ✏️ Update feedback for specific question
  const updateQuestionFeedback = useCallback((questionId: string, updates: Partial<CustomQuestionFeedback>) => {
    setCustomFeedback(prev => {
      const updatedFeedback = {
        ...prev,
        [questionId]: {
          ...prev[questionId],
          ...updates,
          questionId,
          isConfigured: true
        }
      };
      
      // Auto-save to localStorage
      saveCustomFeedback(updatedFeedback);
      
      return updatedFeedback;
    });
  }, [saveCustomFeedback]);

  // 🗑️ Remove custom feedback for question (fallback to AI)
  const removeQuestionFeedback = useCallback((questionId: string) => {
    setCustomFeedback(prev => {
      const updated = { ...prev };
      delete updated[questionId];
      
      // Auto-save to localStorage
      saveCustomFeedback(updated);
      
      return updated;
    });
  }, [saveCustomFeedback]);

  // 🧹 Clear all custom feedback
  const clearAllFeedback = useCallback(() => {
    try {
      localStorage.removeItem(storageKey);
      setCustomFeedback({});
    } catch (error) {
      console.error('Failed to clear custom feedback:', error);
    }
  }, [storageKey]);

  // 📊 Get statistics
  const getStats = useCallback(() => {
    const total = Object.keys(customFeedback).length;
    const configured = Object.values(customFeedback).filter(f => f.isConfigured).length;
    
    return {
      totalQuestions: total,
      configuredQuestions: configured,
      completionPercentage: total > 0 ? Math.round((configured / total) * 100) : 0
    };
  }, [customFeedback]);

  // 🎯 Initialize on mount
  useEffect(() => {
    loadCustomFeedback();
  }, [loadCustomFeedback]);

  return {
    customFeedback,
    isLoading,
    updateQuestionFeedback,
    removeQuestionFeedback,
    clearAllFeedback,
    saveCustomFeedback,
    getStats,
    // Helper functions
    isQuestionConfigured: (questionId: string) => customFeedback[questionId]?.isConfigured || false,
    getQuestionFeedback: (questionId: string) => customFeedback[questionId] || null
  };
}