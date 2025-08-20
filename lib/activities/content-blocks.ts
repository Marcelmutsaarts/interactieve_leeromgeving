/**
 * Content Blocks Registry - Theorie Contentblokken Systeem
 * 
 * Dit systeem definieert alle beschikbare contentblokken voor theorie activiteiten
 * en hun configuratie, prompts en metadata.
 */

import type { 
  ContentBlockType, 
  ContentBlockDefinition,
  TheorySettings,
  AutomaticCounts
} from '../../types/builder';

/**
 * CONTENTBLOK DEFINITIES
 * Deze 6 blokken implementeren het systeem zoals gespecificeerd in de requirements
 */
export const CONTENT_BLOCK_DEFINITIONS: ContentBlockDefinition[] = [
  // FOUNDATION BLOCKS - Basis kennis opbouw
  {
    id: 'kernconcept',
    name: 'Kernconcept & Uitleg',
    description: 'De ruggengraat van de les - heldere, fundamentele uitleg van het onderwerp',
    icon: '🎯',
    category: 'foundation',
    complexity: 'basic',
    estimatedTokens: 800,
    requiresExamples: false,
    requiresContext: false
  },
  {
    id: 'sleutelbegrippen',
    name: 'Sleutelbegrippen & Definities',
    description: 'Belangrijkste terminologie voor een duidelijke begrippenlijst',
    icon: '📖',
    category: 'foundation', 
    complexity: 'basic',
    estimatedTokens: 400,
    requiresExamples: false,
    requiresContext: false
  },

  // APPLICATION BLOCKS - Toepassing in de praktijk
  {
    id: 'praktijkvoorbeeld',
    name: 'Praktijkvoorbeeld',
    description: 'Verbind abstracte theorie met herkenbare, concrete situaties uit de praktijk',
    icon: '🌍',
    category: 'application',
    complexity: 'intermediate',
    estimatedTokens: 600,
    requiresExamples: true,   // Gebruikt numberOfExamples
    requiresContext: true     // Gebruikt exampleContext
  },
  {
    id: 'uitgewerkt-voorbeeld',
    name: 'Uitgewerkte Oefenopgave', 
    description: 'Stap-voor-stap uitgewerkte oefenopgave die studenten kunnen volgen en leren',
    icon: '🔧',
    category: 'application',
    complexity: 'advanced',
    estimatedTokens: 1000,
    requiresExamples: true,   // Gebruikt numberOfExamples
    requiresContext: true     // Gebruikt exampleContext
  },

  // SYNTHESIS BLOCKS - Begrip verdiepen en verbinden
  {
    id: 'analogie',
    name: 'Analogie',
    description: 'Vergelijkingen en metaforen om moeilijke concepten begrijpelijk te maken',
    icon: '🔗',
    category: 'synthesis',
    complexity: 'intermediate',
    estimatedTokens: 500,
    requiresExamples: false,
    requiresContext: false
  },
  {
    id: 'misvattingen',
    name: 'Misvattingen & Samenvatting',
    description: 'Veelgemaakte fouten corrigeren en kernpunten samenvatten',
    icon: '✅',
    category: 'synthesis',
    complexity: 'advanced',
    estimatedTokens: 700,
    requiresExamples: false,
    requiresContext: false
  }
];

/**
 * UTILITY FUNCTIES
 */

// Krijg alle beschikbare contentblokken
export function getAllContentBlocks(): ContentBlockDefinition[] {
  return CONTENT_BLOCK_DEFINITIONS;
}

// Krijg contentblokken per categorie
export function getContentBlocksByCategory(category: ContentBlockDefinition['category']): ContentBlockDefinition[] {
  return CONTENT_BLOCK_DEFINITIONS.filter(block => block.category === category);
}

// Krijg een specifiek contentblok
export function getContentBlockById(id: ContentBlockType): ContentBlockDefinition | undefined {
  return CONTENT_BLOCK_DEFINITIONS.find(block => block.id === id);
}

// Krijg alle unieke categorieën
export function getContentBlockCategories(): ContentBlockDefinition['category'][] {
  const categories = new Set(CONTENT_BLOCK_DEFINITIONS.map(block => block.category));
  return Array.from(categories);
}

