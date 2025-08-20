/**
 * Application-wide constants
 * Centralizes all magic numbers and configuration values
 */

// API Configuration
export const API_CONFIG = {
  GENERATION_TIMEOUT: 420000, // 7 minutes
  REQUEST_TIMEOUT: 30000, // 30 seconds
  MAX_RETRIES: 3,
  RETRY_DELAY: 2000, // 2 seconds
  MAX_CONTENT_LENGTH: 50000, // characters
  MAX_FILE_SIZE: 10 * 1024 * 1024, // 10MB
} as const;

// Activity Defaults
export const ACTIVITY_DEFAULTS = {
  FLASHCARD_COUNT: 10,
  QUIZ_QUESTION_COUNT: 10,
  MILLIONAIRE_QUESTION_COUNT: 15,
  EXAM_QUESTION_COUNT: 5,
  THEORY_SECTIONS: 3,
  MIN_CONTENT_LENGTH: 50,
  MAX_PLAYER_NAME_LENGTH: 50,
} as const;

// UI Configuration
export const UI_CONFIG = {
  ANIMATION_DURATION: 300, // ms
  DEBOUNCE_DELAY: 500, // ms
  TOAST_DURATION: 5000, // ms
  CAROUSEL_AUTOPLAY_DELAY: 5000, // ms
  MODAL_Z_INDEX: 50,
  OVERLAY_Z_INDEX: 40,
  MIN_DESKTOP_WIDTH: 768, // px
} as const;

// Color Themes
export const COLOR_THEMES = {
  DEFAULT: {
    primary: '#8B5CF6',
    secondary: '#EC4899',
    text: '#1F2937',
    background: '#FFFFFF',
  },
  DARK: {
    primary: '#A78BFA',
    secondary: '#F472B6',
    text: '#F9FAFB',
    background: '#111827',
  },
  EDUCATION: {
    primary: '#3B82F6',
    secondary: '#10B981',
    text: '#1F2937',
    background: '#F3F4F6',
  },
} as const;

// Education Levels
export const EDUCATION_LEVELS = [
  { value: 'PO', label: 'Primair Onderwijs (Basisschool)' },
  { value: 'VO_ONDERBOUW', label: 'Voortgezet Onderwijs - Onderbouw' },
  { value: 'VO_BOVENBOUW', label: 'Voortgezet Onderwijs - Bovenbouw' },
  { value: 'MBO', label: 'MBO' },
  { value: 'HBO', label: 'HBO' },
  { value: 'WO', label: 'Universiteit (WO)' },
] as const;

// File Types
export const SUPPORTED_FILE_TYPES = {
  TEXT: ['.txt', '.md', '.rtf'],
  DOCUMENT: ['.docx', '.doc', '.odt'],
  PDF: ['.pdf'],
  ALL: ['.txt', '.md', '.rtf', '.docx', '.doc', '.odt', '.pdf'],
} as const;

// Validation Rules
export const VALIDATION = {
  MIN_TITLE_LENGTH: 3,
  MAX_TITLE_LENGTH: 100,
  MIN_DESCRIPTION_LENGTH: 10,
  MAX_DESCRIPTION_LENGTH: 500,
  SHARE_URL_PATTERN: /^[a-zA-Z0-9-_]+$/,
  EMAIL_PATTERN: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
} as const;

// Storage Keys
export const STORAGE_KEYS = {
  BUILDER_STATE: 'builder-storage',
  ENVIRONMENT_COLORS: 'environment_colors_preview',
  QUICK_MODE_FLAG: 'quick_mode_autogen',
  USER_PREFERENCES: 'user_preferences',
  SESSION_ID: 'session_id',
} as const;

// API Endpoints
export const API_ENDPOINTS = {
  ACTIVITIES: {
    GENERATE: '/api/activities/generate',
    REGENERATE: '/api/activities/regenerate',
    GET: '/api/activities',
  },
  ENVIRONMENT: {
    CREATE: '/api/create-environment',
    GET: '/api/environments',
    FINALIZE: '/api/finalize',
  },
  FEEDBACK: {
    SUBMIT: '/api/feedback',
    EXAM: '/api/exam-feedback',
  },
  PROGRESS: {
    SSE: '/api/generation-progress',
  },
} as const;

// Error Messages
export const ERROR_MESSAGES = {
  GENERIC: 'Er is iets misgegaan. Probeer het opnieuw.',
  NETWORK: 'Netwerkfout. Controleer je internetverbinding.',
  TIMEOUT: 'De aanvraag duurde te lang. Probeer het opnieuw.',
  VALIDATION: 'Controleer je invoer en probeer het opnieuw.',
  FILE_TOO_LARGE: 'Het bestand is te groot. Maximum grootte is 10MB.',
  UNSUPPORTED_FILE: 'Dit bestandstype wordt niet ondersteund.',
  GENERATION_FAILED: 'Generatie mislukt. Probeer het opnieuw.',
} as const;

// Success Messages
export const SUCCESS_MESSAGES = {
  ENVIRONMENT_CREATED: 'Leeromgeving succesvol aangemaakt!',
  ACTIVITY_GENERATED: 'Activiteit succesvol gegenereerd!',
  FEEDBACK_SENT: 'Bedankt voor je feedback!',
  COPIED_TO_CLIPBOARD: 'Gekopieerd naar klembord!',
} as const;

// Quiz Scoring
export const QUIZ_SCORING = {
  CORRECT_POINTS: 10,
  INCORRECT_POINTS: 0,
  TIME_BONUS_MULTIPLIER: 1.5,
  STREAK_BONUS: 5,
  PERFECT_SCORE_BONUS: 50,
} as const;

// Millionaire Quiz
export const MILLIONAIRE_CONFIG = {
  PRIZE_LADDER: [
    100, 200, 300, 500, 1000,
    2000, 4000, 8000, 16000, 32000,
    64000, 125000, 250000, 500000, 1000000
  ],
  SAFE_HAVENS: [5, 10], // Question numbers that are "safe"
  LIFELINES: {
    FIFTY_FIFTY: 1,
    CHECK_ANSWER: 1,
  },
} as const;