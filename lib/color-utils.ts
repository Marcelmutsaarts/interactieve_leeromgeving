/**
 * Color Utility Functions for LeerLab
 * Smart contrast detection and color manipulation
 */

/**
 * Convert hex color to RGB values
 */
export function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  // Remove # if present
  const cleanHex = hex.replace('#', '');
  
  // Handle 3-digit hex (e.g., #fff -> #ffffff)
  const fullHex = cleanHex.length === 3 
    ? cleanHex.split('').map(char => char + char).join('')
    : cleanHex;
  
  const result = /^[0-9a-f]{6}$/i.exec(fullHex);
  if (!result) return null;
  
  return {
    r: parseInt(fullHex.slice(0, 2), 16),
    g: parseInt(fullHex.slice(2, 4), 16),
    b: parseInt(fullHex.slice(4, 6), 16)
  };
}

/**
 * Calculate relative luminance of a color (0-1 scale)
 * Based on WCAG guidelines for contrast calculation
 */
export function getLuminance(hex: string): number {
  const rgb = hexToRgb(hex);
  if (!rgb) return 0.5; // Fallback to middle value
  
  // Convert to sRGB
  const rsRGB = rgb.r / 255;
  const gsRGB = rgb.g / 255;
  const bsRGB = rgb.b / 255;
  
  // Apply gamma correction
  const r = rsRGB <= 0.03928 ? rsRGB / 12.92 : Math.pow((rsRGB + 0.055) / 1.055, 2.4);
  const g = gsRGB <= 0.03928 ? gsRGB / 12.92 : Math.pow((gsRGB + 0.055) / 1.055, 2.4);
  const b = bsRGB <= 0.03928 ? bsRGB / 12.92 : Math.pow((bsRGB + 0.055) / 1.055, 2.4);
  
  // Calculate luminance using ITU-R BT.709 coefficients
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * Determine if a color is considered "light" or "dark"
 * Returns true for light colors (should use dark text)
 * Returns false for dark colors (should use light text)
 */
export function isLightColor(hex: string): boolean {
  const luminance = getLuminance(hex);
  return luminance > 0.5; // Threshold: 50% luminance
}

/**
 * Get appropriate contrast color for text based on background
 */
export function getContrastColor(backgroundColor: string): 'white' | 'black' {
  return isLightColor(backgroundColor) ? 'black' : 'white';
}

/**
 * Calculate contrast ratio between two colors
 * Returns value between 1 (no contrast) and 21 (maximum contrast)
 */
export function getContrastRatio(color1: string, color2: string): number {
  const lum1 = getLuminance(color1);
  const lum2 = getLuminance(color2);
  
  const brightest = Math.max(lum1, lum2);
  const darkest = Math.min(lum1, lum2);
  
  return (brightest + 0.05) / (darkest + 0.05);
}

/**
 * Check if color contrast meets WCAG AA standards (4.5:1 minimum)
 */
export function meetsContrastStandards(textColor: string, backgroundColor: string): boolean {
  return getContrastRatio(textColor, backgroundColor) >= 4.5;
}

/**
 * Normalize text color value to consistent format
 * Converts preset strings and validates hex colors
 */
export function normalizeTextColor(textColor: string | undefined): string {
  if (!textColor) return 'white';
  
  // Handle preset colors
  if (textColor === 'white') return '#ffffff';
  if (textColor === 'black') return '#000000';
  
  // Validate and normalize hex colors
  const rgb = hexToRgb(textColor);
  if (!rgb) return '#ffffff'; // Fallback to white
  
  // Convert back to hex to ensure consistent format
  const hex = '#' + [rgb.r, rgb.g, rgb.b]
    .map(x => x.toString(16).padStart(2, '0'))
    .join('');
  
  return hex;
}

/**
 * Convert hex color to rgba with specified opacity
 */
export function hexToRgba(hex: string, opacity: number): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return `rgba(255, 255, 255, ${opacity})`; // Fallback to white
  
  return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${opacity})`;
}

/**
 * Lighten a hex color by a percentage
 */
export function lightenColor(hex: string, percent: number): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return hex;
  
  const amount = Math.round(255 * (percent / 100));
  
  return '#' + [
    Math.min(255, rgb.r + amount),
    Math.min(255, rgb.g + amount),
    Math.min(255, rgb.b + amount)
  ].map(x => x.toString(16).padStart(2, '0')).join('');
}

/**
 * Darken a hex color by a percentage
 */
export function darkenColor(hex: string, percent: number): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return hex;
  
  const amount = Math.round(255 * (percent / 100));
  
  return '#' + [
    Math.max(0, rgb.r - amount),
    Math.max(0, rgb.g - amount),
    Math.max(0, rgb.b - amount)
  ].map(x => x.toString(16).padStart(2, '0')).join('');
}

/**
 * Get smart container hierarchy colors
 * For light colors: outer darkest -> middle medium -> inner lightest (original)
 * For dark colors: outer original -> middle lighter -> inner white
 */
export function getContainerHierarchy(primaryColor: string): {
  outer: string;
  middle: string;
  inner: string;
} {
  const normalizedColor = normalizeTextColor(primaryColor);
  const isLight = isLightColor(normalizedColor);
  
  const result = isLight ? {
    // Light colors: REVERSED - go from darkest outer to lightest inner
    outer: darkenColor(normalizedColor, 35),   // 35% darker (darkest border)
    middle: darkenColor(normalizedColor, 18),  // 18% darker (medium)
    inner: normalizedColor                     // Original light color (lightest)
  } : {
    // Dark colors: go progressively lighter
    outer: normalizedColor,                     // Original dark color
    middle: lightenColor(normalizedColor, 25),  // 25% lighter
    inner: '#ffffff'                            // White inner container
  };
  
  // 🎯 FIXED: Removed debug log that caused excessive console output during cursor typing
  
  return result;
}

/**
 * Get smart background and border colors for containers
 * Ensures visual hierarchy regardless of primary color lightness
 */
export function getSmartContainerColors(primaryColor: string, level: 'outer' | 'middle' | 'inner' = 'middle') {
  const hierarchy = getContainerHierarchy(primaryColor);
  const baseColor = hierarchy[level];
  const isLight = isLightColor(primaryColor);
  
  // Enhanced opacity levels for better visual distinction
  const opacityLevels = {
    outer: isLight ? 0.25 : 0.15,    // More visible outer containers for light colors
    middle: isLight ? 0.18 : 0.12,   // Medium visibility 
    inner: isLight ? 0.12 : 0.08     // Subtle inner containers
  };
  
  return {
    background: hexToRgba(baseColor, opacityLevels[level]),
    border: hexToRgba(baseColor, isLight ? 0.4 : 0.3),
    hover: hexToRgba(baseColor, opacityLevels[level] + 0.1),
    solid: baseColor
  };
}

/**
 * Get appropriate button/icon colors based on text color
 * Now includes smart contrast detection for primaryColor
 */
export function getUIColors(textColor: string, primaryColor?: string) {
  const normalizedColor = normalizeTextColor(textColor);
  const isLight = isLightColor(normalizedColor);
  
  // Smart contrast detection for primary color usage
  const smartPrimaryColor = primaryColor ? normalizeTextColor(primaryColor) : '#7C3AED';
  const isPrimaryLight = isLightColor(smartPrimaryColor);
  
  return {
    text: normalizedColor,
    // Opacity variations for different text emphasis levels
    textSecondary: hexToRgba(normalizedColor, 0.9),  // 90% opacity
    textTertiary: hexToRgba(normalizedColor, 0.8),   // 80% opacity  
    textMuted: hexToRgba(normalizedColor, 0.7),      // 70% opacity
    background: isLight 
      ? 'rgba(0, 0, 0, 0.1)' 
      : 'rgba(255, 255, 255, 0.2)',
    border: isLight 
      ? 'rgba(0, 0, 0, 0.2)' 
      : 'rgba(255, 255, 255, 0.3)',
    hover: isLight 
      ? 'rgba(0, 0, 0, 0.15)' 
      : 'rgba(255, 255, 255, 0.25)',
    
    // 🎯 PERSONALIZED BUTTON STYLING for UI Elements  
    // Navigation buttons (always use textColor for consistency!)
    navigationButton: {
      background: isPrimaryLight ? 'rgba(0, 0, 0, 0.08)' : 'rgba(255, 255, 255, 0.15)', // Subtle background
      text: normalizedColor, // 🔥 ALWAYS use chosen textColor (rood/roze etc.)
      border: hexToRgba(normalizedColor, 0.3), // Border matches textColor
      hover: isPrimaryLight ? 'rgba(0, 0, 0, 0.12)' : 'rgba(255, 255, 255, 0.25)'
    },
    
    // Content block icons (always contrasting with primaryColor background)
    contentIcon: {
      background: smartPrimaryColor,
      icon: isPrimaryLight ? '#000000' : '#ffffff'
    },
    
    // Feedback buttons (use primary color background + text color)
    feedbackButton: {
      background: smartPrimaryColor,
      text: normalizedColor
    }
  };
} 