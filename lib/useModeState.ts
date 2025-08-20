import { useState, useEffect, useCallback, useRef } from 'react';
import { Flashcard } from '../types';

/**
 * Custom hook voor lokale state persistence per modus
 * Gebruikt sessionStorage voor automatic cleanup bij browser sluiting
 */
export function useModeState<T>(
  modeName: string,
  initialState: T,
  shareUrl: string,
  options: {
    debounceMs?: number;
    autoSave?: boolean;
  } = {}
) {
  const { debounceMs = 300, autoSave = true } = options;
  
  // Generate unique storage key
  const storageKey = `leerlab_${shareUrl}_${modeName}_state`;
  
  // State management
  const [state, setState] = useState<T>(initialState);
  const [isLoaded, setIsLoaded] = useState(false);
  
  // Debounce timer ref
  const saveTimeoutRef = useRef<number | undefined>(undefined);

  // Load state from sessionStorage on mount
  useEffect(() => {
    try {
      console.log(`🔍 TIMING: LOADING ${modeName} - Key: ${storageKey} - Timestamp: ${new Date().toISOString()}`);
      const savedState = sessionStorage.getItem(storageKey);
      console.log(`🔍 TIMING: LOADING ${modeName} - Raw value:`, savedState);
      
      if (savedState) {
        const parsedState = JSON.parse(savedState);
        setState(parsedState);
        console.log(`📥 TIMING: Loaded ${modeName} state at ${new Date().toISOString()}:`, parsedState);
        
        // 🔍 Debug: Log which cards are in the loaded state
        if (modeName === 'practice' && (parsedState as any)?.termToDefProgress?.shuffledCards) {
          console.log(`🗃️ TIMING: Practice mode loaded with ${(parsedState as any).termToDefProgress.shuffledCards.length} cards:`, 
            (parsedState as any).termToDefProgress.shuffledCards.map((card: Flashcard) => card.front));
        }
      } else {
        console.log(`📭 TIMING: No saved state found for ${modeName}, using initial state at ${new Date().toISOString()}`);
      }
    } catch (error) {
      console.warn(`⚠️  Failed to load ${modeName} state:`, error);
    } finally {
      setIsLoaded(true);
    }
  }, [storageKey, modeName]);

  // Debounced save function
  const debouncedSave = useCallback((stateToSave: T) => {
    if (saveTimeoutRef.current) {
      window.clearTimeout(saveTimeoutRef.current);
    }
    
    saveTimeoutRef.current = window.setTimeout(() => {
      try {
        sessionStorage.setItem(storageKey, JSON.stringify(stateToSave));
        console.log(`💾 TIMING: Saved ${modeName} state at ${new Date().toISOString()}:`, stateToSave);
        
        // 🔍 Debug: Log which cards are being saved for practice mode
        if (modeName === 'practice' && (stateToSave as any)?.termToDefProgress?.shuffledCards) {
          console.log(`🗃️ TIMING: Practice mode saved with ${(stateToSave as any).termToDefProgress.shuffledCards.length} cards:`, 
            (stateToSave as any).termToDefProgress.shuffledCards.map((card: Flashcard) => card.front));
        }
      } catch (error) {
        console.warn(`⚠️  Failed to save ${modeName} state:`, error);
      }
    }, debounceMs);
  }, [storageKey, modeName, debounceMs]);

  // Auto-save on state changes
  useEffect(() => {
    if (!isLoaded || !autoSave) return;
    
    debouncedSave(state);
  }, [state, isLoaded, autoSave, debouncedSave]);

  // Manual save function
  const saveState = useCallback(() => {
    if (saveTimeoutRef.current) {
      window.clearTimeout(saveTimeoutRef.current);
    }
    
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(state));
      console.log(`💾 Manually saved ${modeName} state:`, state);
    } catch (error) {
      console.warn(`⚠️  Failed to manually save ${modeName} state:`, error);
    }
  }, [state, storageKey, modeName]);

  // Clear state function
  const clearState = useCallback(() => {
    try {
      sessionStorage.removeItem(storageKey);
      setState(initialState);
      console.log(`🗑️  Cleared ${modeName} state`);
    } catch (error) {
      console.warn(`⚠️  Failed to clear ${modeName} state:`, error);
    }
  }, [storageKey, initialState, modeName]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, []);

  return {
    state,
    setState,
    isLoaded,
    saveState,
    clearState,
    storageKey
  };
}

/**
 * Utility function to clear all state for a specific shareUrl
 * Useful when user goes to a different environment
 */
export function clearAllModeStates(shareUrl: string) {
  const prefix = `leerlab_${shareUrl}_`;
  
  try {
    // Get all keys that match our pattern
    const keysToRemove: string[] = [];
    for (let i = 0; i < sessionStorage.length; i++) {
      const key = sessionStorage.key(i);
      if (key && key.startsWith(prefix)) {
        keysToRemove.push(key);
      }
    }
    
    // Remove matching keys
    keysToRemove.forEach(key => {
      sessionStorage.removeItem(key);
    });
    
    console.log(`🗑️  Cleared all mode states for environment: ${shareUrl}`);
  } catch (error) {
    console.warn('⚠️  Failed to clear all mode states:', error);
  }
}

// Type definitions for mode states
export interface PracticeModeState {
  currentMode: 'term-to-definition' | 'definition-to-term';
  termToDefProgress: {
    localCurrentCard: number;
    shuffledCards: any[];
    isFlipped: boolean;
  };
  defToTermProgress: {
    localCurrentCard: number;
    shuffledCards: any[];
    isFlipped: boolean;
  };
}

export interface WriteModeState {
  currentMode: 'term-to-definition' | 'definition-to-term';
  termToDefProgress: {
    activeQueue: any[];
    completedCards: any[];
    currentQueueIndex: number;
    totalAttempts: number;
    retryCount: number;
    userAnswer: string;
    feedback: 'correct' | 'incorrect' | null;
    showAnswer: boolean;
    score: number;
    attempted: number;
    aiScore: number | null;
    aiFeedback: string;
    showAIResponse: boolean;
    shuffledCards: any[]; // 🎲 Store shuffled cards per mode
    pendingQueueAction: { isGoodScore: boolean; cardToMove: any } | null; // 🔄 Store pending retry action
  };
  defToTermProgress: {
    activeQueue: any[];
    completedCards: any[];
    currentQueueIndex: number;
    totalAttempts: number;
    retryCount: number;
    userAnswer: string;
    feedback: 'correct' | 'incorrect' | null;
    showAnswer: boolean;
    score: number;
    attempted: number;
    aiScore: number | null;
    aiFeedback: string;
    showAIResponse: boolean;
    shuffledCards: any[]; // 🎲 Store shuffled cards per mode
    pendingQueueAction: { isGoodScore: boolean; cardToMove: any } | null; // 🔄 Store pending retry action
  };
}

export interface MatchModeState {
  // TODO: Define based on MatchMode implementation
  [key: string]: any;
} 