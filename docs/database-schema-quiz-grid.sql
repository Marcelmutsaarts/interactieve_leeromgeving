-- ===============================================
-- LeerLab Quiz Grid Database Schema Extension
-- v1.24.0 - RTTI Learning Matrix System
-- ===============================================

-- Extend environments table to store Quiz Grid content
ALTER TABLE environments 
ADD COLUMN IF NOT EXISTS quiz_grid_content JSONB;

-- Add index for Quiz Grid content queries
CREATE INDEX IF NOT EXISTS idx_environments_quiz_grid 
ON environments USING GIN (quiz_grid_content);

-- Comment on the new column
COMMENT ON COLUMN environments.quiz_grid_content IS 
'JSONB storage for complete 6-level RTTI Quiz Grid content including all variants and metadata';

-- ===============================================
-- Quiz Grid Content Structure Example
-- ===============================================

/*
Example quiz_grid_content JSONB structure:
{
  "sourceContent": "Marktvormen in de economie...",
  "subject": "Marktvormen",
  "gridLevels": {
    "level1": {
      "type": "reproduction_mc",
      "name": "Reproductie - Multiple Choice",
      "description": "Toets je basiskennis van marktvormen met multiple choice vragen",
      "quizA": {
        "id": "A",
        "questions": [
          {
            "id": "l1a_q1",
            "questionType": "multiple_choice",
            "question": "Wat is een monopolie?",
            "options": [
              "Een markt met veel aanbieders",
              "Een markt met één aanbieder",
              "Een markt met twee aanbieders",
              "Een markt zonder aanbieders"
            ],
            "correctAnswer": "Een markt met één aanbieder",
            "explanation": "Een monopolie wordt gekenmerkt door één enkele aanbieder die de gehele markt beheerst.",
            "difficulty": 1,
            "points": 10,
            "timeEstimate": 30
          }
          // ... 9 more questions
        ],
        "estimatedDuration": 8,
        "generatedAt": "2025-01-29T10:00:00Z"
      },
      "quizB": {
        // Similar structure with 10 different questions
      }
    },
    "level2": {
      "type": "reproduction_writing",
      "name": "Reproductie - Schrijven", 
      "description": "Beschrijf concepten in je eigen woorden",
      "quizA": {
        "id": "A",
        "questions": [
          {
            "id": "l2a_q1",
            "questionType": "writing",
            "question": "Leg in je eigen woorden uit wat volkomen concurrentie is.",
            "idealAnswer": "Volkomen concurrentie is een marktvorm waarbij er zeer veel aanbieders en vragers zijn, het product homogeen is, er vrije toe- en uittreding mogelijk is, en alle marktpartijen volledige informatie hebben.",
            "assessmentCriteria": [
              "Noemt veel aanbieders en vragers",
              "Benoemd homogeen product",
              "Vermeldt vrije toe/uittreding",
              "Noemt volledige informatie"
            ],
            "difficulty": 2,
            "points": 15,
            "timeEstimate": 120
          }
          // ... 9 more questions  
        ]
      }
    }
    // ... levels 3-6
  },
  "metadata": {
    "generatedAt": "2025-01-29T10:00:00Z",
    "aiModel": "gemini-flash-2.0",
    "tokenUsage": 15420,
    "subject": "Marktvormen",
    "totalQuestions": 120,
    "estimatedTotalDuration": 180,
    "difficultyDistribution": {
      "level1": 1,
      "level2": 2, 
      "level3": 3,
      "level4": 4,
      "level5": 5,
      "level6": 5
    }
  }
}
*/

-- ===============================================
-- Optional: Analytics table for Quiz Grid usage
-- ===============================================

-- Table to store anonymous quiz grid analytics (optional)
CREATE TABLE IF NOT EXISTS quiz_grid_analytics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  environment_id UUID REFERENCES environments(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL, -- Anonymous UUID from localStorage
  level_attempted INTEGER CHECK (level_attempted BETWEEN 1 AND 6),
  variant_attempted CHAR(1) CHECK (variant_attempted IN ('A', 'B')),
  score INTEGER CHECK (score BETWEEN 0 AND 100),
  time_spent INTEGER, -- seconds
  completed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  special_powers_used TEXT[] -- Array of power IDs used
);

-- Create indexes for quiz_grid_analytics table
CREATE INDEX IF NOT EXISTS idx_quiz_analytics_environment 
ON quiz_grid_analytics(environment_id);

CREATE INDEX IF NOT EXISTS idx_quiz_analytics_completed_at 
ON quiz_grid_analytics(completed_at);

