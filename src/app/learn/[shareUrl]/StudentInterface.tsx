'use client';

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import type { JSX } from 'react';
import { ChevronLeft, ChevronRight, Home, BookOpen, Brain, FileText, Gamepad2, RotateCcw, Play, CheckCircle, MessageCircle, X, Send, Trash2, Edit3, HelpCircle, Layers, PlayCircle } from 'lucide-react';
import { useModeState, clearAllModeStates, type PracticeModeState, type WriteModeState } from '../../../../lib/useModeState';
import { useAudioFeedback } from '../../../../lib/audio';
import { motion, AnimatePresence } from 'framer-motion';
import { TheoryActivity } from '../../../../components/activities/theory';
import MillionaireQuizActivity from '../../../../components/activities/quiz/MillionaireQuizActivity';
import ExamQuestionsActivity from '../../../../components/activities/exam/ExamQuestionsActivity';
import { FlashcardsActivity } from '../../../../components/activities/flashcards';
import { ExerciseActivity } from '../../../../components/activities/exercise';
import { YouTubeActivity } from '../../../../components/activities/youtube';
// Use ActivityLoader for lazy loading chatbot
import { ActivityLoader } from '../../../../src/components/activities/activity-loader';
import useIdlePreloader from '../../../../hooks/useIdlePreloader';
import useHoverPreloader from '../../../../hooks/useHoverPreloader';
import type { TheoryContent, EnhancedContent, ContentBlockType } from '../../../../types/builder';
import { normalizeTextColor, getUIColors, getLuminance, getSmartContainerColors } from '../../../../lib/color-utils';
import { CONTENT_BLOCK_DEFINITIONS } from '../../../../lib/activities/content-blocks';
import ColorPaletteButton from '../../../../components/ui/ColorPaletteButton';
import ColorPersonalizationModal from '../../../../components/ui/ColorPersonalizationModal';
import AddSectionButton from '../../../../components/ui/AddSectionButton';
import LogoUploadModal from '../../../../components/ui/LogoUploadModal';
import ActivityTabButton from '../../../../components/ui/ActivityTabButton';
import { CustomFeedbackEditor } from '../../../../components/activities/quiz/components';
import { getActivityById } from '../../../../lib/activities/registry';

// Helper function to get activity description from registry as fallback
function getActivityDescriptionFromRegistry(activityType?: string): string {
  if (!activityType) return '';
  const definition = getActivityById(activityType);
  return definition?.description || '';
}

interface LearningEnvironment {
  id: string;
  title: string;
  description?: string;
  content: {
    sourceContent: string;
    sourceType: 'prompt' | 'text' | 'file';
    fileName?: string;
    activities: GeneratedActivity[];
    // 🆕 Enhanced content with contentblocks (optional for backwards compatibility)
    theoryContent?: TheoryContent;
    metadata?: {
      generatedAt: string;
      aiModel: string;
      contentVersion: string;
    };
  } | EnhancedContent; // Support both legacy and new format
  customization: {
    // Docent/School Info
    teacherName?: string;
    schoolName?: string;
    
    // Environment Identity  
    environmentTitle?: string;
    targetAudience?: string;
    description?: string;
    
    // Student Experience
    welcomeMessage?: string;
    contextInfo?: string;
    
    // Styling & Branding
    primaryColor?: string;
    secondaryColor?: string;
    brandColor?: string; // Legacy support
    logoUrl?: string;
    textColor?: string;
    
    // Learning Configuration
    difficulty?: string;
    activityTypes?: string[];
  };
  shareUrl: string;
  createdAt: string;
  updatedAt: string;
}

interface GeneratedActivity {
  id: string;
  type: string;
  title: string;
  description: string;
  content: any;
}

// 🎯 NEW: Interface for editable personalization data
interface EditablePersonalizationData {
  environmentTitle: string;
  targetAudience: string;
  teacherName: string;
  schoolName: string;
  logoUrl: string;
  welcomeMessage: string;
  contextInfo: string;
  // 🎯 NEW: Editable labels/titles
  targetAudienceLabel: string;
  teacherNameLabel: string;
  schoolNameLabel: string;
  welcomeMessageLabel: string;
  contextInfoLabel: string;
  // 🆕 NEW: Multiple additional sections (5 each)
  extraBadge1: string;
  extraBadge1Label: string;
  extraBadge2: string;
  extraBadge2Label: string;
  extraBadge3: string;
  extraBadge3Label: string;
  extraBadge4: string;
  extraBadge4Label: string;
  extraBadge5: string;
  extraBadge5Label: string;
  extraLogo1: string;
  extraLogo2: string;
  extraLogo3: string;
  extraLogo4: string;
  extraLogo5: string;
  extraTextBlock1: string;
  extraTextBlock1Label: string;
  extraTextBlock2: string;
  extraTextBlock2Label: string;
  extraTextBlock3: string;
  extraTextBlock3Label: string;
  extraTextBlock4: string;
  extraTextBlock4Label: string;
  extraTextBlock5: string;
  extraTextBlock5Label: string;
}



