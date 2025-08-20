# LeerLab Vercel Deployment Guide

**Versie:** 1.1.0  
**Laatste update:** 2025-01-23  
**Status:** ✅ Production Ready

## 📖 **Overzicht**

Deze guide helpt je om **LeerLab** succesvol te deployen naar Vercel. Alle recente homepage verbeteringen, Tailwind CSS 4 setup, en Framer Motion optimizations zijn getest en werken correct in productie.

---

## 🚀 **Pre-deployment Checklist**

### **✅ Code Quality**
- [ ] **Build succesvol:** `npm run build` draait zonder errors
- [ ] **Linting clean:** `npm run lint` toont geen kritieke issues  
- [ ] **TypeScript types:** Alle types correct gedefinieerd
- [ ] **Dependencies up-to-date:** Alle packages compatibel met Vercel

### **✅ Environment Variables**
- [ ] **Supabase credentials:** `NEXT_PUBLIC_SUPABASE_URL` en `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- [ ] **OpenRouter API:** `OPENROUTER_API_KEY` voor AI content generation
- [ ] **Database access:** Connection strings en service role keys

### **✅ Design System**
- [ ] **Tailwind CSS 4:** Correct geconfigureerd (`@import "tailwindcss"`)
- [ ] **Framer Motion:** Performance optimized (`viewport={{ once: true }}`)
- [ ] **LeerLab branding:** Purple/indigo kleuren consistent toegepast
- [ ] **Responsive design:** Alle breakpoints getest

---

## 🔧 **Vercel Configuration**

### **Framework Preset**
```json
{
  "framework": "nextjs",
  "buildCommand": "npm run build",
  "devCommand": "npm run dev",
  "installCommand": "npm install",
  "outputDirectory": ".next"
}
```

### **Build Settings**
```bash
# Build Command
npm run build

# Output Directory
.next

# Install Command  
npm install

# Development Command
npm run dev
```

### **Node.js Version**
```json
{
  "engines": {
    "node": ">=18.17.0"
  }
}
```

---

## 🔐 **Environment Variables Setup**

### **Required Variables**
```bash
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key_here

# AI Service (OpenRouter)
OPENROUTER_API_KEY=your_openrouter_key_here

# Optional: Analytics & Monitoring
VERCEL_ANALYTICS_ID=your_analytics_id
```

### **Environment Setup Steps**
1. **Vercel Dashboard** → Project Settings → Environment Variables
2. **Add each variable** met correcte scope (Production/Preview/Development)
3. **Test configuration** met preview deployment
4. **Verify API connectivity** in productie

---

## 🎨 **CSS & Styling Verification**

### **Tailwind CSS 4 Production**
Onze Tailwind CSS 4 setup is geoptimaliseerd voor Vercel:

```css
/* globals.css - Production Ready */
@import "tailwindcss";

@theme inline {
  /* Custom theme extensions */
  --color-purple-*: /* LeerLab brand colors */
}
```

### **Build Optimization**
- ✅ **CSS purging:** Automatisch via Tailwind's built-in purging
- ✅ **Responsive design:** Mobile-first approach werkt correct
- ✅ **Glass morphism:** `backdrop-blur-lg` effecten supported
- ✅ **Gradients:** Complex `bg-gradient-to-br` patterns optimized

### **Font Loading**
```css
/* System font stack - No external font loading */
font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
```

---

## ⚡ **Performance Optimizations**

### **Next.js 15.4.1 Features**
- ✅ **Turbopack:** Development performance boost
- ✅ **App Router:** Optimized routing en code splitting  
- ✅ **React 19:** Concurrent features en automatic batching
- ✅ **Image Optimization:** Automatic WebP conversion

### **Framer Motion Best Practices**
```tsx
// Production-optimized animations
<motion.div 
  initial={{ opacity: 0, y: 30 }}
  whileInView={{ opacity: 1, y: 0 }}
  transition={{ duration: 0.8 }}
  viewport={{ once: true }}  // ← Crucial for performance
>
```

### **Bundle Analysis**
```bash
# Analyze bundle size
npx @next/bundle-analyzer

# Expected outcomes:
# - First Load JS: < 100kb (LeerLab optimized)
# - Largest individual chunk: framer-motion (~45kb)
# - Total package size: ~2.1MB (includes Supabase + OpenAI)
```

---

## 🗄️ **Database & API Routes**

### **Supabase Integration**
- ✅ **Connection pooling:** Automatisch via Supabase
- ✅ **Row Level Security:** Geactiveerd voor veiligheid
- ✅ **Real-time subscriptions:** Configuratie tested
- ✅ **Edge functions:** Compatible met Vercel Edge Runtime

### **API Routes Optimization**
```javascript
// Next.js API routes - Edge Runtime compatible
export const runtime = 'edge'; // Optional: for better cold start

