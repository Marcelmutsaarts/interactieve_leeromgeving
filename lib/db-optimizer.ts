/**
 * Database Query Optimizer
 * Batches database operations for better performance
 */

import { supabase } from './supabase';
import { logger } from '@/utils/logger';

interface BatchInsertOptions {
  table: string;
  data: any[];
  chunkSize?: number;
}

/**
 * Batch insert data to avoid multiple round trips
 */
export async function batchInsert({ table, data, chunkSize = 100 }: BatchInsertOptions) {
  if (!data.length) return { data: [], error: null };
  
  const startTime = Date.now();
  logger.debug(`🚀 DB Batch Insert: ${data.length} records into ${table}`);
  
  try {
    // Split into chunks to avoid API limits
    const chunks = [];
    for (let i = 0; i < data.length; i += chunkSize) {
      chunks.push(data.slice(i, i + chunkSize));
    }
    
    const results = [];
    for (const chunk of chunks) {
      const { data: inserted, error } = await supabase
        .from(table)
        .insert(chunk)
        .select();
      
      if (error) throw error;
      results.push(...(inserted || []));
    }
    
    const duration = Date.now() - startTime;
    logger.debug(`✅ DB Batch Insert completed: ${results.length} records in ${duration}ms`);
    
    return { data: results, error: null };
  } catch (error) {
    const duration = Date.now() - startTime;
    logger.error(`❌ DB Batch Insert failed after ${duration}ms:`, error);
    return { data: [], error };
  }
}

/**
 * Optimized environment creation with single transaction
 */
export async function createEnvironmentOptimized(environmentData: any) {
  const startTime = Date.now();
  logger.debug('🚀 DB Optimized Environment Creation');
  
  try {
    // Single insert with all data
    const { data, error } = await supabase
      .from('learning_environments')
      .insert([environmentData])
      .select()
      .single();
    
    if (error) throw error;
    
    const duration = Date.now() - startTime;
    logger.debug(`✅ Environment created in ${duration}ms`);
    
    return { data, error: null };
  } catch (error) {
    const duration = Date.now() - startTime;
    logger.error(`❌ Environment creation failed after ${duration}ms:`, error);
    return { data: null, error };
  }
}

/**
 * Optimized activity updates with upsert
 */
export async function upsertActivities(environmentId: string, activities: any[]) {
  const startTime = Date.now();
  logger.debug(`🚀 DB Upsert Activities: ${activities.length} activities`);
  
  try {
    // First get current activities
    const { data: environment } = await supabase
      .from('learning_environments')
      .select('activities')
      .eq('id', environmentId)
      .single();
    
    const currentActivities = environment?.activities || [];
    
    // Merge with new activities
    const mergedActivities = [...currentActivities];
    
    activities.forEach(newActivity => {
      const existingIndex = mergedActivities.findIndex(
        existing => existing.type === newActivity.type
      );
      
      if (existingIndex >= 0) {
        mergedActivities[existingIndex] = newActivity;
      } else {
        mergedActivities.push(newActivity);
      }
    });
    
    // Single update
    const { data, error } = await supabase
      .from('learning_environments')
      .update({ activities: mergedActivities })
      .eq('id', environmentId)
      .select()
      .single();
    
    if (error) throw error;
    
    const duration = Date.now() - startTime;
    logger.debug(`✅ Activities upserted in ${duration}ms`);
    
    return { data, error: null };
  } catch (error) {
    const duration = Date.now() - startTime;
    logger.error(`❌ Activities upsert failed after ${duration}ms:`, error);
    return { data: null, error };
  }
}

/**
 * Database connection health check
 */
export async function checkDatabaseHealth() {
  const startTime = Date.now();
  
  try {
    const { data, error } = await supabase
      .from('learning_environments')
      .select('count', { count: 'exact', head: true })
      .limit(1);
    
    if (error) throw error;
    
    const duration = Date.now() - startTime;
    logger.debug(`✅ Database health check: ${duration}ms`);
    
    return { healthy: true, latency: duration };
  } catch (error) {
    const duration = Date.now() - startTime;
    logger.error(`❌ Database health check failed after ${duration}ms:`, error);
    
    return { healthy: false, latency: duration, error };
  }
}

/**
 * Query performance metrics
 */
export class QueryTimer {
  private startTime: number;
  private operation: string;
  
  constructor(operation: string) {
    this.operation = operation;
    this.startTime = Date.now();
    logger.debug(`⏱️ DB Query Start: ${operation}`);
  }
  
  end(recordCount?: number): number {
    const duration = Date.now() - this.startTime;
    const recordInfo = recordCount ? ` (${recordCount} records)` : '';
    logger.debug(`⏱️ DB Query End: ${this.operation} - ${duration}ms${recordInfo}`);
    return duration;
  }
}