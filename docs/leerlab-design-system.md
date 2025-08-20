# LeerLab Design System

**Versie:** 1.2.0  
**Laatste update:** 2025-01-23  
**Status:** ✅ Production Ready - Enhanced Interactions

## 📖 **Overzicht**

Dit document bevat alle design patterns, styling guidelines en componentstructuren voor LeerLab. Gebruik deze documentatie om consistentie te waarborgen bij het ontwikkelen van nieuwe pagina's en features.

---

## 🎨 **Brand Identity**

### **Naam & Positionering**
- **Product naam:** LeerLab
- **Tagline:** "Dé omgeving voor Interactief Onderwijs"
- **Waardepropositie:** "Transformeer je content in interactieve ervaringen voor optimaal leren. Snel en gratis met de magie van AI ✨"

### **Tone of Voice**
- **Professioneel maar toegankelijk**
- **Directe, actiegerichte taal** ("Start direct", "Begin met bouwen")
- **Geen technische jargon** - focus op resultaten voor docenten
- **Optimisme & empowerment** - magie van AI, optimaal leren

---

## 🎯 **Color Palette**

### **Primary Colors**
```css
/* Purple Spectrum (Hoofdkleuren) */
--purple-50: rgb(250 245 255)
--purple-100: rgb(243 232 255)
--purple-600: rgb(147 51 234)   /* LeerLab brand color */
--purple-700: rgb(126 34 206)   /* Hover states */

/* Indigo Accents */
--indigo-600: rgb(79 70 229)    /* Gradient partner */
--indigo-700: rgb(67 56 202)    /* Dark hover */
--indigo-800: rgb(55 48 163)    /* Dark backgrounds */
```

### **Neutral Grays**
```css
--gray-50: rgb(249 250 251)     /* Light backgrounds */
--gray-100: rgb(243 244 246)    /* Cards, dividers */
--gray-600: rgb(75 85 99)       /* Body text */
--gray-700: rgb(55 65 81)       /* Emphasized text */
--gray-900: rgb(17 24 39)       /* Headings */
```

### **Usage Guidelines**
- **Headlines:** `text-gray-900` of `text-purple-600` voor emphasis
- **Body text:** `text-gray-600` tot `text-gray-700`
- **Subtitles:** `text-gray-600` met `font-medium`
- **Buttons:** Purple gradients met white text
- **Backgrounds:** Light gradients `from-purple-50 via-indigo-50 to-blue-50`

---

## 🔤 **Typography System**

### **Font Stack**
```css
font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
```

### **Hierarchy & Sizing**
```css
/* Hero Titles */
.hero-title {
  @apply text-5xl md:text-7xl font-bold leading-tight;
}

/* Section Headers */
.section-header {
  @apply text-4xl md:text-5xl font-bold;
}

/* Body Large */
.body-large {
  @apply text-xl md:text-2xl leading-relaxed;
}

/* Body Regular */
.body-regular {
  @apply text-lg leading-relaxed;
}

/* Small Text */
.text-small {
  @apply text-sm md:text-base;
}
```

### **Font Weights**
- **Bold:** Headlines, buttons, emphasized text
- **Medium:** Subtitles, important body text
- **Normal:** Regular body text, descriptions

---

## 🎭 **Component Patterns**

### **Buttons**

#### **Primary CTA Button**
```tsx
<Link
  href="/path"
  className="group inline-flex items-center px-12 py-6 bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-bold text-xl rounded-2xl shadow-2xl hover:from-purple-700 hover:to-indigo-700 hover:shadow-xl transform hover:-translate-y-1 transition-all duration-300"
>
  Button Text
</Link>
```

#### **Secondary CTA Button**
```tsx
<Link
  href="/path"
  className="group inline-flex items-center px-16 py-8 bg-white text-purple-700 font-bold text-2xl rounded-3xl shadow-2xl hover:bg-purple-50 hover:shadow-xl transform hover:-translate-y-1 transition-all duration-300 relative z-20 pointer-events-auto"
>
  <svg className="w-8 h-8 mr-4 group-hover:rotate-12 transition-transform duration-300">
    {/* Icon */}
  </svg>
  Button Text
</Link>
```

#### **Button Guidelines**
- **Hover effects:** Always include `-translate-y-1` (float up)
- **Shadows:** Use `shadow-2xl` → `hover:shadow-xl`
- **Transitions:** `transition-all duration-300`
- **Interactive elements:** Icons with `group-hover:` animations
- **No decorative symbols:** Avoid '+', '->', etc. in production

