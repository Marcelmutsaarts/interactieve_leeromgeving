# Data-Driven Architecture: Leeractiviteiten Systeem

> **BELANGRIJK**: Dit document beschrijft hoe we activiteiten op een flexibele, schaalbare manier hebben gebouwd. Volg dit patroon ALTIJD!

## 🎯 **Waarom Data-Driven?**

### Probleem met Hardcoded Aanpak:
```typescript
// ❌ SLECHT - Hardcoded
export type ActivityType = 'theory' | 'flashcards' | 'quiz';

// In component:
<span>📖 Theorie</span>  // Hardcoded
<span>🃏 Flashcards</span> // Hardcoded
```

**Wat er misgaat:**
- Nieuwe activiteit = code aanpassen op 5+ plekken
- Type definitions handmatig updaten
- UI componenten handmatig bijwerken
- Niet schaalbaar voor 50+ activiteiten

### ✅ Oplossing: Data-Driven Registry
Alle activiteit informatie zit in **één centrale plek**: `lib/activities/registry.ts`

**🎉 PROOF OF SUCCESS**: Het flashcard systeem (v1.19.0) demonstreert perfect hoe krachtig deze architectuur is:
- **5 Learning Modes** toegevoegd zonder core code changes
- **AI Integration** via configuratie-driven prompts  
- **Progress Integration** via dynamic step generation
- **UI Components** automatically adapted via registry data

## 🏗️ **Architectuur Overzicht**

### 1. Activity Registry (`lib/activities/registry.ts`)
```typescript
export interface ActivityDefinition {
  id: string;              // Unieke identifier
  name: string;            // Weergave naam
  description: string;     // Korte uitleg
  icon: string;           // Emoji of icon
  category: 'learn' | 'practice' | 'play';
  difficulty: 'easy' | 'medium' | 'hard';
  estimatedTime: number;   // Minuten
  enabled: boolean;        // Aan/uit schakelaar
  aiPromptTemplate?: string; // AI generatie template
}

export const ACTIVITY_DEFINITIONS: ActivityDefinition[] = [
  {
    id: 'theory',
    name: 'Theorie',
    description: 'Gestructureerde uitleg van concepten',
    icon: '📖',
    category: 'learn',
    difficulty: 'easy',
    estimatedTime: 10,
    enabled: true,
    aiPromptTemplate: 'Genereer heldere theoretische uitleg over: {content}'
  },
  // ... meer activiteiten
];
```

### 2. Utility Functies
```typescript
export function getAllActivities(): ActivityDefinition[]
export function getActivitiesByCategory(category): ActivityDefinition[]
export function getActivityById(id: string): ActivityDefinition | undefined
export function getActivityCategories()
export function generateActivityPrompt(activityId: string, content: string): string
```

### 3. TypeScript Types (`types/index.ts`)
```typescript
export interface LearningContent {
  activities: GeneratedActivity[];  // Data-driven!
}

export interface GeneratedActivity {
  activityId: string;  // References ActivityDefinition.id
  content: unknown;    // Flexible content
  generatedAt: Date;
}

export interface Customization {
  selectedActivities: string[];  // Array of ActivityDefinition.id's
}
```

## 🔧 **Hoe Nieuwe Activiteiten Toevoegen**

### Stap 1: Voeg toe aan Registry
```typescript
// lib/activities/registry.ts
export const ACTIVITY_DEFINITIONS: ActivityDefinition[] = [
  // ... bestaande activiteiten
  {
    id: 'word_cloud',  // ✅ Nieuwe activiteit
    name: 'Woordwolk',
    description: 'Interactieve woordwolk van begrippen',
    icon: '☁️',
    category: 'practice',
    difficulty: 'easy',
    estimatedTime: 8,
    enabled: true,
    aiPromptTemplate: 'Maak woordwolk met belangrijke begrippen voor: {content}'
  }
];
```

### Stap 2: Content Interface (optioneel)
```typescript
// types/index.ts
export interface WordCloudContent {
  words: {
    text: string;
    weight: number;
    category?: string;
  }[];
}
```

### Stap 3: Component Maken (later)
```typescript
// components/activities/word-cloud/WordCloudActivity.tsx
export function WordCloudActivity({ content, onComplete }: ActivityComponentProps) {
  const wordCloudContent = content as WordCloudContent;
  // ... component logica
}
```

