export interface BuilderFormData {
  // Content Input
  contentType?: 'prompt' | 'text' | 'file' // 🆕 OPTIONEEL - niet meer nodig met unified interface
  title: string
  description?: string
  sourceContent: string
  fileName?: string
  uploadedFileContent?: string // 🆕 Separate field for uploaded file content
  
  // Activity Selection
  selectedActivities: string[]
  
  // 🆕 NIEUWE VELDEN - Activity-Specific Configurations
  activityConfigs: {
    [activityId: string]: ActivityConfig
  }
  
  // 🆕 PERSISTENT GENERATED ACTIVITIES - v1.20.1
  // Opslag van gegenereerde activiteiten die behouden blijven tussen stappen
  generatedActivities?: GeneratedActivity[]
  
  // Customization - UITGEBREID VOOR ENHANCED PERSONALISATIE
  customization: {
    // 👥 Bestaande Docent/School Info
    teacherName?: string
    schoolName?: string
    
    // 🎨 Bestaande Styling  
    brandColor?: string  // Legacy support - wordt primary color
    difficulty: 'easy' | 'medium' | 'hard'
    educationLevel?: 'basisschool' | 'vmbo' | 'havo' | 'vwo' | 'mbo' | 'hbo' | 'universiteit'
    
    // 🆕 NIEUWE VELDEN - Environment Identity
    environmentTitle?: string       // "Marktvormen Economie"
    targetAudience?: string         // "HAVO 3" of "HBO jaar 1"
    description?: string            // "Leer de 4 marktvormen kennen en pas ze toe"
    
    // 🆕 NIEUWE VELDEN - Student Experience  
    welcomeMessage?: string         // "Welkom bij de economie les over marktvormen!"
    contextInfo?: string           // "Dit hoort bij hoofdstuk 4 van je studieboek"
    
    // 🆕 NIEUWE VELDEN - Advanced Branding
    logoUrl?: string               // Upload URL naar school logo
    primaryColor?: string          // Custom hex kleur (hoofd)
    secondaryColor?: string        // Custom hex kleur (accent)
    textColor?: 'white' | 'black' | string  // Tekst kleur: wit, zwart, of custom hex
    customTextColor?: string       // Separate field voor color picker value
    
    // Legacy velden (behouden voor backward compatibility)
    estimatedTime?: number         // Deprecated - tijd niet meer relevant
    studentInstructions?: string   // Deprecated - vervangen door welcomeMessage
  }
}

// 🆕 NIEUWE INTERFACES VOOR CONTENTBLOKKEN SYSTEEM

export interface ActivityConfig {
  [key: string]: any
}

// 🤖 AI-DOCENT CONFIGURATIE
export interface AIDocentConfig extends ActivityConfig {
  answerLength: 'kort' | 'normaal' | 'uitgebreid'
  tone: 'vriendelijk' | 'coachend' | 'super-geduldig'
  includeSource: 'all' | 'theory-only' | 'none'
  temperature?: number
  starterPrompts?: string[]
}

// Theorie-specifieke configuratie
export interface TheoryConfig extends ActivityConfig {
  selectedContentBlocks: ContentBlockType[]
  settings: TheorySettings
}

export interface TheorySettings {
  detailLevel: 1 | 2 | 3 | 4 | 5  // Beknopt (1) naar Uitgebreid (5)
  exampleContext?: string          // "de zorgsector", "de technische industrie", etc.
  
  // 🆕 AUTOMATISCHE WAARDES GEBASEERD OP DETAILNIVEAU
  // Alle counts worden automatisch bepaald door detailLevel:
  // Level 1: 6 begrippen, 1 voorbeeld, 1 analogie, 1 misvatting
  // Level 2-4: 7 begrippen, 2 voorbeelden, 2 analogieën, 2 misvattingen  
  // Level 5: 10 begrippen, 3 voorbeelden, 3 analogieën, 3 misvattingen
  
