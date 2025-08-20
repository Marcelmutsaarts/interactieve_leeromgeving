'use client';

import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Play, Pause, Volume2, VolumeX, Maximize, Info, CheckCircle } from 'lucide-react';
import type { YouTubeActivityProps } from '../shared/types';
import type { YouTubeContent } from '../../../types/builder';

// Enhanced YouTube Activity Component
export default function YouTubeActivity({ 
  activity, 
  primaryColor = '#7C3AED', 
  secondaryColor = '#4F46E5',
  textColor = 'white',
  previewMode = false,
  onVideoProgress,
  onVideoComplete,
  allowFullscreen = true,
  showInstructions = true,
  onComplete
}: YouTubeActivityProps) {
  const [isVideoStarted, setIsVideoStarted] = useState(false);
  const [isVideoCompleted, setIsVideoCompleted] = useState(false);
  const [showInstructionsPanel, setShowInstructionsPanel] = useState(true);
  
  // Extract YouTube video ID from the content
  const extractYouTubeId = (url: string): string | null => {
    if (!url) return null;
    const regex = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/;
    const match = url.match(regex);
    return match ? match[1] : null;
  };

  const videoConfig = activity.content as YouTubeContent;
  const videoId = extractYouTubeId(videoConfig?.config?.youtubeUrl || '');
  
  // Handle video completion
  const handleVideoEnd = () => {
    setIsVideoCompleted(true);
    onVideoComplete?.();
    onComplete?.(100); // 100% completion score
  };

  const handleVideoStart = () => {
    setIsVideoStarted(true);
  };

  if (!videoId) {
    return (
      <div className="text-center py-12">
        <div className="text-red-500 text-xl mb-4">⚠️ Ongeldige YouTube URL</div>
        <p className="text-gray-600">
          De YouTube video kon niet worden geladen. Controleer de URL in de configuratie.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-none space-y-8">
      {/* Activity Header */}
      <motion.div 
        className="text-center"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        <div className="flex items-center justify-center gap-3 mb-4">
          <div 
            className="w-12 h-12 rounded-xl flex items-center justify-center"
            style={{ backgroundColor: primaryColor }}
          >
            <span className="text-2xl">📺</span>
          </div>
          <h2 className="text-3xl font-bold" style={{ color: textColor === 'white' ? '#000000' : textColor }}>
            {videoConfig?.config?.title || 'YouTube Video'}
          </h2>
        </div>
        
      </motion.div>

      {/* Student Instructions (if available and enabled) */}
      {showInstructions && videoConfig?.config?.studentInstructions && showInstructionsPanel && (
        <motion.div 
          className="p-6 rounded-2xl border-2 border-blue-200 bg-blue-50"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2, duration: 0.5 }}
        >
          <div className="flex items-start gap-4">
            <div className="flex-shrink-0">
              <Info className="w-6 h-6 text-blue-600" />
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-blue-900 mb-2">
                Kijkinstructies
              </h3>
              <p className="text-blue-800 leading-relaxed">
                {videoConfig.config.studentInstructions}
              </p>
            </div>
            <button
              onClick={() => setShowInstructionsPanel(false)}
              className="text-blue-400 hover:text-blue-600 text-sm"
            >
              ✕
            </button>
          </div>
        </motion.div>
      )}

      {/* Video Container */}
      <motion.div 
        className="relative"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4, duration: 0.6 }}
      >
        <div className="relative rounded-2xl overflow-hidden shadow-2xl bg-black">
          {/* Video Aspect Ratio Container */}
          <div className="aspect-video">
            <iframe
              src={`https://www.youtube.com/embed/${videoId}?enablejsapi=1&modestbranding=1&rel=0&showinfo=0&color=white&iv_load_policy=3&autoplay=0&controls=1${allowFullscreen ? '&fs=1' : '&fs=0'}`}
              title={videoConfig?.config?.title || 'YouTube Video'}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen={allowFullscreen}
              className="w-full h-full"
              onLoad={() => console.log('📺 YouTube video loaded')}
            />
          </div>

          {/* Progress Overlay (when video is completed) */}
          {isVideoCompleted && (
            <motion.div 
              className="absolute inset-0 bg-black bg-opacity-70 flex items-center justify-center"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5 }}
            >
              <div className="text-center text-white">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", duration: 0.6 }}
                >
                  <CheckCircle className="w-16 h-16 text-green-400 mx-auto mb-4" />
                </motion.div>
                <h3 className="text-2xl font-bold mb-2">Video Voltooid!</h3>
                <p className="text-gray-300">Goed gedaan met het kijken van de video</p>
              </div>
            </motion.div>
          )}
        </div>

      </motion.div>

      {/* Key Points (if available) */}
      {videoConfig?.config?.keyPoints && videoConfig.config.keyPoints.length > 0 && (
        <motion.div 
          className="p-8 rounded-2xl border-2"
          style={{ 
            backgroundColor: primaryColor + '08',
            borderColor: primaryColor + '20'
          }}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6, duration: 0.5 }}
        >
          <h3 className="text-xl font-bold mb-6 flex items-center gap-3">
            <div 
              className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{ backgroundColor: primaryColor }}
            >
              <span className="text-white">💡</span>
            </div>
            <span style={{ color: primaryColor }}>Belangrijke Aandachtspunten</span>
          </h3>
          
          <ul className="space-y-3">
            {videoConfig.config.keyPoints.map((point, index) => (
              <motion.li 
                key={index}
                className="flex items-start gap-3"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.8 + index * 0.1, duration: 0.4 }}
              >
                <div 
                  className="w-2 h-2 rounded-full mt-3 flex-shrink-0"
                  style={{ backgroundColor: primaryColor }}
                />
                <span className="text-gray-700 leading-relaxed">{point}</span>
              </motion.li>
            ))}
          </ul>
        </motion.div>
      )}

      {/* Locked Chatbot Interface */}
      <motion.div 
        className="p-8 rounded-2xl border border-gray-200 bg-white shadow-lg"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.0, duration: 0.5 }}
      >
        <div className="text-center">
          <div className="flex items-center justify-center gap-4 mb-6">
            <div 
              className="w-14 h-14 rounded-2xl bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center shadow-sm"
            >
              <span className="text-3xl">🔒</span>
            </div>
            <div className="text-left">
              <h3 className="text-xl font-bold text-gray-800">Chat over Video</h3>
              <p className="text-gray-600">AI-assistent voor video vragen</p>
            </div>
          </div>
          
          {/* Mock Chat Interface */}
          <div className="bg-gray-50 rounded-2xl p-6 mb-6 border border-gray-100">
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center">
                  <span className="text-white text-sm">🤖</span>
                </div>
                <div className="flex-1 bg-white rounded-lg p-4 shadow-sm">
                  <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                  <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                </div>
              </div>
              <div className="flex items-start gap-3 justify-end">
                <div className="bg-blue-500 rounded-lg p-4 shadow-sm max-w-xs">
                  <div className="h-4 bg-blue-300 rounded w-20"></div>
                </div>
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-400 to-purple-600 flex items-center justify-center">
                  <span className="text-white text-sm">👤</span>
                </div>
              </div>
            </div>
            
            {/* Input Field Mock */}
            <div className="mt-6 flex items-center gap-3 p-4 bg-white rounded-xl border border-gray-200">
              <div className="flex-1 h-5 bg-gray-200 rounded"></div>
              <div className="w-10 h-10 bg-gray-200 rounded-lg"></div>
            </div>
          </div>
          
          <div className="flex items-center justify-center gap-2 text-gray-600">
            <span className="text-xl">🔑</span>
            <span className="font-semibold">Chatten over de video is momenteel niet beschikbaar (vanwege geldredenen)</span>
          </div>
        </div>
      </motion.div>

      {/* Action Panel */}
      <motion.div 
        className="text-center"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.8, duration: 0.5 }}
      >
        {isVideoCompleted && (
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 1, duration: 0.5 }}
          >
            <button
              onClick={() => window.location.reload()}
              className="px-6 py-3 rounded-xl font-medium transition-colors"
              style={{ 
                backgroundColor: primaryColor,
                color: textColor 
              }}
            >
              Video Opnieuw Bekijken
            </button>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}