export default function StudentInterface({ 
  shareUrl, 
  mockEnvironment,
  previewMode = false,
  feedbackMode = false, // 🗑️ NEW: Explicit feedbackMode prop
  onContentBlockFeedback,
  onContentBlockDelete,
  onContentBlockEdit,
  regeneratingBlocks = new Set(),
  deletingBlocks = new Set(),
  onAddActivity,
  onRemoveActivity,
  autoNavigateToActivity,
  onNavigationComplete,
  onFlashcardRegenerated,

}: { 
  shareUrl: string;
  mockEnvironment?: LearningEnvironment;
  previewMode?: boolean;
  feedbackMode?: boolean; // 🗑️ NEW: Explicit feedbackMode prop
  onContentBlockFeedback?: (blockType: any, blockId: string, feedback: string) => void;
  onContentBlockDelete?: (blockType: any) => void;
  onContentBlockEdit?: (blockType: any, newContent: string) => void; // ✏️ NEW: Manual edit callback
  regeneratingBlocks?: Set<string>;
  deletingBlocks?: Set<string>;
  onAddActivity?: () => void;
  onRemoveActivity?: (activityId: string) => void;
  autoNavigateToActivity?: number | null;
  onNavigationComplete?: () => void;
  onFlashcardRegenerated?: (clearFunction: () => void) => void; // 🔧 NEW: Callback with clear function when flashcards are regenerated

}) {
  // 🎵 Audio Feedback Hook - for Study Mode and other main component features
  const { playCardFlip } = useAudioFeedback();

  const [environment, setEnvironment] = useState<LearningEnvironment | null>(null);
  const envForGen = environment || mockEnvironment || null;
  const [currentTab, setCurrentTab] = useState<'home' | number>('home'); // 'home' or activity index
  const [completedActivities, setCompletedActivities] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // AI-docent hoisted state for persistence across tab switches
  const [aiDocentMessages, setAiDocentMessages] = useState<Array<{ role: 'user' | 'assistant'; content: string }>>([]);
  const [aiDocentLoading, setAiDocentLoading] = useState(false);
  const [aiDocentError, setAiDocentError] = useState<string | null>(null);
  
  // Load AI-docent chat from localStorage on mount
  useEffect(() => {
    if (!previewMode) {
      try {
        const storageKey = `ai_docent_chat_${shareUrl}`;
        const saved = localStorage.getItem(storageKey);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed?.messages)) {
            setAiDocentMessages(parsed.messages);
          }
        }
      } catch {}
    }
  }, [shareUrl, previewMode]);
  
  // Save AI-docent chat to localStorage whenever messages change
  useEffect(() => {
    if (!previewMode && aiDocentMessages.length > 0) {
      try {
        const storageKey = `ai_docent_chat_${shareUrl}`;
        localStorage.setItem(storageKey, JSON.stringify({ messages: aiDocentMessages }));
      } catch {}
    }
  }, [aiDocentMessages, shareUrl, previewMode]);
  
  // 🎯 NEW: Editable personalization data state with defaults
  const [editableData, setEditableData] = useState<EditablePersonalizationData>({
    environmentTitle: '',
    targetAudience: '',
    teacherName: '',
    schoolName: '',
    logoUrl: '',
    welcomeMessage: '',
    contextInfo: '',
    // 🎯 NEW: Default labels in Dutch
    targetAudienceLabel: 'Doelgroep',
    teacherNameLabel: 'Docent',
    schoolNameLabel: 'School',
    welcomeMessageLabel: 'Welkomstwoord',
    contextInfoLabel: 'Over deze leeromgeving',
    // 🆕 NEW: Additional badge and text block fields
    extraBadge1: '',
    extraBadge1Label: '',
    extraBadge2: '',
    extraBadge2Label: '',
    extraBadge3: '',
    extraBadge3Label: '',
    extraBadge4: '',
    extraBadge4Label: '',
    extraBadge5: '',
    extraBadge5Label: '',
    extraLogo1: '',
    extraLogo2: '',
    extraLogo3: '',
    extraLogo4: '',
    extraLogo5: '',
    extraTextBlock1: '',
    extraTextBlock1Label: '',
    extraTextBlock2: '',
    extraTextBlock2Label: '',
    extraTextBlock3: '',
    extraTextBlock3Label: '',
    extraTextBlock4: '',
    extraTextBlock4Label: '',
    extraTextBlock5: '',
    extraTextBlock5Label: ''
  });
  
  // 🎨 NEW: Resizable logo sizes state
  const [logoSizes, setLogoSizes] = useState({
    header: { width: 48, height: 48 }, // Default header logo size
    main: { width: 100, height: 100 },   // Default main logo size
    extra1: { width: 80, height: 80 },  // Extra logo sizes (max 4)
    extra2: { width: 80, height: 80 },
    extra3: { width: 80, height: 80 },
    extra4: { width: 80, height: 80 }
  });
  
  // 🖼️ NEW: Logo edit mode state
  const [logoEditMode, setLogoEditMode] = useState(false);
  
  // 🎨 NEW: Color personalization modal state
  const [isColorModalOpen, setIsColorModalOpen] = useState(false);
  
  // 📷 NEW: Logo upload modal state
  const [isLogoModalOpen, setIsLogoModalOpen] = useState(false);
  
  // 🛠️ NEW: Custom Feedback Editor Modal State
  const [isCustomFeedbackEditorOpen, setIsCustomFeedbackEditorOpen] = useState(false);
  
  // 🎮 ESC key functionality for modals
  useEffect(() => {
    const handleEscapeKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (isColorModalOpen) {
          setIsColorModalOpen(false)
        } else if (isLogoModalOpen) {
          setIsLogoModalOpen(false)
        } else if (isCustomFeedbackEditorOpen) {
          setIsCustomFeedbackEditorOpen(false)
        }
      }
    }

    if (isColorModalOpen || isLogoModalOpen || isCustomFeedbackEditorOpen) {
      document.addEventListener('keydown', handleEscapeKey)
    }

    return () => {
      document.removeEventListener('keydown', handleEscapeKey)
    }
  }, [isColorModalOpen, isLogoModalOpen, isCustomFeedbackEditorOpen])
  
  // 🔄 Load editable data from localStorage on mount (Preview mode only)
  useEffect(() => {
    if (!previewMode) return;

    const stored = localStorage.getItem(`editableData_${shareUrl}`);
    if (stored) {
      try {
        const parsedData = JSON.parse(stored);
        setEditableData(prev => ({ ...prev, ...parsedData }));
      } catch (error) {
        console.error('Error parsing stored editable data:', error);
      }
    }

    // 🎨 Load logo sizes from localStorage
    const storedSizes = localStorage.getItem(`logoSizes_${shareUrl}`);
    if (storedSizes) {
      try {
        const parsedSizes = JSON.parse(storedSizes);
        setLogoSizes(prev => ({ ...prev, ...parsedSizes }));
      } catch (error) {
        console.error('Error parsing stored logo sizes:', error);
      }
    }
  }, [shareUrl, previewMode]);
  
  // 🎨 Load saved colors from localStorage separately (after environment is loaded)
  useEffect(() => {
    const storedColors = localStorage.getItem(`environment_colors_${shareUrl}`);
    if (storedColors && environment) {
      try {
        const parsedColors = JSON.parse(storedColors);
        setEnvironment(prev => ({
          ...prev!,
          customization: {
            ...prev!.customization,
            primaryColor: parsedColors.primaryColor,
            textColor: parsedColors.textColor
          }
        }));
      } catch (error) {
        console.error('Error parsing stored colors:', error);
      }
    }
  }, [shareUrl, environment?.id]); // Only trigger when shareUrl or environment.id changes, not full environment
  
  // 🔄 Save editable data to localStorage when it changes
  useEffect(() => {
    localStorage.setItem(`editableData_${shareUrl}`, JSON.stringify(editableData));
  }, [editableData, shareUrl]);
  
  // 🎨 Save logo sizes to localStorage when they change
  useEffect(() => {
    localStorage.setItem(`logoSizes_${shareUrl}`, JSON.stringify(logoSizes));
  }, [logoSizes, shareUrl]);
  
  // 🔥 DEBUG: Track component re-renders (removed dependency-less useEffect that caused excessive renders)

  // 🎯 DEBUG LOGS REMOVED - NO MORE CONSOLE SPAM

  // 🎯 FIXED: Memoized function to update editable data to prevent unnecessary re-renders
  const updateEditableData = useCallback((field: keyof EditablePersonalizationData, value: string) => {
    setEditableData(prev => ({ ...prev, [field]: value }));
  }, []); // Empty dependency array since setEditableData is stable
  
  // 🆕 NEW: Helper functions for managing extra sections
  const [extraBadgeCount, setExtraBadgeCount] = useState(0);
  const [extraTextBlockCount, setExtraTextBlockCount] = useState(0);
  const [extraLogoCount, setExtraLogoCount] = useState(0);

  // 🔄 Auto-update counts based on data
  useEffect(() => {
    // Count badges: 3 standaard + max 2 extra = 5 totaal
    let badgeCount = 0;
    if (editableData.extraBadge1Label || editableData.extraBadge1) badgeCount++;
    if (editableData.extraBadge2Label || editableData.extraBadge2) badgeCount++;
    setExtraBadgeCount(badgeCount);

    // Count text blocks: 2 standaard + max 3 extra = 5 totaal  
    let textBlockCount = 0;
    if (editableData.extraTextBlock1Label || editableData.extraTextBlock1) textBlockCount++;
    if (editableData.extraTextBlock2Label || editableData.extraTextBlock2) textBlockCount++;
    if (editableData.extraTextBlock3Label || editableData.extraTextBlock3) textBlockCount++;
    setExtraTextBlockCount(textBlockCount);

    // Count logos: 1 hoofd + max 4 extra = 5 totaal
    let logoCount = 0;
    if (editableData.extraLogo1) logoCount++;
    if (editableData.extraLogo2) logoCount++;
    if (editableData.extraLogo3) logoCount++;
    if (editableData.extraLogo4) logoCount++;
    setExtraLogoCount(logoCount);
  }, [editableData]);

  const addExtraBadge = () => {
    if (extraBadgeCount >= 2) return; // Max 2 extra (5 totaal incl. 3 standaard)
    const nextCount = extraBadgeCount + 1;
    if (nextCount === 1) {
      updateEditableData('extraBadge1Label', 'Nieuwe sectie');
      updateEditableData('extraBadge1', '');
    } else if (nextCount === 2) {
      updateEditableData('extraBadge2Label', 'Nieuwe sectie');
      updateEditableData('extraBadge2', '');
    }
  };

  const addExtraLogo = () => {
    setCurrentTab('home');
    if (extraLogoCount >= 4) return; // Max 4 extra (5 totaal incl. 1 hoofdlogo)
    const nextCount = extraLogoCount + 1;
    if (nextCount === 1) {
      updateEditableData('extraLogo1', 'https://');
    } else if (nextCount === 2) {
      updateEditableData('extraLogo2', 'https://');
    } else if (nextCount === 3) {
      updateEditableData('extraLogo3', 'https://');
    } else if (nextCount === 4) {
      updateEditableData('extraLogo4', 'https://');
    }
    // Focus will happen automatically when the input appears
  };

  // 📷 NEW: Smart logo addition - automatically finds the right field
  const addSmartLogo = (logoUrl: string) => {
    // Als er nog geen hoofdlogo is, voeg toe als hoofdlogo
    if (!editableData.logoUrl.trim()) {
      updateEditableData('logoUrl', logoUrl);
      return;
    }
    
    // Anders, zoek het volgende beschikbare extra logo veld
    if (!editableData.extraLogo1.trim()) {
      updateEditableData('extraLogo1', logoUrl);
    } else if (!editableData.extraLogo2.trim()) {
      updateEditableData('extraLogo2', logoUrl);
    } else if (!editableData.extraLogo3.trim()) {
      updateEditableData('extraLogo3', logoUrl);
    } else if (!editableData.extraLogo4.trim()) {
      updateEditableData('extraLogo4', logoUrl);
    }
    // Als alle velden vol zijn, wordt de laatste gewoon overschreven
  };

  const addExtraTextBlock = () => {
    if (extraTextBlockCount >= 3) return; // Max 3 extra (5 totaal incl. 2 standaard)
    const nextCount = extraTextBlockCount + 1;
    if (nextCount === 1) {
      updateEditableData('extraTextBlock1Label', 'Nieuwe sectie');
      updateEditableData('extraTextBlock1', '');
    } else if (nextCount === 2) {
      updateEditableData('extraTextBlock2Label', 'Nieuwe sectie');
      updateEditableData('extraTextBlock2', '');
    } else if (nextCount === 3) {
      updateEditableData('extraTextBlock3Label', 'Nieuwe sectie');
      updateEditableData('extraTextBlock3', '');
    }
  };
  
  
  // 🎯 FIXED: Memoized function to delete/clear a field to prevent unnecessary re-renders
  const clearEditableField = useCallback((field: keyof EditablePersonalizationData) => {
    setEditableData(prev => ({
      ...prev,
      [field]: ''
    }));
  }, []); // Empty dependency array since setEditableData is stable
  
  // 🆕 Global state for added flashcards (persistent across re-renders)
  const [globalAddedFlashcards, setGlobalAddedFlashcards] = useState<Array<{ front: string; back: string }>>([]);
  
  // ✏️ Global state for edited flashcards (persistent across re-renders)
  const [globalEditedFlashcards, setGlobalEditedFlashcards] = useState<Map<number, { front: string; back: string }>>(new Map());
  
  // 🎧 Listen for new flashcard additions at the global level (persistent)
  useEffect(() => {
    const handleAddNewCard = (event: CustomEvent) => {
      console.log('🌐 StudentInterface: Received flashcard-add-new event:', event);
      const newCard = event.detail.newCard;
      console.log('🆕 StudentInterface: Adding to global state:', newCard);
      setGlobalAddedFlashcards(prev => {
        const updatedCards = [...prev, newCard];
        console.log('📊 StudentInterface: Updated globalAddedFlashcards:', updatedCards);
        
        // 🔄 Reset all mode states like delete does - ensures new card appears in all modes
        try {
          const practiceKey = `leerlab_${shareUrl}_practice_state`;
          const writeKey = `leerlab_${shareUrl}_write_state`;
          const memoryKey = `leerlab_${shareUrl}_memory-game_state`;
          
          console.log('🔄 StudentInterface: Clearing mode states for new card sync');
          sessionStorage.removeItem(practiceKey);
          sessionStorage.removeItem(writeKey); 
          sessionStorage.removeItem(memoryKey);
          
          // 🔄 Dispatch mode reset event to FlashcardsActivity
          window.dispatchEvent(new CustomEvent('flashcard-modes-reset'));
          
        } catch (error) {
          console.error('❌ Failed to clear sessionStorage after add:', error);
        }
        
        return updatedCards;
      });
    };

    // console.log('🎧 StudentInterface: Setting up global event listener for flashcard-add-new');
    window.addEventListener('flashcard-add-new', handleAddNewCard as EventListener);
    
    return () => {
      console.log('🧹 StudentInterface: Cleaning up global event listener for flashcard-add-new');
      window.removeEventListener('flashcard-add-new', handleAddNewCard as EventListener);
    };
  }, [shareUrl]);

  // 🎧 Listen for flashcard edit events at the global level (persistent)
  useEffect(() => {
    const handleEditCard = (event: CustomEvent) => {
      console.log('🌐 StudentInterface: Received flashcard-edit event:', event);
      const { cardIndex, card } = event.detail;
      console.log('✏️ StudentInterface: Opening edit modal for card:', { cardIndex, card });
      
      // Set current edit state
      setGlobalEditedFlashcards(prev => {
        const updated = new Map(prev);
        updated.set(cardIndex, { ...card });
        console.log('📊 StudentInterface: Updated globalEditedFlashcards after edit:', Array.from(updated.entries()));
        return updated;
      });
    };

    // console.log('🎧 StudentInterface: Setting up global event listener for flashcard-edit');
    window.addEventListener('flashcard-edit', handleEditCard as EventListener);
    
    return () => {
      console.log('🧹 StudentInterface: Cleaning up global event listener for flashcard-edit');
      window.removeEventListener('flashcard-edit', handleEditCard as EventListener);
    };
  }, []);

  // 🎧 Listen for edit removal events
  useEffect(() => {
    const handleRemoveEdit = (event: CustomEvent) => {
      console.log('🌐 StudentInterface: Received flashcard-remove-edit event:', event);
      const { cardIndex } = event.detail;
      console.log('🗑️ StudentInterface: Removing edit for card index:', cardIndex);
      
      setGlobalEditedFlashcards(prev => {
        const updated = new Map(prev);
        updated.delete(cardIndex);
        console.log('📊 StudentInterface: Updated globalEditedFlashcards after removal:', Array.from(updated.entries()));
        return updated;
      });
    };

    window.addEventListener('flashcard-remove-edit', handleRemoveEdit as EventListener);
    
    return () => {
      window.removeEventListener('flashcard-remove-edit', handleRemoveEdit as EventListener);
    };
  }, []);

  // 🎧 Listen for added card removal events
  useEffect(() => {
    const handleRemoveAdded = (event: CustomEvent) => {
      console.log('🌐 StudentInterface: Received flashcard-remove-added event:', event);
      const { addedCardIndex } = event.detail;
      console.log('🗑️ StudentInterface: Removing added card at index:', addedCardIndex);
      
      setGlobalAddedFlashcards(prev => {
        const updated = prev.filter((_, index) => index !== addedCardIndex);
        console.log('📊 StudentInterface: Updated globalAddedFlashcards after removal:', updated);
        
        // 🔄 Reset all mode states like add/delete does
        try {
          const practiceKey = `leerlab_${shareUrl}_practice_state`;
          const writeKey = `leerlab_${shareUrl}_write_state`;
          const memoryKey = `leerlab_${shareUrl}_memory-game_state`;
          
          console.log('🔄 StudentInterface: Clearing mode states for added card removal sync');
          sessionStorage.removeItem(practiceKey);
          sessionStorage.removeItem(writeKey); 
          sessionStorage.removeItem(memoryKey);
          
          // 🔄 Dispatch mode reset event
          window.dispatchEvent(new CustomEvent('flashcard-modes-reset'));
          
        } catch (error) {
          console.error('❌ Failed to clear sessionStorage after added card removal:', error);
        }
        
        return updated;
      });
    };

    window.addEventListener('flashcard-remove-added', handleRemoveAdded as EventListener);
    
    return () => {
      window.removeEventListener('flashcard-remove-added', handleRemoveAdded as EventListener);
    };
  }, [shareUrl]);

  useEffect(() => {
    if (mockEnvironment || previewMode) {
      // Use mock data for preview - updates live
      setEnvironment(mockEnvironment || null);
      setLoading(false);
      // 🆕 Seed editableData from customization for preview so overview matches builder
      if (mockEnvironment?.customization) {
        const c = mockEnvironment.customization as any;
        setEditableData(prev => ({
          ...prev,
          environmentTitle: c.environmentTitle || prev.environmentTitle,
          targetAudience: c.targetAudience || prev.targetAudience,
          teacherName: c.teacherName || prev.teacherName,
          schoolName: c.schoolName || prev.schoolName,
          logoUrl: c.logoUrl || prev.logoUrl,
          welcomeMessage: c.welcomeMessage || prev.welcomeMessage,
          contextInfo: c.contextInfo || prev.contextInfo,
          // Labels
          targetAudienceLabel: c.targetAudienceLabel || prev.targetAudienceLabel,
          teacherNameLabel: c.teacherNameLabel || prev.teacherNameLabel,
          schoolNameLabel: c.schoolNameLabel || prev.schoolNameLabel,
          welcomeMessageLabel: c.welcomeMessageLabel || prev.welcomeMessageLabel,
          contextInfoLabel: c.contextInfoLabel || prev.contextInfoLabel,
          // Extras
          extraBadge1: c.extraBadge1 || prev.extraBadge1,
          extraBadge1Label: c.extraBadge1Label || prev.extraBadge1Label,
          extraBadge2: c.extraBadge2 || prev.extraBadge2,
          extraBadge2Label: c.extraBadge2Label || prev.extraBadge2Label,
          extraTextBlock1: c.extraTextBlock1 || prev.extraTextBlock1,
          extraTextBlock1Label: c.extraTextBlock1Label || prev.extraTextBlock1Label,
          extraTextBlock2: c.extraTextBlock2 || prev.extraTextBlock2,
          extraTextBlock2Label: c.extraTextBlock2Label || prev.extraTextBlock2Label,
          extraTextBlock3: c.extraTextBlock3 || prev.extraTextBlock3,
          extraTextBlock3Label: c.extraTextBlock3Label || prev.extraTextBlock3Label,
          extraLogo1: c.extraLogo1 || prev.extraLogo1,
          extraLogo2: c.extraLogo2 || prev.extraLogo2,
          extraLogo3: c.extraLogo3 || prev.extraLogo3,
          extraLogo4: c.extraLogo4 || prev.extraLogo4,
        }));
      }
    } else {
      // Fetch real data
      fetchEnvironment();
    }
  }, [shareUrl, previewMode]);

  // Live update for preview mode
  useEffect(() => {
    if (mockEnvironment) {
      // 🎯 REMOVED: Debug log that was causing console spam
      
      // Debug specific flashcard data
      const flashcardActivity = (mockEnvironment.content?.activities || []).find(a => a?.type === 'flashcards');
      if (flashcardActivity) {
        // console.log('🗃️ Flashcard activity details:', {
        //   id: flashcardActivity?.id || 'unknown',
        //   cardCount: flashcardActivity.content.flashcards?.length || 0,
        //   firstCard: flashcardActivity.content.flashcards?.[0],
        //   hasEmojis: flashcardActivity.content.flashcards?.[0]?.front?.includes('🔄') || flashcardActivity.content.flashcards?.[0]?.front?.includes('⭐')
        // });
      }
      
      setEnvironment(mockEnvironment);
      // 🆕 Keep editableData synced from customization while in preview
      if (mockEnvironment?.customization) {
        const c = mockEnvironment.customization as any;
        setEditableData(prev => ({
          ...prev,
          environmentTitle: c.environmentTitle || prev.environmentTitle,
          targetAudience: c.targetAudience || prev.targetAudience,
          teacherName: c.teacherName || prev.teacherName,
          schoolName: c.schoolName || prev.schoolName,
          logoUrl: c.logoUrl || prev.logoUrl,
          welcomeMessage: c.welcomeMessage || prev.welcomeMessage,
          contextInfo: c.contextInfo || prev.contextInfo,
          // Labels
          targetAudienceLabel: c.targetAudienceLabel || prev.targetAudienceLabel,
          teacherNameLabel: c.teacherNameLabel || prev.teacherNameLabel,
          schoolNameLabel: c.schoolNameLabel || prev.schoolNameLabel,
          welcomeMessageLabel: c.welcomeMessageLabel || prev.welcomeMessageLabel,
          contextInfoLabel: c.contextInfoLabel || prev.contextInfoLabel,
          // Extras
          extraBadge1: c.extraBadge1 || prev.extraBadge1,
          extraBadge1Label: c.extraBadge1Label || prev.extraBadge1Label,
          extraBadge2: c.extraBadge2 || prev.extraBadge2,
          extraBadge2Label: c.extraBadge2Label || prev.extraBadge2Label,
          extraTextBlock1: c.extraTextBlock1 || prev.extraTextBlock1,
          extraTextBlock1Label: c.extraTextBlock1Label || prev.extraTextBlock1Label,
          extraTextBlock2: c.extraTextBlock2 || prev.extraTextBlock2,
          extraTextBlock2Label: c.extraTextBlock2Label || prev.extraTextBlock2Label,
          extraTextBlock3: c.extraTextBlock3 || prev.extraTextBlock3,
          extraTextBlock3Label: c.extraTextBlock3Label || prev.extraTextBlock3Label,
          extraLogo1: c.extraLogo1 || prev.extraLogo1,
          extraLogo2: c.extraLogo2 || prev.extraLogo2,
          extraLogo3: c.extraLogo3 || prev.extraLogo3,
          extraLogo4: c.extraLogo4 || prev.extraLogo4,
        }));
      }
    }
  }, [mockEnvironment]);

  // 🆕 Public view: when real environment is fetched, seed editableData from customization
  useEffect(() => {
    if (!previewMode && environment?.customization) {
      const c = environment.customization as any;
      setEditableData(prev => ({
        ...prev,
        environmentTitle: c.environmentTitle || prev.environmentTitle,
        targetAudience: c.targetAudience || prev.targetAudience,
        teacherName: c.teacherName || prev.teacherName,
        schoolName: c.schoolName || prev.schoolName,
        logoUrl: c.logoUrl || prev.logoUrl,
        welcomeMessage: c.welcomeMessage || prev.welcomeMessage,
        contextInfo: c.contextInfo || prev.contextInfo,
        // Labels
        targetAudienceLabel: c.targetAudienceLabel || prev.targetAudienceLabel,
        teacherNameLabel: c.teacherNameLabel || prev.teacherNameLabel,
        schoolNameLabel: c.schoolNameLabel || prev.schoolNameLabel,
        welcomeMessageLabel: c.welcomeMessageLabel || prev.welcomeMessageLabel,
        contextInfoLabel: c.contextInfoLabel || prev.contextInfoLabel,
        // Extras
        extraBadge1: c.extraBadge1 || prev.extraBadge1,
        extraBadge1Label: c.extraBadge1Label || prev.extraBadge1Label,
        extraBadge2: c.extraBadge2 || prev.extraBadge2,
        extraBadge2Label: c.extraBadge2Label || prev.extraBadge2Label,
        extraTextBlock1: c.extraTextBlock1 || prev.extraTextBlock1,
        extraTextBlock1Label: c.extraTextBlock1Label || prev.extraTextBlock1Label,
        extraTextBlock2: c.extraTextBlock2 || prev.extraTextBlock2,
        extraTextBlock2Label: c.extraTextBlock2Label || prev.extraTextBlock2Label,
        extraTextBlock3: c.extraTextBlock3 || prev.extraTextBlock3,
        extraTextBlock3Label: c.extraTextBlock3Label || prev.extraTextBlock3Label,
        extraLogo1: c.extraLogo1 || prev.extraLogo1,
        extraLogo2: c.extraLogo2 || prev.extraLogo2,
        extraLogo3: c.extraLogo3 || prev.extraLogo3,
        extraLogo4: c.extraLogo4 || prev.extraLogo4,
      }));
    }
  }, [previewMode, environment?.customization]);

  // 🚀 Auto-navigate to newly added activity
  useEffect(() => {
    if (!environment) return; // 🔒 Early return if environment not loaded
    
    if (autoNavigateToActivity !== null && autoNavigateToActivity !== undefined && environment?.content?.activities?.length) {
      const activityIndex = autoNavigateToActivity;
      const activities = environment?.content?.activities || [];
      if (typeof activityIndex === 'number' && activityIndex >= 0 && activityIndex < activities.length) {
        console.log('🚀 Auto-navigating to activity index:', activityIndex);
        switchToTab(activityIndex);
        onNavigationComplete?.();
      }
    }
  }, [autoNavigateToActivity, environment?.content?.activities?.length, onNavigationComplete]);

  // 🚀 Smart Idle Preloader - preload ai-docent only if present in activities
  const activitiesToPreload = useMemo(() => {
    if (!environment?.content?.activities) return [];
    return environment.content.activities
      .map(activity => activity.type)
      .filter(type => type === 'ai-docent'); // Only preload chatbot
  }, [environment?.content?.activities]);

  useIdlePreloader({ 
    activityTypes: activitiesToPreload,
    idleTime: 3000, // 3 seconds idle time
    disabled: previewMode // Don't preload in preview mode
  });

  const fetchEnvironment = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/environments/${shareUrl}`);
      const result = await response.json();

      if (!result.success) {
        setError(result.error || 'Leeromgeving niet gevonden');
        return;
      }

      setEnvironment(result.data);
    } catch (error) {
      console.error('Error fetching environment:', error);
      setError('Er is een fout opgetreden bij het laden van de leeromgeving');
    } finally {
      setLoading(false);
    }
  };

  // Listen for environment refresh requests (e.g., after exam variant regeneration)
  useEffect(() => {
    const handler = () => {
      fetchEnvironment()
    }
    window.addEventListener('environment-refresh-request', handler as EventListener)
    return () => window.removeEventListener('environment-refresh-request', handler as EventListener)
  }, [])

  // 🔧 Clear sessionStorage for all flashcard modes - called after AI regeneration  
  const clearFlashcardSessionStorage = () => {
    try {
      console.log(`🧹 TIMING: REGENERATION clearing all mode states at ${new Date().toISOString()}`);
      
      // 🔍 Debug: Check what's in storage BEFORE clearing
      const practiceKey = `leerlab_${shareUrl}_practice_state`;
      const writeKey = `leerlab_${shareUrl}_write_state`;
      const memoryKey = `leerlab_${shareUrl}_memory-game_state`;
      
      console.log('🔍 TIMING: BEFORE REGENERATION clearing - sessionStorage contents:', {
        practiceKey,
        practiceValue: sessionStorage.getItem(practiceKey),
        writeValue: sessionStorage.getItem(writeKey),
        memoryValue: sessionStorage.getItem(memoryKey),
        allKeys: Object.keys(sessionStorage)
      });
      
      // 🔧 NEW: Use clearAllModeStates utility function to properly reset all modes
      clearAllModeStates(shareUrl);
      console.log('🔄 TIMING: Used clearAllModeStates utility to reset all flashcard modes');
      
      // 🔍 Debug: Check what's in storage AFTER clearing
      console.log('🔍 TIMING: AFTER REGENERATION clearing - sessionStorage contents:', {
        practiceValue: sessionStorage.getItem(practiceKey),
        writeValue: sessionStorage.getItem(writeKey),
        memoryValue: sessionStorage.getItem(memoryKey),
        allKeys: Object.keys(sessionStorage)
      });
      
      console.log(`✅ TIMING: REGENERATION All mode states cleared successfully at ${new Date().toISOString()}`);
      
    } catch (error) {
      console.error('❌ REGENERATION: Failed to clear mode states:', error);
    }
  };

  // 🔧 Expose clearFlashcardSessionStorage via callback - called directly from parent
  useEffect(() => {
    if (onFlashcardRegenerated) {
      // Call the callback with the clear function as argument
      onFlashcardRegenerated(clearFlashcardSessionStorage);
    }
  }, [onFlashcardRegenerated, clearFlashcardSessionStorage]);

  // 🎧 Listen for flashcard add/edit events from FlashcardsActivity  
  useEffect(() => {
    const handleFlashcardAddNew = (event: CustomEvent) => {
      const newCard = event.detail;
      console.log('🆕 StudentInterface: Received flashcard-add-new event:', newCard);
      setGlobalAddedFlashcards(prev => {
        const updatedCards = [...prev, newCard];
        console.log('📊 StudentInterface: Updated globalAddedFlashcards:', updatedCards);
        return updatedCards;
      });
    };

    const handleFlashcardEdit = (event: CustomEvent) => {
      const { action, cardIndex, newCard } = event.detail;
      console.log('✏️ StudentInterface: Received flashcard-edit event:', { action, cardIndex, newCard });
      
      if (action === 'edit') {
        setGlobalEditedFlashcards(prev => {
          const updated = new Map(prev);
          updated.set(cardIndex, newCard);
          console.log('📊 StudentInterface: Updated globalEditedFlashcards:', Array.from(updated.entries()));
          return updated;
        });
      } else if (action === 'delete') {
        // Handle delete action (this should work with existing logic)
        console.log('🗑️ StudentInterface: Delete action for card:', cardIndex);
      }
    };

    window.addEventListener('flashcard-add-new', handleFlashcardAddNew as EventListener);
    window.addEventListener('flashcard-edit', handleFlashcardEdit as EventListener);
    
    return () => {
      window.removeEventListener('flashcard-add-new', handleFlashcardAddNew as EventListener);
      window.removeEventListener('flashcard-edit', handleFlashcardEdit as EventListener);
    };
  }, []);

  const switchToTab = (tab: 'home' | number) => {
    setCurrentTab(tab);
    // 🚀 Scroll to top when switching tabs to ensure users start at the beginning
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const markActivityComplete = (activityIndex: number) => {
    setCompletedActivities(prev => new Set([...prev, activityIndex]));
  };

  // 🎨 NEW: Function to handle color changes from modal  
  const handleColorChange = (newPrimaryColor: string, newTextColor: string) => {
    if (!environment) return;
    
    // 🎯 DEBUG LOG REMOVED
    
    // 🚀 CRITICAL FIX: In preview mode, update BOTH preview AND builder!
    if (previewMode || shareUrl === 'preview') {
      // console.log('🎯 PREVIEW MODE: Updating both preview and builder with color choice');
      
      // Update preview UI for immediate feedback
      setEnvironment(prev => ({
        ...prev!,
        customization: {
          ...prev!.customization,
          primaryColor: newPrimaryColor,
          textColor: newTextColor
        }
      }));
      
      // 🚀 NEW: Notify builder of color change via localStorage
      // This ensures the builder gets the user's color choice
      console.log('🚀 CRITICAL: Notifying builder of user color choice in preview');
      localStorage.setItem('environment_colors_preview', JSON.stringify({
        primaryColor: newPrimaryColor,
        textColor: newTextColor
      }));
      
      // 🚀 NEW: Trigger a custom event to notify builder immediately
      window.dispatchEvent(new CustomEvent('builder-color-change', {
        detail: { primaryColor: newPrimaryColor, textColor: newTextColor }
      }));
      
      return;
    }
    
    // Update environment customization
    setEnvironment(prev => ({
      ...prev!,
      customization: {
        ...prev!.customization,
        primaryColor: newPrimaryColor,
        textColor: newTextColor
      }
    }));
    
    // Save to localStorage for persistence (only in non-preview mode)
    const storageKey = `environment_colors_${shareUrl}`;
    // console.log('🚨 DEBUG handleColorChange: Writing to localStorage with key:', storageKey);
    // console.log('🚨 DEBUG handleColorChange: shareUrl is:', shareUrl);
    // console.log('🚨 DEBUG handleColorChange: newColors:', { primaryColor: newPrimaryColor, textColor: newTextColor });
    
    localStorage.setItem(storageKey, JSON.stringify({
      primaryColor: newPrimaryColor,
      textColor: newTextColor
    }));
  };

  // 🤖 NEW: Quiz Feedback Mode State Management
  const [quizFeedbackMode, setQuizFeedbackMode] = useState<'ai' | 'manual' | 'hybrid'>('ai');
  
  // 🔄 NEW: Handler for quiz feedback mode changes from QuizEngine
  const handleQuizFeedbackModeChange = useCallback((mode: 'ai' | 'manual' | 'hybrid') => {
    setQuizFeedbackMode(mode);
    console.log('🔄 Quiz feedback mode changed to:', mode);
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
          <p className="text-purple-700 font-medium">Leeromgeving wordt geladen...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center max-w-md mx-auto p-8">
          <div className="text-6xl mb-4">❌</div>
          <h1 className="text-2xl font-bold text-purple-900 mb-4">Oeps!</h1>
          <p className="text-purple-700 mb-6">{error}</p>
          <button
            onClick={() => window.location.href = '/'}
            className="bg-purple-600 text-white px-6 py-3 rounded-lg hover:bg-purple-700 transition-colors"
          >
            Terug naar Home
          </button>
        </div>
      </div>
    );
  }

  if (!environment) {
    return null;
  }

  // Calculate overall progress based on completed activities
  const progress = (completedActivities.size / (environment.content.activities?.length || 1)) * 100;
  
  // 🎨 IMPROVED: Get colors with safe fallbacks (for display only - never modify original data)
  // These are local display variables and do NOT affect the source customization data
  const primaryColor = environment.customization?.primaryColor || environment.customization?.brandColor || '#7C3AED';
  const secondaryColor = environment.customization?.secondaryColor || '#4F46E5';
  const textColor = environment.customization?.textColor || 'white';
  
  // 🎯 FIXED: Removed debug log that caused excessive renders
  
  // 🎨 Get normalized color values and UI colors for custom color support with smart contrast detection
  const uiColors = getUIColors(textColor, primaryColor);
  
  // 🌟 Smart container colors for visual hierarchy
  const outerContainerColors = getSmartContainerColors(primaryColor, 'outer');
  const middleContainerColors = getSmartContainerColors(primaryColor, 'middle');
  const innerContainerColors = getSmartContainerColors(primaryColor, 'inner');
  
  // 🎯 Smart Header Styling: Voor donkere primary colors maak actieve elementen lichter voor contrast
  const isDarkPrimary = getLuminance(primaryColor) <= 0.5;
  const activeElementStyling = {
    background: isDarkPrimary ? 'rgba(255, 255, 255, 0.95)' : innerContainerColors.solid,
    text: isDarkPrimary ? '#1f2937' : uiColors.text
  };
  const inactiveElementStyling = {
    background: isDarkPrimary ? 'rgba(255, 255, 255, 0.15)' : middleContainerColors.solid,
    text: isDarkPrimary ? textColor : uiColors.text
  };
  // Backwards compatibility voor activity cards
  const headerButtonStyling = activeElementStyling;
  
  // 🆕 Smart Colors for Navigation - Dynamic contrast for light/dark primary colors
  const smartColors = {
    text: getLuminance(primaryColor) > 0.5 ? '#000000' : '#FFFFFF',
    background: getLuminance(primaryColor) > 0.5 ? 'rgba(0, 0, 0, 0.08)' : primaryColor,
    border: getLuminance(primaryColor) > 0.5 ? 'rgba(0, 0, 0, 0.15)' : 'rgba(255, 255, 255, 0.2)'
  };
  
  // Get display title (use environmentTitle if available, otherwise fall back to title)
  const displayTitle = environment.customization.environmentTitle?.trim() || environment.title;

  return (
    <div 
      className="min-h-screen relative"
      style={{
        backgroundColor: outerContainerColors.solid,
        backgroundImage: `radial-gradient(circle at 20% 50%, rgba(255,255,255,0.1) 0%, transparent 50%), 
                         radial-gradient(circle at 80% 20%, rgba(255,255,255,0.1) 0%, transparent 50%)`
      }}
    >
      {/* Background Effects */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {/* Pulserende bollen verwijderd voor een schonere uitstraling */}
      </div>

      {/* Header with Navigation */}
      <motion.div 
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className={`backdrop-blur-xl border-b sticky ${previewMode ? 'top-20' : 'top-0'} z-40 shadow-xl`}
        style={{ 
          backgroundColor: outerContainerColors.solid,
          borderBottomColor: outerContainerColors.solid,
          boxShadow: `0 8px 32px rgba(0,0,0,0.1)`
        }}
      >


        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header Title - Prominently displayed */}
          <motion.div 
            className="text-center py-2 relative flex items-center"
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.1 }}
          >
            {/* Color & Section buttons - Left side - Fixed width */}
            {previewMode ? (
              <div className="w-[240px] flex items-center gap-3">
                <ColorPaletteButton
                  currentColor={primaryColor}
                  textColor={textColor}
                  onClick={() => setIsColorModalOpen(true)}
                />
                
                {/* 🎯 Sectie toevoegen knop alleen zichtbaar op overzicht pagina */}
                {currentTab === 'home' && (
                  <AddSectionButton
                    textColor={textColor}
                    onAddBadge={() => {
                      setCurrentTab('home');
                      addExtraBadge();
                    }}
                    onAddLogo={() => {
                      setCurrentTab('home');
                      addExtraLogo();
                    }}
                    onAddTextBlock={() => {
                      setCurrentTab('home');
                      addExtraTextBlock();
                    }}
                    onOpenLogoModal={() => {
                      setCurrentTab('home');
                      setIsLogoModalOpen(true);
                    }}
                    badgeCount={3 + extraBadgeCount}
                  logoCount={1 + extraLogoCount}
                  textBlockCount={2 + extraTextBlockCount}
                  maxItems={5}
                  />
                )}
              </div>
            ) : (
              <div className="w-[240px]" />
            )}

            {/* Title - Perfect Center met stabiele layout */}
            <div className="flex-1 flex justify-center">
              {/* 🎨 Title Container - Perfect gecentreerd */}
              <motion.div
                className="px-8 py-5 rounded-2xl shadow-lg backdrop-blur-md border-2"
                style={{ 
                  backgroundColor: activeElementStyling.background,
                  borderColor: getLuminance(primaryColor) > 0.5 ? textColor : activeElementStyling.background
                }}
                whileHover={{ scale: 1.02, y: -2 }}
                transition={{ duration: 0.2 }}
              >
                <h1 className="text-xl lg:text-2xl font-bold" style={{ color: activeElementStyling.text }}>
                  {editableData.environmentTitle.trim() ? (
                    <>LeerLab: <span style={{ color: activeElementStyling.text }}>{editableData.environmentTitle.trim()}</span></>
                  ) : (
                    'LeerLab'
                  )}
                </h1>
              </motion.div>
            </div>

            {/* 🚨 Rechter sectie - Preview Mode + Logo (stabiel!) */}
            <div className="w-[240px] flex items-center justify-end gap-3">
              {/* Preview Mode Indicator */}
              {previewMode && (
                <motion.div
                  className="px-5 py-5 rounded-xl shadow-lg backdrop-blur-md border-2 bg-red-600 border-red-500"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.3, duration: 0.5 }}
                  whileHover={{ scale: 1.05 }}
                >
                  <div className="flex items-center gap-2 text-white font-bold">
                    <motion.span
                      className="text-yellow-300 text-lg"
                      animate={{ rotate: [0, 10, -10, 0] }}
                      transition={{ duration: 1.5, repeat: Infinity, repeatType: "reverse" }}
                    >
                      ⚠️
                    </motion.span>
                    <span className="text-sm lg:text-base">Bouw Modus</span>
                    <motion.span
                      className="w-3 h-3 rounded-full bg-yellow-300"
                      animate={{ scale: [1, 1.3, 1], opacity: [0.7, 1, 0.7] }}
                      transition={{ duration: 2, repeat: Infinity }}
                    />
                  </div>
                </motion.div>
              )}
              
              {/* Header Logo */}
              {previewMode && editableData.logoUrl.trim() && (
                <ResizableLogo
                  src={editableData.logoUrl.trim()}
                  alt="School Logo"
                  initialSize={logoSizes.header}
                  onSizeChange={(newSize) => setLogoSizes(prev => ({ ...prev, header: newSize }))}
                  textColor={textColor}
                  onDelete={() => updateEditableData('logoUrl', '')}
                  onEdit={() => {
                    setLogoEditMode(true); // Activate edit mode
                  }}
                  isHeader={true}
                />
              )}
            </div>
          </motion.div>

          {/* Navigation Tabs */}
          <motion.div 
            className="flex items-center justify-center gap-3 pb-2"
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.3 }}
          >
            {/* Home Tab */}
            <motion.button
              onClick={() => switchToTab('home')}
              className="flex items-center px-6 py-3 rounded-2xl font-semibold text-sm transition-all duration-300 backdrop-blur-md shadow-lg"
              style={{
                ...(currentTab === 'home' ? {
                  backgroundColor: activeElementStyling.background,
                  color: activeElementStyling.text,
                  boxShadow: `0 8px 25px rgba(0,0,0,0.15), 0 0 20px ${primaryColor}30`,
                  border: `2px solid ${textColor}`
                } : {
                  backgroundColor: inactiveElementStyling.background,
                  color: inactiveElementStyling.text,
                  border: `2px solid ${textColor}`,
                  boxShadow: '0 4px 15px rgba(0,0,0,0.1)'
                })
              }}
              whileHover={{ scale: 1.05, y: -2 }}
              whileTap={{ scale: 0.95 }}
            >
              <Home className="w-4 h-4 mr-2" />
              Overzicht
            </motion.button>

            {/* Activity Tabs */}
            {(environment?.content?.activities || []).map((activity, index) => {
              const isCompleted = completedActivities.has(index);
              const isActive = currentTab === index;
              
              return (
                <motion.button
                  key={activity?.id || `activity-${index}`}
                  onClick={() => switchToTab(index)}
                  className="flex items-center px-6 py-3 rounded-2xl font-semibold text-sm transition-all duration-300 max-w-xs backdrop-blur-md shadow-lg"
                  style={{
                    ...(isActive ? {
                      backgroundColor: activeElementStyling.background,
                      color: activeElementStyling.text,
                      boxShadow: `0 8px 25px rgba(0,0,0,0.15), 0 0 20px ${primaryColor}30`,
                      border: `2px solid ${textColor}`
                    } : isCompleted ? {
                      backgroundColor: inactiveElementStyling.background,
                      color: inactiveElementStyling.text,
                      boxShadow: '0 6px 20px rgba(16, 185, 129, 0.2)',
                      border: `2px solid ${textColor}`
                    } : {
                      backgroundColor: inactiveElementStyling.background,
                      color: inactiveElementStyling.text,
                      border: `2px solid ${textColor}`,
                      boxShadow: '0 4px 15px rgba(0,0,0,0.1)'
                    })
                  }}
                  whileHover={{ scale: 1.05, y: -2 }}
                  whileTap={{ scale: 0.95 }}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 + index * 0.1 }}
                >
                  <span className="mr-2">
                    {isCompleted ? <CheckCircle className="w-4 h-4" /> : getActivityIconSmall(activity?.type || 'default')}
                  </span>
                  <span className="truncate text-sm">
                    {activity?.type === 'theory' ? 'Theorie' : 
                     activity?.type === 'flashcards' ? 'Flashcards' : 
                     activity?.type === 'youtube-videos' ? 'Video' : 
                     activity?.type === 'exam-questions' ? 'Examenvragen' : 
                     activity?.title}
                  </span>
                </motion.button>
              );
            })}

            {/* Add Activity Tab - Only in Preview Mode */}
            {previewMode && onAddActivity && (
              <motion.button
                onClick={onAddActivity}
                className="flex items-center px-6 py-3 rounded-2xl font-semibold text-sm transition-all duration-300 backdrop-blur-md shadow-lg border-2 border-dashed"
                style={{
                  backgroundColor: inactiveElementStyling.background,
                  color: inactiveElementStyling.text,
                  borderColor: textColor,
                  boxShadow: '0 4px 15px rgba(0,0,0,0.1)'
                }}
                whileHover={{ 
                  scale: 1.05, 
                  y: -2,
                  backgroundColor: activeElementStyling.background,
                  color: activeElementStyling.text,
                  borderStyle: 'solid'
                }}
                whileTap={{ scale: 0.95 }}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 + (environment?.content?.activities?.length || 0) * 0.1 }}
              >
                <span className="mr-2 text-lg">+</span>
                <span className="text-sm">Activiteit Toevoegen</span>
              </motion.button>
            )}
          </motion.div>

          {/* 🎯 Mini Navigation for Theory Activities */}
          {currentTab !== 'home' && 
           (environment?.content?.activities || [])[currentTab as number]?.type === 'theory' && (
            <motion.div 
              className="px-4 pb-2"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
            >
              <TheoryMiniNavigation 
                activity={(environment?.content?.activities || [])[currentTab as number]}
                primaryColor={primaryColor}
                textColor={textColor}
                smartColors={smartColors}

              />
            </motion.div>
          )}

          {/* 🗃️ Mini Navigation for Flashcard Activities */}
          {currentTab !== 'home' && 
           (environment?.content?.activities || [])[currentTab as number]?.type === 'flashcards' && (
            <motion.div 
              className="px-4 pb-2"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
            >
              <FlashcardMiniNavigation 
                activity={(environment?.content?.activities || [])[currentTab as number]}
                primaryColor={primaryColor}
                textColor={textColor}
                smartColors={smartColors}
                onModeChange={(mode: string) => {
                  // Mode will be managed in FlashcardsActivity via state
                  window.dispatchEvent(new CustomEvent('flashcard-mode-change', { detail: mode }));
                }}
              />
            </motion.div>
          )}
        </div>
      </motion.div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">

        {/* Tab Content */}
        <AnimatePresence mode="wait">
          <motion.div 
            key={currentTab}
            className="p-4 lg:p-6 relative"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -30 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
          >
            
            {currentTab === 'home' ? (
              <HomeTabContent 
                environment={environment}
                completedActivities={completedActivities}
                onStartActivity={switchToTab}
                primaryColor={primaryColor}
                secondaryColor={secondaryColor}
                textColor={textColor}
                outerContainerColors={outerContainerColors}
                middleContainerColors={middleContainerColors}
                innerContainerColors={innerContainerColors}
                headerButtonStyling={headerButtonStyling}
                previewMode={previewMode}
                onAddActivity={onAddActivity}
                onRemoveActivity={onRemoveActivity}
                editableData={editableData}
                updateEditableData={updateEditableData}
                clearEditableField={clearEditableField}
                logoSizes={logoSizes}
                setLogoSizes={setLogoSizes}
                logoEditMode={logoEditMode}
                setLogoEditMode={setLogoEditMode}
                onOpenLogoModal={() => setIsLogoModalOpen(true)}
              />
            ) : (
              <ActivityTabContent 
                activity={(environment?.content?.activities || [])[currentTab as number]}
                primaryColor={primaryColor}
                secondaryColor={secondaryColor}
                textColor={textColor}
                previewMode={previewMode}
                feedbackMode={feedbackMode} // 🗑️ NEW: Explicit feedbackMode prop
                onContentBlockFeedback={onContentBlockFeedback}
                onContentBlockDelete={onContentBlockDelete} // 🗑️ FIX: Pass delete callback
                onContentBlockEdit={onContentBlockEdit} // ✏️ NEW: Pass edit callback
                regeneratingBlocks={regeneratingBlocks}
                deletingBlocks={deletingBlocks} // 🗑️ FIX: Pass deleting blocks state
                logoUrl={environment?.customization?.logoUrl}
                shareUrl={shareUrl}
                previewSourceContent={(environment as any)?.content?.sourceContent as string | undefined}
                environmentId={environment?.id}
                sourceContent={(environment as any)?.content?.sourceContent || (environment as any)?.source_content || environment?.title}
                globalAddedFlashcards={globalAddedFlashcards} // 🆕 Pass global added flashcards
                globalEditedFlashcards={globalEditedFlashcards} // ✏️ Pass global edited flashcards
                // 🤖 NEW: Quiz feedback mode props
                quizFeedbackMode={quizFeedbackMode}
                setQuizFeedbackMode={setQuizFeedbackMode}
                // 🔄 NEW: Pass feedback mode change handler
                onQuizFeedbackModeChange={handleQuizFeedbackModeChange}
                // 🛠️ NEW: Pass custom feedback editor modal state
                isCustomFeedbackEditorOpen={isCustomFeedbackEditorOpen}
                setIsCustomFeedbackEditorOpen={setIsCustomFeedbackEditorOpen}
                // 🔑 Pass environment-level hints for AI-docent
                topicHint={(environment?.customization?.environmentTitle || environment?.title || '') as string}
                targetAudience={(environment?.customization?.targetAudience || '') as string}
                // 🤖 AI-docent hoisted state for persistence
                aiDocentMessages={aiDocentMessages}
                onAiDocentMessagesChange={setAiDocentMessages}
                aiDocentLoading={aiDocentLoading}
                onAiDocentLoadingChange={setAiDocentLoading}
                aiDocentError={aiDocentError}
                onAiDocentErrorChange={setAiDocentError}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </div>



      {/* Color Personalization Modal - Preview only */}
      {previewMode && (
        <ColorPersonalizationModal
          isOpen={isColorModalOpen}
          onClose={() => setIsColorModalOpen(false)}
          currentPrimaryColor={primaryColor}
          currentTextColor={textColor}
          onColorChange={handleColorChange}
        />
      )}

      {/* Logo Upload Modal - Preview only */}
      {previewMode && (
        <LogoUploadModal
          isOpen={isLogoModalOpen}
          onClose={() => setIsLogoModalOpen(false)}
          onSubmit={(logoUrl) => addSmartLogo(logoUrl)}
          textColor={textColor}
          primaryColor={primaryColor}
        />
      )}

      {/* 🛠️ NEW: Custom Feedback Editor Modal */}
      <AnimatePresence>
        {isCustomFeedbackEditorOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
            onClick={() => setIsCustomFeedbackEditorOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-7xl max-h-[90vh] overflow-auto"
              onClick={e => e.stopPropagation()}
            >
              <CustomFeedbackEditor
                quizContent={environment?.content?.activities?.find((_, index) => currentTab === index && environment?.content?.activities[index]?.type === 'quiz')?.content}
                shareUrl={shareUrl}
                activityId={environment?.content?.activities?.find((_, index) => currentTab === index && environment?.content?.activities[index]?.type === 'quiz')?.id}
                primaryColor={primaryColor}
                textColor={textColor}
                onClose={() => setIsCustomFeedbackEditorOpen(false)}
                onCustomFeedbackChange={(feedback) => {
                  console.log('🔄 Custom feedback updated:', feedback);
                  // TODO: Update the actual custom feedback in QuizGridActivity
                }}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}

// Activity Content Component
function ActivityContent({ 
  activity, 
  primaryColor = '#7C3AED', 
  secondaryColor = '#4F46E5',
  textColor = 'white',
  previewMode = false,
  feedbackMode = false, // 🗑️ NEW: Explicit feedbackMode prop
  onContentBlockFeedback,
  onContentBlockDelete, // 🗑️ NEW: Delete callback
  onContentBlockEdit, // ✏️ NEW: Edit callback
  regeneratingBlocks = new Set(),
  deletingBlocks = new Set(), // 🗑️ NEW: Deleting blocks state
  onFlashcardFeedback,
  logoUrl,
  shareUrl,
  environmentId,
  sourceContent,
  globalAddedFlashcards = [], // 🆕 NEW: Global added flashcards prop
  globalEditedFlashcards = new Map(), // ✏️ NEW: Global edited flashcards prop
  // 🤖 NEW: Quiz feedback mode props
  quizFeedbackMode,
  setQuizFeedbackMode,
  onQuizFeedbackModeChange,
  // 🔑 Optional hints/preview input for AI‑docent
  topicHint,
  targetAudience,
  previewSourceContent,
  // 🤖 AI-docent hoisted state for persistence
  aiDocentMessages,
  onAiDocentMessagesChange,
  aiDocentLoading,
  onAiDocentLoadingChange,
  aiDocentError,
  onAiDocentErrorChange
}: { 
  activity: GeneratedActivity;
  primaryColor?: string;
  secondaryColor?: string;
  textColor?: string;
  previewMode?: boolean;
  feedbackMode?: boolean; // 🗑️ NEW: Explicit feedbackMode prop
  onContentBlockFeedback?: (blockType: any, blockId: string, feedback: string) => void;
  onContentBlockDelete?: (blockType: any) => void; // 🗑️ NEW: Delete callback prop
  onContentBlockEdit?: (blockType: any, newContent: string) => void; // ✏️ NEW: Edit callback prop
  regeneratingBlocks?: Set<string>;
  deletingBlocks?: Set<string>; // 🗑️ NEW: Deleting blocks state prop
  onFlashcardFeedback?: (blockType: any, blockId: string, feedback: string) => void;
  logoUrl?: string;
  shareUrl: string;
  environmentId?: string;
  sourceContent?: string;
  globalAddedFlashcards?: Array<{ front: string; back: string }>; // 🆕 NEW: Global added flashcards prop
  globalEditedFlashcards?: Map<number, { front: string; back: string }>; // ✏️ NEW: Global edited flashcards prop
  // 🤖 NEW: Quiz feedback mode props
  quizFeedbackMode?: 'ai' | 'manual' | 'hybrid';
  setQuizFeedbackMode?: React.Dispatch<React.SetStateAction<'ai' | 'manual' | 'hybrid'>>;
  onQuizFeedbackModeChange?: (mode: 'ai' | 'manual' | 'hybrid') => void;
  // 🔑 Optional environment-level hints for AI-docent
  topicHint?: string;
  targetAudience?: string;
  previewSourceContent?: string;
  // 🤖 AI-docent hoisted state for persistence
  aiDocentMessages?: Array<{ role: 'user' | 'assistant'; content: string }>;
  onAiDocentMessagesChange?: (messages: Array<{ role: 'user' | 'assistant'; content: string }>) => void;
  aiDocentLoading?: boolean;
  onAiDocentLoadingChange?: (loading: boolean) => void;
  aiDocentError?: string | null;
  onAiDocentErrorChange?: (error: string | null) => void;

}) {
  // Gebruik de aangeleverde textColor direct (geen hard-normalisatie naar wit/zwart)
  const normalizedTextColor = textColor || 'white';
  
  // Check if activity exists before accessing type
  if (!activity) {
    return (
      <div className="text-center py-8">
        <p className="mb-4" style={{ color: primaryColor }}>
          Geen activiteit beschikbaar.
        </p>
      </div>
    );
  }

  switch (activity.type) {
    case 'theory':
      // 🎯 DEBUG LOG REMOVED
      
      return (
        <TheoryActivity 
          activity={activity} 
          primaryColor={primaryColor} 
          secondaryColor={secondaryColor} 
          textColor={normalizedTextColor as any} 
          previewMode={previewMode} 
          feedbackMode={previewMode} 
          onContentBlockFeedback={onContentBlockFeedback} 
          onContentBlockDelete={onContentBlockDelete} 
          onContentBlockEdit={onContentBlockEdit} 
          regeneratingBlocks={regeneratingBlocks} 
          deletingBlocks={deletingBlocks}

        />
      );
    case 'quiz-millionaire':
      return (
        <MillionaireQuizActivity
          activity={activity as any}
          primaryColor={primaryColor}
          textColor={normalizedTextColor as any}
          environmentId={(shareUrl && shareUrl !== 'preview') ? environmentId : undefined}
          sourceContent={previewMode ? (previewSourceContent || (activity as any)?.content?.sourceContent || '') : (sourceContent || '')}
        />
      );
    case 'flashcards':
              return <FlashcardsActivity activity={activity} primaryColor={primaryColor} secondaryColor={secondaryColor} textColor={normalizedTextColor} previewMode={previewMode} feedbackMode={feedbackMode} onActivityFeedback={onFlashcardFeedback || onContentBlockFeedback} onContentBlockFeedback={onContentBlockFeedback} regeneratingBlocks={regeneratingBlocks} logoUrl={logoUrl} shareUrl={shareUrl} globalAddedFlashcards={globalAddedFlashcards} globalEditedFlashcards={globalEditedFlashcards} />;
    case 'exam-questions':
      return (
        <ExamQuestionsActivity 
          activity={activity as any}
          primaryColor={primaryColor}
          secondaryColor={secondaryColor}
          textColor={normalizedTextColor}
          previewMode={previewMode}
          shareUrl={shareUrl}
          sourceContent={previewMode ? (previewSourceContent || (activity as any)?.content?.sourceContent || '') : (sourceContent || '')}
          educationLevel={(activity as any)?.content?.meta?.educationLevel}
        />
      );
    case 'exercise':
      return <ExerciseActivity activity={activity} primaryColor={primaryColor} secondaryColor={secondaryColor} textColor={normalizedTextColor as any} />;
    case 'youtube-videos':
      return <YouTubeActivity activity={activity} primaryColor={primaryColor} secondaryColor={secondaryColor} textColor={normalizedTextColor as any} />;
    case 'ai-docent':
      // Build rich preview context from activity content when in builder preview
      const previewContext = useMemo(() => {
        try {
          const fromProp = (previewSourceContent as string) || ''
          const src = fromProp || ((activity as any)?.content?.sourceContent) || ''
          const blocks = ((activity as any)?.content?.theoryContent?.blocks)
          if (blocks && typeof blocks === 'object') {
            const parts = Object.keys(blocks).map(k => {
              const b = (blocks as any)[k]
              return (b?.content?.text || '').toString()
            }).filter(Boolean)
            return [src, ...parts].filter(Boolean).join('\n\n')
          }
          return src
        } catch { return '' }
      }, [activity, previewSourceContent])
      return (
        <ActivityLoader
          activityType="ai-docent"
          content={{
            activity,
            shareUrl,
            primaryColor,
            textColor: normalizedTextColor,
            previewContextText: previewContext,
            messages: aiDocentMessages,
            onMessagesChange: onAiDocentMessagesChange,
            loading: aiDocentLoading,
            onLoadingChange: onAiDocentLoadingChange,
            error: aiDocentError,
            onErrorChange: onAiDocentErrorChange
          }}
          environmentId={environment?.id}
          isPreview={previewMode}
        />
      );
    default:
      return (
        <div className="text-center py-8">
          <p className="mb-4" style={{ color: primaryColor }}>
            Activity type &quot;{activity.type}&quot; is nog niet geïmplementeerd.
          </p>
          <pre className="text-left bg-gray-50 p-4 rounded text-sm overflow-auto">
            {JSON.stringify(activity.content, null, 2)}
          </pre>
        </div>
      );
  }
}

// TheoryActivity moved to components/activities/theory/TheoryActivity.tsx

// QuizActivity moved to components/activities/quiz/QuizActivity.tsx

// FlashcardsActivity moved to components/activities/flashcards/FlashcardsActivity.tsx

// ExerciseActivity moved to components/activities/exercise/ExerciseActivity.tsx

// YouTubeActivity moved to components/activities/youtube/YouTubeActivity.tsx

// Helper function to get activity icons (legacy)
function getActivityIcon(activityType: string): string {
  const iconMap: { [key: string]: string } = {
    'theory': '📖',
    'quiz': '🎯',
    'flashcards': '🗃️',
    'practice-questions': '🤔',
    'escape-room': '🎮',
    'memory-game': '🔄',
    'youtube-videos': '🎥'
  };
  return iconMap[activityType] || '📋';
}

// Modern icon component function for enhanced UI
function getActivityIconComponent(activityType: string): JSX.Element {
  const iconMap: { [key: string]: React.ReactElement } = {
    'theory': <BookOpen className="w-full h-full" />,
    'quiz': <HelpCircle className="w-full h-full" />,
    'flashcards': <Layers className="w-full h-full" />,
    'practice-questions': <CheckCircle className="w-full h-full" />,
    'escape-room': <Gamepad2 className="w-full h-full" />,
    'memory-game': <RotateCcw className="w-full h-full" />,
    'exercise': <FileText className="w-full h-full" />,
    'youtube-videos': <PlayCircle className="w-full h-full" />
  };
  return iconMap[activityType] || <FileText className="w-full h-full" />;
}

// Small icon component for header tabs
function getActivityIconSmall(activityType: string): JSX.Element {
  const iconMap: { [key: string]: JSX.Element } = {
    'theory': <BookOpen className="w-4 h-4" />,
    'quiz': <HelpCircle className="w-4 h-4" />,
    'flashcards': <Layers className="w-4 h-4" />,
    'practice-questions': <CheckCircle className="w-4 h-4" />,
    'escape-room': <Gamepad2 className="w-4 h-4" />,
    'memory-game': <RotateCcw className="w-4 h-4" />,
    'exercise': <FileText className="w-4 h-4" />,
    'youtube-videos': <PlayCircle className="w-4 h-4" />
  };
  return iconMap[activityType] || <FileText className="w-4 h-4" />;
}

// Activity type labels for UI
function getActivityTypeLabel(activityType: string): string {
  const labelMap: { [key: string]: string } = {
    'theory': 'Theorie',
    'quiz': 'Quiz',
    'flashcards': 'Flashcards',
    'practice-questions': 'Oefenvragen',
    'escape-room': 'Escape Room',
    'memory-game': 'Memory Game',
    'exercise': 'Oefening',
    'youtube-videos': 'Video'
  };
  return labelMap[activityType] || 'Activiteit';
}

// 🎨 NEW: Resizable Logo Component
function ResizableLogo({ 
  src, 
  alt, 
  initialSize, 
  onSizeChange, 
  textColor, 
  onDelete,
  onEdit, 
  className = "",
  isHeader = false 
}: {
  src: string;
  alt: string;
  initialSize: { width: number; height: number };
  onSizeChange: (size: { width: number; height: number }) => void;
  textColor: string;
  onDelete: () => void;
  onEdit: () => void;
  className?: string;
  isHeader?: boolean;
}) {
  const [isResizing, setIsResizing] = useState(false);
  const [size, setSize] = useState(initialSize);
  const [startPos, setStartPos] = useState({ x: 0, y: 0 });
  const [startSize, setStartSize] = useState({ width: 0, height: 0 });
  const [naturalAspectRatio, setNaturalAspectRatio] = useState<number | null>(null);
  const [imageLoaded, setImageLoaded] = useState(false);

  // Update size when initialSize changes
  useEffect(() => {
    setSize(initialSize);
  }, [initialSize]);

  // Handle image load to get natural aspect ratio
  const handleImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    const aspectRatio = img.naturalWidth / img.naturalHeight;
    setNaturalAspectRatio(aspectRatio);
    setImageLoaded(true);
    
    // If this is the first load and no custom size is set, adjust to natural ratio
    if (!imageLoaded && size.width === initialSize.width && size.height === initialSize.height) {
      const newHeight = Math.round(size.width / aspectRatio);
      const newSize = { width: size.width, height: newHeight };
      setSize(newSize);
      onSizeChange(newSize);
    }
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizing(true);
    setStartPos({ x: e.clientX, y: e.clientY });
    setStartSize(size);
  };

  const handleMouseMove = (e: MouseEvent) => {
    if (!isResizing) return;
    
    const deltaX = e.clientX - startPos.x;
    const deltaY = e.clientY - startPos.y;
    
    // Use natural aspect ratio if available, otherwise fall back to current size ratio
    const aspectRatio = naturalAspectRatio || (startSize.width / startSize.height);
    let newWidth = Math.max(20, startSize.width + deltaX);
    let newHeight = newWidth / aspectRatio;
    
    // Limit maximum size
    const maxSize = isHeader ? 120 : 400;
    if (newWidth > maxSize) {
      newWidth = maxSize;
      newHeight = newWidth / aspectRatio;
    }

    const newSize = { width: Math.round(newWidth), height: Math.round(newHeight) };
    setSize(newSize);
    onSizeChange(newSize);
  };

  const handleMouseUp = () => {
    setIsResizing(false);
  };

  useEffect(() => {
    if (isResizing) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isResizing, startPos, startSize, size]);

  return (
    <div className={`relative group ${className}`}>
      <img 
        src={src}
        alt={alt}
        className={`rounded-lg shadow-lg object-contain bg-white/10 backdrop-blur-sm px-2 py-1 border-2 ${isResizing ? 'cursor-nw-resize' : ''}`}
        style={{ 
          width: `${size.width}px`,
          height: `${size.height}px`,
          borderColor: textColor,
          transition: isResizing ? 'none' : 'all 0.2s ease'
        }}
        onLoad={handleImageLoad}
        onError={(e) => {
          e.currentTarget.style.display = 'none';
        }}
      />
      
      {/* Resize Handle */}
      <div
        className={`absolute -bottom-1 -right-1 w-4 h-4 bg-white/90 border-2 border-gray-400 rounded cursor-nw-resize opacity-0 group-hover:opacity-100 transition-opacity ${isResizing ? 'opacity-100' : ''}`}
        onMouseDown={handleMouseDown}
        title="Sleep om grootte aan te passen"
      >
        <div className="w-full h-full flex items-center justify-center">
          <div className="w-1 h-1 bg-gray-600 rounded-full"></div>
        </div>
      </div>

      {/* Edit and Delete Buttons */}
      <div className="absolute -top-2 -right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          onClick={onEdit}
          className="p-1 bg-blue-500 text-white rounded-full shadow-lg hover:bg-blue-600 transition-colors"
          title="Logo bewerken"
        >
          <Edit3 className="w-3 h-3" />
        </button>
        <button
          onClick={onDelete}
          className="p-1 bg-red-500 text-white rounded-full shadow-lg hover:bg-red-600 transition-colors"
          title="Logo verwijderen"
        >
          <Trash2 className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
}

// Home Tab Content Component
function HomeTabContent({ 
  environment, 
  completedActivities, 
  onStartActivity, 
  primaryColor, 
  secondaryColor,
  textColor,
  outerContainerColors,
  middleContainerColors,
  innerContainerColors,
  headerButtonStyling,
  previewMode = false,
  onAddActivity,
  onRemoveActivity,
  editableData,
  updateEditableData,
  clearEditableField,
  logoSizes,
  setLogoSizes,
  logoEditMode,
  setLogoEditMode,
  onOpenLogoModal
}: {
  environment: LearningEnvironment;
  completedActivities: Set<number>;
  onStartActivity: (tab: 'home' | number) => void;
  primaryColor: string;
  secondaryColor: string;
  textColor: string;
  outerContainerColors: { background: string; border: string; hover: string; solid: string; };
  middleContainerColors: { background: string; border: string; hover: string; solid: string; };
  innerContainerColors: { background: string; border: string; hover: string; solid: string; };
  headerButtonStyling: { background: string; text: string; };
  previewMode?: boolean;
  onAddActivity?: () => void;
  onRemoveActivity?: (activityId: string) => void;
  editableData: EditablePersonalizationData;
  updateEditableData: (field: keyof EditablePersonalizationData, value: string) => void;
  clearEditableField: (field: keyof EditablePersonalizationData) => void;
  logoSizes: { 
    header: { width: number; height: number }; 
    main: { width: number; height: number };
    extra1: { width: number; height: number };
    extra2: { width: number; height: number };
    extra3: { width: number; height: number };
    extra4: { width: number; height: number };
  };
  setLogoSizes: React.Dispatch<React.SetStateAction<{ 
    header: { width: number; height: number }; 
    main: { width: number; height: number };
    extra1: { width: number; height: number };
    extra2: { width: number; height: number };
    extra3: { width: number; height: number };
    extra4: { width: number; height: number };
  }>>;
  logoEditMode: boolean;
  setLogoEditMode: React.Dispatch<React.SetStateAction<boolean>>;
  onOpenLogoModal: () => void;
}) {
  const progress = (completedActivities.size / (environment.content.activities?.length || 1)) * 100;
  
  // 🗑️ Delete Confirmation Modal State
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [activityToDelete, setActivityToDelete] = useState<{id: string, title: string} | null>(null);
  
  // 🎮 ESC key functionality for delete modal
  useEffect(() => {
    const handleEscapeKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && showDeleteModal) {
        setShowDeleteModal(false)
      }
    }

    if (showDeleteModal) {
      document.addEventListener('keydown', handleEscapeKey)
    }

    return () => {
      document.removeEventListener('keydown', handleEscapeKey)
    }
  }, [showDeleteModal])
  
  // 🎯 NEW: Edit mode states for each field
  const [editModes, setEditModes] = useState<{[key: string]: boolean}>({});
  
  const handleDeleteClick = (activity: any, index: number) => {
    // 🔧 Use id if available, else index as fallback
    const activityId = activity?.id || index.toString();
    console.log('🗑️ Delete button clicked for activity:', { activity, index, activityId, hasRealId: !!activity?.id });

    // In preview/builder modus: verwijder direct, zonder bevestigingsmodal
    if (previewMode && onRemoveActivity) {
      onRemoveActivity(activityId);
      return;
    }

    // Anders toon bevestigingsmodal (productiemodus)
    setActivityToDelete({
      id: activityId,
      title:
        activity?.type === 'theory' ? 'Theorie' :
        activity?.type === 'flashcards' ? 'Flashcards' :
        activity?.type === 'quiz' ? 'Quiz' :
        activity?.type === 'youtube-videos' ? 'Video' :
        activity?.title || 'Leeractiviteit',
    });
    setShowDeleteModal(true);
  };
  
  const confirmDelete = () => {
    if (activityToDelete && onRemoveActivity) {
      console.log('🗑️ Confirming delete for activity ID:', activityToDelete.id);
      onRemoveActivity(activityToDelete.id);
    }
    setShowDeleteModal(false);
    setActivityToDelete(null);
  };
  
  const cancelDelete = () => {
    setShowDeleteModal(false);
    setActivityToDelete(null);
  };
  
  // 🎯 NEW: Functions for inline editing
  const startEdit = (field: keyof EditablePersonalizationData) => {
    if (field === 'logoUrl') return; // Logo is now always inline
    setEditModes(prev => ({ ...prev, [field]: true }));
  };
  
  // 🎨 Get UI colors for custom color support with smart contrast detection
  const uiColors = getUIColors(textColor, primaryColor);
  
  // 🎯 NEW: Editable Field Component - WITH CURSOR POSITION FIX
  const EditableField = ({ 
    field, 
    placeholder, 
    multiline = false,
    maxLength,
    className = ""
  }: {
    field: keyof EditablePersonalizationData;
    placeholder: string;
    multiline?: boolean;
    maxLength?: number;
    className?: string;
  }) => {
    const value = editableData[field];
    const isEditing = editModes[field];
    const isEmpty = !value.trim();
    
    if (isEditing) {
      return (
        <div className="relative group">
          {multiline ? (
            <textarea
              key={`${field}-textarea`}
              value={value}
              onChange={(e) => {
                // console.log('🔥 DEBUG CURSOR TEXTAREA: onChange triggered for field:', field, 'with value:', e.target.value)
                // console.log('🔥 DEBUG CURSOR TEXTAREA: Selection start:', e.target.selectionStart)
                // console.log('🔥 DEBUG CURSOR TEXTAREA: Selection end:', e.target.selectionEnd)
                updateEditableData(field, e.target.value);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  setEditModes(prev => ({ ...prev, [field]: false }));
                } else if (e.key === 'Escape') {
                  setEditModes(prev => ({ ...prev, [field]: false }));
                }
              }}
              onBlur={() => setEditModes(prev => ({ ...prev, [field]: false }))}
              maxLength={maxLength}
              rows={3}
              className={`w-full bg-white/20 backdrop-blur-sm border-2 border-white/40 rounded-lg px-4 py-3 text-lg resize-none focus:outline-none focus:border-white/60 ${className}`}
              style={{ color: textColor }}
              placeholder={placeholder}
              autoFocus
            />
          ) : (
            <input
              key={`${field}-input`}
              value={value}
              onChange={(e) => {
                // console.log('🔥 DEBUG CURSOR INPUT: onChange triggered for field:', field, 'with value:', e.target.value)
                // console.log('🔥 DEBUG CURSOR INPUT: Selection start:', e.target.selectionStart)
                // console.log('🔥 DEBUG CURSOR INPUT: Selection end:', e.target.selectionEnd)
                updateEditableData(field, e.target.value);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  setEditModes(prev => ({ ...prev, [field]: false }));
                } else if (e.key === 'Escape') {
                  setEditModes(prev => ({ ...prev, [field]: false }));
                }
              }}
              onBlur={() => setEditModes(prev => ({ ...prev, [field]: false }))}
              maxLength={maxLength}
              className={`w-full bg-white/20 backdrop-blur-sm border-2 border-white/40 rounded-lg px-4 py-3 text-lg focus:outline-none focus:border-white/60 ${className}`}
              style={{ color: textColor }}
              placeholder={placeholder}
              autoFocus
            />
          )}
          <div className="absolute -bottom-6 left-0 text-xs" style={{ color: textColor }}>
            Enter = opslaan • Escape = annuleren
          </div>
        </div>
      );
    }
    
    return (
      <div className="group relative">
        <div 
          className={`cursor-pointer transition-all duration-200 hover:bg-white/10 rounded-lg p-2 -m-2 ${isEmpty ? 'opacity-60' : ''} ${className}`}
          onClick={() => startEdit(field)}
        >
          {isEmpty ? (
            <span className="italic" style={{ color: textColor }}>
              {placeholder}
            </span>
          ) : (
            <span style={{ color: textColor }}>
              {value}
            </span>
          )}
        </div>
        
        {/* Edit and Delete buttons */}
        <div className="absolute -top-2 -right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={(e) => {
              e.stopPropagation();
              startEdit(field);
            }}
            className="p-1 bg-blue-500 text-white rounded-full shadow-lg hover:bg-blue-600 transition-colors"
            title="Bewerken"
          >
            <Edit3 className="w-3 h-3" />
          </button>
          {!isEmpty && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                clearEditableField(field);
              }}
              className="p-1 bg-red-500 text-white rounded-full shadow-lg hover:bg-red-600 transition-colors"
              title="Verwijderen"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-8">
      {/* Main Title - Editable */}
      <motion.div
        className="flex justify-center mb-8 mt-10"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
      >
        <motion.div
          className="backdrop-blur-lg rounded-3xl p-8 shadow-2xl border-2 inline-block max-w-4xl w-full"
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.2)',
            borderColor: textColor,
            backdropFilter: 'blur(8px)'
          }}
          whileHover={{ 
            scale: 1.02, 
            y: -5
          }}
        >
          <EditableField
            field="environmentTitle"
            placeholder="Klik om een titel toe te voegen"
            maxLength={50}
            className="text-4xl lg:text-6xl font-bold text-center leading-tight"
          />
        </motion.div>
      </motion.div>

      {/* Info Badges - Smart visibility */}
      {(() => {
        // 🎯 Smart Badge Logic - Check if ANY badge has content or label
        const badges = [
          {
            label: editableData.targetAudienceLabel,
            content: editableData.targetAudience,
            labelField: 'targetAudienceLabel' as keyof EditablePersonalizationData,
            contentField: 'targetAudience' as keyof EditablePersonalizationData,
            placeholder: 'Bijv. HAVO 3'
          },
          {
            label: editableData.teacherNameLabel,
            content: editableData.teacherName,
            labelField: 'teacherNameLabel' as keyof EditablePersonalizationData,
            contentField: 'teacherName' as keyof EditablePersonalizationData,
            placeholder: 'Bijv. Mevrouw Jansen'
          },
          {
            label: editableData.schoolNameLabel,
            content: editableData.schoolName,
            labelField: 'schoolNameLabel' as keyof EditablePersonalizationData,
            contentField: 'schoolName' as keyof EditablePersonalizationData,
            placeholder: 'Bijv. Het Erasmus College'
          },
          // Add extra badge 1 if it has content
          ...(editableData.extraBadge1Label || editableData.extraBadge1 ? [{
            label: editableData.extraBadge1Label,
            content: editableData.extraBadge1,
            labelField: 'extraBadge1Label' as keyof EditablePersonalizationData,
            contentField: 'extraBadge1' as keyof EditablePersonalizationData,
            placeholder: 'Klik om in te vullen'
          }] : []),
          // Add extra badge 2 if it has content
          ...(editableData.extraBadge2Label || editableData.extraBadge2 ? [{
            label: editableData.extraBadge2Label,
            content: editableData.extraBadge2,
            labelField: 'extraBadge2Label' as keyof EditablePersonalizationData,
            contentField: 'extraBadge2' as keyof EditablePersonalizationData,
            placeholder: 'Klik om in te vullen'
          }] : [])
        ];

        // Check if ANY badge has content or label
        const hasAnyBadgeContent = badges.some(badge => 
          badge.label.trim() || badge.content.trim()
        );

        // If no badges have any content, don't render the section at all
        if (!hasAnyBadgeContent) {
          return null;
        }

        // Filter badges that have either label OR content
        const visibleBadges = badges.filter(badge => 
          badge.label.trim() || badge.content.trim()
        );

        return (
          <motion.div 
            className="flex flex-wrap justify-center gap-6 mb-8"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.6 }}
          >
            {visibleBadges.map((badge, index) => (
              <motion.div 
                key={badge.contentField}
                className="text-center"
                whileHover={{ scale: 1.05 }}
                transition={{ duration: 0.2 }}
              >
                {/* Editable Label */}
                <div className="mb-2">
                  <EditableField
                    field={badge.labelField}
                    placeholder="Klik om label toe te voegen"
                    maxLength={20}
                    className="text-sm font-medium"
                  />
                </div>
                
                {/* Badge Content */}
                <div className="px-6 py-3 rounded-2xl bg-white/20 backdrop-blur-sm border-2 font-semibold shadow-lg min-w-[120px]" style={{ borderColor: textColor }}>
                  <EditableField
                    field={badge.contentField}
                    placeholder={badge.placeholder}
                    maxLength={30}
                    className="text-center font-semibold"
                  />
                </div>
              </motion.div>
            ))}
          </motion.div>
        );
      })()}

      {/* All Logo's - Flexible layout including main logo */}
      {(() => {
        // Combine main logo with extra logos
        const allLogos = [
          // Main logo (if exists)
          ...(editableData.logoUrl.trim() ? [{
            url: editableData.logoUrl,
            field: 'logoUrl' as keyof EditablePersonalizationData,
            type: 'main' as const,
            alt: 'School Logo'
          }] : []),
          // Extra logos
          ...[
            { url: editableData.extraLogo1, field: 'extraLogo1' as keyof EditablePersonalizationData, type: 'extra1' as const, alt: 'Extra Logo 1' },
            { url: editableData.extraLogo2, field: 'extraLogo2' as keyof EditablePersonalizationData, type: 'extra2' as const, alt: 'Extra Logo 2' },
            { url: editableData.extraLogo3, field: 'extraLogo3' as keyof EditablePersonalizationData, type: 'extra3' as const, alt: 'Extra Logo 3' },
            { url: editableData.extraLogo4, field: 'extraLogo4' as keyof EditablePersonalizationData, type: 'extra4' as const, alt: 'Extra Logo 4' }
          ].filter(logo => logo.url.trim())
        ];

        // Als er geen logo's zijn, toon een duidelijke "Logo Toevoegen" button
        if (allLogos.length === 0) {
          return (
            <motion.div 
              className="mb-8 flex justify-center"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5, duration: 0.6 }}
            >
                             <motion.button
                 onClick={onOpenLogoModal}
                className="flex items-center gap-3 px-8 py-6 rounded-2xl backdrop-blur-md shadow-lg border-2 transition-all duration-300 hover:scale-105"
                style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.15)',
                  borderColor: textColor,
                  backdropFilter: 'blur(8px)'
                }}
                whileHover={{ 
                  scale: 1.05,
                  backgroundColor: 'rgba(255, 255, 255, 0.25)'
                }}
                whileTap={{ scale: 0.95 }}
              >
                <div className="text-4xl">📷</div>
                <div className="text-left">
                  <div className="font-bold text-lg" style={{ color: textColor }}>
                    Logo Toevoegen
                  </div>
                  <div className="text-sm opacity-75" style={{ color: textColor }}>
                    Klik om je school- of organisatielogo toe te voegen
                  </div>
                </div>
              </motion.button>
            </motion.div>
          );
        }

        return (
          <motion.div 
            className="mb-8"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.6 }}
          >
            {/* Bestaande Logo's */}
            <div className="flex flex-wrap gap-6 justify-center mb-6">
              {allLogos.map((logo, index) => (
                <motion.div
                  key={logo.field}
                  className="relative"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.5 + (index * 0.1), duration: 0.4 }}
                  whileHover={{ scale: 1.05, y: -5 }}
                >
                  <ResizableLogo
                    src={logo.url}
                    alt={logo.alt}
                    initialSize={
                      logo.type === 'main' 
                        ? logoSizes.main 
                        : logoSizes[logo.type as keyof typeof logoSizes] || { width: 120, height: 120 }
                    }
                    onSizeChange={(newSize) => {
                      if (logo.type === 'main') {
                        setLogoSizes(prev => ({ ...prev, main: newSize }));
                      } else {
                        setLogoSizes(prev => ({ ...prev, [logo.type]: newSize }));
                      }
                    }}
                    textColor={textColor}
                    onDelete={() => clearEditableField(logo.field)}
                    onEdit={() => {
                      // All logos now use the modal for consistency
                      onOpenLogoModal();
                    }}
                    className="mx-auto"
                  />
                </motion.div>
              ))}
            </div>


          </motion.div>
        );
      })()}

      {/* Logo Edit Mode - When editing main logo */}
      {logoEditMode && (
        <motion.div 
          className="flex justify-center mb-8"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.4 }}
        >
          <div className="w-full max-w-md">
            <label className="block text-sm font-medium mb-3" style={{ color: textColor }}>
              Logo URL (optioneel)
            </label>
            <div className="relative">
              <input
                type="url"
                value={editableData.logoUrl}
                onChange={(e) => {
                  const inputUrl = e.target.value;
                  let processedUrl = inputUrl;
                  
                  // 🔗 Extract real URL from Google redirect URLs
                  try {
                    if (inputUrl.includes('google.com/url?') && inputUrl.includes('&url=')) {
                      const urlParams = new URLSearchParams(inputUrl.split('?')[1]);
                      const realUrl = urlParams.get('url');
                      if (realUrl) {
                        processedUrl = decodeURIComponent(realUrl);
                      }
                    }
                  } catch (error) {
                    console.error('Error extracting URL from Google redirect:', error);
                  }
                  
                  updateEditableData('logoUrl', processedUrl);
                }}
                onBlur={() => {
                  // Exit edit mode when user clicks away
                  if (editableData.logoUrl.trim()) {
                    setLogoEditMode(false);
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && editableData.logoUrl.trim()) {
                    setLogoEditMode(false);
                  }
                  if (e.key === 'Escape') {
                    setLogoEditMode(false);
                  }
                }}
                placeholder="https://voorbeeld.nl/logo.png"
                className="w-full px-4 py-3 bg-white/20 backdrop-blur-sm border-2 border-white/40 rounded-xl focus:outline-none focus:border-white/60 transition-all text-lg"
                style={{ color: textColor }}
                autoFocus={logoEditMode}
              />
              <div className="mt-2 p-3 bg-white/10 backdrop-blur-sm rounded-lg border border-white/20">
                <p className="text-sm" style={{ color: textColor }}>
                  💡 <strong>Tip:</strong> Rechts-klik op Google Images → "Afbeeldingskoppeling kopiëren" 
                  <br />
                  🔗 <strong>Nieuw:</strong> Google redirect URLs worden automatisch uitgepakt!
                  <br />
                  ✏️ <strong>Enter</strong> om op te slaan, <strong>Escape</strong> om te annuleren
                </p>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* Text Content Blocks - Smart visibility & flexible grid */}
      {(() => {
        // 🎯 Smart Column Logic - Check which text blocks have content
        const textBlocks = [
          {
            id: 'welcome',
            hasContent: editableData.welcomeMessage.trim() || editableData.welcomeMessageLabel.trim(),
            labelField: 'welcomeMessageLabel' as keyof EditablePersonalizationData,
            contentField: 'welcomeMessage' as keyof EditablePersonalizationData,
            labelPlaceholder: 'Klik om titel toe te voegen',
            contentPlaceholder: 'Klik om een welkomstbericht toe te voegen...',
            maxLength: 150
          },
          {
            id: 'context',
            hasContent: editableData.contextInfo.trim() || editableData.contextInfoLabel.trim(),
            labelField: 'contextInfoLabel' as keyof EditablePersonalizationData,
            contentField: 'contextInfo' as keyof EditablePersonalizationData,
            labelPlaceholder: 'Klik om titel toe te voegen',
            contentPlaceholder: 'Klik om context informatie toe te voegen...',
            maxLength: 200
          },
          // Add extra text block 1 if it has content
          ...(editableData.extraTextBlock1.trim() || editableData.extraTextBlock1Label.trim() ? [{
            id: 'extra1',
            hasContent: true,
            labelField: 'extraTextBlock1Label' as keyof EditablePersonalizationData,
            contentField: 'extraTextBlock1' as keyof EditablePersonalizationData,
            labelPlaceholder: 'Klik om titel toe te voegen',
            contentPlaceholder: 'Klik om content toe te voegen...',
            maxLength: 200
          }] : []),
          // Add extra text block 2 if it has content
          ...(editableData.extraTextBlock2.trim() || editableData.extraTextBlock2Label.trim() ? [{
            id: 'extra2',
            hasContent: true,
            labelField: 'extraTextBlock2Label' as keyof EditablePersonalizationData,
            contentField: 'extraTextBlock2' as keyof EditablePersonalizationData,
            labelPlaceholder: 'Klik om titel toe te voegen',
            contentPlaceholder: 'Klik om content toe te voegen...',
            maxLength: 200
          }] : []),
          // Add extra text block 3 if it has content
          ...(editableData.extraTextBlock3.trim() || editableData.extraTextBlock3Label.trim() ? [{
            id: 'extra3',
            hasContent: true,
            labelField: 'extraTextBlock3Label' as keyof EditablePersonalizationData,
            contentField: 'extraTextBlock3' as keyof EditablePersonalizationData,
            labelPlaceholder: 'Klik om titel toe te voegen',
            contentPlaceholder: 'Klik om content toe te voegen...',
            maxLength: 200
          }] : [])
        ];

        // Filter to show only blocks with content
        const visibleBlocks = textBlocks.filter(block => block.hasContent);
        
        // If no blocks have content, don't render the section at all
        if (visibleBlocks.length === 0) {
          return null;
        }

        // Dynamic grid based on number of blocks
        const getGridClass = (count: number) => {
          switch (count) {
            case 1:
              return "flex justify-center mb-12";
            case 2:
              return "grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12";
            case 3:
              return "grid grid-cols-1 lg:grid-cols-3 gap-6 mb-12";
            default:
              return "grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6 mb-12";
          }
        };

        const gridClass = getGridClass(visibleBlocks.length);
        const columnClass = visibleBlocks.length === 1 ? "max-w-2xl w-full" : "";

        return (
          <div className={gridClass}>
            {visibleBlocks.map((block, index) => (
              <motion.div 
                key={block.id}
                className={`backdrop-blur-lg rounded-3xl p-8 shadow-2xl border-2 min-h-[200px] ${columnClass}`}
                style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.2)',
                  borderColor: textColor,
                  backdropFilter: 'blur(8px)'
                }}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.6 + (index * 0.1), duration: 0.6 }}
                whileHover={{ 
                  scale: 1.02, 
                  y: -5,
                  backgroundColor: 'rgba(255, 255, 255, 0.25)'
                }}
              >
                {/* Block Title */}
                <div className="mb-6">
                  <EditableField
                    field={block.labelField}
                    placeholder={block.labelPlaceholder}
                    maxLength={30}
                    className="text-2xl font-bold"
                  />
                </div>
                
                {/* Block Content - SPECIAL HANDLING FOR WELCOME/CONTEXT FIELDS */}
                <div className="leading-relaxed text-lg">
                  {(block.contentField === 'welcomeMessage' || 
                    block.contentField === 'contextInfo' ||
                    block.contentField === 'extraTextBlock1' ||
                    block.contentField === 'extraTextBlock2' ||
                    block.contentField === 'extraTextBlock3') ? (
                    // 🔥 DIRECT FUCKING TEXTAREA - NO COMPLEX BULLSHIT (ALLE TEKSTBLOKKEN)
                    <textarea
                      value={editableData[block.contentField] || ''}
                      onChange={(e) => {
                        // DIRECT STATE UPDATE - NO CALLBACKS, NO LOGGING, NO COMPLEXITY
                        updateEditableData(block.contentField, e.target.value);
                      }}
                      placeholder={block.contentPlaceholder}
                      rows={4}
                      maxLength={block.maxLength}
                      className="w-full bg-transparent border-none outline-none resize-none leading-relaxed text-lg"
                      style={{ color: textColor }}
                    />
                  ) : (
                    // Use original EditableField for other fields (labels, badges, etc.)
                    <EditableField
                      field={block.contentField}
                      placeholder={block.contentPlaceholder}
                      multiline={true}
                      maxLength={block.maxLength}
                      className="leading-relaxed text-lg"
                    />
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        );
      })()}

      {/* Compact Learning Activities */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.0, duration: 0.6 }}
      >
        <h2 className="text-3xl lg:text-4xl font-bold text-center mb-12" style={{ color: uiColors.text }}>
          Jouw leeractiviteiten
        </h2>
        
        {(environment.content.activities || []).length === 0 && previewMode && onAddActivity ? (
          /* Empty State with Large + Button */
          <motion.div
            className="flex justify-center"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.2, duration: 0.6 }}
          >
            <motion.button
              onClick={onAddActivity}
              className="group backdrop-blur-lg rounded-3xl p-12 shadow-2xl border-2 border-dashed transition-all duration-300 max-w-md w-full"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.1)',
                borderColor: textColor,
                backdropFilter: 'blur(8px)'
              }}
              whileHover={{ 
                scale: 1.02, 
                y: -5,
                backgroundColor: 'rgba(255, 255, 255, 0.2)',
                borderStyle: 'solid'
              }}
              whileTap={{ scale: 0.98 }}
            >
              <div className="text-center">
                <motion.div
                  className="w-24 h-24 rounded-full mx-auto mb-6 flex items-center justify-center shadow-lg border-2 border-dashed"
                  style={{
                    backgroundColor: 'rgba(255, 255, 255, 0.1)',
                    borderColor: textColor
                  }}
                  whileHover={{ 
                    scale: 1.1,
                    rotate: 90,
                    borderStyle: 'solid'
                  }}
                  transition={{ duration: 0.3 }}
                >
                  <span className="text-4xl font-bold" style={{ color: textColor }}>+</span>
                </motion.div>
                <h3 className="text-2xl font-bold mb-4" style={{ color: textColor }}>
                  Voeg je eerste leeractiviteit toe
                </h3>
                <p className="text-lg leading-relaxed" style={{ color: textColor, opacity: 0.8 }}>
                  Kies uit theorie, flashcards en meer om je leeromgeving tot leven te brengen
                </p>
              </div>
            </motion.button>
          </motion.div>
        ) : (
          <div className={`gap-6 ${
            (environment.content.activities || []).length === 1 && previewMode && onAddActivity
              ? 'grid grid-cols-1 md:grid-cols-2'
              : (environment.content.activities || []).length === 1 
                ? 'flex justify-center' 
                : (environment.content.activities || []).length === 2 && previewMode && onAddActivity
                  ? 'grid grid-cols-1 md:grid-cols-3' 
                  : (environment.content.activities || []).length === 2 
                    ? 'grid grid-cols-1 md:grid-cols-2' 
                    : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
          }`}>
            {(environment.content.activities || []).map((activity, index) => {
            const isCompleted = completedActivities.has(index);
            
            return (
              <motion.div
                key={activity?.id || `home-activity-${index}`}
                className="group backdrop-blur-lg rounded-2xl p-6 shadow-xl transition-all duration-300 border-2 relative"
                style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.2)',
                  borderColor: textColor,
                  backdropFilter: 'blur(8px)'
                }}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1.2 + index * 0.1, duration: 0.5 }}
                whileHover={{ 
                  scale: 1.05, 
                  y: -10,
                  boxShadow: "0 20px 40px rgba(0,0,0,0.2)"
                }}
              >
                {/* 🗑️ Delete Button - Only in Preview Mode */}
                {previewMode && onRemoveActivity && (
                  <motion.button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteClick(activity, index);
                    }}
                    className="absolute top-3 right-3 w-8 h-8 rounded-full flex items-center justify-center z-10"
                    style={{
                      backgroundColor: 'rgba(239, 68, 68, 0.9)',
                      color: 'white'
                    }}
                    whileHover={{ 
                      scale: 1.25,
                      backgroundColor: 'rgba(239, 68, 68, 1)',
                      boxShadow: '0 8px 25px rgba(239, 68, 68, 0.4)',
                      rotate: 5,
                      transition: { duration: 0.15, ease: "easeOut" }
                    }}
                    whileTap={{ scale: 0.85 }}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ 
                      delay: 1.4 + index * 0.1,
                      duration: 0.3
                    }}
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </motion.button>
                )}
                {/* Activity Icon */}
                <div className="flex items-center justify-center mb-4">
                  <div 
                    className="w-16 h-16 rounded-2xl flex items-center justify-center shadow-lg transition-all duration-300 group-hover:scale-110 group-hover:rotate-6 border-2"
                    style={{ 
                      background: isCompleted 
                        ? 'linear-gradient(135deg, #10B981, #059669)' 
                        : 'linear-gradient(135deg, rgba(255,255,255,0.3), rgba(255,255,255,0.1))',
                      color: isCompleted ? 'white' : primaryColor,
                      borderColor: !isCompleted 
                        ? (getLuminance(primaryColor) > 0.5 ? textColor : primaryColor)
                        : 'transparent'
                    }}
                  >
                    {isCompleted ? (
                      <CheckCircle className="w-8 h-8" />
                    ) : (
                      <div className="w-8 h-8" style={{ color: textColor }}>
                        {getActivityIconComponent(activity?.type || 'default')}
                      </div>
                    )}
                  </div>
                </div>

                {/* Activity Content */}
                <div className="text-center">
                  <h3 className="text-xl font-bold mb-3" style={{ color: textColor }}>
                    {activity?.type === 'theory' ? 'Theorie' : 
                     activity?.type === 'youtube-videos' ? 'Video' : 
                     activity?.title}
                  </h3>
                  <p className="text-sm mb-6 leading-relaxed" style={{ color: textColor }}>
                    {activity?.type === 'youtube-videos' 
                      ? 'Educatieve video content voor visueel leren'
                      : activity?.description || getActivityDescriptionFromRegistry(activity?.type)}
                  </p>

                  {/* CTA Button */}
                  <motion.button
                    onClick={() => onStartActivity(index)}
                    className="w-full px-6 py-3 rounded-xl font-semibold text-sm transition-all duration-300 shadow-lg hover:shadow-xl border-2"
                    style={{
                      background: isCompleted 
                        ? 'linear-gradient(135deg, #10B981, #059669)' 
                        : uiColors.background,
                      color: isCompleted ? 'white' : textColor,
                      borderColor: !isCompleted ? textColor : 'transparent'
                    }}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    {isCompleted ? (
                      <div className="flex items-center justify-center gap-2">
                        <RotateCcw className="w-4 h-4" />
                        Opnieuw
                      </div>
                    ) : (
                      <div className="flex items-center justify-center gap-2">
                        <Play className="w-4 h-4" />
                        Start
                      </div>
                    )}
                  </motion.button>

                  {/* Completion Badge */}
                  {isCompleted && (
                    <motion.div
                      className="mt-3 px-3 py-1 bg-green-500/20 text-green-300 text-xs font-bold rounded-full text-center border border-green-400/30"
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ delay: 1.5 + index * 0.1 }}
                    >
                      ✓ Voltooid
                    </motion.div>
                  )}
                </div>
              </motion.div>
                          );
            })}
            
            {/* Add Activity Card - Only in Preview Mode when there are existing activities */}
            {previewMode && onAddActivity && (environment.content.activities || []).length > 0 && (
              <motion.div
                className="group backdrop-blur-lg rounded-2xl p-6 shadow-xl transition-all duration-300 border-2 border-dashed flex items-center justify-center"
                style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.1)',
                  borderColor: textColor,
                  backdropFilter: 'blur(8px)',
                  minHeight: '300px'
                }}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1.2 + (environment.content.activities || []).length * 0.1, duration: 0.5 }}
                whileHover={{ 
                  scale: 1.05, 
                  y: -10,
                  backgroundColor: 'rgba(255, 255, 255, 0.2)',
                  borderStyle: 'solid'
                }}
              >
                <motion.button
                  onClick={onAddActivity}
                  className="w-full h-full flex flex-col items-center justify-center text-center"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <motion.div
                    className="w-16 h-16 rounded-2xl mb-4 flex items-center justify-center shadow-lg border-2 border-dashed"
                    style={{
                      backgroundColor: 'rgba(255, 255, 255, 0.1)',
                      borderColor: textColor
                    }}
                    whileHover={{ 
                      scale: 1.1,
                      rotate: 90,
                      borderStyle: 'solid'
                    }}
                    transition={{ duration: 0.3 }}
                  >
                    <span className="text-3xl font-bold" style={{ color: textColor }}>+</span>
                  </motion.div>
                  <h3 className="text-xl font-bold mb-3" style={{ color: textColor }}>
                    Voeg leeractiviteit toe
                  </h3>
                  <p className="text-sm leading-relaxed" style={{ color: textColor, opacity: 0.8 }}>
                    Voeg een nieuwe activiteit toe aan je leeromgeving
                  </p>
                </motion.button>
              </motion.div>
            )}
          </div>
        )}
      </motion.div>

    </div>
  );
}

// Activity Tab Content Component
function ActivityTabContent({ 
  activity, 
  primaryColor, 
  secondaryColor,
  textColor,
  previewMode = false,
  feedbackMode = false, // 🗑️ NEW: Explicit feedbackMode prop
  onContentBlockFeedback,
  onContentBlockDelete,
  onContentBlockEdit,
  regeneratingBlocks = new Set(),
  deletingBlocks = new Set(),
  logoUrl,
  shareUrl,
  globalAddedFlashcards = [], // 🆕 NEW: Global added flashcards prop
  globalEditedFlashcards = new Map(), // ✏️ NEW: Global edited flashcards prop
  onAddCustomSection,
  quizFeedbackMode,
  setQuizFeedbackMode,
  onQuizFeedbackModeChange,
  isCustomFeedbackEditorOpen,
  setIsCustomFeedbackEditorOpen,
  // 🔑 Forwarded hints for AI-docent prompts
  topicHint,
  targetAudience,
  previewSourceContent,
  environmentId,
  sourceContent,
  // 🤖 AI-docent hoisted state for persistence
  aiDocentMessages,
  onAiDocentMessagesChange,
  aiDocentLoading,
  onAiDocentLoadingChange,
  aiDocentError,
  onAiDocentErrorChange
}: {
  activity: GeneratedActivity | undefined;
  primaryColor: string;
  secondaryColor: string;
  textColor: string;
  previewMode?: boolean;
  feedbackMode?: boolean; // 🗑️ NEW: Explicit feedbackMode prop
  onContentBlockFeedback?: (blockType: any, blockId: string, feedback: string) => void;
  onContentBlockDelete?: (blockType: any) => void;
  onContentBlockEdit?: (blockType: any, newContent: string) => void; // ✏️ NEW: Manual edit callback
  regeneratingBlocks?: Set<string>;
  deletingBlocks?: Set<string>;
  logoUrl?: string;
  shareUrl: string;
  globalAddedFlashcards?: Array<{ front: string; back: string }>; // 🆕 NEW: Global added flashcards prop
  globalEditedFlashcards?: Map<number, { front: string; back: string }>; // ✏️ NEW: Global edited flashcards prop
  onAddCustomSection?: (sectionName: string) => void; // 🆕 NEW: Add custom section callback
  quizFeedbackMode: 'ai' | 'manual' | 'hybrid';
  setQuizFeedbackMode: React.Dispatch<React.SetStateAction<'ai' | 'manual' | 'hybrid'>>;
  onQuizFeedbackModeChange: (mode: 'ai' | 'manual' | 'hybrid') => void;
  isCustomFeedbackEditorOpen: boolean;
  setIsCustomFeedbackEditorOpen: React.Dispatch<React.SetStateAction<boolean>>;
  topicHint?: string;
  targetAudience?: string;
  previewSourceContent?: string;
  environmentId?: string;
  sourceContent?: string;
  // 🤖 AI-docent hoisted state for persistence
  aiDocentMessages?: Array<{ role: 'user' | 'assistant'; content: string }>;
  onAiDocentMessagesChange?: (messages: Array<{ role: 'user' | 'assistant'; content: string }>) => void;
  aiDocentLoading?: boolean;
  onAiDocentLoadingChange?: (loading: boolean) => void;
  aiDocentError?: string | null;
  onAiDocentErrorChange?: (error: string | null) => void;
}) {
  // 🎨 Get UI colors for custom color support with smart contrast detection
  const uiColors = getUIColors(textColor, primaryColor);
  
  // 🗃️ Track current flashcard mode for feedback bar logic
  const [currentFlashcardMode, setCurrentFlashcardMode] = useState('study');
  
  // 🎧 Listen for flashcard mode changes
  useEffect(() => {
    const handleFlashcardModeChange = (event: CustomEvent) => {
      setCurrentFlashcardMode(event.detail);
    };

    window.addEventListener('flashcard-mode-change', handleFlashcardModeChange as EventListener);
    
    return () => {
      window.removeEventListener('flashcard-mode-change', handleFlashcardModeChange as EventListener);
    };
  }, []);
  
  // Early return if no activity
  if (!activity) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-600">Geen activiteit beschikbaar.</p>
      </div>
    );
  }
  
  return (
    <div className="space-y-8">
      {/* 🗑️ REMOVED: Feedback Mode UI moved to FlashcardsActivity.tsx */}

      {/* 🛑 Quiz: feedback configuratie bovenaan tijdelijk verborgen */}

      {/* 🚫 Feedback Not Available for Other Activities */}
      {/* Preview feedback banner disabled for all activities */}
      {false && (
        <motion.div 
          className="bg-gradient-to-r from-amber-50 to-orange-50 border-2 border-amber-200 rounded-xl p-4 mb-6"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="flex items-center justify-center">
            <div className="flex items-center gap-3 text-amber-800">
              <MessageCircle className="w-5 h-5" />
              <span className="font-semibold"></span>
              <span className="text-sm"></span>
            </div>
          </div>
        </motion.div>
      )}

      {/* 🔄 Regeneration Loading Indicator */}
      {regeneratingBlocks.has('flashcards') && (
        <motion.div 
          className="bg-gradient-to-r from-purple-100 to-indigo-100 border-2 border-purple-300 rounded-xl p-6 mb-6"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3 }}
        >
          <div className="flex items-center justify-center gap-4">
            <div className="w-8 h-8 border-4 border-purple-600 border-t-transparent rounded-full animate-spin"></div>
            <div className="text-center">
              <h3 className="text-xl font-bold text-purple-900 mb-2">🤖 AI is aan het toveren...</h3>
              <p className="text-purple-700">Je flashcards worden verbeterd op basis van jouw feedback!</p>
            </div>
          </div>
        </motion.div>
      )}

      {/* Enhanced Activity Header - only for theory */}
      {activity?.type === 'theory' && (
        <motion.div 
          className="text-center"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div className="text-center mb-4">
            <h2 className="text-2xl lg:text-3xl font-bold leading-tight" style={{ color: uiColors.text }}>
              Theorie
            </h2>
          </div>
        </motion.div>
      )}

      {/* Activity Content with Enhanced Styling */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3, duration: 0.6 }}
      >
        <ActivityContent 
          activity={activity} 
          primaryColor={primaryColor} 
          secondaryColor={secondaryColor} 
          textColor={textColor as any} 
          previewMode={previewMode} 
          feedbackMode={feedbackMode} // 🗑️ FIX: Pass feedbackMode prop
          onContentBlockFeedback={onContentBlockFeedback} 
          onContentBlockDelete={onContentBlockDelete} // 🗑️ FIX: Pass delete callback
          onContentBlockEdit={onContentBlockEdit} // ✏️ NEW: Pass edit callback
          regeneratingBlocks={regeneratingBlocks} 
          deletingBlocks={deletingBlocks} // 🗑️ FIX: Pass deleting blocks state
          onFlashcardFeedback={onContentBlockFeedback}
          logoUrl={logoUrl}
          shareUrl={shareUrl}
          environmentId={environmentId}
          sourceContent={sourceContent}
          globalAddedFlashcards={globalAddedFlashcards} // 🆕 Pass global added flashcards
          globalEditedFlashcards={globalEditedFlashcards} // ✏️ Pass global edited flashcards
          // 🤖 NEW: Quiz feedback mode props
          quizFeedbackMode={quizFeedbackMode}
          setQuizFeedbackMode={setQuizFeedbackMode}
          // 🔄 NEW: Pass feedback mode change handler
          onQuizFeedbackModeChange={onQuizFeedbackModeChange}
          // 🤖 AI-docent hoisted state for persistence
          aiDocentMessages={aiDocentMessages}
          onAiDocentMessagesChange={onAiDocentMessagesChange}
          aiDocentLoading={aiDocentLoading}
          onAiDocentLoadingChange={onAiDocentLoadingChange}
          aiDocentError={aiDocentError}
          onAiDocentErrorChange={onAiDocentErrorChange}
        />
      </motion.div>

      {/* 🗑️ Verwijderd: dubbele Feedback Configuratie (stond al bovenaan) */}

    </div>
  );
}

// 🎯 Theory Mini Navigation Component
function TheoryMiniNavigation({ 
  activity, 
  primaryColor, 
  textColor,
  smartColors
}: { 
  activity: GeneratedActivity;
  primaryColor: string;
  textColor: string;
  smartColors: {
    text: string;
    background: string;
    border: string;
  };

}) {
  const [activeSection, setActiveSection] = useState<string>('');


  // Get theory content blocks in correct order
  const theoryContent = activity.content as TheoryContent;
  
  // 🔧 Helper function to get ordered content blocks (same as in TheoryContentRenderer)
  function getOrderedContentBlocks(blocks: { [key: string]: any }) {
    // Get all content blocks in their defined order
    return CONTENT_BLOCK_DEFINITIONS
      .map(definition => blocks[definition.id])
      .filter(block => block !== undefined);
  }
  
  const orderedBlocks = theoryContent?.blocks ? getOrderedContentBlocks(theoryContent.blocks) : [];

  // Content block title mapping
  const getContentBlockTitle = (type: ContentBlockType): string => {
    const titleMap: Record<ContentBlockType, string> = {
      'kernconcept': 'Kernconcept',
      'sleutelbegrippen': 'Sleutelbegrippen',
      'praktijkvoorbeeld': 'Praktijkvoorbeeld',
      'uitgewerkt-voorbeeld': 'Uitgewerkt Voorbeeld',
      'analogie': 'Analogie',
      'misvattingen': 'Misvattingen',

    };
    return titleMap[type] || 'Contentblok';
  };



  // 🎯 Scroll detection for active section highlighting
  useEffect(() => {
    const handleScroll = () => {
      if (orderedBlocks.length === 0) return;

      const sections = orderedBlocks.map(block => ({
        id: `content-block-${block.type}`,
        type: block.type
      }));

      // Check which section is currently in view
      let currentActive = '';
      const scrollY = window.scrollY + 200; // Offset for sticky header

      for (const section of sections) {
        const element = document.getElementById(section.id);
        if (element) {
          const rect = element.getBoundingClientRect();
          const elementTop = rect.top + window.scrollY;
          
          if (scrollY >= elementTop - 100) {
            currentActive = section.type;
          }
        }
      }
      
      setActiveSection(currentActive);
    };

    window.addEventListener('scroll', handleScroll);
    handleScroll(); // Initial check
    
    return () => window.removeEventListener('scroll', handleScroll);
  }, [orderedBlocks]);

  if (orderedBlocks.length === 0) return null;

  // Smart container colors for navigation
  const navContainerColors = getSmartContainerColors(primaryColor, 'middle');
  
  return (
    <div 
      className="backdrop-blur-lg rounded-2xl p-3 shadow-lg border"
      style={{
        backgroundColor: navContainerColors.solid,
        borderColor: navContainerColors.solid
      }}
    >
      <div className="flex items-center justify-center gap-3 flex-wrap">
        {orderedBlocks.map((block) => (
          <button
            key={block.type}
            onClick={() => {
              const element = document.getElementById(`content-block-${block.type}`);
              element?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all duration-300 hover:scale-105 hover:y-1 ${
              activeSection === block.type 
                ? 'shadow-lg' 
                : 'shadow-sm hover:shadow-md'
            }`}
            style={{ 
              backgroundColor: activeSection === block.type 
                ? primaryColor  // 🔥 Active: primaryColor background
                : 'rgba(255, 255, 255, 0.9)', // 🔥 Inactive: white background
              color: activeSection === block.type 
                ? textColor  // 🔥 Active: textColor (roze/rood) 
                : '#1f2937', // 🔥 Inactive: dark text for readability
              border: activeSection === block.type 
                ? `2px solid ${primaryColor}` 
                : `1px solid rgba(31, 41, 55, 0.2)`,
              boxShadow: activeSection === block.type 
                ? `0 4px 15px rgba(0,0,0,0.15)` 
                : '0 2px 8px rgba(0,0,0,0.1)'
            }}
          >
            {getContentBlockTitle(block.type)}
          </button>
        ))}
      </div>
    </div>
  );
}

