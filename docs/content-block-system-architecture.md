# Content Block System Architecture

## 🎯 **Overzicht**

Het Content Block System is een revolutionaire architectuur die het mogelijk maakt om modulaire, configureerbare leeractiviteiten te genereren. In plaats van een statische "theorie" activiteit, kunnen docenten nu specifieke content blocks selecteren en configureren voor een gepersonaliseerde leerervaring.

## 🏗️ **Architectuur Overzicht**

### **Core Componenten**

```mermaid
graph TD
    A[Teacher Input] --> B[ActivitySelector]
    B --> C[TheoryConfigPanel]
    C --> D[BuilderFormData]
    D --> E[API Generate]
    E --> F[OpenRouter Theory Service]
    F --> G[Theory Prompt Assembly]
    G --> H[AI Generation]
    H --> I[Content Block Parsing]
    I --> J[Database Storage]
    J --> K[Student Interface]
    K --> L[TheoryContentRenderer]
```

### **Key Features**
- 6 verschillende content block types voor theorie
- Modulaire AI prompt systeem met dynamic assembly
- Real-time configuratie met preview integration
- Backwards compatible met legacy systeem
- Foundation voor toekomstige activiteiten (quiz, flashcards, etc.)

## 📊 **Data Flow Architecture**

### **1. Builder Form State**

```typescript
interface BuilderFormData {
  // Enhanced with content block support
  selectedActivities: ActivityType[]
  activityConfigs: {
    [activityType: string]: ActivityConfig
  }
  
  // Legacy fields (backwards compatibility)
  sourceContent: string
  customization: CustomizationConfig
}

interface TheoryConfig extends ActivityConfig {
  selectedContentBlocks: ContentBlockType[]
  settings: TheorySettings
}

interface TheorySettings {
  detailLevel: 1 | 2 | 3 | 4 | 5
  numberOfExamples: number
  exampleContext?: string
}
```

### **2. API Request Structure**

```typescript
// NEW Request Format (v1.7.0+)
{
  sourceContent: string
  selectedActivities: ['theory']
  activityConfigs: {
    theory: {
      selectedContentBlocks: ['kernconcept', 'sleutelbegrippen', 'praktijkvoorbeeld'],
      settings: { detailLevel: 3, numberOfExamples: 2 }
    }
  }
  customization: CustomizationConfig
}

// LEGACY Format (backwards compatibility)
{
  content: string
  activityTypes: ['theory']
  teacherName: string
  // ... other legacy fields
}
```

### **3. Content Block Processing**

```typescript
// Content Block Types
type ContentBlockType = 
  | 'kernconcept'           // Core concept explanation
  | 'sleutelbegrippen'      // Key terms with definitions  
  | 'praktijkvoorbeeld'     // Practical examples
  | 'uitgewerkt-voorbeeld'  // Step-by-step worked examples
  | 'analogie'              // Analogies and metaphors
  | 'misvattingen'          // Common misconceptions

// Generated Content Structure
interface GeneratedContentBlock {
  type: ContentBlockType
  content: string | object
  metadata: {
    tokens: number
    generatedAt: string
    aiModel: string
  }
}
```

## 🤖 **AI Integration Architecture**

### **Prompt Assembly System**

Het systeem gebruikt een modulaire benadering voor prompt assembly:

```typescript
// Base Prompt Template (per content block)
const CONTENT_BLOCK_PROMPTS: Record<ContentBlockType, string> = {
  'kernconcept': `
    # ROL & CONTEXT
    Jij bent een expert-didacticus...
    
    # INPUT
    - Onderwerp: "{topic}"
    - Brontekst: "{source_text}"
    - Configuratie: "{config_instructions}"
    
    # TAAK
    Analyseer de brontekst en schrijf een heldere uitleg...
    
    # OUTPUT INSTRUCTIES
    - Produceer als platte tekst met markdown
    - Pas toon aan volgens configuratie
  `
}

// Configuration Fragments
function getDetailLevelFragment(level: number): string {
  const levels = {
    1: "Gebruik zeer eenvoudige taal, korte zinnen...",
    2: "Gebruik toegankelijke taal met wat meer detail...",
    3: "Gebruik normale complexiteit met technische termen...",
    4: "Gebruik geavanceerde taal met diepgaande uitleg...",
    5: "Gebruik expert-niveau taal met complete details..."
  }
  return levels[level]
}

// Dynamic Assembly
function assembleTheoryPrompt(
  blockType: ContentBlockType,
  topic: string,
  sourceText: string,
  settings: TheorySettings
): string {
  const basePrompt = CONTENT_BLOCK_PROMPTS[blockType]
  const configInstructions = [
    getDetailLevelFragment(settings.detailLevel),
    getExampleContextFragment(settings.exampleContext)
  ].join(' ')
  
  return basePrompt
    .replace('{topic}', topic)
    .replace('{source_text}', sourceText)  
    .replace('{config_instructions}', configInstructions)
}
```

### **AI Service Architecture**

