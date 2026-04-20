-- ============================================================
-- FridgeApp — Migration v2
-- Adds onboarding fields + settings to public.profiles.
-- Idempotent: safe to re-run.
--
-- Run in Supabase Dashboard → SQL Editor AFTER schema.sql.
-- ============================================================

-- 1. Add missing columns -------------------------------------------------
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS name              TEXT,
  ADD COLUMN IF NOT EXISTS dislikes          TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS taste_preferences TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS cooking_times     TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS household_size    INT    NOT NULL DEFAULT 2,
  ADD COLUMN IF NOT EXISTS notifications     BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS dark_mode         BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS language          TEXT   NOT NULL DEFAULT 'fr'
                             CHECK (language IN ('fr', 'en'));

-- 2. Upgrade handle_new_user to propagate name from sign-up metadata -----
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, email, username, name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'username',
             NEW.raw_user_meta_data->>'name',
             split_part(NEW.email, '@', 1)),
    COALESCE(NEW.raw_user_meta_data->>'name',
             NEW.raw_user_meta_data->>'username',
             split_part(NEW.email, '@', 1))
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

-- 3. Allow INSERT by the owner (needed for first-time upsert from client)
DROP POLICY IF EXISTS "profiles: owner insert" ON public.profiles;
CREATE POLICY "profiles: owner insert"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);
