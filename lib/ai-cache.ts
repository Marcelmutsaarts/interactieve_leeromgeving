/**
 * AI Response Cache
 * Caches AI responses based on content hash to avoid duplicate API calls
 */

import crypto from 'crypto';
import { logger } from '@/utils/logger';

interface CacheEntry {
  content: any;
  timestamp: number;
  hits: number;
}

// In-memory cache with TTL
const cache = new Map<string, CacheEntry>();
const CACHE_TTL = 24 * 60 * 60 * 1000; // 24 hours
const MAX_CACHE_SIZE = 1000; // Maximum cache entries

/**
 * Generate cache key from content and config
 */
function generateCacheKey(content: string, activityType: string, config: any = {}): string {
  const normalizedContent = content.toLowerCase().trim();
  const configString = JSON.stringify(config);
  const combined = `${activityType}:${normalizedContent}:${configString}`;
  
  return crypto.createHash('sha256').update(combined).digest('hex').substring(0, 16);
}

/**
 * Get cached response if available and fresh
 */
export function getCachedResponse(content: string, activityType: string, config: any = {}): any | null {
  const key = generateCacheKey(content, activityType, config);
  const entry = cache.get(key);
  
  if (!entry) {
    logger.debug(`Cache MISS for ${activityType}: ${key}`);
    return null;
  }
  
  // Check if entry is still fresh
  const now = Date.now();
  if (now - entry.timestamp > CACHE_TTL) {
    cache.delete(key);
    logger.debug(`Cache EXPIRED for ${activityType}: ${key}`);
    return null;
  }
  
  // Update hit count and return
  entry.hits++;
  logger.debug(`Cache HIT for ${activityType}: ${key} (${entry.hits} hits)`);
  
  return entry.content;
}

/**
 * Store response in cache
 */
export function setCachedResponse(content: string, activityType: string, response: any, config: any = {}): void {
  const key = generateCacheKey(content, activityType, config);
  
  // Cleanup old entries if cache is full
  if (cache.size >= MAX_CACHE_SIZE) {
    cleanupCache();
  }
  
  cache.set(key, {
    content: response,
    timestamp: Date.now(),
    hits: 0
  });
  
  logger.debug(`Cache SET for ${activityType}: ${key}`);
}

/**
 * Remove oldest entries to make space
 */
function cleanupCache(): void {
  const entries = Array.from(cache.entries());
  
  // Sort by timestamp (oldest first)
  entries.sort((a, b) => a[1].timestamp - b[1].timestamp);
  
  // Remove oldest 20% of entries
  const toRemove = Math.floor(entries.length * 0.2);
  for (let i = 0; i < toRemove; i++) {
    cache.delete(entries[i][0]);
  }
  
  logger.debug(`Cache cleanup: removed ${toRemove} entries`);
}

/**
 * Get cache statistics
 */
export function getCacheStats(): { size: number; hitRate: number; oldestEntry: number } {
  const entries = Array.from(cache.values());
  const totalHits = entries.reduce((sum, entry) => sum + entry.hits, 0);
  const totalEntries = entries.length;
  
  const oldestTimestamp = entries.length > 0 
    ? Math.min(...entries.map(e => e.timestamp))
    : Date.now();
  
  return {
    size: totalEntries,
    hitRate: totalEntries > 0 ? totalHits / totalEntries : 0,
    oldestEntry: Date.now() - oldestTimestamp
  };
}

/**
 * Clear entire cache
 */
export function clearCache(): void {
  cache.clear();
  logger.debug('Cache cleared');
}