  // Legacy fields for backward compatibility (deprecated - gebruik getAutomaticCounts)
  sleutelbegrippenCount?: number         // DEPRECATED: Gebruik getAutomaticCounts().sleutelbegrippen
  praktijkvoorbeeldCount?: number        // DEPRECATED: Gebruik getAutomaticCounts().praktijkvoorbeelden
  uitgewerktVoorbeeldCount?: number      // DEPRECATED: Gebruik getAutomaticCounts().uitgewerktVoorbeelden
  analogieCount?: number                 // DEPRECATED: Gebruik getAutomaticCounts().analogieen
  misvattingenCount?: number            // DEPRECATED: Gebruik getAutomaticCounts().misvattingen
  numberOfExamples: number              // DEPRECATED: Gebruik getAutomaticCounts().praktijkvoorbeelden
}

// 🎯 AUTOMATIC COUNTS INTERFACE
export interface AutomaticCounts {
  sleutelbegrippen: number      // 6, 7, of 10 (afhankelijk van detailLevel)
  praktijkvoorbeelden: number   // 1, 2, of 3 (afhankelijk van detailLevel)  
  uitgewerktVoorbeelden: number // 1, 2, of 3 (afhankelijk van detailLevel)
  analogieen: number           // 1, 2, of 3 (afhankelijk van detailLevel)
  misvattingen: number         // 1, 2, of 3 (afhankelijk van detailLevel)
}

// 🗃️ FLASHCARD INTERFACES - Ondersteuning voor 5 verschillende leermodi

export interface FlashcardConfig extends ActivityConfig {
  // Basis configuratie
  cardCount: number                      // 8-20 flashcards, default 12
  difficulty: 'easy' | 'medium' | 'hard' // Moeilijkheidsgraad
  
  // Content focus
  focusType: 'definition' | 'example' | 'mixed'  // Term→Definitie, Concept→Voorbeeld, of Mixed
  includeExamples: boolean                        // Extra voorbeelden toevoegen
  
  // Spaced Repetition instellingen
  spacedRepetitionEnabled: boolean       // Enable intelligent review scheduling
  initialInterval: number                // Initial review interval in minutes (default: 10)
  
  // Mode enablement (alle modi altijd beschikbaar)
  enabledModes: FlashcardMode[]         // Welke modi beschikbaar zijn
}

// 🎯 REVOLUTIONARY RTTI QUIZ GRID INTERFACES - v1.24.0

export interface QuizGridConfig extends ActivityConfig {
  questionsPerQuiz: number    // 5-15 questions per quiz variant
  clearancePercentage: number // Percentage needed to clear a level (default 80%)
  autoGenerate: boolean       // Always true - automatic generation from sourceContent
  
  // 🤖 Feedback System Configuration
  feedbackMode: 'ai' | 'manual' | 'hybrid' // AI, manual, or mixed feedback
  enableAIHints: boolean                    // Allow AI-powered hints
  customFeedbackEnabled: boolean            // Enable teacher custom feedback override
  showModelAnswers: boolean                 // Show ideal answers for writing questions
}

// 📝 EXAM QUESTIONS - Config & Content (MVP)
export type RTTILevel = 'reproduction' | 'application' | 'insight'

export interface ExamQuestionsConfig extends ActivityConfig {
  totalQuestions: number
  distribution: { reproduction: number; application: number; insight: number }
  difficultyPolicy: 'teacherFixed' | 'studentSelect' | 'adaptive'
  allowedDifficulties: Array<'easy' | 'medium' | 'hard'>
  includeCases: boolean
  numberOfCases?: number
  questionsPerCase?: number
  caseLength?: 'short' | 'medium' | 'long'
  modes: { practice: boolean; exam: boolean; adaptive: boolean }
  timing?: { type: 'none' | 'perQuestion' | 'total'; seconds?: number }
  examFeedback?: 'perQuestion' | 'end'
  layout?: 'one-page' | 'step'
  feedbackMode: 'ai' | 'manual' | 'hybrid'
  showModelAnswers: boolean
  rubric?: Array<{ level: string; description: string; points: number }>
  shuffle: { questions: boolean; answers: boolean }
}