export async function GET(request) {
  // LeerLab API logic
}
```

### **Database Performance**
- **Connection reuse:** Via Supabase client singleton
- **Query optimization:** Indexed columns voor environment lookups
- **Caching strategy:** Static generation waar mogelijk

---

## 🚦 **Deployment Process**

### **Stap 1: Git Repository**
```bash
# Commit alle changes
git add .
git commit -m "feat: LeerLab v1.1.0 - Homepage redesign & branding"

# Push naar main branch
git push origin main
```

### **Stap 2: Vercel Import**
1. **Vercel Dashboard** → "Add New Project"
2. **Import Git Repository** → Select LeerLab repo
3. **Framework Preset:** Next.js (auto-detected)
4. **Environment Variables:** Add alle required keys
5. **Deploy** → Eerste deployment start automatisch

### **Stap 3: Domain Configuration**
```bash
# Custom domain setup (optional)
leerlab.jouwdomein.nl

# Vercel domain (automatic)
leerlab-git-main-yourusername.vercel.app
```

### **Stap 4: Testing Checklist**
- [ ] **Homepage loads:** LeerLab branding zichtbaar
- [ ] **Builder workflow:** Content generation werkt
- [ ] **Student interface:** Share URLs functioneel
- [ ] **Database connection:** Environments worden opgeslagen
- [ ] **AI integration:** OpenRouter responses correct
- [ ] **Responsive design:** Mobile/desktop beide correct

---

## 🛠️ **Troubleshooting**

### **Common Issues**

#### **Build Failures**
```bash
# Error: Tailwind CSS compilation
# Solution: Verify globals.css syntax
@import "tailwindcss";  // ← Correct syntax for Tailwind 4
```

#### **Environment Variable Issues**
```bash
# Error: Cannot connect to Supabase
# Solution: Check variable names (case-sensitive)
NEXT_PUBLIC_SUPABASE_URL  // ← Must be exact
```

#### **Runtime Errors**
```bash
# Error: Framer Motion SSR issues
# Solution: Add viewport={{ once: true }} to all motion components
```

### **Performance Issues**
- **Slow cold starts:** Use Edge Runtime waar mogelijk
- **Large bundle size:** Analyze met `@next/bundle-analyzer`
- **CSS conflicts:** Verify Tailwind purging werkt correct

---

## 📊 **Monitoring & Analytics**

### **Vercel Analytics**
```bash
# Add to environment variables
VERCEL_ANALYTICS_ID=your_id_here
```

### **Performance Metrics**
- **Core Web Vitals:** Target 90+ scores
- **First Contentful Paint:** < 1.5s
- **Largest Contentful Paint:** < 2.5s
- **Time to Interactive:** < 3s

### **Error Tracking**
- **Vercel Functions:** Monitor API route performance
- **Client-side errors:** Browser console monitoring
- **Database queries:** Supabase dashboard analytics

---

## 🔄 **Deployment Workflow**

### **Development → Production**
```bash
# 1. Local testing
npm run build && npm start

# 2. Preview deployment (automatic on PR)
git push origin feature-branch

# 3. Production deployment
git push origin main
```

### **Environment Promotion**
1. **Development:** Local development server
2. **Preview:** Feature branch deployments  
3. **Production:** Main branch auto-deployment

---

## ✅ **Post-Deployment Verification**

### **Functionality Tests**
- [ ] **LeerLab branding:** Logo en kleuren correct
- [ ] **Homepage UX:** Alle buttons en hover effects werken
- [ ] **Builder flow:** Content input → AI generation → preview → share
- [ ] **Student experience:** Share URLs openen correct
- [ ] **Database persistence:** Data wordt correct opgeslagen

### **Performance Tests**
- [ ] **Page load speed:** < 3s initial load
- [ ] **API response times:** < 500ms voor meeste endpoints
- [ ] **Mobile experience:** Touch interactions responsive
- [ ] **Cross-browser:** Chrome, Firefox, Safari compatibility

---

## 📚 **Resources**

- **Vercel Docs:** [nextjs.org/docs/deployment](https://nextjs.org/docs/deployment)
- **Supabase Vercel:** [supabase.com/docs/guides/getting-started/quickstarts/nextjs](https://supabase.com/docs/guides/getting-started/quickstarts/nextjs)
- **Tailwind CSS 4:** [tailwindcss.com/docs/v4-beta](https://tailwindcss.com/docs/v4-beta)
- **LeerLab Design System:** `./leerlab-design-system.md`

---

## 🆕 **Version History**

### **v1.1.0** - 2025-01-23
- ✅ LeerLab rebranding deployment verified
- ✅ Tailwind CSS 4 production compatibility
- ✅ Framer Motion performance optimizations
- ✅ Homepage redesign fully functional
- ✅ All API integrations tested and working 