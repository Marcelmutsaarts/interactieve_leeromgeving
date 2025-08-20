'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Trophy, Clock, Target, Lock, CheckCircle, PlayCircle } from 'lucide-react';
import { getUIColors } from '../../../lib/color-utils';
import { generateUUID } from '../../../lib/utils';
import type { QuizGridContent, QuizGridProgress, QuizLevelProgress, QuizGridUIState } from '../../../types/builder';
import { GridInterface, QuizEngine, ProgressDashboard } from './components';
import { useQuizGridProgress } from './hooks/useQuizGridProgress';
import { useQuizCustomFeedback } from './hooks/useQuizCustomFeedback';

interface QuizGridActivityProps {
  // Activity content data
  activity: {
    id: string;
    type: 'quiz';
    title: string;
    description: string;
    content: QuizGridContent;
  };
  
  // Styling props (consistent with other activities)
  primaryColor?: string;
  secondaryColor?: string;
  textColor?: 'white' | 'black' | string;
  
  // Callbacks
  onComplete?: (score: number) => void;
  onProgress?: (progress: any) => void;
  
  // Student interface context
  shareUrl: string;
  
  // Optional: Feedback system integration
  onContentFeedback?: (feedback: any) => void;
  
  // 🤖 NEW: Feedback mode configuration
  feedbackMode?: 'ai' | 'manual' | 'hybrid';
  customFeedback?: {
    [questionId: string]: {
      correctFeedback: string;
      incorrectFeedback: string;
      hints?: string[];
      modelAnswer?: string;
    }
  };
  // 🔄 NEW: Callback for dynamic feedback mode switching
  onFeedbackModeChange?: (mode: 'ai' | 'manual' | 'hybrid') => void;
  
  // 🛠️ NEW: Preview mode for makers only
  previewMode?: boolean;
}

/**
 * QuizGridActivity - Revolutionary RTTI Learning Matrix
 * 
 * 6-Level gamified progression system:
 * Level 1: Reproduction - Multiple Choice
 * Level 2: Reproduction - Writing  
 * Level 3: Application - Multiple Choice
 * Level 4: Application - Writing
 * Level 5: Insight - Multiple Choice
 * Level 6: Insight - Writing
 * 
 * Features:
 * - Unlock progression (80% threshold)
 * - Dual variants per level (A/B)
 * - Special powers system
 * - localStorage progress persistence
 * - Victory/Failure result screens
 */
