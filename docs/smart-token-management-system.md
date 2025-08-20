# Smart Token Management System

**Versie:** 1.0.0  
**Datum:** 2025-01-25  
**Status:** ✅ Production Ready

## 🎯 **Overzicht**

Het Smart Token Management System is een geavanceerd kostenbeheer- en kwaliteitsoptimalisatiesysteem voor AI-gegenereerde content. Het systeem voorkomt overconsumptie van AI-tokens terwijl het een premium gebruikerservaring biedt met real-time feedback en intelligente beperkingen.

---

## 🏗️ **Architectuur Overzicht**

### **Core Componenten**

```mermaid
graph TD
    A[User Input] --> B[Token Counter]
    B --> C[Real-time Estimation]
    C --> D[UI Progress Indicator]
    D --> E[Validation System]
    E --> F[Submission Control]
    F --> G[AI Generation]
    
    H[File Upload] --> I[Content Extraction]
    I --> B
    
    J[Manual Text] --> B
```

### **Key Principes**
- **20K Token Limiet**: Realistisch voor kwaliteit en kosten
- **Real-time Feedback**: Live updates tijdens typen en uploaden
- **Source-based Tracking**: Aparte monitoring van text vs file content
- **Progressive Warnings**: Visuele feedback op basis van gebruik
- **Hard Blocking**: Verhindert submission bij overlimit

---

## 📊 **Token Calculation Algorithm**

### **Estimation Formula**
```typescript
// Conservative estimate: 4 characters per token
const estimatedTokens = Math.ceil(normalizedText.length / 4);
```

### **Rationale**
- **Dutch/English Mixed Content**: Gemiddeld 4 karakters per token
- **Conservative Approach**: Voorkomt onverwachte overschrijdingen
- **Real-time Performance**: Snel genoeg voor live updates
- **Accuracy vs Speed**: Balans tussen precisie en gebruikerservaring

### **Content Normalization**
```typescript
const normalizedText = text.trim().replace(/\s+/g, ' ');
```

---

## 🎨 **UI Integration Architecture**

### **Container Integration**
```
📦 Purple "Hoe beter input" Container
  ├── 📝 Original Content (waarschuwing + tekst)
  ├── 🎯 INTEGRATED Token Counter
  │   ├── Progress Slider (purple theme)
  │   ├── Percentage Badge
  │   └── Over-limit Warning
  └── 💡 Tips Section
```

### **Source-based Indicators**
```
📝 Textarea Section
  ├── Label: "Beschrijf wat er geleerd moet worden"
  └── Token Pill: "1,234 tokens" (als content aanwezig)

📁 File Upload Section  
  ├── Header: "Upload je Word of PDF bestand"
  └── Token Pill: "8,765 tokens" (als bestand geüpload)
```

### **Visual States**
```typescript
// Color scheme based on usage percentage
if (percentage < 70) → Purple (normal)
if (percentage >= 70) → Orange (warning)  
if (isOverLimit) → Red (blocking)
```

---

## 🔧 **Technical Implementation**

### **Core Token Counter (`lib/token-counter.ts`)**

```typescript
export const MAX_TOTAL_TOKENS = 20_000;

export function estimateTokenCount(text: string): number {
  if (!text || typeof text !== 'string') return 0;
  
  const normalizedText = text.trim().replace(/\s+/g, ' ');
  const estimatedTokens = Math.ceil(normalizedText.length / 4);
  
  return estimatedTokens;
}

export function calculateTotalTokens(
  manualText?: string, 
  uploadedFileContent?: string
): TokenInfo {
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
```

### **React Integration Pattern**

```typescript
// Real-time token counting with useMemo
const tokenInfo = useMemo(() => {
  return calculateTotalTokens(
    formData.sourceContent || '',
    formData.uploadedFileContent || ''
  );
}, [formData.sourceContent, formData.uploadedFileContent]);

// UI state calculations
const tokenPercentage = Math.round((tokenInfo.totalTokens / MAX_TOTAL_TOKENS) * 100);
const progressColors = getTokenProgressColor(tokenPercentage);
```

### **Validation Integration**

```typescript
// Enhanced validation with token checking
export function validateContentInput(formData: BuilderFormData): ValidationResult {
  const errors: string[] = [];
  
  // ... existing validation ...
  
  // Token limit validation
  const tokenInfo = calculateTotalTokens(
    formData.sourceContent || '',
    formData.uploadedFileContent || ''
  );
  
  if (tokenInfo.isOverLimit) {
    const overage = tokenInfo.totalTokens - MAX_TOTAL_TOKENS;
    errors.push(`Te veel content! Je hebt ${overage.toLocaleString()} tokens te veel.`);
  }
  
  return { isValid: errors.length === 0, errors };
}
```

