/**
 * Custom hook for API operations
 * Provides a clean interface to our API client with error handling
 */

import { useState, useCallback } from 'react';
import { apiClient } from '@/services/api-client';
import { logger } from '@/utils/logger';
import type { 
  GenerateActivityRequest, 
  BatchGenerateRequest,
  ActivityResponse 
} from '@/app/api/activities/types';

interface UseApiState {
  loading: boolean;
  error: string | null;
}

export function useApi() {
  const [state, setState] = useState<UseApiState>({
    loading: false,
    error: null
  });

  const setLoading = useCallback((loading: boolean) => {
    setState(prev => ({ ...prev, loading }));
  }, []);

  const setError = useCallback((error: string | null) => {
    setState(prev => ({ ...prev, error }));
    if (error) {
      logger.error('API Error:', error);
    }
  }, []);

  /**
   * Create learning environment
   */
  const createEnvironment = useCallback(async (formData: any) => {
    setLoading(true);
    setError(null);
    
    try {
      logger.debug('Creating environment with form data');
      const result = await apiClient.createEnvironment({ formData });
      logger.debug('Environment created:', result.environmentId);
      return result;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to create environment';
      setError(message);
      throw error;
    } finally {
      setLoading(false);
    }
  }, [setLoading, setError]);

  /**
   * Generate single activity
   */
  const generateActivity = useCallback(async (request: GenerateActivityRequest) => {
    setLoading(true);
    setError(null);
    
    try {
      logger.debug('Generating activity:', request.activityType);
      const result = await apiClient.generateActivity(request);
      
      if (!result.success) {
        throw new Error(result.error || 'Generation failed');
      }
      
      logger.debug('Activity generated successfully:', request.activityType);
      return result.data;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Generation failed';
      setError(message);
      throw error;
    } finally {
      setLoading(false);
    }
  }, [setLoading, setError]);

  /**
   * Generate multiple activities in batch
   */
  const generateBatch = useCallback(async (request: BatchGenerateRequest) => {
    setLoading(true);
    setError(null);
    
    try {
      logger.debug('Generating batch:', request.activities.map(a => a.activityType));
      const result = await apiClient.generateBatch(request);
      
      if (!result.success) {
        throw new Error(result.error || 'Batch generation failed');
      }
      
      logger.debug('Batch generated successfully');
      return result.data;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Batch generation failed';
      setError(message);
      throw error;
    } finally {
      setLoading(false);
    }
  }, [setLoading, setError]);

  /**
   * Get environment data
   */
  const getEnvironment = useCallback(async (shareUrl: string) => {
    setLoading(true);
    setError(null);
    
    try {
      logger.debug('Fetching environment:', shareUrl);
      const result = await apiClient.getEnvironment(shareUrl);
      logger.debug('Environment fetched successfully');
      return result;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch environment';
      setError(message);
      throw error;
    } finally {
      setLoading(false);
    }
  }, [setLoading, setError]);

  /**
   * Finalize and share environment
   */
  const finalizeEnvironment = useCallback(async (data: any) => {
    setLoading(true);
    setError(null);
    
    try {
      logger.debug('Finalizing environment');
      const result = await apiClient.finalizeEnvironment(data);
      logger.debug('Environment finalized successfully');
      return result;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to finalize environment';
      setError(message);
      throw error;
    } finally {
      setLoading(false);
    }
  }, [setLoading, setError]);

  /**
   * Parse uploaded file
   */
  const parseFile = useCallback(async (file: File) => {
    setLoading(true);
    setError(null);
    
    try {
      logger.debug('Parsing file:', file.name);
      const result = await apiClient.parseFile(file);
      logger.debug('File parsed successfully');
      return result;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to parse file';
      setError(message);
      throw error;
    } finally {
      setLoading(false);
    }
  }, [setLoading, setError]);

  /**
   * Clear error state
   */
  const clearError = useCallback(() => {
    setError(null);
  }, [setError]);

  return {
    // State
    loading: state.loading,
    error: state.error,
    
    // Actions
    createEnvironment,
    generateActivity,
    generateBatch,
    getEnvironment,
    finalizeEnvironment,
    parseFile,
    clearError
  };
}