```typescript
// Dedicated Theory Service
class OpenRouterTheoryService {
  async generateContentBlocks(request: TheoryGenerationRequest): Promise<TheoryContent> {
    const results = []
    
    for (const blockType of request.selectedContentBlocks) {
      try {
        // 1. Assemble dynamic prompt
        const prompt = assembleTheoryPrompt(blockType, request.topic, request.sourceContent, request.settings)
        
        // 2. Validate prompt (no missing placeholders)
        const validation = validatePromptAssembly(prompt)
        if (!validation.isValid) {
          throw new Error(`Prompt assembly failed: ${validation.missingPlaceholders}`)
        }
        
        // 3. Generate with AI
        const response = await this.openrouter.chat.completions.create({
          model: "google/gemini-2.0-flash-001",
          messages: [
            { role: 'system', content: 'Expert AI assistant...' },
            { role: 'user', content: prompt }
          ]
        })
        
        // 4. Parse response based on block type
        const parsedContent = parseContentBlock(blockType, response.choices[0].message.content)
        
        results.push({
          type: blockType,
          content: parsedContent,
          metadata: {
            tokens: response.usage?.total_tokens || 0,
            generatedAt: new Date().toISOString(),
            aiModel: "google/gemini-2.0-flash-001"
          }
        })
        
      } catch (error) {
        console.error(`Failed to generate ${blockType}:`, error)
        // Continue with other blocks
      }
    }
    
    return { blocks: results }
  }
}
```

## 🎨 **Frontend Component Architecture**

### **TheoryConfigPanel Component**

```typescript
export default function TheoryConfigPanel({ 
  config, 
  onChange 
}: TheoryConfigPanelProps) {
  const [selectedBlocks, setSelectedBlocks] = useState<ContentBlockType[]>(
    config?.selectedContentBlocks || []
  )
  
  const [settings, setSettings] = useState<TheorySettings>(
    config?.settings || { detailLevel: 3, numberOfExamples: 2 }
  )
  
  // Sync with parent component
  useEffect(() => {
    onChange({
      selectedContentBlocks: selectedBlocks,
      settings: settings
    })
  }, [selectedBlocks, settings, onChange])
  
  return (
    <div className="space-y-6">
      {/* Content Block Selection */}
      <ContentBlockSelector 
        selectedBlocks={selectedBlocks}
        onToggleBlock={handleToggleBlock}
      />
      
      {/* Settings Panel */}
      <SettingsPanel
        settings={settings}
        onSettingsChange={setSettings}
      />
    </div>
  )
}
```

### **TheoryContentRenderer Component**

```typescript
export default function TheoryContentRenderer({ content }: { content: TheoryContent }) {
  // Detect content format
  const isContentBlocks = content.blocks && Array.isArray(content.blocks)
  
  if (!isContentBlocks) {
    // Legacy content rendering
    return <LegacyTheoryRenderer content={content} />
  }
  
  return (
    <div className="space-y-8">
      {content.blocks.map((block, index) => (
        <ContentBlockRenderer 
          key={`${block.type}-${index}`}
          block={block}
        />
      ))}
    </div>
  )
}

function ContentBlockRenderer({ block }: { block: GeneratedContentBlock }) {
  const config = getContentBlockConfig(block.type)
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={`p-6 rounded-xl ${config.bgColor} ${config.borderColor}`}
    >
      <div className="flex items-center gap-3 mb-4">
        <config.icon className={`w-6 h-6 ${config.iconColor}`} />
        <h3 className="text-xl font-semibold">{config.title}</h3>
      </div>
      
      <div className="prose prose-lg max-w-none">
        {renderBlockContent(block)}
      </div>
    </motion.div>
  )
}
```

## 📊 **Database Schema**

### **Enhanced Content Storage**

```sql
-- Existing learning_environments table enhanced
ALTER TABLE learning_environments 
ADD COLUMN content JSONB;

-- Enhanced content structure
{
  "version": "1.7.0",
  "type": "enhanced",
  "activities": [
    {
      "id": "activity-1", 
      "type": "theory",
      "title": "...",
      "content": {
        "blocks": [
          {
            "type": "kernconcept",
            "content": "...",
            "metadata": {
              "tokens": 500,
              "generatedAt": "2025-01-24T...",
              "aiModel": "google/gemini-2.0-flash-001"
            }
          }
        ]
      }
    }
  ]
}

-- Migration script maintains backwards compatibility
-- Both 'activities' (legacy) and 'content' (enhanced) columns are populated
```

## 🔄 **State Management**

### **React State Flow**

