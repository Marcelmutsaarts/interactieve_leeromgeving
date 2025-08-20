import type { GeneratedActivity } from '../../../types/builder';

// Base props that all activity components share
export interface ActivityBaseProps {
  activity: GeneratedActivity;
  primaryColor?: string;
  secondaryColor?: string;
  textColor?: 'white' | 'black' | string;
  previewMode?: boolean;
  onComplete?: (score: number) => void;
}

// Theory-specific props
export interface TheoryActivityProps extends ActivityBaseProps {
  feedbackMode?: boolean;
  onContentBlockFeedback?: (blockType: unknown, blockId: string, feedback: string) => void;
  onContentBlockDelete?: (blockType: unknown) => void;
  onContentBlockEdit?: (blockType: unknown, newContent: string) => void;
  regeneratingBlocks?: Set<string>;
  deletingBlocks?: Set<string>;
  onAddCustomSection?: (sectionName: string) => void;
}

// Quiz-specific props  
export interface QuizActivityProps extends ActivityBaseProps {
  // Quiz activities use all base props without additional specific properties
  // The onComplete callback provides the quiz percentage score
  /**
   * @internal - Ensures interface is not empty for TypeScript compliance
   */
  __quizSpecific?: never;
}

// Flashcards-specific props (for future extraction) 
export interface FlashcardsActivityProps extends ActivityBaseProps {
  shareUrl: string;
  onFlashcardFeedback?: (blockType: unknown, blockId: string, feedback: string) => void;
  regeneratingBlocks?: Set<string>;
  logoUrl?: string;
  globalAddedFlashcards?: Array<{ front: string; back: string }>;
  globalEditedFlashcards?: Map<number, { front: string; back: string }>;
}

// Flashcards-specific props - standalone interface to avoid conflicts
export interface FlashcardsActivityProps {
  activity: GeneratedActivity;
  primaryColor?: string;
  secondaryColor?: string;
  textColor?: 'white' | 'black' | string;
  previewMode?: boolean;
  feedbackMode?: boolean; // 🆕 NEW: Support for feedback mode
  initialMode?: string;
  onActivityFeedback?: (activityType: string, activityId: string, feedback: string) => void;
  onContentBlockFeedback?: (blockType: unknown, blockId: string, feedback: string) => void; // 🆕 NEW: Content block feedback
  regeneratingBlocks?: Set<string>;
  logoUrl?: string;
  shareUrl: string;
  globalAddedFlashcards?: Array<{ front: string; back: string }>;
  globalEditedFlashcards?: Map<number, { front: string; back: string }>;
}

// Exercise-specific props
export interface ExerciseActivityProps extends ActivityBaseProps {
  // Exercise activities use all base props without additional specific properties
  // Simple exercise interface with answer input and solution display
  /**
   * @internal - Ensures interface is not empty for TypeScript compliance
   */
  __exerciseSpecific?: never;
}

// YouTube-specific props
export interface YouTubeActivityProps extends ActivityBaseProps {
  // YouTube activities have specific props for video interaction
  onVideoProgress?: (progress: number) => void; // Track video progress
  onVideoComplete?: () => void; // When video is finished
  allowFullscreen?: boolean; // Whether to allow fullscreen mode
  showInstructions?: boolean; // Show student instructions
}

// Utility type for dynamic component mapping
export type ActivityComponentType = React.ComponentType<ActivityBaseProps>; 