export interface ExamQuestionBase {
  id: string
  rttiLevel: RTTILevel
  difficulty: 'easy' | 'medium' | 'hard'
  points: number
  prompt: string
  explanation?: string     // Uitleg (MCQ)
  modelAnswer?: string     // Modelantwoord (open)
  rubric?: Array<{ criterion: string; levels: Array<{ label: string; desc: string; points: number }> }>
}

export interface MCQQuestion extends ExamQuestionBase {
  type: 'multiple-choice'
  options: string[]
  correctIndex: number
}

export interface OpenQuestion extends ExamQuestionBase {
  type: 'open'
  expectedKeywords?: string[]
}

export interface ExamCase {
  id: string
  title: string
  text: string // casus bron
  questions: Array<MCQQuestion | OpenQuestion>
}

export interface ExamQuestionsContent {
  meta: { topic: string; educationLevel?: string }
  questions: Array<MCQQuestion | OpenQuestion>
  cases?: ExamCase[]
}

// [DEPRECATED] Vroegere 6-level grid quiz types zijn verwijderd t.b.v. de Miljonairs-quiz.

// 🎯 MILLIONAIRE QUIZ (Lotto Weekend Miljonairs-stijl)
export interface MillionaireQuestion {
  id: string
  question: string
  options: string[] // exactly 4 items expected
  correctAnswer: string
  explanation?: string
  // Optionele, MC-specifieke rationals per optie: korte zin waarom correct/incorrect
  // Key = exacte optie-tekst zoals in options[]
  optionRationales?: Record<string, string>
  difficulty?: number // 1..15 oplopend
}

export interface MillionaireLifelinesConfig {
  fiftyFifty: boolean
  checkAnswer: boolean
}

export interface MillionaireQuizContent {
  subject?: string
  sourceContent?: string
  questions: MillionaireQuestion[] // typisch 15
  moneyTree?: number[] // standaard 15-niveaus ladder
  guaranteedCheckpoints?: number[] // bijv. [5, 10]
  lifelines?: MillionaireLifelinesConfig
  generatedAt?: string
}

// 🎮 STUDENT PROGRESS TRACKING (localStorage-based)

export interface QuizGridProgress {
  shareUrl: string
  studentId: string // UUID generated per browser
  levels: {
    [levelKey: string]: QuizLevelProgress // "level1", "level2", etc.
  }
  currentLevel: number
  lastActivity: string
  totalSessionTime: number
  createdAt: string
  version: string // For future migrations
}

export interface QuizLevelProgress {
  unlocked: boolean
  completed: boolean // True if highest score >= 80%
  highestScore: number
  attempts: QuizAttempt[]
  timeSpent: number // Total time on this level
  preferredVariant?: 'A' | 'B' // Which variant student prefers
}

export interface QuizAttempt {
  variant: 'A' | 'B'
  score: number
  totalQuestions: number
  correctAnswers: number
  timestamp: string
  timeSpent: number // seconds
  answers: QuizAnswerRecord[]
  specialPowersUsed: string[]
}

// Enhanced Answer Tracking Interfaces
export interface QuizAnswerRecord {
  questionIndex: number;
  questionId: string;
  questionType: 'multiple_choice' | 'writing';
  questionText: string;
  
  // Answer details
  selectedAnswer?: string;           // For MC questions
  writtenAnswer?: string;           // For writing questions
  correctAnswer?: string;           // The correct answer
  isCorrect: boolean;
  
  // Timing
  timeSpent: number;                // Actual seconds spent
  startTime: string;                // ISO timestamp when question started
  answerTime: string;               // ISO timestamp when answered
  
  // Powers & Feedback
  powersUsed: string[];             // Powers used on this question
  feedbackReceived?: string;        // AI feedback shown
  hintsUsed: string[];             // Specific hints given
  
  // Scoring
  pointsEarned: number;
  maxPoints: number;
  difficultyLevel: number;          // 1-6 RTTI level
  
