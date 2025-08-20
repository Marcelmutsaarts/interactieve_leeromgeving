-- Progressive Activity Generation Database Schema Enhancement
-- Voor LeerLab 3-Step Builder met On-Demand Generation
-- Deze SQL moet uitgevoerd worden na basis database-schema.sql

-- 1. Enhanced Learning Environments Table
-- Voeg progressive generation ondersteuning toe aan learning_environments

ALTER TABLE public.learning_environments 
ADD COLUMN IF NOT EXISTS content jsonb default '{}'::jsonb,
ADD COLUMN IF NOT EXISTS theory_content jsonb default null,
ADD COLUMN IF NOT EXISTS is_finalized boolean default false,
ADD COLUMN IF NOT EXISTS generation_status jsonb default '{
  "theory": "not_started",
  "flashcards": "not_started", 
  "quiz": "not_started",
  "escape_room": "not_started",
  "memory_game": "not_started"
}'::jsonb,
ADD COLUMN IF NOT EXISTS created_by text default 'Docent';

-- 2. Individual Activity Generation Tracking
-- Nieuwe tabel voor tracking van individuele activity generation
CREATE TABLE IF NOT EXISTS public.activity_generations (
  id uuid default gen_random_uuid() primary key,
  environment_id uuid references public.learning_environments(id) on delete cascade not null,
  activity_type text not null check (activity_type in ('theory', 'flashcards', 'quiz', 'escape_room', 'memory_game')),
  generation_status text not null default 'not_started' check (generation_status in ('not_started', 'generating', 'completed', 'failed')),
  
  -- Generation metadata
  started_at timestamptz default null,
  completed_at timestamptz default null,
  failed_at timestamptz default null,
  error_message text default null,
  
  -- AI generation details
  ai_model text default null,
  tokens_used integer default 0,
  generation_time_ms integer default 0,
  
  -- Activity content (JSON)
  activity_content jsonb default null,
  
  -- Timestamps
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null,
  
  -- Ensure only one generation record per environment+activity
  UNIQUE(environment_id, activity_type)
);

-- 3. Feedback System for Individual Activities
-- Enhanced feedback systeem voor individual activities
ALTER TABLE public.builder_feedback 
ADD COLUMN IF NOT EXISTS activity_type text default null,
ADD COLUMN IF NOT EXISTS feedback_type text default 'general' check (feedback_type in ('general', 'activity_specific', 'regeneration')),
ADD COLUMN IF NOT EXISTS regeneration_count integer default 0;

-- 4. Indexes voor Performance
CREATE INDEX IF NOT EXISTS idx_activity_generations_environment_type 
  ON public.activity_generations(environment_id, activity_type);
  
CREATE INDEX IF NOT EXISTS idx_activity_generations_status 
  ON public.activity_generations(generation_status);
  
CREATE INDEX IF NOT EXISTS idx_learning_environments_generation_status 
  ON public.learning_environments USING gin(generation_status);

-- 5. Enhanced RLS Policies voor Progressive Generation
-- Update policies voor nieuwe progressive generation workflow

-- Allow updates voor progressive generation
CREATE POLICY "Allow updates for progressive generation" 
  ON public.learning_environments FOR UPDATE 
  USING (
    -- Allow updates binnen 24 uur van creation voor progressive generation
    created_at > now() - interval '24 hours'
    AND is_finalized = false
  );

-- Activity generations table policies
ALTER TABLE public.activity_generations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read access for activity generations" 
  ON public.activity_generations FOR SELECT 
  USING (true);

CREATE POLICY "Public insert/update access for activity generations" 
  ON public.activity_generations FOR ALL 
  USING (true);

-- 6. Functions voor Progressive Generation Management

-- Function om environment generation status te updaten
CREATE OR REPLACE FUNCTION update_environment_generation_status(
  env_id uuid,
  activity_type text,
  new_status text
)
RETURNS boolean AS $$
BEGIN
  UPDATE public.learning_environments 
  SET generation_status = jsonb_set(
    generation_status,
    ARRAY[activity_type],
    to_jsonb(new_status)
  ),
  updated_at = now()
  WHERE id = env_id;
  
  RETURN FOUND;
END;
$$ LANGUAGE plpgsql;

-- Function om environment te finaliseren
CREATE OR REPLACE FUNCTION finalize_environment(
  env_id uuid
)
RETURNS boolean AS $$
BEGIN
  UPDATE public.learning_environments 
  SET is_finalized = true,
      share_url = 'final-' || split_part(share_url, '-', 2) || '-' || split_part(share_url, '-', 3),
      updated_at = now()
  WHERE id = env_id 
    AND is_finalized = false;
  
  RETURN FOUND;
END;
$$ LANGUAGE plpgsql;

-- Function om activity generation te starten
CREATE OR REPLACE FUNCTION start_activity_generation(
  env_id uuid,
  activity_type text,
  ai_model text DEFAULT null
)
RETURNS uuid AS $$
DECLARE
  generation_id uuid;