```typescript
// Builder Page (Root State)
const [formData, setFormData] = useState<BuilderFormData>({
  selectedActivities: [],
  activityConfigs: {},
  // ... other fields
})

// ActivitySelector updates both selected activities and configs
function ActivitySelector({ formData, onChange }) {
  const handleActivityToggle = (activityType: ActivityType, isSelected: boolean) => {
    if (isSelected) {
      // Add activity and initialize config
      onChange({
        ...formData,
        selectedActivities: [...formData.selectedActivities, activityType],
        activityConfigs: {
          ...formData.activityConfigs,
          [activityType]: getDefaultConfig(activityType)
        }
      })
    } else {
      // Remove activity and config
      const newSelectedActivities = formData.selectedActivities.filter(a => a !== activityType)
      const newActivityConfigs = { ...formData.activityConfigs }
      delete newActivityConfigs[activityType]
      
      onChange({
        ...formData,
        selectedActivities: newSelectedActivities,
        activityConfigs: newActivityConfigs
      })
    }
  }
}

// TheoryConfigPanel updates specific activity config
function TheoryConfigPanel({ config, onChange }) {
  const handleConfigChange = (newConfig: TheoryConfig) => {
    onChange(newConfig) // Updates formData.activityConfigs.theory
  }
}
```

## 🧪 **Testing & Debugging**

### **Debug Logging System**

```typescript
// API Request Debug
console.log('🔍 FULL REQUEST BODY DEBUG:', {
  hasSelectedActivities: !!body.selectedActivities,
  hasActivityConfigs: !!body.activityConfigs,
  selectedActivities: body.selectedActivities,
  activityConfigKeys: Object.keys(body.activityConfigs || {})
})

// Content Generation Debug  
console.log('🎯 Starting theory contentblok generation...', {
  topic: extractedTopic,
  selectedBlocks: selectedContentBlocks.length,
  detailLevel: settings.detailLevel
})

// Success Metrics
console.log('🎉 Theory generation completed:', {
  totalBlocks: results.length,
  successfulBlocks: results.filter(r => r.content).length,
  totalTokens: results.reduce((sum, r) => sum + r.metadata.tokens, 0),
  duration: `${Date.now() - startTime}ms`
})
```

### **Validation System**

```typescript
// Prompt Validation
function validatePromptAssembly(prompt: string): ValidationResult {
  const placeholderPattern = /\{([^}]+)\}/g
  const missingPlaceholders = prompt.match(placeholderPattern) || []
  
  return {
    isValid: missingPlaceholders.length === 0,
    missingPlaceholders
  }
}

// Content Block Validation
function validateContentBlock(block: GeneratedContentBlock): boolean {
  return !!(
    block.type &&
    block.content &&
    block.metadata?.tokens &&
    block.metadata?.generatedAt
  )
}
```

## 🚀 **Performance Optimizations**

### **Token Management**

```typescript
// Real-time token estimation
function estimatePromptTokens(prompt: string): number {
  // ~4 characters per token for Dutch text
  return Math.ceil(prompt.length / 4)
}

// Cost calculation per content block
const estimatedCosts = selectedBlocks.map(blockType => {
  const prompt = assembleTheoryPrompt(blockType, topic, sourceContent, settings)
  const inputTokens = estimatePromptTokens(prompt)
  const estimatedOutputTokens = getEstimatedOutputTokens(blockType)
  
  return {
    blockType,
    inputTokens,
    outputTokens: estimatedOutputTokens,
    totalCost: calculateCost(inputTokens, estimatedOutputTokens)
  }
})
```

### **Parallel Generation**

```typescript
// Generate content blocks in parallel for better performance
async function generateTheoryContentBlocks(request: TheoryGenerationRequest): Promise<TheoryContent> {
  const generationPromises = request.selectedContentBlocks.map(blockType =>
    generateSingleContentBlock(blockType, request.topic, request.sourceContent, request.settings)
  )
  
  const results = await Promise.allSettled(generationPromises)
  
  return {
    blocks: results
      .filter(result => result.status === 'fulfilled')
      .map(result => result.value)
  }
}
```

## 🔮 **Future Extensions**

### **Foundation voor Andere Activiteiten**

Het systeem is ontworpen om eenvoudig uitgebreid te worden naar andere activiteit types:

```typescript
// Quiz Content Blocks (future)
type QuizContentBlockType = 
  | 'multiple-choice'
  | 'true-false' 
  | 'open-questions'
  | 'matching'
  | 'fill-in-blanks'

// Flashcard Content Blocks (future)
type FlashcardContentBlockType =
  | 'definition-cards'
  | 'example-cards'
  | 'process-cards'
  | 'comparison-cards'

// Extension Template
interface QuizConfig extends ActivityConfig {
  selectedContentBlocks: QuizContentBlockType[]
  settings: QuizSettings
}

const QUIZ_PROMPTS: Record<QuizContentBlockType, string> = {
  'multiple-choice': `Generate multiple choice questions...`,
  // ... other quiz prompts
}
```

### **Planned Enhancements**

1. **Batch Generation**: Generate multiple content blocks in single AI call
2. **Template System**: Pre-defined content block combinations voor common scenarios  
3. **AI Model Selection**: Teacher can choose different AI models per content block
4. **Content Block Dependencies**: Automatic inclusion of prerequisite blocks
5. **Export System**: Export generated content blocks as reusable templates
6. **Analytics Dashboard**: Track content block usage and effectiveness
7. **Collaborative Features**: Share content block configurations between teachers

---

## 📚 **Implementation Examples**

Zie [Implementation Guide](./content-block-implementation-guide.md) voor gedetailleerde instructies over het uitbreiden van het systeem naar andere activiteit types. 