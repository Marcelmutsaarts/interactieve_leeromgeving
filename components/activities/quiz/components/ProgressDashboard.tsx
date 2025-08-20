'use client';

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { QuizGridProgress, QuizGridContent } from '../../../../types/builder';

interface ProgressDashboardProps {
  progress: QuizGridProgress;
  gridContent: QuizGridContent;
  onClose: () => void;
  primaryColor: string;
  textColor: string;
}

// Minimal, safe implementation to unblock builds. Can be enhanced later.
export function ProgressDashboard({ progress, gridContent, onClose, primaryColor, textColor }: ProgressDashboardProps) {
  const completedLevels = Object.values(progress.levels).filter(l => l.completed).length;
  const totalAttempts = Object.values(progress.levels).reduce((sum, l) => sum + l.attempts.length, 0);

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          className="bg-white rounded-xl w-full max-w-xl p-6"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold" style={{ color: primaryColor }}>Voortgangsoverzicht</h2>
            <button onClick={onClose} className="px-3 py-1 rounded-md text-sm" style={{ color: primaryColor }}>Sluiten</button>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-lg border p-4">
              <div className="text-sm text-gray-600">Afgeronde levels</div>
              <div className="text-2xl font-semibold" style={{ color: primaryColor }}>{completedLevels}/6</div>
            </div>
            <div className="rounded-lg border p-4">
              <div className="text-sm text-gray-600">Totaal pogingen</div>
              <div className="text-2xl font-semibold" style={{ color: primaryColor }}>{totalAttempts}</div>
            </div>
          </div>

          <div className="mt-6 text-sm text-gray-700">
            <div><span className="font-medium">Onderwerp:</span> {gridContent.subject || 'Onbekend'}</div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}