  // Attempts & Changes
  attemptNumber: number;            // If retrying same question
  answerChanges: number;            // How many times they changed answer
  finalAnswer: boolean;             // Is this the final submitted answer
}

// ⚡ SPECIAL POWERS SYSTEM

export interface SpecialPowerState {
  fifty_fifty: boolean    // MC: Remove 2 wrong answers
  hint: boolean          // MC: Get AI focus hint  
  clarify: boolean       // Writing: Ask clarifying question
  check: boolean         // Writing: Get intermediate feedback
  available: boolean     // Are powers available for this quiz?
}

export interface SpecialPowerUsage {
  powerId: string
  questionId: string
  timestamp: string
  result: SpecialPowerResult
}

export interface SpecialPowerResult {
  success: boolean
  message?: string
  data?: any // Power-specific response data
}

// 🔄 QUIZ GRID FEEDBACK SYSTEM

export interface QuizGridFeedback {
  level: number
  variant: 'A' | 'B'
  feedbackType: 'manual' | 'ai'
  improvements: QuizImprovement[]
  timestamp: string
  status: 'pending' | 'applied' | 'rejected'
}

export interface QuizImprovement {
  type: 'question_quality' | 'difficulty' | 'clarity' | 'options' | 'regenerate'
  questionIndex?: number
  feedback: string
  suggestedChange?: string
}

// 🎨 QUIZ GRID UI STATE

export interface QuizGridUIState {
  // Grid state
  showGrid: boolean
  selectedLevel: number | null
  selectedVariant: 'A' | 'B' | null
  
  // Quiz state
  currentQuestionIndex: number
  showResultScreen: boolean
  resultType: 'victory' | 'failure' | null
  
  // Special powers
  availablePowers: SpecialPowerState
  usedPowers: string[]
  
  // Loading states
  isGenerating: boolean
  generationProgress: number
  isSubmitting: boolean
  
  // Modals
  showFeedbackModal: boolean
  showProgressDashboard: boolean
}

// 📺 YOUTUBE VIDEO INTERFACES - Voor educatieve video content
export interface YouTubeConfig extends ActivityConfig {
  // Video configuratie
  title: string                         // Titel van de video activiteit
  youtubeUrl: string                    // YouTube video URL (volledig of video ID)
  description?: string                  // Optionele beschrijving van de video content
  
  // Student instructies
  studentInstructions?: string          // Wat moeten studenten letten tijdens het kijken
  keyPoints?: string[]                  // Belangrijkste punten om op te letten
  
  // Metadata
  estimatedDuration?: number            // Geschatte kijktijd in minuten
  educationalLevel?: 'beginner' | 'intermediate' | 'advanced'  // Niveau van de content
}

export interface YouTubeContent {
  config: YouTubeConfig
  videoMetadata?: {
    videoId: string                     // Extracted YouTube video ID  
    title?: string                      // Video title from YouTube
    description?: string                // Video description from YouTube
    duration?: string                   // Video duration
    thumbnailUrl?: string               // Video thumbnail URL
  }
  generatedAt: string
  sourceContent: string
}

export type FlashcardMode = 
  | 'study'      // Mode 1: Leermodus - vrij door kaarten bladeren
  | 'practice'   // Mode 2: Oefenmodus - spaced repetition systeem  
  | 'reverse'    // Mode 3: Omgekeerde modus - definitie → begrip
  | 'write'      // Mode 4: Schrijfmodus - type het antwoord
  | 'match'      // Mode 5: Matchmodus - drag & drop spel

export interface FlashcardContent {
  cards: FlashcardCard[]
  config: FlashcardConfig
  metadata: {
    generatedAt: string
    sourceContent: string
    totalCards: number
    averageDifficulty: number
    tokensUsed: number
    generationTime: number
  }
}

export interface FlashcardCard {
  id: string                    // Unieke identificatie
  term: string                  // Voorkant van de kaart (begrip/vraag)
  definition: string            // Achterkant van de kaart (definitie/antwoord)
  example?: string             // Extra voorbeeld (optioneel)
  category?: string            // Categorie/onderwerp groepering
  difficulty: 'easy' | 'medium' | 'hard'  // Moeilijkheidsgraad van deze specifieke kaart
  
