# React Hook Order Troubleshooting Guide v1.19.2

**Complete guide voor het voorkomen en oplossen van React Hook Order violations in LeerLab components.**

---

## 🚨 **Probleem: WriteMode Hook Order Violation**

### **Symptomen**
```
Console Error:
React has detected a change in the order of Hooks called by WriteMode.
This will lead to bugs and errors if not fixed.

Runtime Error:
Rendered more hooks than during the previous render.
```

### **Root Cause Analysis**
De WriteMode component had **inconsistente hook volgorde** tussen renders:

**❌ FOUT Pattern:**
```typescript
function WriteMode() {
  // 1. useParams() ✅
  // 2. useModeState() ✅
  // 3. useMemo() ✅
  // ... andere code ...
  // 13. useState(isChecking) ❌ VEEL TE LAAT!
  // 14. useState(lastWriteMode) ❌ VEEL TE LAAT!
  // 15. useRef() ❌ VEEL TE LAAT!
}
```

---

## ✅ **Oplossing: PracticeMode Pattern Kopiëren**

### **Correct Hook Pattern:**
```typescript
function WriteMode() {
  // 🔗 1. EERST: useParams()
  const params = useParams();
  
  // 🧠 2. DAARNA: Alle useState calls
  const [isChecking, setIsChecking] = useState(false);
  const [lastWriteMode, setLastWriteMode] = useState(null);
  
  // 🛡️ 3. DAARNA: Alle useRef calls  
  const writeModeSwitchTimeoutRef = useRef(undefined);
  
  // 🧹 4. DAARNA: Cleanup useEffect
  useEffect(() => {
    return () => {
      if (writeModeSwitchTimeoutRef.current) {
        window.clearTimeout(writeModeSwitchTimeoutRef.current);
      }
    };
  }, []);
  
  // 💾 5. DAARNA: Custom hooks (useModeState)
  const { state, setState, isLoaded } = useModeState(...);
  
  // 🧠 6. DAARNA: useMemo calls
  const persistentState = useMemo(...);
  
  // 🔄 7. TENSLOTTE: Andere useEffect calls
  useEffect(() => { /* shuffling logic */ }, [isLoaded, flashcardMode]);
}
```

---

## 🛡️ **Preventie: Best Practices**

### **1. Hook Organization Rules**
- **useState**: Altijd aan het BEGIN van component
- **useRef**: Direct na useState calls
- **useEffect**: Cleanup effects direct na useRef
- **Custom Hooks**: Na basis React hooks
- **useMemo/useCallback**: Na custom hooks
- **Andere useEffect**: Als laatste

### **2. Anti-Patterns Te Vermijden**
```typescript
// ❌ NOOIT: useState midden in component
function BadComponent() {
  const data = useMemo(...);
  // ... andere code ...
  const [state, setState] = useState(); // ❌ TE LAAT!
}

// ❌ NOOIT: State updates tijdens render
function BadComponent() {
  if (!data) {
    setState(defaultData); // ❌ INFINITE LOOP!
  }
}

// ❌ NOOIT: Dubbele destructuring met function calls
const { data = processData() } = obj1; // ❌ Function call in fallback
const { data = [] } = obj2; // ❌ Different fallback type
```

### **3. Goede Patterns**
```typescript
// ✅ GOED: Alle hooks aan begin
function GoodComponent() {
  const [state, setState] = useState(initial);
  const ref = useRef(null);
  
  useEffect(() => {
    // cleanup logic
  }, []);
  
  const memoValue = useMemo(...);
  
  // Render logic...
}

// ✅ GOED: State updates in useEffect
useEffect(() => {
  if (!data) {
    setState(defaultData);
  }
}, [data]);

// ✅ GOED: Consistente destructuring
const currentData = getData();
const { value = defaultValue } = currentData || defaultFallback;
```

---

## 🔍 **Debugging Technieken**

### **1. React Error Analysis**
React toont EXACTE hook count verschillen:
```
Previous render     Next render
1. useContext      useContext
2. useState        useState  
3. useState        useState
4. useRef          useRef
5. undefined       useState  ← EXTRA HOOK!
```

### **2. Comparative Analysis**
- **Find Working Component**: PracticeMode werkte perfect
- **Compare Structure**: Side-by-side hook volgorde vergelijking
- **Copy Pattern**: Exact dezelfde structure overnemen

### **3. Systematic Testing**
1. **Isolate Problem**: Identificeer welke hooks probleem veroorzaken
2. **Move Incrementally**: Verplaats hooks één voor één naar juiste positie
3. **Test Each Step**: Server restart en test na elke wijziging
4. **Validate Fix**: Volledige functionaliteit test

---

## 📊 **Impact Assessment**

### **Voor de Fix:**
- ❌ WriteMode volledig onbruikbaar
- ❌ React crashes bij component loading
- ❌ Infinite re-render loops
- ❌ Development workflow geblokkeerd

### **Na de Fix:**
- ✅ WriteMode 100% functioneel
- ✅ Zero hook order violations
- ✅ Stable component loading
- ✅ Complete feature parity met PracticeMode

---

## 🎯 **Future Prevention**

### **Development Checklist:**
- [ ] Alle useState calls aan begin van component?
- [ ] Alle useRef calls direct na useState?
- [ ] Cleanup useEffect aanwezig?
- [ ] Geen function calls in destructuring fallbacks?
- [ ] Geen state updates tijdens render?
- [ ] Component volgt bestaande werkende pattern?

### **Code Review Focus:**
1. **Hook Organization**: Volgorde controle
2. **Destructuring Safety**: Fallback consistency
3. **useEffect Dependencies**: Correct dependency arrays
4. **State Update Timing**: Alleen in useEffect of event handlers

---

## 💡 **Key Takeaways**

1. **React Hooks hebben strikte regels** - geen uitzonderingen
2. **Consistency is critical** - gebruik bewezen patterns
3. **Working examples zijn goud waard** - kopieer wat werkt
4. **Systematic debugging** - stap voor stap aanpak werkt
5. **Prevention > Cure** - goede organization voorkomt problemen

> *"De Rules of Hooks zijn niet suggesties - ze zijn fundamentele requirements voor stabiele React components!"* 