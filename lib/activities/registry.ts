/**
 * Activiteit Registry - Data-Driven Architecture
 * 
 * Dit systeem maakt het mogelijk om eenvoudig nieuwe leeractiviteiten toe te voegen
 * zonder code te hoeven aanpassen op meerdere plekken.
 */

import { LucideIcon } from 'lucide-react';

export interface ActivityDefinition {
  id: string;
  name: string;
  description: string;
  icon: string; // Emoji of icon naam
  category: 'learn-practice' | 'play';
  difficulty: 'easy' | 'medium' | 'hard';
  estimatedTime: number; // In minuten
  enabled: boolean;
  component?: string; // Voor latere component loading
  aiPromptTemplate?: string; // Template voor AI generatie
}

/**
 * ACTIVITEIT DEFINITIES
 * Voeg hier nieuwe activiteiten toe - automatisch beschikbaar in de UI!
 */
export const ACTIVITY_DEFINITIONS: ActivityDefinition[] = [
  // LEREN & OEFENEN
  {
    id: 'theory',
    name: 'Theorie',
    description: 'Leer de theoretische basis en belangrijke concepten door gestructureerde uitleg met voorbeelden en definities',
    icon: '📚',
    category: 'learn-practice',
    difficulty: 'easy',
    estimatedTime: 15,
    enabled: true,
    aiPromptTemplate: 'Maak een duidelijke theoretische uitleg over: {content}. Structureer het in logische secties met voorbeelden.'
  },
  {
    id: 'exam-questions',
    name: 'Examenvragen',
    description: 'Meerdelige examenvraag met directe AI-feedback en adaptieve moeilijkheid',
    icon: '📝',
    category: 'learn-practice',
    difficulty: 'medium',
    estimatedTime: 40,
    enabled: true,
    aiPromptTemplate: 'Genereer één samenhangende examenopdracht over: {content}. Structureer 2-5 deelvragen met oplopende RTTI-complexiteit (reproductie→toepassing→inzicht). Voeg per deelvraag punten, modelantwoord en correctievoorschrift toe. Output in strikt geldige JSON volgens het ExamQuestionsContent schema.'
  },
  {
    id: 'flashcards',
    name: 'Flashcards',
    description: '4 verschillende leermodi: van vrij verkennen tot spaced repetition systeem',
    icon: '🗃️',
    category: 'learn-practice',
    difficulty: 'easy',
    estimatedTime: 10,
    enabled: true,
    aiPromptTemplate: 'Maak 10-15 flashcards over: {content}. Elke kaart heeft een vraag/term op de voorkant en antwoord/uitleg op de achterkant.'
  },
  {
    id: 'quiz',
    name: 'Quiz',
    description: 'Meerkeuze vragen om je kennis te testen met verschillende moeilijkheidsniveaus',
    icon: '🎯',
    category: 'learn-practice',
    difficulty: 'medium',
    estimatedTime: 15,
    enabled: true,
    aiPromptTemplate: 'Genereer multiple choice vragen (4 opties, 1 correct) over: {content}. Varieer de moeilijkheidsgraad en geef per vraag: question, options (A–D), correctAnswer (exacte tekst), explanation (kort).'
  },
  {
    id: 'quiz-millionaire',
    name: 'Miljonairs Quiz',
    description: 'Oplopende meerkeuze-quiz met 15 vragen, geldladder en 2 hulplijnen (50/50 en Check).',
    icon: '🎯',
    category: 'learn-practice',
    difficulty: 'medium',
    estimatedTime: 20,
    enabled: true,
    aiPromptTemplate: 'Genereer precies 15 oplopende multiple choice vragen (4 opties, 1 correct) over: {content}. Geef per vraag: question, options (A–D), correctAnswer (exacte tekst), explanation (kort).'
  },
  {
    id: 'practice-questions',
    name: 'Oefenvragen',
    description: 'Open vragen met AI-feedback',
    icon: '❓',
    category: 'learn-practice',
    difficulty: 'medium',
    estimatedTime: 20,
    enabled: true,
    aiPromptTemplate: 'Maak 5-8 open oefenvragen over: {content}. Include modelantwoorden en criteria voor beoordeling.'
  },
  {
    id: 'youtube-videos',
    name: 'YouTube Filmpjes',
    description: 'Educatieve video content met interactieve elementen',
    icon: '📺',
    category: 'learn-practice',
    difficulty: 'easy',
    estimatedTime: 10,
    enabled: true,
    aiPromptTemplate: 'Suggereer relevante YouTube zoektermen en educatieve video onderwerpen voor: {content}. Geef tips voor wat studenten moeten observeren.'
  },
  {
    id: 'ai-docent',
    name: 'AI-docent',
    description: 'Vriendelijke chatbot over de leerstof: stel vragen en krijg heldere uitleg',
    icon: '🤖',
    category: 'learn-practice',
    difficulty: 'easy',
    estimatedTime: 10,
    enabled: true
  },

  // SPELEN & VERKENNEN
  {
    id: 'memory-game',
    name: 'Memory Game',
    description: 'Match begrippen met definities in een interactief memory spel',
    icon: '🧠',
    category: 'play',
    difficulty: 'easy',
    estimatedTime: 15,
    enabled: false,
    aiPromptTemplate: 'Maak 12-16 begrip-definitie paren voor een memory game over: {content}. Focus op kernconcepten.'
  },
  {
    id: 'escape-room',
    name: 'Escape Room',
    description: 'Story-driven leeravontuur met puzzels en uitdagingen',
    icon: '🗝️',
    category: 'play',
    difficulty: 'hard',
    estimatedTime: 30,
    enabled: false,
    aiPromptTemplate: 'Ontwerp een educatieve escape room over: {content}. Maak een verhaal met 5-7 puzzels die de leerstof toetsen.'
  }
];

/**
 * UTILITY FUNCTIES
 */

// Krijg alle beschikbare activiteiten
export function getAllActivities(): ActivityDefinition[] {
  return ACTIVITY_DEFINITIONS.filter(activity => activity.enabled);
}

// Krijg activiteiten per categorie
export function getActivitiesByCategory(category: ActivityDefinition['category']): ActivityDefinition[] {
  return ACTIVITY_DEFINITIONS.filter(activity => 
    activity.enabled && activity.category === category
  );
}

// Krijg een specifieke activiteit
export function getActivityById(id: string): ActivityDefinition | undefined {
  return ACTIVITY_DEFINITIONS.find(activity => activity.id === id);
}

// Krijg alle unieke categorieën
export function getActivityCategories(): ActivityDefinition['category'][] {
  const categories = new Set(ACTIVITY_DEFINITIONS.map(activity => activity.category));
  return Array.from(categories);
}

// Statistieken
export function getActivityStats() {
  const total = getAllActivities().length;
  const byCategory = getActivityCategories().reduce((acc, category) => {
    acc[category] = getActivitiesByCategory(category).length;
    return acc;
  }, {} as Record<string, number>);
  
  return {
    total,
    byCategory
  };
}

/**
 * HELPER VOOR AI PROMPT GENERATIE
 */
export function generateActivityPrompt(activityId: string, content: string): string {
  const activity = getActivityById(activityId);
  if (!activity?.aiPromptTemplate) {
    return `Genereer content voor ${activity?.name || activityId} gebaseerd op: ${content}`;
  }
  
  return activity.aiPromptTemplate.replace('{content}', content);
} 