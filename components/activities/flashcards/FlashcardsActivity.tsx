'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Edit3, Trash2, ChevronLeft, ChevronRight, RotateCcw, Target, Trophy, Zap, Brain, Clock, Star, Award, Crown, CheckCircle, MessageCircle, X, Send } from 'lucide-react';
import { useAudioFeedback } from '../../../lib/audio';
import { getLuminance } from '../../../lib/color-utils';
import { useModeState, type PracticeModeState, type WriteModeState } from '../../../lib/useModeState';
import type { FlashcardsActivityProps } from '../shared/types';
import { EditCardModal } from './EditCardModal';
import { AddNewCardComponent } from './AddNewCardComponent';

// Import the mode components (these will need to be extracted too)
// For now, we'll define placeholder interfaces
interface ModeProps {
  cards: Array<{ front: string; back: string }>;
  primaryColor: string;
  secondaryColor: string;
  textColor: 'white' | 'black' | string;
  shareUrl?: string;
  currentCard?: number;
  setCurrentCard?: (card: number) => void;
  isFlipped?: boolean;
  setIsFlipped?: (flipped: boolean) => void;
  nextCard?: () => void;
  prevCard?: () => void;
  onFlashcardDelete?: (index: number) => void;
  previewMode?: boolean;
  isManualFeedbackMode?: boolean;
  logoUrl?: string;
}

// Real StudyMode component
const StudyMode = ({ 
  cards, 
  primaryColor, 
  secondaryColor, 
  textColor, 
  onFlashcardDelete, 
  previewMode = false, 
  isManualFeedbackMode = false 
}: {
  cards: Array<{ front: string; back: string }>;
  primaryColor: string;
  secondaryColor: string;
  textColor: 'white' | 'black' | string;
  onFlashcardDelete?: (cardIndex: number) => void;
  previewMode?: boolean;
  isManualFeedbackMode?: boolean;
}) => {
  // 🎵 Audio Feedback Hook
  const { playCardFlip } = useAudioFeedback();
  
  // 📏 Smart Text Sizing Function
  const getOptimalFontSize = (text: string, cardType: 'small' | 'medium' | 'large' = 'medium') => {
    const textLength = (text || '').length;
    if (textLength === 0) return '1rem';
    
    const baseConfig = {
      small: { min: 0.7, max: 1.2, divisor: 120 },
      medium: { min: 0.8, max: 1.4, divisor: 100 },
      large: { min: 0.9, max: 1.6, divisor: 80 }
    };
    
    const config = baseConfig[cardType];
    const calculatedSize = Math.max(config.min, Math.min(config.max, config.divisor / textLength));
    
    return `clamp(${config.min}rem, ${calculatedSize}rem, ${config.max}rem)`;
  };
  
  const [flippedCards, setFlippedCards] = useState<Set<number>>(new Set());

  // 🔧 Edit Modal State
  const [editingCard, setEditingCard] = useState<{ card: { front: string; back: string }; index: number } | null>(null);

  // ✏️ Edit card handler
  const handleEditCard = (cardIndex: number, e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent card flip
    const card = cards[cardIndex];
    setEditingCard({ card, index: cardIndex });
    console.log('✏️ StudyMode: Starting edit for card:', cardIndex, card);
  };

  // 🗑️ Delete card handler  
  const handleDeleteCard = (cardIndex: number, e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent card flip
    console.log('🗑️ StudyMode: Deleting card:', cardIndex);
    if (onFlashcardDelete) {
      onFlashcardDelete(cardIndex);
    }
    // 📲 Dispatch event for StudentInterface
    window.dispatchEvent(new CustomEvent('flashcard-edit', { 
      detail: { action: 'delete', cardIndex } 
    }));
  };

  // 💾 Save edited card
  const handleSaveEdit = (editedCard: { front: string; back: string }) => {
    if (editingCard) {
      console.log('💾 StudyMode: Saving edit for card:', editingCard.index, editedCard);
      // 📲 Dispatch event for StudentInterface 
      window.dispatchEvent(new CustomEvent('flashcard-edit', { 
        detail: { 
          action: 'edit', 
          cardIndex: editingCard.index, 
          newCard: editedCard 
        } 
      }));
      setEditingCard(null);
    }
  };

  // ❌ Cancel edit
  const handleCancelEdit = () => {
    setEditingCard(null);
  };

  // 🆕 Add new card handler
  const handleAddNewCard = (newCard: { front: string; back: string }) => {
    console.log('🆕 StudyMode: Adding new card:', newCard);
    // 📲 Dispatch event for StudentInterface
    window.dispatchEvent(new CustomEvent('flashcard-add-new', { 
      detail: newCard 
    }));
  };

  const toggleCard = (index: number) => {
    playCardFlip();
    
    const newFlipped = new Set(flippedCards);
    if (newFlipped.has(index)) {
      newFlipped.delete(index);
    } else {
      newFlipped.add(index);
    }
    setFlippedCards(newFlipped);
  };

  // 🎨 Smart card colors based on luminance
  const isLightPrimary = getLuminance(primaryColor) > 0.5;
  const cardBackground = isLightPrimary ? primaryColor : textColor;
  const cardTextColor = isLightPrimary ? textColor : primaryColor;

  return (
    <div className="w-full">
      <div className="text-center mb-8">
        <h3 className="text-2xl font-bold mb-2" style={{ color: textColor }}>
          📖 Leermodus
        </h3>
        <div className="flex justify-center">
          <p 
            className="px-6 py-3 rounded-2xl font-medium max-w-md"
            style={{
              backgroundColor: isLightPrimary 
                ? 'rgba(0, 0, 0, 0.08)' 
                : 'rgba(255, 255, 255, 0.15)',
              color: isLightPrimary 
                ? '#374151' 
                : '#F9FAFB',
              backdropFilter: 'blur(8px)'
            }}
          >
            Verken alle kaarten in je eigen tempo. Klik op een kaart om het antwoord te zien.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {cards.filter(card => card && card.front && card.back).map((card, index) => {
          const isFlipped = flippedCards.has(index);
          
          return (
            <motion.div
              key={index}
              className="perspective-1000"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1, duration: 0.5 }}
            >
              <motion.div
                className="relative w-full cursor-pointer preserve-3d"
                onClick={() => toggleCard(index)}
                animate={{ rotateY: isFlipped ? 180 : 0 }}
                transition={{ duration: 0.6, type: "spring", stiffness: 100 }}
                whileHover={{ scale: 1.02 }}
                style={{ 
                  transformStyle: 'preserve-3d',
                  aspectRatio: '4/3',
                  height: 'auto'
                }}
              >
                {/* 🔧 Edit/Delete Buttons - Show in Manual Feedback Mode (including preview mode) */}
                {isManualFeedbackMode && (
                  <div className="absolute top-2 right-2 z-10 flex gap-2">
                    <button
                      onClick={(e) => handleEditCard(index, e)}
                      className="w-8 h-8 bg-blue-600 hover:bg-blue-700 text-white rounded-full shadow-lg flex items-center justify-center transition-all duration-200 hover:scale-110"
                      title="Kaart bewerken"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={(e) => handleDeleteCard(index, e)}
                      className="w-8 h-8 bg-red-600 hover:bg-red-700 text-white rounded-full shadow-lg flex items-center justify-center transition-all duration-200 hover:scale-110"
                      title="Kaart verwijderen"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {/* Front of card */}
                <div 
                  className="absolute inset-0 w-full h-full rounded-2xl shadow-lg flex items-center justify-center p-3 backface-hidden border-2"
                  style={{
                    backgroundColor: cardBackground,
                    borderColor: textColor,
                    backfaceVisibility: 'hidden'
                  }}
                >
                  <div className="text-center flex items-center justify-center h-full w-full">
                    <div 
                      className="font-bold leading-snug break-words hyphens-auto w-full"
                      style={{ 
                        color: cardTextColor,
                        fontSize: getOptimalFontSize(card.front, 'large'),
                        lineHeight: '1.3'
                      }}
                    >
                      {card.front}
                    </div>
                  </div>
                </div>

                {/* Back of card */}
                <div 
                  className="absolute inset-0 w-full h-full rounded-2xl shadow-lg flex items-center justify-center p-3 backface-hidden border-2"
                  style={{
                    backgroundColor: cardBackground,
                    borderColor: textColor,
                    backfaceVisibility: 'hidden',
                    transform: 'rotateY(180deg)'
                  }}
                >
                  <div className="text-center flex items-center justify-center h-full w-full">
                    <div 
                      className="font-bold leading-snug break-words hyphens-auto w-full"
                      style={{ 
                        color: cardTextColor,
                        fontSize: getOptimalFontSize(card.back, 'medium'),
                        lineHeight: '1.3'
                      }}
                    >
                      {card.back}
                    </div>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          );
        })}

        {/* 🆕 Add New Card Component - Show in Manual Feedback Mode (including preview mode) */}
        {isManualFeedbackMode && (
          <AddNewCardComponent
            primaryColor={primaryColor}
            secondaryColor={secondaryColor}
            textColor={textColor}
            cardBackground={cardBackground}
            cardTextColor={cardTextColor}
            onAddCard={handleAddNewCard}
          />
        )}
      </div>

      {/* 🔧 Edit Card Modal */}
      {editingCard && (
        <AnimatePresence>
          <motion.div
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleCancelEdit}
          >
            <motion.div
              className="bg-white rounded-2xl p-8 max-w-lg w-full shadow-2xl"
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              onClick={(e) => e.stopPropagation()}
            >
              <EditCardModal
                card={editingCard.card}
                cardIndex={editingCard.index}
                primaryColor={primaryColor}
                textColor={textColor}
                onSave={handleSaveEdit}
                onCancel={handleCancelEdit}
              />
            </motion.div>
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
};

// Real PracticeMode component
const PracticeMode = ({ 
  cards, 
  primaryColor, 
  secondaryColor, 
  textColor, 
  currentCard, 
  setCurrentCard, 
  isFlipped, 
  setIsFlipped, 
  nextCard, 
  prevCard, 
  shareUrl 
}: {
  cards: Array<{ front: string; back: string }>;
  primaryColor: string;
  secondaryColor: string;
  textColor: 'white' | 'black' | string;
  currentCard: number;
  setCurrentCard: (card: number) => void;
  isFlipped: boolean;
  setIsFlipped: (flipped: boolean) => void;
  nextCard: () => void;
  prevCard: () => void;
  shareUrl: string;
}) => {
  // 🎵 Audio Feedback Hook
  const { playCardFlip } = useAudioFeedback();

  // 📏 Smart Text Sizing Function
  const getOptimalFontSize = (text: string, cardType: 'small' | 'medium' | 'large' = 'medium') => {
    const textLength = (text || '').length;
    if (textLength === 0) return '1rem';
    
    const baseConfig = {
      small: { min: 0.7, max: 1.2, divisor: 120 },
      medium: { min: 0.8, max: 1.4, divisor: 100 },
      large: { min: 0.9, max: 1.6, divisor: 80 }
    };
    
    const config = baseConfig[cardType];
    const calculatedSize = Math.max(config.min, Math.min(config.max, config.divisor / textLength));
    
    return `clamp(${config.min}rem, ${calculatedSize}rem, ${config.max}rem)`;
  };

  // 🎲 Fisher-Yates shuffle algorithm
  const shuffleArray = (array: Array<{ front: string; back: string }>) => {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  };

  // 💾 State Persistence
  const initialState: PracticeModeState = {
    currentMode: 'term-to-definition',
    termToDefProgress: {
      localCurrentCard: 0,
      shuffledCards: shuffleArray(cards),
      isFlipped: false
    },
    defToTermProgress: {
      localCurrentCard: 0,
      shuffledCards: shuffleArray(cards),
      isFlipped: false
    }
  };

  const {
    state: rawPersistentState,
    setState: setPersistentState,
    isLoaded
  } = useModeState<PracticeModeState>('practice', initialState, shareUrl);

  // 🔄 MIGRATE old state format to new format
  const persistentState: PracticeModeState = React.useMemo(() => {
    if (!isLoaded) return initialState;

    // Check if state is in old format
    if ((rawPersistentState as any).localCurrentCard !== undefined && !rawPersistentState.termToDefProgress) {
      const migratedState: PracticeModeState = {
        currentMode: (rawPersistentState as any).currentMode || 'term-to-definition',
        termToDefProgress: {
          localCurrentCard: (rawPersistentState as any).localCurrentCard || 0,
          shuffledCards: (rawPersistentState as any).shuffledCards || shuffleArray(cards),
          isFlipped: (rawPersistentState as any).isFlipped || false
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
  }, [rawPersistentState, isLoaded, setPersistentState, cards]);

  // 🛡️ Debounce timeout ref
  const modeChangeTimeoutRef = useRef<number | undefined>(undefined);
  
  useEffect(() => {
    return () => {
      if (modeChangeTimeoutRef.current) {
        window.clearTimeout(modeChangeTimeoutRef.current);
      }
    };
  }, []);

  const practiceMode = persistentState.currentMode;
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
      return {
        localCurrentCard: 0,
        shuffledCards: shuffleArray(cards),
        isFlipped: false
      };
    }
    
    return progress;
  };
  
  const currentProgress = getCurrentProgress();
  const { 
    localCurrentCard = 0, 
    shuffledCards = shuffleArray(cards), 
    isFlipped: persistentIsFlipped = false 
  } = currentProgress;

  // 🔄 Update external isFlipped state
  useEffect(() => {
    if (isLoaded) {
      setIsFlipped(persistentIsFlipped);
    }
  }, [persistentIsFlipped, isLoaded, setIsFlipped]);

  // 🔄 Helper function to update current mode's progress
  const updateCurrentProgress = (updates: Partial<{localCurrentCard: number; shuffledCards: Array<{ front: string; back: string }>; isFlipped: boolean}>) => {
    const progressKey = practiceMode === 'term-to-definition' ? 'termToDefProgress' : 'defToTermProgress';
    
    setPersistentState((prev: PracticeModeState) => ({
      ...prev,
      [progressKey]: { ...prev[progressKey], ...updates }
    }));
  };

  // 🔄 Function to update flip state
  const updateFlipState = (flipped: boolean) => {
    updateCurrentProgress({ isFlipped: flipped });
    setIsFlipped(flipped);
  };
  
  // 🛡️ Safe array access
  const card = shuffledCards && shuffledCards.length > localCurrentCard 
    ? shuffledCards[localCurrentCard] 
    : cards[0];
  
  // 🔄 Local navigation functions
  const localNextCard = () => {
    if (shuffledCards && localCurrentCard < shuffledCards.length - 1) {
      updateCurrentProgress({
        localCurrentCard: localCurrentCard + 1,
        isFlipped: false
      });
      setIsFlipped(false);
    }
  };
  
  const localPrevCard = () => {
    if (shuffledCards && localCurrentCard > 0) {
      updateCurrentProgress({
        localCurrentCard: localCurrentCard - 1,
        isFlipped: false
      });
      setIsFlipped(false);
    }
  };
  
  // 🔄 Determine card display based on mode
  const getCardDisplay = () => {
    if (!card) return { frontContent: '', backContent: '' };
    
    if (practiceMode === 'term-to-definition') {
      return {
        frontContent: card.front,
        backContent: card.back
      };
    } else {
      return {
        frontContent: card.back,
        backContent: card.front
      };
    }
  };
  
  const { frontContent, backContent } = getCardDisplay();
  
  // 🔄 Switch practice mode
  const switchPracticeMode = (newMode: 'term-to-definition' | 'definition-to-term') => {
    if (modeChangeTimeoutRef.current) {
      window.clearTimeout(modeChangeTimeoutRef.current);
    }
    
    modeChangeTimeoutRef.current = window.setTimeout(() => {
      if (practiceMode !== newMode) {
        setPersistentState((prev: PracticeModeState) => ({
          ...prev,
          currentMode: newMode
        }));
        setIsFlipped(false);
      }
    }, 20);
  };

  // 🎨 Smart card colors
  const isLightPrimary = getLuminance(primaryColor) > 0.5;
  const cardBackground = isLightPrimary ? primaryColor : textColor;
  const cardTextColor = isLightPrimary ? textColor : primaryColor;

  return (
    <div className="text-center">
      <div className="mb-8">
        {/* Practice Mode Switch */}
        <div className="flex justify-center mb-6">
          <div 
            className="flex rounded-2xl p-1 shadow-lg border-2"
            style={{
              backgroundColor: textColor + (isLightPrimary ? '15' : '20'),
              borderColor: textColor + '40',
              backdropFilter: 'blur(10px)'
            }}
          >
            <motion.button
              onClick={() => switchPracticeMode('term-to-definition')}
              className="px-6 py-3 rounded-xl font-semibold transition-all duration-300 flex items-center gap-2"
              style={{
                backgroundColor: practiceMode === 'term-to-definition' ? textColor : 'transparent',
                color: practiceMode === 'term-to-definition' ? primaryColor : textColor + '80'
              }}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              📝 Term → Definitie
            </motion.button>
            
            <motion.button
              onClick={() => switchPracticeMode('definition-to-term')}
              className="px-6 py-3 rounded-xl font-semibold transition-all duration-300 flex items-center gap-2"
              style={{
                backgroundColor: practiceMode === 'definition-to-term' ? textColor : 'transparent',
                color: practiceMode === 'definition-to-term' ? primaryColor : textColor + '80'
              }}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              📖 Definitie → Term
            </motion.button>
          </div>
        </div>

        <h3 className="text-2xl font-bold mb-2" style={{ color: textColor }}>
          🎯 Oefenmodus
        </h3>
        <div className="flex justify-center mb-4">
          <p 
            className="px-6 py-3 rounded-2xl font-medium max-w-md"
            style={{
              backgroundColor: isLightPrimary 
                ? 'rgba(0, 0, 0, 0.08)' 
                : 'rgba(255, 255, 255, 0.15)',
              color: isLightPrimary 
                ? '#374151' 
                : '#F9FAFB',
              backdropFilter: 'blur(8px)'
            }}
          >
            {practiceMode === 'term-to-definition' 
              ? 'Bekijk de term en probeer je de definitie te herinneren. Klik om te controleren!' 
              : 'Lees de definitie en bedenk welke term hierbij hoort. Perfecte oefening voor je begrip!'}
          </p>
        </div>
        <span 
          className="text-sm font-medium px-4 py-2 rounded-full border-2"
          style={{ 
            backgroundColor: primaryColor + '15',
            color: textColor,
            borderColor: textColor
          }}
        >
          Kaart {localCurrentCard + 1} van {shuffledCards?.length || cards.length}
        </span>
      </div>

      {/* 3D Flip Card */}
      <div className="perspective-1000 mb-8">
        <motion.div 
          className="relative w-full max-w-2xl mx-auto h-80 cursor-pointer preserve-3d"
          onClick={() => {
            playCardFlip();
            updateFlipState(!persistentIsFlipped);
          }}
          animate={{ rotateY: persistentIsFlipped ? 180 : 0 }}
          transition={{ duration: 0.6, type: "spring", stiffness: 100 }}
          whileHover={{ scale: 1.02 }}
          style={{ transformStyle: 'preserve-3d' }}
        >
          {/* Front of card */}
          <div 
            className="absolute inset-0 w-full h-full rounded-3xl shadow-2xl flex items-center justify-center p-8 backface-hidden border-2"
            style={{
              backgroundColor: cardBackground,
              borderColor: textColor,
              backfaceVisibility: 'hidden'
            }}
          >
            <div className="text-center flex items-center justify-center h-full">
              <div>
                <div 
                  className="font-bold leading-tight mb-4" 
                  style={{ 
                    color: cardTextColor,
                    fontSize: getOptimalFontSize(frontContent, 'large')
                  }}
                >
                  {frontContent}
                </div>
                <div className="text-sm opacity-50" style={{ color: cardTextColor }}>
                  {practiceMode === 'term-to-definition' 
                    ? 'Klik om de definitie te zien' 
                    : 'Klik om de term te zien'}
                </div>
              </div>
            </div>
          </div>

          {/* Back of card */}
          <div 
            className="absolute inset-0 w-full h-full rounded-3xl shadow-2xl flex items-center justify-center p-8 backface-hidden border-2"
            style={{
              backgroundColor: cardBackground,
              borderColor: textColor,
              backfaceVisibility: 'hidden',
              transform: 'rotateY(180deg)'
            }}
          >
            <div className="text-center flex items-center justify-center h-full">
              <div 
                className="font-bold leading-tight" 
                style={{ 
                  color: cardTextColor,
                  fontSize: getOptimalFontSize(backContent, 'medium')
                }}
              >
                {backContent}
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Navigation Controls */}
      <div className="flex items-center justify-center gap-6 mb-6">
        <motion.button
          onClick={localPrevCard}
          disabled={localCurrentCard === 0}
          className="px-6 py-3 rounded-2xl font-semibold transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
          style={{
            backgroundColor: localCurrentCard === 0 ? '#F3F4F6' : textColor,
            color: localCurrentCard === 0 ? '#9CA3AF' : primaryColor,
            border: `2px solid ${localCurrentCard === 0 ? textColor + '30' : textColor}`
          }}
          whileHover={localCurrentCard === 0 ? {} : { scale: 1.05 }}
          whileTap={localCurrentCard === 0 ? {} : { scale: 0.98 }}
        >
          <div className="flex items-center gap-2">
            <ChevronLeft className="w-5 h-5" />
            Vorige
          </div>
        </motion.button>
        
        <motion.button
          onClick={() => {
            playCardFlip();
            updateFlipState(!persistentIsFlipped);
          }}
          className="px-8 py-3 rounded-2xl font-semibold transition-all duration-300 shadow-lg hover:shadow-xl"
          style={{
            backgroundColor: textColor,
            color: primaryColor
          }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.98 }}
        >
          {practiceMode === 'term-to-definition' 
            ? (persistentIsFlipped ? '🔄 Toon begrip' : '✨ Toon definitie')
            : (persistentIsFlipped ? '🔄 Toon definitie' : '✨ Toon begrip')}
        </motion.button>

        <motion.button
          onClick={localNextCard}
          disabled={!shuffledCards || localCurrentCard >= (shuffledCards.length - 1)}
          className="px-6 py-3 rounded-2xl font-semibold transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
          style={{
            backgroundColor: (!shuffledCards || localCurrentCard >= shuffledCards.length - 1) ? '#F3F4F6' : textColor,
            color: (!shuffledCards || localCurrentCard >= shuffledCards.length - 1) ? '#9CA3AF' : primaryColor,
            border: `2px solid ${(!shuffledCards || localCurrentCard >= shuffledCards.length - 1) ? textColor + '30' : textColor}`
          }}
          whileHover={(!shuffledCards || localCurrentCard >= shuffledCards.length - 1) ? {} : { scale: 1.05 }}
          whileTap={(!shuffledCards || localCurrentCard >= shuffledCards.length - 1) ? {} : { scale: 0.98 }}
        >
          <div className="flex items-center gap-2">
            Volgende
            <ChevronRight className="w-5 h-5" />
          </div>
        </motion.button>
      </div>

      {/* Progress Indicator */}
      <div className="max-w-md mx-auto">
        <motion.div 
          className="p-6 rounded-2xl shadow-xl border-2 backdrop-blur-sm"
          style={{
            backgroundColor: isLightPrimary ? textColor : textColor,
            borderColor: textColor + '60'
          }}
          initial={{ y: 10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.4 }}
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="text-lg">📊</div>
              <span className="text-sm font-bold" style={{ color: primaryColor }}>
                Voortgang
              </span>
            </div>
            <div 
              className="px-3 py-1 rounded-full text-sm font-bold shadow-lg border-2"
              style={{
                backgroundColor: primaryColor,
                color: isLightPrimary ? textColor : 'white',
                borderColor: primaryColor + '40'
              }}
            >
              {shuffledCards?.length > 0 ? Math.round(((localCurrentCard + 1) / shuffledCards.length) * 100) : 0}%
            </div>
          </div>
          <div 
            className="w-full rounded-full h-4 overflow-hidden shadow-inner border-2 relative"
            style={{
              backgroundColor: isLightPrimary 
                ? 'rgba(255, 255, 255, 0.15)' 
                : 'rgba(255, 255, 255, 0.08)',
              borderColor: primaryColor + '40'
            }}
          >
            <motion.div 
              className="h-4 rounded-full shadow-lg relative overflow-hidden"
              style={{ 
                backgroundColor: primaryColor,
                width: shuffledCards?.length > 0 ? `${((localCurrentCard + 1) / shuffledCards.length) * 100}%` : '0%'
              }}
              initial={{ width: 0 }}
              animate={{ width: shuffledCards?.length > 0 ? `${((localCurrentCard + 1) / shuffledCards.length) * 100}%` : '0%' }}
              transition={{ duration: 0.6, ease: "easeOut" }}
            />
          </div>
          <div 
            className="mt-3 text-center text-xs font-medium opacity-90"
            style={{ color: textColor }}
          >
            Kaart {localCurrentCard + 1} van {shuffledCards?.length || 0}
          </div>
        </motion.div>
      </div>

      {/* Reset Button */}
      <div className="mt-6 text-center">
        <motion.button
          onClick={() => {
            const freshShuffledCards = shuffleArray([...cards]);
            const currentModeProgress = {
              localCurrentCard: 0,
              shuffledCards: freshShuffledCards,
              isFlipped: false
            };
            
            const progressKey = practiceMode === 'term-to-definition' ? 'termToDefProgress' : 'defToTermProgress';
            setPersistentState((prev: PracticeModeState) => ({
              ...prev,
              [progressKey]: currentModeProgress
            }));
          }}
          className="px-6 py-3 rounded-xl text-sm font-bold transition-all duration-300 border-2 shadow-lg backdrop-blur-sm"
          style={{
            backgroundColor: textColor,
            color: primaryColor,
            borderColor: textColor + '80'
          }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.98 }}
        >
          <div className="flex items-center gap-2">
            <div className="text-base">🔄</div>
            <span>
              Reset {practiceMode === 'term-to-definition' ? 'Term → Definitie' : 'Definitie → Term'}
            </span>
          </div>
        </motion.button>
      </div>
    </div>
  );
};

