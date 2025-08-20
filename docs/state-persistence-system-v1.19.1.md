# 💾 State Persistence System - LeerLab v1.19.1

**Revolutionary Local State Management for Flashcard Activities**

## 🎯 Overview

Het State Persistence System is een geavanceerd local storage systeem dat gebruikersvoortgang behoudt tijdens leeromgeving sessies. Geïmplementeerd in v1.19.1, biedt het seamless state management met backwards compatibility en type safety.

## 🏗️ Architecture

### Core Components

```typescript
// lib/useModeState.ts - Universal State Persistence Hook
export function useModeState<T>(
  key: string,
  initialState: T,
  shareUrl: string
): {
  state: T;
  setState: (newState: T | ((prev: T) => T)) => void;
  isLoaded: boolean;
  clearState: () => void;
}
```

### Key Features

1. **🔄 Automatic SessionStorage**: Debounced saving (500ms) voor performance
2. **🛡️ Type Safety**: Generic TypeScript implementation
3. **🔄 State Migration**: Backwards compatibility met oude state formats
4. **🧹 Memory Management**: Proper cleanup van timeouts en listeners

## 📊 Practice Mode Implementation

### State Structure

```typescript
interface PracticeModeState {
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
```

### Migration Logic

```typescript
// Automatic migration van oude flat state naar nieuwe nested structure
const persistentState: PracticeModeState = React.useMemo(() => {
  if (!isLoaded) return initialState;

  // Check if state is in old format
  if (rawPersistentState.localCurrentCard !== undefined && 
      !rawPersistentState.termToDefProgress) {
    
    console.log('🔄 Migrating old state format to new format');
    
    const migratedState: PracticeModeState = {
      currentMode: rawPersistentState.currentMode || 'term-to-definition',
      termToDefProgress: {
        localCurrentCard: rawPersistentState.localCurrentCard || 0,
        shuffledCards: rawPersistentState.shuffledCards || shuffleArray(cards),
        isFlipped: rawPersistentState.isFlipped || false
      },
      defToTermProgress: {
        localCurrentCard: 0,
        shuffledCards: shuffleArray(cards),
        isFlipped: false
      }
    };

    setPersistentState(migratedState);
    return migratedState;
  }

  return rawPersistentState.termToDefProgress ? rawPersistentState : initialState;
}, [rawPersistentState, isLoaded, setPersistentState]);
```

## 🎲 Random Card Shuffling

### Fisher-Yates Algorithm Implementation

```typescript
const shuffleArray = (array: any[]) => {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};
```

### Per-Mode Shuffling

- **Independent Decks**: Elke mode krijgt eigen shuffled card order
- **Persistent Order**: Shuffled order wordt opgeslagen in sessionStorage
- **Fresh Shuffle**: Nieuwe shuffle bij mode changes of resets

## ⚡ Enhanced Mode Switching

### Debounce Implementation

```typescript
const switchPracticeMode = (newMode: 'term-to-definition' | 'definition-to-term') => {
  // Clear existing timeout
  if (modeChangeTimeoutRef.current) {
    window.clearTimeout(modeChangeTimeoutRef.current);
  }
  
  // 20ms debounce for ultra-fast response
  modeChangeTimeoutRef.current = window.setTimeout(() => {
    if (practiceMode !== newMode) {
      setPersistentState((prev: any) => ({
        ...prev,
        currentMode: newMode
      }));
      setIsFlipped(false);
    }
  }, 20);
};
```

### Key Improvements

1. **⚡ Lightning Speed**: 20ms debounce (down from 300ms)
2. **🛡️ Redundancy Prevention**: Smart detection van identical mode switches
3. **🧹 Cleanup**: Proper timeout management
4. **📊 Separate Progress**: Elke mode behoudt eigen voortgang

## 🔒 Error Prevention & Safety

### Array Access Safety

```typescript
// Safe array access with fallbacks
const card = shuffledCards && shuffledCards.length > localCurrentCard 
  ? shuffledCards[localCurrentCard] 
  : cards[0];

// Safe length checks
const totalCards = shuffledCards?.length || cards.length;

// Safe navigation conditions
if (shuffledCards && localCurrentCard < shuffledCards.length - 1) {
  // Navigate to next card
}
```

### State Validation

```typescript
const getCurrentProgress = () => {
  if (!isLoaded) {
    return {
      localCurrentCard: 0,
      shuffledCards: shuffleArray(cards),
      isFlipped: false
    };
  }
  
  const progress = practiceMode === 'term-to-definition' 
    ? persistentState.termToDefProgress 
    : persistentState.defToTermProgress;
  
  if (!progress) {
    console.warn('⚠️ Progress object not found, using fallback');
    return {
      localCurrentCard: 0,
      shuffledCards: shuffleArray(cards),
      isFlipped: false
    };
  }
  
  return progress;
};
```

## 🎯 User Experience Benefits

### Seamless Mode Switching

- **🔄 Zero Data Loss**: Progress never lost tijdens mode switches
- **📊 Independent Tracking**: Term→Def op kaart 3, Def→Term op kaart 7
- **⚡ Instant Response**: 20ms switching voor immediate feedback
- **🎲 Fresh Content**: Random shuffling per mode

### Tab Navigation

- **💾 Perfect Persistence**: State blijft behouden bij tab switches
- **🔄 Smooth Transitions**: Geen resets of data verlies
- **📍 Position Memory**: Exact card position en flip state
- **🎯 Mode Memory**: Laatst gebruikte mode wordt onthouden

## 🛠️ Implementation Guide

### Step 1: Hook Integration

```typescript
import { useModeState } from '@/lib/useModeState';

const {
  state: persistentState,
  setState: setPersistentState,
  isLoaded,
  clearState
} = useModeState<YourStateType>('your-key', initialState, shareUrl);
```

### Step 2: State Migration

```typescript
const migratedState = React.useMemo(() => {
  if (!isLoaded) return initialState;
  
  // Add migration logic for backwards compatibility
  if (oldFormatDetected) {
    return migrateToNewFormat(rawState);
  }
  
  return rawState;
}, [rawState, isLoaded]);
```

### Step 3: Reset Functionality

```typescript
const resetProgress = () => {
  clearState();
  // Clear old storage keys for migration
  sessionStorage.removeItem(`leerlab_${shareUrl}_old_key`);
  window.location.reload();
};
```

## 🚀 Future Expansion

### Ready for Implementation

1. **Write Mode State Persistence**
   - Review queue state
   - AI feedback history
   - Completion tracking

2. **Match Mode State Persistence**
   - Matched pairs
   - Score tracking
   - Completion status

3. **Cross-Activity State**
   - Overall progress
   - Performance metrics
   - Learning analytics

### Scalable Architecture

- **Universal Hook**: `useModeState` works voor alle activity types
- **Type Safety**: Generic implementation voor verschillende state structures
- **Performance**: Debounced saving optimizes sessionStorage operations
- **Migration**: Built-in support voor state format changes

## 📊 Performance Metrics

### Before v1.19.1
- ❌ Mode switch: Lost progress
- ❌ Tab switch: Reset to card 1
- ❌ No randomization
- ❌ 300ms debounce delay

### After v1.19.1
- ✅ Perfect progress preservation
- ✅ Independent mode tracking
- ✅ Random card order
- ✅ 20ms lightning response

## 🎉 Impact

**Revolutionary UX Enhancement** - First-time separate progress tracking per Practice Mode variant, setting new standard voor educational app state management met enterprise-level reliability en backwards compatibility.

---

*Technical Documentation - LeerLab State Persistence System v1.19.1*
*Implementated: January 27, 2025* 