// Bereken geschatte token kosten voor geselecteerde blokken
export function calculateEstimatedTokens(selectedBlocks: ContentBlockType[], settings: TheorySettings): number {
  let total = 0;
  
  selectedBlocks.forEach(blockId => {
    const block = getContentBlockById(blockId);
    if (block) {
      let blockTokens = block.estimatedTokens;
      
      // Verhoog kosten op basis van detailLevel
      const detailMultiplier = 0.5 + (settings.detailLevel * 0.25); // 0.75x tot 1.75x
      blockTokens *= detailMultiplier;
      
      // Extra kosten voor blokken die voorbeelden gebruiken
      if (block.requiresExamples && settings.numberOfExamples > 1) {
        blockTokens *= settings.numberOfExamples;
      }
      
      total += Math.round(blockTokens);
    }
  });
  
  return total;
}

// Aanbevolen contentblok combinaties voor verschillende doelen
export const RECOMMENDED_COMBINATIONS = {
  beginner: {
    name: 'Beginner (Basis begrip)',
    description: 'Ideaal voor nieuwe concepten en basis uitleg',
    blocks: ['kernconcept', 'sleutelbegrippen', 'praktijkvoorbeeld'] as ContentBlockType[],
    estimatedTime: 15,
    difficulty: 'easy' as const
  },
  
  intermediate: {
    name: 'Standaard (Uitgebreid)',
    description: 'Uitgebreide behandeling met voorbeelden en toepassing',
    blocks: ['kernconcept', 'sleutelbegrippen', 'praktijkvoorbeeld', 'uitgewerkt-voorbeeld'] as ContentBlockType[],
    estimatedTime: 25,
    difficulty: 'medium' as const
  },
  
  advanced: {
    name: 'Uitgebreid (Diepgaand)',
    description: 'Volledige behandeling met analogieën en misvattingen',
    blocks: ['kernconcept', 'sleutelbegrippen', 'praktijkvoorbeeld', 'uitgewerkt-voorbeeld', 'analogie', 'misvattingen'] as ContentBlockType[],
    estimatedTime: 35,
    difficulty: 'hard' as const
  },
  
  conceptual: {
    name: 'Conceptueel (Begrip focus)',
    description: 'Focus op diepgaand begrip met analogieën',
    blocks: ['kernconcept', 'analogie', 'praktijkvoorbeeld', 'misvattingen'] as ContentBlockType[],
    estimatedTime: 20,
    difficulty: 'medium' as const
  }
};

/**
 * CONFIGURATIE HELPERS
 */

// Krijg aanbevolen instellingen op basis van geselecteerde blokken
export function getRecommendedSettings(selectedBlocks: ContentBlockType[]): Partial<TheorySettings> {
  const hasExampleBlocks = selectedBlocks.some(blockId => {
    const block = getContentBlockById(blockId);
    return block?.requiresExamples;
  });
  
  const hasContextBlocks = selectedBlocks.some(blockId => {
    const block = getContentBlockById(blockId);
    return block?.requiresContext;
  });
  
  return {
    numberOfExamples: hasExampleBlocks ? 2 : 1,
    detailLevel: selectedBlocks.length <= 2 ? 2 : selectedBlocks.length <= 4 ? 3 : 4,
    exampleContext: hasContextBlocks ? '' : undefined // Empty string prompts user to fill
  };
}

// Valideer contentblok selectie
export function validateContentBlockSelection(selectedBlocks: ContentBlockType[]): {
  isValid: boolean;
  warnings: string[];
  suggestions: string[];
} {
  const warnings: string[] = [];
  const suggestions: string[] = [];
  
  // Minimaal 1 blok vereist
  if (selectedBlocks.length === 0) {
    return {
      isValid: false,
      warnings: ['Selecteer minimaal één contentblok'],
      suggestions: ['Begin met "Kernconcept & Uitleg" voor basis theorie']
    };
  }
  
  // Check of kernconcept geselecteerd is
  if (!selectedBlocks.includes('kernconcept')) {
    warnings.push('Zonder "Kernconcept & Uitleg" mist de basis van de theorie');
    suggestions.push('Voeg "Kernconcept & Uitleg" toe voor een solide fundament');
  }
  
  // Check balans tussen categorieën
  const categories = selectedBlocks.map(blockId => getContentBlockById(blockId)?.category).filter(Boolean);
  const hasFoundation = categories.includes('foundation');
  const hasApplication = categories.includes('application');
  
  if (hasApplication && !hasFoundation) {
    warnings.push('Toepassingsblokken zonder basis kunnen verwarrend zijn');
    suggestions.push('Voeg eerst basis blokken toe zoals "Kernconcept" of "Sleutelbegrippen"');
  }
  
  // Te veel blokken waarschuwing
  if (selectedBlocks.length > 5) {
    warnings.push('Veel contentblokken kunnen de student overweldigen');
    suggestions.push('Overweeg om te focussen op 3-4 kernblokken voor betere leesbaarheid');
  }
  
  return {
    isValid: true,
    warnings,
    suggestions
  };
}

