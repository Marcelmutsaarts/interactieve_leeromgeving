# 🎨 Smart Color Logic System v1.22.0

**CRUCIAAL DESIGN PRINCIPLE** voor alle UI elementen in LeerLab - Intelligente kleurlogica voor optimale contrast en leesbaarheid.

## 📐 **Core Principle: Luminance-Based Color Detection**

Het systeem gebruikt **luminance calculation** om automatisch te detecteren of een primary color "licht" of "donker" is, en past dan de UI kleuren daarop aan voor optimale contrast.

### 🔍 **Luminance Detection Function**
```javascript
// getLuminance functie uit lib/color-utils.ts
const getLuminance = (color: string): number => {
  // Converts hex/rgb to luminance value (0.0 - 1.0)
  // Values > 0.5 = "light colors" 
  // Values <= 0.5 = "dark colors"
}

const isLightPrimary = getLuminance(primaryColor) > 0.5;
```

## 🎯 **Twee Hoofdvarianten**

### 🌞 **LICHTE VARIANT** 
*Primary Color is light (zoals paars #7C3AED, roze #EC4899)*

**Principe**: Light primary = dark text op light background
```javascript
if (isLightPrimary) {
  containerBackground = primaryColor + '20';  // Light transparent primary
  textColor = textColor;                      // Chosen text color (usually dark)
  borderColor = primaryColor;                 // Primary color border
}
```

**Voorbeeld**:
- Primary: `#7C3AED` (paars)
- Text: `#1F2937` (donkergrijs) 
- Container: `#7C3AED20` (licht paars transparant)
- Border: `#7C3AED` (paars)

### 🌙 **DONKERE VARIANT**
*Primary Color is dark (zoals donkerblauw #1E40AF, zwart #111827)*

**Principe**: Dark primary = light text op dark background
```javascript
else {
  containerBackground = textColor + '20';     // Light transparent text color  
  textColor = primaryColor;                   // Primary color as text
  borderColor = textColor;                    // Text color border
}
```

**Voorbeeld**:
- Primary: `#1E40AF` (donkerblauw)
- Text: `#F9FAFB` (lichtgrijs)
- Container: `#F9FAFB20` (licht grijs transparant) 
- Border: `#F9FAFB` (lichtgrijs)

## 🏗️ **Implementation Pattern**

### 📋 **Standard Pattern voor Containers**
```javascript
// 1. Detect variant
const isLightPrimary = getLuminance(primaryColor) > 0.5;

// 2. Apply colors
style={{
  backgroundColor: isLightPrimary ? primaryColor + '20' : textColor + '20',
  color: isLightPrimary ? textColor : primaryColor,
  borderColor: isLightPrimary ? primaryColor : textColor
}}
```

### 🔄 **Inverted Pattern voor Special Cases**
Soms wil je juist het omgekeerde (zoals Epic Final Screen main container):
```javascript
style={{
  backgroundColor: isLightPrimary ? textColor : primaryColor,
  color: isLightPrimary ? primaryColor : textColor,
  borderColor: isLightPrimary ? primaryColor : textColor
}}
```

## 🎮 **Epic Final Screen Implementation**

### 🏆 **Main Container (Inverted)**
```javascript
style={{ 
  backgroundColor: getLuminance(primaryColor) > 0.5 ? textColor : primaryColor,
  borderColor: getLuminance(primaryColor) > 0.5 ? primaryColor : textColor,
  color: getLuminance(primaryColor) > 0.5 ? primaryColor : textColor
}}
```

### 📊 **Stats Containers (Standard)**
```javascript
style={{
  borderColor: getLuminance(primaryColor) > 0.5 ? primaryColor : textColor,
  backgroundColor: getLuminance(primaryColor) > 0.5 ? primaryColor + '20' : textColor + '20',
  color: getLuminance(primaryColor) > 0.5 ? primaryColor : textColor
}}
```

## 🔧 **Use Cases & Applications**

### ✅ **Waar te gebruiken**:
- **Victory/Failed Screens** - Containers en tekst
- **Progress Bars** - Fill color en text labels  
- **Countdown Screens** - Container backgrounds
- **Buttons** - Primary en secondary styling
- **Cards** - Background en text colors
- **Tips & Messages** - Container styling
- **Modal/Dialog** backgrounds

### 📐 **Pattern Selection**:
- **Standard Pattern**: Voor normale containers, cards, progress elements
- **Inverted Pattern**: Voor hero sections, main containers, emphasized elements

## 🚨 **Critical Rules**

### 1️⃣ **Altijd Luminance Checken**
```javascript
// ✅ GOED
const isLight = getLuminance(primaryColor) > 0.5;

// ❌ FOUT - Hardcoded assumptions
if (primaryColor === '#7C3AED') // Nooit specifieke kleuren checken
```

### 2️⃣ **Consistente Transparency**
```javascript
// ✅ GOED
backgroundColor: color + '20'  // Altijd 20 voor subtiele transparency

// ❌ FOUT
backgroundColor: color + '50'  // Te donker, slecht contrast
```

### 3️⃣ **Border = Text Color**
```javascript
// ✅ GOED  
borderColor: isLight ? primaryColor : textColor

// ❌ FOUT
borderColor: '#CCCCCC'  // Hardcoded grijs
```

## 🎯 **Future Applications**

Dit systeem moet worden toegepast op:
- **Nieuwe UI Components** - Altijd deze logica gebruiken
- **Theme Switching** - Automatische aanpassing
- **Custom Colors** - Werkt met elke kleur combinatie
- **Accessibility** - Garandeert contrast ratios
- **Responsive Design** - Consistent op alle schermen

---

**📅 Created**: January 2025 - Epic Final Screen Development  
**🔄 Last Updated**: v1.22.0  
**👤 Author**: LeerLab AI Development Team 