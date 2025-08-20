# Debugging SessionStorage Race Conditions - Methodology Guide

## 🎯 **Quick Reference: How to Debug SessionStorage Issues**

Gebaseerd op onze ervaring met de shareUrl bug fix (v1.22.1). Gebruik deze methodologie voor toekomstige sessionStorage problemen.

---

## 🔍 **Step 1: Identify the Symptoms**

### **Common SessionStorage Race Condition Signs**
- ✅ Data persists correctly on **first** operation
- ❌ Data doesn't persist on **subsequent** operations
- 🔄 Problem appears after **component re-renders** or **mode switches**
- 🎭 Different behavior in **preview vs live** modes

### **Quick Detection Questions**
1. Does it work the first time but fail the second time?
2. Are you using different contexts (preview vs URL routes)?
3. Do you see timing-related inconsistencies in logs?

---

## 🛠️ **Step 2: Add Strategic Debug Logs**

### **Essential Logging Points**

```typescript
// 1. LOG STORAGE KEYS BEING USED
console.log('🔍 TIMING: LOADING [mode] - Key:', `leerlab_${shareUrl}_${mode}_state`);
console.log('🔍 TIMING: LOADING [mode] - Raw value:', sessionStorage.getItem(key));

// 2. LOG CLEAR OPERATIONS  
console.log('🧹 TIMING: Clearing all mode states at', new Date().toISOString());
console.log('🗑️ Cleared all mode states for environment:', shareUrl);

// 3. LOG WHAT'S ACTUALLY STORED
const storageContents = {};
for (let i = 0; i < sessionStorage.length; i++) {
  const key = sessionStorage.key(i);
  if (key?.startsWith('leerlab_')) {
    storageContents[key] = sessionStorage.getItem(key);
  }
}
console.log('📦 Current sessionStorage:', storageContents);

// 4. LOG TIMING AND CONTEXT
console.log('⏰ Operation at:', new Date().toISOString());
console.log('🎭 Context:', { shareUrl, isPreview, hasParams });
```

---

## 🔍 **Step 3: Compare Key Patterns**

### **Key Pattern Analysis**

Look for **mismatched storage keys** in your logs:

```bash
# ✅ GOOD - Consistent keys
🗑️ Cleared: leerlab_preview_practice_state  
🔍 Loading: leerlab_preview_practice_state

# ❌ BAD - Mismatched keys  
🗑️ Cleared: leerlab_preview_practice_state
🔍 Loading: leerlab_undefined_practice_state
```

### **Common Key Mismatch Causes**
1. **useParams() in different contexts**: Returns undefined in preview mode
2. **Props vs hooks**: Props are more reliable across contexts
3. **Default values**: Missing fallbacks for undefined parameters
4. **Component isolation**: Child components using different data sources

---

## 🎯 **Step 4: Identify Context Mismatches**

### **Context Checklist**

| Context | useParams() | URL Available | shareUrl Source |
|---------|-------------|---------------|-----------------|
| **Real App** | ✅ Works | ✅ Yes | URL parameter |
| **Preview Mode** | ❌ undefined | ❌ No | Props/hardcoded |
| **Testing** | ❌ undefined | ❌ No | Mock data |

### **Quick Fix Patterns**

```typescript
// ❌ PROBLEMATIC: Context-dependent
const params = useParams();
const shareUrl = params.shareUrl as string; // undefined in preview!

// ✅ BETTER: Props with fallback
function Component({ shareUrl = 'default' }: { shareUrl?: string }) {
  // shareUrl is always defined
}

// ✅ BEST: Explicit prop requirement
function Component({ shareUrl }: { shareUrl: string }) {
  // Parent must provide shareUrl
}
```

---

## 🛡️ **Step 5: Prevention Strategies**

### **1. Consistent Key Generation**
```typescript
// ✅ Centralized key generation
const getStorageKey = (shareUrl: string, mode: string, suffix: string = 'state') => 
  `leerlab_${shareUrl}_${mode}_${suffix}`;

// Use everywhere for consistency
const key = getStorageKey(shareUrl, 'practice');
```

### **2. Context-Aware Components**
```typescript
// ✅ Pass critical identifiers as props
<ChildComponent 
  shareUrl={shareUrl}  // Explicit, not from useParams
  mode={mode}
  // ... other props
/>
```