// Real WriteMode component
const WriteMode = ({ 
  cards, 
  primaryColor, 
  secondaryColor, 
  textColor, 
  shareUrl 
}: {
  cards: Array<{ front: string; back: string }>;
  primaryColor: string;
  secondaryColor: string;
  textColor: 'white' | 'black' | string;
  shareUrl: string;
}) => {
  // 🎵 Audio Feedback Hook
  const { playSuccess, playError, playVictory } = useAudioFeedback();

  // 📏 Smart Text Sizing Function - Universal voor alle kaarten
  const getOptimalFontSize = (text: string, cardType: 'small' | 'medium' | 'large' = 'medium') => {
    const textLength = (text || '').length;
    if (textLength === 0) return '1rem';
    
    // Verschillende base waarden voor verschillende kaart groottes
    const baseConfig = {
      small: { min: 0.7, max: 1.2, divisor: 120 },
      medium: { min: 0.8, max: 1.4, divisor: 100 },
      large: { min: 0.9, max: 1.6, divisor: 80 }
    };
    
    const config = baseConfig[cardType];
    const calculatedSize = Math.max(config.min, Math.min(config.max, config.divisor / textLength));
    
    return `clamp(${config.min}rem, ${calculatedSize}rem, ${config.max}rem)`;
  };
  
  // 🎲 Fisher-Yates shuffle algorithm (same as PracticeMode)
  const shuffleArray = (array: Array<{ front: string; back: string }>) => {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  };

  // 🧠 ALL useState calls FIRST (like PracticeMode pattern)
  const [isChecking, setIsChecking] = useState(false);
  
  // 🛡️ ALL useRef calls SECOND (like PracticeMode pattern)  
  const writeModeSwitchTimeoutRef = useRef<number | undefined>(undefined);

  // 🧹 Cleanup timeout on unmount (like PracticeMode)
  useEffect(() => {
    return () => {
      if (writeModeSwitchTimeoutRef.current) {
        window.clearTimeout(writeModeSwitchTimeoutRef.current);
      }
    };
  }, []);

  // 💾 State Persistence with NEW separate progress structure + MIGRATION
  const initialState: WriteModeState = {
    currentMode: 'term-to-definition',
    termToDefProgress: {
      activeQueue: [],
      completedCards: [],
      currentQueueIndex: 0,
      totalAttempts: 0,
      retryCount: 0,
      userAnswer: '',
      feedback: null,
      showAnswer: false,
      score: 0,
      attempted: 0,
      aiScore: null,
      aiFeedback: '',
      showAIResponse: false,
      shuffledCards: [], // 🎲 Will be shuffled on first load
      pendingQueueAction: null // 🔄 Store pending retry action
    },
    defToTermProgress: {
      activeQueue: [],
      completedCards: [],
      currentQueueIndex: 0,
      totalAttempts: 0,
      retryCount: 0,
      userAnswer: '',
      feedback: null,
      showAnswer: false,
      score: 0,
      attempted: 0,
      aiScore: null,
      aiFeedback: '',
      showAIResponse: false,
      shuffledCards: [], // 🎲 Will be shuffled on first load
      pendingQueueAction: null // 🔄 Store pending retry action
    }
  };

  const {
    state: rawPersistentState,
    setState: setPersistentState,
    isLoaded
  } = useModeState<WriteModeState>('write', initialState, shareUrl || 'default');

  // 🔄 MIGRATE old state format to new format
  const persistentState: WriteModeState = React.useMemo(() => {
    if (!isLoaded) return initialState;

    // Check if state is in old format (has activeQueue directly)
    if ((rawPersistentState as any).activeQueue !== undefined && !rawPersistentState.termToDefProgress) {
      console.log('🔄 Migrating old Write Mode state format to new format');
      
      // Migrate old format to new format
      const migratedState: WriteModeState = {
        currentMode: (rawPersistentState as any).flashcardMode || 'term-to-definition',
        termToDefProgress: {
          activeQueue: (rawPersistentState as any).activeQueue || [],
          completedCards: (rawPersistentState as any).completedCards || [],
          currentQueueIndex: (rawPersistentState as any).currentQueueIndex || 0,
          totalAttempts: (rawPersistentState as any).totalAttempts || 0,
          retryCount: (rawPersistentState as any).retryCount || 0,
          userAnswer: (rawPersistentState as any).userAnswer || '',
          feedback: (rawPersistentState as any).feedback || null,
          showAnswer: (rawPersistentState as any).showAnswer || false,
          score: (rawPersistentState as any).score || 0,
          attempted: (rawPersistentState as any).attempted || 0,
          aiScore: (rawPersistentState as any).aiScore || null,
          aiFeedback: (rawPersistentState as any).aiFeedback || '',
          showAIResponse: (rawPersistentState as any).showAIResponse || false,
          shuffledCards: [], // Will be populated on first load
          pendingQueueAction: null
        },
        defToTermProgress: {
          activeQueue: [],
          completedCards: [],
          currentQueueIndex: 0,
          totalAttempts: 0,
          retryCount: 0,
          userAnswer: '',
          feedback: null,
          showAnswer: false,
          score: 0,
          attempted: 0,
          aiScore: null,
          aiFeedback: '',
          showAIResponse: false,
          shuffledCards: [], // Will be populated on first load
          pendingQueueAction: null
        }
      };

      // Save migrated state
      setPersistentState(migratedState);
      return migratedState;
    }

    // State is already in new format or valid
    return rawPersistentState.termToDefProgress ? rawPersistentState : initialState;
  }, [rawPersistentState, isLoaded, setPersistentState]);

  // 🎯 Smart getters for current mode's progress with fallback
  const flashcardMode = persistentState.currentMode;
  const getCurrentProgress = () => {
    if (!isLoaded) {
      // 🛡️ Fallback tijdens loading
      return {
        activeQueue: [],
        completedCards: [],
        currentQueueIndex: 0,
        totalAttempts: 0,
        retryCount: 0,
        userAnswer: '',
        feedback: null as 'correct' | 'incorrect' | null,
        showAnswer: false,
        score: 0,
        attempted: 0,
        aiScore: null,
        aiFeedback: '',
        showAIResponse: false,
        shuffledCards: [],
        pendingQueueAction: null as { isGoodScore: boolean; cardToMove: any } | null
      };
    }
    
    const progress = flashcardMode === 'term-to-definition' 
      ? persistentState.termToDefProgress 
      : persistentState.defToTermProgress;
    
    // 🛡️ Extra veiligheidscheck voor oude/incomplete saved states
    if (!progress) {
      console.warn('⚠️ Write Mode progress object not found, using fallback');
      return {
        activeQueue: [],
        completedCards: [],
        currentQueueIndex: 0,
        totalAttempts: 0,
        retryCount: 0,
        userAnswer: '',
        feedback: null as 'correct' | 'incorrect' | null,
        showAnswer: false,
        score: 0,
        attempted: 0,
        aiScore: null,
        aiFeedback: '',
        showAIResponse: false,
        shuffledCards: [],
        pendingQueueAction: null as { isGoodScore: boolean; cardToMove: any } | null
      };
    }
    
    return progress;
  };
  
  // 🔄 Helper function to update current mode's progress
  const updateCurrentProgress = (updates: Partial<{
    activeQueue: Array<{ front: string; back: string }>;
    completedCards: Array<{ front: string; back: string }>;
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
    shuffledCards: Array<{ front: string; back: string }>;
    pendingQueueAction: { isGoodScore: boolean; cardToMove: any } | null;
  }>) => {
    const progressKey = flashcardMode === 'term-to-definition' ? 'termToDefProgress' : 'defToTermProgress';
    
    setPersistentState((prev: WriteModeState) => ({
      ...prev,
      [progressKey]: { ...prev[progressKey], ...updates }
    }));
  };

  // 🔄 Helper functions for state management
  const setAiScore = (value: number | null) => updateCurrentProgress({ aiScore: value });
  const setAiFeedback = (value: string) => updateCurrentProgress({ aiFeedback: value });
  const setUserAnswer = (value: string) => updateCurrentProgress({ userAnswer: value });
  const setFeedback = (value: 'correct' | 'incorrect' | null) => updateCurrentProgress({ feedback: value });
  const setShowAnswer = (value: boolean) => updateCurrentProgress({ showAnswer: value });
  const setScore = (value: number) => updateCurrentProgress({ score: value });
  const setAttempted = (value: number) => updateCurrentProgress({ attempted: value });
  const setTotalAttempts = (value: number) => updateCurrentProgress({ totalAttempts: value });
  const setRetryCount = (value: number) => updateCurrentProgress({ retryCount: value });
  const setActiveQueue = (value: Array<{ front: string; back: string }>) => updateCurrentProgress({ activeQueue: value });
  const setCompletedCards = (value: Array<{ front: string; back: string }>) => updateCurrentProgress({ completedCards: value });
  const setCurrentQueueIndex = (value: number) => updateCurrentProgress({ currentQueueIndex: value });
  const setPendingQueueAction = (value: { isGoodScore: boolean; cardToMove: any } | null) => updateCurrentProgress({ pendingQueueAction: value });

  // 🎯 Single consolidated destructuring (like PracticeMode)
  const currentProgress = getCurrentProgress();
  const { 
    activeQueue = [],
    completedCards = [],
    currentQueueIndex = 0,
    totalAttempts = 0,
    retryCount = 0,
    userAnswer = '',
    feedback = null,
    showAnswer = false,
    score = 0,
    attempted = 0,
    aiScore = null,
    aiFeedback = '',
    pendingQueueAction = null
  } = currentProgress || {
    activeQueue: [],
    completedCards: [],
    currentQueueIndex: 0,
    totalAttempts: 0,
    retryCount: 0,
    userAnswer: '',
    feedback: null,
    showAnswer: false,
    score: 0,
    attempted: 0,
    aiScore: null,
    aiFeedback: '',
    pendingQueueAction: null
  };

  // 🎲 Initialize shuffled cards only if empty (same pattern as Practice Mode)
  useEffect(() => {
    if (!isLoaded) return;
    
    const currentProgress = getCurrentProgress();
    
    // Only shuffle if shuffledCards is empty (first time for this mode) OR if activeQueue is empty but we haven't completed anything
    if (!currentProgress?.shuffledCards || currentProgress.shuffledCards.length === 0) {
      console.log('🎲 Initial shuffle for Write Mode:', flashcardMode);
      const shuffled = shuffleArray([...cards]);
      
      updateCurrentProgress({ 
        shuffledCards: shuffled,
        activeQueue: shuffled
      });
      
      console.log('✅ Cards shuffled and saved for write mode:', flashcardMode);
    } else if (currentProgress.activeQueue.length === 0 && currentProgress.completedCards.length === 0) {
      // Fallback: restore activeQueue from shuffledCards if both queues are empty (fresh start scenario)
      console.log('🔄 Restoring activeQueue from saved shuffledCards');
      updateCurrentProgress({ activeQueue: currentProgress.shuffledCards });
    } else {
      console.log('✅ Using existing shuffled cards for Write Mode:', flashcardMode);
    }
  }, [isLoaded, flashcardMode, cards.length]); // Only reshuffle when absolutely needed

  // Haal huidige kaart uit de active queue
  const card = activeQueue[currentQueueIndex];
  const isAllCompleted = activeQueue.length === 0 && completedCards.length > 0; // Alle kaarten correct! (only if we actually completed some)
  
  // 🎵 AUDIO FEEDBACK: Play victory sound when all cards are completed
  useEffect(() => {
    if (isAllCompleted) {
      playVictory();
      console.log('🎵 Write Mode: Victory sound - All cards completed!');
    }
  }, [isAllCompleted, playVictory]);
  
  // 🔄 Bepaal wat er getoond moet worden op basis van modus
  const getCardDisplay = () => {
    if (!card) return { question: '', correctAnswer: '' };
    
    if (flashcardMode === 'term-to-definition') {
      // Normale modus: Term → Definitie
      return {
        question: card.front,      // Toon term (bijv. "Bandeja")
        correctAnswer: card.back   // Verwacht definitie (bijv. "verdedigende slag...")
      };
    } else {
      // Omgekeerde modus: Definitie → Term  
      return {
        question: card.back,       // Toon definitie (bijv. "verdedigende slag...")
        correctAnswer: card.front  // Verwacht term (bijv. "Bandeja")
      };
    }
  };
  
  const { question, correctAnswer } = getCardDisplay();
  
  // 🛡️ Early return if no card available and not completed (but NO state updates during render!)
  if (!card && !isAllCompleted) {
    console.warn('⚠️ No card available in Write Mode, rendering fallback...');
    return (
      <div className="text-center p-6">
        <div className="text-gray-500">
          Kaarten worden geladen...
        </div>
      </div>
    );
  }

  // 🎨 Smart card colors based on luminance
  const isLightPrimary = getLuminance(primaryColor) > 0.5;
  const cardBackground = isLightPrimary ? primaryColor : textColor;  // Lichte primary: primary color achtergrond, Donkere primary: text color achtergrond
  const cardTextColor = isLightPrimary ? textColor : primaryColor;   // Lichte primary: text color tekst, Donkere primary: primary color tekst

  // 🔄 pendingQueueAction is now managed via persistent state (see setPendingQueueAction helper above)

  const handleSubmit = async () => {
    if (!userAnswer.trim() || isChecking) return;
    
    setIsChecking(true);
    
    try {
      console.log('🚀 Starting answer check...', {
        question: question,
        correctAnswer: correctAnswer,
        userAnswer: userAnswer,
        flashcardMode: flashcardMode,
        timestamp: new Date().toISOString()
      });

      // 🤖 Call AI answer checker
      const response = await fetch('/api/check-answer', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          question: question,
          correctAnswer: correctAnswer,
          userAnswer: userAnswer,
          educationLevel: 'middelbaar', // Could be dynamic based on environment
          flashcardMode: flashcardMode
        })
      });

      console.log('📡 Response received:', {
        status: response.status,
        statusText: response.statusText,
        ok: response.ok,
        headers: Object.fromEntries(response.headers.entries())
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ Response not OK:', {
          status: response.status,
          statusText: response.statusText,
          body: errorText
        });
        throw new Error(`Failed to check answer: ${response.status} ${response.statusText} - ${errorText}`);
      }

      const result = await response.json();
      console.log('✅ Parsed result:', result);
      
      // Update state with AI results
      setFeedback(result.isCorrect ? 'correct' : 'incorrect');
      
      // 🎵 AUDIO FEEDBACK: Play success or error sound based on AI result
      if (result.isCorrect) {
        playSuccess();
        console.log('🎵 Write Mode: Success sound (AI correct)');
      } else {
        playError();
        console.log('🎵 Write Mode: Error sound (AI incorrect)');
      }
      
      setAiScore(result.score);
      setAiFeedback(result.feedback);
      setAttempted(attempted + 1);
      setTotalAttempts(totalAttempts + 1);
      
      console.log('📊 AI COUNTER UPDATE:', {
        totalAttempts: totalAttempts + 1,
        cardsLength: cards.length,
        retryCount: retryCount,
        calculatedTotal: cards.length + retryCount,
        displayString: `Kaart ${totalAttempts + 1} van ${cards.length + retryCount}`
      });
      
      // 🔄 Bereid queue management voor (uitvoeren bij nextCard)
      const isGoodScore = result.score >= 70; // 70+ punten = geslaagd
      
      if (isGoodScore) {
        // ✅ Goede score: update score direct, queue management later
        setScore(score + 1);
        setPendingQueueAction({ isGoodScore: true, cardToMove: { ...card } });
      } else {
        // ❌ Slechte score: toon antwoord, queue management later
        setShowAnswer(true);
        setPendingQueueAction({ isGoodScore: false, cardToMove: { ...card } });
      }

    } catch (error) {
      console.error('❌ Answer checking failed:', error);
      console.error('🔍 Error details:', {
        question: question,
        answer: correctAnswer,
        userInput: userAnswer,
        flashcardMode: flashcardMode,
        errorMessage: error instanceof Error ? error.message : String(error)
      });
      
      // Fallback to basic check if AI fails
      const basicCorrect = userAnswer.toLowerCase().includes(
        correctAnswer.toLowerCase().split(' ')[0]
      );
      
      setFeedback(basicCorrect ? 'correct' : 'incorrect');
      
      // 🎵 AUDIO FEEDBACK: Play success or error sound based on basic check
      if (basicCorrect) {
        playSuccess();
        console.log('🎵 Write Mode: Success sound (Fallback correct)');
      } else {
        playError();
        console.log('🎵 Write Mode: Error sound (Fallback incorrect)');
      }
      setAiScore(basicCorrect ? 85 : 25);
      setAiFeedback(basicCorrect ? 'Helaas, de AI docent is tijdelijk niet beschikbaar. ⚠️ Dit is een eenvoudige controle: je antwoord bevat het juiste kernwoord! Voor uitgebreide feedback probeer het later opnieuw. De volledige AI feedback geeft normaliter veel meer context en uitleg bij elk antwoord. 🤖✨' : 'AI docent tijdelijk niet beschikbaar - probeer later voor uitgebreide feedback. ⚠️');
      setAttempted(attempted + 1);
      setTotalAttempts(totalAttempts + 1);
      
      console.log('📊 FALLBACK COUNTER UPDATE:', {
        totalAttempts: totalAttempts + 1,
        cardsLength: cards.length,
        retryCount: retryCount,
        calculatedTotal: cards.length + retryCount,
        displayString: `Kaart ${totalAttempts + 1} van ${cards.length + retryCount}`
      });
      
      // 🔄 Fallback Queue Management (consistent met AI logic)
      if (basicCorrect) {
        setScore(score + 1);
        setPendingQueueAction({ isGoodScore: true, cardToMove: { ...card } });
      } else {
        setShowAnswer(true);
        setPendingQueueAction({ isGoodScore: false, cardToMove: { ...card } });
      }
    } finally {
      setIsChecking(false);
    }
  };

  const nextCard = () => {
    // 🔄 Voer queue management uit op basis van pending action
    if (pendingQueueAction) {
      const { isGoodScore, cardToMove } = pendingQueueAction;
      
      if (isGoodScore) {
        // ✅ Goede score: kaart naar completed, verwijder uit activeQueue
        setCompletedCards([...completedCards, cardToMove]);
        setActiveQueue(activeQueue.filter((_: unknown, index: number) => index !== currentQueueIndex));
        
        // Check of we naar volgende kaart kunnen, of terug naar index 0
        if (currentQueueIndex >= activeQueue.length - 1) {
          setCurrentQueueIndex(0); // Terug naar begin van queue
        }
        // Anders blijf op dezelfde index (want array is 1 korter geworden)
        
      } else {
        // ❌ Slechte score: kaart naar einde van activeQueue (retry)
        console.log('🔄 RETRY QUEUE: Adding card to retry queue', {
          cardToMove: cardToMove.front,
          currentRetryCount: retryCount,
          newRetryCount: retryCount + 1,
          currentQueueLength: activeQueue.length
        });
        setRetryCount(retryCount + 1); // Track dat er 1 kaart extra is voor retry
        const newQueue = [...activeQueue];
        newQueue.splice(currentQueueIndex, 1); // Verwijder van huidige positie
        newQueue.push(cardToMove); // Voeg toe aan einde
        console.log('🔄 RETRY QUEUE: New queue length:', newQueue.length);
        setActiveQueue(newQueue);
        
        // Ga naar volgende kaart, of terug naar begin
        if (currentQueueIndex >= activeQueue.length - 1) {
          setCurrentQueueIndex(0);
        }
        // Anders blijf op dezelfde index
      }
      
      // Clear pending action
      setPendingQueueAction(null);
    } else {
      // Geen pending action, gewoon naar volgende kaart
      if (currentQueueIndex < activeQueue.length - 1) {
        setCurrentQueueIndex(currentQueueIndex + 1);
      } else {
        setCurrentQueueIndex(0);
      }
    }

    // Reset voor volgende kaart
    setUserAnswer('');
    setFeedback(null);
    setShowAnswer(false);
    setAiScore(null);
    setAiFeedback('');
  };

  // 🔄 Debounced wissel tussen write mode modi (BEHOUD PROGRESS!)  
  const switchFlashcardMode = (newMode: 'term-to-definition' | 'definition-to-term') => {
    // 🛡️ Clear any existing timeout to prevent rapid switches
    if (writeModeSwitchTimeoutRef.current) {
      window.clearTimeout(writeModeSwitchTimeoutRef.current);
    }
    
    // 🕐 Debounce the mode change by 20ms to prevent accidental double-clicks (ultra-snelle response!)
    writeModeSwitchTimeoutRef.current = window.setTimeout(() => {
      if (flashcardMode !== newMode) { // Only switch if actually different
        // 🔄 Switch to different mode (each mode has its own progress!)
        setPersistentState((prev: WriteModeState) => ({
          ...prev,
          currentMode: newMode
          // 🎯 NIEUWE FEATURE: Elke mode behoudt eigen progress!
          // Term→Def kan op kaart 3 zijn, Def→Term op kaart 7!
        }));
        console.log('🔄 Switched to Write Mode with separate progress:', flashcardMode, '→', newMode);
      } else {
        console.log('🛡️ Ignored redundant Write Mode switch to:', newMode);
      }
    }, 20);
  };

  // 🎉 Completion Check - alle kaarten correct!
  if (isAllCompleted) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <h3 className="text-2xl font-bold mb-4" style={{ color: textColor }}>
            🎉 Gefeliciteerd!
          </h3>
          <div 
            className="mx-auto p-8 rounded-3xl shadow-lg border"
            style={{
              backgroundColor: cardBackground,
              borderColor: textColor,
              maxWidth: '600px'
            }}
          >
            <div className="text-6xl mb-6">🏆</div>
            <div className="text-3xl font-bold mb-4" style={{ color: cardTextColor }}>
              Alle kaarten correct!
            </div>
            <div className="text-lg mb-6" style={{ color: cardTextColor, opacity: 0.8 }}>
              Je hebt alle {completedCards.length} flashcards succesvol beantwoord in {totalAttempts + 1} pogingen!
            </div>
            <div className="text-4xl font-bold mb-4" style={{ color: cardTextColor }}>
              Score: {score}/{cards.length}
            </div>
            <motion.button
              onClick={() => {
                // Reset queue en progress voor huidige modus met nieuwe shuffle
                const newShuffledCards = shuffleArray(cards);
                setActiveQueue(newShuffledCards);
                setCompletedCards([]);
                setCurrentQueueIndex(0);
                setTotalAttempts(0);
                setRetryCount(0);
                setScore(0);
                setAttempted(0);
                setUserAnswer('');
                setFeedback(null);
                setShowAnswer(false);
                setAiScore(null);
                setAiFeedback('');
                setPendingQueueAction(null);
                console.log('🎲 Cards reshuffled for restart');
              }}
              className="px-8 py-3 rounded-2xl font-semibold transition-all duration-300 shadow-lg hover:shadow-xl"
              style={{
                backgroundColor: textColor,
                color: primaryColor
              }}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.98 }}
            >
              🔄 Nog een keer!
            </motion.button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="text-center mb-8">
        {/* 🔄 Flashcard Mode Switch */}
        <div className="flex justify-center mb-6">
          <div 
            className="flex rounded-2xl p-1 shadow-lg border-2"
            style={{
              backgroundColor: textColor + (isLightPrimary ? '15' : '20'),
              borderColor: textColor + '40',
              backdropFilter: 'blur(10px)'
            }}
          >
            <motion.button
              onClick={() => switchFlashcardMode('term-to-definition')}
              className="px-6 py-3 rounded-xl font-semibold transition-all duration-300 flex items-center gap-2"
              style={{
                backgroundColor: flashcardMode === 'term-to-definition' 
                  ? textColor
                  : 'transparent',
                color: flashcardMode === 'term-to-definition' 
                  ? primaryColor
                  : textColor + '80'
              }}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              📝 Term → Definitie
            </motion.button>
            
            <motion.button
              onClick={() => switchFlashcardMode('definition-to-term')}
              className="px-6 py-3 rounded-xl font-semibold transition-all duration-300 flex items-center gap-2"
              style={{
                backgroundColor: flashcardMode === 'definition-to-term' 
                  ? textColor
                  : 'transparent',
                color: flashcardMode === 'definition-to-term' 
                  ? primaryColor
                  : textColor + '80'
              }}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              📖 Definitie → Term
            </motion.button>
          </div>
        </div>

        <h3 className="text-2xl font-bold mb-2" style={{ color: textColor }}>
          ✍️ Schrijfmodus
        </h3>
        <div className="flex justify-center mb-4">
          <p 
            className="px-6 py-3 rounded-2xl font-medium max-w-md"
            style={{
              backgroundColor: isLightPrimary 
                ? 'rgba(0, 0, 0, 0.08)' 
                : 'rgba(255, 255, 255, 0.15)',
              color: isLightPrimary 
                ? '#374151' 
                : '#F9FAFB',
              backdropFilter: 'blur(8px)'
            }}
          >
            {flashcardMode === 'term-to-definition' 
              ? 'Type de definitie bij de term. Test je actieve kennis! 📚 Foute antwoorden komen automatisch terug voor herhaling.' 
              : 'Type de term bij de definitie. Test je kennis omgekeerd! 📚 Foute antwoorden komen automatisch terug voor herhaling.'}
          </p>
        </div>
        
        {/* Score Display */}
        <div className="flex justify-center gap-6 mb-4">
          <span 
            className="text-sm font-medium px-4 py-2 rounded-full border-2"
            style={{ 
              backgroundColor: primaryColor + '15',
              color: textColor,
              borderColor: textColor
            }}
          >
            Kaart {totalAttempts + 1} van {cards.length + retryCount}
          </span>
          
          <span 
            className="text-sm font-medium px-4 py-2 rounded-full bg-green-100 text-green-700"
          >
            Score: {score}/{attempted}
          </span>
        </div>
      </div>

      {/* Question Card */}
      <motion.div 
        className="mb-8"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div 
          className="w-full max-w-2xl mx-auto p-8 rounded-3xl shadow-lg border-2 text-center"
          style={{
            backgroundColor: cardBackground,
            borderColor: textColor
          }}
        >
          <div 
            className="font-bold leading-tight mb-6" 
            style={{ 
              color: cardTextColor,
              fontSize: getOptimalFontSize(question, 'large')
            }}
          >
            {question}
          </div>
          
          {/* Input Field */}
          <div className="mb-6">
            <input
              type="text"
              value={userAnswer}
              onChange={(e) => setUserAnswer(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && !feedback && !isChecking && handleSubmit()}
              placeholder="Type je antwoord hier..."
              disabled={feedback !== null}
              className="w-full max-w-md mx-auto px-6 py-4 text-lg rounded-2xl border-2 text-center focus:outline-none focus:ring-2 transition-all duration-300"
              style={{
                borderColor: feedback === 'correct' ? '#10B981' : feedback === 'incorrect' ? '#EF4444' : primaryColor + '30',
                backgroundColor: feedback === 'correct' ? '#ECFDF5' : feedback === 'incorrect' ? '#FEF2F2' : 'white',
                color: 'black'
              }}
            />
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            {!feedback && (
              <>
                <motion.button
                  onClick={handleSubmit}
                  disabled={!userAnswer.trim() || isChecking}
                  className="px-8 py-3 rounded-2xl font-semibold transition-all duration-300 shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
                  style={{
                    backgroundColor: (userAnswer.trim() && !isChecking) 
                      ? textColor
                      : '#E5E7EB',
                    color: (userAnswer.trim() && !isChecking) 
                      ? primaryColor
                      : '#9CA3AF'
                  }}
                  whileHover={(userAnswer.trim() && !isChecking) ? { scale: 1.05 } : {}}
                  whileTap={(userAnswer.trim() && !isChecking) ? { scale: 0.98 } : {}}
                >
                  {isChecking ? (
                    <div className="flex items-center gap-2">
                      <div 
                        className="w-4 h-4 border-2 border-t-transparent rounded-full animate-spin"
                        style={{
                          borderColor: primaryColor,
                          borderTopColor: 'transparent'
                        }}
                      ></div>
                      🤖 AI controleert...
                    </div>
                  ) : (
                    '✅ Controleer antwoord'
                  )}
                </motion.button>
              </>
            )}
          </div>
        </div>
      </motion.div>

      {/* Feedback Display - Gescheiden in 2 blokken */}
      {feedback && (
        <div className="space-y-4 mb-6">
          
          {/* Blok 1: Resultaat + Juiste Antwoord */}
          <motion.div 
            className="text-center"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4 }}
          >
            {feedback === 'correct' ? (
              <div className="inline-block px-8 py-4 rounded-2xl bg-green-100 border border-green-200">
                <div className="text-4xl mb-2">🎉</div>
                <div className="text-xl font-bold text-green-800 mb-2">Correct!</div>
                
                {/* AI Score Display */}
                {aiScore !== null && (
                  <div className="text-green-700 mb-3">
                    <strong>Score:</strong> {aiScore}/100
                  </div>
                )}
                
                {/* Juiste Antwoord - Altijd tonen */}
                <div className="text-green-700 bg-green-50 px-4 py-2 rounded-lg border border-green-200">
                  <strong>✓ Juiste antwoord:</strong> {correctAnswer}
                </div>
              </div>
            ) : (
              <div className="inline-block px-8 py-4 rounded-2xl bg-red-100 border border-red-200">
                <div className="text-4xl mb-2">{(aiScore !== null && aiScore >= 40) ? '⚠️' : '❌'}</div>
                <div className="text-xl font-bold text-red-800 mb-2">
                  {aiScore !== null && aiScore >= 60 ? 'Bijna goed!' : 
                   aiScore !== null && aiScore >= 40 ? 'Gedeeltelijk correct' : 'Niet juist'}
                </div>
                
                {/* AI Score Display */}
                {aiScore !== null && (
                  <div className="text-red-700 mb-3">
                    <strong>Score:</strong> {aiScore}/100
                  </div>
                )}
                
                {/* Juiste Antwoord */}
                {showAnswer && (
                  <div className="text-red-700 bg-red-50 px-4 py-2 rounded-lg border border-red-200">
                    <strong>✓ Juiste antwoord:</strong> {correctAnswer}
                  </div>
                )}
              </div>
            )}
          </motion.div>

          {/* Blok 2: AI Feedback - Altijd tonen */}
          <motion.div 
            className="text-center"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.2 }}
          >
            <div 
              className="inline-block max-w-2xl px-6 py-4 rounded-2xl border-2"
              style={{
                backgroundColor: primaryColor,
                borderColor: textColor,
                backdropFilter: 'blur(8px)'
              }}
            >
              <div className="flex items-center justify-center gap-2 mb-3">
                <div className="text-2xl">🤖</div>
                <div 
                  className="text-lg font-bold"
                  style={{ 
                    color: textColor
                  }}
                >
                  AI Docent Feedback
                </div>
              </div>
              
              <div 
                className="leading-relaxed text-left font-medium"
                style={{ 
                  color: textColor
                }}
              >
                {aiFeedback || (feedback === 'correct' ? 
                  'Geweldig gedaan! 🎉 Je hebt het concept goed begrepen.' : 
                  'Goed geprobeerd! 💪 Blijf oefenen, dan lukt het steeds beter.')}
              </div>
            </div>
          </motion.div>

          {/* Volgende kaart button - onder AI feedback */}
          <div className="flex justify-center mt-6">
            <motion.button
              onClick={nextCard}
              disabled={activeQueue.length <= 1}
              className="px-8 py-3 rounded-2xl font-semibold transition-all duration-300 shadow-lg hover:shadow-xl disabled:opacity-50"
              style={{
                backgroundColor: activeQueue.length <= 1 
                  ? '#E5E7EB' 
                  : textColor,
                color: activeQueue.length <= 1 
                  ? '#9CA3AF' 
                  : primaryColor
              }}
              whileHover={activeQueue.length <= 1 ? {} : { scale: 1.05 }}
              whileTap={activeQueue.length <= 1 ? {} : { scale: 0.98 }}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.3 }}
            >
              {activeQueue.length <= 1 ? '🎉 Laatste kaart!' : '➡️ Volgende kaart'}
            </motion.button>
          </div>

        </div>
      )}

      {/* Progress Indicator */}
      <div className="max-w-md mx-auto">
        <motion.div 
          className="p-6 rounded-2xl shadow-xl border-2 backdrop-blur-sm"
          style={{
            backgroundColor: textColor,
            borderColor: textColor + '60',
            boxShadow: `0 20px 25px -5px ${textColor}25, 0 10px 10px -5px ${textColor}15`
          }}
          initial={{ y: 10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.4 }}
        >
          <div className="flex items-center justify-between mb-4">
            <motion.div 
              className="flex items-center gap-2"
              initial={{ x: -10, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ delay: 0.1 }}
            >
              <div className="text-lg" style={{ filter: isLightPrimary ? 'none' : 'brightness(1.2)' }}>📊</div>
              <span className="text-sm font-bold" style={{ color: primaryColor }}>
                Voortgang
              </span>
            </motion.div>
            <motion.div 
              className="px-3 py-1 rounded-full text-sm font-bold shadow-lg border-2"
              style={{
                backgroundColor: primaryColor,
                color: isLightPrimary ? textColor : 'white',
                borderColor: primaryColor + '40',
                boxShadow: `0 6px 15px ${primaryColor}35, 0 2px 6px ${primaryColor}20`
              }}
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.2 }}
            >
              {Math.round(((totalAttempts + 1) / (cards.length + retryCount)) * 100)}%
            </motion.div>
          </div>
          <div 
            className="w-full rounded-full h-4 overflow-hidden shadow-inner border-2 relative"
            style={{
              backgroundColor: isLightPrimary 
                ? 'rgba(255, 255, 255, 0.15)' 
                : 'rgba(255, 255, 255, 0.08)',
              borderColor: primaryColor + '40'
            }}
          >
            <motion.div 
              className="h-4 rounded-full shadow-lg relative overflow-hidden"
              style={{ 
                backgroundColor: primaryColor,
                width: `${((totalAttempts + 1) / (cards.length + retryCount)) * 100}%`,
                boxShadow: `0 2px 8px ${primaryColor}50, inset 0 1px 0 rgba(255,255,255,0.3)`
              }}
              initial={{ width: 0 }}
              animate={{ width: `${((totalAttempts + 1) / (cards.length + retryCount)) * 100}%` }}
              transition={{ duration: 0.6, ease: "easeOut" }}
            >
              <div 
                className="absolute inset-0 bg-gradient-to-r from-transparent via-white to-transparent opacity-30"
                style={{ transform: 'translateX(-100%)', animation: 'shimmer 1.5s infinite' }}
              />
            </motion.div>
          </div>
          <motion.div 
            className="mt-3 text-center text-xs font-medium opacity-90"
            style={{ color: primaryColor }}
            initial={{ y: 5, opacity: 0 }}
            animate={{ y: 0, opacity: 0.9 }}
            transition={{ delay: 0.3 }}
          >
            Poging {totalAttempts + 1} van {cards.length + retryCount}
          </motion.div>
        </motion.div>
      </div>

      {/* Granular Reset Button - Only Current Mode */}
      <div className="mt-6 text-center">
        <motion.div
          className="inline-block"
          initial={{ y: 10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.4 }}
        >
          <motion.button
            onClick={() => {
              // 🎯 Reset alleen de huidige specifieke modus, niet de andere!
              const freshShuffledCards = shuffleArray([...cards]);
              const currentModeProgress = {
                activeQueue: freshShuffledCards, // 🎲 Start met nieuwe shuffle
                completedCards: [],
                currentQueueIndex: 0,
                totalAttempts: 0,
                retryCount: 0,
                userAnswer: '',
                feedback: null,
                showAnswer: false,
                score: 0,
                attempted: 0,
                aiScore: null,
                aiFeedback: '',
                showAIResponse: false,
                shuffledCards: freshShuffledCards, // 🎲 Store de nieuwe shuffle
                pendingQueueAction: null
              };
              
              // Update alleen de huidige mode progress
              updateCurrentProgress(currentModeProgress);
              
              console.log('🗑️ Reset completed for Write Mode:', flashcardMode === 'term-to-definition' ? 'Term → Definitie' : 'Definitie → Term');
              console.log('✅ Other mode kept intact');
              console.log('🎲 Fresh cards loaded, ready to start!');
            }}
            className="px-6 py-3 rounded-xl text-sm font-bold transition-all duration-300 border-2 shadow-lg backdrop-blur-sm"
            style={{
              backgroundColor: textColor,
              color: primaryColor,
              borderColor: textColor + '80',
              boxShadow: `0 8px 20px ${textColor}25, 0 4px 8px ${textColor}15`
            }}
            whileHover={{ 
              scale: 1.05,
              boxShadow: `0 12px 30px ${textColor}35, 0 6px 12px ${textColor}20`
            }}
            whileTap={{ scale: 0.98 }}
          >
            <div className="flex items-center gap-2">
              <motion.div
                className="text-base"
                whileHover={{ rotate: [0, -10, 10, 0] }}
                transition={{ duration: 0.4 }}
              >
                🔄
              </motion.div>
              <span>
                Reset {flashcardMode === 'term-to-definition' ? 'Term → Definitie' : 'Definitie → Term'}
              </span>
            </div>
          </motion.button>
        </motion.div>
      </div>
    </div>
  );
};

