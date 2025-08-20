# Activity Configuration Styling Guide

**Versie:** 1.0.0  
**Datum:** 2025-01-24  
**Status:** ✅ Production Ready - Theory Implementation Complete

## 📖 **Overzicht**

Deze guide bevat **reusable UI patterns** voor het stylen van activity configuration panels. Gebaseerd op de **Theory Config Panel** implementation, deze patterns kunnen worden toegepast op **Quiz**, **Flashcards**, **Memory Games** en andere activity types.

---

## 🎯 **Design Principles**

### **1. Consistent User Experience**
- **Unified Visual Language**: Alle activity configs gebruiken dezelfde styling patterns
- **Predictable Interactions**: Sliders, inputs en buttons gedragen zich consistent
- **Premium Feel**: Glassmorphism, gradients en smooth animations

### **2. Accessibility First**
- **Perfect Click Areas**: Geen overlapping elements die clicking hinderen
- **Enhanced Focus States**: Zichtbare focus indicators voor keyboard navigation
- **Motion Preferences**: Respect voor `prefers-reduced-motion`

### **3. Performance Optimized**
- **60fps Animations**: Gebruik transform properties voor smooth interactions
- **Minimal Re-renders**: Efficient state management
- **Progressive Enhancement**: Graceful fallbacks

---

## 🎨 **Core Components**

### **1. Dynamic Gradient Sliders**

#### **Implementation**
```tsx
const SliderWithGradient = ({ 
  value, 
  onChange, 
  min = 1, 
  max = 5, 
  label,
  unit = ""
}) => {
  const gradientStyle = useMemo(() => ({
    background: `linear-gradient(to right, 
      rgb(147 51 234) 0%, 
      rgb(147 51 234) ${((value - min) / (max - min)) * 100}%, 
      rgb(229 231 235) ${((value - min) / (max - min)) * 100}%, 
      rgb(229 231 235) 100%)`
  }), [value, min, max]);

  return (
    <div>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(parseInt(e.target.value))}
        className="w-full h-2 rounded-lg outline-none transition-all duration-200"
        style={gradientStyle}
      />
      <div className="flex justify-between text-sm text-gray-600 mt-2">
        <span>{min}</span>
        <span className="text-purple-600 font-medium">
          {value} {unit}
        </span>
        <span>{max}</span>
      </div>
    </div>
  );
};
```

#### **Required CSS (globals.css)**
```css
/* Slider Thumb Styling */
input[type="range"]::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: linear-gradient(135deg, rgb(147 51 234), rgb(168 85 247));
  box-shadow: 0 4px 12px rgba(147, 51, 234, 0.3), 0 2px 4px rgba(0, 0, 0, 0.1);
  border: 2px solid white;
  cursor: pointer;
  transition: all 0.2s ease;
}

input[type="range"]::-webkit-slider-thumb:hover {
  transform: scale(1.1);
  box-shadow: 0 6px 20px rgba(147, 51, 234, 0.4), 0 4px 8px rgba(0, 0, 0, 0.15);
}

input[type="range"]:focus::-webkit-slider-thumb {
  box-shadow: 0 6px 20px rgba(147, 51, 234, 0.5), 0 4px 8px rgba(0, 0, 0, 0.15), 0 0 0 4px rgba(147, 51, 234, 0.2);
}
```

### **2. Glassmorphism Containers**

#### **Main Config Panel**
```tsx
const ActivityConfigPanel = ({ children }) => (
  <div className="space-y-6">
    {children}
  </div>
);

const ConfigSection = ({ title, children }) => (
  <div className="bg-white/80 backdrop-blur-sm border border-white/20 rounded-xl shadow-lg shadow-purple-500/5 p-6 space-y-4">
    <h3 className="font-medium text-gray-900 flex items-center gap-2">
      {title}
    </h3>
    {children}
  </div>
);
```

#### **Content Block Selection Cards**
```tsx
const ContentBlockCard = ({ 
  block, 
  isSelected, 
  onToggle,
  disabled = false 
}) => (
  <motion.div
    whileHover={!disabled ? { scale: 1.02, y: -2 } : {}}
    whileTap={!disabled ? { scale: 0.98 } : {}}
    animate={isSelected ? { 
      scale: [1, 1.02, 1],
      transition: { 
        duration: 2,
        repeat: Infinity,
        repeatType: "reverse"
      }
    } : {}}
    onClick={!disabled ? onToggle : undefined}
    className={`
      relative bg-white/90 backdrop-blur-sm border rounded-xl p-4 cursor-pointer 
      transition-all duration-300 hover:shadow-xl hover:shadow-purple-500/10
      ${isSelected ? 'ring-2 ring-purple-500 bg-purple-50/50' : 'border-purple-200/50'}
      ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
    `}
  >
    {/* Card content */}
  </motion.div>
);
```

### **3. Enhanced Input Fields**

#### **Standard Label + Input Pattern**
```tsx
const LabeledInput = ({ 
  label, 
  value, 
  onChange, 
  placeholder,
  required = false,
  type = "text"
}) => (
  <div>
    <label className="block text-sm font-medium text-gray-700 mb-2">
      {label} {!required && "(optioneel)"}
    </label>
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 hover:border-purple-300 hover:shadow-sm transition-all duration-200 text-sm text-gray-900"
    />
  </div>
);
```

### **4. Settings Grid Layout**

