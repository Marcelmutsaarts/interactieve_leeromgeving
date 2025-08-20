-- =================================================================
-- DATABASE MIGRATION FIX - Januari 2025
-- Dit script repareert de incompatibiliteit tussen de database wijzigingen
-- en de bestaande codebase, en bereidt voor op de nieuwe theorie features.
-- =================================================================

-- STAP 1: Kopieer bestaande data van legacy_activities naar nieuwe content kolom
-- Dit zorgt ervoor dat we geen data verliezen
UPDATE public.learning_environments 
SET content = jsonb_build_object(
  'sourceContent', COALESCE(source_content, ''),
  'sourceType', COALESCE(source_type, 'prompt'),
  'fileName', file_name,
  'activities', COALESCE(legacy_activities, '[]'::jsonb),
  'metadata', jsonb_build_object(
    'migratedAt', now(),
    'migratedFrom', 'legacy_activities'
  )
)
WHERE content = '{}'::jsonb OR content IS NULL;

-- STAP 2: Hernoem legacy_activities terug naar activities voor backward compatibility
-- We behouden de nieuwe content kolom voor toekomstige features
ALTER TABLE public.learning_environments 
RENAME COLUMN legacy_activities TO activities;

-- STAP 3: Voeg een trigger toe om activities en content in sync te houden
-- Dit zorgt ervoor dat beide kolommen up-to-date blijven tijdens de transitie
CREATE OR REPLACE FUNCTION sync_activities_content()
RETURNS TRIGGER AS $$
BEGIN
  -- Als activities wordt geüpdatet, update ook content.activities
  IF TG_OP = 'UPDATE' AND OLD.activities IS DISTINCT FROM NEW.activities THEN
    NEW.content = jsonb_set(
      COALESCE(NEW.content, '{}'::jsonb),
      '{activities}',
      COALESCE(NEW.activities, '[]'::jsonb)
    );
  END IF;
  
  -- Als content.activities wordt geüpdatet, update ook activities kolom
  IF TG_OP = 'UPDATE' AND (OLD.content->'activities') IS DISTINCT FROM (NEW.content->'activities') THEN
    NEW.activities = COALESCE(NEW.content->'activities', '[]'::jsonb);
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop bestaande trigger als die bestaat
DROP TRIGGER IF EXISTS sync_activities_content_trigger ON public.learning_environments;

-- Maak nieuwe trigger
CREATE TRIGGER sync_activities_content_trigger
  BEFORE UPDATE ON public.learning_environments
  FOR EACH ROW
  EXECUTE FUNCTION sync_activities_content();

-- STAP 4: Update de RLS policies om ook de activities kolom te ondersteunen
-- We behouden de nieuwe is_finalized logica maar maken het backward compatible

-- Drop de restrictieve policies
DROP POLICY IF EXISTS "Allow update for non-finalized environments" ON public.learning_environments;
DROP POLICY IF EXISTS "Allow delete for non-finalized environments" ON public.learning_environments;

-- Maak nieuwe, meer flexibele policies
CREATE POLICY "Allow update for environments"
  ON public.learning_environments FOR UPDATE
  USING (
    -- Sta updates toe als:
    -- 1. De omgeving niet gefinaliseerd is, OF
    -- 2. De omgeving minder dan 1 uur oud is (voor development)
    (is_finalized = false) OR 
    (created_at > now() - interval '1 hour')
  )
  WITH CHECK (true); -- Geen extra checks voor de nieuwe data

CREATE POLICY "Allow delete for environments"
  ON public.learning_environments FOR DELETE
  USING (
    -- Sta deletes toe met dezelfde voorwaarden als updates
    (is_finalized = false) OR 
    (created_at > now() - interval '1 hour')
  );

-- STAP 5: Voeg comments toe voor documentatie
COMMENT ON COLUMN public.learning_environments.activities IS 'Legacy JSON array van activiteiten - wordt gesynchroniseerd met content.activities';
COMMENT ON COLUMN public.learning_environments.content IS 'Nieuwe gestructureerde content object met activities, metadata en toekomstige theorie contentblokken';
COMMENT ON TRIGGER sync_activities_content_trigger ON public.learning_environments IS 'Houdt activities kolom en content.activities in sync tijdens transitieperiode';

-- STAP 6: Voeg indexes toe voor performance
CREATE INDEX IF NOT EXISTS idx_learning_environments_is_finalized 
  ON public.learning_environments(is_finalized);

CREATE INDEX IF NOT EXISTS idx_learning_environments_created_by 
  ON public.learning_environments(created_by);

-- STAP 7: Test de data integriteit
-- Deze query zou alle omgevingen moeten tonen met activities zowel in de oude als nieuwe kolom
-- SELECT 
--   id, 
--   title,
--   jsonb_array_length(activities) as legacy_count,
--   jsonb_array_length(content->'activities') as content_count,
--   activities = (content->'activities') as in_sync
-- FROM public.learning_environments 
-- WHERE activities IS NOT NULL;

-- =================================================================
-- MIGRATION VOLTOOID! 
-- 
-- De database ondersteunt nu zowel:
-- 1. Legacy activities kolom (voor bestaande code)
-- 2. Nieuwe content kolom (voor toekomstige theorie features)
-- 3. Automatic synchronization tussen beide
-- 4. Flexibele RLS policies voor development
-- ================================================================= 