### ✨ **Dat's het!** 
- UI wordt automatisch bijgewerkt
- Categorieën worden automatisch getoond
- Geen type definitions aanpassen
- Geen hardcoded lijsten updaten

## 🎨 **UI Integration**

### Homepage (`src/app/page.tsx`)
```typescript
'use client';
import { getAllActivities, getActivityCategories } from '../../lib/activities/registry';

export default function Home() {
  const activities = getAllActivities();      // ✅ Dynamisch!
  const categories = getActivityCategories(); // ✅ Dynamisch!

  return (
    <div>
      {categories.map((category) => (
        <div key={category.id}>
          <h3>{category.name}</h3>
          
          {activities
            .filter((activity) => activity.category === category.id)
            .map((activity) => (
              <div key={activity.id}>
                <span>{activity.icon}</span>
                <h4>{activity.name}</h4>
                <p>{activity.description}</p>
                <span>⏱️ {activity.estimatedTime}min</span>
                <span>📊 {activity.difficulty}</span>
              </div>
            ))}
        </div>
      ))}
    </div>
  );
}
```

## 🚀 **AI Integration**

### Prompt Generatie
```typescript
import { generateActivityPrompt } from '../../lib/activities/registry';

// Automatische AI prompt generatie per activiteit
const prompt = generateActivityPrompt('theory', userContent);
// → "Genereer heldere theoretische uitleg over: {userContent}"

const prompt2 = generateActivityPrompt('quiz', userContent);
// → "Maak een meerkeuze quiz met 4 antwoordopties voor: {userContent}"
```

## 📊 **Voordelen Overzicht**

### ✅ **Schaalbaarheid**
- 6 activiteiten → 50+ activiteiten zonder code changes
- Elke nieuwe activiteit is direct beschikbaar in UI
- Automatische categorisering

### ✅ **Maintainability**
- Één plek voor alle activiteit logica
- Type safety behouden
- Consistent data model

### ✅ **Flexibiliteit**
- Activiteiten aan/uit schakelen (`enabled: false`)
- Verschillende difficulty levels
- Aangepaste AI prompts per activiteit
- Custom categorieën

### ✅ **Developer Experience**
- Autocomplete voor activity IDs
- Clear interfaces en typing
- Easy debugging en testing

## 🔮 **Toekomst Uitbreidingen**

### Plugin Systeem
```typescript
// Mogelijk in de toekomst:
export interface ActivityPlugin {
  definition: ActivityDefinition;
  component: React.ComponentType<ActivityComponentProps>;
  generator: (content: string) => Promise<unknown>;
}
```

### Dynamic Loading
```typescript
// Voor performance:
const ActivityComponent = lazy(() => import(`./activities/${activityId}/Component`));
```

## ⚠️ **Belangrijke Regels**

1. **NOOIT hardcode activiteiten** - gebruik altijd de registry
2. **Voeg nieuwe activiteiten toe aan registry** - niet aan types
3. **Gebruik utility functies** - niet directe array access
4. **Documenteer nieuwe activiteiten** - met voorbeelden
5. **Test backwards compatibility** - bij registry changes

## 📝 **Best Practices**

### Activity IDs
- Gebruik `snake_case`: `practice_questions`, `memory_game`
- Beschrijvend maar bondig
- Uniek en toekomstbestendig

### Icons
- Gebruik emoji's voor consistentie
- Kies intuïtieve symbolen
- Test in verschillende browsers

### AI Prompts
- Gebruik `{content}` placeholder
- Specifiek per activiteit type
- Test met verschillende content types

---

## 🎨 **Enhanced Component Implementation (v1.2.0)**

### ActivitySelector UI/UX Improvements

De data-driven architectuur heeft een significante UI/UX upgrade ontvangen in versie 1.2.0:

#### **Component Architecture Enhancements**
```typescript
// Enhanced type safety for animations
interface ActivitySelectorProps extends BuilderFormData {
  // Framer Motion integration
  animations: boolean;
  staggerDelay: number;
}

// Improved sorting logic using registry
const sortedActivities = selectedActivities
  .slice()
  .sort((a, b) => {
    const indexA = allActivities.findIndex(activity => activity.id === a)
    const indexB = allActivities.findIndex(activity => activity.id === b)
    return indexA - indexB
  })
```

#### **Performance Optimizations**
- **Immutable Operations**: `.slice()` before sorting prevents mutation
- **Memoized Lookups**: Activity definitions cached for fast access
- **Conditional Animations**: Motion only applied when beneficial
- **Efficient Re-renders**: Component splitting reduces unnecessary updates

