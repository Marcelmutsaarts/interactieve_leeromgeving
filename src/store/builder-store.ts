/**
 * Centralized Builder State Management
 * Using Zustand for clean, type-safe state management
 */

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { BuilderFormData, BuilderStep } from '@/types/builder';

interface BuilderState {
  // Form data
  formData: BuilderFormData;
  
  // UI state
  currentStep: number;
  steps: BuilderStep[];
  selectedVariant: 'quick' | 'advanced';
  isGenerating: boolean;
  generationProgress: Record<string, number>;
  
  // Environment data
  environmentId: string | null;
  shareUrl: string | null;
  
  // Actions
  setFormData: (data: Partial<BuilderFormData>) => void;
  updateFormData: (updater: (prev: BuilderFormData) => BuilderFormData) => void;
  setCurrentStep: (step: number) => void;
  setSelectedVariant: (variant: 'quick' | 'advanced') => void;
  setIsGenerating: (generating: boolean) => void;
  updateGenerationProgress: (activityId: string, progress: number) => void;
  setEnvironment: (id: string, shareUrl: string) => void;
  resetBuilder: () => void;
  
  // Computed values
  isStepComplete: (stepId: number) => boolean;
  canProceedToNext: () => boolean;
}

const initialFormData: BuilderFormData = {
  sourceContent: '',
  sourceType: 'prompt',
  selectedActivities: [],
  activityConfigs: {},
  customization: {
    primaryColor: '#8B5CF6',
    textColor: '#1F2937',
    brandColor: '#8B5CF6',
    theme: 'professional',
    logo: null,
    educationLevel: 'MBO'
  }
};

const initialSteps: BuilderStep[] = [
  {
    id: 1,
    title: 'Content invoeren',
    description: 'Geef je onderwijsinhoud op',
    component: 'ContentInput',
    isComplete: false
  },
  {
    id: 2,
    title: 'LeerLab bouwen',
    description: 'Bouw en genereer je leeractiviteiten',
    component: 'ProgressivePreview',
    isComplete: false
  }
];

export const useBuilderStore = create<BuilderState>()(
  persist(
    (set, get) => ({
      // Initial state
      formData: initialFormData,
      currentStep: 1,
      steps: initialSteps,
      selectedVariant: 'quick',
      isGenerating: false,
      generationProgress: {},
      environmentId: null,
      shareUrl: null,

      // Actions
      setFormData: (data) => 
        set((state) => ({
          formData: { ...state.formData, ...data }
        })),

      updateFormData: (updater) =>
        set((state) => ({
          formData: updater(state.formData)
        })),

      setCurrentStep: (step) => 
        set({ currentStep: step }),

      setSelectedVariant: (variant) =>
        set({ selectedVariant: variant }),

      setIsGenerating: (generating) =>
        set({ isGenerating: generating }),

      updateGenerationProgress: (activityId, progress) =>
        set((state) => ({
          generationProgress: {
            ...state.generationProgress,
            [activityId]: progress
          }
        })),

      setEnvironment: (id, shareUrl) =>
        set({ environmentId: id, shareUrl }),

      resetBuilder: () =>
        set({
          formData: initialFormData,
          currentStep: 1,
          steps: initialSteps,
          selectedVariant: 'quick',
          isGenerating: false,
          generationProgress: {},
          environmentId: null,
          shareUrl: null
        }),

      // Computed values
      isStepComplete: (stepId) => {
        const state = get();
        switch (stepId) {
          case 1:
            return state.formData.sourceContent.length > 0;
          case 2:
            return state.formData.selectedActivities.length > 0 && !state.isGenerating;
          default:
            return false;
        }
      },

      canProceedToNext: () => {
        const state = get();
        return state.isStepComplete(state.currentStep);
      }
    }),
    {
      name: 'builder-storage',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        formData: state.formData,
        currentStep: state.currentStep,
        selectedVariant: state.selectedVariant,
        environmentId: state.environmentId,
        shareUrl: state.shareUrl
      })
    }
  )
);