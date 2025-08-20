/**
 * Custom hook for builder functionality
 * Provides a clean interface to the builder store with computed values
 */

import { useBuilderStore } from '@/store/builder-store';
import { useCallback, useMemo } from 'react';
import type { BuilderFormData } from '@/types/builder';

export function useBuilder() {
  const store = useBuilderStore();

  // Memoized actions
  const updateContent = useCallback((content: string, type: 'prompt' | 'text' | 'file' = 'prompt') => {
    store.setFormData({
      sourceContent: content,
      sourceType: type
    });
  }, [store]);

  const selectActivities = useCallback((activities: string[]) => {
    store.setFormData({
      selectedActivities: activities
    });
  }, [store]);

  const updateActivityConfig = useCallback((activityId: string, config: any) => {
    store.updateFormData((prev) => ({
      ...prev,
      activityConfigs: {
        ...prev.activityConfigs,
        [activityId]: config
      }
    }));
  }, [store]);

  const updateCustomization = useCallback((customization: Partial<BuilderFormData['customization']>) => {
    store.updateFormData((prev) => ({
      ...prev,
      customization: {
        ...prev.customization,
        ...customization
      }
    }));
  }, [store]);

  const goToStep = useCallback((step: number) => {
    if (step > store.currentStep && !store.canProceedToNext()) {
      return false;
    }
    store.setCurrentStep(step);
    return true;
  }, [store]);

  const nextStep = useCallback(() => {
    if (store.canProceedToNext()) {
      store.setCurrentStep(store.currentStep + 1);
      return true;
    }
    return false;
  }, [store]);

  const prevStep = useCallback(() => {
    if (store.currentStep > 1) {
      store.setCurrentStep(store.currentStep - 1);
      return true;
    }
    return false;
  }, [store]);

  // Computed values
  const isValid = useMemo(() => {
    return store.formData.sourceContent.length > 0;
  }, [store.formData.sourceContent]);

  const hasSelectedActivities = useMemo(() => {
    return store.formData.selectedActivities.length > 0;
  }, [store.formData.selectedActivities]);

  const progress = useMemo(() => {
    const totalSteps = store.steps.length;
    const completedSteps = store.steps.filter((_, index) => 
      store.isStepComplete(index + 1)
    ).length;
    return (completedSteps / totalSteps) * 100;
  }, [store.steps, store.isStepComplete]);

  return {
    // State
    formData: store.formData,
    currentStep: store.currentStep,
    steps: store.steps,
    selectedVariant: store.selectedVariant,
    isGenerating: store.isGenerating,
    generationProgress: store.generationProgress,
    environmentId: store.environmentId,
    shareUrl: store.shareUrl,
    
    // Actions
    updateContent,
    selectActivities,
    updateActivityConfig,
    updateCustomization,
    goToStep,
    nextStep,
    prevStep,
    setIsGenerating: store.setIsGenerating,
    updateGenerationProgress: store.updateGenerationProgress,
    setEnvironment: store.setEnvironment,
    resetBuilder: store.resetBuilder,
    
    // Computed
    isValid,
    hasSelectedActivities,
    progress,
    canProceedToNext: store.canProceedToNext()
  };
}