/**
 * STATISTIEKEN EN METADATA
 */
export function getContentBlockStats() {
  const total = CONTENT_BLOCK_DEFINITIONS.length;
  const byCategory = getContentBlockCategories().reduce((acc, category) => {
    acc[category] = getContentBlocksByCategory(category).length;
    return acc;
  }, {} as Record<string, number>);
  
  const totalTokens = CONTENT_BLOCK_DEFINITIONS.reduce((sum, block) => sum + block.estimatedTokens, 0);
  
  return {
    total,
    byCategory,
    averageTokens: Math.round(totalTokens / total),
    totalTokens
  };
}

/**
 * 🎯 AUTOMATIC COUNTS - NIEUWE FUNCTIONALITEIT
 * Berekent automatisch alle content counts op basis van detailniveau
 */

// Krijg automatische waardes voor alle content blokken op basis van detailLevel
export function getAutomaticCounts(detailLevel: 1 | 2 | 3 | 4 | 5): AutomaticCounts {
  switch (detailLevel) {
    case 1:
      return {
        sleutelbegrippen: 6,
        praktijkvoorbeelden: 1,
        uitgewerktVoorbeelden: 1,
        analogieen: 1,
        misvattingen: 1
      };
    case 2:
    case 3:
    case 4:
      return {
        sleutelbegrippen: 7,
        praktijkvoorbeelden: 2,
        uitgewerktVoorbeelden: 2,
        analogieen: 2,
        misvattingen: 2
      };
    case 5:
      return {
        sleutelbegrippen: 10,
        praktijkvoorbeelden: 3,
        uitgewerktVoorbeelden: 3,
        analogieen: 3,
        misvattingen: 3
      };
    default:
      // Fallback voor edge cases
      return {
        sleutelbegrippen: 7,
        praktijkvoorbeelden: 2,
        uitgewerktVoorbeelden: 2,
        analogieen: 2,
        misvattingen: 2
      };
  }
}

// Update de calculateEstimatedTokens functie om de nieuwe automatic counts te gebruiken
export function calculateEstimatedTokensWithAutomaticCounts(selectedBlocks: ContentBlockType[], settings: TheorySettings): number {
  let total = 0;
  const automaticCounts = getAutomaticCounts(settings.detailLevel);
  
  selectedBlocks.forEach(blockId => {
    const block = getContentBlockById(blockId);
    if (block) {
      let blockTokens = block.estimatedTokens;
      
      // Verhoog kosten op basis van detailLevel
      const detailMultiplier = 0.5 + (settings.detailLevel * 0.25); // 0.75x tot 1.75x
      blockTokens *= detailMultiplier;
      
      // Extra kosten voor blokken die voorbeelden gebruiken - gebruik automatic counts
      if (block.requiresExamples) {
        let count = 1;
        switch (blockId) {
          case 'praktijkvoorbeeld':
            count = automaticCounts.praktijkvoorbeelden;
            break;
          case 'uitgewerkt-voorbeeld':
            count = automaticCounts.uitgewerktVoorbeelden;
            break;
          case 'sleutelbegrippen':
            count = automaticCounts.sleutelbegrippen;
            break;
          case 'analogie':
            count = automaticCounts.analogieen;
            break;
          case 'misvattingen':
            count = automaticCounts.misvattingen;
            break;
        }
        if (count > 1) {
          blockTokens *= count;
        }
      }
      
      total += Math.round(blockTokens);
    }
  });
  
  return total;
} 