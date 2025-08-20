# Supabase Setup Handleiding

> **Complete setup instructies voor de Interactieve Leeromgeving Bouwer database**

## 🎯 **Overzicht**

We gebruiken **Supabase** als onze PostgreSQL database voor:
- ✅ Leeromgevingen opslaan (`learning_environments`)
- ✅ Score tracking (`rankings`) 
- ✅ Builder feedback (`builder_feedback`)
- ✅ Anonieme toegang via Row Level Security
- ✅ Real-time leaderboards

## 🚀 **Stap 1: Supabase Project Aanmaken**

### Via Supabase Dashboard
1. Ga naar [supabase.com](https://supabase.com)
2. Klik **"Start your project"**
3. Sign in met GitHub/Google
4. Klik **"New Project"**
5. Kies organisatie en vul in:
   - **Name**: `interactieve-leeromgeving-v3`
   - **Database Password**: (genereer sterke password)
   - **Region**: `West Europe (eu-west-1)` (dichtstbij Nederland)
6. Klik **"Create new project"**

⏱️ **Database setup duurt ~2 minuten**

## 🔧 **Stap 2: Database Schema Installeren**

### SQL Editor Gebruiken
1. Ga naar je Supabase project dashboard
2. Klik **"SQL Editor"** in sidebar
3. Klik **"New query"**
4. Kopieer de VOLLEDIGE inhoud van `docs/database-schema.sql`
5. Plak in SQL editor
6. Klik **"Run"** (▶️)

### ✅ **Verificatie**
Check of deze tabellen zijn aangemaakt:
- `learning_environments`
- `rankings` 
- `builder_feedback`

## 🔑 **Stap 3: API Keys Ophalen**

### Project Settings
1. Ga naar **"Settings"** → **"API"**
2. Kopieer deze waarden:

```
Project URL: https://xxxxxx.supabase.co
anon public key: eyJ...
service_role key: eyJ... (geheim!)
```

## 🌍 **Stap 4: Environment Variables**

### .env.local Aanmaken
Maak bestand `.env.local` in project root:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key_here

# Server-side only (optioneel voor nu)
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# OpenRouter AI (later toevoegen)
OPENROUTER_API_KEY=your_openrouter_key

# App URL
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

⚠️ **BELANGRIJK**: Voeg `.env.local` toe aan `.gitignore`!

## 🧪 **Stap 5: Connection Test**

### Via Browser
Start development server:
```bash
npm run dev
```

Test API endpoints:
- **Health check**: http://localhost:3000/api/health
- **Verwacht response**:
```json
{
  "status": "ok",
  "timestamp": "2024-12-XX...",
  "database": "connected",
  "environment": "development"
}
```

### Via Code
Test in je browser console:
```javascript
// Test API call
fetch('/api/health')
  .then(r => r.json())
  .then(console.log);
```

## 📊 **Database Schema Details**

### 🏠 **learning_environments**
```sql
- id (uuid, primary key)
- title (text) - Naam van leeromgeving
- description (text, nullable)
- source_content (text) - Originele input
- source_type (enum: prompt|text|file)
- file_name (text, nullable)
- activities (jsonb) - Gegenereerde activiteiten  
- customization (jsonb) - Personalisatie
- share_url (text, unique) - Voor delen
- created_at, updated_at (timestamps)
```

### 🏆 **rankings**
```sql
- id (uuid, primary key)
- environment_id (foreign key)
- activity_id (text) - References ActivityDefinition.id
- player_name (text)
- score, max_score (integers)
- time_spent (integer, seconds)
- completed_at, created_at (timestamps)
```

### 💬 **builder_feedback**
```sql
- id (uuid, primary key)
- environment_id (foreign key)  
- version (integer)
- feedback (text)
- suggested_changes (text array)
- created_at (timestamp)
```

## 🔒 **Security Setup (Row Level Security)**

### Automatisch Geconfigureerd
- ✅ **Publieke leestoegang** - iedereen kan leeromgevingen bekijken
- ✅ **Anoniem aanmaken** - geen account nodig voor builders
- ✅ **Score toevoegen** - studenten kunnen scores opslaan
- ✅ **Geen updates** - leeromgevingen zijn immutable na aanmaak

### Custom Policies (indien nodig)
```sql
-- Voorbeeld: Alleen scores van laatste 30 dagen
CREATE POLICY "Recent rankings only" ON rankings
FOR SELECT USING (created_at > now() - interval '30 days');
```

## 🚀 **API Endpoints**

### ✅ **Beschikbare Routes**

| Endpoint | Method | Beschrijving |
|----------|--------|--------------|
| `/api/health` | GET | Database connectivity test |
| `/api/environments` | POST | Nieuwe leeromgeving aanmaken |
| `/api/environments/[shareUrl]` | GET | Leeromgeving ophalen |
| `/api/rankings` | POST | Score toevoegen |
| `/api/leaderboard/[envId]/[actId]` | GET | Leaderboard ophalen |

### 📝 **Voorbeeld API Calls**

#### Leeromgeving Aanmaken
```javascript
const response = await fetch('/api/environments', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    title: "Franse Revolutie",
    sourceContent: "Leer over de Franse Revolutie...",
    sourceType: "prompt",
    activities: [...],
    customization: {...}
  })
});
```

#### Score Toevoegen  
```javascript
const response = await fetch('/api/rankings', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    environmentId: "uuid-here",
    activityId: "quiz",
    playerName: "Jan",
    score: 8,
    maxScore: 10,
    timeSpent: 120
  })
});
```

## 🔧 **Troubleshooting**

### ❌ **Database Connection Failed**
- Check environment variables in `.env.local`
- Verify Supabase project URL en keys
- Check internet connectivity

### ❌ **Tables Not Found**  
- Run `docs/database-schema.sql` opnieuw
- Check SQL Editor voor errors
- Verify table names in Database tab

### ❌ **CORS Errors**
- Check `NEXT_PUBLIC_APP_URL` in environment
- Verify Supabase project settings
- Test lokaal op `localhost:3000`

### ❌ **RLS Policy Errors**
- Check Row Level Security settings
- Test queries in SQL Editor
- Verify policy configuration

## 📈 **Database Monitoring**

### Supabase Dashboard
- **Database** → **Tables** - bekijk data
- **Database** → **Logs** - debug queries  
- **API** → **Logs** - monitor API calls
- **Settings** → **Usage** - track quotas

### Custom Queries
```sql
-- Aantal leeromgevingen per dag
SELECT date(created_at), COUNT(*) 
FROM learning_environments 
GROUP BY date(created_at) 
ORDER BY date DESC;

-- Top 10 scores per activiteit
SELECT activity_id, AVG(score::float/max_score*100) as avg_percentage
FROM rankings 
GROUP BY activity_id 
ORDER BY avg_percentage DESC;
```

## 🎉 **Setup Voltooid!**

✅ **Database schema geïnstalleerd**  
✅ **API routes werkend**  
✅ **Environment variables geconfigureerd**  
✅ **Security policies actief**  

**Volgende stap**: Ga door naar Fase 2 - AI Integration! 🚀 