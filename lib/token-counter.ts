/**
 * Token Counter Utility for Content Limits
 * Estimates token count for text content to enforce 100K token limit
 */

// 🎯 MAIN TOKEN LIMIT - Realistic limit for quality AI generation
export const MAX_TOTAL_TOKENS = 20_000;

/**
 * Estimate token count from text content
 * Rule of thumb: ~4 characters per token for Dutch/English text
 * This is a conservative estimate to stay within OpenAI limits
 */
export function estimateTokenCount(text: string): number {
  if (!text || typeof text !== 'string') return 0;
  
  // Remove extra whitespace and normalize
  const normalizedText = text.trim().replace(/\s+/g, ' ');
  
  // Conservative estimate: 4 characters per token
  // This accounts for Dutch text and ensures we stay under limits
  const estimatedTokens = Math.ceil(normalizedText.length / 4);
  
  return estimatedTokens;
}

/**
 * Calculate total token usage from all content sources
 */
export function calculateTotalTokens(
  manualText?: string, 
  uploadedFileContent?: string
): {
  manualTokens: number;
  fileTokens: number;
  totalTokens: number;
  isOverLimit: boolean;
  remainingTokens: number;
} {
  const manualTokens = estimateTokenCount(manualText || '');
  const fileTokens = estimateTokenCount(uploadedFileContent || '');
  const totalTokens = manualTokens + fileTokens;
  
  return {
    manualTokens,
    fileTokens,
    totalTokens,
    isOverLimit: totalTokens > MAX_TOTAL_TOKENS,
    remainingTokens: Math.max(0, MAX_TOTAL_TOKENS - totalTokens)
  };
}

/**
 * Get user-friendly token usage description
 */
export function getTokenUsageMessage(tokenInfo: ReturnType<typeof calculateTotalTokens>): string {
  const { totalTokens, isOverLimit, remainingTokens } = tokenInfo;
  
  if (isOverLimit) {
    const overage = totalTokens - MAX_TOTAL_TOKENS;
    return `⚠️ Te veel content! Je hebt ${overage.toLocaleString()} tokens te veel. Verkort je tekst of upload een kleiner bestand.`;
  }
  
  if (totalTokens === 0) {
    return `💡 Voeg content toe om te beginnen. Limiet: ${MAX_TOTAL_TOKENS.toLocaleString()} tokens.`;
  }
  
  const percentage = Math.round((totalTokens / MAX_TOTAL_TOKENS) * 100);
  
  if (percentage < 50) {
    return `✅ ${totalTokens.toLocaleString()} van ${MAX_TOTAL_TOKENS.toLocaleString()} tokens (${percentage}%)`;
  } else if (percentage < 80) {
    return `⚡ ${totalTokens.toLocaleString()} van ${MAX_TOTAL_TOKENS.toLocaleString()} tokens (${percentage}%)`;
  } else if (percentage < 95) {
    return `⚠️ ${totalTokens.toLocaleString()} van ${MAX_TOTAL_TOKENS.toLocaleString()} tokens (${percentage}%) - Bijna vol!`;
  } else {
    return `🚨 ${totalTokens.toLocaleString()} van ${MAX_TOTAL_TOKENS.toLocaleString()} tokens (${percentage}%) - Zeer vol!`;
  }
}

/**
 * Get color scheme for progress bar based on token usage
 */
export function getTokenProgressColor(percentage: number): {
  bgColor: string;
  fillColor: string;
  textColor: string;
} {
  if (percentage < 50) {
    return {
      bgColor: 'bg-green-100',
      fillColor: 'bg-green-500',
      textColor: 'text-green-800'
    };
  } else if (percentage < 80) {
    return {
      bgColor: 'bg-yellow-100',
      fillColor: 'bg-yellow-500',
      textColor: 'text-yellow-800'
    };
  } else if (percentage < 95) {
    return {
      bgColor: 'bg-orange-100',
      fillColor: 'bg-orange-500',
      textColor: 'text-orange-800'
    };
  } else {
    return {
      bgColor: 'bg-red-100',
      fillColor: 'bg-red-500',
      textColor: 'text-red-800'
    };
  }
} 