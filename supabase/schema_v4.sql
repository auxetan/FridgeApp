-- ============================================================
-- FridgeApp — Migration v4
-- Syncable user data: fridge ingredients, favorites, shopping list,
-- cooking history. Flat tables matching the app's current shapes
-- (string recipe IDs, no FK to generated_recipes so hardcoded
-- RECIPE_DB entries can be favorited too).
--
-- Idempotent. Coexists with the unused generated_recipes flow.
-- ============================================================

-- ------------------------------------------------------------
-- 1. user_ingredients — the user's fridge
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_ingredients (
  id           TEXT PRIMARY KEY,
  user_id      UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name         TEXT NOT NULL,
  qty          TEXT NOT NULL DEFAULT '',
  category     TEXT NOT NULL,
  expires_in   INT  NOT NULL DEFAULT 7,
  photo_uri    TEXT,
  added_at     BIGINT NOT NULL
);

CREATE INDEX IF NOT EXISTS user_ingredients_user_idx
  ON public.user_ingredients (user_id);

ALTER TABLE public.user_ingredients ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "user_ingredients: owner all" ON public.user_ingredients;
CREATE POLICY "user_ingredients: owner all"
  ON public.user_ingredients FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ------------------------------------------------------------
-- 2. user_favorites — recipe_id is free-form text (handles both
--    hardcoded "r1..r10" and dynamic "ai_..." IDs)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_favorites (
  user_id       UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  recipe_id     TEXT NOT NULL,
  favorited_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, recipe_id)
);

CREATE INDEX IF NOT EXISTS user_favorites_user_idx
  ON public.user_favorites (user_id);

ALTER TABLE public.user_favorites ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "user_favorites: owner all" ON public.user_favorites;
CREATE POLICY "user_favorites: owner all"
  ON public.user_favorites FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ------------------------------------------------------------
-- 3. user_shopping — flat shopping list
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_shopping (
  id           TEXT PRIMARY KEY,
  user_id      UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name         TEXT NOT NULL,
  qty          TEXT,
  checked      BOOLEAN NOT NULL DEFAULT false,
  from_recipe  TEXT,
  added_at     BIGINT NOT NULL
);

CREATE INDEX IF NOT EXISTS user_shopping_user_idx
  ON public.user_shopping (user_id);

ALTER TABLE public.user_shopping ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "user_shopping: owner all" ON public.user_shopping;
CREATE POLICY "user_shopping: owner all"
  ON public.user_shopping FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ------------------------------------------------------------
-- 4. user_cooked_history — streak / "déjà cuisiné" tracker
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_cooked_history (
  id         BIGSERIAL PRIMARY KEY,
  user_id    UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  recipe_id  TEXT NOT NULL,
  cooked_at  BIGINT NOT NULL
);

CREATE INDEX IF NOT EXISTS user_cooked_history_user_idx
  ON public.user_cooked_history (user_id);
CREATE INDEX IF NOT EXISTS user_cooked_history_cooked_at_idx
  ON public.user_cooked_history (cooked_at DESC);

ALTER TABLE public.user_cooked_history ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "user_cooked_history: owner all" ON public.user_cooked_history;
CREATE POLICY "user_cooked_history: owner all"
  ON public.user_cooked_history FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ------------------------------------------------------------
-- 5. Alias RPC — the app code in services/auth.ts calls
--    increment_generation_count, but the existing function is
--    named increment_daily_generation. Add a compatibility alias
--    so either name works.
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.increment_generation_count(user_id UUID)
RETURNS TABLE (new_count INT, limit_reached BOOLEAN)
LANGUAGE sql SECURITY DEFINER AS $$
  SELECT * FROM public.increment_daily_generation(user_id);
$$;

GRANT EXECUTE ON FUNCTION public.increment_generation_count(UUID) TO authenticated;