CREATE INDEX IF NOT EXISTS idx_quiz_analytics_level 
ON quiz_grid_analytics(level_attempted);

CREATE INDEX IF NOT EXISTS idx_quiz_analytics_score 
ON quiz_grid_analytics(score);

-- Comment on analytics table
COMMENT ON TABLE quiz_grid_analytics IS 
'Anonymous analytics for Quiz Grid usage patterns and student performance tracking';

-- ===============================================
-- Row Level Security (RLS) Updates
-- ===============================================

-- Ensure RLS is enabled on environments table
ALTER TABLE environments ENABLE ROW LEVEL SECURITY;

-- Update existing RLS policy to handle quiz_grid_content
-- (Assumes existing policies allow read/write access)

-- ===============================================
-- Helper Functions
-- ===============================================

-- Function to extract quiz grid metadata
CREATE OR REPLACE FUNCTION get_quiz_grid_subject(content JSONB)
RETURNS TEXT AS $$
BEGIN
  RETURN content->>'subject';
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Function to check if environment has quiz grid
CREATE OR REPLACE FUNCTION has_quiz_grid(env_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM environments 
    WHERE id = env_id 
    AND quiz_grid_content IS NOT NULL
  );
END;
$$ LANGUAGE plpgsql;

-- Function to get quiz grid generation status
CREATE OR REPLACE FUNCTION get_quiz_grid_status(env_id UUID)
RETURNS TEXT AS $$
DECLARE
  content JSONB;
BEGIN
  SELECT quiz_grid_content INTO content
  FROM environments 
  WHERE id = env_id;
  
  IF content IS NULL THEN
    RETURN 'not_generated';
  ELSIF content ? 'metadata' THEN
    RETURN 'completed';
  ELSE
    RETURN 'generating';
  END IF;
END;
$$ LANGUAGE plpgsql;

-- ===============================================
-- Performance Optimizations
-- ===============================================

-- Index for fast subject lookup
CREATE INDEX IF NOT EXISTS idx_quiz_grid_subject
ON environments USING BTREE ((quiz_grid_content->>'subject'))
WHERE quiz_grid_content IS NOT NULL;

-- Index for generation status checking
CREATE INDEX IF NOT EXISTS idx_quiz_grid_metadata
ON environments USING GIN ((quiz_grid_content->'metadata'))
WHERE quiz_grid_content IS NOT NULL;

-- ===============================================
-- Data Migration (if needed)
-- ===============================================

-- Migration function to move legacy quiz data to new format
-- (Only needed if there's existing quiz data to migrate)
CREATE OR REPLACE FUNCTION migrate_legacy_quiz_to_grid()
RETURNS INTEGER AS $$
DECLARE
  migration_count INTEGER := 0;
BEGIN
  -- This would contain logic to migrate existing quiz data
  -- to the new RTTI grid format if needed
  
  RAISE NOTICE 'Quiz Grid migration completed. Migrated % records.', migration_count;
  RETURN migration_count;
END;
$$ LANGUAGE plpgsql;

-- ===============================================
-- Verification Queries
-- ===============================================

-- Query to check Quiz Grid implementation
-- SELECT 
--   id,
--   title,
--   quiz_grid_content->>'subject' as subject,
--   quiz_grid_content->'metadata'->>'totalQuestions' as total_questions,
--   quiz_grid_content->'metadata'->>'generatedAt' as generated_at,
--   CASE 
--     WHEN quiz_grid_content IS NULL THEN 'not_generated'
--     WHEN quiz_grid_content ? 'metadata' THEN 'completed'
--     ELSE 'generating'
--   END as status
-- FROM environments
-- WHERE quiz_grid_content IS NOT NULL
-- ORDER BY created_at DESC;

-- ===============================================
-- Cleanup/Rollback (if needed)
-- ===============================================

/*
-- To rollback this migration (use with caution):

DROP INDEX IF EXISTS idx_environments_quiz_grid;
DROP INDEX IF EXISTS idx_quiz_grid_subject;
DROP INDEX IF EXISTS idx_quiz_grid_metadata;
DROP TABLE IF EXISTS quiz_grid_analytics;
DROP FUNCTION IF EXISTS get_quiz_grid_subject(JSONB);
DROP FUNCTION IF EXISTS has_quiz_grid(UUID);
DROP FUNCTION IF EXISTS get_quiz_grid_status(UUID);
DROP FUNCTION IF EXISTS migrate_legacy_quiz_to_grid();
ALTER TABLE environments DROP COLUMN IF EXISTS quiz_grid_content;
*/