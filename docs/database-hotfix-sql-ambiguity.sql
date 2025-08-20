-- =================================================================
-- HOTFIX: SQL Ambiguity Error - Activity Type Column Reference
-- Deze script lost de "column reference activity_type is ambiguous" error op
-- =================================================================

-- Fix 1: Update start_activity_generation function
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
  
  -- Update environment generation status (with qualified parameter)
  PERFORM update_environment_generation_status(env_id, start_activity_generation.activity_type, 'generating');
  
  RETURN generation_id;
END;
$$ LANGUAGE plpgsql;

-- Fix 2: Update complete_activity_generation function  
CREATE OR REPLACE FUNCTION complete_activity_generation(
  env_id uuid,
  activity_type text,
  activity_content jsonb,
  tokens_used integer DEFAULT 0,
  generation_time_ms integer DEFAULT 0
)
RETURNS boolean AS $$
BEGIN
  -- Update activity generation record (with qualified column)
  UPDATE public.activity_generations 
  SET generation_status = 'completed',
      completed_at = now(),
      activity_content = complete_activity_generation.activity_content,
      tokens_used = complete_activity_generation.tokens_used,
      generation_time_ms = complete_activity_generation.generation_time_ms
  WHERE environment_id = env_id 
    AND activity_generations.activity_type = complete_activity_generation.activity_type;
  
  -- Update environment generation status (with qualified parameter)
  PERFORM update_environment_generation_status(env_id, complete_activity_generation.activity_type, 'completed');
  
  -- Update activities array in learning_environments (voor backwards compatibility)
  UPDATE public.learning_environments 
  SET activities = COALESCE(activities, '[]'::jsonb) || activity_content,
      updated_at = now()
  WHERE id = env_id;
  
  RETURN FOUND;
END;
$$ LANGUAGE plpgsql;

-- Fix 3: Ensure all other functions are properly qualified
-- The sync_generation_status trigger function is already correct using NEW.activity_type

-- Comment voor documentatie
COMMENT ON FUNCTION start_activity_generation IS 'Fixed: Properly qualified activity_type parameter references';
COMMENT ON FUNCTION complete_activity_generation IS 'Fixed: Properly qualified activity_type column and parameter references';

-- =================================================================
-- HOTFIX VOLTOOID!
-- Run this script in Supabase SQL Editor to fix the ambiguous column reference error
-- ================================================================= 