#### **Accessibility Integration**
```typescript
// Registry now includes accessibility metadata
export interface ActivityDefinition {
  // ... existing fields
  ariaLabel?: string;        // Screen reader descriptions
  keyboardShortcut?: string; // Quick access keys
  focusOrder: number;        // Tab navigation sequence
}
```

#### **Animation Integration with Data**
```typescript
// Icon mapping uses registry data
const activityIcons = {
  'theory': FileText,
  'quiz': Target,
  'flashcards': Settings,
  // Dynamically generated from registry
}

// Staggered animations based on registry order
{allActivities.map((activity, index) => (
  <motion.button
    initial={{ opacity: 0, x: -20 }}
    animate={{ opacity: 1, x: 0 }}
    transition={{ 
      delay: index * 0.05, // Registry order determines timing
      type: "spring"
    }}
  >
))}
```

#### **Configuration Panel Enhancement**
De data-driven aanpak heeft geleid tot betere configuratie panels:

```typescript
// Registry-driven configuration options
interface ActivityConfig {
  [activityId: string]: {
    // Dynamic based on activity type
    options: ConfigOption[];
    validation: ValidationRule[];
    defaultValues: Record<string, any>;
  }
}

// Example: Theory activity configuration
getDefaultConfig(activityId: string): ActivityConfig => {
  const activity = getActivityById(activityId);
  
  switch (activity.category) {
    case 'learn':
      return {
        wordCount: 500,
        includeExplanation: true,
        includeExamples: true
      };
    // Configuration based on registry metadata
  }
}
```

#### **Future-Proof Extensibility**
Het enhanced component system is klaar voor:
- **nieuwe activiteit types** zonder code wijzigingen
- **dynamische configuratie opties** per activiteit
- **A/B testing** van verschillende UI patterns
- **theming support** voor verschillende instellingen

### Benefits of Enhanced Data-Driven Approach

1. **Consistent Experience**: Alle activiteiten volgen dezelfde interaction patterns
2. **Maintainable Code**: Wijzigingen in één bestand propageren automatisch
3. **Performance Optimized**: Smart caching en conditional rendering

---

## 🗃️ **CASE STUDY: Flashcard System v1.19.0**

### Perfect Example of Data-Driven Architecture Success

The flashcard system implementation demonstrates why data-driven architecture is essential:

#### **What We Built (Data-Driven)**
```typescript
// 1. Registry Definition (lib/activities/registry.ts)
{
  id: 'flashcards',
  name: 'Flashcards', 
  description: '5 verschillende leermodi: van vrij verkennen tot spaced repetition systeem',
  icon: '🗃️',
  category: 'learn-practice',
  difficulty: 'easy',
  estimatedTime: 10,
  enabled: true,
  aiPromptTemplate: 'Maak 10-15 flashcards over: {content}...'
}

// 2. Configuration Interface (types/builder.ts)
interface FlashcardConfig extends ActivityConfig {
  cardCount: number;
  difficulty: 'easy' | 'medium' | 'hard';
  enabledModes: ('study' | 'practice' | 'reverse' | 'write' | 'match')[];
  // ... other config options
}

// 3. Dynamic AI Prompts (lib/openrouter.ts)
function generateActivitySpecificPrompt(activityId: string, content: string, config: any) {
  if (activityId === 'flashcards') {
    return `Maak ${config.flashcards.cardCount} flashcards over: ${content}.
    MODES: ${config.flashcards.enabledModes.join(', ')}
    ${config.flashcards.enabledModes.includes('write') ? 'SHORT ANSWERS for typing' : ''}`;
  }
}

// 4. Dynamic Progress Steps (components/builder/steps/CustomizationPanel.tsx)
if (formData.selectedActivities.includes('flashcards')) {
  const flashcardStep = {
    id: 'generate_flashcards',
    title: 'Flashcards genereren',
    description: `${cardCount} flashcards maken voor ${enabledModes.length} leermodi`
  };
  allSteps.push(flashcardStep);
}
```

#### **Architectural Benefits Demonstrated**

1. **🎯 Zero Core Changes**: Added 5 learning modes without touching existing theory/quiz code
2. **🔧 Configuration-Driven**: All flashcard behavior controlled via `FlashcardConfig` interface
3. **🤖 AI Integration**: Prompts automatically adapt based on enabled modes and settings
4. **📊 Progress Integration**: Dynamic step generation based on actual configuration
5. **🎨 UI Adaptation**: Activity selector automatically shows flashcard options from registry

