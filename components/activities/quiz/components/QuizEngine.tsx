'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAudioFeedback } from '../../../../lib/audio';
import { CheckCircle, XCircle, ArrowRight, RotateCcw, ArrowLeft } from 'lucide-react';

interface QuizEngineProps {
  level: number;
  variant: 'A' | 'B';
  gridContent: any;
  uiState: any;
  setUIState: any;
  onComplete: any;
  onReturnToGrid: any;
  onRetry: any;
  primaryColor: string;
  textColor: string;
  uiColors: any;
  shareUrl: string;
  
  // 🤖 Feedback Configuration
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

interface QuizQuestion {
  id: string;
  questionType: 'multiple_choice' | 'writing';
  question: string;
  options?: string[];
  correctAnswer?: string;
  explanation?: string;
  idealAnswer?: string;
  difficulty: number;
  points: number;
  timeEstimate?: number;
}

/**
 * QuizEngine - Complete RTTI Quiz Implementation 
 * Supports all 6 levels: MC + Writing questions with level-specific interfaces
 */
export function QuizEngine(props: QuizEngineProps) {
  const { 
    level, 
    variant, 
    gridContent, 
    primaryColor, 
    textColor, 
    onComplete, 
    onReturnToGrid,
    feedbackMode = 'ai',
    customFeedback = {},
    onFeedbackModeChange,
    previewMode
  } = props;
  
  // 🎨 Shared UI tokens consistent met GridInterface
  const toRgba = (hex: string, alpha: number) => {
    try {
      const c = hex.replace('#','');
      const bigint = parseInt(c.length===3 ? c.split('').map(x=>x+x).join('') : c, 16);
      const r = (bigint >> 16) & 255; const g = (bigint >> 8) & 255; const b = bigint & 255;
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    } catch { return hex; }
  };
  const ui = {
    panel: toRgba(textColor as string, 0.06),
    card: toRgba(textColor as string, 0.03),
    cardHover: toRgba(textColor as string, 0.05),
    border: toRgba(textColor as string, 0.30),
    borderStrong: toRgba(textColor as string, 0.60),
    text: textColor,
    textMuted: toRgba(textColor as string, 0.75),
    track: toRgba(textColor as string, 0.16),
    fill: toRgba(primaryColor, 0.90),
    focusRing: toRgba(primaryColor, 0.60),
  };
  
  // 🔊 Audio feedback (shared with flashcards)
  const { playSuccess, playError, playVictory, playFailure, playCardFlip, playStart } = useAudioFeedback();
  
  // 🎯 Get questions for current level and variant
  const levelKey = `level${level}`;
  const variantKey = variant === 'A' ? 'quizA' : 'quizB';
  // Robustly derive questions; tolerate slight shape differences and fallbacks
  const rawVariant = gridContent?.gridLevels?.[levelKey]?.[variantKey]
  const rawQuestions = Array.isArray(rawVariant?.questions) ? rawVariant.questions : []
  const questions: QuizQuestion[] = rawQuestions
  
  // 🎮 Quiz State
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [writtenAnswer, setWrittenAnswer] = useState<string>('');
  const [showFeedback, setShowFeedback] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [isQuizComplete, setIsQuizComplete] = useState(false);
  const [timeSpent, setTimeSpent] = useState(0);
  
  // 📊 Enhanced Answer Tracking State
  const [answerRecords, setAnswerRecords] = useState<any[]>([]);
  const [questionStartTime, setQuestionStartTime] = useState<Date>(new Date());
  const [questionTimeSpent, setQuestionTimeSpent] = useState(0);
  const [answerChangeCount, setAnswerChangeCount] = useState(0);
  const [currentQuestionHints, setCurrentQuestionHints] = useState<string[]>([]);
  const [currentFeedback, setCurrentFeedback] = useState<string>('');
  // Per‑vraag status: 'unanswered' | 'correct' | 'incorrect'
  const [questionStatuses, setQuestionStatuses] = useState<Array<'unanswered' | 'correct' | 'incorrect'>>([]);
  const [hasRestored, setHasRestored] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const topRef = useRef<HTMLDivElement | null>(null);
  // Per-vraag gekozen antwoord (voor terugkijken)
  const [selectedAnswersByIndex, setSelectedAnswersByIndex] = useState<Array<string | null>>([]);
  
  // ⚡ Special Powers State
  const [availablePowers, setAvailablePowers] = useState({
    fifty_fifty: true,
    hint: true,
    check: true,
    clarify: true
  });
  const [usedPowers, setUsedPowers] = useState<string[]>([]);
  const [powerEffects, setPowerEffects] = useState({
    eliminatedOptions: [] as string[],
    hintText: '',
    checkResult: '',
    clarificationText: ''
  });
  const [showPowerResult, setShowPowerResult] = useState<string | null>(null);
  
  const currentQuestion = questions[currentQuestionIndex];
  const totalQuestions = questions.length;
  // 🔄 Restore last position for this level+variant from localStorage
  useEffect(() => {
    try {
      const key = `quizPos_${level}_${variant}`;
      const stored = localStorage.getItem(key);
      if (stored) {
        const idx = parseInt(stored, 10);
        if (!Number.isNaN(idx)) {
          // voorlopig onthouden; final index kiezen nadat status geladen is
          setCurrentQuestionIndex(Math.max(0, Math.min(idx, Math.max(0, totalQuestions - 1))));
        }
      }
      // Load status array
      const statusKey = `quizStatus_${level}_${variant}`;
      const storedStatus = localStorage.getItem(statusKey);
      if (storedStatus) {
        const arr = JSON.parse(storedStatus);
        if (Array.isArray(arr)) setQuestionStatuses(arr);
      }
      // Restore selected answers per vraag
      const selKey = `quizSelected_${level}_${variant}`;
      const storedSelected = localStorage.getItem(selKey);
      if (storedSelected) {
        const arrSel = JSON.parse(storedSelected);
        if (Array.isArray(arrSel)) setSelectedAnswersByIndex(arrSel);
      }
      setHasRestored(true);
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [level, variant, totalQuestions]);

  // 💾 Persist position on change
  useEffect(() => {
    if (!hasRestored) return;
    try {
      const key = `quizPos_${level}_${variant}`;
      localStorage.setItem(key, String(currentQuestionIndex));
    } catch {}
  }, [currentQuestionIndex, level, variant, hasRestored]);

  // 📜 Scroll to top on question change (more robust with rAF + fallback)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const scrollNow = () => {
      const el = topRef.current;
      if (el && typeof el.scrollIntoView === 'function') {
        try { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch {}
      }
      try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch {}
    };
    const raf = window.requestAnimationFrame(() => {
      // wait one frame so layout/animations settle, then scroll
      scrollNow();
      // fallback in case first smooth scroll was interrupted by layout
      setTimeout(scrollNow, 80);
    });
    return () => window.cancelAnimationFrame(raf);
  }, [currentQuestionIndex]);

  // 📜 Scroll to top when completion screen appears
  useEffect(() => {
    if (!isQuizComplete) return;
    if (typeof window === 'undefined') return;
    const el = topRef.current;
    if (el && typeof el.scrollIntoView === 'function') {
      try { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch {}
    }
    try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch {}
  }, [isQuizComplete]);

  // Ensure status array has correct length
  useEffect(() => {
    if (totalQuestions > 0) {
      setQuestionStatuses(prev => {
        const next = Array.from({ length: totalQuestions }, (_, i) => prev[i] || 'unanswered');
        try { localStorage.setItem(`quizStatus_${level}_${variant}`, JSON.stringify(next)); } catch {}
        return next;
      });
      // Ensure selected answers array has correct length
      setSelectedAnswersByIndex(prev => {
        const next = Array.from({ length: totalQuestions }, (_, i) => (i in prev ? prev[i] : null));
        try { localStorage.setItem(`quizSelected_${level}_${variant}`, JSON.stringify(next)); } catch {}
        return next;
      });
      // Kies startindex: eerst opgeslagen index indien unanswered; anders eerste unanswered
      try {
        const posStored = parseInt(localStorage.getItem(`quizPos_${level}_${variant}`) || '0', 10);
        const statusArr = JSON.parse(localStorage.getItem(`quizStatus_${level}_${variant}`) || '[]');
        let startIdx = !Number.isNaN(posStored) ? posStored : 0;
        if (Array.isArray(statusArr)) {
          if (statusArr[startIdx] !== 'unanswered') {
            const firstUnanswered = statusArr.findIndex((s: any) => s === 'unanswered');
            if (firstUnanswered !== -1) startIdx = firstUnanswered;
          }
        }
        setCurrentQuestionIndex(Math.max(0, Math.min(startIdx, totalQuestions - 1)));
      } catch {}
    }
  }, [totalQuestions, level, variant]);

  const updateQuestionStatus = (index: number, isCorrectAns: boolean) => {
    setQuestionStatuses(prev => {
      const next = [...prev];
      next[index] = isCorrectAns ? 'correct' : 'incorrect';
      try { localStorage.setItem(`quizStatus_${level}_${variant}`, JSON.stringify(next)); } catch {}
      return next;
    });
  };

  // Wanneer we van vraag wisselen: toon feedback als vraag al beantwoord is
  useEffect(() => {
    if (currentQuestionIndex < 0 || currentQuestionIndex >= totalQuestions) return;
    const status = questionStatuses[currentQuestionIndex];
    if (status && status !== 'unanswered') {
      const prevAns = selectedAnswersByIndex[currentQuestionIndex] || null;
      setSelectedAnswer(prevAns);
      const correct = prevAns != null && prevAns === currentQuestion?.correctAnswer;
      setIsCorrect(!!correct);
      setShowFeedback(true);
    } else {
      setSelectedAnswer(null);
      setIsCorrect(false);
      setShowFeedback(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentQuestionIndex, questionStatuses, selectedAnswersByIndex]);

  // Score altijd afleiden uit actuele statuses om sync-problemen te voorkomen
  const derivedCorrectCount = questionStatuses.filter(s => s === 'correct').length;
  const finalScore = totalQuestions > 0 ? Math.round((derivedCorrectCount / totalQuestions) * 100) : 0;
  
  // 📝 Determine question type and level info
  const isWritingQuestion = currentQuestion?.questionType === 'writing';
  const levelInfo = {
    1: { name: 'Reproductie MC', color: '#10B981', icon: '📚' },
    2: { name: 'Reproductie Schrijven', color: '#059669', icon: '✍️' },
    3: { name: 'Toepassing MC', color: '#F59E0B', icon: '🔧' },
    4: { name: 'Toepassing Schrijven', color: '#D97706', icon: '📝' },
    5: { name: 'Inzicht MC', color: '#EF4444', icon: '🧠' },
    6: { name: 'Inzicht Schrijven', color: '#DC2626', icon: '💡' }
  };
  
  // ⏱️ Timer effects
  useEffect(() => {
    const timer = setInterval(() => {
      setTimeSpent(prev => prev + 1);
      setQuestionTimeSpent(prev => prev + 1);
    }, 1000);
    
    return () => clearInterval(timer);
  }, []);

  // 📊 Question tracking effect - reset when question changes
  useEffect(() => {
    setQuestionStartTime(new Date());
    setQuestionTimeSpent(0);
    setAnswerChangeCount(0);
    setCurrentQuestionHints([]);
    setCurrentFeedback('');
  }, [currentQuestionIndex]);
  
    // 🎯 Handle answer selection (Multiple Choice)
  const handleAnswerSelect = (answer: string) => {
    if (showFeedback) return; // Prevent changes during feedback

    // Track answer change if not first selection
    if (selectedAnswer !== null && selectedAnswer !== answer) {
      setAnswerChangeCount(prev => prev + 1);
    }

    setSelectedAnswer(answer);
    const correct = answer === currentQuestion.correctAnswer;
    setIsCorrect(correct);
    setShowFeedback(true);
    updateQuestionStatus(currentQuestionIndex, correct);
    // 🔊 Play audio on answer result
    if (correct) playSuccess(); else playError();

    // Bewaar gekozen antwoord per vraag (ook in localStorage)
    setSelectedAnswersByIndex(prev => {
      const next = Array.from({ length: totalQuestions }, (_, i) => (i in prev ? prev[i] : null));
      next[currentQuestionIndex] = answer;
      try { localStorage.setItem(`quizSelected_${level}_${variant}`, JSON.stringify(next)); } catch {}
      return next;
    });

    if (correct) {
      setCorrectCount(prev => prev + 1);
      setScore(prev => prev + (currentQuestion.points || 15));
    }

    // 📊 Record this answer
    recordAnswer({
      selectedAnswer: answer,
      isCorrect: correct,
      pointsEarned: correct ? (currentQuestion.points || 15) : 0
    });
  };

  // ✍️ Handle written answer submission (Writing Questions)
  const handleWrittenSubmit = () => {
    if (showFeedback || !writtenAnswer.trim()) return;

    // For writing questions, we'll use AI to evaluate the answer
    // For now, simplified scoring based on length and keywords
    const wordCount = writtenAnswer.trim().split(/\s+/).length;
    const hasKeywords = currentQuestion.idealAnswer && 
      writtenAnswer.toLowerCase().includes(currentQuestion.idealAnswer.toLowerCase().split(' ')[0]);

    // Simple scoring: 80% if good length + keywords, 60% if partial, 40% if minimal
    let scorePercentage = 40;
    if (wordCount >= 20 && hasKeywords) scorePercentage = 85;
    else if (wordCount >= 10) scorePercentage = 65;

    const isGoodAnswer = scorePercentage >= 60;
    const earnedPoints = Math.round((currentQuestion.points || 20) * (scorePercentage / 100));
    
    setIsCorrect(isGoodAnswer);
    setShowFeedback(true);
    updateQuestionStatus(currentQuestionIndex, isGoodAnswer);
    // 🔊 Audio for writing question result
    if (isGoodAnswer) playSuccess(); else playError();

    if (isGoodAnswer) {
      setCorrectCount(prev => prev + 1);
      setScore(prev => prev + earnedPoints);
    }

    // 📊 Record this answer
    recordAnswer({
      writtenAnswer: writtenAnswer,
      isCorrect: isGoodAnswer,
      pointsEarned: earnedPoints,
      scorePercentage: scorePercentage
    });
  };

  // ⚡ Special Powers Logic
  const usePower = (powerType: string) => {
    if (usedPowers.includes(powerType) || !availablePowers[powerType as keyof typeof availablePowers]) return;

    setUsedPowers(prev => [...prev, powerType]);
    setAvailablePowers(prev => ({ ...prev, [powerType]: false }));

    switch (powerType) {
      case 'fifty_fifty':
        if (!isWritingQuestion && currentQuestion.options) {
          const wrongOptions = currentQuestion.options.filter(opt => opt !== currentQuestion.correctAnswer);
          const toEliminate = wrongOptions.slice(0, 2); // Remove 2 wrong answers
          setPowerEffects(prev => ({ ...prev, eliminatedOptions: toEliminate }));
          setShowPowerResult('fifty_fifty');
          setTimeout(() => setShowPowerResult(null), 2000);
        }
        break;

      case 'hint':
        const hint = generateHint(currentQuestion);
        setPowerEffects(prev => ({ ...prev, hintText: hint }));
        setShowPowerResult('hint');
        setCurrentQuestionHints(prev => [...prev, hint]);
        break;

      case 'check':
        const checkResult = isWritingQuestion 
          ? `Je antwoord heeft ${writtenAnswer.trim().split(/\s+/).length} woorden. ${writtenAnswer.length > 50 ? 'Goed uitgebreid!' : 'Probeer meer detail toe te voegen.'}`
          : selectedAnswer === currentQuestion.correctAnswer ? 'Je bent op de goede weg! ✅' : 'Overweeg een ander antwoord 🤔';
        setPowerEffects(prev => ({ ...prev, checkResult }));
        setShowPowerResult('check');
        break;

      case 'clarify':
        const clarification = generateClarification(currentQuestion);
        setPowerEffects(prev => ({ ...prev, clarificationText: clarification }));
        setShowPowerResult('clarify');
        break;
    }
  };

  // 💡 Generate hint based on question and feedback mode
  const generateHint = (question: QuizQuestion): string => {
    const questionId = question.id || `q${currentQuestionIndex}`;
    
    // Check for custom manual feedback first
    if ((feedbackMode === 'manual' || feedbackMode === 'hybrid') && customFeedback[questionId]?.hints) {
      const customHints = customFeedback[questionId].hints!;
      return customHints[Math.floor(Math.random() * customHints.length)];
    }
    
    // Fallback to AI-generated hints
    if (feedbackMode === 'ai' || feedbackMode === 'hybrid') {
      if (isWritingQuestion) {
        return `🤖 AI Tip: Denk aan de kernbegrippen uit de lesstof. Start met de definitie en geef daarna voorbeelden.`;
      } else {
        const correctAnswer = question.correctAnswer || '';
        const firstWord = correctAnswer.split(' ')[0];
        return `🤖 AI Hint: Het antwoord begint met "${firstWord.charAt(0)}..." en heeft ${correctAnswer.length > 20 ? 'veel' : 'weinig'} tekst.`;
      }
    }
    
    return `Geen hint beschikbaar voor deze vraag.`;
  };

  // 🔍 Generate clarification based on feedback mode
  const generateClarification = (question: QuizQuestion): string => {
    const questionId = question.id || `q${currentQuestionIndex}`;
    
    // Check for custom manual clarification first
    if ((feedbackMode === 'manual' || feedbackMode === 'hybrid') && customFeedback[questionId]) {
      return `👨‍🏫 Docent: Focus op de kernconcepten die we hebben behandeld. Let op de details in de vraagstelling.`;
    }
    
    // Fallback to AI-generated clarification
    return `🤖 AI: Deze vraag test je ${levelInfo[level as keyof typeof levelInfo]?.name.toLowerCase()} vaardigheden. Focus op ${isWritingQuestion ? 'een uitgebreide uitleg' : 'de meest exacte optie'}.`;
  };

  // 📝 Get feedback for answers based on mode
  const getFeedbackForAnswer = (question: QuizQuestion, isCorrect: boolean): string => {
    const questionId = question.id || `q${currentQuestionIndex}`;
    
    // Manual feedback mode
    if ((feedbackMode === 'manual' || feedbackMode === 'hybrid') && customFeedback[questionId]) {
      const customFeedbackData = customFeedback[questionId];
      return isCorrect ? customFeedbackData.correctFeedback : customFeedbackData.incorrectFeedback;
    }
    
    // AI feedback mode (default)
    if (isWritingQuestion) {
      return isCorrect 
        ? `🤖 Uitstekend! Je antwoord toont goed begrip van het onderwerp.`
        : `🤖 Je antwoord kan uitgebreider. Kijk naar het modelantwoord voor inspiratie.`;
    } else {
      return question.explanation || (isCorrect 
        ? `🤖 Correct! Dit was inderdaad het juiste antwoord.`
        : `🤖 Niet correct. Kijk naar de uitleg om te begrijpen waarom.`);
    }
  };

  // 📖 Get model answer based on mode
  const getModelAnswer = (question: QuizQuestion): string | null => {
    const questionId = question.id || `q${currentQuestionIndex}`;
    
    // Manual feedback mode with custom model answer
    if ((feedbackMode === 'manual' || feedbackMode === 'hybrid') && customFeedback[questionId]?.modelAnswer) {
      return customFeedback[questionId].modelAnswer!;
    }
    
    // AI-generated model answer
    return question.idealAnswer || null;
  };

  // 📊 Record detailed answer data
  const recordAnswer = (answerData: any) => {
    const answerRecord = {
      questionIndex: currentQuestionIndex,
      questionId: currentQuestion.id || `q${currentQuestionIndex}`,
      questionType: currentQuestion.questionType || (isWritingQuestion ? 'writing' : 'multiple_choice'),
      questionText: currentQuestion.question,
      
      // Answer details
      selectedAnswer: answerData.selectedAnswer,
      writtenAnswer: answerData.writtenAnswer,
      correctAnswer: currentQuestion.correctAnswer || currentQuestion.idealAnswer,
      isCorrect: answerData.isCorrect,
      
      // Timing
      timeSpent: questionTimeSpent,
      startTime: questionStartTime.toISOString(),
      answerTime: new Date().toISOString(),
      
      // Powers & Feedback  
      powersUsed: usedPowers.filter(power => 
        // Only include powers used on this question
        powerEffects.eliminatedOptions.length > 0 || 
        powerEffects.hintText || 
        powerEffects.checkResult || 
        powerEffects.clarificationText
      ),
      feedbackReceived: currentFeedback,
      hintsUsed: currentQuestionHints,
      
      // Scoring
      pointsEarned: answerData.pointsEarned || 0,
      maxPoints: currentQuestion.points || (isWritingQuestion ? 20 : 15),
      difficultyLevel: level,
      scorePercentage: answerData.scorePercentage,
      
      // Attempts & Changes
      attemptNumber: 1, // For now, always 1 (no retries within same question)
      answerChanges: answerChangeCount,
      finalAnswer: true
    };

    setAnswerRecords(prev => [...prev, answerRecord]);
    
    // Debug logging in development
    if (process.env.NODE_ENV === 'development') {
      console.log('📊 Answer Recorded:', answerRecord);
    }
  };
  
  // ➡️ Next question
  const handleNext = () => {
    if (currentQuestionIndex < totalQuestions - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
      // 🔊 Subtiele navigatie feedback
      playCardFlip();
      resetForNext();
            } else {
          // Quiz complete
          setIsQuizComplete(true);
          // 🔊 Completion sound (victory/failure)
          const passedNow = finalScore >= 80;
          if (passedNow) playVictory(); else playFailure();

          // Call completion callback with detailed tracking data
          if (onComplete) {
            // 📊 Enhanced answer tracking - use real recorded data
            const enhancedAnswerData = {
              answers: answerRecords,
              summary: {
                totalQuestions: totalQuestions,
                correctCount: derivedCorrectCount,
                finalScore: finalScore,
                totalTimeSpent: timeSpent,
                powerUsageStats: {
                  totalPowersUsed: usedPowers.length,
                  powerBreakdown: usedPowers.reduce((acc, power) => {
                    acc[power] = (acc[power] || 0) + 1;
                    return acc;
                  }, {} as Record<string, number>)
                },
                averageTimePerQuestion: Math.round(timeSpent / totalQuestions),
                difficultyLevel: level,
                 questionTypeBreakdown: {
                   multipleChoice: answerRecords.filter(a => a.questionType === 'multiple_choice').length,
                   writing: answerRecords.filter(a => a.questionType === 'writing').length
                 },
                 statuses: questionStatuses
              }
            };
            
            onComplete(level, variant, finalScore, enhancedAnswerData);
          }
        }
      };

      // 🔄 Reset for next question
      const resetForNext = () => {
        setSelectedAnswer(null);
        setWrittenAnswer('');
        setShowFeedback(false);
        setIsCorrect(false);
        setShowPowerResult(null);
        // Reset power effects for new question
        setPowerEffects({
          eliminatedOptions: [],
          hintText: '',
          checkResult: '',
          clarificationText: ''
        });
        // Question-specific tracking will reset via useEffect
        // Update persisted position as we move forward
        try {
          const key = `quizPos_${level}_${variant}`;
          localStorage.setItem(key, String(currentQuestionIndex + 1));
        } catch {}
      };

      // 🔄 Reset quiz (variant) helemaal
      const handleResetQuiz = () => {
        try {
          localStorage.removeItem(`quizPos_${level}_${variant}`);
          localStorage.removeItem(`quizStatus_${level}_${variant}`);
        } catch {}

        setCurrentQuestionIndex(0);
        setQuestionStatuses(Array.from({ length: totalQuestions }, () => 'unanswered'));
        setSelectedAnswersByIndex(Array.from({ length: totalQuestions }, () => null));
        setSelectedAnswer(null);
        setWrittenAnswer('');
        setShowFeedback(false);
        setIsCorrect(false);
        setScore(0);
        setCorrectCount(0);
        setIsQuizComplete(false);
        setTimeSpent(0);
        setAnswerRecords([]);
        setUsedPowers([]);
        setAvailablePowers({ fifty_fifty: true, hint: true, check: true, clarify: true });
        setPowerEffects({ eliminatedOptions: [], hintText: '', checkResult: '', clarificationText: '' });
        setShowPowerResult(null);
        setCurrentQuestionHints([]);
        setCurrentFeedback('');
      };
  
  // 🔄 Format time display
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };
  
  // ❌ Handle case where no questions available
  if (!questions || questions.length === 0) {
    return (
      <div className="quiz-engine p-8 text-center">
        <div className="mb-4" style={{ color: textColor }}>
          <XCircle className="w-16 h-16 mx-auto mb-4 text-red-500" />
          <h2 className="text-2xl font-bold mb-2">Geen vragen beschikbaar</h2>
          <p className="text-lg">Level {level} - Variant {variant} heeft geen gegenereerde vragen.</p>
        </div>
        
        <button
          onClick={onReturnToGrid}
          className="px-6 py-3 rounded-lg text-white font-medium flex items-center gap-2 mx-auto"
          style={{ backgroundColor: primaryColor }}
        >
          <ArrowLeft className="w-4 h-4" />
          Naar quizoverzicht
        </button>
      </div>
    );
  }
  
  // 🏆 Quiz completion screen
  if (isQuizComplete) {
    const isPassed = finalScore >= 80;
    
    return (
      <motion.div 
        className="quiz-complete p-8 text-center max-w-2xl mx-auto"
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
      >
        <div className="mb-6">
          {isPassed ? (
            <CheckCircle className="w-20 h-20 mx-auto mb-4 text-green-500" />
          ) : (
            <XCircle className="w-20 h-20 mx-auto mb-4 text-red-500" />
          )}
          
          <h2 className="text-3xl font-bold mb-2" style={{ color: textColor }}>
            {isPassed ? '🎉 Level Voltooid!' : '💪 Probeer Opnieuw'}
          </h2>
          
          <p className="text-xl mb-4" style={{ color: textColor }}>
            Score: {finalScore}% ({derivedCorrectCount}/{totalQuestions})
          </p>
        </div>
        
        {/* Stats verwijderd op verzoek */}
        
        {/* Result message */}
        <div className="mb-6 p-4 rounded-lg" style={{ 
          backgroundColor: isPassed ? 'rgba(34, 197, 94, 0.1)' : 'rgba(239, 68, 68, 0.1)',
          border: `1px solid ${isPassed ? '#22c55e' : '#ef4444'}40`
        }}>
          <p style={{ color: textColor }}>
            {isPassed 
              ? (
                  level === 6 && variant === 'B'
                    ? 'Ongelooflijk! Je hebt alle quizzes uitgespeeld. Je bent een geweldenaar – wat een prestatie!'
                    : 'Fantastisch! Je hebt dit level afgerond. Daag jezelf uit en ga door met de volgende, moeilijkere quiz.'
                )
              : `Je hebt ${finalScore}% behaald. Je hebt minimaal 80% nodig om door te gaan. Probeer het opnieuw!`
            }
          </p>
        </div>
        
        {/* Action buttons */}
        <div className="flex gap-4 justify-center">
          <button
            onClick={onReturnToGrid}
            className="px-6 py-3 rounded-lg text-white font-medium flex items-center gap-2"
            style={{ backgroundColor: primaryColor }}
          >
            <ArrowLeft className="w-4 h-4" />
            Naar quizoverzicht
          </button>
          
          {!isPassed && (
            <button
              onClick={() => {
                // Reset quiz state
                setCurrentQuestionIndex(0);
                setSelectedAnswer(null);
                setShowFeedback(false);
                setIsCorrect(false);
                setScore(0);
                setCorrectCount(0);
                setIsQuizComplete(false);
                setTimeSpent(0);
              }}
              className="px-6 py-3 rounded-lg border-2 font-medium flex items-center gap-2"
              style={{ 
                borderColor: primaryColor,
                color: primaryColor,
                backgroundColor: 'transparent'
              }}
            >
              <RotateCcw className="w-4 h-4" />
              Opnieuw Proberen
            </button>
          )}
        </div>
      </motion.div>
    );
  }
  
  // 📝 Main quiz interface
  return (
    <div className="quiz-engine max-w-4xl mx-auto p-6" ref={topRef}>
      {/* Bovenste header/progressblok verwijderd (we gebruiken nu alleen de onderste navigatie). */}
      
      {/* Compacte quiz-titel boven de navigator */}
      <div className="mb-2 flex justify-center">
        <div
          className="px-4 py-1 rounded-full border-2 text-sm font-bold shadow-sm"
          style={{ borderColor: ui.borderStrong, backgroundColor: ui.card, color: ui.text, boxShadow: `0 2px 8px ${toRgba(textColor as string, 0.18)}` }}
        >
          Quiz {level}{variant}
        </div>
      </div>

      {/* Vraag navigator (1..N) */}
      <div className="mb-6 flex flex-wrap items-center gap-2 justify-between">
        {/* Linkerknop naar overzicht */}
        <motion.button
          className="px-3 h-8 rounded-full border-2 text-xs font-semibold shadow-sm"
          style={{ borderColor: ui.borderStrong, backgroundColor: ui.card, color: ui.text, boxShadow: `0 2px 10px ${toRgba(textColor as string, 0.16)}` }}
          onClick={onReturnToGrid}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.97 }}
        >
          Terug naar quizoverzicht
        </motion.button>

        {/* Navigator center */}
        <div className="flex flex-wrap gap-2 justify-center flex-1">
        {Array.from({ length: totalQuestions }, (_, i) => {
          const status = questionStatuses[i] || 'unanswered';
          const isCurrent = i === currentQuestionIndex;
          const baseStyle: React.CSSProperties = {
            borderColor: ui.border,
            backgroundColor: ui.card,
            color: ui.text,
          };
          // Gebruik duidelijke groen/rood voor zichtbaarheid
          const green = '#10B981';
          const red = '#EF4444';
          const statusStyle: React.CSSProperties = status === 'correct'
            ? { borderColor: green, backgroundColor: toRgba(green, 0.30), color: ui.text }
            : status === 'incorrect'
              ? { borderColor: red, backgroundColor: toRgba(red, 0.30), color: ui.text }
              : {};
          const currentStyle: React.CSSProperties = isCurrent ? { boxShadow: `0 0 0 3px ${ui.focusRing}`, transform: 'scale(1.14)', zIndex: 1 } : {};
          return (
            <div key={i} className="relative">
              {isCurrent && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-1.5 rounded-lg"
                  style={{
                    border: `3px solid ${ui.text}`,
                    boxShadow: `0 0 0 6px ${toRgba(primaryColor, 0.40)}`,
                    backgroundColor: toRgba(textColor as string, 0.10)
                  }}
                />
              )}
              <motion.button
                aria-current={isCurrent ? 'true' : undefined}
                className="w-8 h-8 rounded-full border-2 text-sm font-semibold flex items-center justify-center shadow-sm"
                style={{ ...baseStyle, ...statusStyle, ...currentStyle, borderColor: ui.borderStrong, boxShadow: isCurrent ? `0 4px 16px ${toRgba(textColor as string, 0.22)}` : `0 1px 6px ${toRgba(textColor as string, 0.14)}` }}
                onClick={() => {
                  setCurrentQuestionIndex(i);
                  playCardFlip();
                }}
                whileHover={{ scale: 1.06 }}
                whileTap={{ scale: 0.98 }}
              >
                {i + 1}
              </motion.button>
            </div>
          );
        })}
        </div>
        {/* Reset button rechts */}
        <motion.button
          className="ml-3 px-3 h-8 rounded-full border-2 text-xs font-semibold shadow-sm"
          style={{ borderColor: ui.borderStrong, backgroundColor: ui.card, color: ui.text, boxShadow: `0 2px 10px ${toRgba(textColor as string, 0.16)}` }}
          onClick={() => setShowResetConfirm(true)}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.97 }}
        >
          Reset quiz
        </motion.button>
      </div>

      {/* 🛑 Quiz: feedback mode selector tijdelijk verborgen */}
      
      {/* Question */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentQuestionIndex}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          className="question-container"
        >
          <div className="rounded-xl p-8 mb-6 border-2 shadow-md" style={{ backgroundColor: ui.card, borderColor: ui.borderStrong, boxShadow: `0 6px 24px ${toRgba(textColor as string, 0.18)}` }}>
            {/* top accentbar */}
            <div style={{ height: 3, backgroundColor: primaryColor }} className="rounded-full -mt-8 mb-6" />
            <h3 className="text-xl font-semibold mb-6" style={{ color: ui.text }}>
                          {currentQuestion.question}
                        </h3>

                                                {/* Multiple Choice Questions */}
                        {!isWritingQuestion && currentQuestion.options && (
            <div className="grid gap-3">
                            {currentQuestion.options.map((option, index) => {
                            // Skip eliminated options from 50/50 power
                            if (powerEffects.eliminatedOptions.includes(option)) {
                              return null;
                            }

                            const isSelected = selectedAnswer === option;
                            const isCorrectOption = option === currentQuestion.correctAnswer;

                            let buttonStyle = {} as React.CSSProperties;
                            let buttonClass = "w-full p-4 text-left rounded-lg border-2 transition-all duration-200 font-medium cursor-pointer";

                            if (!showFeedback) {
                              // Normal state
                              buttonClass += isSelected
                                ? ` border-[${primaryColor}]` + " bg-opacity-10"
                                : "";
                              buttonStyle = !isSelected
                                ? { borderColor: ui.borderStrong, backgroundColor: ui.card, color: ui.text, boxShadow: `0 2px 10px ${toRgba(textColor as string, 0.12)}` }
                                : { borderColor: primaryColor, backgroundColor: toRgba(primaryColor, 0.10), color: ui.text, boxShadow: `0 4px 16px ${toRgba(primaryColor, 0.25)}` };
                            } else {
                              // Feedback state
                              const green = '#10B981';
                              const red = '#EF4444';
                              if (isCorrectOption) {
                                // Toon correct antwoord groen, behoud tekstkleur voor leesbaarheid
                                buttonStyle = { borderColor: green, backgroundColor: toRgba(green, 0.22), color: ui.text };
                              } else if (isSelected && !isCorrectOption) {
                                // Gekozen maar fout: rood, behoud tekstkleur
                                buttonStyle = { borderColor: red, backgroundColor: toRgba(red, 0.22), color: ui.text };
                              } else {
                                // Overige opties neutraal gedempt
                                buttonStyle = { borderColor: ui.border, backgroundColor: ui.cardHover, color: ui.textMuted };
                              }
                            }

                                  // Hover animations (premium feel) alleen als nog niet beantwoord
                              const answered = questionStatuses[currentQuestionIndex] !== 'unanswered';
                              const hoverAnim = (!showFeedback && !answered)
                                ? { whileHover: { scale: 1.01, y: -2, backgroundColor: ui.cardHover, borderColor: toRgba(textColor as string, 0.24), boxShadow: `0 8px 22px ${toRgba(textColor as string, 0.22)}` }, whileTap: { scale: 0.99 } }
                                : {};

                              // Disable clicks voor reeds beantwoorde huidige vraag
                              const lockAnswered = answered;

                              const inCheckMode = showPowerResult === 'check' && powerEffects.checkResult?.startsWith('Kies');

                              return (
                                <motion.button
                                key={index}
                                  onClick={() => {
                                if (inCheckMode && !usedPowers.includes('check')) {
                                      const isOk = option === currentQuestion.correctAnswer;
                                      setPowerEffects(prev => ({ ...prev, checkResult: isOk ? '✅ Dit antwoord is correct.' : '❌ Dit antwoord is niet correct.' }));
                                      // 🔊 Audio feedback for check result
                                      if (isOk) playSuccess(); else playError();
                                      // markeer check gebruikt
                                      setUsedPowers(prev => [...prev, 'check']);
                                      // laat het resultaat zichtbaar staan
                                      return;
                                    }
                                    handleAnswerSelect(option);
                                  }}
                                className={buttonClass}
                                style={buttonStyle}
                                  disabled={showFeedback || lockAnswered}
                                  {...hoverAnim}
                              >
                                <div className="flex items-center justify-between">
                                  <span>{option}</span>
                                   {showFeedback && isCorrectOption && (
                                    <CheckCircle className="w-5 h-5" style={{ color: primaryColor }} />
                                  )}
                                   {showFeedback && isSelected && !isCorrectOption && (
                                    <XCircle className="w-5 h-5" style={{ color: ui.textMuted }} />
                                  )}
                                </div>
                                </motion.button>
                            );
                          })}
                          </div>
                        )}

                        {/* Writing Questions */}
                        {isWritingQuestion && (
                          <div className="space-y-4">
                            <div>
                              <label className="block text-sm font-medium mb-2" style={{ color: ui.text }}>
                                Jouw antwoord:
                              </label>
                              <textarea
                                value={writtenAnswer}
                                onChange={(e) => setWrittenAnswer(e.target.value)}
                                placeholder="Type hier je uitgebreide antwoord..."
                                className="w-full p-4 border-2 rounded-lg focus:outline-none resize-none"
                                rows={6}
                                disabled={showFeedback}
                                style={{
                                  minHeight: '120px',
                                  fontSize: '16px',
                                  lineHeight: '1.5',
                                  borderColor: ui.border,
                                  backgroundColor: ui.card,
                                  color: ui.text,
                                  outline: `3px solid transparent`
                                }}
                              />
                              <div className="text-sm mt-2" style={{ color: ui.textMuted }}>
                                Woorden: {writtenAnswer.trim().split(/\s+/).filter(w => w.length > 0).length}
                                {!showFeedback && ' • Minimaal 10 woorden aanbevolen'}
                              </div>
                            </div>

                            {!showFeedback && (
                              <button
                                onClick={handleWrittenSubmit}
                                disabled={!writtenAnswer.trim() || writtenAnswer.trim().split(/\s+/).length < 3}
                                className="px-6 py-3 rounded-lg text-white font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                                style={{ 
                                  backgroundColor: writtenAnswer.trim().split(/\s+/).length >= 3 ? primaryColor : '#9CA3AF'
                                }}
                              >
                                Antwoord Indienen
                              </button>
                            )}
                          </div>
                        )}
          </div>

          {/* ⚡ Special Powers Panel (Multiple Choice: 50/50 + Check) */}
          {!showFeedback && !isWritingQuestion && (
            <div className="rounded-xl p-5 mb-6 border-2 shadow-md"
                 style={{ backgroundColor: ui.panel, borderColor: ui.borderStrong, boxShadow: `0 6px 24px ${toRgba(textColor as string, 0.18)}` }}>
              <div className="flex items-center justify-start mb-4">
                <h4 className="text-base font-extrabold" style={{ color: ui.text }}>
                  ⚡ Special Powers <span className="text-sm font-normal" style={{ color: ui.textMuted }}>(1x per quiz)</span>
                </h4>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {/* 50/50 Power */}
                 <button
                  onClick={() => usePower('fifty_fifty')}
                  disabled={usedPowers.includes('fifty_fifty')}
                   className={`p-4 rounded-lg border-2 transition-all duration-200 text-sm font-semibold shadow-sm ${
                    usedPowers.includes('fifty_fifty')
                      ? 'cursor-not-allowed'
                      : ''
                  }`}
                  style={{
                    borderColor: usedPowers.includes('fifty_fifty') ? ui.borderStrong : ui.text,
                    backgroundColor: usedPowers.includes('fifty_fifty') ? ui.card : toRgba(textColor as string,0.10),
                    color: ui.text
                  }}
                >
                  <div className="text-lg mb-1">🎯 50/50</div>
                  <div className="text-xs" style={{ color: ui.textMuted }}>Verwijder 2 foute opties</div>
                </button>

                {/* Check Power */}
                 <button
                  onClick={() => {
                    // actieve check-modus: vraag om een optie te kiezen
                    setShowPowerResult('check');
                    setPowerEffects(prev => ({ ...prev, checkResult: 'Kies één antwoord om te checken…' }));
                  }}
                  disabled={usedPowers.includes('check')}
                   className={`p-4 rounded-lg border-2 transition-all duration-200 text-sm font-semibold shadow-sm ${
                    usedPowers.includes('check') ? 'cursor-not-allowed' : ''
                  }`}
                  style={{
                    borderColor: usedPowers.includes('check') ? ui.borderStrong : ui.text,
                    backgroundColor: usedPowers.includes('check') ? ui.card : toRgba(textColor as string,0.10),
                    color: ui.text
                  }}
                >
                  <div className="text-lg mb-1">✅ Check</div>
                  <div className="text-xs" style={{ color: ui.textMuted }}>Controleer 1 gekozen antwoord</div>
                </button>
              </div>
            </div>
          )}

          {/* ⚡ Power Results Display */}
          <AnimatePresence>
            {showPowerResult && (
              <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="mb-6"
              >
                {showPowerResult === 'fifty_fifty' && (
                  <div className="bg-orange-100 border border-orange-300 rounded-lg p-4">
                    <div className="flex items-center gap-2 text-orange-800">
                      <span className="text-xl">🎯</span>
                      <span className="font-semibold">50/50 Gebruikt!</span>
                    </div>
                    <p className="text-orange-700 text-sm mt-1">
                      2 foute antwoorden zijn weggehaald. Kies uit de overgebleven opties!
                    </p>
                  </div>
                )}

                {showPowerResult === 'hint' && powerEffects.hintText && (
                  <div className="bg-blue-100 border border-blue-300 rounded-lg p-4">
                    <div className="flex items-center gap-2 text-blue-800 mb-2">
                      <span className="text-xl">💡</span>
                      <span className="font-semibold">Hint</span>
                    </div>
                    <p className="text-blue-700 text-sm">{powerEffects.hintText}</p>
                  </div>
                )}

                {showPowerResult === 'check' && powerEffects.checkResult && (
                  <div className="bg-green-100 border border-green-300 rounded-lg p-4">
                    <div className="flex items-center gap-2 text-green-800 mb-2">
                      <span className="text-xl">✅</span>
                      <span className="font-semibold">Check Resultaat</span>
                    </div>
                    <p className="text-green-700 text-sm">{powerEffects.checkResult}</p>
                  </div>
                )}

                {showPowerResult === 'clarify' && powerEffects.clarificationText && (
                  <div className="bg-purple-100 border border-purple-300 rounded-lg p-4">
                    <div className="flex items-center gap-2 text-purple-800 mb-2">
                      <span className="text-xl">🔍</span>
                      <span className="font-semibold">Verduidelijking</span>
                    </div>
                    <p className="text-purple-700 text-sm">{powerEffects.clarificationText}</p>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
          
          {/* Feedback */}
          <AnimatePresence>
            {showFeedback && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className={`rounded-xl p-6 mb-6 ${
                  isCorrect ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'
                }`}
              >
                <div className="flex items-start gap-3">
                  {isCorrect ? (
                    <CheckCircle className="w-6 h-6 text-green-600 mt-0.5" />
                  ) : (
                    <XCircle className="w-6 h-6 text-red-600 mt-0.5" />
                  )}
                  
                                                <div>
                                <h4 className={`font-semibold mb-2 ${
                                  isCorrect ? 'text-green-900' : 'text-red-900'
                                }`}>
                                  {isCorrect ? '✅ Correct!' : '❌ Incorrect'}
                                </h4>

                                {/* 🤖 Dual Feedback System */}
                                <div className="space-y-3">
                                  {/* Primary Feedback */}
                                  <div className={`p-4 rounded-lg ${isCorrect ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}>
                                    <p className={isCorrect ? 'text-green-800' : 'text-red-800'}>
                                      {getFeedbackForAnswer(currentQuestion, isCorrect)}
                                    </p>
                                  </div>

                                  {/* Model Answer for Writing Questions */}
                                  {isWritingQuestion && getModelAnswer(currentQuestion) && (
                                    <div className="bg-blue-50 border border-blue-200 p-4 rounded-lg">
                                      <div className="flex items-center gap-2 mb-2">
                                        <h5 className="font-medium text-gray-900">
                                          {feedbackMode === 'manual' ? '👨‍🏫 Docentantwoord:' : '🤖 AI Modelantwoord:'}
                                        </h5>
                                        <span className="text-xs px-2 py-1 bg-blue-100 text-blue-700 rounded-full">
                                          {feedbackMode === 'manual' ? 'Handmatig' : feedbackMode === 'hybrid' ? 'Hybride' : 'AI'}
                                        </span>
                                      </div>
                                      <p className="text-gray-800 text-sm leading-relaxed">
                                        {getModelAnswer(currentQuestion)}
                                      </p>
                                    </div>
                                  )}

                                  {/* Improvement Tips (AI mode only or when no custom feedback) */}
                                  {!isCorrect && feedbackMode === 'ai' && isWritingQuestion && (
                                    <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-lg">
                                      <h5 className="font-medium text-yellow-900 mb-2">🤖 AI Tips voor verbetering:</h5>
                                      <ul className="text-yellow-800 text-sm space-y-1">
                                        <li>• Zorg voor meer uitgebreide uitleg (minimaal 20 woorden)</li>
                                        <li>• Gebruik specifieke begrippen uit de lesstof</li>
                                        <li>• Geef concrete voorbeelden indien mogelijk</li>
                                      </ul>
                                    </div>
                                  )}

                                  {/* Feedback Mode Indicator */}
                                  <div className="text-xs text-gray-500 text-center">
                                    Feedback modus: {
                                      feedbackMode === 'ai' ? '🤖 Automatische AI feedback' :
                                      feedbackMode === 'manual' ? '👨‍🏫 Handmatige docentfeedback' :
                                      '🔄 Hybride AI + Docent feedback'
                                    }
                                  </div>
                                </div>
                              </div>
                </div>
                
                <div className="mt-4 flex justify-end">
                  <button
                    onClick={handleNext}
                    className="px-6 py-2 rounded-lg text-white font-medium flex items-center gap-2"
                    style={{ backgroundColor: primaryColor }}
                  >
                    {currentQuestionIndex < totalQuestions - 1 ? (
                      <>
                        Volgende Vraag
                        <ArrowRight className="w-4 h-4" />
                      </>
                    ) : (
                      'Quiz Voltooien'
                    )}
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </AnimatePresence>

      {/* Reset Confirmation Modal */}
      <AnimatePresence>
        {showResetConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center backdrop-blur-sm"
            style={{ backgroundColor: (String(textColor).toLowerCase() === 'white') ? 'rgba(0,0,0,0.6)' : 'rgba(255,255,255,0.6)' }}
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{ scale: 0.95, y: 10, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.95, y: 10, opacity: 0 }}
              className="w-full max-w-md rounded-2xl p-6 border-2 shadow-2xl"
              style={{ backgroundColor: ui.card, borderColor: primaryColor, boxShadow: `0 24px 72px ${String(textColor).toLowerCase() === 'white' ? 'rgba(0,0,0,0.45)' : 'rgba(0,0,0,0.25)'}` }}
            >
              <h3 className="text-lg font-bold mb-2" style={{ color: ui.text }}>Quiz resetten?</h3>
              <p className="text-sm mb-5" style={{ color: ui.textMuted }}>
                Je voortgang en antwoorden voor deze variant worden gewist. Weet je zeker dat je opnieuw wilt beginnen?
              </p>
              <div className="flex justify-end gap-3">
                <button
                  className="px-4 py-2 rounded-lg border-2 font-medium"
                  style={{ borderColor: ui.border, backgroundColor: ui.card, color: ui.text }}
                  onClick={() => setShowResetConfirm(false)}
                >
                  Annuleren
                </button>
                <button
                  className="px-4 py-2 rounded-lg text-white font-medium"
                  style={{ backgroundColor: primaryColor }}
                  onClick={() => { setShowResetConfirm(false); playStart(); handleResetQuiz(); }}
                >
                  Ja, resetten
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}