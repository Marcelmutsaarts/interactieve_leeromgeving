-- ===============================================
-- QUIZ GRID MIGRATION voor LEARNING_ENVIRONMENTS TABLE
-- ===============================================
-- 
-- Dit script voegt quiz_grid_content ondersteuning toe aan de
-- bestaande learning_environments tabel die door alle andere 
-- activiteiten wordt gebruikt.
--
-- Voer dit uit in Supabase SQL Editor

-- Stap 1: Voeg quiz_grid_content kolom toe aan learning_environments
ALTER TABLE learning_environments 
ADD COLUMN IF NOT EXISTS quiz_grid_content JSONB;

-- Stap 2: Voeg index toe voor betere query performance
CREATE INDEX IF NOT EXISTS idx_learning_environments_quiz_grid 
ON learning_environments USING GIN (quiz_grid_content);

-- Stap 3: Voeg comment toe voor documentatie
COMMENT ON COLUMN learning_environments.quiz_grid_content IS 
'JSONB storage for complete 6-level RTTI Quiz Grid content including all variants, metadata, and configuration settings';

-- Stap 4: Verificatie query (optioneel - voor debugging)
-- SELECT 
--   column_name, 
--   data_type, 
--   is_nullable,
--   column_default
-- FROM information_schema.columns 
-- WHERE table_name = 'learning_environments' 
--   AND column_name = 'quiz_grid_content';

-- ===============================================
-- RESULTAAT: learning_environments tabel heeft nu:
-- - Alle bestaande kolommen (title, description, etc.)
-- - quiz_grid_content JSONB kolom
-- - Performance index voor quiz grid queries
-- ===============================================

-- 🎯 Quiz Grid is nu volledig geïntegreerd in de hoofdtabel!