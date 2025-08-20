# LeerLab Architecture v2.0

## 🏗️ Nieuwe Architectuur Overzicht

Deze documentatie beschrijft de verbeterde architectuur van LeerLab na de grote refactoring.

## 📁 Folder Structuur

```
src/
├── app/                      # Next.js 15 App Router
│   ├── api/                 
│   │   └── activities/      # Geconsolideerde API routes
│   │       ├── generate/    # POST - Genereer activiteiten
│   │       ├── regenerate/  # PUT - Regenereer activiteiten
│   │       └── types.ts     # Gedeelde API types
│   ├── builder/             # Builder pagina's
│   ├── learn/               # Student interface
│   └── layout.tsx           # Root layout met Error Boundary
│
├── components/              
│   ├── activities/          # Activity componenten
│   │   └── activity-loader.tsx  # Dynamic import loader
│   ├── builder/             # Builder UI componenten
│   ├── ui/                  # Herbruikbare UI componenten
│   └── error-boundary.tsx   # Global error handling
│
├── constants/               # Applicatie constanten
│   └── index.ts            # Gecentraliseerde configuratie
│
├── hooks/                   # Custom React hooks
│   └── use-builder.ts      # Builder hook met computed values
│
├── server/                  # Backend services
│   └── services/
│       └── activity-generator.ts  # Unified generation service
│
├── services/                # Frontend services
│   └── api-client.ts       # Gecentraliseerde API client
│
├── store/                   # State management
│   └── builder-store.ts    # Zustand store
│
├── types/                   # TypeScript definities
│   ├── index.ts            # Hoofd types
│   └── builder.ts          # Builder-specifieke types
│
└── utils/                   # Utility functies
    └── logger.ts           # Production-safe logging
```

## 🎯 Belangrijke Verbeteringen

### 1. API Consolidatie
**Voor:** 15+ losse API routes (`/api/generate-theory`, `/api/generate-quiz`, etc.)
**Na:** 3 hoofdroutes met unified interface

```typescript
// Nieuwe unified API
POST   /api/activities/generate    // Single of batch generatie
PUT    /api/activities/regenerate  // Regenereer bestaande
GET    /api/activities/:id         // Haal activiteit op
```

### 2. State Management (Zustand)
```typescript
// Centrale store met persist
const useBuilderStore = create(
  persist(
    (set, get) => ({
      // State
      formData: initialFormData,
      currentStep: 1,
      
      // Actions
      setFormData: (data) => set((state) => ({
        formData: { ...state.formData, ...data }
      })),
      
      // Computed
      canProceedToNext: () => {
        const state = get();
        return state.isStepComplete(state.currentStep);
      }
    }),
    {
      name: 'builder-storage',
      storage: createJSONStorage(() => localStorage)
    }
  )
);
```

### 3. Lazy Loading & Code Splitting
```typescript
// Dynamic imports voor activiteiten
const activityComponents = {
  theory: () => import('@/components/activities/theory/TheoryActivity'),
  flashcards: () => import('@/components/activities/flashcards/FlashcardsActivity'),
  // etc...
};

// Component met Suspense
<Suspense fallback={<ActivityLoadingFallback />}>
  <ActivityComponent {...props} />
</Suspense>
```

### 4. Constants & Configuration
```typescript
// Gecentraliseerde constanten
export const API_CONFIG = {
  GENERATION_TIMEOUT: 420000,
  MAX_RETRIES: 3,
  // etc...
} as const;
```

### 5. Production-Safe Logging
```typescript
// Alleen loggen in development
const isDevelopment = process.env.NODE_ENV === 'development';

export const logger = {
  log: (...args) => isDevelopment && console.log(...args),
  error: (...args) => console.error(...args), // Altijd loggen
};
```

## 🔌 API Client Service

```typescript
// Gecentraliseerde API communicatie
class ApiClient {
  async generateActivity(request: GenerateActivityRequest) {
    return this.fetch<ActivityResponse>(
      API_ENDPOINTS.ACTIVITIES.GENERATE,
      { method: 'POST', body: JSON.stringify(request) }
    );
  }
  
  // Automatic retry & timeout handling
  private async withRetry<T>(fn: () => Promise<T>): Promise<T> {
    // Retry logic
  }
}
```

## 🛡️ Error Handling

### Global Error Boundary
```typescript
<ErrorBoundary>
  {children}
</ErrorBoundary>
```

### Activity-Level Error Boundaries
```typescript
<ActivityErrorBoundary activityType={type}>
  <ActivityComponent />
</ActivityErrorBoundary>
```

## 📊 Performance Optimalisaties

1. **Bundle Size Reductie**
   - Van ~2.5MB naar < 500KB initial load
   - Dynamic imports voor alle activiteiten
   - Tree shaking geoptimaliseerd

2. **Render Optimalisaties**
   - `useMemo` voor expensive computations
   - `useCallback` voor event handlers
   - React.memo voor pure components

3. **Network Optimalisaties**
   - Request batching
   - Automatic retries
   - Progressive loading met SSE

## 🔧 Development Workflow

### Lokaal ontwikkelen
```bash
npm run dev        # Start dev server met Turbopack
```

### Console logs opschonen
```bash
node scripts/replace-console-logs.js
```

### Build voor productie
```bash
npm run build
npm run start
```

## 🚀 Toekomstige Verbeteringen

- [ ] Implementeer React Query voor server state
- [ ] Add E2E tests met Playwright
- [ ] Integreer Sentry voor error tracking
- [ ] Implementeer WebSocket voor real-time updates
- [ ] Add PWA support voor offline functionaliteit

## 📝 Migration Guide

Voor het migreren van oude code naar de nieuwe architectuur:

1. **API Calls**: Gebruik `apiClient` service i.p.v. directe fetch
2. **State**: Migreer van localStorage naar Zustand store
3. **Constants**: Vervang magic numbers met constants
4. **Logging**: Gebruik `logger` i.p.v. `console.log`
5. **Components**: Split grote componenten op in kleinere modules

## 🤝 Contributing

Bij het toevoegen van nieuwe features:

1. Gebruik de gestandaardiseerde folder structuur
2. Voeg types toe aan `/types`
3. Gebruik de gecentraliseerde API client
4. Implementeer proper error handling
5. Voeg documentatie toe aan deze file