### **Cards & Containers**

#### **Glass Effect Cards**
```tsx
<div className="bg-white/70 backdrop-blur-lg rounded-2xl p-8 border border-gray-200 hover:shadow-xl transition-all duration-300">
  {/* Content */}
</div>
```

#### **Content Cards**
```tsx
<div className="bg-white rounded-xl p-6 shadow-lg hover:shadow-xl transition-all duration-300">
  {/* Content */}
</div>
```

### **Gradients & Backgrounds**

#### **Page Background**
```css
.page-background {
  @apply min-h-screen bg-gradient-to-br from-purple-50 via-indigo-50 to-blue-50 relative overflow-hidden;
}
```

#### **CTA Section Background**
```css
.cta-background {
  @apply bg-gradient-to-br from-purple-600 via-purple-700 to-indigo-800;
}
```

---

## ⚡ **Animation Guidelines**

### **Page Load Animations**
```tsx
// Hero Section
<motion.div 
  initial={{ opacity: 0, y: 30 }}
  animate={{ opacity: 1, y: 0 }}
  transition={{ duration: 0.8 }}
>

// Scroll-triggered
<motion.div 
  initial={{ opacity: 0, y: 30 }}
  whileInView={{ opacity: 1, y: 0 }}
  transition={{ duration: 0.8 }}
  viewport={{ once: true }}
>
```

### **Interactive Animations**
- **Hover states:** `hover:-translate-y-1` (buttons)
- **Icon rotations:** `group-hover:rotate-12`
- **Scale effects:** `hover:scale-105` (minimal use)
- **Duration:** `duration-300` for most interactions

### **Background Decorations**
```tsx
<div className="absolute -top-40 -right-40 w-96 h-96 bg-purple-300 rounded-full opacity-10 animate-float" />
```

---

## 📱 **Responsive Design**

### **Breakpoint Strategy**
- **Mobile-first:** Start with mobile layout
- **Tablet:** `md:` prefix (768px+)
- **Desktop:** `lg:` prefix (1024px+)
- **Large:** `xl:` prefix (1280px+)

### **Common Responsive Patterns**
```css
/* Text Sizing */
text-5xl md:text-7xl

/* Spacing */
px-4 sm:px-6 lg:px-8
py-12 md:py-24

/* Layouts */
grid-cols-1 lg:grid-cols-2
```

---

## 🔧 **Technical Implementation**

### **Tailwind CSS 4 Setup**
```css
/* globals.css */
@import "tailwindcss";

@theme inline {
  /* Custom properties here */
}
```

### **Framer Motion Best Practices**
1. **Always include `viewport={{ once: true }}`** for scroll animations
2. **Add explicit pointer-events** for interactive sections:
   ```tsx
   className="pointer-events-auto select-text"
   style={{ pointerEvents: 'auto', userSelect: 'text' }}
   ```
3. **Z-index isolation** voor complexe layouts:
   ```tsx
   className="relative z-10"
   ```

### **Browser Compatibility**
- **Modern browsers:** Chrome 90+, Firefox 88+, Safari 14+
- **CSS Features:** Flexbox, Grid, Custom Properties
- **JS Features:** ES2020, async/await

---

## 📋 **Page Structure Template**

```tsx
export default function PageName() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-indigo-50 to-blue-50 relative overflow-hidden">
      {/* Background Decorations */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-purple-300 rounded-full opacity-10 animate-float" />
        {/* More decorations */}
      </div>

      {/* Hero Section */}
      <div className="relative py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-center"
          >
            {/* Content */}
          </motion.div>
        </div>
      </div>

      {/* Content Sections */}
      <div className="py-24 relative">
        {/* Section content */}
      </div>

      {/* CTA Section */}
      <div className="py-24 bg-gradient-to-br from-purple-600 via-purple-700 to-indigo-800 relative z-10">
        {/* CTA content */}
      </div>
    </div>
  )
}
```

---

## ✅ **Quality Checklist**

Gebruik deze checklist bij het maken van nieuwe pagina's:

### **Visual Consistency**
- [ ] LeerLab purple (`text-purple-600`) gebruikt voor brand emphasis
- [ ] Consistent typography hierarchy
- [ ] Proper gradient backgrounds
- [ ] Glass effect cards waar appropriate

### **Interactions**
- [ ] Alle buttons hebben hover effects (`-translate-y-1`)
- [ ] Smooth transitions (`duration-300`)
- [ ] Pointer events werken correct
- [ ] Text is selecteerbaar waar nodig

