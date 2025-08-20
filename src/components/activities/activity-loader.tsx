/**
 * Dynamic Activity Loader
 * Implements lazy loading for activity components to reduce initial bundle size
 */

import React, { lazy, Suspense, ComponentType } from 'react';
import { Loader2 } from 'lucide-react';

// Activity type mapping
type ActivityComponentMap = {
  [key: string]: () => Promise<{ default: ComponentType<any> }>;
};

// Lazy load all activity components
const activityComponents: ActivityComponentMap = {
  theory: () => import('../../../components/activities/theory/TheoryActivity'),
  flashcards: () => import('../../../components/activities/flashcards/FlashcardsActivity'),
  quiz: () => import('../../../components/activities/quiz/QuizActivity'),
  'quiz-millionaire': () => import('../../../components/activities/quiz/MillionaireQuizActivity'),
  'quiz-grid': () => import('../../../components/activities/quiz/QuizGridActivity'),
  'exam-questions': () => import('../../../components/activities/exam/ExamQuestionsActivity'),
  'ai-docent': () => import('../../../components/activities/ai-docent/AIDocentActivity'),
  youtube: () => import('../../../components/activities/youtube/YouTubeActivity'),
  exercise: () => import('../../../components/activities/exercise/ExerciseActivity'),
};

// Loading component with chatbot-specific skeleton
function ActivityLoadingFallback({ activityType, primaryColor, textColor }: { 
  activityType?: string; 
  primaryColor?: string; 
  textColor?: string; 
}) {
  // For chatbot, use specialized skeleton
  if (activityType === 'ai-docent' && primaryColor && textColor) {
    const ChatbotSkeleton = lazy(() => import('../../../components/activities/ai-docent/ChatbotSkeleton'));
    return (
      <Suspense fallback={
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <Loader2 className="w-12 h-12 animate-spin mx-auto mb-4" style={{ color: primaryColor }} />
            <p style={{ color: textColor }}>AI-docent laden...</p>
          </div>
        </div>
      }>
        <ChatbotSkeleton primaryColor={primaryColor} textColor={textColor} />
      </Suspense>
    );
  }

  // Generic loading for other activities
  return (
    <div className="flex items-center justify-center min-h-[400px]">
      <div className="text-center">
        <Loader2 className="w-12 h-12 animate-spin text-purple-600 mx-auto mb-4" />
        <p className="text-gray-600">Activiteit laden...</p>
      </div>
    </div>
  );
}

// Error boundary component
class ActivityErrorBoundary extends React.Component<
  { children: React.ReactNode; activityType: string },
  { hasError: boolean; error: Error | null }
> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error(`Activity ${this.props.activityType} crashed:`, error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-8 bg-red-50 border border-red-200 rounded-lg">
          <h3 className="text-red-800 font-semibold mb-2">
            Er ging iets mis met deze activiteit
          </h3>
          <p className="text-red-600 text-sm">
            {this.state.error?.message || 'Onbekende fout'}
          </p>
          <button
            onClick={() => this.setState({ hasError: false, error: null })}
            className="mt-4 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
          >
            Opnieuw proberen
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

interface ActivityLoaderProps {
  activityType: string;
  content: any;
  customization?: any;
  environmentId?: string;
  isPreview?: boolean;
}

/**
 * Main activity loader component
 */
export function ActivityLoader({
  activityType,
  content,
  customization,
  environmentId,
  isPreview = false,
}: ActivityLoaderProps) {
  // Get the component loader
  const componentLoader = activityComponents[activityType];
  
  if (!componentLoader) {
    return (
      <div className="p-8 bg-yellow-50 border border-yellow-200 rounded-lg">
        <p className="text-yellow-800">
          Activiteit type "{activityType}" wordt niet ondersteund.
        </p>
      </div>
    );
  }

  // Lazy load the component
  const ActivityComponent = lazy(componentLoader);

  return (
    <ActivityErrorBoundary activityType={activityType}>
      <Suspense fallback={
        <ActivityLoadingFallback 
          activityType={activityType}
          primaryColor={activityType === 'ai-docent' ? (content as any)?.primaryColor : undefined}
          textColor={activityType === 'ai-docent' ? (content as any)?.textColor : undefined}
        />
      }>
        <ActivityComponent
          // For ai-docent, spread all props from content
          {...(activityType === 'ai-docent' ? content : {
            content,
            customization,
            environmentId,
            isPreview
          })}
        />
      </Suspense>
    </ActivityErrorBoundary>
  );
}

/**
 * Preload an activity component (useful for prefetching)
 */
export function preloadActivity(activityType: string) {
  const loader = activityComponents[activityType];
  if (loader) {
    loader();
  }
}

/**
 * Preload multiple activities
 */
export function preloadActivities(activityTypes: string[]) {
  activityTypes.forEach(preloadActivity);
}