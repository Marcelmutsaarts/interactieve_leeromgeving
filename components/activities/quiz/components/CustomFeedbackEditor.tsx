'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, ChevronUp, Save, Trash2, Eye, CheckCircle, AlertCircle, PlusCircle, X } from 'lucide-react';
import { useQuizCustomFeedback, type CustomQuestionFeedback } from '../hooks/useQuizCustomFeedback';

interface CustomFeedbackEditorProps {
  quizContent: any; // Quiz content with questions
  shareUrl: string;
  activityId?: string;
  primaryColor: string;
  textColor: string;
  onCustomFeedbackChange?: (feedback: any) => void;
  onClose?: () => void;
}

interface QuizQuestion {
  id: string;
  questionType: 'multiple_choice' | 'writing';
  question: string;
  options?: string[];
  correctAnswer?: string;
  explanation?: string;
  idealAnswer?: string;
}

export function CustomFeedbackEditor({
  quizContent,
  shareUrl,
  activityId,
  primaryColor,
  textColor,
  onCustomFeedbackChange,
  onClose
}: CustomFeedbackEditorProps) {
  const {
    customFeedback,
    isLoading,
    updateQuestionFeedback,
    removeQuestionFeedback,
    clearAllFeedback,
    getStats
  } = useQuizCustomFeedback(shareUrl, activityId);

  const [selectedQuestion, setSelectedQuestion] = useState<string | null>(null);
  const [previewMode, setPreviewMode] = useState(false);

  // 📚 Extract all questions from quiz content
  const getAllQuestions = (): QuizQuestion[] => {
    const questions: QuizQuestion[] = [];
    
    if (quizContent?.gridLevels) {
      Object.entries(quizContent.gridLevels).forEach(([levelKey, levelData]: [string, any]) => {
        ['quizA', 'quizB'].forEach(variant => {
          if (levelData[variant]?.questions) {
            levelData[variant].questions.forEach((q: QuizQuestion, index: number) => {
              questions.push({
                ...q,
                id: q.id || `${levelKey}-${variant}-${index}`,
                questionType: q.questionType || (q.options ? 'multiple_choice' : 'writing')
              });
            });
          }
        });
      });
    }
    
    return questions;
  };

  const allQuestions = getAllQuestions();
  const stats = getStats();

  // 📊 Notify parent of changes
  useEffect(() => {
    if (onCustomFeedbackChange) {
      onCustomFeedbackChange(customFeedback);
    }
  }, [customFeedback, onCustomFeedbackChange]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-purple-500 border-t-transparent"></div>
        <span className="ml-3 text-gray-600">Loading custom feedback...</span>
      </div>
    );
  }

  return (
    <div className="custom-feedback-editor bg-white rounded-xl shadow-xl max-w-6xl mx-auto">
      {/* Header */}
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">📝 Custom Feedback Editor</h2>
            <p className="text-gray-600 mt-1">Configure personalized feedback for each quiz question</p>
          </div>
          
          <div className="flex items-center gap-4">
            {/* Statistics */}
            <div className="text-right">
              <div className="text-sm text-gray-500">Progress</div>
              <div className="text-lg font-bold" style={{ color: primaryColor }}>
                {stats.configuredQuestions}/{allQuestions.length} Questions
              </div>
              <div className="text-xs text-gray-400">
                {stats.completionPercentage}% Complete
              </div>
            </div>
            
            {/* Action Buttons */}
            <div className="flex gap-2">
              <button
                onClick={() => setPreviewMode(!previewMode)}
                className={`px-4 py-2 rounded-lg font-semibold text-sm transition-all ${
                  previewMode 
                    ? 'bg-blue-600 text-white' 
                    : 'bg-blue-100 text-blue-600 hover:bg-blue-200'
                }`}
              >
                <Eye className="w-4 h-4 inline mr-2" />
                {previewMode ? 'Exit Preview' : 'Preview'}
              </button>
              
              <button
                onClick={clearAllFeedback}
                className="px-4 py-2 bg-red-100 text-red-600 hover:bg-red-200 rounded-lg font-semibold text-sm transition-all"
              >
                <Trash2 className="w-4 h-4 inline mr-2" />
                Clear All
              </button>
              
              {onClose && (
                <button
                  onClick={onClose}
                  className="px-4 py-2 bg-gray-100 text-gray-600 hover:bg-gray-200 rounded-lg font-semibold text-sm transition-all"
                >
                  <X className="w-4 h-4 inline mr-2" />
                  Close
                </button>
              )}
            </div>
          </div>
        </div>
        
        {/* Progress Bar */}
        <div className="mt-4">
          <div className="w-full bg-gray-200 rounded-full h-2">
            <motion.div
              className="h-2 rounded-full"
              style={{ backgroundColor: primaryColor }}
              initial={{ width: 0 }}
              animate={{ width: `${stats.completionPercentage}%` }}
              transition={{ duration: 0.5 }}
            />
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="p-6">
        {allQuestions.length === 0 ? (
          <div className="text-center py-12">
            <AlertCircle className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-600 mb-2">No Questions Found</h3>
            <p className="text-gray-500">This quiz doesn't contain any questions to configure.</p>
          </div>
        ) : (
          <div className="grid gap-4">
            {allQuestions.map((question, index) => (
              <QuestionFeedbackCard
                key={question.id}
                question={question}
                index={index}
                customFeedback={customFeedback[question.id]}
                isSelected={selectedQuestion === question.id}
                primaryColor={primaryColor}
                onSelect={() => setSelectedQuestion(
                  selectedQuestion === question.id ? null : question.id
                )}
                onUpdate={(updates) => updateQuestionFeedback(question.id, {
                  questionId: question.id,
                  questionText: question.question,
                  ...updates
                })}
                onRemove={() => removeQuestionFeedback(question.id)}
                previewMode={previewMode}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// 📝 Individual Question Feedback Card Component
interface QuestionFeedbackCardProps {
  question: QuizQuestion;
  index: number;
  customFeedback?: CustomQuestionFeedback;
  isSelected: boolean;
  primaryColor: string;
  onSelect: () => void;
  onUpdate: (updates: Partial<CustomQuestionFeedback>) => void;
  onRemove: () => void;
  previewMode: boolean;
}

function QuestionFeedbackCard({
  question,
  index,
  customFeedback,
  isSelected,
  primaryColor,
  onSelect,
  onUpdate,
  onRemove,
  previewMode
}: QuestionFeedbackCardProps) {
  const isConfigured = customFeedback?.isConfigured || false;
  const isWriting = question.questionType === 'writing';

  return (
    <motion.div
      className={`border-2 rounded-lg transition-all ${
        isSelected 
          ? 'border-purple-300 shadow-lg' 
          : isConfigured 
            ? 'border-green-200 bg-green-50' 
            : 'border-gray-200 hover:border-gray-300'
      }`}
      layout
    >
      {/* Question Header */}
      <div 
        className="p-4 cursor-pointer flex items-center justify-between"
        onClick={onSelect}
      >
        <div className="flex items-center gap-3">
          <div 
            className="w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-sm"
            style={{ backgroundColor: primaryColor }}
          >
            {index + 1}
          </div>
          
          <div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-gray-900">
                {question.question.substring(0, 80)}
                {question.question.length > 80 ? '...' : ''}
              </span>
              <span className="text-xs px-2 py-1 rounded-full bg-gray-100 text-gray-600">
                {isWriting ? '✍️ Writing' : '📊 Multiple Choice'}
              </span>
            </div>
            
            {isConfigured && (
              <div className="text-sm text-green-600 mt-1">
                <CheckCircle className="w-4 h-4 inline mr-1" />
                Custom feedback configured
              </div>
            )}
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          {isConfigured && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onRemove();
              }}
              className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
          
          {isSelected ? (
            <ChevronUp className="w-5 h-5 text-gray-400" />
          ) : (
            <ChevronDown className="w-5 h-5 text-gray-400" />
          )}
        </div>
      </div>

      {/* Expanded Editor */}
      <AnimatePresence>
        {isSelected && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="border-t border-gray-200 overflow-hidden"
          >
            <FeedbackEditor
              question={question}
              customFeedback={customFeedback}
              primaryColor={primaryColor}
              onUpdate={onUpdate}
              previewMode={previewMode}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ✏️ Detailed Feedback Editor Component
interface FeedbackEditorProps {
  question: QuizQuestion;
  customFeedback?: CustomQuestionFeedback;
  primaryColor: string;
  onUpdate: (updates: Partial<CustomQuestionFeedback>) => void;
  previewMode: boolean;
}

function FeedbackEditor({
  question,
  customFeedback,
  primaryColor,
  onUpdate,
  previewMode
}: FeedbackEditorProps) {
  const [correctFeedback, setCorrectFeedback] = useState(customFeedback?.correctFeedback || '');
  const [incorrectFeedback, setIncorrectFeedback] = useState(customFeedback?.incorrectFeedback || '');
  const [hints, setHints] = useState<string[]>(customFeedback?.hints || ['']);
  const [modelAnswer, setModelAnswer] = useState(customFeedback?.modelAnswer || '');

  const isWriting = question.questionType === 'writing';

  // Auto-save on changes
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      const updates = {
        correctFeedback,
        incorrectFeedback,
        hints: hints.filter(h => h.trim()),
        ...(isWriting && { modelAnswer })
      };
      
      onUpdate(updates);
    }, 500); // Debounce updates
    
    return () => clearTimeout(timeoutId);
  }, [correctFeedback, incorrectFeedback, hints, modelAnswer, isWriting]); // Removed onUpdate from dependencies

  if (previewMode) {
    return (
      <div className="p-6 bg-gray-50">
        <h4 className="font-semibold text-gray-900 mb-4">📋 Feedback Preview</h4>
        
        <div className="space-y-4">
          <div className="bg-green-50 border border-green-200 p-4 rounded-lg">
            <h5 className="font-medium text-green-800 mb-2">✅ Correct Answer Feedback</h5>
            <p className="text-green-700">{correctFeedback || 'No custom feedback set'}</p>
          </div>
          
          <div className="bg-red-50 border border-red-200 p-4 rounded-lg">
            <h5 className="font-medium text-red-800 mb-2">❌ Incorrect Answer Feedback</h5>
            <p className="text-red-700">{incorrectFeedback || 'No custom feedback set'}</p>
          </div>
          
          {hints.filter(h => h.trim()).length > 0 && (
            <div className="bg-blue-50 border border-blue-200 p-4 rounded-lg">
              <h5 className="font-medium text-blue-800 mb-2">💡 Available Hints</h5>
              <ul className="text-blue-700 space-y-1">
                {hints.filter(h => h.trim()).map((hint, index) => (
                  <li key={index}>• {hint}</li>
                ))}
              </ul>
            </div>
          )}
          
          {isWriting && modelAnswer && (
            <div className="bg-purple-50 border border-purple-200 p-4 rounded-lg">
              <h5 className="font-medium text-purple-800 mb-2">📖 Model Answer</h5>
              <p className="text-purple-700">{modelAnswer}</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Question Display */}
      <div className="bg-gray-50 p-4 rounded-lg">
        <h4 className="font-semibold text-gray-900 mb-2">❓ Question</h4>
        <p className="text-gray-700">{question.question}</p>
        
        {question.options && (
          <div className="mt-3">
            <div className="text-sm font-medium text-gray-600 mb-2">Options:</div>
            <ul className="space-y-1">
              {question.options.map((option, index) => (
                <li 
                  key={index}
                  className={`text-sm p-2 rounded ${
                    option === question.correctAnswer 
                      ? 'bg-green-100 text-green-800 font-medium' 
                      : 'bg-white text-gray-600'
                  }`}
                >
                  {option}
                  {option === question.correctAnswer && ' ✓'}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Feedback Configuration */}
      <div className="grid gap-6">
        {/* Correct Feedback */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            ✅ Correct Answer Feedback
          </label>
          <textarea
            value={correctFeedback}
            onChange={(e) => setCorrectFeedback(e.target.value)}
            placeholder="Enter feedback for correct answers..."
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            rows={3}
          />
        </div>

        {/* Incorrect Feedback */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            ❌ Incorrect Answer Feedback
          </label>
          <textarea
            value={incorrectFeedback}
            onChange={(e) => setIncorrectFeedback(e.target.value)}
            placeholder="Enter feedback for incorrect answers..."
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            rows={3}
          />
        </div>

        {/* Hints */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            💡 Hints (Optional)
          </label>
          {hints.map((hint, index) => (
            <div key={index} className="flex gap-2 mb-2">
              <input
                type="text"
                value={hint}
                onChange={(e) => {
                  const newHints = [...hints];
                  newHints[index] = e.target.value;
                  setHints(newHints);
                }}
                placeholder={`Hint ${index + 1}...`}
                className="flex-1 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
              {hints.length > 1 && (
                <button
                  onClick={() => setHints(hints.filter((_, i) => i !== index))}
                  className="p-3 text-red-500 hover:bg-red-50 rounded-lg"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
          
          <button
            onClick={() => setHints([...hints, ''])}
            className="flex items-center gap-2 px-4 py-2 text-purple-600 hover:bg-purple-50 rounded-lg transition-colors"
          >
            <PlusCircle className="w-4 h-4" />
            Add Hint
          </button>
        </div>

        {/* Model Answer (Writing Questions Only) */}
        {isWriting && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              📖 Model Answer (Optional)
            </label>
            <textarea
              value={modelAnswer}
              onChange={(e) => setModelAnswer(e.target.value)}
              placeholder="Enter an ideal answer for this writing question..."
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              rows={4}
            />
          </div>
        )}
      </div>
    </div>
  );
}