'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Star } from 'lucide-react';
import TheoryContentRenderer from './TheoryContentRenderer';
import type { TheoryContent, GeneratedActivity } from '../../../types/builder';
import { getSmartContainerColors } from '../../../lib/color-utils';
import type { TheoryActivityProps } from '../shared/types';

// Enhanced Theory Activity Component - Supports both legacy and new contentblocks
export default function TheoryActivity({ 
  activity, 
  primaryColor = '#7C3AED', 
  secondaryColor = '#4F46E5',
  textColor = 'white',
  previewMode = false,
  feedbackMode = false,
  onContentBlockFeedback,
  onContentBlockDelete,
  onContentBlockEdit,
  regeneratingBlocks = new Set(),
  deletingBlocks = new Set(),
  onAddCustomSection,
  onComplete
}: TheoryActivityProps) {
  // 🐛 DEBUG: Log incoming color props to trace the stale closure problem
  console.log('🎨 DEBUG TheoryActivity: Incoming color props:', {
    primaryColor,
    secondaryColor,
    textColor,
    activityId: activity?.id,
    timestamp: new Date().toISOString()
  })
  
  // Check if this is the new contentblocks format
  const isNewFormat = activity.content?.blocks && typeof activity.content.blocks === 'object';
  
  // 🐛 DEBUG: Log activity content blocks to check if custom sections are present
  console.log('🎓 TheoryActivity - Activity blocks:', activity.content?.blocks);
  console.log('🎓 TheoryActivity - Block keys:', Object.keys(activity.content?.blocks || {}));
  
  if (isNewFormat) {
    // Use new content blocks renderer with FEEDBACK MODE ENABLED FOR TESTING
    return (
      <div className="max-w-none">
        <TheoryContentRenderer 
          theoryContent={activity.content as TheoryContent}
          primaryColor={primaryColor}
          textColor={textColor}
          feedbackMode={feedbackMode}  // 🗑️ FIX: Use explicit feedbackMode prop instead of previewMode
          onContentBlockFeedback={onContentBlockFeedback}
          onContentBlockDelete={onContentBlockDelete}
          onContentBlockEdit={onContentBlockEdit}
          regeneratingBlocks={regeneratingBlocks}
          deletingBlocks={deletingBlocks}
          outerContainerColors={getSmartContainerColors(primaryColor, 'outer')}
          middleContainerColors={getSmartContainerColors(primaryColor, 'middle')}
          innerContainerColors={getSmartContainerColors(primaryColor, 'inner')}
        />
      </div>
    );
  }
  
  // Legacy format - keep existing rendering
  return (
    <div className="max-w-none">
      <motion.div 
        className="text-gray-700 leading-relaxed space-y-6"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6 }}
      >
        {activity.content.text?.split('\n').map((paragraph: string, index: number) => (
          <motion.p 
            key={index} 
            className="text-lg leading-relaxed"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1, duration: 0.5 }}
          >
            {paragraph}
          </motion.p>
        ))}
        
        {activity.content.keyPoints && (
          <motion.div 
            className="p-8 rounded-2xl mt-8 backdrop-blur-sm border shadow-lg"
            style={{ 
              backgroundColor: primaryColor + '08',
              borderColor: primaryColor + '20'
            }}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.5, duration: 0.6 }}
          >
            <div className="flex items-center gap-3 mb-6">
              <Star className="w-6 h-6" style={{ color: primaryColor }} />
              <h4 className="text-xl font-bold" style={{ color: primaryColor }}>
                Belangrijke punten
              </h4>
            </div>
            <ul className="space-y-4">
              {activity.content.keyPoints.map((point: string, index: number) => (
                <motion.li 
                  key={index} 
                  className="flex items-start gap-3"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.7 + index * 0.1, duration: 0.4 }}
                >
                  <div 
                    className="w-2 h-2 rounded-full mt-3 flex-shrink-0"
                    style={{ backgroundColor: primaryColor }}
                  />
                  <span className="text-gray-700 leading-relaxed text-lg">{point}</span>
                </motion.li>
              ))}
            </ul>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
} 