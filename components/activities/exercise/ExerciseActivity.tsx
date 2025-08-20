'use client';

import React, { useState } from 'react';
import type { ExerciseActivityProps } from '../shared/types';

// Exercise Activity Component
export default function ExerciseActivity({ 
  activity, 
  primaryColor = '#7C3AED', 
  secondaryColor = '#4F46E5',
  textColor = 'white'
}: ExerciseActivityProps) {
  const [answers, setAnswers] = useState<{ [key: string]: string }>({});
  const [showSolution, setShowSolution] = useState(false);

  const exercises = activity.content.exercises || [];

  const handleAnswerChange = (exerciseId: string, value: string) => {
    setAnswers(prev => ({
      ...prev,
      [exerciseId]: value
    }));
  };

  return (
    <div className="space-y-6">
      {exercises.map((exercise: unknown, index: number) => {
        const exerciseItem = exercise as { id: string; question: string; solution?: string };
        
        return (
          <div key={index} className="border border-purple-200 rounded-lg p-6">
            <h4 className="font-semibold text-purple-900 mb-3">
              Opgave {index + 1}: {exerciseItem.question}
            </h4>
            
            <textarea
              value={answers[exerciseItem.id] || ''}
              onChange={(e) => handleAnswerChange(exerciseItem.id, e.target.value)}
              placeholder="Type je antwoord hier..."
              className="w-full p-3 border border-purple-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              rows={4}
            />

            {showSolution && exerciseItem.solution && (
              <div className="mt-4 p-4 bg-green-50 rounded-lg">
                <h5 className="font-medium text-green-800 mb-2">Voorbeeldantwoord:</h5>
                <p className="text-green-700">{exerciseItem.solution}</p>
              </div>
            )}
          </div>
        );
      })}

      <div className="text-center">
        <button
          onClick={() => setShowSolution(!showSolution)}
          className="bg-purple-600 text-white px-6 py-3 rounded-lg hover:bg-purple-700 transition-colors"
        >
          {showSolution ? 'Verberg oplossingen' : 'Toon oplossingen'}
        </button>
      </div>
    </div>
  );
} 