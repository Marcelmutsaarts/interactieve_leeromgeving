'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ChevronRight, RotateCcw } from 'lucide-react';
import { getUIColors } from '../../../lib/color-utils';
import type { QuizActivityProps } from '../shared/types';

// Quiz Activity Component
export default function QuizActivity({ 
  activity, 
  primaryColor = '#7C3AED', 
  secondaryColor = '#4F46E5',
  textColor = 'white',
  onComplete
}: QuizActivityProps) {
  // 🎨 Get UI colors for custom color support
  const uiColors = getUIColors(textColor);
  
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<{ [key: number]: number }>({});
  const [showResults, setShowResults] = useState(false);

  const questions = activity.content.questions || [];
  const question = questions[currentQuestion];

  const handleAnswerSelect = (answerIndex: number) => {
    setSelectedAnswers(prev => ({
      ...prev,
      [currentQuestion]: answerIndex
    }));
  };

  const goToNextQuestion = () => {
    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
    } else {
      setShowResults(true);
    }
  };

  const calculateScore = () => {
    let correct = 0;
    questions.forEach((q: unknown, index: number) => {
      const question = q as { correctAnswer: number };
      if (selectedAnswers[index] === question.correctAnswer) {
        correct++;
      }
    });
    return correct;
  };

  // Call onComplete when quiz results are shown
  useEffect(() => {
    if (showResults && onComplete) {
      const score = calculateScore();
      const percentage = Math.round((score / questions.length) * 100);
      onComplete(percentage);
    }
  }, [showResults, onComplete, selectedAnswers, questions.length]);

  if (showResults) {
    const score = calculateScore();
    const percentage = Math.round((score / questions.length) * 100);
    
    return (
      <motion.div 
        className="text-center"
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.6 }}
      >
        <motion.div 
          className="text-8xl mb-6"
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
        >
          {percentage >= 80 ? '🎉' : percentage >= 60 ? '👍' : '💪'}
        </motion.div>
        <h3 className="text-3xl font-bold text-gray-900 mb-3">Quiz voltooid!</h3>
        <div 
          className="inline-block px-6 py-3 rounded-2xl mb-6 border"
          style={{ 
            backgroundColor: primaryColor + '10',
            borderColor: primaryColor + '20',
            color: primaryColor
          }}
        >
          <span className="text-2xl font-bold">
            {score}/{questions.length} correct ({percentage}%)
          </span>
        </div>
        <p className="text-xl text-gray-700 mb-8 max-w-2xl mx-auto">
          {percentage >= 80 
            ? 'Uitstekend werk! Je beheerst de stof goed.' 
            : percentage >= 60 
            ? 'Goed gedaan! Er is nog ruimte voor verbetering.'
            : 'Probeer het nog eens! De oefening baart kunst.'
          }
        </p>
        <motion.button
          onClick={() => {
            setCurrentQuestion(0);
            setSelectedAnswers({});
            setShowResults(false);
          }}
          className="px-8 py-4 rounded-2xl font-semibold text-lg transition-all duration-300 shadow-lg hover:shadow-xl"
          style={{
            background: `linear-gradient(135deg, ${primaryColor}, ${secondaryColor})`,
            color: uiColors.text
          }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.98 }}
        >
          <div className="flex items-center gap-3">
            <RotateCcw className="w-5 h-5" />
            Opnieuw proberen
          </div>
        </motion.button>
      </motion.div>
    );
  }

  if (!question) {
    return (
      <div className="text-center py-8" style={{ color: primaryColor }}>
        Geen vragen beschikbaar.
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <div className="mb-8">
        <div className="flex justify-between items-center mb-6">
          <span 
            className="text-sm font-medium px-3 py-1 rounded-full"
            style={{ 
              backgroundColor: primaryColor + '15',
              color: primaryColor
            }}
          >
            Vraag {currentQuestion + 1} van {questions.length}
          </span>
          <div className="flex-1 mx-6">
            <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
              <motion.div 
                className="h-3 rounded-full transition-all duration-500"
                style={{ 
                  background: `linear-gradient(90deg, ${primaryColor}, ${secondaryColor})`,
                  width: `${((currentQuestion + 1) / questions.length) * 100}%`
                }}
                initial={{ width: 0 }}
                animate={{ width: `${((currentQuestion + 1) / questions.length) * 100}%` }}
              />
            </div>
          </div>
        </div>
        
        <motion.h3 
          className="text-2xl lg:text-3xl font-bold text-gray-900 mb-6 leading-tight"
          key={currentQuestion}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4 }}
        >
          {question.question}
        </motion.h3>
      </div>

      <div className="space-y-4 mb-8">
        {question.options?.map((option: string, index: number) => {
          const isSelected = selectedAnswers[currentQuestion] === index;
          
          return (
            <motion.button
              key={index}
              onClick={() => handleAnswerSelect(index)}
              className="w-full p-6 text-left rounded-2xl border-2 transition-all duration-300 hover:shadow-lg"
              style={{
                borderColor: isSelected ? primaryColor : '#E5E7EB',
                backgroundColor: isSelected ? primaryColor + '08' : 'white'
              }}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1, duration: 0.4 }}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <div className="flex items-center gap-4">
                <div 
                  className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-white"
                  style={{ 
                    backgroundColor: isSelected ? primaryColor : '#9CA3AF'
                  }}
                >
                  {String.fromCharCode(65 + index)}
                </div>
                <span className="text-lg text-gray-800 font-medium">
                  {option}
                </span>
              </div>
            </motion.button>
          );
        })}
      </div>

      <motion.div
        className="text-center"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
      >
        <motion.button
          onClick={goToNextQuestion}
          disabled={selectedAnswers[currentQuestion] === undefined}
          className="px-8 py-4 rounded-2xl font-semibold text-lg transition-all duration-300 shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
          style={{
            background: selectedAnswers[currentQuestion] !== undefined 
              ? `linear-gradient(135deg, ${primaryColor}, ${secondaryColor})`
              : '#E5E7EB',
            color: selectedAnswers[currentQuestion] !== undefined ? 'white' : '#9CA3AF'
          }}
          whileHover={selectedAnswers[currentQuestion] !== undefined ? { scale: 1.05 } : {}}
          whileTap={selectedAnswers[currentQuestion] !== undefined ? { scale: 0.98 } : {}}
        >
          <div className="flex items-center gap-3">
            <ChevronRight className="w-5 h-5" />
            {currentQuestion < questions.length - 1 ? 'Volgende vraag' : 'Toon resultaten'}
          </div>
        </motion.button>
      </motion.div>
    </motion.div>
  );
} 