### **Responsive Design**
- [ ] Mobile-first approach
- [ ] Breakpoints correct toegepast
- [ ] Tekst leesbaar op alle schermformaten
- [ ] Touch targets minimaal 44px

### **Performance**
- [ ] Framer Motion optimized (`viewport={{ once: true }}`)
- [ ] Geen onnodige re-renders
- [ ] Images geoptimaliseerd
- [ ] Lazy loading waar mogelijk

### **Accessibility**
- [ ] Semantische HTML structuur
- [ ] Focus states zichtbaar
- [ ] Alt texts voor images
- [ ] Kleurcontrast voldoet aan WCAG

## 🔲 **Smart Border System** *(NEW v1.3.0)*

### **Intelligent Border Color Logic**
```typescript
// Dynamic border color based on primary color luminance
const getBorderColor = (primaryColor: string, textColor: string): string => {
  return getLuminance(primaryColor) > 0.5 ? textColor : primaryColor;
};
```

### **Application Guidelines**
- **Light Mode** (luminance > 0.5): Use text color borders for optimal contrast
- **Dark Mode** (luminance ≤ 0.5): Use primary color borders for elegance
- **Universal Elements**: Apply to all interactive UI components
- **Consistency**: Same logic across StudentInterface and BuilderPreview

### **Component Border Patterns**
```tsx
// Navigation tabs, mode buttons, cards, counters
className="border-2"
style={{
  borderColor: getLuminance(primaryColor) > 0.5 ? textColor : primaryColor
}}

// Activity icons with completion states
style={{
  borderColor: !isCompleted 
    ? (getLuminance(primaryColor) > 0.5 ? textColor : primaryColor)
    : 'transparent'
}}
```

### **Elements Using Smart Borders**
- **Navigation tabs** (Overzicht, Theorie, Flashcards)
- **Flashcard mode buttons** (Leermodus, Oefenmodus, Schrijfmodus, Matchmodus)
- **All flashcard cards** (StudyMode, PracticeMode, WriteMode, MatchMode)
- **Activity icons** in overview grid
- **Start buttons** in activity cards
- **Progress counters** ("Kaart X van Y")
- **AI Docent Feedback** containers

---

## 🔄 **Changelog**

### **v1.3.0** - 2025-01-22
- 🔲 **Smart Border System** - Intelligent luminance-based border color detection
- 🎯 **Universal Application** - Consistent borders across all UI components
- 🤖 **AI Feedback Styling** - Integrated AI feedback with dynamic color system
- 🌈 **Theme Consistency** - Perfect visual harmony for all color combinations

### **v1.2.0** - 2025-01-23
- 🎭 **Advanced micro-interactions system**
- ✨ **Accessibility-first animation patterns**
- 🚀 **Performance-optimized component animations**

### **v1.1.0** - 2025-01-23
- ✨ Initial design system documentation
- 🎨 LeerLab rebranding complete
- 🔧 Tailwind CSS 4 migration patterns
- ⚡ Framer Motion interaction guidelines
- 📱 Responsive design patterns established

---

## 🎭 **Animation & Interaction Guidelines**

*Added in v1.2.0 - ActivitySelector UI/UX Enhancement*

### **Animation Principles**
- **Performance First**: All animations use transform properties for 60fps smooth interactions
- **Meaningful Motion**: Every animation has purpose - feedback, guidance, or delight
- **Accessibility Aware**: Respect user motion preferences and provide focus indicators
- **Spring Physics**: Natural movement patterns using Framer Motion spring configurations

### **Standard Animation Patterns**

#### **Entrance Animations**
```tsx
// Staggered list items
initial={{ opacity: 0, y: 20, scale: 0.95 }}
animate={{ opacity: 1, y: 0, scale: 1 }}
transition={{ 
  duration: 0.5, 
  delay: index * 0.1,
  type: "spring",
  stiffness: 100,
  damping: 15
}}
```

#### **Hover Effects (Interactive Elements)**
```tsx
// Standard button/card hover
whileHover={{ 
  scale: 1.02,
  y: -2,
  transition: { duration: 0.2 }
}}

// Enhanced with shadow
className="hover:shadow-xl hover:shadow-purple-500/10 transition-all duration-500"
```

#### **Tap Feedback**
```tsx
whileTap={{ scale: 0.98 }}
```

#### **Focus States (Accessibility)**
```tsx
className="focus:outline-none focus:ring-4 focus:ring-purple-500/20 focus:ring-offset-2"
```

