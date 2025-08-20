-- ===============================================
-- 🚨 DEPRECATED: QUIZ GRID DATABASE SETUP
-- ===============================================
-- 
-- ⚠️  DIT BESTAND IS NIET MEER GELDIG!
-- 
-- Gebruik in plaats daarvan:
-- docs/quiz-grid-learning-environments-migration.sql
--
-- Reden: Quiz Grid moet worden opgeslagen in de learning_environments
-- tabel die door alle andere activiteiten wordt gebruikt, niet in een
-- aparte 'environments' tabel.
--
-- Voor meer informatie, zie de nieuwe migratie file.
-- ===============================================

-- Het onderstaande wordt NIET meer gebruikt:

-- Stap 1: Maak environments tabel aan als deze nog niet bestaat
CREATE TABLE IF NOT EXISTS environments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Content fields
  content JSONB,
  
  -- Customization fields  
  primary_color TEXT DEFAULT '#7C3AED',
  secondary_color TEXT,
  text_color TEXT DEFAULT 'white',
  teacher_name TEXT,
  school_name TEXT,
  
  -- Settings
  difficulty TEXT DEFAULT 'medium',
  education_level TEXT,
  target_audience TEXT,
  
  -- Quiz Grid content (nieuw!)
  quiz_grid_content JSONB
);

-- Stap 2: Als environments tabel al bestond, voeg quiz_grid_content kolom toe
ALTER TABLE environments 
ADD COLUMN IF NOT EXISTS quiz_grid_content JSONB;

-- Stap 3: Voeg index toe voor betere performance
CREATE INDEX IF NOT EXISTS idx_environments_quiz_grid 
ON environments USING GIN (quiz_grid_content);

-- Stap 4: Voeg index toe voor algemene queries
CREATE INDEX IF NOT EXISTS idx_environments_created_at 
ON environments(created_at);

-- Stap 5: Voeg comments toe voor documentatie
COMMENT ON TABLE environments IS 
'Main table storing LeerLab learning environments with content and quiz grids';

COMMENT ON COLUMN environments.quiz_grid_content IS 
'JSONB storage for complete 6-level RTTI Quiz Grid content including all variants and metadata';

-- ===============================================
-- ⚠️  GEBRUIK NIET! Zie de nieuwe migratie file!
-- ===============================================