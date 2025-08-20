import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"
import { Customization } from "../types"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// 🆕 ENHANCED PERSONALIZATION HELPERS

/**
 * Normalizes customization data for backward compatibility
 * Ensures old 'brandColor' maps to 'primaryColor' and provides sensible defaults
 */
export function normalizeCustomization(customization: any): Customization {
  const normalized: Customization = {
    // Docent/School Info
    teacherName: customization?.teacherName,
    schoolName: customization?.schoolName,
    
    // Color Management with backward compatibility
    primaryColor: customization?.primaryColor || customization?.brandColor || "#7C3AED",
    secondaryColor: customization?.secondaryColor || "#4F46E5", // Default indigo
    brandColor: customization?.brandColor, // Keep for legacy support
    
    // Environment Identity with defaults
    environmentTitle: customization?.environmentTitle || "Leeromgeving",
    targetAudience: customization?.targetAudience,
    description: customization?.description,
    
    // Student Experience
    welcomeMessage: customization?.welcomeMessage || `Welkom bij deze leeromgeving${customization?.teacherName ? ` van ${customization.teacherName}` : ''}!`,
    contextInfo: customization?.contextInfo,
    
    // Advanced Branding
    logoUrl: customization?.logoUrl,
    
    // Learning Configuration
    difficulty: customization?.difficulty || 'medium',
    educationLevel: customization?.educationLevel,
    
    // Activity Selection
    selectedActivities: customization?.selectedActivities || [],
    activityCustomizations: customization?.activityCustomizations || {}
  }
  
  return normalized
}

/**
 * Validates hex color format
 */
export function isValidHexColor(color: string): boolean {
  return /^#[0-9A-Fa-f]{6}$/.test(color)
}

/**
 * Gets display name for target audience
 */
export function getTargetAudienceDisplay(level?: string): string {
  if (!level) return ''
  
  const mapping: Record<string, string> = {
    'basisschool': 'Basisschool',
    'vmbo': 'VMBO',
    'havo': 'HAVO', 
    'vwo': 'VWO',
    'mbo': 'MBO',
    'hbo': 'HBO',
    'universiteit': 'Universiteit'
  }
  
  return mapping[level.toLowerCase()] || level
}

/**
 * Generates environment display title
 */
export function getEnvironmentDisplayTitle(customization: Customization): string {
  const title = customization.environmentTitle || 'Leeromgeving'
  const audience = customization.targetAudience
  
  if (audience) {
    return `${title} - ${audience}`
  }
  
  return title
}

/**
 * Gets color theme object for CSS variables
 */
export function getColorTheme(customization: Customization) {
  const primary = customization.primaryColor || customization.brandColor || "#7C3AED"
  const secondary = customization.secondaryColor || "#4F46E5"
  
  return {
    '--primary-color': primary,
    '--secondary-color': secondary,
    '--logo-url': customization.logoUrl ? `url(${customization.logoUrl})` : 'none'
  } as React.CSSProperties
}

/**
 * Genereert een unieke share URL
 */
export function generateShareUrl(): string {
  return Math.random().toString(36).substr(2, 9);
}

/**
 * Generates a UUID (v4-like) with safe fallbacks when crypto.randomUUID is unavailable.
 */
export function generateUUID(): string {
  try {
    // Browser and modern Node runtimes
    if (typeof crypto !== 'undefined' && typeof (crypto as any).randomUUID === 'function') {
      return (crypto as any).randomUUID();
    }
  } catch {
    // ignore and fallback
  }

  // Lightweight RFC4122 v4 fallback
  const template = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx';
  return template.replace(/[xy]/g, c => {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}
/**
 * Valideert of een string een geldige share URL is
 */
export function isValidShareUrl(url: string): boolean {
  return /^[a-z0-9]{9}$/.test(url);
} 