### **Pulse Effects (Selected States)**
```tsx
// Gentle heartbeat for selected items
animate={isSelected ? { 
  scale: [1, 1.05, 1],
  transition: { 
    duration: 2,
    repeat: Infinity,
    repeatType: "reverse"
  }
} : {}}
```

### **Accordeon Animations**
```tsx
// Height expansion with opacity
initial={{ height: 0, opacity: 0 }}
animate={{ height: 'auto', opacity: 1 }}
exit={{ height: 0, opacity: 0 }}
transition={{ duration: 0.3, ease: 'easeInOut' }}
```

### **Rotation Animations (Icons)**
```tsx
// Chevron rotation with scale
animate={{ 
  rotate: isOpen ? 180 : 0,
  scale: isOpen ? 1.1 : 1
}}
transition={{ duration: 0.3, type: "spring", stiffness: 200 }}
```

### **Animation Performance**
- **GPU Acceleration**: Use transform properties (scale, translate, rotate)
- **Conditional Rendering**: Only animate when necessary
- **Efficient Re-renders**: Use immutable operations (.slice(), spread operators)
- **Motion Preferences**: Respect `prefers-reduced-motion` media query

### **Component-Specific Patterns**

#### **Form Elements**
- **Sliders**: Dynamic gradient tracks with thumb animations
- **Checkboxes**: Smooth check mark appearances with scale
- **Input Focus**: Ring animations with color transitions

#### **Cards & Containers**
- **Entrance**: Staggered with spring physics
- **Hover**: Subtle float with enhanced shadows
- **Loading**: Skeleton states with shimmer effects

#### **Navigation Elements**
- **Breadcrumbs**: Sequential reveals
- **Progress Indicators**: Smooth fill animations
- **Button States**: Scale + shadow + color transitions

### **Implementation Notes**
- Use `motion.*` components from Framer Motion for all animations
- Group related animations in custom hooks for reusability
- Test animations on lower-powered devices for performance
- Provide fallbacks for users with motion sensitivity 

---

## 🎛️ **Activity Configuration UI Patterns**

*Added in v1.7.1 - Theory Config Panel Enhancement*

### **Slider Components (Premium Style)**

#### **Dynamic Gradient Sliders**
```tsx
// HTML Structure
<div className="slider-container">
  <input 
    type="range"
    min={minValue}
    max={maxValue}
    value={currentValue}
    className="slider-input"
    style={{
      background: `linear-gradient(to right, 
        rgb(147 51 234) 0%, 
        rgb(147 51 234) ${((currentValue - minValue) / (maxValue - minValue)) * 100}%, 
        rgb(229 231 235) ${((currentValue - minValue) / (maxValue - minValue)) * 100}%, 
        rgb(229 231 235) 100%)`
    }}
  />
  <div className="slider-labels">
    <span>{minValue}</span>
    <span className="text-purple-600 font-medium">{currentValue} label</span>
    <span>{maxValue}</span>
  </div>
</div>
```

#### **CSS Styling (globals.css)**
```css
/* Advanced Slider Thumb Styling */
.slider-input {
  @apply w-full h-2 rounded-lg outline-none transition-all duration-200;
  -webkit-appearance: none;
}

.slider-input::-webkit-slider-thumb {
  -webkit-appearance: none;
  @apply w-5 h-5 rounded-full cursor-pointer transition-all duration-200;
  background: linear-gradient(135deg, rgb(147 51 234), rgb(168 85 247));
  box-shadow: 0 4px 12px rgba(147, 51, 234, 0.3), 0 2px 4px rgba(0, 0, 0, 0.1);
  border: 2px solid white;
}

.slider-input::-webkit-slider-thumb:hover {
  transform: scale(1.1);
  box-shadow: 0 6px 20px rgba(147, 51, 234, 0.4), 0 4px 8px rgba(0, 0, 0, 0.15);
}

.slider-input:focus::-webkit-slider-thumb {
  @apply ring-4 ring-purple-500/20 ring-offset-2;
  box-shadow: 0 6px 20px rgba(147, 51, 234, 0.5), 0 4px 8px rgba(0, 0, 0, 0.15);
}
```

### **Glassmorphism Containers**

#### **Activity Configuration Panels**
```tsx
<div className="bg-white/80 backdrop-blur-sm border border-white/20 rounded-xl shadow-lg shadow-purple-500/5 p-6 space-y-6">
  {/* Content */}
</div>
```

#### **Content Block Selection Cards**
```tsx
<motion.div
  whileHover={{ scale: 1.02, y: -2 }}
  whileTap={{ scale: 0.98 }}
  className="bg-white/90 backdrop-blur-sm border border-purple-200/50 rounded-xl p-4 cursor-pointer hover:shadow-xl hover:shadow-purple-500/10 transition-all duration-300"
>
  {/* Card content */}
</motion.div>
```