// 🗃️ Flashcard Mode Components

// 🆕 Add New Card Component for Manual Feedback Mode
interface AddNewCardComponentProps {
  primaryColor: string;
  secondaryColor: string;
  textColor: string;
  cardBackground: string;
  cardTextColor: string;
  onAddCard: (newCard: { front: string; back: string }) => void;
}

interface BulkAddModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddCards: (newCard: { front: string; back: string }) => void;
  primaryColor: string;
  textColor: string;
}



// 🗃️ Flashcard Mini Navigation Component
function FlashcardMiniNavigation({ 
  activity, 
  primaryColor, 
  textColor,
  smartColors,
  onModeChange
}: { 
  activity: GeneratedActivity;
  primaryColor: string;
  textColor: string;
  smartColors: {
    text: string;
    background: string;
    border: string;
  };
  onModeChange: (mode: string) => void;
}) {
  const [activeMode, setActiveMode] = useState<string>('study');

  // 🔄 Listen to mode changes from FlashcardsActivity to keep navigation in sync
  useEffect(() => {
    const handleModeChange = (event: CustomEvent) => {
      const newMode = event.detail;
      console.log('📱 FlashcardMiniNavigation: Received mode change event:', newMode);
      setActiveMode(newMode);
    };

    window.addEventListener('flashcard-mode-change', handleModeChange as EventListener);
    
    return () => {
      window.removeEventListener('flashcard-mode-change', handleModeChange as EventListener);
    };
  }, []);

  // Flashcard modes - de 5 leermodi die we hebben gedefinieerd
  const flashcardModes = [
    { 
      key: 'study', 
      label: '📖 Leermodus', 
      desc: 'Vrij verkennen',
      category: 'basis'
    },
    { 
      key: 'practice', 
      label: '🎯 Oefenmodus', 
      desc: 'Begrip → definitie',
      category: 'basis'
    },

    { 
      key: 'write', 
      label: '✍️ Schrijfmodus', 
      desc: 'Type het antwoord',
      category: 'uitdaging'
    },
    { 
      key: 'match', 
              label: '🎮 Gamemodus', 
      desc: 'Drag & drop spel',
      category: 'spel'
    }
  ];

  // Get container colors for the navigation
  const navContainerColors = getSmartContainerColors(primaryColor, 'middle');

  return (
    <div 
      className="backdrop-blur-lg rounded-2xl p-3 shadow-lg border"
      style={{
        backgroundColor: navContainerColors.solid,
        borderColor: navContainerColors.solid
      }}
    >
      <div className="flex items-center justify-center gap-3 flex-wrap">
        {flashcardModes.map((mode) => (
          <button
            key={mode.key}
            onClick={() => {
              setActiveMode(mode.key);
              onModeChange(mode.key);
            }}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all duration-300 hover:scale-105 hover:y-1 ${
              activeMode === mode.key 
                ? 'shadow-lg' 
                : 'shadow-sm hover:shadow-md'
            }`}
            style={{ 
              backgroundColor: activeMode === mode.key 
                ? primaryColor  // 🔥 Active: primaryColor background
                : 'rgba(255, 255, 255, 0.9)', // 🔥 Inactive: white background
              color: activeMode === mode.key 
                ? textColor  // 🔥 Active: textColor 
                : '#1f2937', // 🔥 Inactive: dark text for readability
              border: activeMode === mode.key 
                ? `2px solid ${textColor}` 
                : `1px solid ${textColor}40`,
              boxShadow: activeMode === mode.key 
                ? `0 4px 15px rgba(0,0,0,0.15)` 
                : '0 2px 8px rgba(0,0,0,0.1)'
            }}
          >
            {mode.label}
          </button>
        ))}
      </div>
    </div>
  );
}

// 🗑️ REMOVED: All flashcard feedback components moved to FlashcardsActivity.tsx for modularization
// - FlashcardFeedbackModeButtons
// - FlashcardAIFeedbackButton  
  // - FlashcardFeedbackModal
  // These components are now part of the self-contained FlashcardsActivity module

  // �� NEW: ExtraEditableField component for array-based fields
