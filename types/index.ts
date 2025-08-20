/**
 * Type definities voor de Interactieve Leeromgeving Bouwer
 * DATA-DRIVEN ARCHITECTUUR - Flexibel & Uitbreidbaar
 */

import { ActivityDefinition } from '../lib/activities/registry';

export interface LearningEnvironment {
  id: string;
  title: string;
  description?: string;
  content: LearningContent;
  customization: Customization;
  shareUrl: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface LearningContent {
  // Raw input content
  sourceContent: string;
  sourceType: 'prompt' | 'text' | 'file';
  fileName?: string;
  
  // Generated activities (data-driven!)
  activities: GeneratedActivity[];
}

export interface GeneratedActivity {
  activityId: string; // References ActivityDefinition.id
  content: unknown; // Flexible content based on activity type
  generatedAt: Date;
  customizations?: Record<string, unknown>;
}

// Specific activity content interfaces
export interface TheoryContent {
  sections: {
    title: string;
    content: string;
    examples?: string[];
  }[];
}

export interface FlashcardContent {
  cards: Flashcard[];
}

export interface Flashcard {
  id: string;
  front: string;
  back: string;
  difficulty?: 'easy' | 'medium' | 'hard';
}

export interface QuizContent {
  questions: QuizQuestion[];
  timeLimit?: number;
  passingScore?: number;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation?: string;
  difficulty?: 'easy' | 'medium' | 'hard';
}

export interface PracticeQuestionsContent {
  questions: {
    id: string;
    question: string;
    modelAnswer: string;
    hints?: string[];
  }[];
}

export interface EscapeRoomContent {
  story: string;
  rooms: {
    id: string;
    name: string;
    description: string;
    puzzles: {
      id: string;
      type: 'riddle' | 'code' | 'sequence';
      question: string;
      answer: string;
      hint?: string;
    }[];
  }[];
}

export interface MemoryGameContent {
  pairs: {
    id: string;
    card1: string;
    card2: string;
    category?: string;
  }[];
}

export interface Customization {
  // 👥 Docent/School Info (bestaand)
  teacherName?: string;
  schoolName?: string;
  
  // 🎨 Styling (bestaand + uitgebreid)
  primaryColor?: string;          // Main theme color - nieuwe naam
  brandColor?: string;            // Legacy support voor backward compatibility
  
  // 🆕 Environment Identity
  environmentTitle?: string;      // "Marktvormen Economie"
  targetAudience?: string;        // "HAVO 3" of "HBO jaar 1" 
  description?: string;           // "Leer de 4 marktvormen kennen en pas ze toe"
  
  // 🆕 Student Experience
  welcomeMessage?: string;        // "Welkom bij de economie les!"
  contextInfo?: string;          // "Dit hoort bij hoofdstuk 4"
  
  // 🆕 Advanced Branding
  logoUrl?: string;              // URL naar geüpload school logo
  secondaryColor?: string;        // Accent kleur voor theming
  textColor?: 'white' | 'black'; // Tekst kleur voor op gradient achtergrond
  
  // 🎯 Learning Configuration
  difficulty?: 'easy' | 'medium' | 'hard';
  educationLevel?: string;
  
  // Data-driven activity selection!
  selectedActivities: string[]; // Array of ActivityDefinition.id's
  activityCustomizations?: Record<string, Record<string, unknown>>;

  // 🆕 Preview overview extras (persisted for public share)
  // Labels for badges/fields
  targetAudienceLabel?: string;
  teacherNameLabel?: string;
  schoolNameLabel?: string;
  welcomeMessageLabel?: string;
  contextInfoLabel?: string;

  // Extra badges (preview supports up to 2 additional badges)
  extraBadge1?: string;
  extraBadge1Label?: string;
  extraBadge2?: string;
  extraBadge2Label?: string;

  // Extra text blocks (preview supports up to 3 additional blocks)
  extraTextBlock1?: string;
  extraTextBlock1Label?: string;
  extraTextBlock2?: string;
  extraTextBlock2Label?: string;
  extraTextBlock3?: string;
  extraTextBlock3Label?: string;

  // Extra logos (preview supports up to 4 additional logos)
  extraLogo1?: string;
  extraLogo2?: string;
  extraLogo3?: string;
  extraLogo4?: string;

  // Optional persisted logo sizes used by preview UI (header/main/extra*)
  logoSizes?: {
    header?: { width: number; height: number };
    main?: { width: number; height: number };
    extra1?: { width: number; height: number };
    extra2?: { width: number; height: number };
    extra3?: { width: number; height: number };
    extra4?: { width: number; height: number };
  };
}

export interface Ranking {
  id: string;
  environmentId: string;
  activityId: string; // Which activity was played
  playerName: string;
  score: number;
  maxScore: number;
  timeSpent: number; // in seconds
  completedAt: Date;
}

export interface BuilderFeedback {
  id: string;
  environmentId: string;
  version: number;
  feedback: string;
  suggestedChanges?: string[];
  createdAt: Date;
}

// Data input interfaces
export interface ContentInput {
  type: 'prompt' | 'text' | 'file';
  content: string;
  fileName?: string;
  fileType?: string;
}

// API Response interfaces
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface GenerationProgress {
  step: string;
  progress: number; // 0-100
  currentActivity?: string;
  estimatedTimeRemaining?: number;
}

// Activity component props interface
export interface ActivityComponentProps {
  content: unknown;
  customization?: Record<string, unknown>;
  onComplete?: (score?: number) => void;
  isPreview?: boolean;
}

// Export activity definition for easy access
export type { ActivityDefinition } from '../lib/activities/registry'; 