### **Form Input Enhancement**

#### **Standard Label + Input Pattern**
```tsx
// RECOMMENDED: Clean, clickable pattern
<div>
  <label className="block text-sm font-medium text-gray-700 mb-2">
    Field Label (optional)
  </label>
  <input
    type="text"
    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 hover:border-purple-300 hover:shadow-sm transition-all duration-200 text-sm text-gray-900"
    placeholder="Helpful placeholder text"
  />
</div>
```

#### **❌ AVOID: Complex Floating Labels**
```tsx
// PROBLEMATIC: Click area conflicts
<div className="relative">
  <input placeholder=" " className="peer" />
  <label className="absolute peer-placeholder-shown:top-3 peer-focus:-top-2">
    Floating Label
  </label>
</div>
```

### **Interactive States System**

#### **Selection States**
```tsx
// Selected state with pulse animation
animate={isSelected ? { 
  scale: [1, 1.02, 1],
  transition: { 
    duration: 2,
    repeat: Infinity,
    repeatType: "reverse"
  }
} : {}}
className={`${isSelected ? 'ring-2 ring-purple-500 bg-purple-50' : ''}`}
```

#### **Hover Enhancement Pattern**
```tsx
// Standard hover for interactive elements
whileHover={{ 
  scale: 1.02,
  y: -2,
  transition: { duration: 0.2 }
}}
className="hover:shadow-xl hover:shadow-purple-500/10 transition-all duration-300"
```

### **Layout & Spacing**

#### **Activity Configuration Grid**
```tsx
<div className="grid gap-6">
  {/* Section per content block */}
  <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 space-y-4">
    <h3 className="font-medium text-gray-900">{blockTitle}</h3>
    
    {/* Settings grid */}
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* Slider */}
      <div>
        <label>Aantal {blockType}</label>
        {/* Slider component */}
      </div>
      
      {/* Context input */}
      <div>
        <label>Context (optioneel)</label>
        {/* Input component */}
      </div>
    </div>
  </div>
</div>
```

### **Accessibility Considerations**

#### **Enhanced Focus Indicators**
```css
/* Enhanced focus rings for sliders */
.slider-input:focus {
  @apply ring-4 ring-purple-500/20 ring-offset-2;
}

/* High contrast focus for inputs */
input:focus {
  @apply ring-2 ring-purple-500 border-purple-500;
  box-shadow: 0 0 0 3px rgba(147, 51, 234, 0.1);
}
```

#### **Motion Preference Respect**
```tsx
// Conditional animation based on user preference
const prefersReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');

<motion.div
  initial={!prefersReducedMotion ? { opacity: 0, y: 20 } : {}}
  animate={{ opacity: 1, y: 0 }}
  transition={!prefersReducedMotion ? { duration: 0.3 } : { duration: 0 }}
>
```

### **Implementation Checklist for New Activity Types**

- [ ] **Slider Styling**: Gebruik dynamic gradient background calculations
- [ ] **Container Style**: Apply glassmorphism patterns (bg-white/80, backdrop-blur-sm)
- [ ] **Input Fields**: Standard labels above inputs (not floating)
- [ ] **Interactive States**: Hover, focus, and selection state animations
- [ ] **Accessibility**: Enhanced focus indicators and motion preferences
- [ ] **Responsive Design**: Grid layouts that stack on mobile
- [ ] **Visual Hierarchy**: Clear typography hierarchy met proper spacing

### **Code Reusability**

#### **Custom Hook for Slider State**
```tsx
const useSliderWithGradient = (initialValue: number, min: number, max: number) => {
  const [value, setValue] = useState(initialValue);
  
  const gradientStyle = useMemo(() => ({
    background: `linear-gradient(to right, 
      rgb(147 51 234) 0%, 
      rgb(147 51 234) ${((value - min) / (max - min)) * 100}%, 
      rgb(229 231 235) ${((value - min) / (max - min)) * 100}%, 
      rgb(229 231 235) 100%)`
  }), [value, min, max]);
  
  return { value, setValue, gradientStyle };
};
```

#### **Reusable Components**
- `<GlassContainer>` - Glassmorphism wrapper
- `<PremiumSlider>` - Gradient slider with labels  
- `<ActivityConfigGrid>` - Standard layout voor activity settings
- `<LabeledInput>` - Input with clean label pattern

--- 