const MemoryGameMode = ({ 
  cards, 
  primaryColor, 
  secondaryColor, 
  textColor, 
  logoUrl, 
  shareUrl 
}: ModeProps) => {
  // 🎵 Audio Feedback Hook
  const { playCardFlip, playSuccess, playError, playVictory, playCountdown, playFailure, playStart, isAudioAvailable } = useAudioFeedback();

  // 🔍 DEBUG: Log incoming props immediately
  console.log('🎮 MemoryGameMode received props:', {
    cardsCount: cards?.length || 0,
    cardsPreview: cards?.slice(0, 3) || [],
    primaryColor,
    secondaryColor,
    textColor,
    audioAvailable: isAudioAvailable
  });
  
  // 🔧 ShareUrl is now passed as prop instead of using useParams to fix preview mode bug
  console.log('🔍 MEMORY GAME DEBUG: shareUrl prop received:', shareUrl);

  // 🌈 Paar-kleuring systeem voor educatieve victory screen
  const pairColors = [
    '#FF6B6B', // Rood
    '#4ECDC4', // Turquoise  
    '#45B7D1', // Blauw
    '#96CEB4', // Groen
    '#FFEAA7', // Geel
    '#DDA0DD', // Paars
    '#FFB366', // Oranje
    '#FF7675', // Roze
    '#74B9FF', // Licht blauw
    '#A29BFE', // Lavendel
    '#FD79A8', // Magenta
    '#00B894'  // Emerald
  ];

  // 🎨 Functie om een unieke kleur te krijgen per paar
  const getPairColor = (pairId: string): string => {
    // Convert pairId to a stable index
    const hash = pairId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    return pairColors[hash % pairColors.length];
  };

  // 📏 Smart Text Sizing Function - MEMORY GAME OPTIMIZED for grid layout
  const getOptimalFontSize = (text: string, cardType: 'small' | 'medium' | 'large' = 'medium') => {
    const textLength = (text || '').length;
    if (textLength === 0) return '1rem';
    
    // 🎮 MEMORY GAME: More aggressive scaling for compact grid cards
    const baseConfig = {
      small: { 
        min: 0.55,  // 🔽 Smaller minimum for very long text
        max: 1.0,   // 🔽 Lower maximum for grid constraints  
        divisor: 140 // 🔼 Higher divisor = smaller text for same length
      },
      medium: { 
        min: 0.65, 
        max: 1.1, 
        divisor: 120 
      },
      large: { 
        min: 0.75, 
        max: 1.3, 
        divisor: 100 
      }
    };
    
    const config = baseConfig[cardType];
    let calculatedSize = Math.max(config.min, Math.min(config.max, config.divisor / textLength));
    
    // 🎯 Extra aggressive scaling for very long definitions (>100 chars)
    if (textLength > 100) {
      calculatedSize = Math.max(config.min, calculatedSize * 0.85);
    }
    
    // 🎯 Ultra aggressive for extremely long text (>150 chars)
    if (textLength > 150) {
      calculatedSize = Math.max(config.min, calculatedSize * 0.75);
    }
    
    return `clamp(${config.min}rem, ${calculatedSize}rem, ${config.max}rem)`;
  };

  // 🏆 Level Namen Systeem (Dynamisch Geschaald!)
  const getLevelName = (level: number): string => {
    const maxLevel = getMaxLevel();
    
    // Als dit het laatste level is, altijd "Eindbaas"
    if (level >= maxLevel) return "Eindbaas";
    
    // Alle beschikbare namen (zonder Eindbaas)
    const allLevelNames = [
      "Beginner",        // 🌱 De start
      "Ontdekker",       // 🔍 Eerste stappen  
      "Verkenner",       // 🗺️ Kijken wat er is
      "Leerling",        // 📚 Echt aan het leren
      "Student",         // 🎓 Serieus bezig
      "Onderzoeker",     // 🔬 Dieper graven
      "Kenner",          // 🧠 Weet nu veel
      "Geleerde",        // 📖 Veel kennis
      "Specialist",      // ⚡ Gespecialiseerd
      "Expert",          // 💎 Echt goed
      "Meester",         // 🏅 Meesterschap
      "Virtuoos",        // 🎭 Kunstenaar
      "Kampioen",        // 🏆 Winnaar
      "Held",            // 🦸 Heldenstatus
      "Legende",         // ⭐ Legendarisch
      "Grootmeester",    // 👑 Grote meester
      "Fenomeen",        // 🌟 Buitengewoon
      "Genie",           // 🧙 Geniale geest
      "Supergenie"       // ⚡ Nog briljanter
    ];
    
    // 🎯 Dynamische Schaling Logic
    if (maxLevel <= 1) {
      return "Eindbaas"; // Alleen 1 level? Direct Eindbaas!
    }
    
    // Bepaal welke namen we gebruiken gebaseerd op maxLevel
    const usableSlots = maxLevel - 1; // -1 omdat laatste altijd "Eindbaas" is
    
    if (usableSlots >= allLevelNames.length) {
      // Meer levels dan namen: gebruik alle namen
      if (level <= allLevelNames.length) {
        return allLevelNames[level - 1];
      } else {
        return "Supergenie"; // Extra levels blijven Supergenie
      }
    } else {
      // Minder levels dan namen: strategisch selecteren
      const selectedNames = selectBestNames(allLevelNames, usableSlots);
      return selectedNames[level - 1] || "Eindbaas";
    }
  };
  
  // 🎯 Selecteer de beste namen voor het aantal beschikbare slots
  const selectBestNames = (allNames: string[], slots: number): string[] => {
    // Altijd deze namen proberen te behouden (must-haves)
    const mustHaveNames = ["Beginner", "Ontdekker", "Expert", "Kampioen", "Legende"];
    
    // Voor verschillende slot aantallen
    if (slots <= 3) {
      return ["Beginner", "Expert", "Kampioen"].slice(0, slots);
    } else if (slots <= 5) {
      return ["Beginner", "Ontdekker", "Expert", "Kampioen", "Legende"].slice(0, slots);
    } else if (slots <= 8) {
      return ["Beginner", "Ontdekker", "Leerling", "Kenner", "Expert", "Kampioen", "Legende", "Supergenie"].slice(0, slots);
    } else if (slots <= 12) {
      return ["Beginner", "Ontdekker", "Verkenner", "Leerling", "Kenner", "Specialist", "Expert", "Meester", "Kampioen", "Held", "Legende", "Supergenie"].slice(0, slots);
    } else {
      // Voor 13+ slots: gebruik proportionele verdeling
      const step = allNames.length / slots;
      const selected: string[] = [];
      
      for (let i = 0; i < slots; i++) {
        const index = Math.floor(i * step);
        selected.push(allNames[Math.min(index, allNames.length - 1)]);
      }
      
      return selected;
    }
  };

  // 🎉 Level Up berichten (Dynamisch voor alle scenarios!)
  const getLevelUpMessage = (level: number): string => {
    const levelName = getLevelName(level);
    const maxLevel = getMaxLevel();
    
    const messages = {
      "Beginner": "🌱 Welkom bij je leeravontuur! Laten we beginnen!",
      "Ontdekker": "🔍 Je bent nu een echte Ontdekker! De wereld ligt open!",
      "Verkenner": "🗺️ Verkenner level! Je durft nieuwe wegen te bewandelen!",
      "Leerling": "📚 Leerling status! Je leert snel en goed! Geweldig!",
      "Student": "🎓 Student niveau! Je bent serieus aan het studeren!",
      "Onderzoeker": "🔬 Onderzoeker! Je graaft diep en vindt antwoorden!",
      "Kenner": "🧠 Kenner geworden! Je weet nu echt veel! Respect!",
      "Geleerde": "📖 Geleerde status! Jouw kennis groeit en groeit!",
      "Specialist": "⚡ Specialist! Je bent gespecialiseerd geraakt! Top!",
      "Expert": "💎 Expert niveau! Je geheugen is echt fenomenaal!",
      "Meester": "🏅 Meester! Je beheerst de kunst van het onthouden!",
      "Virtuoos": "🎭 Virtuoos! Je speelt memory als een kunstenaar!",
      "Kampioen": "🏆 Kampioen! Je bent een echte memory winnaar!",
      "Held": "🦸 Held status! Je prestaties zijn heldhaftig!",
      "Legende": "⭐ Legende! Verhalen worden over jou verteld!",
      "Grootmeester": "👑 Grootmeester! Je bent de grote baas geworden!",
      "Fenomeen": "🌟 Fenomeen! Jij bent echt buitengewoon!",
      "Genie": "🧙 Genie! Je brein is pure magie geworden!",
      "Supergenie": "⚡ Supergenie! Je intelligentie is ongeëvenaard!",
      "Eindbaas": level === maxLevel 
        ? `👑 EINDBAAS! Je hebt alle ${maxLevel} levels verslagen! ONVERSLAANBAAR!`
        : "👑 EINDBAAS! Je bent de ULTIEME Memory Master!"
    };
    
    return messages[levelName as keyof typeof messages] || `🎉 Level ${level} bereikt! Je bent een ${levelName}!`;
  };

  // 🃏 Memory Game Card Interface
  interface MemoryCard {
    id: string;
    content: string;
    pairId: string;
    isFlipped: boolean;
    isMatched: boolean;
  }

  // 💾 Memory Game State Interface  
  interface MemoryGameState {
    // Overall progress
    highestLevelReached: number;
    totalGamesPlayed: number;
    totalTimeSpent: number;
    
    // Current game state  
    currentLevel: number;
    gamePhase: 'ready' | 'study-announcement' | 'study-countdown' | 'study-mode' | 'study-complete' | 'countdown' | 'playing' | 'completed' | 'failed';
    
    // Performance tracking
    levelStats: {
      [levelNumber: number]: {
        completed: boolean;
        bestTime: number;
        attempts: number;
      };
    };

    // 🆕 Study Mode Analytics
    studyModeStats: {
      timesUsed: number;
      timesSkipped: number;
      averageStudyTime: number;
    };
    lastUsedStudyMode: boolean;
  }

  // 🎓 Study Mode State Interface
  interface StudyModeState {
    isActive: boolean;
    currentCardIndex: number;
    showingCard: boolean;
    completedCards: number[];
    
    // Timing control
    showTimer: NodeJS.Timeout | null;
    waitTimer: NodeJS.Timeout | null;
    
    // Animation states
    isFlipping: boolean;
    flipDirection: 'in' | 'out';
    
    // Progress tracking
    totalCards: number;
    progress: number; // 0-100%
    studyStartTime: number;
    
    // Sequence control
    sequenceStarted: boolean;
  }

  // 💾 Initial State for Progress Saving
  const initialState: MemoryGameState = {
    highestLevelReached: 1,
    totalGamesPlayed: 0,
    totalTimeSpent: 0,
    currentLevel: 1,
    gamePhase: 'ready',
    levelStats: {},
    studyModeStats: {
      timesUsed: 0,
      timesSkipped: 0,
      averageStudyTime: 0
    },
    lastUsedStudyMode: false
  };

  // 💾 Progress State Persistence  
  const {
    state: persistentState,
    setState: setPersistentState,
    isLoaded,
    clearState
  } = useModeState<MemoryGameState>('memory-game', initialState, shareUrl || 'default');

  // 🎮 Game State (local/session state)
  const [gameCards, setGameCards] = useState<MemoryCard[]>([]);
  const [flippedCards, setFlippedCards] = useState<string[]>([]);
  const [matchedPairs, setMatchedPairs] = useState<string[]>([]);
  const [isCompleted, setIsCompleted] = useState(false);
  const [score, setScore] = useState(0);
  const [moves, setMoves] = useState(0);

  // 🚀 NEW: Queue & Flow System for Fast Clicks
  const [clickQueue, setClickQueue] = useState<string[]>([]);
  const [processingPair, setProcessingPair] = useState<string[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);

  // ⏰ Level & Timer State (local/session state)
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [gameStarted, setGameStarted] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [startTime, setStartTime] = useState<number>(0);

  // 🎓 Study Mode State (local/session state)
  const [studyModeState, setStudyModeState] = useState<StudyModeState>({
    isActive: false,
    currentCardIndex: 0,
    showingCard: false,
    completedCards: [],
    showTimer: null,
    waitTimer: null,
    isFlipping: false,
    flipDirection: 'in',
    totalCards: 0,
    progress: 0,
    studyStartTime: 0,
    sequenceStarted: false
  });

  // 🎯 Countdown State (must be at top level for React Hooks rules)
  const [countdown, setCountdown] = useState<'3' | '2' | '1' | 'START!' | null>(null);

  // 🎯 Use persistent state for currentLevel and gamePhase
  const currentLevel = persistentState.currentLevel;
  const gamePhase = persistentState.gamePhase;
  const highestLevelReached = persistentState.highestLevelReached;
  const levelStats = persistentState.levelStats;

  // 💾 Progress Update Functions
  const updateProgress = (updates: Partial<MemoryGameState>) => {
    setPersistentState(prev => ({ ...prev, ...updates }));
  };

  const setCurrentLevel = (level: number) => {
    updateProgress({ currentLevel: level });
  };

  const setGamePhase = (phase: 'ready' | 'study-announcement' | 'study-countdown' | 'study-mode' | 'study-complete' | 'countdown' | 'playing' | 'completed' | 'failed') => {
    updateProgress({ gamePhase: phase });
  };

  // 💾 Save Progress Function
  const saveProgress = (level: number, success: boolean, timeUsed: number) => {
    const newStats = { ...levelStats };
    
    if (!newStats[level]) {
      newStats[level] = { completed: false, bestTime: Infinity, attempts: 0 };
    }
    
    newStats[level] = {
      completed: success,
      bestTime: success ? Math.min(newStats[level].bestTime, timeUsed) : newStats[level].bestTime,
      attempts: newStats[level].attempts + 1
    };

    updateProgress({
      highestLevelReached: success ? Math.max(highestLevelReached, level) : highestLevelReached,
      totalGamesPlayed: persistentState.totalGamesPlayed + 1,
      totalTimeSpent: persistentState.totalTimeSpent + timeUsed,
      levelStats: newStats
    });

    console.log('💾 Progress saved:', {
      level,
      success,
      timeUsed,
      newHighestLevel: success ? Math.max(highestLevelReached, level) : highestLevelReached
    });
  };

  // 🎓 Study Mode Controller Functions
  const trackStudyModeUsage = (used: boolean, studyTime?: number) => {
    const stats = persistentState.studyModeStats;
    const newStats = {
      timesUsed: used ? stats.timesUsed + 1 : stats.timesUsed,
      timesSkipped: !used ? stats.timesSkipped + 1 : stats.timesSkipped,
      averageStudyTime: used && studyTime 
        ? (stats.averageStudyTime * stats.timesUsed + studyTime) / (stats.timesUsed + 1)
        : stats.averageStudyTime
    };

    updateProgress({
      studyModeStats: newStats,
      lastUsedStudyMode: used
    });

    console.log('🎓 Study Mode usage tracked:', { used, studyTime, newStats });
  };

  const startStudyMode = () => {
    console.log('🎓 ===== START STUDY MODE CALLED =====');
    console.log('🎓 studyModeState.isActive:', studyModeState.isActive);
    console.log('🎓 gamePhase:', gamePhase);
    
    // STRONGER duplicate call prevention
    if (studyModeState.isActive) {
      console.log('🎓 Study Mode already ACTIVE, ignoring duplicate call');
      return;
    }
    
    if (gamePhase === 'study-mode') {
      console.log('🎓 Study Mode already IN PROGRESS, ignoring duplicate call');
      return;
    }
    
    console.log('🎓 ✅ Starting Study Mode!');
    console.log('🎓 GameCards available:', gameCards.length, gameCards.slice(0, 4));
    console.log('🎓 Current gamePhase:', gamePhase);
    console.log('🎓 Current studyModeState:', studyModeState);
    
    // Show all unique cards (both front and back, but one by one)
    const totalCards = gameCards.length;
    
    console.log('🎓 Study Mode will show', totalCards, 'cards total');
    
    // FIRST: Set game phase to countdown first
    setGamePhase('study-countdown');
    console.log('🎓 Set gamePhase to study-countdown');
    
    // SECOND: Mark as active and set totalCards
    setStudyModeState(prev => ({
      ...prev,
      isActive: true,
      totalCards
    }));
    console.log('🎓 Marked studyModeState as active');
    
    // THIRD: Initialize study mode state ready for when countdown completes
    setTimeout(() => {
      console.log('🎓 Step 1: Setting studyModeState ready for countdown...');
      setStudyModeState({
        isActive: true,
        currentCardIndex: 0,
        showingCard: false,
        completedCards: [],
        showTimer: null,
        waitTimer: null,
        isFlipping: false,
        flipDirection: 'in',
        totalCards,
        progress: 0,
        studyStartTime: Date.now(),
        sequenceStarted: false
      });
      console.log('🎓 State ready - countdown will start, then useEffect will trigger!');
    }, 100);
  };

  const showNextCard = (cardIndex?: number) => {
    console.log('🎓 showNextCard called with cardIndex:', cardIndex);
    console.log('🎓 Current gamePhase:', gamePhase);
    console.log('🎓 Current studyModeState.isActive:', studyModeState.isActive);
    
    // Safety check: only proceed if we're actually in study mode and have initialized state
    if (gamePhase !== 'study-mode' || !studyModeState.isActive) {
      console.log('🎓 showNextCard called but not in active study mode, ignoring');
      console.log('🎓 - gamePhase:', gamePhase, '(should be study-mode)');
      console.log('🎓 - studyModeState.isActive:', studyModeState.isActive, '(should be true)');
      return;
    }

    // Use provided index or current state index
    const currentCardIndex = cardIndex !== undefined ? cardIndex : studyModeState.currentCardIndex;
    const { totalCards } = studyModeState;
    
    // Safety check: ensure we have valid card data
    if (!gameCards || gameCards.length === 0) {
      console.log('🎓 No game cards available, cancelling study mode');
      return completeStudyMode();
    }
    
    console.log(`🎓 Showing card ${currentCardIndex + 1} of ${totalCards}`);
    console.log(`🎓 Current card:`, gameCards[currentCardIndex]);
    console.log(`🎓 cardIndex param:`, cardIndex, 'state cardIndex:', studyModeState.currentCardIndex);
    
    if (currentCardIndex >= totalCards) {
      console.log('🎓 All cards shown, completing study mode');
      return completeStudyMode();
    }

    // Update current index in state
    setStudyModeState(prev => ({ 
      ...prev, 
      currentCardIndex: currentCardIndex 
    }));

    const startTime = Date.now();
    console.log(`🎓 Starting sequence for card ${currentCardIndex + 1} at`, startTime);

    // Step 1: Flip card in (600ms)
    setStudyModeState(prev => ({ 
      ...prev, 
      isFlipping: true, 
      flipDirection: 'in' 
    }));
    
    // 🎵 AUDIO FEEDBACK: Play card flip sound for study mode flip in
    playCardFlip();
    console.log('🎵 Study Mode: Card flip in sound');
    
    const step1Timer = setTimeout(() => {
      if (gamePhase !== 'study-mode') return; // Safety check
      
      console.log(`🎓 Step 2: Showing card content for card ${currentCardIndex + 1}`);
      // Step 2: Show card content (3000ms)
      setStudyModeState(prev => ({ 
        ...prev, 
        showingCard: true, 
        isFlipping: false 
      }));
      
      const step2Timer = setTimeout(() => {
        if (gamePhase !== 'study-mode') return; // Safety check
        
        console.log(`🎓 Step 3: Flipping card out for card ${currentCardIndex + 1}`);
        // Step 3: Flip card out (600ms)
        setStudyModeState(prev => ({ 
          ...prev, 
          isFlipping: true, 
          flipDirection: 'out' 
        }));
        
        // 🎵 AUDIO FEEDBACK: Play card flip sound for study mode flip out
        playCardFlip();
        console.log('🎵 Study Mode: Card flip out sound');
        
        const step3Timer = setTimeout(() => {
          if (gamePhase !== 'study-mode') return; // Safety check
          
          console.log(`🎓 Step 4: Waiting between cards for card ${currentCardIndex + 1}`);
          // Step 4: Wait between cards (500ms)
          setStudyModeState(prev => ({ 
            ...prev, 
            showingCard: false, 
            isFlipping: false,
            completedCards: [...prev.completedCards, currentCardIndex],
            progress: ((currentCardIndex + 1) / totalCards) * 100
          }));
          
          const step4Timer = setTimeout(() => {
            if (gamePhase !== 'study-mode') return; // Safety check
            
            console.log(`🎓 Step 5: Moving to next card after card ${currentCardIndex + 1}`);
            const elapsed = Date.now() - startTime;
            console.log(`🎓 Total time for card ${currentCardIndex + 1}:`, elapsed, 'ms');
            
            const nextCardIndex = currentCardIndex + 1;
            console.log(`🎓 Next card will be index:`, nextCardIndex);
            
            // Step 5: Next card - call with explicit index
            const step5Timer = setTimeout(() => {
              if (gamePhase === 'study-mode') {
                showNextCard(nextCardIndex); // 🎯 Pass explicit index!
              }
            }, 100);
            
            // Store timer reference for cleanup
            setStudyModeState(prev => ({ ...prev, waitTimer: step5Timer }));
          }, 500); // Wait duration
          
          // Store timer reference for cleanup
          setStudyModeState(prev => ({ ...prev, waitTimer: step4Timer }));
        }, 600); // Flip out duration
        
        // Store timer reference for cleanup
        setStudyModeState(prev => ({ ...prev, waitTimer: step3Timer }));
      }, 2500); // Show duration - 2.5 seconds
      
      // Store timer reference for cleanup
      setStudyModeState(prev => ({ ...prev, showTimer: step2Timer }));
    }, 600); // Flip in duration
    
    // Store timer reference for cleanup
    setStudyModeState(prev => ({ ...prev, showTimer: step1Timer }));
  };

  const completeStudyMode = () => {
    console.log('🎓 Study Mode completed!');
    const studyTime = Date.now() - studyModeState.studyStartTime;
    
    // Cleanup any pending timers
    if (studyModeState.showTimer) {
      clearTimeout(studyModeState.showTimer);
    }
    if (studyModeState.waitTimer) {
      clearTimeout(studyModeState.waitTimer);
    }
    
    // Track usage
    trackStudyModeUsage(true, Math.round(studyTime / 1000));
    
    setGamePhase('study-complete');
    setStudyModeState(prev => ({ 
      ...prev, 
      isActive: false,
      showTimer: null,
      waitTimer: null,
      sequenceStarted: false
    }));
  };

  const skipStudyMode = () => {
    console.log('🎓 Study Mode skipped');
    
    // Cleanup any pending timers
    if (studyModeState.showTimer) {
      clearTimeout(studyModeState.showTimer);
    }
    if (studyModeState.waitTimer) {
      clearTimeout(studyModeState.waitTimer);
    }
    
    trackStudyModeUsage(false);
    setGamePhase('countdown');
    
    // Reset study mode state
    setStudyModeState(prev => ({ 
      ...prev, 
      isActive: false,
      showTimer: null,
      waitTimer: null,
      sequenceStarted: false
    }));
  };

  // 🎨 Smart card colors based on luminance
  const isLightPrimary = getLuminance(primaryColor) > 0.5;
  const cardBackground = isLightPrimary ? primaryColor : textColor; // 🎨 Lichte primary: primary color achtergrond, Donkere primary: text color achtergrond
  
  // 🎯 SMART CONTRAST: Voor kaarten hebben we contrast nodig gebaseerd op cardBackground
  const isLightBackground = getLuminance(cardBackground) > 0.5;
  const cardTextColor = isLightPrimary ? textColor : primaryColor; // Lichte primary: text color tekst, Donkere primary: primary color tekst
  
  const cardBorder = isLightPrimary 
    ? 'rgba(0, 0, 0, 0.15)' 
    : 'rgba(255, 255, 255, 0.2)';

  // 🎲 Fisher-Yates shuffle algorithm
  const shuffleArray = <T,>(array: T[]): T[] => {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  };

  // 🎯 Level Calculations
  const getPairCountForLevel = (level: number): number => {
    return level + 1; // Level 1 = 2 paren, Level 2 = 3 paren, etc.
  };

  const getMaxLevel = (): number => {
    return Math.max(1, cards.length); // Can't exceed available flashcards
  };

  // ⏰ Timer Formula - Getrapte systeem (UPDATED: More realistic timing!)
  const calculateTimeLimit = (level: number): number => {
    const pairCount = getPairCountForLevel(level);
    
    if (level <= 4) {
      // Levels 1-4 (2-5 paren): 5.0 seconden per paar
      return Math.round(pairCount * 5.0);
    } else if (level <= 9) {
      // Levels 5-9 (6-10 paren): 7.0 seconden per paar  
      return Math.round(pairCount * 7.0);
    } else {
      // Levels 10+ (11+ paren): 10.0 seconden per paar
      return Math.round(pairCount * 10.0);
    }
  };

  // 🎯 Select Cards for Current Level
  const selectCardsForLevel = (level: number): MemoryCard[] => {
    if (!cards || cards.length === 0) return [];

    const pairCount = getPairCountForLevel(level);
    const maxPairs = Math.min(pairCount, cards.length);
    
    // Randomly select cards for this level
    const selectedFlashcards = shuffleArray([...cards]).slice(0, maxPairs);
    
    // Create memory game cards (front + back become separate cards)
    const memoryCards: MemoryCard[] = [];
    
    selectedFlashcards.forEach((card, index) => {
      console.log('🃏 Creating memory cards from flashcard:', { front: card.front, back: card.back });
      
      // Front card (term/question)
      memoryCards.push({
        id: `${level}-${index}-front`,
        content: card.front || `Term ${index + 1}`,
        pairId: `pair-${index}`,
        isFlipped: false,
        isMatched: false
      });
      
      // Back card (definition/answer)
      memoryCards.push({
        id: `${level}-${index}-back`,
        content: card.back || `Definitie ${index + 1}`,
        pairId: `pair-${index}`,
        isFlipped: false,
        isMatched: false
      });
    });

    console.log('🎮 Generated memory cards for level', level, ':', memoryCards);
    
    // Shuffle the cards for random placement
    return shuffleArray(memoryCards);
  };

  // 🎯 Initialize Level
  const initializeLevel = (level: number) => {
    console.log('🎮 Initializing Level', level);
    console.log('📦 Input cards available:', cards.length, cards);
    
    const levelCards = selectCardsForLevel(level);
    const timeLimit = calculateTimeLimit(level);
    
    console.log('🎯 Generated level cards:', levelCards);
    console.log('⏰ Time limit:', timeLimit);
    
    setGameCards(levelCards);
    setTimeRemaining(timeLimit);
    setFlippedCards([]);
    setMatchedPairs([]);
    setIsCompleted(false);
    setGameOver(false);
    setScore(0);
    setMoves(0);
    setGamePhase('ready');
    setGameStarted(false);
    
    // 🚀 RESET: Clear queue system for fresh start
    setClickQueue([]);
    setProcessingPair([]);
    setIsProcessing(false);
    
    console.log(`🎯 Level ${level}: ${getPairCountForLevel(level)} paren, ${timeLimit} seconden`);
  };

  // 🎯 Start Game (called when user clicks START)
  const startGame = () => {
    console.log('🚀 Starting Game!');
    setGamePhase('playing');
    setGameStarted(true);
    setStartTime(Date.now()); // Record start time for progress tracking
  };

  // 🎯 Level Progression Logic
  const advanceToNextLevel = () => {
    const nextLevel = currentLevel + 1;
    const maxLevel = getMaxLevel();
    
    if (nextLevel <= maxLevel) {
      console.log(`🚀 Advancing to Level ${nextLevel}!`);
      setCurrentLevel(nextLevel);
    } else {
      console.log('🏆 All levels completed! Game mastered!');
      setGamePhase('completed');
    }
  };

  const retryLevel = () => {
    console.log(`🔄 Retrying Level ${currentLevel}`);
    initializeLevel(currentLevel);
  };

  // 🎯 Calculate responsive grid columns based on card count
  const getGridCols = () => {
    const cardCount = gameCards.length;
    if (cardCount <= 8) return 'grid-cols-4'; // 2x4 or 4x2
    if (cardCount <= 12) return 'grid-cols-4'; // 3x4 
    if (cardCount <= 16) return 'grid-cols-4'; // 4x4
    if (cardCount <= 20) return 'grid-cols-5'; // 4x5
    return 'grid-cols-6'; // 6+ cols for larger sets
  };

  // 🎯 Initialize when component loads or level changes
  useEffect(() => {
    if (!cards || cards.length === 0) return;
    initializeLevel(currentLevel);
  }, [cards, currentLevel]);

  // ⏰ Timer System
  useEffect(() => {
    if (!gameStarted || gamePhase !== 'playing' || timeRemaining <= 0) return;

    const timer = setInterval(() => {
      setTimeRemaining(prev => {
        const newValue = prev - 1;
        
        // 🎵 AUDIO FEEDBACK: Play countdown sound for last 3 seconds (at 3, 2, 1)
        if (newValue === 3 || newValue === 2 || newValue === 1) {
          playCountdown();
          console.log(`🎵 Timer countdown sound: ${newValue} seconds remaining`);
        }
        
        if (newValue <= 0) {
          // Time's up!
          console.log('⏰ Time up! Game over.');
          setGamePhase('failed');
          setGameOver(true);
          
          // 🎵 AUDIO FEEDBACK: Play failure sound for time up
          playFailure();
          console.log('🎵 Failure sound: Time up!');
          
          // 💾 Save progress for failed attempt
          const timeUsed = startTime > 0 ? Math.round((Date.now() - startTime) / 1000) : 0;
          saveProgress(currentLevel, false, timeUsed);
          
          return 0;
        }
        return newValue;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [gameStarted, gamePhase, timeRemaining]);

  // 🎯 Countdown Effect (must be at top level for React Hooks rules)
  useEffect(() => {
    if (gamePhase === 'study-countdown' || gamePhase === 'study-complete' || gamePhase === 'countdown') {
      // Start countdown sequence
      const sequence = ['3', '2', '1', 'START!'] as const;
      let index = 0;
      
      const timer = setInterval(() => {
        if (index < sequence.length) {
          const currentCount = sequence[index];
          setCountdown(currentCount);
          
          // 🎵 AUDIO FEEDBACK: Play countdown sound for 3, 2, 1 and start sound for START!
          if (currentCount === '3' || currentCount === '2' || currentCount === '1') {
            playCountdown();
            console.log(`🎵 Countdown sound: ${currentCount}`);
          } else if (currentCount === 'START!') {
            playStart();
            console.log(`🎵 Start sound: ${currentCount}`);
          }
          
          index++;
        } else {
          clearInterval(timer);
          // Determine next phase based on current phase
          if (gamePhase === 'study-countdown') {
            // After study countdown, start study mode
            console.log('🎓 Study countdown complete, starting Study Mode!');
            setGamePhase('study-mode');
          } else {
            // After memory countdown, start memory game
            setGamePhase('playing');
            setGameStarted(true);
            setStartTime(Date.now());
          }
        }
      }, 1000);
      
      return () => clearInterval(timer);
    } else {
      // Reset countdown when not in countdown phases
      setCountdown(null);
    }
  }, [gamePhase]);

  // 🎓 Study Mode State-Driven Start Effect
  useEffect(() => {
    console.log('🎓 useEffect triggered - gamePhase:', gamePhase, 'isActive:', studyModeState.isActive, 'currentCardIndex:', studyModeState.currentCardIndex, 'showingCard:', studyModeState.showingCard, 'sequenceStarted:', studyModeState.sequenceStarted);
    
    if (gamePhase === 'study-mode' && studyModeState.isActive && studyModeState.currentCardIndex === 0 && !studyModeState.showingCard && studyModeState.totalCards > 0 && !studyModeState.sequenceStarted) {
      console.log('🎓 ✅ State is ready! Starting card sequence from useEffect...');
      
      // Mark sequence as started to prevent multiple triggers
      setStudyModeState(prev => ({ ...prev, sequenceStarted: true }));
      
      // Small delay to ensure render is complete
      setTimeout(() => {
        console.log('🎓 useEffect calling showNextCard(0)...');
        showNextCard(0);
      }, 100);
    }
  }, [gamePhase, studyModeState.isActive, studyModeState.currentCardIndex, studyModeState.showingCard, studyModeState.totalCards, studyModeState.sequenceStarted]);

  // 🎓 Study Mode Cleanup Effect
  useEffect(() => {
    return () => {
      // Cleanup any study mode timers when component unmounts or phase changes
      if (studyModeState.showTimer) {
        clearTimeout(studyModeState.showTimer);
      }
      if (studyModeState.waitTimer) {
        clearTimeout(studyModeState.waitTimer);
      }
    };
  }, [gamePhase, studyModeState.showTimer, studyModeState.waitTimer]);

  // 🚀 NEW: Turbo Fast Click Handler (Queue & Flow System)
  const handleCardClick = (cardId: string) => {
    console.log('🚀 TURBO CARD CLICKED:', cardId);
    
    const card = gameCards.find(c => c.id === cardId);
    console.log('🃏 Found card:', card);
    
    // Basic validation - same as before
    if (!card || card.isMatched) {
      console.log('❌ Click ignored:', { 
        cardExists: !!card, 
        isMatched: card?.isMatched
      });
      return;
    }

    // 🆕 NEW: Check if card is already in queue or currently flipped
    if (clickQueue.includes(cardId) || flippedCards.includes(cardId) || processingPair.includes(cardId)) {
      console.log('❌ Click ignored: card already in queue/flipped/processing');
      return;
    }

    // 🚀 INSTANT VISUAL FEEDBACK: Flip card immediately
    setFlippedCards(prev => [...prev, cardId]);
    
    // 🎵 AUDIO FEEDBACK: Play card flip sound
    playCardFlip();
    
    // 🔄 ADD TO QUEUE: Queue for background processing
    setClickQueue(prev => {
      const newQueue = [...prev, cardId];
      console.log('🎯 Added to queue, new queue:', newQueue);
      return newQueue;
    });
  };

  // 🚀 NEW: Queue Processing System
  useEffect(() => {
    const processQueue = async () => {
      // Don't process if already processing or queue has less than 2 items
      if (isProcessing || clickQueue.length < 2) return;
      
      setIsProcessing(true);
      
      // Take first 2 items from queue
      const [cardId1, cardId2] = clickQueue.slice(0, 2);
      const remainingQueue = clickQueue.slice(2);
      
      console.log('🔄 Processing pair from queue:', { cardId1, cardId2, remainingQueue });
      
      // Set processing pair
      setProcessingPair([cardId1, cardId2]);
      
      // Remove processed items from queue
      setClickQueue(remainingQueue);
      
      // Count move (only if game is still active)
      if (gamePhase === 'playing') {
        setMoves(prev => prev + 1);
      }
      
      // Wait a bit for visual effect (but allow continued clicking!)
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // Check for match
      const result = await checkForMatchAsync([cardId1, cardId2]);
      
      if (!result.isMatch) {
        // No match - flip back after delay but keep processing queue
        setTimeout(() => {
          setFlippedCards(prev => prev.filter(id => id !== cardId1 && id !== cardId2));
        }, 800);
      }
      
      // Clear processing pair
      setProcessingPair([]);
      setIsProcessing(false);
      
      console.log('✅ Pair processing completed, queue continues');
    };
    
    processQueue();
  }, [clickQueue, isProcessing, gamePhase, moves]);

  // 🚀 NEW: Async Match Checker
  const checkForMatchAsync = async (cardIds: string[]): Promise<{ isMatch: boolean }> => {
    const card1 = gameCards.find(c => c.id === cardIds[0]);
    const card2 = gameCards.find(c => c.id === cardIds[1]);

    if (!card1 || !card2) return { isMatch: false };

    const isMatch = card1.pairId === card2.pairId;

    if (isMatch) {
      // ✅ Match found!
      console.log('🎉 ASYNC Match found!', card1.pairId);
      
      // 🎵 AUDIO FEEDBACK: Play success sound for match
      playSuccess();
      
      // Mark cards as matched with celebration
      setGameCards(prev => prev.map(card => 
        card.pairId === card1.pairId 
          ? { ...card, isMatched: true, isFlipped: true }
          : card
      ));
      
      setMatchedPairs(prev => {
        const newMatchedPairs = [...prev, card1.pairId];
        
        // Check if level is complete - ONLY if game is still actively being played
        const requiredPairs = getPairCountForLevel(currentLevel);
        if (newMatchedPairs.length >= requiredPairs && gamePhase === 'playing') {
          setGamePhase('completed');
          setIsCompleted(true);
          const finalScore = Math.round((requiredPairs / moves) * 100);
          setScore(finalScore);
          
          // 🎵 AUDIO FEEDBACK: Play victory sound for level completion
          playVictory();
          
          // 💾 Save progress for successful completion
          const timeUsed = startTime > 0 ? Math.round((Date.now() - startTime) / 1000) : 0;
          saveProgress(currentLevel, true, timeUsed);
          
          console.log(`🏆 Level ${currentLevel} completed! Score:`, finalScore, 'Time:', timeUsed);
        } else if (newMatchedPairs.length >= requiredPairs && gamePhase === 'failed') {
          console.log(`🎓 Educational match completed after time up - no victory given`);
        }
        
        return newMatchedPairs;
      });
    } else {
      // ❌ No match
      console.log('❌ ASYNC No match, will flip back...');
      
      // 🎵 AUDIO FEEDBACK: Play error sound for mismatch
      playError();
    }
    
    return { isMatch };
  };

  // 🔄 Reset game
  const resetGame = () => {
    setGamePhase('ready');
    setCountdown(null);
    // Note: Other game state like selectedCards is handled by local useState, not persistent state
    
    // Reset all cards
    setGameCards(prev => prev.map(c => ({
      ...c,
      isFlipped: false,
      isMatched: false
    })));
    
    // Re-shuffle
    setTimeout(() => {
      setGameCards(prev => {
        const shuffled = [...prev];
        for (let i = shuffled.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        return shuffled;
      });
    }, 100);
  };

  // 🎨 Get text color based on background
  const getTextColor = () => textColor === 'white' ? 'text-white' : 'text-gray-900';
  
  // 📏 Calculate grid columns based on number of cards
  const getGridColsOld = () => {
    const totalCards = cards.length * 2;
    if (totalCards <= 8) return 'grid-cols-4';
    if (totalCards <= 12) return 'grid-cols-4 md:grid-cols-6';
    return 'grid-cols-4 md:grid-cols-6 lg:grid-cols-8';
  };

  // ⏰ Format time display
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // 📊 Get progress percentage
  const getProgressPercentage = () => {
    if (cards.length === 0) return 0;
    // Note: matches variable should come from MemoryGame state context
    const matches = 0; // Default value when not in memory game context
    return (matches / cards.length) * 100;
  };

  // 🎯 Get maximum attempts allowed
  const getMaxAttempts = () => cards.length * 4;

  // 🎮 Progress Bar Component  
  const ProgressBar = () => {
    const maxLevel = getMaxLevel();
    const progressPercentage = ((currentLevel - 1) / (maxLevel - 1)) * 100;
    const currentLevelName = getLevelName(currentLevel);
    
    return (
      <motion.div 
        className="mb-8 bg-white rounded-2xl p-6 shadow-lg border-2"
        style={{ borderColor: `${primaryColor}20` }}
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        <div className="text-center mb-4">
          <motion.div
            className="text-2xl font-bold"
            style={{ color: getLuminance(primaryColor) > 0.5 ? textColor : primaryColor }}
            key={currentLevelName}
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.5, type: "spring", stiffness: 200 }}
          >
            🏆 {currentLevelName}
          </motion.div>
        </div>
        
        <div className="w-full bg-gray-200 rounded-full h-3 relative overflow-hidden">
          <motion.div
            className="h-3 rounded-full relative"
            style={{ backgroundColor: getLuminance(primaryColor) > 0.5 ? textColor : primaryColor }}
            initial={{ width: 0 }}
            animate={{ width: `${progressPercentage}%` }}
            transition={{ duration: 1, ease: "easeOut" }}
          />
        </div>
        
        <div className="flex justify-between items-center mt-3">
          <span className="text-xs" style={{ color: textColor }}>
            Level {currentLevel} van {getMaxLevel()}
          </span>
          <span className="text-xs font-medium" style={{ color: getLuminance(primaryColor) > 0.5 ? textColor : primaryColor }}>
            {Math.round(progressPercentage)}% voltooid
          </span>
        </div>
      </motion.div>
    );
  };

  // 🎯 Ready Screen
  if (gamePhase === 'ready') {
    return (
      <div className="max-w-6xl mx-auto p-6">
        <style jsx>{`
          @keyframes shine {
            0% { transform: translateX(-100%); }
            50% { transform: translateX(100%); }
            100% { transform: translateX(100%); }
          }
        `}</style>
        
        <ProgressBar />
        
        <motion.div 
          className="text-center py-12"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="max-w-md mx-auto">
            <motion.div 
              className="bg-white rounded-2xl p-8 mb-8 shadow-lg border-2"
              style={{ borderColor: `${getLuminance(primaryColor) > 0.5 ? textColor : primaryColor}20` }}
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.2 }}
            >
              <div className="text-5xl font-bold mb-6" style={{ color: getLuminance(primaryColor) > 0.5 ? textColor : primaryColor }}>
                LEVEL {currentLevel}
              </div>
              
              <div className="flex flex-col sm:flex-row gap-4 mb-6 justify-center">
                <motion.div 
                  className="flex items-center gap-3 bg-gradient-to-r from-blue-50 to-indigo-50 px-6 py-4 rounded-2xl border-2 border-blue-200"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.5, delay: 0.2 }}
                  whileHover={{ scale: 1.02 }}
                >
                  <div className="text-3xl">🎯</div>
                  <div>
                    <div className="text-sm font-medium text-blue-600">Doel</div>
                    <div className="text-lg font-bold text-blue-800">
                      Vind {getPairCountForLevel(currentLevel)} paren
                    </div>
                  </div>
                </motion.div>
                
                <motion.div 
                  className="flex items-center gap-3 bg-gradient-to-r from-orange-50 to-red-50 px-6 py-4 rounded-2xl border-2 border-orange-200"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.5, delay: 0.4 }}
                  whileHover={{ scale: 1.02 }}
                >
                  <div className="text-3xl">⏰</div>
                  <div>
                    <div className="text-sm font-medium text-orange-600">Tijd</div>
                    <div className="text-lg font-bold text-orange-800">
                      {calculateTimeLimit(currentLevel)} seconden
                    </div>
                  </div>
                </motion.div>
              </div>
              
              <motion.button
                onClick={startStudyMode}
                className="w-full px-8 py-4 text-xl font-bold rounded-2xl shadow-lg"
                style={{ 
                  backgroundColor: getLuminance(primaryColor) > 0.5 ? textColor : primaryColor,
                  color: getLuminance(primaryColor) > 0.5 
                    ? (getLuminance(textColor) > 0.5 ? '#1F2937' : '#FFFFFF')
                    : '#FFFFFF'
                }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                🎓 Start met Study Mode
              </motion.button>
            </motion.div>
          </div>
        </motion.div>
      </div>
    );
  }

  // 🎓 Study Mode Pre-Countdown Screen
  if (gamePhase === 'study-countdown') {
    return (
      <div className="max-w-6xl mx-auto p-6">
        <motion.div 
          className="text-center py-12"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
        >
          <div className="max-w-md mx-auto">
            <motion.div 
              className="rounded-2xl p-8 mb-8 shadow-lg border-2"
              style={{ 
                backgroundColor: getLuminance(primaryColor) > 0.5 ? primaryColor : textColor,
                borderColor: `${getLuminance(primaryColor) > 0.5 ? primaryColor : textColor}30`,
                color: getLuminance(primaryColor) > 0.5 ? textColor : primaryColor
              }}
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.2 }}
            >
              <h2 className="text-4xl font-bold mb-4">🎓 Study Mode</h2>
              <p className="text-xl opacity-80">Bereid je voor! We gaan alle kaarten even bekijken...</p>
            </motion.div>

            {countdown && (
              <motion.div
                className={`${countdown === 'START!' ? 'w-48 h-32' : 'w-32 h-32'} mx-auto rounded-full flex items-center justify-center mb-4`}
                style={{ backgroundColor: getLuminance(primaryColor) > 0.5 ? primaryColor : textColor }}
                initial={{ scale: 0 }}
                animate={{ scale: [0, 1.3, 1] }}
                transition={{ duration: 0.6, type: "tween", ease: "backOut" }}
                key={countdown}
              >
                <div
                  className={`${countdown === 'START!' ? 'text-3xl' : 'text-5xl'} font-black`}
                  style={{ color: getLuminance(primaryColor) > 0.5 ? textColor : primaryColor }}
                >
                  {countdown}
                </div>
              </motion.div>
            )}
          </div>
        </motion.div>
      </div>
    );
  }

  // 🎓 Study Mode Sequence Display
  if (gamePhase === 'study-mode') {
    // 🎵 Use existing playCardFlip from top-level hook
    const studyPlayCardFlip = playCardFlip;
    
    return (
      <div className="max-w-6xl mx-auto p-6">
        {/* Study Mode Header Container */}
        <motion.div 
          className="max-w-2xl mx-auto mb-8 bg-white rounded-2xl p-6 shadow-lg border-2"
          style={{ borderColor: `${getLuminance(primaryColor) > 0.5 ? textColor : primaryColor}20` }}
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          {/* Icon and Title Container */}
          <motion.div 
            className="text-center mb-6"
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <div className="text-4xl mb-3">🎓</div>
            <h3 className="text-2xl font-bold mb-3" style={{ color: getLuminance(primaryColor) > 0.5 ? textColor : primaryColor }}>
              Study Mode - Level {currentLevel}
            </h3>
            
            {/* Progress Text Container */}
            <motion.div 
              className="inline-flex items-center gap-3 bg-gradient-to-r px-6 py-3 rounded-2xl border-2"
              style={{ 
                backgroundColor: `${getLuminance(primaryColor) > 0.5 ? textColor : primaryColor}10`,
                borderColor: `${getLuminance(primaryColor) > 0.5 ? textColor : primaryColor}30`
              }}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.4 }}
            >
              <div className="text-2xl">📖</div>
              <div>
                <div className="text-sm font-medium" style={{ color: getLuminance(primaryColor) > 0.5 ? textColor : primaryColor }}>
                  Bestudeer het speelveld
                </div>
                <div className="text-lg font-bold" style={{ color: getLuminance(primaryColor) > 0.5 ? textColor : primaryColor }}>
                  {studyModeState.currentCardIndex + 1} / {studyModeState.totalCards}
                </div>
              </div>
            </motion.div>
          </motion.div>
          
          {/* Enhanced Progress Bar */}
          <motion.div 
            className="max-w-lg mx-auto"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.6 }}
          >
            {/* Progress Labels */}
            <div className="flex justify-between items-center mb-3">
              <span className="text-sm font-medium" style={{ color: textColor }}>
                Start
              </span>
              <span className="text-sm font-bold" style={{ color: getLuminance(primaryColor) > 0.5 ? textColor : primaryColor }}>
                {Math.round(studyModeState.progress)}% voltooid
              </span>
              <span className="text-sm font-medium" style={{ color: textColor }}>
                Klaar
              </span>
            </div>
            
            {/* Progress Bar Track */}
            <div className="w-full bg-gray-200 rounded-full h-4 relative overflow-hidden shadow-inner">
              <motion.div 
                className="h-4 rounded-full relative"
                style={{ backgroundColor: getLuminance(primaryColor) > 0.5 ? textColor : primaryColor }}
                initial={{ width: 0 }}
                animate={{ width: `${studyModeState.progress}%` }}
                transition={{ duration: 0.5, ease: "easeOut" }}
              >
                {/* Shine Effect */}
                <div 
                  className="absolute inset-0 bg-gradient-to-r from-transparent via-white to-transparent opacity-30"
                  style={{
                    background: `linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.4) 50%, transparent 100%)`,
                    animation: studyModeState.progress > 0 ? 'shine 2s infinite' : 'none'
                  }}
                />
              </motion.div>
            </div>
          </motion.div>
        </motion.div>

        {/* Real Memory Game Grid - Same as Playing Mode */}
        <motion.div 
          className={`grid ${getGridCols()} gap-4 max-w-5xl mx-auto mb-8 px-4`}
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, type: "spring", stiffness: 100 }}
        >
          {gameCards.map((card, index) => {
            // Determine if this card should be flipped during study mode
            const isStudyCard = index === studyModeState.currentCardIndex; // Show the actual current card
            const shouldShowContent = isStudyCard && studyModeState.showingCard;
            
            return (
              <motion.div
                key={card.id}
                className="aspect-square cursor-pointer relative"
                onClick={() => {
                  // 🎵 AUDIO FEEDBACK: Play card flip sound on click
                  studyPlayCardFlip();
                  console.log('🎵 Study Mode: Manual card click sound');
                }}
                initial={{ opacity: 0, y: 20 }}
                animate={{ 
                  opacity: 1, 
                  y: 0,
                  scale: isStudyCard ? (studyModeState.isFlipping ? 1.05 : 1.02) : 1
                }}
                whileHover={{ scale: 1.02, y: -2 }}
                whileTap={{ scale: 0.98 }}
                transition={{ 
                  delay: index * 0.05,
                  duration: 0.5,
                  type: "spring",
                  stiffness: 300,
                  damping: 20
                }}
                style={{ perspective: '1000px' }}
              >
                <motion.div
                  className="w-full h-full relative"
                  animate={{ rotateY: shouldShowContent ? 180 : 0 }}
                  transition={{ duration: 0.7, type: "spring", stiffness: 100, damping: 15 }}
                  style={{ 
                    transformStyle: 'preserve-3d',
                    transformOrigin: 'center center'
                  }}
                >
                  {/* 🧠 BACK SIDE - Face Down */}
                  <div 
                    className="absolute inset-0 w-full h-full rounded-2xl flex items-center justify-center"
                    style={{
                      backfaceVisibility: 'hidden',
                      backgroundColor: 'white',
                      border: isStudyCard 
                        ? `3px solid ${primaryColor}`
                        : '3px solid #CBD5E1',
                      boxShadow: isStudyCard 
                        ? `0 12px 40px -10px ${primaryColor}40`
                        : '0 8px 30px -10px rgba(0, 0, 0, 0.15)'
                    }}
                  >
                    <div className="text-center">
                      <div className="w-32 h-32 mx-auto flex items-center justify-center">
                        <img 
                          src={logoUrl?.trim() || 'https://aivoordocenten.nl/wp-content/uploads/2025/05/ai-voor-docenten-logo.png'} 
                          alt="Logo"
                          className="w-full h-full object-contain rounded-lg"
                          onError={(e) => {
                            const target = e.target as HTMLImageElement;
                            if (target.src !== 'https://aivoordocenten.nl/wp-content/uploads/2025/05/ai-voor-docenten-logo.png') {
                              target.src = 'https://aivoordocenten.nl/wp-content/uploads/2025/05/ai-voor-docenten-logo.png';
                            }
                          }}
                        />
                      </div>
                      {isStudyCard && !shouldShowContent && (
                        <motion.div 
                          className="text-xs font-semibold text-gray-600 mt-2"
                          animate={{ opacity: [0.5, 1, 0.5] }}
                          transition={{ duration: 1, repeat: Infinity }}
                        >
                          Wordt getoond...
                        </motion.div>
                      )}
                    </div>
                  </div>

                  {/* 🎯 FRONT SIDE - Face Up with Content */}
                  <div 
                    className="absolute inset-0 w-full h-full rounded-2xl flex items-center justify-center p-4"
                    style={{
                      backfaceVisibility: 'hidden',
                      transform: 'rotateY(180deg)',
                      background: getLuminance(primaryColor) > 0.5 ? primaryColor : textColor,
                      border: `3px solid ${primaryColor}`,
                      boxShadow: `0 12px 40px -10px ${primaryColor}50`
                    }}
                  >
                    <div 
                      className="text-center w-full h-full flex items-center justify-center"
                      style={{
                        color: getLuminance(primaryColor) > 0.5 ? textColor : primaryColor
                      }}
                    >
                      <div 
                        className="font-bold leading-tight"
                        style={{
                          fontSize: getOptimalFontSize(card.content, 'small'),
                          textShadow: '0 2px 4px rgba(0,0,0,0.2)',
                          wordBreak: 'break-word',
                          hyphens: 'auto',
                          lineHeight: '1.2'
                        }}
                      >
                        {card.content || 'Geen inhoud'}
                      </div>
                    </div>
                  </div>
                </motion.div>
              </motion.div>
            );
          })}
        </motion.div>

        {/* Study Instruction Container */}
        <motion.div 
          className="max-w-2xl mx-auto mt-8"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <motion.div 
            className="bg-white rounded-2xl p-6 shadow-lg border-2 text-center"
            style={{ borderColor: `${getLuminance(primaryColor) > 0.5 ? textColor : primaryColor}20` }}
            animate={{ 
              opacity: studyModeState.showingCard ? 1 : 0.85,
              scale: studyModeState.showingCard ? 1 : 0.98 
            }}
            transition={{ duration: 0.3 }}
          >
            <motion.div 
              className="inline-flex items-center gap-3 px-6 py-3 rounded-2xl border-2"
              style={{ 
                backgroundColor: studyModeState.showingCard 
                  ? `${getLuminance(primaryColor) > 0.5 ? textColor : primaryColor}15`
                  : `${getLuminance(primaryColor) > 0.5 ? '#6B7280' : '#9CA3AF'}15`,
                borderColor: studyModeState.showingCard 
                  ? `${getLuminance(primaryColor) > 0.5 ? textColor : primaryColor}30`
                  : `${getLuminance(primaryColor) > 0.5 ? '#6B7280' : '#9CA3AF'}30`
              }}
              animate={{
                scale: studyModeState.showingCard ? [1, 1.02, 1] : 1
              }}
              transition={{
                duration: 2,
                repeat: studyModeState.showingCard ? Infinity : 0,
                repeatType: "reverse"
              }}
            >
              <motion.div 
                className="text-2xl"
                animate={{
                  rotate: studyModeState.showingCard ? [0, 10, -10, 0] : 0
                }}
                transition={{
                  duration: 1,
                  repeat: studyModeState.showingCard ? Infinity : 0,
                  repeatType: "reverse"
                }}
              >
                {studyModeState.showingCard ? '👀' : '⏳'}
              </motion.div>
              <div className="text-lg font-bold" style={{ 
                color: studyModeState.showingCard 
                  ? (getLuminance(primaryColor) > 0.5 ? textColor : primaryColor)
                  : (getLuminance(primaryColor) > 0.5 ? '#6B7280' : '#9CA3AF')
              }}>
                {studyModeState.showingCard 
                  ? 'Onthoud deze kaart en zijn positie!' 
                  : 'Volgende kaart wordt zo getoond...'
                }
              </div>
            </motion.div>
          </motion.div>
        </motion.div>
      </div>
    );
  }

  // 🎯 Ready to Match Screen with Countdown
  if (gamePhase === 'study-complete' || gamePhase === 'countdown') {
    return (
      <motion.div 
        className="text-center py-12"
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
      >
        <div className="max-w-md mx-auto">
          <motion.div 
            className="rounded-2xl p-8 mb-8 shadow-lg border-2"
            style={{ 
              backgroundColor: getLuminance(primaryColor) > 0.5 ? primaryColor : textColor,
              borderColor: `${getLuminance(primaryColor) > 0.5 ? primaryColor : textColor}30`,
              color: getLuminance(primaryColor) > 0.5 ? textColor : primaryColor
            }}
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            {/* Success celebration - binnen container */}
            <motion.div 
              className="text-8xl mb-6"
              animate={{ 
                rotate: [0, 10, -10, 0],
                scale: [1, 1.2, 1]
              }}
              transition={{ 
                duration: 1,
                repeat: Infinity,
                repeatType: "reverse"
              }}
            >
              🎯
            </motion.div>
            
            <h1 className="text-5xl font-bold mb-4">
              Klaar om te matchen?!
            </h1>
            
            {gamePhase === 'study-complete' && (
              <p className="text-xl mb-8 opacity-80">
                Je hebt alle {studyModeState.totalCards} kaartjes bestudeerd!
              </p>
            )}
            
            {gamePhase === 'countdown' && (
              <p className="text-xl mb-8 opacity-80">
                Laten we direct beginnen!
              </p>
            )}
            
            {/* Countdown display */}
            {countdown && (
              <motion.div
                className={`${countdown === 'START!' ? 'w-48 h-32' : 'w-32 h-32'} mx-auto rounded-full flex items-center justify-center mb-4`}
                style={{ backgroundColor: getLuminance(primaryColor) > 0.5 ? primaryColor : textColor }}
                initial={{ scale: 0 }}
                animate={{ scale: [0, 1.3, 1] }}
                transition={{ duration: 0.6, type: "tween", ease: "backOut" }}
                key={countdown}
              >
                <div
                  className={`${countdown === 'START!' ? 'text-3xl' : 'text-5xl'} font-black`}
                  style={{ color: getLuminance(primaryColor) > 0.5 ? textColor : primaryColor }}
                >
                  {countdown}
                </div>
              </motion.div>
            )}
            
            {countdown === 'START!' && (
              <motion.p 
                className="text-2xl font-bold"
                animate={{ scale: [1, 1.1, 1] }}
                transition={{ duration: 0.5 }}
              >
                Vind alle paren!
              </motion.p>
            )}
          </motion.div>
        </div>
      </motion.div>
    );
  }

  // 🎮 Main Memory Game UI
  if (gamePhase === 'playing') {
    return (
      <div className="max-w-6xl mx-auto p-6">
        {/* CSS for Progress Bar Animations */}
        <style jsx>{`
          @keyframes shine {
            0% { transform: translateX(-100%); }
            50% { transform: translateX(100%); }
            100% { transform: translateX(100%); }
          }
        `}</style>
        
        {/* Game Header Container with Stats */}
        <motion.div 
          className="max-w-4xl mx-auto mb-8 rounded-2xl p-6 shadow-lg border-2"
          style={{ 
            backgroundColor: getLuminance(primaryColor) > 0.5 ? primaryColor : textColor,
            borderColor: `${getLuminance(primaryColor) > 0.5 ? primaryColor : textColor}30`
          }}
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          {/* Game Title */}
          <motion.div 
            className="text-center mb-6"
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <h3 className="text-2xl font-bold" style={{ 
              color: getLuminance(primaryColor) > 0.5 ? textColor : primaryColor
            }}>
              {getLevelName(currentLevel)} Memory Game
            </h3>
          </motion.div>
          
          {/* Timer Display */}
          <motion.div 
            className="text-center mb-6"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.4 }}
          >
            <div 
              className={`text-4xl font-bold mb-3 transition-all duration-300 ${
                timeRemaining <= 3 ? 'animate-pulse' : ''
              }`}
              style={{ 
                color: timeRemaining <= 3 
                  ? '#EF4444' 
                  : (getLuminance(primaryColor) > 0.5 ? textColor : primaryColor)
              }}
            >
              {timeRemaining}s
            </div>
            <div className="w-64 mx-auto bg-gray-200 bg-opacity-30 rounded-full h-3">
              <div 
                className="h-3 rounded-full transition-all duration-1000"
                style={{ 
                  width: `${(timeRemaining / calculateTimeLimit(currentLevel)) * 100}%`,
                  backgroundColor: timeRemaining <= 3 
                    ? '#EF4444' 
                    : (getLuminance(primaryColor) > 0.5 ? textColor : primaryColor)
                }}
              ></div>
            </div>
          </motion.div>
          
          {/* Level Progress Stats */}
          <motion.div 
            className="flex justify-center gap-8"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.6 }}
          >
            <div className="text-center">
              <div className="text-xl font-bold mb-1" style={{ 
                color: getLuminance(primaryColor) > 0.5 ? textColor : primaryColor
              }}>
                {matchedPairs.length} / {getPairCountForLevel(currentLevel)}
              </div>
              <div className="text-sm font-medium opacity-80" style={{ 
                color: getLuminance(primaryColor) > 0.5 ? textColor : primaryColor
              }}>
                Paren
              </div>
            </div>
            <div className="text-center">
              <div className="text-xl font-bold mb-1" style={{ 
                color: getLuminance(primaryColor) > 0.5 ? textColor : primaryColor
              }}>
                {moves}
              </div>
              <div className="text-sm font-medium opacity-80" style={{ 
                color: getLuminance(primaryColor) > 0.5 ? textColor : primaryColor
              }}>
                Zetten
              </div>
            </div>
            <div className="text-center">
              <div className="text-xl font-bold mb-1" style={{ 
                color: getLuminance(primaryColor) > 0.5 ? textColor : primaryColor
              }}>
                Level {currentLevel}
              </div>
              <div className={`text-sm ${getTextColor()}`}>
                ⏰ {formatTime(timeRemaining)}
              </div>
            </div>
          </motion.div>
        </motion.div>

        {/* Memory Card Grid */}
        <motion.div 
          className={`grid ${getGridCols()} gap-4 max-w-5xl mx-auto mb-8 px-4`}
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, type: "spring", stiffness: 100 }}
        >
          {gameCards.map((card) => {
            const isFlipped = card.isMatched || flippedCards.includes(card.id);
            
            // 🌈 Paar-kleuring voor educatieve victory/failed screen
            const pairColor = getPairColor(card.pairId);
            const isVictoryMode = String(gamePhase) === 'completed';
            const isFailedMode = String(gamePhase) === 'failed';
            const isEducationalMode = isVictoryMode || isFailedMode;
            
            // 🎨 Dynamic styling gebaseerd op educational mode (victory of failed)
            const cardBackgroundColor = isEducationalMode && card.isMatched 
              ? `${pairColor}20` // Light tint van paar kleur
              : 'white';
            const cardBorderColor = isEducationalMode && card.isMatched 
              ? pairColor // Bright paar kleur voor border
              : '#CBD5E1';
            
            // 🎨 BEAUTIFUL MEMORY CARD with 3D Flip Animation
            return (
              <motion.div
                key={card.id}
                className="aspect-square cursor-pointer relative"
                onClick={() => handleCardClick(card.id)}
                whileHover={!card.isMatched ? { scale: 1.02, y: -2 } : {}}
                whileTap={!card.isMatched ? { scale: 0.98 } : {}}
                animate={card.isMatched ? {
                  rotate: [0, 360],
                  y: [0, -5]
                } : {}}
                transition={{ type: "spring", stiffness: 400, damping: 17 }}
                style={{ perspective: '1000px' }}
              >
                <motion.div
                  className="w-full h-full relative"
                  animate={{ rotateY: isFlipped ? 180 : 0 }}
                  transition={{ duration: 0.7, type: "spring", stiffness: 100, damping: 15 }}
                  style={{ 
                    transformStyle: 'preserve-3d',
                    transformOrigin: 'center center'
                  }}
                >
                  {/* 🧠 BACK SIDE - Face Down */}
                  <div 
                    className="absolute inset-0 w-full h-full rounded-2xl flex items-center justify-center"
                    style={{
                      backfaceVisibility: 'hidden',
                      backgroundColor: cardBackgroundColor,
                      border: `3px solid ${cardBorderColor}`,
                      boxShadow: isEducationalMode && card.isMatched 
                        ? `0 8px 25px -5px ${pairColor}40, 0 8px 10px -6px ${pairColor}20`
                        : `0 8px 25px -5px ${primaryColor}20, 0 8px 10px -6px ${primaryColor}10`,
                    }}
                  >
                    <div className="text-center">
                      <div className="w-32 h-32 mx-auto flex items-center justify-center">
                        <img 
                          src={logoUrl?.trim() || 'https://aivoordocenten.nl/wp-content/uploads/2025/05/ai-voor-docenten-logo.png'} 
                          alt="Logo"
                          className="w-full h-full object-contain rounded-lg"
                          onError={(e) => {
                            // Fallback naar AI voor Docenten logo als de URL faalt
                            const target = e.target as HTMLImageElement;
                            if (target.src !== 'https://aivoordocenten.nl/wp-content/uploads/2025/05/ai-voor-docenten-logo.png') {
                              target.src = 'https://aivoordocenten.nl/wp-content/uploads/2025/05/ai-voor-docenten-logo.png';
                            }
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* 🎯 FRONT SIDE - Face Up with Content */}
                  <div 
                    className="absolute inset-0 w-full h-full rounded-2xl flex items-center justify-center p-4"
                    style={{
                      backfaceVisibility: 'hidden',
                      transform: 'rotateY(180deg)',
                      background: card.isMatched 
                        ? isEducationalMode 
                          ? `linear-gradient(135deg, ${pairColor} 0%, ${pairColor}CC 100%)`
                          : (getLuminance(primaryColor) > 0.5 ? primaryColor : textColor)
                        : (getLuminance(primaryColor) > 0.5 ? primaryColor : textColor),
                      border: `3px solid ${card.isMatched 
                        ? isEducationalMode 
                          ? pairColor 
                          : primaryColor
                        : cardBorderColor}`,
                      boxShadow: card.isMatched 
                        ? isEducationalMode 
                          ? `0 8px 25px -5px ${pairColor}50, 0 8px 10px -6px ${pairColor}30`
                          : `0 8px 25px -5px ${primaryColor}50, 0 8px 10px -6px ${primaryColor}30`
                        : `0 8px 25px -5px ${primaryColor}20, 0 8px 10px -6px ${primaryColor}10`,
                    }}
                  >
                    <div 
                      className="text-center w-full h-full flex items-center justify-center"
                      style={{
                        color: card.isMatched 
                          ? (isEducationalMode 
                            ? (getLuminance(pairColor) > 0.5 ? textColor : '#FFFFFF')
                            : (getLuminance(primaryColor) > 0.5 ? textColor : primaryColor))
                          : (getLuminance(primaryColor) > 0.5 ? textColor : primaryColor),
                      }}
                    >
                      <div 
                        className="font-bold leading-tight"
                        style={{
                          fontSize: getOptimalFontSize(card.content, 'small'),
                          textShadow: card.isMatched ? '0 2px 4px rgba(0,0,0,0.2)' : 'none',
                          wordBreak: 'break-word',
                          hyphens: 'auto',
                          lineHeight: '1.2',
                          overflow: 'hidden',
                          display: '-webkit-box',
                          WebkitLineClamp: 4,
                          WebkitBoxOrient: 'vertical'
                        }}
                      >
                        {card.content || 'Geen inhoud'}
                      </div>
                    </div>
                  </div>
                </motion.div>
              </motion.div>
            );
          })}
        </motion.div>

        {/* Game Instructions & Reset */}
        <div className="flex flex-col items-center gap-4">
          {/* Tip Container */}
          <motion.div 
            className="inline-block px-6 py-3 rounded-2xl shadow-md border-2"
            style={{
              backgroundColor: getLuminance(primaryColor) > 0.5 ? primaryColor : textColor,
              borderColor: `${getLuminance(primaryColor) > 0.5 ? primaryColor : textColor}30`,
              color: getLuminance(primaryColor) > 0.5 ? textColor : primaryColor
            }}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="flex items-center gap-2">
              <span className="text-lg">💡</span>
              <span className="text-sm font-medium">
                Tip: Klik op kaarten om ze om te draaien. Vind paren door de bijpassende term en definitie te vinden!
              </span>
            </div>
          </motion.div>
          
          {/* Restart Button */}
          <motion.button
            onClick={retryLevel}
            className="px-8 py-3 rounded-2xl font-semibold text-sm transition-all duration-300 shadow-md border-2"
            style={{
              backgroundColor: getLuminance(primaryColor) > 0.5 ? primaryColor : textColor,
              borderColor: `${getLuminance(primaryColor) > 0.5 ? primaryColor : textColor}30`,
              color: getLuminance(primaryColor) > 0.5 ? textColor : primaryColor
            }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.98 }}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            🔄 Opnieuw beginnen
          </motion.button>
        </div>
      </div>
    );
  }

  // 🏆 Victory Screen Component
  const VictoryScreen = () => {
    const canAdvance = currentLevel < getMaxLevel();
    return (
      <motion.div 
        className="text-center py-12 mt-8"
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
      >
        <div className="max-w-lg mx-auto">
          {/* Main container volgens kleurregels - met educatieve tekst erin */}
          <motion.div 
            className="rounded-2xl p-8 mb-8 shadow-lg border-2"
            style={{ 
              backgroundColor: getLuminance(primaryColor) > 0.5 ? primaryColor : textColor,
              borderColor: `${getLuminance(primaryColor) > 0.5 ? primaryColor : textColor}30`,
              color: getLuminance(primaryColor) > 0.5 ? textColor : primaryColor
            }}
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            <div className="text-8xl mb-6">🎉</div>
            <div className="text-4xl font-bold text-green-600 mb-4">
              Level {currentLevel} Voltooid!
            </div>
            <div className="text-xl mb-6 opacity-90">
              Je hebt alle {getPairCountForLevel(currentLevel)} paren gevonden!
            </div>
            
            {/* Educatieve tekst over paar-kleuring - binnen hoofdcontainer */}
            <motion.div 
              className="mb-6 p-4 rounded-xl shadow-md border-2" 
              style={{ 
                backgroundColor: getLuminance(primaryColor) > 0.5 ? textColor : primaryColor,
                borderColor: `${getLuminance(primaryColor) > 0.5 ? textColor : primaryColor}30`,
                color: getLuminance(primaryColor) > 0.5 ? primaryColor : textColor
              }}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
            >
              <h3 className="text-lg font-bold mb-2">
                🎯 Bekijk je gevonden paren!
              </h3>
              <p className="text-sm opacity-80">
                Elk paar heeft nu dezelfde kleur. Zo kun je zien welke kaartjes bij elkaar horen!
              </p>
            </motion.div>
            
            {/* Stats met juiste kleuren */}
            <div className="flex justify-center gap-8 mb-8">
              <div 
                className="text-center px-4 py-3 rounded-xl border-2"
                style={{
                  borderColor: getLuminance(primaryColor) > 0.5 ? textColor : primaryColor
                }}
              >
                <div 
                  className="text-2xl font-bold"
                  style={{ 
                    color: getLuminance(primaryColor) > 0.5 ? textColor : primaryColor 
                  }}
                >
                  {matchedPairs.length}
                </div>
                <div className="text-sm" style={{ color: textColor }}>
                  Paren gevonden
                </div>
              </div>
              <div 
                className="text-center px-4 py-3 rounded-xl border-2"
                style={{
                  borderColor: getLuminance(primaryColor) > 0.5 ? textColor : primaryColor
                }}
              >
                <div 
                  className="text-2xl font-bold"
                  style={{ 
                    color: getLuminance(primaryColor) > 0.5 ? textColor : primaryColor 
                  }}
                >
                  {moves}
                </div>
                <div className="text-sm opacity-75">
                  Zetten gedaan
                </div>
              </div>
              <div 
                className="text-center px-4 py-3 rounded-xl border-2"
                style={{
                  borderColor: getLuminance(primaryColor) > 0.5 ? textColor : primaryColor
                }}
              >
                <div 
                  className="text-2xl font-bold"
                  style={{ 
                    color: getLuminance(primaryColor) > 0.5 ? textColor : primaryColor 
                  }}
                >
                  {score}%
                </div>
                <div className="text-sm" style={{ color: textColor }}>
                  Efficiency
                </div>
              </div>
            </div>
            
            {/* Buttons volgens kleurregels */}
            <div className="space-y-4">
              {canAdvance ? (
                <motion.button
                  onClick={advanceToNextLevel}
                  className="w-full px-8 py-4 rounded-xl font-bold text-lg transition-all duration-300 shadow-md border-2"
                  style={{
                    backgroundColor: getLuminance(primaryColor) > 0.5 ? textColor : primaryColor,
                    borderColor: `${getLuminance(primaryColor) > 0.5 ? textColor : primaryColor}30`,
                    color: getLuminance(primaryColor) > 0.5 ? primaryColor : textColor
                  }}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  🚀 Level {currentLevel + 1} - {getPairCountForLevel(currentLevel + 1)} paren
                </motion.button>
              ) : (
                <EpicFinalScreen />
              )}
              <motion.button
                onClick={retryLevel}
                className="w-full px-6 py-3 rounded-xl font-medium transition-all duration-300 border-2"
                style={{
                  borderColor: getLuminance(primaryColor) > 0.5 ? textColor : primaryColor,
                  color: getLuminance(primaryColor) > 0.5 ? textColor : primaryColor,
                  backgroundColor: 'transparent'
                }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                🔄 Level {currentLevel} opnieuw
              </motion.button>
            </div>
          </motion.div>
        </div>
      </motion.div>
    );
  };

  // ❌ Failed Screen Component
  const FailedScreen = () => {
    return (
      <motion.div 
        className="text-center py-12 mt-8"
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
      >
        <div className="max-w-lg mx-auto">
          {/* Main container volgens kleurregels */}
          <motion.div 
            className="rounded-2xl p-8 mb-8 shadow-lg border-2"
            style={{ 
              backgroundColor: getLuminance(primaryColor) > 0.5 ? primaryColor : textColor,
              borderColor: `${getLuminance(primaryColor) > 0.5 ? primaryColor : textColor}30`,
              color: getLuminance(primaryColor) > 0.5 ? textColor : primaryColor
            }}
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            <div className="text-8xl mb-6">⏰</div>
            <div className="text-4xl font-bold text-red-500 mb-4">Tijd om!</div>
            
            {/* Educatieve tekst over paar-kleuring - binnen hoofdcontainer */}
            <motion.div 
              className="mb-6 p-4 rounded-xl shadow-md border-2" 
              style={{ 
                backgroundColor: getLuminance(primaryColor) > 0.5 ? textColor : primaryColor,
                borderColor: `${getLuminance(primaryColor) > 0.5 ? textColor : primaryColor}30`,
                color: getLuminance(primaryColor) > 0.5 ? primaryColor : textColor
              }}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
            >
              <h3 className="text-xl font-bold mb-2">
                🎯 Bekijk je gevonden paren!
              </h3>
              <p className="text-sm opacity-80">
                Je hebt al {matchedPairs.length} paren gevonden! Elk paar heeft dezelfde kleur. Probeer het opnieuw!
              </p>
            </motion.div>
            <div className="text-xl mb-6 opacity-90">
              Level {currentLevel} was te uitdagend deze keer. Probeer het opnieuw!
            </div>
            
            {/* Stats met juiste kleuren */}
            <div className="flex justify-center gap-8 mb-8">
              <div 
                className="text-center px-4 py-3 rounded-xl border-2"
                style={{
                  borderColor: getLuminance(primaryColor) > 0.5 ? textColor : primaryColor
                }}
              >
                <div 
                  className="text-2xl font-bold"
                  style={{ 
                    color: getLuminance(primaryColor) > 0.5 ? textColor : primaryColor 
                  }}
                >
                  {matchedPairs.length}/{getPairCountForLevel(currentLevel)}
                </div>
                <div className="text-sm opacity-75">
                  Paren gevonden
                </div>
              </div>
              <div 
                className="text-center px-4 py-3 rounded-xl border-2"
                style={{
                  borderColor: getLuminance(primaryColor) > 0.5 ? textColor : primaryColor
                }}
              >
                <div 
                  className="text-2xl font-bold"
                  style={{ 
                    color: getLuminance(primaryColor) > 0.5 ? textColor : primaryColor 
                  }}
                >
                  {moves}
                </div>
                <div className="text-sm opacity-75">
                  Zetten gedaan
                </div>
              </div>
            </div>
            
            {/* Buttons volgens kleurregels */}
            <div className="space-y-4">
              <motion.button
                onClick={retryLevel}
                className="w-full px-8 py-4 rounded-xl font-bold text-lg transition-all duration-300 shadow-md border-2"
                style={{
                  backgroundColor: getLuminance(primaryColor) > 0.5 ? textColor : primaryColor,
                  borderColor: `${getLuminance(primaryColor) > 0.5 ? textColor : primaryColor}30`,
                  color: getLuminance(primaryColor) > 0.5 ? primaryColor : textColor
                }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                🔄 Probeer Level {currentLevel} opnieuw
              </motion.button>
              
              {currentLevel > 1 && (
                <motion.button
                  onClick={() => setCurrentLevel(currentLevel - 1)}
                  className="w-full px-6 py-3 rounded-xl font-medium transition-all duration-300 border-2"
                  style={{
                    borderColor: getLuminance(primaryColor) > 0.5 ? textColor : primaryColor,
                    color: getLuminance(primaryColor) > 0.5 ? textColor : primaryColor,
                    backgroundColor: 'transparent'
                  }}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  ⬅️ Terug naar Level {currentLevel - 1}
                </motion.button>
              )}
            </div>
          </motion.div>
        </div>
      </motion.div>
    );
  };

  // 🎉 EPISCH EINDSCHERM - MEMORY MASTER!
  const EpicFinalScreen = () => {
    // Random selectie van lofrede en gif
    const epicEndingMessages = [
      {
        title: "🏆 MEMORY MASTER SUPREME! 🏆",
        message: "Je hebt het onmogelijke gedaan! Alle levels voltooid met perfecte precisie. Je geheugen is legendarisch!",
        emoji: "👑"
      },
      {
        title: "🧠 ULTIMATE BRAIN CHAMPION! 🧠", 
        message: "Wauw! Je hebt bewezen dat je geheugen onverslaanbaar is. Dit is een prestatie voor de geschiedenisboeken!",
        emoji: "🎯"
      },
      {
        title: "⚡ MEMORY LIGHTNING GOD! ⚡",
        message: "Bliksemsnelle reflexen en perfect geheugen! Je hebt alle uitdagingen overwonnen als een echte held!",
        emoji: "🚀"
      }
    ];
    
    const successGifs = [
      'https://media.giphy.com/media/3o7abAHdYvZdBNnGZq/giphy.gif',
      'https://media.giphy.com/media/l0MYxV67vfFH6QkGk/giphy.gif', 
      'https://media.giphy.com/media/26u4cqiYI30juCOGY/giphy.gif'
    ];
    
    const randomMessage = epicEndingMessages[Math.floor(Math.random() * epicEndingMessages.length)];
    const randomGif = successGifs[Math.floor(Math.random() * successGifs.length)];
    
    return (
      <motion.div 
        className="text-center py-16 px-8"
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.8, type: "spring" }}
      >
        <div className="max-w-4xl mx-auto">
          {/* Main Epic Container */}
          <motion.div 
            className="rounded-3xl p-12 mb-8 shadow-2xl border-4 relative overflow-hidden"
            style={{ 
              backgroundColor: getLuminance(primaryColor) > 0.5 ? textColor : primaryColor,
              borderColor: getLuminance(primaryColor) > 0.5 ? primaryColor : textColor,
              color: getLuminance(primaryColor) > 0.5 ? primaryColor : textColor
            }}
            initial={{ y: 50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 1, delay: 0.3 }}
          >
            {/* Animated background sparkles */}
            <div className="absolute inset-0 pointer-events-none">
              {[...Array(20)].map((_, i) => (
                <motion.div
                  key={i}
                  className="absolute text-yellow-400 text-2xl"
                  style={{
                    left: `${Math.random() * 100}%`,
                    top: `${Math.random() * 100}%`,
                  }}
                  animate={{
                    scale: [0, 1, 0],
                    rotate: [0, 180, 360],
                    opacity: [0, 1, 0]
                  }}
                  transition={{
                    duration: 3,
                    repeat: Infinity,
                    delay: Math.random() * 2
                  }}
                >
                  ✨
                </motion.div>
              ))}
            </div>

            {/* Success GIF */}
            <motion.div 
              className="mb-8"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ duration: 0.6, delay: 0.5 }}
            >
              <img 
                src={randomGif} 
                alt="Success celebration" 
                className="w-48 h-48 mx-auto rounded-2xl shadow-lg border-4"
                style={{ borderColor: getLuminance(primaryColor) > 0.5 ? primaryColor : textColor }}
              />
            </motion.div>

            {/* Epic Title - Responsive font sizing */}
            <motion.div 
              className="font-black mb-6 bg-gradient-to-r from-yellow-400 via-red-500 to-pink-500 bg-clip-text text-transparent leading-tight text-center"
              style={{
                fontSize: 'clamp(2rem, 8vw, 4rem)', // Min 2rem (32px), scales with viewport, max 4rem (64px)
              }}
              initial={{ x: -100, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ duration: 0.8, delay: 0.7 }}
            >
              {randomMessage.title}
            </motion.div>

            {/* Epic Message */}
            <motion.div 
              className="text-xl leading-relaxed mb-8 font-semibold max-w-3xl mx-auto"
              initial={{ x: 100, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ duration: 0.8, delay: 0.9 }}
            >
              {randomMessage.message}
            </motion.div>

            {/* Stats Section - Twee perfecte containers */}
            <motion.div 
              className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8 max-w-2xl mx-auto"
              initial={{ y: 50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.6, delay: 1.1 }}
            >
              <div 
                className="p-6 rounded-2xl border-3 shadow-lg text-center min-h-[120px] flex flex-col justify-center"
                style={{
                  borderColor: getLuminance(primaryColor) > 0.5 ? primaryColor : textColor,
                  backgroundColor: getLuminance(primaryColor) > 0.5 ? primaryColor + '20' : textColor + '20',
                  color: getLuminance(primaryColor) > 0.5 ? primaryColor : textColor
                }}
              >
                <div className="text-4xl mb-2">🎯</div>
                <div className="text-lg font-bold mb-1">{getMaxLevel()}</div>
                <div className="text-sm" style={{ color: textColor }}>Levels voltooid</div>
              </div>
              <div 
                className="p-6 rounded-2xl border-3 shadow-lg text-center min-h-[120px] flex flex-col justify-center"
                style={{
                  borderColor: getLuminance(primaryColor) > 0.5 ? primaryColor : textColor,
                  backgroundColor: getLuminance(primaryColor) > 0.5 ? primaryColor + '20' : textColor + '20',
                  color: getLuminance(primaryColor) > 0.5 ? primaryColor : textColor
                }}
              >
                <div className="text-4xl mb-2">🧠</div>
                <div className="text-lg font-bold mb-1">100%</div>
                <div className="text-sm" style={{ color: textColor }}>Memory Master</div>
              </div>
            </motion.div>

            {/* Final Epic Emoji */}
            <motion.div 
              className="text-8xl mb-4"
              animate={{
                scale: [1, 1.2, 1],
                rotate: [0, 10, -10, 0]
              }}
              transition={{
                duration: 2,
                repeat: Infinity,
                ease: "easeInOut"
              }}
            >
              {randomMessage.emoji}
            </motion.div>

            {/* Play Again Button */}
            <motion.button
              onClick={() => {
                setCurrentLevel(1);
                setGamePhase('ready');
                setMatchedPairs([]);
                setMoves(0);
                setTimeRemaining(calculateTimeLimit(1));
              }}
              className="px-12 py-4 rounded-2xl font-bold text-xl transition-all duration-300 shadow-xl border-3"
              style={{
                backgroundColor: getLuminance(primaryColor) > 0.5 ? primaryColor : textColor,
                borderColor: getLuminance(primaryColor) > 0.5 ? textColor : primaryColor,
                color: getLuminance(primaryColor) > 0.5 ? textColor : primaryColor
              }}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              initial={{ y: 30, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.6, delay: 1.3 }}
            >
              🎮 Speel Opnieuw - Begin bij Level 1
            </motion.button>
          </motion.div>
        </div>
      </motion.div>
    );
  };

  // 🎉 Victory Screen - Toon onder de grid voor educatief effect
  if (gamePhase === 'completed') {
    return (
      <div className="max-w-6xl mx-auto p-6">
        {/* CSS for Progress Bar Animations */}
        <style jsx>{`
          @keyframes shine {
            0% { transform: translateX(-100%); }
            50% { transform: translateX(100%); }
            100% { transform: translateX(100%); }
          }
        `}</style>
        
        {/* Memory Card Grid with educational coloring */}
        <motion.div 
          className={`grid ${getGridCols()} gap-4 max-w-5xl mx-auto mb-8 px-4`}
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, type: "spring", stiffness: 100 }}
        >
          {gameCards.map((card) => {
            const isFlipped = card.isMatched || flippedCards.includes(card.id);
            
            // 🌈 Paar-kleuring voor educatieve victory screen
            const pairColor = getPairColor(card.pairId);
            const isEducationalMode = true; // Always true for victory mode
            
            // 🎨 Dynamic styling gebaseerd op educational mode
            const cardBackgroundColor = card.isMatched 
              ? `${pairColor}20` // Light tint van paar kleur
              : 'white';
            const cardBorderColor = card.isMatched 
              ? pairColor // Bright paar kleur voor border
              : '#CBD5E1';
            
            return (
              <motion.div
                key={card.id}
                className="aspect-square relative"
                animate={card.isMatched ? {
                  rotate: [0, 360],
                  y: [0, -5]
                } : {}}
                transition={{ type: "spring", stiffness: 400, damping: 17 }}
                style={{ perspective: '1000px' }}
              >
                <motion.div
                  className="w-full h-full relative"
                  animate={{ rotateY: isFlipped ? 180 : 0 }}
                  transition={{ duration: 0.7, type: "spring", stiffness: 100, damping: 15 }}
                  style={{ 
                    transformStyle: 'preserve-3d',
                    transformOrigin: 'center center'
                  }}
                >
                  {/* 🧠 BACK SIDE - Face Down */}
                  <div 
                    className="absolute inset-0 w-full h-full rounded-2xl flex items-center justify-center"
                    style={{
                      backfaceVisibility: 'hidden',
                      backgroundColor: cardBackgroundColor,
                      border: `3px solid ${cardBorderColor}`,
                      boxShadow: card.isMatched 
                        ? `0 8px 25px -5px ${pairColor}40, 0 8px 10px -6px ${pairColor}20`
                        : `0 8px 25px -5px ${primaryColor}20, 0 8px 10px -6px ${primaryColor}10`,
                    }}
                  >
                    <div className="text-center">
                      <div className="w-32 h-32 mx-auto flex items-center justify-center">
                        <img 
                          src={logoUrl?.trim() || 'https://aivoordocenten.nl/wp-content/uploads/2025/05/ai-voor-docenten-logo.png'} 
                          alt="Logo"
                          className="w-full h-full object-contain rounded-lg"
                          onError={(e) => {
                            const target = e.target as HTMLImageElement;
                            if (target.src !== 'https://aivoordocenten.nl/wp-content/uploads/2025/05/ai-voor-docenten-logo.png') {
                              target.src = 'https://aivoordocenten.nl/wp-content/uploads/2025/05/ai-voor-docenten-logo.png';
                            }
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* 🎯 FRONT SIDE - Face Up with Content */}
                  <div 
                    className="absolute inset-0 w-full h-full rounded-2xl flex items-center justify-center p-4"
                    style={{
                      backfaceVisibility: 'hidden',
                      transform: 'rotateY(180deg)',
                      background: card.isMatched 
                        ? `linear-gradient(135deg, ${pairColor} 0%, ${pairColor}CC 100%)`
                        : (getLuminance(primaryColor) > 0.5 ? primaryColor : textColor),
                      border: `3px solid ${card.isMatched ? pairColor : cardBorderColor}`,
                      boxShadow: card.isMatched 
                        ? `0 8px 25px -5px ${pairColor}50, 0 8px 10px -6px ${pairColor}30`
                        : `0 8px 25px -5px ${primaryColor}20, 0 8px 10px -6px ${primaryColor}10`,
                    }}
                  >
                    <div 
                      className="text-center w-full h-full flex items-center justify-center"
                      style={{
                        color: card.isMatched 
                          ? (getLuminance(pairColor) > 0.5 ? textColor : '#FFFFFF')
                          : (getLuminance(primaryColor) > 0.5 ? textColor : primaryColor),
                      }}
                    >
                      <div 
                        className="font-bold leading-tight"
                        style={{
                          fontSize: getOptimalFontSize(card.content, 'small'),
                          textShadow: card.isMatched ? '0 2px 4px rgba(0,0,0,0.2)' : 'none',
                          wordBreak: 'break-word',
                          hyphens: 'auto',
                          lineHeight: '1.2',
                          overflow: 'hidden',
                          display: '-webkit-box',
                          WebkitLineClamp: 4,
                          WebkitBoxOrient: 'vertical'
                        }}
                      >
                        {card.content || 'Geen inhoud'}
                      </div>
                    </div>
                  </div>
                </motion.div>
              </motion.div>
            );
          })}
        </motion.div>

        <VictoryScreen />
      </div>
    );
  }

  // ⏰ Failed Screen - Toon onder de grid voor educatief effect
  if (gamePhase === 'failed') {
    return (
      <div className="max-w-6xl mx-auto p-6">
        {/* CSS for Progress Bar Animations */}
        <style jsx>{`
          @keyframes shine {
            0% { transform: translateX(-100%); }
            50% { transform: translateX(100%); }
            100% { transform: translateX(100%); }
          }
        `}</style>
        
        {/* Memory Card Grid with educational coloring */}
        <motion.div 
          className={`grid ${getGridCols()} gap-4 max-w-5xl mx-auto mb-8 px-4`}
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, type: "spring", stiffness: 100 }}
        >
          {gameCards.map((card) => {
            const isFlipped = card.isMatched || flippedCards.includes(card.id);
            
            // 🌈 Paar-kleuring voor educatieve failed screen
            const pairColor = getPairColor(card.pairId);
            const isEducationalMode = true; // Always true for failed mode
            
            // 🎨 Dynamic styling gebaseerd op educational mode
            const cardBackgroundColor = card.isMatched 
              ? `${pairColor}20` // Light tint van paar kleur
              : 'white';
            const cardBorderColor = card.isMatched 
              ? pairColor // Bright paar kleur voor border
              : '#CBD5E1';
            
            return (
              <motion.div
                key={card.id}
                className="aspect-square relative"
                animate={card.isMatched ? {
                  rotate: [0, 360],
                  y: [0, -5]
                } : {}}
                transition={{ type: "spring", stiffness: 400, damping: 17 }}
                style={{ perspective: '1000px' }}
              >
                <motion.div
                  className="w-full h-full relative"
                  animate={{ rotateY: isFlipped ? 180 : 0 }}
                  transition={{ duration: 0.7, type: "spring", stiffness: 100, damping: 15 }}
                  style={{ 
                    transformStyle: 'preserve-3d',
                    transformOrigin: 'center center'
                  }}
                >
                  {/* 🧠 BACK SIDE - Face Down */}
                  <div 
                    className="absolute inset-0 w-full h-full rounded-2xl flex items-center justify-center"
                    style={{
                      backfaceVisibility: 'hidden',
                      backgroundColor: cardBackgroundColor,
                      border: `3px solid ${cardBorderColor}`,
                      boxShadow: card.isMatched 
                        ? `0 8px 25px -5px ${pairColor}40, 0 8px 10px -6px ${pairColor}20`
                        : `0 8px 25px -5px ${primaryColor}20, 0 8px 10px -6px ${primaryColor}10`,
                    }}
                  >
                    <div className="text-center">
                      <div className="w-32 h-32 mx-auto flex items-center justify-center">
                        <img 
                          src={logoUrl?.trim() || 'https://aivoordocenten.nl/wp-content/uploads/2025/05/ai-voor-docenten-logo.png'} 
                          alt="Logo"
                          className="w-full h-full object-contain rounded-lg"
                          onError={(e) => {
                            const target = e.target as HTMLImageElement;
                            if (target.src !== 'https://aivoordocenten.nl/wp-content/uploads/2025/05/ai-voor-docenten-logo.png') {
                              target.src = 'https://aivoordocenten.nl/wp-content/uploads/2025/05/ai-voor-docenten-logo.png';
                            }
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* 🎯 FRONT SIDE - Face Up with Content */}
                  <div 
                    className="absolute inset-0 w-full h-full rounded-2xl flex items-center justify-center p-4"
                    style={{
                      backfaceVisibility: 'hidden',
                      transform: 'rotateY(180deg)',
                      background: card.isMatched 
                        ? `linear-gradient(135deg, ${pairColor} 0%, ${pairColor}CC 100%)`
                        : (getLuminance(primaryColor) > 0.5 ? primaryColor : textColor),
                      border: `3px solid ${card.isMatched ? pairColor : cardBorderColor}`,
                      boxShadow: card.isMatched 
                        ? `0 8px 25px -5px ${pairColor}50, 0 8px 10px -6px ${pairColor}30`
                        : `0 8px 25px -5px ${primaryColor}20, 0 8px 10px -6px ${primaryColor}10`,
                    }}
                  >
                    <div 
                      className="text-center w-full h-full flex items-center justify-center"
                      style={{
                        color: card.isMatched 
                          ? (getLuminance(pairColor) > 0.5 ? textColor : '#FFFFFF')
                          : (getLuminance(primaryColor) > 0.5 ? textColor : primaryColor),
                      }}
                    >
                      <div 
                        className="font-bold leading-tight"
                        style={{
                          fontSize: getOptimalFontSize(card.content, 'small'),
                          textShadow: card.isMatched ? '0 2px 4px rgba(0,0,0,0.2)' : 'none',
                          wordBreak: 'break-word',
                          hyphens: 'auto',
                          lineHeight: '1.2',
                          overflow: 'hidden',
                          display: '-webkit-box',
                          WebkitLineClamp: 4,
                          WebkitBoxOrient: 'vertical'
                        }}
                      >
                        {card.content || 'Geen inhoud'}
                      </div>
                    </div>
                  </div>
                </motion.div>
              </motion.div>
            );
          })}
        </motion.div>

        <FailedScreen />
      </div>
    );
  }

  // 🖥️ Fallback for other states
  if (String(gamePhase) !== 'ready' && String(gamePhase) !== 'study-countdown') {
    return (
      <div className="max-w-6xl mx-auto p-6">
        <div className="text-center py-12">
          <h2 className="text-2xl font-bold mb-4" style={{ color: primaryColor }}>
            🚧 Memory Game Phase: {gamePhase}
          </h2>
          <p className="text-lg text-gray-600 mb-6">
            De volledige Memory Game implementatie wordt nog ontwikkeld...
          </p>
          <button
            onClick={retryLevel}
            className="px-6 py-3 rounded-lg font-semibold shadow-md"
            style={{ backgroundColor: primaryColor, color: 'white' }}
          >
            🔄 Terug naar Start
          </button>
        </div>
      </div>
    );
  }

  // 🎮 Playing State - Main Game Interface
  return (
    <div className="w-full max-w-6xl mx-auto p-4">
      {/* 📊 Game Header with Progress Bar */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className={`text-2xl font-bold ${getTextColor()}`}>
            🧠 Memory Match Game
          </h2>
          <div className="flex items-center gap-4">
            <div className={`text-sm ${getTextColor()}`}>
              ⏰ {formatTime(timeRemaining)}
            </div>
            <button
              onClick={resetGame}
              className="flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all hover:scale-105"
              style={{ 
                backgroundColor: primaryColor,
                color: 'white'
              }}
            >
              <RotateCcw size={18} />
              Reset
            </button>
          </div>
        </div>
        
        {/* 📈 Progress Bar */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-2">
            <span className={`text-sm font-medium ${getTextColor()}`}>
              Voortgang: {matches}/{cards.length} paren
            </span>
            <span className={`text-sm ${getTextColor()}`}>
              {Math.round(getProgressPercentage())}%
            </span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-3">
            <motion.div
              className="h-3 rounded-full transition-all duration-500"
              style={{ 
                backgroundColor: primaryColor,
                width: `${getProgressPercentage()}%`
              }}
              initial={{ width: 0 }}
              animate={{ width: `${getProgressPercentage()}%` }}
            />
          </div>
        </div>
        
        {/* 🏆 Game Stats */}
        <div className="flex items-center gap-6 text-sm">
          <div className={`flex items-center gap-2 ${getTextColor()}`}>
            <Target size={16} style={{ color: primaryColor }} />
            <span>Pogingen: {attempts}/{getMaxAttempts()}</span>
          </div>
          {attempts > 0 && (
            <div className={`flex items-center gap-2 ${getTextColor()}`}>
              <Star size={16} style={{ color: primaryColor }} />
              <span>Score: {Math.round((matches / attempts) * 100)}%</span>
            </div>
          )}
          <div className={`flex items-center gap-2 ${getTextColor()}`}>
            <Clock size={16} style={{ color: primaryColor }} />
            <span>Tijd: {formatTime(timeRemaining)}</span>
          </div>
        </div>
      </div>

      {/* 🃏 Game Grid */}
      <div className={`grid ${getGridCols()} gap-3 mb-6`}>
        {gameCards.map((card) => (
          <motion.button
            key={card.id}
            onClick={(e) => {
              e.preventDefault(); // Prevent any form submission
              handleCardClick(card.id);
            }}
            className={`
              relative h-24 rounded-lg font-medium text-sm transition-all duration-300 
              hover:scale-105 active:scale-95 cursor-pointer
              ${card.isMatched ? 'opacity-75' : ''}
              ${card.isFlipped || card.isMatched ? '' : 'hover:shadow-lg'}
            `}
            style={{
              backgroundColor: card.isFlipped || card.isMatched ? primaryColor : 'rgba(255,255,255,0.1)',
              border: `2px solid ${card.isMatched ? '#10B981' : primaryColor}`,
              color: card.isFlipped || card.isMatched ? 'white' : getTextColor().includes('white') ? 'white' : '#374151'
            }}
            disabled={isChecking || card.isMatched || card.isFlipped}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <div className="absolute inset-0 flex items-center justify-center p-2">
              {card.isFlipped || card.isMatched ? (
                <span className="text-center break-words leading-tight">
                  {card.content}
                </span>
              ) : (
                <div className="text-2xl opacity-60">
                  ❓
                </div>
              )}
            </div>
            
            {/* ✅ Match indicator */}
            {card.isMatched && (
              <div className="absolute top-1 right-1">
                <CheckCircle size={16} className="text-green-400" />
              </div>
            )}
          </motion.button>
        ))}
      </div>

      {/* 📝 Game Instructions */}
      {matches === 0 && attempts === 0 && (
        <motion.div 
          className={`text-center text-sm ${getTextColor()} opacity-75`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
        >
          <p>Klik op de kaarten om ze om te draaien en zoek de bijpassende paren!</p>
          <p className="mt-1">Match de voorkant van elke flashcard met de bijbehorende achterkant.</p>
        </motion.div>
      )}
    </div>
  );
};

// 🗃️ Flashcard Dual Feedback Mode Buttons Component
interface FlashcardFeedbackModeButtonsProps {
  isRegenerating: boolean;
  onAIFeedback?: (blockType: any, blockId: string, feedback: string) => void;
  onManualModeToggle?: (isManualMode: boolean) => void;
}

const FlashcardFeedbackModeButtons = ({ isRegenerating, onAIFeedback, onManualModeToggle }: FlashcardFeedbackModeButtonsProps) => {
  const [isManualMode, setIsManualMode] = useState(false);

  const handleManualModeToggle = () => {
    const newManualMode = !isManualMode;
    setIsManualMode(newManualMode);
    if (onManualModeToggle) {
      onManualModeToggle(newManualMode);
    }
  };

  return (
    <div className="flex items-center gap-3">
      {/* Manual Mode Toggle Button */}
      <button
        onClick={handleManualModeToggle}
        disabled={isRegenerating}
        className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all duration-300 shadow-lg hover:shadow-xl text-sm font-semibold ${
          isManualMode
            ? 'bg-indigo-600 text-white hover:bg-indigo-700'
            : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
        } ${isRegenerating ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        <Edit3 className="w-4 h-4" />
        ✏️ Handmatige verbetermodus
      </button>

      {/* AI Feedback Button */}
      <FlashcardAIFeedbackButton
        isRegenerating={isRegenerating}
        onFeedback={onAIFeedback}
      />
    </div>
  );
};

// 🗃️ Flashcard AI Feedback Button Component - DIRECT LIKE THEORY
interface FlashcardAIFeedbackButtonProps {
  isRegenerating: boolean;
  onFeedback?: (blockType: any, blockId: string, feedback: string) => void;
}

const FlashcardAIFeedbackButton = ({ isRegenerating, onFeedback }: FlashcardAIFeedbackButtonProps) => {
  const [showModal, setShowModal] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    console.log('🚀 DEBUG: handleSubmit called', {
      hasFeedback: !!feedback.trim(),
      feedback: feedback,
      hasOnFeedback: !!onFeedback,
      onFeedbackType: typeof onFeedback
    });
    
    if (!feedback.trim()) {
      console.log('❌ No feedback text provided');
      return;
    }
    
    if (!onFeedback) {
      console.log('❌ No onFeedback callback provided');
      return;
    }
    
    setIsSubmitting(true);
    try {
      console.log('🚀 Direct feedback submission for flashcards:', feedback);
      onFeedback('flashcards', `flashcards-${Date.now()}`, feedback);
      setFeedback('');
      setShowModal(false);
    } catch (error) {
      console.error('Feedback submission error:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  // 🎮 ESC key functionality for feedback modal
  useEffect(() => {
    const handleEscapeKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && showModal) {
        setShowModal(false)
      }
    }

    if (showModal) {
      document.addEventListener('keydown', handleEscapeKey)
    }

    return () => {
      document.removeEventListener('keydown', handleEscapeKey)
    }
  }, [showModal])

  return (
    <>
      <button
        onClick={() => {
          console.log('🚀 Direct flashcard feedback button clicked!');
          if (!isRegenerating) {
            setShowModal(true);
          }
        }}
        disabled={isRegenerating}
        className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all duration-300 shadow-lg hover:shadow-xl text-sm font-semibold ${
          isRegenerating 
            ? 'bg-gray-400 cursor-not-allowed text-white' 
            : 'bg-purple-600 text-white hover:bg-purple-700'
        }`}
      >
        {isRegenerating ? (
          <>
            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            <span>AI is aan het toveren... 🪄</span>
          </>
        ) : (
          <>
            <MessageCircle className="w-4 h-4" />
            🤖 AI verbetermodus
          </>
        )}
      </button>

      {/* Direct Modal - No Hidden Buttons! */}
      <AnimatePresence>
        {showModal && (
          <motion.div
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowModal(false)}
          >
            <motion.div
              className="bg-white rounded-2xl p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-2xl font-bold text-gray-900 mb-2">
                    💭 Verbeter Flashcards
                  </h3>
                  <p className="text-gray-600">
                    Geef feedback om de flashcards te verbeteren
                  </p>
                </div>
                <button
                  onClick={() => setShowModal(false)}
                  className="w-10 h-10 flex items-center justify-center rounded-lg bg-gray-100 hover:bg-gray-200 transition-colors"
                >
                  <X className="w-5 h-5 text-gray-600" />
                </button>
              </div>

              <div className="mb-6">
                <h4 className="font-semibold text-gray-900 mb-3">💡 Snelle suggesties:</h4>
                <div className="flex flex-wrap gap-2">
                  {[
                    "Vervang de flashcard met term 'X' met term 'Y'",
                    "Bij flashcard 'X' wil ik de definitie veranderen in 'Y'", 
                    "Voeg een flashcard toe met term 'X'"
                  ].map((suggestion, index) => (
                    <button
                      key={index}
                      onClick={() => setFeedback(suggestion)}
                      className="px-3 py-2 bg-purple-50 text-purple-700 rounded-lg hover:bg-purple-100 transition-colors text-sm border border-purple-200"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mb-6">
                <label className="block text-sm font-semibold text-gray-900 mb-3">
                  Jouw feedback:
                </label>
                <textarea
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  placeholder="Bijvoorbeeld: 'Voeg moeilijkere flashcards toe', 'Maak de definities korter'..."
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none transition-all duration-200 text-gray-900 placeholder-gray-500"
                  rows={4}
                />
              </div>

              <div className="flex gap-4">
                <button
                  onClick={() => setShowModal(false)}
                  className="flex-1 px-6 py-3 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors font-semibold"
                  disabled={isSubmitting}
                >
                  Annuleren
                </button>
                <button
                  onClick={() => {
                    console.log('🚀 DEBUG: Verbeteren button clicked!', {
                      hasFeedback: !!feedback.trim(),
                      feedback: feedback,
                      isSubmitting: isSubmitting,
                      isDisabled: !feedback.trim() || isSubmitting
                    });
                    handleSubmit();
                  }}
                  disabled={!feedback.trim() || isSubmitting}
                  className="flex-1 px-6 py-3 text-white rounded-lg transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed font-semibold flex items-center justify-center gap-2"
                  style={{ backgroundColor: '#7C3AED' }}
                >
                  {isSubmitting ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Versturen...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      🚀 Verbeteren
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

const FlashcardFeedbackModal = ({ isOpen, onSubmit, onClose }: { 
  isOpen: boolean; 
  onSubmit: (feedback: string) => void; 
  onClose: () => void; 
  cardCount?: number; 
  currentMode?: string; 
}) => {
  const [feedback, setFeedback] = useState('');
  
  if (!isOpen) return null;
  
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white p-6 rounded-lg">
        <h3>Feedback</h3>
        <textarea 
          value={feedback} 
          onChange={(e) => setFeedback(e.target.value)}
          className="w-full p-2 border rounded"
        />
        <div className="flex gap-2 mt-4">
          <button onClick={() => onSubmit(feedback)} className="bg-blue-500 text-white px-4 py-2 rounded">
            Submit
          </button>
          <button onClick={onClose} className="bg-gray-500 text-white px-4 py-2 rounded">
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};

// Flashcards Activity Component with 5 Modes Support + Feedback Support
export default function FlashcardsActivity({
  activity,
  primaryColor = '#7C3AED', 
  secondaryColor = '#4F46E5',
  textColor = 'white',
  initialMode = 'study',
  previewMode = false,
  feedbackMode = false, // 🆕 NEW: Support for feedback mode
  onActivityFeedback,
  onContentBlockFeedback, // 🆕 NEW: Content block feedback
  regeneratingBlocks = new Set(),
  logoUrl,
  shareUrl,
  globalAddedFlashcards = [],
  globalEditedFlashcards = new Map()
}: FlashcardsActivityProps) {
  console.log('🔍 FLASHCARDS ACTIVITY DEBUG: shareUrl prop received:', shareUrl);
  
  // 🆕 Feedback mode state management
  const [activeFeedbackModal, setActiveFeedbackModal] = useState(false);
  const [feedbackText, setFeedbackText] = useState('');
  const [isManualFeedbackMode, setIsManualFeedbackMode] = useState(false);
  const isRegenerating = regeneratingBlocks.has('flashcards');

  // 🗑️ Local delete state management - tracks deleted card indices
  const [deletedCardIndices, setDeletedCardIndices] = useState<Set<number>>(new Set());
  
  // 🗃️ Mode management
  const [currentMode, setCurrentMode] = useState<string>(initialMode);
  
  // Legacy single-card mode state (for practice/reverse modes)
  const [currentCard, setCurrentCard] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  // 🎧 Listen for mode changes from mini-navigation
  useEffect(() => {
    const handleModeChange = (event: CustomEvent) => {
      setCurrentMode(event.detail);
      // Reset card state when switching modes
      setCurrentCard(0);
      setIsFlipped(false);
      // 📲 Scroll to top when switching modes
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    window.addEventListener('flashcard-mode-change', handleModeChange as EventListener);
    
    return () => {
      window.removeEventListener('flashcard-mode-change', handleModeChange as EventListener);
    };
  }, []);

  // 🎧 Listen for feedback mode changes
  useEffect(() => {
    const handleFeedbackModeChange = (event: CustomEvent) => {
      setIsManualFeedbackMode(event.detail.isManualMode);
      console.log('🔧 Feedback mode changed:', event.detail.isManualMode);
    };

    window.addEventListener('flashcard-feedback-mode-change', handleFeedbackModeChange as EventListener);
    
    return () => {
      window.removeEventListener('flashcard-feedback-mode-change', handleFeedbackModeChange as EventListener);
    };
  }, []);

  // 🎧 Listen for mode reset events (when new cards are added)
  useEffect(() => {
    const handleModeReset = () => {
      console.log('🔄 FlashcardsActivity: Received mode reset event - resetting states');
      setCurrentCard(0);
      setIsFlipped(false);
    };

    window.addEventListener('flashcard-modes-reset', handleModeReset as EventListener);
    
    return () => {
      window.removeEventListener('flashcard-modes-reset', handleModeReset as EventListener);
    };
  }, []);

  const originalCards = activity.content.flashcards || activity.content.cards || [];
  
  // 🔄 Reset deleted cards when new data arrives (AI regeneration complete)
  useEffect(() => {
    if (!isRegenerating && deletedCardIndices.size > 0) {
      // Clear local delete state when regeneration is complete
      setDeletedCardIndices(new Set());
    }
  }, [isRegenerating, deletedCardIndices.size]);

  // 🗑️ Combine original cards with added cards, apply edits, then filter out deleted ones
  let allCards = [...originalCards, ...globalAddedFlashcards];
  
  // ✏️ Apply edits to original cards
  allCards = allCards.map((card, index) => {
    if (index < originalCards.length && globalEditedFlashcards.has(index)) {
      const editedCard = globalEditedFlashcards.get(index)!;
      return { ...card, ...editedCard };
    }
    return card;
  });
  
  console.log('🔄 FlashcardsActivity: Card composition:', {
    originalCardsCount: originalCards.length,
    addedCardsCount: globalAddedFlashcards.length,
    editedCardsCount: globalEditedFlashcards.size,
    totalAllCards: allCards.length,
    addedCards: globalAddedFlashcards,
    editedCards: Array.from(globalEditedFlashcards.entries())
  });
  
  const cards = allCards.filter((card: unknown, index: number) => {
    // First check if card exists and has required properties
    if (!card || typeof card !== 'object' || !('front' in card) || !('back' in card)) {
      console.warn('🚨 FlashcardsActivity: Filtering out invalid card at index', index, card);
      return false;
    }
    
    // For original cards, check if they're in the deleted indices
    if (index < originalCards.length) {
      return !deletedCardIndices.has(index);
    }
    // Added cards are never deleted by index (they're always at the end)
    return true;
  });
  
  console.log('📋 FlashcardsActivity: Final cards array:', {
    finalCardsCount: cards.length,
    deletedIndices: Array.from(deletedCardIndices),
    cards: cards
  });

  // 🔄 Reset mode states when cards array changes due to deletes
  useEffect(() => {
    // Reset currentCard to a valid index when cards array changes
    if (currentCard >= cards.length && cards.length > 0) {
      setCurrentCard(0);
    }
    // Reset flip state
    setIsFlipped(false);
  }, [cards.length, currentCard]);

  // 🎯 Mode-specific state and handlers  
  const nextCard = () => {
    if (currentCard < cards.length - 1) {
      setCurrentCard(currentCard + 1);
      setIsFlipped(false);
    }
  };

  const prevCard = () => {
    if (currentCard > 0) {
      setCurrentCard(currentCard - 1);
      setIsFlipped(false);
    }
  };

  if (!cards || cards.length === 0) {
    return (
      <div className="text-center py-8" style={{ color: primaryColor }}>
        Geen flashcards beschikbaar.
      </div>
    );
  }

  // 🗑️ Handle individual flashcard deletion with centralized state reset
  const handleFlashcardDelete = (filteredIndex: number) => {
    console.log('🗑️ Deleting flashcard at filtered index:', filteredIndex);
    
    // Map filtered index back to original position in combined array (before filtering)
    let actualIndex = -1;
    let filteredCount = 0;
    
    for (let i = 0; i < allCards.length; i++) {
      if (!deletedCardIndices.has(i < originalCards.length ? i : -1)) {
        if (filteredCount === filteredIndex) {
          actualIndex = i;
          break;
        }
        filteredCount++;
      }
    }
    
    if (actualIndex === -1) return;
    
    if (actualIndex < originalCards.length) {
      // This is an original card (possibly edited)
      console.log('🗑️ Deleting original card at index:', actualIndex);
      setDeletedCardIndices(prev => new Set(prev).add(actualIndex));
      
      // 🔄 Also remove any edits for this card
      window.dispatchEvent(new CustomEvent('flashcard-remove-edit', { 
        detail: { cardIndex: actualIndex } 
      }));
    } else {
      // This is an added card
      const addedCardIndex = actualIndex - originalCards.length;
      console.log('🗑️ Removing added card at index:', addedCardIndex);
      
      // 🔄 Dispatch event to remove from global added cards
      window.dispatchEvent(new CustomEvent('flashcard-remove-added', { 
        detail: { addedCardIndex } 
      }));
    }
    
    // 🧹 CENTRALIZED STATE RESET - Clear sessionStorage for ALL modes
    try {
      const practiceKey = `leerlab_${shareUrl}_practice_state`;
      const writeKey = `leerlab_${shareUrl}_write_state`;
      const memoryKey = `leerlab_${shareUrl}_memory-game_state`;
      
      // Clear persistent state for all flashcard modes
      sessionStorage.removeItem(practiceKey);
      sessionStorage.removeItem(writeKey); 
      sessionStorage.removeItem(memoryKey);
      
      console.log('🗑️ CENTRALIZED: Cleared sessionStorage for all flashcard modes');
      
      // Reset parent component states
      setCurrentCard(0);
      setIsFlipped(false);
      
    } catch (error) {
      console.error('❌ Failed to clear sessionStorage:', error);
    }
    
    // 🤖 Send AI feedback for permanent deletion (in preview mode) - only for original cards
    if (previewMode && onActivityFeedback && actualIndex < originalCards.length) {
      const cardToDelete = allCards[actualIndex];
      const feedback = `Verwijder de flashcard met voorkant "${cardToDelete.front}" en achterkant "${cardToDelete.back}"`;
      onActivityFeedback('flashcards', activity?.id || 'unknown-activity', feedback);
    }
  };

  // 🗃️ Render different modes based on currentMode
  const renderModeContent = () => {
    switch (currentMode) {
      case 'study':
        return <StudyMode 
          cards={cards} 
          primaryColor={primaryColor} 
          secondaryColor={secondaryColor} 
          textColor={textColor} 
          onFlashcardDelete={handleFlashcardDelete} 
          previewMode={previewMode} 
          isManualFeedbackMode={isManualFeedbackMode} 
        />;
      case 'practice':
        return <PracticeMode 
          cards={cards} 
          primaryColor={primaryColor} 
          secondaryColor={secondaryColor} 
          textColor={textColor} 
          currentCard={currentCard} 
          setCurrentCard={setCurrentCard} 
          isFlipped={isFlipped} 
          setIsFlipped={setIsFlipped} 
          nextCard={nextCard} 
          prevCard={prevCard} 
          shareUrl={shareUrl} 
        />;
      case 'write':
        return <WriteMode 
          cards={cards} 
          primaryColor={primaryColor} 
          secondaryColor={secondaryColor} 
          textColor={textColor} 
          shareUrl={shareUrl} 
        />;
      case 'match':
        return <MemoryGameMode 
          cards={cards} 
          primaryColor={primaryColor} 
          secondaryColor={secondaryColor} 
          textColor={textColor} 
          logoUrl={logoUrl} 
          shareUrl={shareUrl} 
        />;
      default:
        return <StudyMode 
          cards={cards} 
          primaryColor={primaryColor} 
          secondaryColor={secondaryColor} 
          textColor={textColor} 
          onFlashcardDelete={handleFlashcardDelete} 
          previewMode={previewMode} 
          isManualFeedbackMode={isManualFeedbackMode} 
        />;
    }
  };

  // 🆕 Feedback handlers
  const openFeedbackModal = () => {
    if (!isRegenerating) {
      setActiveFeedbackModal(true);
      setFeedbackText('');
    }
  };

  const closeFeedbackModal = () => {
    setActiveFeedbackModal(false);
    setFeedbackText('');
  };

  const submitFeedback = (submittedFeedback: string) => {
    if (submittedFeedback && submittedFeedback.trim() && onActivityFeedback) {
      onActivityFeedback('flashcards', activity?.id || 'unknown-activity', submittedFeedback);
      closeFeedbackModal();
    }
  };

  return (
    <>
      {/* 🆕 Feedback Mode Indicator - Only show in preview mode when in study mode */}
      {previewMode && feedbackMode && currentMode === 'study' && (
        <motion.div 
          className="bg-gradient-to-r from-purple-50 to-indigo-50 border-2 border-purple-200 rounded-xl p-4 mb-6"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 text-purple-800">
              <MessageCircle className="w-5 h-5" />
              <span className="font-semibold">💭 Feedback Mode</span>
              <span className="text-sm">- Kies je feedback methode</span>
            </div>
            
            {/* 🆕 Dual Feedback Mode Buttons */}
            <FlashcardFeedbackModeButtons
              isRegenerating={isRegenerating}
              onAIFeedback={(blockType, blockId, feedback) => {
                console.log('🚀 DEBUG: AI Feedback called from FlashcardsActivity', {
                  blockType,
                  blockId,
                  feedback: feedback.substring(0, 50) + '...',
                  hasOriginalCallback: !!onContentBlockFeedback
                });
                if (onContentBlockFeedback) {
                  onContentBlockFeedback(blockType, blockId, feedback);
                } else {
                  console.error('❌ onContentBlockFeedback is not available!');
                }
              }}
              onManualModeToggle={(isManualMode) => {
                // Dispatch custom event to communicate with internal modes
                window.dispatchEvent(new CustomEvent('flashcard-feedback-mode-change', { 
                  detail: { isManualMode } 
                }));
              }}
            />
          </div>
        </motion.div>
      )}

      {/* 🚫 Feedback Not Available in Other Modes - Redirect to Study Mode */}
      {previewMode && feedbackMode && currentMode !== 'study' && (
        <motion.div 
          className="bg-gradient-to-r from-yellow-50 to-orange-50 border-2 border-yellow-200 rounded-xl p-4 mb-6"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 text-yellow-800">
              <MessageCircle className="w-5 h-5" />
              <span className="font-semibold">⚠️ Feedback Niet Beschikbaar</span>
              <span className="text-sm">- Schakel naar Leermodus voor feedback</span>
            </div>
            
            <button
              onClick={() => {
                window.dispatchEvent(new CustomEvent('flashcard-mode-change', { detail: 'study' }));
              }}
              className="flex items-center gap-2 px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 transition-all duration-300 shadow-lg hover:shadow-xl text-sm font-semibold"
            >
              📖 Ga naar Leermodus
            </button>
          </div>
        </motion.div>
      )}

      {renderModeContent()}

      {/* 🆕 Flashcard Feedback Modal */}
      <FlashcardFeedbackModal
        isOpen={activeFeedbackModal}
        onSubmit={submitFeedback}
        onClose={closeFeedbackModal}
        cardCount={cards.length}
        currentMode={currentMode}
      />
    </>
  );
} 