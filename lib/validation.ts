import { type BuilderFormData } from '../types/builder'
import { calculateTotalTokens } from './token-counter'

export interface ValidationResult {
  isValid: boolean
  errors: string[]
}

/**
 * Validate Step 1: Content Input
 */
export function validateContentInput(formData: BuilderFormData): ValidationResult {
  const errors: string[] = []

  // Check if content is provided (either manual text OR uploaded file)
  const hasManualText = formData.sourceContent && formData.sourceContent.trim().length > 0
  const hasUploadedFile = formData.uploadedFileContent && formData.uploadedFileContent.trim().length > 0
  
  if (!hasManualText && !hasUploadedFile) {
    errors.push('Voer je onderwijsinhoud in via tekst of upload een bestand')
  }

  // Check minimum content length for manual text (if provided)
  if (hasManualText && formData.sourceContent.trim().length < 2) {
    errors.push('Handmatige beschrijving moet minimaal 2 karakters bevatten')
  }

  // 🎯 NEW: Check token limits
  const tokenInfo = calculateTotalTokens(
    formData.sourceContent || '',
    formData.uploadedFileContent || ''
  );
  
  if (tokenInfo.isOverLimit) {
    const overage = tokenInfo.totalTokens - 100000;
    errors.push(`Te veel content! Je hebt ${overage.toLocaleString()} tokens te veel. Verkort je tekst of upload een kleiner bestand.`)
  }

  return {
    isValid: errors.length === 0,
    errors
  }
}

/**
 * Validate Step 2: Activity Selection
 */
export function validateActivitySelection(formData: BuilderFormData): ValidationResult {
  const errors: string[] = []

  // Check if at least one activity is selected
  if (!formData.selectedActivities || formData.selectedActivities.length === 0) {
    errors.push('Selecteer minimaal één activiteit')
  }

  // Check maximum activities (optional - prevent too many)
  if (formData.selectedActivities && formData.selectedActivities.length > 5) {
    errors.push('Selecteer maximaal 5 activiteiten')
  }

  return {
    isValid: errors.length === 0,
    errors
  }
}

/**
 * Validate Step 3: Customization
 */
export function validateCustomization(formData: BuilderFormData): ValidationResult {
  const errors: string[] = []

  // Teacher name is now optional - only validate length if provided
  if (formData.customization.teacherName && formData.customization.teacherName.trim().length > 0 && formData.customization.teacherName.trim().length < 2) {
    errors.push('Docent naam moet minimaal 2 karakters bevatten als je deze invult')
  }

  // School name validation (optional, but validate length if provided)
  if (formData.customization.schoolName && formData.customization.schoolName.trim().length > 0 && formData.customization.schoolName.trim().length < 2) {
    errors.push('School naam moet minimaal 2 karakters bevatten als je deze invult')
  }

  // Environment title validation (optional, but validate length if provided)
  if (formData.customization.environmentTitle && formData.customization.environmentTitle.trim().length > 0 && formData.customization.environmentTitle.trim().length < 3) {
    errors.push('Titel van leeromgeving moet minimaal 3 karakters bevatten als je deze invult')
  }

  // Difficulty and colors now have defaults, so no validation needed
  // Users can choose to personalize or use defaults

  return {
    isValid: errors.length === 0,
    errors
  }
}

/**
 * Validate all steps for final generation
 */
export function validateAllSteps(formData: BuilderFormData): ValidationResult {
  const allErrors: string[] = []

  // Validate each step
  const step1 = validateContentInput(formData)
  const step2 = validateActivitySelection(formData)
  const step3 = validateCustomization(formData)

  allErrors.push(...step1.errors)
  allErrors.push(...step2.errors)
  allErrors.push(...step3.errors)

  return {
    isValid: allErrors.length === 0,
    errors: allErrors
  }
}

/**
 * Get user-friendly validation message
 */
export function getValidationMessage(result: ValidationResult): string {
  if (result.isValid) {
    return ''
  }

  if (result.errors.length === 1) {
    return result.errors[0]
  }

  return `Er zijn ${result.errors.length} problemen:\n• ${result.errors.join('\n• ')}`
} 