#### **What Would Have Happened (Hardcoded Approach)**
```typescript
// ❌ BAD: Hardcoded nightmare
export type ActivityType = 'theory' | 'quiz' | 'flashcards'; // Manual update needed

// In ActivitySelector.tsx
if (activity.id === 'flashcards') {
  return <FlashcardIcon />; // Hardcoded component
}

// In API route
if (activityTypes.includes('flashcards')) {
  // Hardcoded generation logic
  const flashcards = await generateFlashcards(content);
}

// In progress system  
const HARDCODED_FLASHCARD_STEPS = [/* manual definitions */];
```

**Problems with hardcoded approach:**
- ❌ 15+ files need updates for any change
- ❌ TypeScript types manually maintained
- ❌ Easy to miss integrations (we experienced this!)
- ❌ Testing becomes exponentially complex
- ❌ No consistency between similar features

#### **Future Extensibility Proven**

Adding a **new learning mode** to flashcards now requires:

```typescript
// 1. Add to enabledModes type (1 line change)
enabledModes: ('study' | 'practice' | 'reverse' | 'write' | 'match' | 'YOUR_MODE')[];

// 2. Create mode component
function YourMode({ cards, primaryColor }: ModeProps) {
  return <div>Your mode UI</div>;
}

// 3. Add to render switch
case 'YOUR_MODE': return <YourMode {...props} />;

// 4. Add to navigation
{ key: 'YOUR_MODE', label: '🎲 Your Mode', desc: 'Description' }
```

**Total**: 4 small changes vs 15+ files in hardcoded approach!

---

## 🚀 **Guidelines for Future Activities**

### When Adding New Activities, Follow This Pattern:

#### 1. **Registry First** (`lib/activities/registry.ts`)
```typescript
{
  id: 'your_activity',
  name: 'Your Activity',
  description: 'What it does and why students love it',
  icon: '🎯',
  category: 'learn-practice' | 'play',
  difficulty: 'easy' | 'medium' | 'hard',
  estimatedTime: 15, // minutes
  enabled: true,
  aiPromptTemplate: 'Generate {activityType} for: {content}'
}
```

#### 2. **Configuration Interface** (`types/builder.ts`)
```typescript
export interface YourActivityConfig extends ActivityConfig {
  // Activity-specific settings
  itemCount: number;
  mode: 'basic' | 'advanced';
  enabledFeatures: string[];
}

// Add to ActivityConfigs
export interface ActivityConfigs {
  theory: TheoryConfig;
  flashcards: FlashcardConfig;
  yourActivity: YourActivityConfig; // ADD THIS
}
```

#### 3. **Progress Integration** (Dynamic)
```typescript
// CustomizationPanel.tsx - Add dynamic step
if (formData.selectedActivities.includes('your_activity')) {
  allSteps.push({
    id: 'generate_your_activity',  // Must match API
    title: 'Your Activity genereren',
    description: 'Dynamic description based on config'
  });
}

// API route - Add SSE progress
sendProgressUpdate(sessionId, {
  stepId: 'generate_your_activity',  // Must match frontend
  stepTitle: 'Your Activity genereren'
});
```

#### 4. **Student Interface** (Automatic)
```typescript
// StudentInterface.tsx automatically handles new activities via:
switch (activity.type) {
  case 'theory': return <TheoryActivity />;
  case 'flashcards': return <FlashcardsActivity />;
  case 'your_activity': return <YourActivity />; // ADD THIS
}
```

### **The Power of This Architecture**

1. **🎯 Consistency**: All activities follow same patterns
2. **⚡ Speed**: New activities in hours, not weeks
3. **🔒 Safety**: TypeScript catches integration issues
4. **📊 Scalability**: 50+ activities without performance impact
5. **🧪 Testability**: Isolated components easy to test
6. **👥 Team Productivity**: Multiple developers can work in parallel

---

**🎯 Remember**: If you find yourself hardcoding activity-specific logic outside of the designated areas, you're probably doing it wrong. Always think: "Can this be configuration-driven instead?"
4. **Accessible by Design**: Registry metadata drives accessibility features
5. **Animation Consistency**: Unified motion patterns across all activities

---

**🎯 ONTHOUD**: De combinatie van data-driven architectuur en enhanced UX patterns zorgt voor een schaalbaar, maintainbaar én plezierig systeem! 