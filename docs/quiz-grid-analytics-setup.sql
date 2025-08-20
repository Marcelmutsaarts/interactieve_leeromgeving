-- ===============================================
-- QUIZ GRID ANALYTICS SETUP - OPTIONEEL
-- Alleen uitvoeren als je student analytics wilt
-- ===============================================

-- Maak analytics tabel voor student prestaties (anoniem)
CREATE TABLE IF NOT EXISTS quiz_grid_analytics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  environment_id UUID REFERENCES environments(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL,
  level_attempted INTEGER CHECK (level_attempted BETWEEN 1 AND 6),
  variant_attempted CHAR(1) CHECK (variant_attempted IN ('A', 'B')),
  score INTEGER CHECK (score BETWEEN 0 AND 100),
  time_spent INTEGER,
  completed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  special_powers_used TEXT[]
);

-- Voeg indexes toe voor betere performance
CREATE INDEX IF NOT EXISTS idx_quiz_analytics_environment 
ON quiz_grid_analytics(environment_id);

CREATE INDEX IF NOT EXISTS idx_quiz_analytics_completed_at 
ON quiz_grid_analytics(completed_at);

-- Voeg comment toe
COMMENT ON TABLE quiz_grid_analytics IS 
'Anonymous analytics for Quiz Grid usage patterns and student performance tracking';

-- ===============================================
-- KLAAR! Analytics tabel is nu beschikbaar 📊
-- ===============================================