### **3. Debug Mode Toggle**
```typescript
const DEBUG_STORAGE = process.env.NODE_ENV === 'development';

if (DEBUG_STORAGE) {
  console.log('🔍 Storage operation:', { key, operation, context });
}
```

### **4. Comprehensive Testing**
- ✅ Test in **both preview and live modes**
- ✅ Test **repeated operations** (not just first-time)
- ✅ Test **mode switches** and **component re-renders**
- ✅ Add **integration tests** for storage operations

---

## 🚀 **Future Quick Debug Command**

**Copy-paste this into your component for instant storage debugging:**

```typescript
const debugSessionStorage = (operation: string, context: any) => {
  console.log(`🔍 ${operation} DEBUG:`, {
    context,
    timestamp: new Date().toISOString(),
    storage: Object.fromEntries(
      Array.from({ length: sessionStorage.length }, (_, i) => {
        const key = sessionStorage.key(i);
        return key?.startsWith('leerlab_') ? [key, sessionStorage.getItem(key)] : null;
      }).filter(Boolean)
    )
  });
};

// Use it everywhere
debugSessionStorage('BEFORE_CLEAR', { shareUrl, mode });
debugSessionStorage('AFTER_LOAD', { shareUrl, mode, loadedData });
```

---

## ✅ **Success Indicators**

You've fixed the race condition when:

1. **Consistent logs**: Same keys used for clear and load operations
2. **Context independence**: Works in both preview and live modes  
3. **Timing reliability**: Works on first AND subsequent operations
4. **Clean storage**: Only expected keys in sessionStorage

---

## 🔗 **BONUS: Component Prop Chain Debugging**

**Based on our v1.22.1 fix experience - Essential for React debugging!**

### **The Missing Link Problem**
Sometimes the bug isn't in the logic, but in **missing props in the component chain**:

```typescript
// ❌ BROKEN: Props don't automatically flow down
ParentComponent (shareUrl: 'preview')
  → ChildComponent (shareUrl: missing!)  ← BREAK POINT
    → GrandchildComponent (shareUrl: undefined)
```

### **Debug Strategy: Component Chain Tracing**

**1. Add Debug Logs at Every Level**
```typescript
// In every component that should receive the prop
console.log('🔍 [ComponentName] DEBUG: shareUrl prop received:', shareUrl);
```

**2. Expected vs Actual Prop Flow**
```typescript
// Expected chain
Component1 (✅ shareUrl: 'preview') 
  → Component2 (✅ shareUrl: 'preview')
    → Component3 (✅ shareUrl: 'preview')

// Actual broken chain  
Component1 (✅ shareUrl: 'preview')
  → Component2 (❌ shareUrl: undefined) ← MISSING PROP
    → Component3 (❌ shareUrl: undefined) ← INHERITED UNDEFINED
```

**3. TypeScript Will Help You**
```typescript
// ❌ This error reveals missing props
Property 'shareUrl' is missing in type '{ ... }' but required in type '{ ...; shareUrl: string; }'
```

### **Component Chain Checklist**

When adding new props to fix bugs:

- [ ] ✅ **Trace complete chain**: Map out Parent → Child → Grandchild hierarchy
- [ ] ✅ **Add prop to function signature**: `function Child({ ..., newProp }: { ...; newProp: string })`
- [ ] ✅ **Add prop to type definition**: Update the TypeScript interface  
- [ ] ✅ **Pass prop in parent calls**: `<Child newProp={newProp} />`
- [ ] ✅ **Add debug logging**: `console.log('🔍 DEBUG: newProp received:', newProp)`
- [ ] ✅ **Test both UI paths**: Different flows might use different component chains

### **Real Example from v1.22.1 Fix**

**Problem**: AI feedback worked, delete buttons worked, but they used different component paths!

```typescript
// Delete button path (✅ WORKING)
StudentInterface → FlashcardsActivity → PracticeMode

// AI feedback path (❌ BROKEN)  
StudentInterface → ActivityTabContent → ActivityContent → FlashcardsActivity → PracticeMode
                   ↑ Missing shareUrl prop here
```

**Solution**: Added `shareUrl` prop to ActivityTabContent and ActivityContent.

**Key Insight**: **Multiple UI paths** can lead to the same component through different routes!

---

**Remember**: The key insight is usually **context mismatches** or **incomplete prop chains** - different components using different sources for the same identifier! 