BEGIN
  -- Insert or update activity generation record
  INSERT INTO public.activity_generations (
    environment_id,
    activity_type,
    generation_status,
    started_at,
    ai_model
  ) VALUES (
    env_id,
    start_activity_generation.activity_type,
    'generating',
    now(),
    ai_model
  )
  ON CONFLICT (environment_id, activity_type) 
  DO UPDATE SET
    generation_status = 'generating',
    started_at = now(),
    ai_model = EXCLUDED.ai_model,
    error_message = null,
    failed_at = null
  RETURNING id INTO generation_id;
  
  -- Update environment generation status
  PERFORM update_environment_generation_status(env_id, start_activity_generation.activity_type, 'generating');
  
  RETURN generation_id;
END;
$$ LANGUAGE plpgsql;

-- Function om activity generation te voltooien
CREATE OR REPLACE FUNCTION complete_activity_generation(
  env_id uuid,
  activity_type text,
  activity_content jsonb,
  tokens_used integer DEFAULT 0,
  generation_time_ms integer DEFAULT 0
)
RETURNS boolean AS $$
BEGIN
  -- Update activity generation record
  UPDATE public.activity_generations 
  SET generation_status = 'completed',
      completed_at = now(),
      activity_content = complete_activity_generation.activity_content,
      tokens_used = complete_activity_generation.tokens_used,
      generation_time_ms = complete_activity_generation.generation_time_ms
  WHERE environment_id = env_id 
    AND activity_generations.activity_type = complete_activity_generation.activity_type;
  
  -- Update environment generation status
  PERFORM update_environment_generation_status(env_id, complete_activity_generation.activity_type, 'completed');
  
  -- Update activities array in learning_environments (voor backwards compatibility)
  UPDATE public.learning_environments 
  SET activities = COALESCE(activities, '[]'::jsonb) || activity_content,
      updated_at = now()
  WHERE id = env_id;
  
  RETURN FOUND;
END;
$$ LANGUAGE plpgsql;

-- 7. Views voor Easy Querying

-- View voor environment overview met generation status
CREATE OR REPLACE VIEW public.environment_generation_overview AS
SELECT 
  le.id,
  le.title,
  le.share_url,
  le.is_finalized,
  le.generation_status,
  le.created_at,
  
  -- Count generated activities
  (CASE WHEN (le.generation_status->>'theory') = 'completed' THEN 1 ELSE 0 END +
   CASE WHEN (le.generation_status->>'flashcards') = 'completed' THEN 1 ELSE 0 END +
   CASE WHEN (le.generation_status->>'quiz') = 'completed' THEN 1 ELSE 0 END +
   CASE WHEN (le.generation_status->>'escape_room') = 'completed' THEN 1 ELSE 0 END +
   CASE WHEN (le.generation_status->>'memory_game') = 'completed' THEN 1 ELSE 0 END) as completed_activities,
   
  -- Activity generation details
  COALESCE(ag_theory.generation_status, 'not_started') as theory_status,
  COALESCE(ag_flashcards.generation_status, 'not_started') as flashcards_status,
  COALESCE(ag_quiz.generation_status, 'not_started') as quiz_status
  
FROM public.learning_environments le
LEFT JOIN public.activity_generations ag_theory ON le.id = ag_theory.environment_id AND ag_theory.activity_type = 'theory'
LEFT JOIN public.activity_generations ag_flashcards ON le.id = ag_flashcards.environment_id AND ag_flashcards.activity_type = 'flashcards'
LEFT JOIN public.activity_generations ag_quiz ON le.id = ag_quiz.environment_id AND ag_quiz.activity_type = 'quiz';

-- 8. Triggers voor automated generation tracking

-- Trigger om generation_status te updaten wanneer activity_generations wijzigt
CREATE OR REPLACE FUNCTION sync_generation_status()
RETURNS TRIGGER AS $$
BEGIN
  -- Update environment generation_status when activity generation changes
  IF TG_OP = 'INSERT' OR TG_OP = 'UPDATE' THEN
    PERFORM update_environment_generation_status(
      NEW.environment_id,
      NEW.activity_type,
      NEW.generation_status
    );
  END IF;
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER sync_activity_generation_status
  AFTER INSERT OR UPDATE ON public.activity_generations
  FOR EACH ROW EXECUTE FUNCTION sync_generation_status();

-- Updated timestamp trigger voor activity_generations
CREATE TRIGGER update_activity_generations_updated_at
  BEFORE UPDATE ON public.activity_generations
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

COMMENT ON TABLE public.activity_generations IS 'Tracking van individuele activity generation voor progressive workflow';
COMMENT ON FUNCTION update_environment_generation_status IS 'Update generation status voor specifieke activity type';
COMMENT ON FUNCTION start_activity_generation IS 'Start generation process voor individual activity';
COMMENT ON FUNCTION complete_activity_generation IS 'Complete generation process en store results'; 