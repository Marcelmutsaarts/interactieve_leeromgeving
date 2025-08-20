/**
 * useAudioFeedback - React hook for easy audio feedback in components
 * Provides simple methods to play sounds with proper error handling
 */

import { useCallback, useEffect, useState } from 'react';
import { audioManager, type SoundType } from './AudioManager';

export interface AudioFeedback {
  playCardFlip: () => void;
  playSuccess: () => void; 
  playError: () => void;
  playVictory: () => void;
  playCountdown: () => void;
  playFailure: () => void;
  playStart: () => void;
  isAudioAvailable: boolean;
}

export function useAudioFeedback(): AudioFeedback {
  const [isAudioAvailable, setIsAudioAvailable] = useState(false);

  // Check audio availability on mount
  useEffect(() => {
    const checkAudio = async () => {
      await audioManager.initialize();
      setIsAudioAvailable(audioManager.isAvailable());
    };
    
    checkAudio();
  }, []);

  // Generic play function with error handling
  const playSound = useCallback(async (soundType: SoundType) => {
    try {
      await audioManager.playSound(soundType);
    } catch (error) {
      console.warn(`Failed to play ${soundType}:`, error);
    }
  }, []);

  // Specific sound methods
  const playCardFlip = useCallback(() => playSound('card-flip'), [playSound]);
  const playSuccess = useCallback(() => playSound('success'), [playSound]);
  const playError = useCallback(() => playSound('error'), [playSound]);
  const playVictory = useCallback(() => playSound('victory'), [playSound]);
  const playCountdown = useCallback(() => playSound('countdown'), [playSound]);
  const playFailure = useCallback(() => playSound('failure'), [playSound]);
  const playStart = useCallback(() => playSound('start'), [playSound]);

  return {
    playCardFlip,
    playSuccess,
    playError,
    playVictory,
    playCountdown,
    playFailure,
    playStart,
    isAudioAvailable
  };
} 