  // Spaced Repetition data
  learningState: LearningState
  reviewHistory: ReviewAttempt[]
  
  // Metadata
  createdAt: string
  lastReviewed?: string
  correctCount: number         // Aantal keer correct beantwoord
  incorrectCount: number       // Aantal keer incorrect beantwoord
}

export interface LearningState {
  // Leitner Box System implementatie
  box: 1 | 2 | 3 | 4 | 5      // Huidige Leitner box (1=nieuw, 5=beheerst)
  nextReviewDate: string       // Wanneer de kaart weer gereviewd moet worden
  interval: number             // Huidige interval in minuten
  easinessFactor: number       // SM-2 algoritme easiness factor (1.3 - 2.5)
  isNew: boolean              // Is dit een nieuwe kaart?
  isLearning: boolean         // Is de kaart in learning phase?
  isReview: boolean           // Is de kaart in review phase?
  isMastered: boolean         // Is de kaart beheerst? (consistently correct)
}

export interface ReviewAttempt {
  timestamp: string
  mode: FlashcardMode         // In welke modus was de review
  correct: boolean            // Was het antwoord correct?
  responseTime: number        // Hoelang duurde het? (in milliseconden)
  confidence: 'again' | 'hard' | 'good' | 'easy'  // Zelf-gerapporteerde confidence
  userAnswer?: string         // Voor write-mode: wat heeft de gebruiker getypt?
}

// 🎮 MODE-SPECIFIC INTERFACES

// Mode 2: Practice Mode - Spaced Repetition Session
export interface PracticeSession {
  id: string
  startedAt: string
  cardsToReview: string[]     // Card IDs in volgorde
  currentCardIndex: number
  completedCards: string[]
  sessionType: 'new' | 'review' | 'mixed'
  targetDuration: number      // Gewenste sessie lengte in minuten
}

// Mode 4: Write Mode - Type checking
export interface WriteAttempt {
  userInput: string
  correctAnswer: string
  similarity: number          // 0-1, hoe goed matcht het antwoord?
  partialCredit: boolean      // Krijgt de gebruiker gedeeltelijke punten?
  suggestions: string[]       // Suggesties voor betere antwoorden
}

// Mode 5: Match Mode - Drag & Drop Game
export interface MatchGame {
  id: string
  terms: MatchItem[]          // Linker kolom items (termen)
  definitions: MatchItem[]    // Rechter kolom items (definities)
  matches: MatchPair[]        // Huidige matches
  score: number              // Huidige score
  timeElapsed: number        // Tijd verstreken in seconden
  isCompleted: boolean
  mistakes: number           // Aantal fouten gemaakt
}

export interface MatchItem {
  id: string
  content: string
  cardId: string            // Verwijzing naar originele FlashcardCard
  position: { x: number, y: number }  // Voor drag & drop positioning
  isMatched: boolean
}

export interface MatchPair {
  termId: string
  definitionId: string
  isCorrect: boolean
  matchedAt: string
}

// 📊 PROGRESS TRACKING

export interface FlashcardProgress {
  userId?: string            // Voor toekomstige multi-user ondersteuning
  environmentId: string
  
  // Overall progress
  totalCards: number
  newCards: number           // Kaarten nog nooit geoefend
  learningCards: number      // Kaarten in learning phase
  reviewCards: number        // Kaarten gereed voor review
  masteredCards: number      // Volledig beheerste kaarten
  
  // Session statistics
  totalSessions: number
  totalTimeSpent: number     // In minuten
  averageSessionLength: number
  longestStreak: number      // Langste serie correct
  currentStreak: number
  
  // Per-mode statistics
  modeStats: {
    [mode in FlashcardMode]: {
      sessionsCompleted: number
      totalCorrect: number
      totalIncorrect: number
      averageResponseTime: number
      bestScore?: number        // Voor match mode
    }
  }
  
