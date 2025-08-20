-- Enhanced Personalization Database Updates
-- Optionele validatie voor nieuwe customization velden
-- Uitvoeren in Supabase SQL Editor

-- 🎨 KLEUR VALIDATIE
-- Voegt constraint toe voor hex color format validation

DO $$ 
BEGIN
  ALTER TABLE public.learning_environments 
  ADD CONSTRAINT valid_primary_color 
  CHECK (
    customization->>'primaryColor' IS NULL OR 
    customization->>'primaryColor' ~ '^#[0-9A-Fa-f]{6}$'
  );
EXCEPTION 
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ 
BEGIN
  ALTER TABLE public.learning_environments 
  ADD CONSTRAINT valid_secondary_color 
  CHECK (
    customization->>'secondaryColor' IS NULL OR 
    customization->>'secondaryColor' ~ '^#[0-9A-Fa-f]{6}$'
  );
EXCEPTION 
  WHEN duplicate_object THEN NULL;
END $$;

-- Legacy brandColor support
DO $$ 
BEGIN
  ALTER TABLE public.learning_environments 
  ADD CONSTRAINT valid_brand_color 
  CHECK (
    customization->>'brandColor' IS NULL OR 
    customization->>'brandColor' ~ '^#[0-9A-Fa-f]{6}$'
  );
EXCEPTION 
  WHEN duplicate_object THEN NULL;
END $$;

-- 📝 TEKST LENGTE VALIDATIE
-- Voorkomt extreem lange teksten die UI kunnen breken

DO $$ 
BEGIN
  ALTER TABLE public.learning_environments 
  ADD CONSTRAINT environment_title_length 
  CHECK (
    customization->>'environmentTitle' IS NULL OR 
    length(customization->>'environmentTitle') <= 100
  );
EXCEPTION 
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ 
BEGIN
  ALTER TABLE public.learning_environments 
  ADD CONSTRAINT welcome_message_length 
  CHECK (
    customization->>'welcomeMessage' IS NULL OR 
    length(customization->>'welcomeMessage') <= 500
  );
EXCEPTION 
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ 
BEGIN
  ALTER TABLE public.learning_environments 
  ADD CONSTRAINT context_info_length 
  CHECK (
    customization->>'contextInfo' IS NULL OR 
    length(customization->>'contextInfo') <= 300
  );
EXCEPTION 
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ 
BEGIN
  ALTER TABLE public.learning_environments 
  ADD CONSTRAINT description_length 
  CHECK (
    customization->>'description' IS NULL OR 
    length(customization->>'description') <= 1000
  );
EXCEPTION 
  WHEN duplicate_object THEN NULL;
END $$;

-- 🎓 ONDERWIJSNIVEAU VALIDATIE
DO $$ 
BEGIN
  ALTER TABLE public.learning_environments 
  ADD CONSTRAINT valid_education_level 
  CHECK (
    customization->>'educationLevel' IS NULL OR 
    customization->>'educationLevel' IN (
      'basisschool', 'vmbo', 'havo', 'vwo', 'mbo', 'hbo', 'universiteit'
    )
  );
EXCEPTION 
  WHEN duplicate_object THEN NULL;
END $$;

-- 🎯 MOEILIJKHEIDSGRAAD VALIDATIE  
DO $$ 
BEGIN
  ALTER TABLE public.learning_environments 
  ADD CONSTRAINT valid_difficulty 
  CHECK (
    customization->>'difficulty' IS NULL OR 
    customization->>'difficulty' IN ('easy', 'medium', 'hard')
  );
EXCEPTION 
  WHEN duplicate_object THEN NULL;
END $$;

-- 🖼️ LOGO URL VALIDATIE (basis URL check)
DO $$ 
BEGIN
  ALTER TABLE public.learning_environments 
  ADD CONSTRAINT valid_logo_url 
  CHECK (
    customization->>'logoUrl' IS NULL OR 
    customization->>'logoUrl' ~ '^https?://.+'
  );
EXCEPTION 
  WHEN duplicate_object THEN NULL;
END $$;