---

## 📁 **File Upload Integration**

### **Supported Formats**
- **Text Files** (.txt, .md): Direct text reading
- **Word Documents** (.docx): Client-side parsing met mammoth.js  
- **PDF Files** (.pdf): Server-side parsing met pdf-extraction

### **Content Separation Strategy**
```typescript
interface BuilderFormData {
  sourceContent: string;        // Manual textarea input
  uploadedFileContent: string;  // Extracted file content  
  fileName?: string;           // Upload metadata
}
```

### **Combined Processing**
```typescript
// API generation combines both sources
const combinedContent = [
  formData.sourceContent || '',
  formData.uploadedFileContent || ''
].filter(Boolean).join('\n\n');
```

---

## 🎯 **User Experience Design**

### **Progressive Disclosure**
1. **Initial State**: Subtle token counter in purple container
2. **Content Added**: Live updates met source breakdown
3. **Approaching Limit**: Orange warnings en optimization tips
4. **Over Limit**: Red blocking met clear next steps

### **Visual Hierarchy**
```
Primary: Total token count + percentage
Secondary: Source breakdown (manual vs file)
Tertiary: Optimization suggestions
```

### **Micro-interactions**
- **Progress Slider**: Smooth 500ms transitions
- **Token Pills**: Fade-in animations bij content changes
- **Warnings**: Gentle pulse effects voor attention
- **Blocking State**: Clear visual feedback met action items

---

## 📊 **Performance Considerations**

### **Optimization Strategies**
- **useMemo**: Prevents unnecessary recalculations
- **Debounced Updates**: Smooth typing experience
- **Efficient Re-renders**: Minimal DOM updates
- **Lazy Loading**: Dynamic imports voor PDF processing

### **Memory Management**
- **String Normalization**: Prevents memory leaks
- **Garbage Collection**: Proper cleanup van file content
- **State Management**: Minimal state overhead

---

## 🧪 **Testing Strategy**

### **Unit Tests**
```typescript
describe('Token Counter', () => {
  test('estimates tokens correctly', () => {
    expect(estimateTokenCount('Hello world')).toBe(3); // 11 chars / 4 = 2.75 → 3
  });
  
  test('combines sources correctly', () => {
    const result = calculateTotalTokens('Manual text', 'File content');
    expect(result.totalTokens).toBeGreaterThan(0);
  });
});
```

### **Integration Tests**
- Real file upload scenarios
- Large content handling
- Edge cases (empty content, malformed files)
- Performance onder load

### **User Acceptance Tests**
- Token counting accuracy
- UI responsiveness
- Warning effectiveness
- Blocking behavior

---

## 🔮 **Future Enhancements**

### **Phase 2: Advanced Token Management**
- **Actual Token Counting**: Integration met OpenAI tokenizer
- **Smart Chunking**: Intelligent content splitting voor large files
- **Premium Tiers**: Different limits voor verschillende gebruikers
- **Cost Estimation**: Real-time kosten berekening

### **Phase 3: Analytics & Optimization**
- **Usage Analytics**: Token consumption patterns
- **Content Optimization**: AI-powered suggestions voor efficiency
- **Predictive Modeling**: Smart recommendations based op content type

---

## 📋 **Deployment Checklist**

### **Pre-deployment**
- [ ] Unit tests passing
- [ ] Integration tests passing  
- [ ] Performance benchmarks met
- [ ] Accessibility compliance verified
- [ ] Cross-browser testing completed

### **Post-deployment**
- [ ] Monitor token usage patterns
- [ ] Track user feedback on limits
- [ ] Analyze performance metrics
- [ ] Document any issues of optimizations

---

## 🎓 **Developer Guide**

### **Adding New Content Sources**
1. Update `calculateTotalTokens` functie
2. Add new token breakdown UI
3. Update validation logic
4. Test edge cases

### **Modifying Token Limits**
1. Update `MAX_TOTAL_TOKENS` constante
2. Update UI text references  
3. Test boundary conditions
4. Update documentation

### **Customizing UI Colors**
1. Modify `getTokenProgressColor` functie
2. Update CSS variables
3. Test accessibility
4. Update design system docs

---

*This documentation is maintained by the LeerLab development team. For questions or improvements, please create an issue in the GitHub repository.* 