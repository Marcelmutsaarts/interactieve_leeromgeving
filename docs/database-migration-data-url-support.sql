-- 🖼️ DATA URL SUPPORT - Database Migration
-- Update logo URL constraint to support data: URLs (base64 encoded images)
-- Run this in Supabase SQL Editor

-- 1. Drop existing constraint
DO $$ 
BEGIN
  ALTER TABLE public.learning_environments 
  DROP CONSTRAINT IF EXISTS valid_logo_url;
EXCEPTION 
  WHEN undefined_object THEN NULL;
END $$;

-- 2. Add updated constraint with data: URL support
DO $$ 
BEGIN
  ALTER TABLE public.learning_environments 
  ADD CONSTRAINT valid_logo_url 
  CHECK (
    customization->>'logoUrl' IS NULL OR 
    customization->>'logoUrl' ~ '^https?://.+' OR
    customization->>'logoUrl' ~ '^data:image\/.+;base64,.+'
  );
EXCEPTION 
  WHEN duplicate_object THEN NULL;
END $$;

-- 📝 CONSTRAINT UITLEG:
-- - NULL: Geen logo
-- - ^https?://.+ : Reguliere HTTP/HTTPS URLs  
-- - ^data:image/.+;base64,.+ : Data URLs (Google Images copy-paste)
--
-- ✅ VOORBEELDEN TOEGESTAAN:
-- - https://example.com/logo.png
-- - http://example.com/logo.png  
-- - data:image/png;base64,iVBORw0KGgo...
-- - data:image/jpeg;base64,/9j/4AAQSkZJRgABA...
-- - NULL 