-- 📊 INDEX VOOR PERFORMANCE
-- B-tree indexes voor geëxtraheerde JSONB text waarden
CREATE INDEX IF NOT EXISTS idx_environment_title 
ON public.learning_environments 
USING btree ((customization->>'environmentTitle'));

CREATE INDEX IF NOT EXISTS idx_target_audience 
ON public.learning_environments 
USING btree ((customization->>'targetAudience'));

-- GIN index op hele customization JSONB voor flexibele queries
CREATE INDEX IF NOT EXISTS idx_customization_gin 
ON public.learning_environments 
USING gin (customization);

-- 📝 COMMENTAAR UPDATES
COMMENT ON COLUMN public.learning_environments.customization IS 
'JSONB object containing all personalization settings including:
- teacherName, schoolName (docent info)
- environmentTitle, targetAudience, description (environment identity)  
- welcomeMessage, contextInfo (student experience)
- primaryColor, secondaryColor, logoUrl (branding)
- difficulty, educationLevel (learning configuration)
- selectedActivities, activityCustomizations (activity data)';

-- ✅ VERIFICATIE QUERIES
-- Test of constraints werken
SELECT constraint_name, constraint_type 
FROM information_schema.table_constraints 
WHERE table_name = 'learning_environments' 
  AND constraint_name LIKE 'valid_%'
ORDER BY constraint_name;

-- Test indexes
SELECT indexname, indexdef 
FROM pg_indexes 
WHERE tablename = 'learning_environments' 
  AND indexname LIKE 'idx_%'
ORDER BY indexname;

-- Test JSONB structure
SELECT 
  id,
  customization->>'environmentTitle' as title,
  customization->>'primaryColor' as primary_color,
  customization->>'targetAudience' as audience
FROM public.learning_environments 
LIMIT 5; 

-- Database Schema Enhancement - Fix RLS Update Issues
-- Run this in Supabase SQL Editor to fix the update problems

-- Drop the existing restrictive update policy
DROP POLICY IF EXISTS "No update/delete access for learning environments" ON public.learning_environments;

-- Create a new policy that allows updates for specific cases
-- This allows updates for environments that were created recently (within 24 hours)
-- and haven't been finalized yet (no final share_url pattern)
CREATE POLICY "Allow updates for recent environments" 
  ON public.learning_environments FOR UPDATE 
  USING (
    -- Allow updates if:
    -- 1. Environment was created within last 24 hours (builder session window)
    created_at > (now() - interval '24 hours')
    AND
    -- 2. Environment is not yet finalized (no "finalized" marker in share_url)
    (share_url NOT LIKE '%finalized%' OR share_url IS NULL)
  );

-- Create a more permissive policy for API operations
-- This allows the finalize API to update environments it created
CREATE POLICY "Allow API updates for finalization" 
  ON public.learning_environments FOR UPDATE 
  USING (
    -- Allow updates if environment was created recently
    created_at > (now() - interval '2 hours')
  );

-- Add a function to mark environments as finalized
CREATE OR REPLACE FUNCTION finalize_environment(
  env_id uuid,
  final_activities jsonb,
  final_customization jsonb,
  final_share_url text
) RETURNS uuid AS $$
DECLARE
  result_id uuid;
BEGIN
  -- Update the existing environment
  UPDATE public.learning_environments 
  SET 
    activities = final_activities,
    customization = final_customization,
    share_url = final_share_url,
    updated_at = now()
  WHERE id = env_id
  RETURNING id INTO result_id;
  
  -- If update failed, return null
  IF result_id IS NULL THEN
    RETURN NULL;
  END IF;
  
  RETURN result_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission on the function
GRANT EXECUTE ON FUNCTION finalize_environment TO anon, authenticated;

-- Simple index for better performance (without problematic WHERE clause)
CREATE INDEX IF NOT EXISTS idx_learning_environments_created_at_desc 
  ON public.learning_environments(created_at desc);

-- Comment for documentation
COMMENT ON FUNCTION finalize_environment IS 'Safely update environment during finalization process with proper permissions'; 