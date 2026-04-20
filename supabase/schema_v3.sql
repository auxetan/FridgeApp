-- ============================================================
-- FridgeApp — Migration v3
-- Shared recipe detail cache to avoid re-asking the LLM for the
-- same recipe across users. Idempotent.
-- ============================================================

CREATE TABLE IF NOT EXISTS public.recipe_details_cache (
  id                 UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  -- Stable hash of the recipe identity (title + sorted match_ingredients).
  cache_key          TEXT UNIQUE NOT NULL,
  title              TEXT NOT NULL,
  subtitle           TEXT,
  match_ingredients  TEXT[] NOT NULL DEFAULT '{}',
  -- Full detail payload (kept JSON-flexible so prompt evolution doesn't
  -- require migrations).
  servings           INT NOT NULL DEFAULT 4,
  ingredients        JSONB NOT NULL DEFAULT '[]',
  steps              TEXT[] NOT NULL DEFAULT '{}',
  tip                TEXT,
  -- Telemetry: most-reused entries can be promoted to a static set later.
  hit_count          INT NOT NULL DEFAULT 1,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_hit_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS recipe_details_cache_last_hit_idx
  ON public.recipe_details_cache (last_hit_at DESC);

-- RLS: public read (anon + auth), authenticated write/update.
ALTER TABLE public.recipe_details_cache ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "recipe_details_cache: public read"   ON public.recipe_details_cache;
DROP POLICY IF EXISTS "recipe_details_cache: auth insert"   ON public.recipe_details_cache;
DROP POLICY IF EXISTS "recipe_details_cache: auth update"   ON public.recipe_details_cache;

CREATE POLICY "recipe_details_cache: public read"
  ON public.recipe_details_cache FOR SELECT
  USING (true);

CREATE POLICY "recipe_details_cache: auth insert"
  ON public.recipe_details_cache FOR INSERT TO authenticated
  WITH CHECK (true);

CREATE POLICY "recipe_details_cache: auth update"
  ON public.recipe_details_cache FOR UPDATE TO authenticated
  USING (true);

-- Atomic "hit" RPC: bumps hit_count + last_hit_at and returns the row.
-- Callable by anon so guest users also get cache hits without paying the AI.
CREATE OR REPLACE FUNCTION public.recipe_cache_hit(p_cache_key TEXT)
RETURNS SETOF public.recipe_details_cache
LANGUAGE sql SECURITY DEFINER AS $$
  UPDATE public.recipe_details_cache
  SET hit_count = hit_count + 1,
      last_hit_at = NOW()
  WHERE cache_key = p_cache_key
  RETURNING *;
$$;

GRANT EXECUTE ON FUNCTION public.recipe_cache_hit(TEXT) TO anon, authenticated;

-- Upsert RPC: handles the race where two clients generate the same recipe
-- simultaneously. Returns the winning (existing or newly inserted) row.
CREATE OR REPLACE FUNCTION public.recipe_cache_put(
  p_cache_key         TEXT,
  p_title             TEXT,
  p_subtitle          TEXT,
  p_match_ingredients TEXT[],
  p_servings          INT,
  p_ingredients       JSONB,
  p_steps             TEXT[],
  p_tip               TEXT
)
RETURNS SETOF public.recipe_details_cache
LANGUAGE sql SECURITY DEFINER AS $$
  INSERT INTO public.recipe_details_cache
    (cache_key, title, subtitle, match_ingredients, servings, ingredients, steps, tip)
  VALUES
    (p_cache_key, p_title, p_subtitle, p_match_ingredients, p_servings, p_ingredients, p_steps, p_tip)
  ON CONFLICT (cache_key) DO UPDATE
    SET last_hit_at = NOW(),
        hit_count   = public.recipe_details_cache.hit_count + 1
  RETURNING *;
$$;

GRANT EXECUTE ON FUNCTION public.recipe_cache_put(TEXT, TEXT, TEXT, TEXT[], INT, JSONB, TEXT[], TEXT) TO authenticated;
