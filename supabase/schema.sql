-- ============================================================
-- FridgeApp — Supabase SQL Schema
-- Run this in your Supabase SQL Editor (Dashboard → SQL Editor)
-- ============================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";   -- for full-text ingredient search

-- ============================================================
-- 1. PROFILES
-- ============================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id                    UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username              TEXT,
  email                 TEXT,
  avatar_url            TEXT,
  is_premium            BOOLEAN NOT NULL DEFAULT false,
  dietary_preferences   TEXT[]  NOT NULL DEFAULT '{}',
  allergies             TEXT[]  NOT NULL DEFAULT '{}',
  preferred_cuisines    TEXT[]  NOT NULL DEFAULT '{}',
  skill_level           TEXT    NOT NULL DEFAULT 'intermediate'
                            CHECK (skill_level IN ('beginner', 'intermediate', 'advanced')),
  daily_generation_count INT    NOT NULL DEFAULT 0,
  last_generation_date  DATE,
  onboarding_completed  BOOLEAN NOT NULL DEFAULT false,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, email, username)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'username', split_part(NEW.email, '@', 1))
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================
-- 2. INGREDIENTS CATALOG
-- ============================================================
CREATE TABLE IF NOT EXISTS public.ingredients_catalog (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name_fr     TEXT NOT NULL,
  name_en     TEXT NOT NULL,
  category    TEXT NOT NULL,
  icon        TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ingredients_catalog_name_fr_trgm
  ON public.ingredients_catalog USING gin (name_fr gin_trgm_ops);
CREATE INDEX IF NOT EXISTS ingredients_catalog_name_en_trgm
  ON public.ingredients_catalog USING gin (name_en gin_trgm_ops);

-- ============================================================
-- 3. BASE RECIPES (static library, optional)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.recipes_base (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title_fr        TEXT NOT NULL,
  title_en        TEXT NOT NULL,
  description_fr  TEXT,
  description_en  TEXT,
  ingredients     JSONB NOT NULL DEFAULT '[]',
  steps_fr        TEXT[] NOT NULL DEFAULT '{}',
  steps_en        TEXT[] NOT NULL DEFAULT '{}',
  prep_time       INT,   -- minutes
  cook_time       INT,   -- minutes
  servings        INT,
  difficulty      TEXT CHECK (difficulty IN ('easy', 'medium', 'hard')),
  cuisine_type    TEXT,
  tags            TEXT[] DEFAULT '{}',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 4. GENERATIONS (one row per "generate" session)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.generations (
  id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id               UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  mode                  TEXT NOT NULL CHECK (mode IN ('no_shopping', 'with_shopping', 'surprise')),
  detected_ingredients  TEXT[] NOT NULL DEFAULT '{}',
  source_type           TEXT NOT NULL DEFAULT 'manual' CHECK (source_type IN ('camera', 'manual')),
  image_url             TEXT,
  language              TEXT NOT NULL DEFAULT 'fr' CHECK (language IN ('fr', 'en')),
  generated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS generations_user_id_idx ON public.generations(user_id);
CREATE INDEX IF NOT EXISTS generations_generated_at_idx ON public.generations(generated_at DESC);

-- ============================================================
-- 5. GENERATED RECIPES (3 recipes per generation)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.generated_recipes (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  generation_id   UUID NOT NULL REFERENCES public.generations(id) ON DELETE CASCADE,
  user_id         UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  rank            INT  NOT NULL DEFAULT 1 CHECK (rank BETWEEN 1 AND 3),

  -- Bilingual content
  title_fr        TEXT NOT NULL,
  title_en        TEXT NOT NULL,
  description_fr  TEXT,
  description_en  TEXT,
  steps_fr        TEXT[] NOT NULL DEFAULT '{}',
  steps_en        TEXT[] NOT NULL DEFAULT '{}',

  -- Meta
  prep_time       INT,
  cook_time       INT,
  servings        INT NOT NULL DEFAULT 2,
  difficulty      TEXT CHECK (difficulty IN ('easy', 'medium', 'hard')),
  cuisine_type    TEXT,
  tags            TEXT[] DEFAULT '{}',
  recipe_type     TEXT,  -- 'quick', 'ambitious', 'molecular', 'classic', 'creative', etc.

  -- Ingredients
  matched_ingredients   TEXT[] NOT NULL DEFAULT '{}',
  extra_ingredients     TEXT[] NOT NULL DEFAULT '{}',
  match_percentage      INT,

  -- Flavor pairing science
  flavor_pairing_note_fr  TEXT,
  flavor_pairing_note_en  TEXT,

  -- Shopping
  shopping_items  JSONB NOT NULL DEFAULT '[]',  -- [{name, quantity, unit, category}]

  -- Nutritional (optional, AI-filled)
  nutrition       JSONB,  -- {calories, protein, carbs, fat}

  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS generated_recipes_generation_id_idx
  ON public.generated_recipes(generation_id);
CREATE INDEX IF NOT EXISTS generated_recipes_user_id_idx
  ON public.generated_recipes(user_id);

-- ============================================================
-- 6. FAVORITES
-- ============================================================
CREATE TABLE IF NOT EXISTS public.favorites (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  recipe_id       UUID NOT NULL REFERENCES public.generated_recipes(id) ON DELETE CASCADE,
  cooked_count    INT  NOT NULL DEFAULT 0,
  rating          INT  CHECK (rating BETWEEN 1 AND 5),
  notes           TEXT,
  last_cooked_at  TIMESTAMPTZ,
  favorited_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  UNIQUE (user_id, recipe_id)
);

CREATE INDEX IF NOT EXISTS favorites_user_id_idx ON public.favorites(user_id);

-- ============================================================
-- 7. SHOPPING LISTS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.shopping_lists (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  generation_id   UUID REFERENCES public.generations(id) ON DELETE SET NULL,
  name            TEXT NOT NULL DEFAULT 'Liste de courses',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER shopping_lists_updated_at
  BEFORE UPDATE ON public.shopping_lists
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS shopping_lists_user_id_idx ON public.shopping_lists(user_id);

-- ============================================================
-- 8. SHOPPING LIST ITEMS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.shopping_list_items (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  shopping_list_id UUID NOT NULL REFERENCES public.shopping_lists(id) ON DELETE CASCADE,
  name            TEXT NOT NULL,
  quantity        TEXT,
  unit            TEXT,
  category        TEXT,
  is_checked      BOOLEAN NOT NULL DEFAULT false,
  sort_order      INT  NOT NULL DEFAULT 0,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS shopping_list_items_list_idx
  ON public.shopping_list_items(shopping_list_id);

-- ============================================================
-- 9. FLAVOR PAIRINGS (static reference table)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.flavor_pairings (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  ingredient_a    TEXT NOT NULL,
  ingredient_b    TEXT NOT NULL,
  strength        NUMERIC(3,2) CHECK (strength BETWEEN 0 AND 1),
  compound        TEXT,   -- shared aromatic compound (e.g. 'linalool')
  notes_fr        TEXT,
  notes_en        TEXT,
  UNIQUE (ingredient_a, ingredient_b)
);

-- ============================================================
-- 10. DAILY GENERATION COUNTER (RPC helper)
-- ============================================================
-- Called by generation.ts to atomically increment + check limit
CREATE OR REPLACE FUNCTION public.increment_daily_generation(p_user_id UUID)
RETURNS TABLE (new_count INT, limit_reached BOOLEAN)
LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_today      DATE := CURRENT_DATE;
  v_count      INT;
  v_is_premium BOOLEAN;
  v_limit      INT;
BEGIN
  -- Reset counter if last_generation_date is not today
  UPDATE public.profiles
  SET
    daily_generation_count = CASE
      WHEN last_generation_date = v_today THEN daily_generation_count + 1
      ELSE 1
    END,
    last_generation_date = v_today
  WHERE id = p_user_id
  RETURNING daily_generation_count, is_premium INTO v_count, v_is_premium;

  v_limit := CASE WHEN v_is_premium THEN 999 ELSE 3 END;

  RETURN QUERY SELECT v_count, (v_count > v_limit);
END;
$$;

-- ============================================================
-- 11. SEARCH RECIPES BY INGREDIENTS
-- ============================================================
CREATE OR REPLACE FUNCTION public.search_recipes_by_ingredients(
  p_user_id     UUID,
  p_ingredients TEXT[],
  p_limit       INT DEFAULT 20
)
RETURNS TABLE (
  id              UUID,
  title_fr        TEXT,
  title_en        TEXT,
  description_fr  TEXT,
  description_en  TEXT,
  cuisine_type    TEXT,
  difficulty      TEXT,
  prep_time       INT,
  cook_time       INT,
  match_count     INT
)
LANGUAGE sql STABLE AS $$
  SELECT
    gr.id,
    gr.title_fr,
    gr.title_en,
    gr.description_fr,
    gr.description_en,
    gr.cuisine_type,
    gr.difficulty,
    gr.prep_time,
    gr.cook_time,
    (
      SELECT COUNT(*)::INT
      FROM unnest(gr.matched_ingredients) mi
      WHERE mi = ANY(p_ingredients)
    ) AS match_count
  FROM public.generated_recipes gr
  WHERE gr.user_id = p_user_id
  ORDER BY match_count DESC, gr.created_at DESC
  LIMIT p_limit;
$$;

-- ============================================================
-- 12. STORAGE BUCKETS
-- ============================================================
-- Run these manually in the Supabase Dashboard → Storage
-- (SQL API does not create buckets, use the Dashboard or Management API)
--
-- Bucket: fridge-photos   (private, 10 MB max per file)
-- Bucket: recipe-images   (public,  5 MB max per file)

-- ============================================================
-- 13. ROW LEVEL SECURITY (RLS)
-- ============================================================

-- Profiles: users can only read/update their own row
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "profiles: owner read"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "profiles: owner update"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

-- Generations: owner only
ALTER TABLE public.generations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "generations: owner all"
  ON public.generations FOR ALL
  USING (auth.uid() = user_id);

-- Generated recipes: owner only
ALTER TABLE public.generated_recipes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "generated_recipes: owner all"
  ON public.generated_recipes FOR ALL
  USING (auth.uid() = user_id);

-- Favorites: owner only
ALTER TABLE public.favorites ENABLE ROW LEVEL SECURITY;

CREATE POLICY "favorites: owner all"
  ON public.favorites FOR ALL
  USING (auth.uid() = user_id);

-- Shopping lists: owner only
ALTER TABLE public.shopping_lists ENABLE ROW LEVEL SECURITY;

CREATE POLICY "shopping_lists: owner all"
  ON public.shopping_lists FOR ALL
  USING (auth.uid() = user_id);

-- Shopping list items: owner via shopping_lists join
ALTER TABLE public.shopping_list_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "shopping_list_items: owner all"
  ON public.shopping_list_items FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.shopping_lists sl
      WHERE sl.id = shopping_list_id
        AND sl.user_id = auth.uid()
    )
  );

-- Ingredients catalog: public read
ALTER TABLE public.ingredients_catalog ENABLE ROW LEVEL SECURITY;

CREATE POLICY "ingredients_catalog: public read"
  ON public.ingredients_catalog FOR SELECT
  USING (true);

-- Flavor pairings: public read
ALTER TABLE public.flavor_pairings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "flavor_pairings: public read"
  ON public.flavor_pairings FOR SELECT
  USING (true);

-- Recipes base: public read
ALTER TABLE public.recipes_base ENABLE ROW LEVEL SECURITY;

CREATE POLICY "recipes_base: public read"
  ON public.recipes_base FOR SELECT
  USING (true);

-- ============================================================
-- 14. SAMPLE FLAVOR PAIRINGS DATA
-- ============================================================
INSERT INTO public.flavor_pairings (ingredient_a, ingredient_b, strength, compound, notes_fr, notes_en)
VALUES
  ('strawberry',  'basil',       0.85, 'linalool',       'Partage des terpènes floraux (linalool)', 'Shares floral terpenes (linalool)'),
  ('strawberry',  'balsamic',    0.80, 'furanone',        'La fraise et le vinaigre partagent des furanones', 'Strawberry and vinegar share furanones'),
  ('strawberry',  'chocolate',   0.78, 'furanone',        'Composés sucrés communs', 'Shared sweet compounds'),
  ('chocolate',   'chili',       0.82, 'capsaicin',       'La capsaïcine exalte les notes amères du cacao', 'Capsaicin enhances cacao bitter notes'),
  ('chocolate',   'coffee',      0.92, 'pyrazine',        'Pyrazines communes (torréfaction)', 'Shared pyrazines from roasting'),
  ('chocolate',   'avocado',     0.70, 'lipid',           'Corps gras complémentiares', 'Complementary fat structures'),
  ('lemon',       'thyme',       0.83, 'limonene',        'Le limonène lie le citron aux herbes aromatiques', 'Limonene bridges lemon and aromatic herbs'),
  ('lemon',       'vanilla',     0.72, 'aldehyde',        'Aldéhydes communs', 'Shared aldehydes'),
  ('apple',       'cinnamon',    0.95, 'eugenol',         'Association classique renforcée par l''eugénol', 'Classic pairing boosted by eugenol'),
  ('apple',       'blue_cheese', 0.68, 'diacetyl',        'Diacetyl du fromage complète la pomme', 'Cheese diacetyl complements apple'),
  ('coffee',      'cardamom',    0.88, 'cineole',         'Cinéole du cardamome sublime l''espresso', 'Cardamom cineole enhances espresso'),
  ('tomato',      'vanilla',     0.65, 'furaneol',        'Le furaneol est commun aux deux', 'Furaneol is present in both'),
  ('salmon',      'passion_fruit', 0.71, 'ester',         'Esters fruités s''accordent avec les lipides du saumon', 'Fruity esters complement salmon lipids'),
  ('lamb',        'coffee',      0.74, 'pyrazine',        'Pyrazines de torréfaction avec la viande', 'Roasted pyrazines pair with meat'),
  ('cauliflower', 'cocoa',       0.69, 'pyrazine',        'Inattendu mais validé par FlavorGraph', 'Unexpected but validated by FlavorGraph'),
  ('pork',        'banana',      0.66, 'isoamyl_acetate', 'Acétate d''isoamyle commun', 'Shared isoamyl acetate'),
  ('garlic',      'coffee',      0.63, 'sulfur',          'Notes soufrées communes en faible concentration', 'Shared sulfur notes in small amounts'),
  ('butter',      'caramel',     0.90, 'diacetyl',        'Diacetyl beurré identique', 'Identical buttery diacetyl'),
  ('vanilla',     'lobster',     0.67, 'aldehyde',        'Aldéhydes de la vanille complètent les crustacés', 'Vanilla aldehydes complement shellfish'),
  ('mint',        'lamb',        0.85, 'carvacrol',       'Association traditionnelle validée scientifiquement', 'Traditional pairing validated scientifically')
ON CONFLICT (ingredient_a, ingredient_b) DO NOTHING;
