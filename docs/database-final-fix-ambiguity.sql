-- =================================================================
-- DEFINITIEVE FIX: SQL Ambiguity Error - Activity Type Column Reference
-- Deze script lost definitief de "column reference activity_type is ambiguous" error op
-- Voer dit uit in Supabase SQL Editor
-- =================================================================

-- Drop en recreate de functies met volledig gekwalificeerde references
DROP FUNCTION IF EXISTS start_activity_generation(uuid, text, text);
DROP FUNCTION IF EXISTS complete_activity_generation(uuid, text, jsonb, integer, integer);

-- Fix 1: start_activity_generation met volledig gekwalificeerde names
CREATE FUNCTION start_activity_generation(
  p_env_id uuid,
  p_activity_type text,
  p_ai_model text DEFAULT null
)
RETURNS uuid AS $$
DECLARE
  v_generation_id uuid;
BEGIN
  -- Insert or update activity generation record
  INSERT INTO public.activity_generations (
    environment_id,
    activity_type,
    generation_status,
    started_at,
    ai_model
  ) VALUES (
    p_env_id,
    p_activity_type,
    'generating',
    now(),
    p_ai_model
  )
  ON CONFLICT (environment_id, activity_type) 
  DO UPDATE SET
    generation_status = 'generating',
    started_at = now(),
    ai_model = EXCLUDED.ai_model,
    error_message = null,
    failed_at = null
  RETURNING id INTO v_generation_id;
  
  -- Update environment generation status
  PERFORM update_environment_generation_status(p_env_id, p_activity_type, 'generating');
  
  RETURN v_generation_id;
END;
$$ LANGUAGE plpgsql;

-- Fix 2: complete_activity_generation met volledig gekwalificeerde names  
CREATE FUNCTION complete_activity_generation(
  p_env_id uuid,
  p_activity_type text,
  p_activity_content jsonb,
  p_tokens_used integer DEFAULT 0,
  p_generation_time_ms integer DEFAULT 0
)
RETURNS boolean AS $$
BEGIN
  -- Update activity generation record
  UPDATE public.activity_generations 
  SET generation_status = 'completed',
      completed_at = now(),
      activity_content = p_activity_content,
      tokens_used = p_tokens_used,
      generation_time_ms = p_generation_time_ms
  WHERE environment_id = p_env_id 
    AND activity_type = p_activity_type;
  
  -- Update environment generation status
  PERFORM update_environment_generation_status(p_env_id, p_activity_type, 'completed');
  
  -- Update activities array in learning_environments (voor backwards compatibility)
  UPDATE public.learning_environments 
  SET activities = COALESCE(activities, '[]'::jsonb) || p_activity_content,
      updated_at = now()
  WHERE id = p_env_id;
  
  RETURN FOUND;
END;
$$ LANGUAGE plpgsql;

-- Add comments voor documentatie
COMMENT ON FUNCTION start_activity_generation IS 'DEFINITIEF GEFIXT: Gebruik prefixed parameters om ambiguity te voorkomen';
COMMENT ON FUNCTION complete_activity_generation IS 'DEFINITIEF GEFIXT: Gebruik prefixed parameters om ambiguity te voorkomen';

-- Verify functions bestaan
SELECT 'start_activity_generation function created successfully' as status
WHERE EXISTS (
  SELECT 1 FROM pg_proc 
  WHERE proname = 'start_activity_generation'
);

SELECT 'complete_activity_generation function created successfully' as status
WHERE EXISTS (
  SELECT 1 FROM pg_proc 
  WHERE proname = 'complete_activity_generation'
);

-- =================================================================
-- DEFINITIEVE FIX VOLTOOID!
-- Deze script gebruikt prefixed parameter names (p_) en variabele names (v_)
-- om alle mogelijke ambiguity te elimineren
-- ================================================================= 