  // Learning curve data
  progressHistory: ProgressSnapshot[]
}

export interface ProgressSnapshot {
  date: string
  masteredCards: number
  totalTimeSpent: number
  accuracyRate: number      // Percentage correct answers
  dailyCardsReviewed: number
}

export type ContentBlockType = 
  | 'kernconcept'           // Kernconcept & Uitleg
  | 'sleutelbegrippen'      // Sleutelbegrippen & Definities  
  | 'praktijkvoorbeeld'     // Praktijkvoorbeeld
  | 'uitgewerkt-voorbeeld'  // Uitgewerkt Voorbeeld (Stappenplan)
  | 'analogie'              // Analogie
  | 'misvattingen'          // Misvattingen & Samenvatting

export interface ContentBlockDefinition {
  id: ContentBlockType
  name: string
  description: string
  icon: string
  category: 'foundation' | 'application' | 'synthesis'
  complexity: 'basic' | 'intermediate' | 'advanced'
  estimatedTokens: number  // Voor AI cost estimation
  requiresExamples?: boolean  // Of dit blok gebruik maakt van numberOfExamples
  requiresContext?: boolean   // Of dit blok gebruik maakt van exampleContext
}

// Enhanced content structure voor de nieuwe database 'content' kolom
export interface EnhancedContent {
  sourceContent: string
  sourceType: 'prompt' | 'text' | 'file'
  fileName?: string
  
  // Legacy activities (voor backward compatibility)
  activities: GeneratedActivity[]
  
  // 🆕 Nieuwe theorie content structure
  theoryContent?: TheoryContent
  
  // 🎯 NEW: Quiz Grid Content
  quizGridContent?: QuizGridContent
  
  // Metadata
  metadata: {
    generatedAt: string
    aiModel: string
    contentVersion: string
    migrationInfo?: {
      migratedAt: string
      migratedFrom: string
    }
  }
}

export interface TheoryContent {
  config: TheoryConfig
  blocks: {
    [blockType in ContentBlockType]?: GeneratedContentBlock
  }
  totalTokensUsed: number
  generationTime: number  // milliseconds
}

export interface GeneratedContentBlock {
  type: ContentBlockType
  content: { text: string }  // Block-specific content structure
  prompt: string  // De gebruikte prompt voor dit blok
  settings: Partial<TheorySettings>  // De instellingen gebruikt voor dit blok
  tokensUsed: number
  generatedAt: string
}

// Specifieke content interfaces per blok type
export interface KernconceptContent {
  text: string  // Hoofdtekst van de uitleg
  structure: {
    introduction: string
    mainPoints: string[]
    conclusion: string
  }
}

export interface SleutelbegrippenContent {
  terms: {
    term: string
    definition: string
    examples?: string[]
  }[]
}

export interface PraktijkvoorbeeldContent {
  examples: {
    title: string
    description: string
    context: string
    relevance: string
  }[]
}

export interface UitgewerktVoorbeeldContent {
  examples: {
    problemStatement: string
    steps: {
      stepNumber: number
      description: string
      reasoning: string
    }[]
    conclusion: string
    theoryConnection: string
  }[]
}

export interface AnalogieContent {
  analogies: {
    concept: string
    analogy: string
    explanation: string
    limitations: string
  }[]
}

export interface MisvattingenContent {
  misconceptions: {
    misconception: string
    correction: string
    explanation: string
  }[]
  summary: {
    keyTakeaways: string[]
    coreMessage: string
    nextSteps?: string
  }
}

// Legacy types (behouden voor compatibility)
export interface BuilderState {
  currentStep: number
  formData: BuilderFormData
  isGenerating: boolean
  generationProgress: string
  errors: Record<string, string>
}

export interface BuilderStep {
  id: number
  title: string
  description: string
  component: string
  isComplete: boolean
  isOptional?: boolean
}

export interface FileUpload {
  file: File
  content: string
  type: string
  size: number
}

// Re-export for backwards compatibility
export interface GeneratedActivity {
  id: string
  type: string
  title: string
  description: string
  content: any
} 