#### **Responsive Configuration Grid**
```tsx
const ActivitySettingsGrid = ({ children }) => (
  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
    {children}
  </div>
);

const SettingsColumn = ({ children }) => (
  <div className="space-y-4">
    {children}
  </div>
);
```

---

## 🔧 **Implementation Templates**

### **Template 1: Basic Activity Config**
```tsx
import { useState } from 'react';
import { motion } from 'framer-motion';

const BasicActivityConfig = ({ 
  activityType, 
  config, 
  onChange 
}) => {
  const [settings, setSettings] = useState(config);

  const updateSettings = (updates) => {
    const newSettings = { ...settings, ...updates };
    setSettings(newSettings);
    onChange(newSettings);
  };

  return (
    <ActivityConfigPanel>
      <ConfigSection title={`${activityType} Instellingen`}>
        <ActivitySettingsGrid>
          <SettingsColumn>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Aantal vragen
              </label>
              <SliderWithGradient
                value={settings.questionCount || 5}
                onChange={(value) => updateSettings({ questionCount: value })}
                min={1}
                max={10}
                unit="vragen"
              />
            </div>
          </SettingsColumn>
          
          <SettingsColumn>
            <LabeledInput
              label="Context voor vragen"
              value={settings.context || ''}
              onChange={(value) => updateSettings({ context: value })}
              placeholder="bijv. 'de zorgsector', 'onderwijs'"
            />
          </SettingsColumn>
        </ActivitySettingsGrid>
      </ConfigSection>
    </ActivityConfigPanel>
  );
};
```

### **Template 2: Content Block Selection**
```tsx
const ContentBlockActivityConfig = ({ 
  availableBlocks,
  selectedBlocks,
  onBlockToggle,
  blockSettings,
  onSettingsChange
}) => {
  return (
    <ActivityConfigPanel>
      {/* Block Selection */}
      <ConfigSection title="Content Blocks Selecteren">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {availableBlocks.map((block) => (
            <ContentBlockCard
              key={block.id}
              block={block}
              isSelected={selectedBlocks.includes(block.id)}
              onToggle={() => onBlockToggle(block.id)}
            />
          ))}
        </div>
      </ConfigSection>

      {/* Per-block Settings */}
      {selectedBlocks.map((blockId) => {
        const block = availableBlocks.find(b => b.id === blockId);
        const settings = blockSettings[blockId] || {};
        
        return (
          <ConfigSection key={blockId} title={`${block.title} Instellingen`}>
            <ActivitySettingsGrid>
              <SettingsColumn>
                <SliderWithGradient
                  value={settings.count || block.defaultCount}
                  onChange={(value) => onSettingsChange(blockId, { count: value })}
                  min={block.minCount}
                  max={block.maxCount}
                  unit={block.unit}
                />
              </SettingsColumn>
              
              <SettingsColumn>
                <LabeledInput
                  label={`Context voor ${block.title.toLowerCase()}`}
                  value={settings.context || ''}
                  onChange={(value) => onSettingsChange(blockId, { context: value })}
                  placeholder={block.contextPlaceholder}
                />
              </SettingsColumn>
            </ActivitySettingsGrid>
          </ConfigSection>
        );
      })}
    </ActivityConfigPanel>
  );
};
```

---

## 🎨 **Styling Variations**

### **Quiz Activity**
- **Primary Color**: Keep purple voor consistency
- **Icons**: Question mark, checkmarks, timers
- **Special Settings**: Time limits, difficulty levels, hint availability

### **Flashcards Activity**  
- **Accent Colors**: Light blues voor card flipping
- **Icons**: Card stack, repeat arrows, star ratings
- **Special Settings**: Auto-flip timing, review frequencies

### **Memory Game Activity**
- **Accent Colors**: Greens voor success states
- **Icons**: Brain, puzzle pieces, trophy
- **Special Settings**: Grid sizes, match requirements, scoring

---

## ✅ **Implementation Checklist**

### **Before Starting New Activity Config**
- [ ] Read this guide completely
- [ ] Identify activity-specific settings requirements
- [ ] Plan content block structure (if applicable)
- [ ] Design activity-specific icons and colors

### **During Implementation**
- [ ] Use provided component templates
- [ ] Apply glassmorphism container styling
- [ ] Implement dynamic gradient sliders
- [ ] Add proper accessibility features
- [ ] Test click areas and interactions
- [ ] Verify responsive design

### **After Implementation**
- [ ] Test keyboard navigation
- [ ] Verify motion preference handling
- [ ] Check performance on lower-end devices
- [ ] Update this guide with new patterns (if created)
- [ ] Document any activity-specific variations

---

## 🔄 **Maintenance & Updates**

### **When to Update This Guide**
- New interaction patterns are discovered
- Performance optimizations are implemented  
- Accessibility improvements are added
- New activity types require unique patterns

### **How to Contribute**
1. Implement new pattern following existing principles
2. Test thoroughly across devices and accessibility tools
3. Document new pattern in this guide
4. Update relevant component templates
5. Add to implementation checklist if needed

---

## 📚 **Related Documentation**

- **[LeerLab Design System](./leerlab-design-system.md)** - Overall design principles
- **[Content Block System Architecture](./content-block-system-architecture.md)** - Technical implementation details
- **[Activity Selector Enhancement](./activity-selector-enhancement.md)** - Builder workflow integration

---

**Happy Building! 🚀** *Deze patterns zijn getest en geoptimaliseerd voor een premium user experience.* 