export default function QuizGridActivity({
  activity,
  primaryColor = '#7C3AED',
  secondaryColor = '#4F46E5', 
  textColor = 'white',
  onComplete,
  onProgress,
  shareUrl,
  onContentFeedback,
  // 🤖 NEW: Feedback mode props
  feedbackMode = 'ai',
  customFeedback = {},
  onFeedbackModeChange,
  // 🛠️ NEW: Preview mode props
  previewMode = false
}: QuizGridActivityProps) {
  // 🎨 Get UI colors for consistent theming
  const uiColors = getUIColors(textColor, primaryColor);
  
  // 📊 Progress tracking (localStorage-based)
  const [progress, updateProgress] = useQuizGridProgress(shareUrl);
  
  // 🛠️ Custom feedback loading
  const { customFeedback: storedCustomFeedback } = useQuizCustomFeedback(shareUrl, activity.id);
  
  // 🔄 Convert custom feedback to QuizEngine format
  const formattedCustomFeedback = Object.keys(storedCustomFeedback).reduce((acc, questionId) => {
    const feedback = storedCustomFeedback[questionId];
    if (feedback.isConfigured) {
      acc[questionId] = {
        correctFeedback: feedback.correctFeedback,
        incorrectFeedback: feedback.incorrectFeedback,
        hints: feedback.hints,
        modelAnswer: feedback.modelAnswer
      };
    }
    return acc;
  }, {} as any);
  
  // 📈 Progress calculation (moved up to avoid hoisting issues)
  const calculateOverallProgress = useCallback(() => {
    if (!progress) return 0;
    
    const completedLevels = Object.values(progress.levels).filter(level => level.completed).length;
    return Math.round((completedLevels / 6) * 100);
  }, [progress]);
  
  // 🐛 Debug tool (development only)
  useEffect(() => {
    if (process.env.NODE_ENV === 'development' && progress) {
      console.log('🎯 Quiz Grid Progress:', {
        completedLevels: Object.values(progress.levels).filter(l => l.completed).length,
        unlockedLevels: Object.values(progress.levels).filter(l => l.unlocked).length,
        totalAttempts: Object.values(progress.levels).reduce((sum, l) => sum + l.attempts.length, 0),
        overallProgress: calculateOverallProgress(),
        lastActivity: progress.lastActivity
      });
    }
  }, [progress, calculateOverallProgress]);
  
  // 🎮 UI State management
  const [uiState, setUIState] = useState<QuizGridUIState>({
    // Grid state
    showGrid: true,
    selectedLevel: null,
    selectedVariant: null,
    
    // Quiz state  
    currentQuestionIndex: 0,
    showResultScreen: false,
    resultType: null,
    
    // Special powers
    availablePowers: {
      fifty_fifty: false,
      hint: false,
      clarify: false,
      check: false,
      available: false
    },
    usedPowers: [],
    
    // Loading states
    isGenerating: false,
    generationProgress: 0,
    isSubmitting: false,
    
    // Modals
    showFeedbackModal: false,
    showProgressDashboard: false
  });
  
  // 🎯 Quiz Grid content
  const gridContent = activity.content;
  
  // 🔓 Level unlock logic - All levels are now immediately available
  const isLevelUnlocked = useCallback((level: number): boolean => {
    // All levels are now unlocked by default for immediate play
    return true;
  }, []);
  
  // 🎯 Handle direct variant selection (replaces level selection + modal)
  const handleDirectVariantSelect = useCallback((level: number, variant: 'A' | 'B') => {
    // All levels are now unlocked, so proceed directly to quiz
    setUIState(prev => ({
      ...prev,
      selectedLevel: level,
      selectedVariant: variant,
      showGrid: false,
      availablePowers: {
        fifty_fifty: true,
        hint: true,
        clarify: true,  
        check: true,
        available: true
      },
      usedPowers: []
    }));
  }, []);
  
  // 🏆 Handle quiz completion
  const handleQuizComplete = useCallback((
    level: number,
    variant: 'A' | 'B',
    score: number,
    resultData: any
  ) => {
    const answersArr = Array.isArray(resultData?.answers) ? resultData.answers : [];
    const totalQuestions = resultData?.summary?.totalQuestions ?? answersArr.length ?? 0;
    const correctAnswers = answersArr.filter((a: any) => a?.isCorrect).length;
    const timeSpentMs = resultData?.summary?.totalTimeSpent ? resultData.summary.totalTimeSpent * 1000 : Date.now() - (uiState.currentQuestionIndex * 1000);
    // Update progress
    if (progress) {
      const updatedProgress = {
        ...progress,
        levels: {
          ...progress.levels,
          [`level${level}`]: {
            ...progress.levels[`level${level}`],
            highestScore: Math.max(progress.levels[`level${level}`]?.highestScore || 0, score),
            completed: score >= 80,
            attempts: [
              ...(progress.levels[`level${level}`]?.attempts || []),
              {
                variant,
                score,
                totalQuestions: totalQuestions,
                correctAnswers: correctAnswers,
                timestamp: new Date().toISOString(),
                timeSpent: timeSpentMs, // in ms
                answers: answersArr,
                specialPowersUsed: uiState.usedPowers
              }
            ]
          }
        },
        lastActivity: new Date().toISOString()
      };
      
      updateProgress(updatedProgress);
    }
    
    // Show result screen
    setUIState(prev => ({
      ...prev,
      showResultScreen: true,
      resultType: score >= 80 ? 'victory' : 'failure'
    }));
    
    // Call completion callback
    if (onComplete) {
      onComplete(score);
    }
    
    // Update progress callback
    if (onProgress) {
      onProgress({
        level,
        score,
        overallProgress: calculateOverallProgress()
      });
    }
  }, [progress, updateProgress, onComplete, onProgress, calculateOverallProgress, uiState.usedPowers, uiState.currentQuestionIndex]);
  
  // 🔙 Handle return to grid
  const handleReturnToGrid = useCallback(() => {
    setUIState(prev => ({
      ...prev,
      showGrid: true,
      selectedLevel: null,
      selectedVariant: null,
      showResultScreen: false,
      resultType: null,
      currentQuestionIndex: 0,
      availablePowers: {
        fifty_fifty: false,
        hint: false,
        clarify: false,
        check: false,
        available: false
      },
      usedPowers: []
    }));
  }, []);
  
  // 🔄 Handle retry level
  const handleRetryLevel = useCallback(() => {
    setUIState(prev => ({
      ...prev,
      showResultScreen: false,
      showVariantSelector: true,
      currentQuestionIndex: 0,
      availablePowers: {
        fifty_fifty: true,
        hint: true,
        clarify: true,
        check: true,
        available: true
      },
      usedPowers: []
    }));
  }, []);
  
  // 📊 Initialize progress if not exists
  useEffect(() => {
    if (!progress) {
      const initialProgress: QuizGridProgress = {
        shareUrl,
        studentId: generateUUID(),
        levels: {
          level1: {
            unlocked: true,
            completed: false,
            highestScore: 0,
            attempts: [],
            timeSpent: 0
          },
          level2: {
            unlocked: true,
            completed: false,
            highestScore: 0,
            attempts: [],
            timeSpent: 0
          },
          level3: {
            unlocked: true,
            completed: false,
            highestScore: 0,
            attempts: [],
            timeSpent: 0
          },
          level4: {
            unlocked: true,
            completed: false,
            highestScore: 0,
            attempts: [],
            timeSpent: 0
          },
          level5: {
            unlocked: true,
            completed: false,
            highestScore: 0,
            attempts: [],
            timeSpent: 0
          },
          level6: {
            unlocked: true,
            completed: false,
            highestScore: 0,
            attempts: [],
            timeSpent: 0
          }
        },
        currentLevel: 1,
        lastActivity: new Date().toISOString(),
        totalSessionTime: 0,
        createdAt: new Date().toISOString(),
        version: '1.0'
      };
      
      updateProgress(initialProgress);
    }
  }, [shareUrl, progress, updateProgress]);
  
  // 🎨 Render the appropriate interface
  return (
    <div 
      className="quiz-grid-activity w-full h-full min-h-screen flex flex-col"
      style={{ 
        backgroundColor: `${primaryColor}10`,
        color: textColor 
      }}
    >
      {/* Main content area */}
      <div className="quiz-grid-content flex-1 p-6">
        <AnimatePresence mode="wait">
          {uiState.showGrid && (
            <motion.div
              key="grid"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="h-full"
            >
              <GridInterface
                gridContent={gridContent}
                progress={progress}
                onVariantSelect={handleDirectVariantSelect}
                isLevelUnlocked={isLevelUnlocked}
                primaryColor={primaryColor}
                textColor={textColor}
                uiColors={uiColors}
              />
            </motion.div>
          )}
          
          {!uiState.showGrid && uiState.selectedLevel && uiState.selectedVariant && (
            <motion.div
              key="quiz"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="h-full"
            >
              <QuizEngine
                level={uiState.selectedLevel}
                variant={uiState.selectedVariant}
                gridContent={gridContent}
                uiState={uiState}
                setUIState={setUIState}
                onComplete={handleQuizComplete}
                onReturnToGrid={handleReturnToGrid}
                onRetry={handleRetryLevel}
                primaryColor={primaryColor}
                textColor={textColor}
                uiColors={uiColors}
                shareUrl={shareUrl}
                // 🤖 NEW: Pass feedback mode props
                feedbackMode={feedbackMode}
                customFeedback={formattedCustomFeedback}
                onFeedbackModeChange={onFeedbackModeChange}
                // 🛠️ NEW: Pass preview mode prop
                previewMode={previewMode}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      
      {/* Progress Dashboard Modal */}
      <AnimatePresence>
        {uiState.showProgressDashboard && progress && (
          <ProgressDashboard
            progress={progress}
            gridContent={gridContent}
            onClose={() => setUIState(prev => ({ ...prev, showProgressDashboard: false }))}
            primaryColor={primaryColor}
            textColor={textColor}
          />
        )}
      </AnimatePresence>
    </div>
  );
}