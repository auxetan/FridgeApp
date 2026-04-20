# FRIDGEAPP — MEGA PROMPT DE DEVELOPPEMENT COMPLET

> **Nom de l'app :** FridgeApp (nom de travail — à changer pour le branding final)
> **Tagline FR :** "Cuisine ce que tu as"
> **Tagline EN :** "Cook what you have"
> **Stack :** Expo (React Native) + TypeScript + Supabase + OpenAI API
> **Cible :** Grand public (B2C), multilingue FR/EN
> **Monétisation :** Freemium — 3 générations/jour gratuites → $5.99/mois illimité

---

## SOMMAIRE

1. [Vision produit et différenciation](#1-vision-produit-et-différenciation)
2. [Stratégie recettes : pas de recettes IA nulles](#2-stratégie-recettes--pas-de-recettes-ia-nulles)
3. [Datasets de recettes à intégrer](#3-datasets-de-recettes-à-intégrer)
4. [Modes utilisateur : avec/sans courses](#4-modes-utilisateur--avecsans-courses)
5. [Architecture technique complète](#5-architecture-technique-complète)
6. [Schéma Supabase complet (SQL)](#6-schéma-supabase-complet-sql)
7. [Mascotte SVG animée : Chef Fridge](#7-mascotte-svg-animée--chef-fridge)
8. [Description de chaque écran](#8-description-de-chaque-écran)
9. [Prompts OpenAI détaillés](#9-prompts-openai-détaillés)
10. [Système i18n FR/EN](#10-système-i18n-fren)
11. [Types TypeScript](#11-types-typescript)
12. [Services et logique métier](#12-services-et-logique-métier)
13. [Flux utilisateur complet](#13-flux-utilisateur-complet)
14. [Ordre de développement](#14-ordre-de-développement)
15. [Monétisation et growth](#15-monétisation-et-growth)

---

## 1. VISION PRODUIT ET DIFFÉRENCIATION

### Le problème
Chaque soir, des millions de personnes ouvrent leur frigo et se demandent "qu'est-ce que je mange ?". Ils finissent par commander Uber Eats ou faire des pâtes au beurre. Les apps de recettes existantes proposent des recettes qui nécessitent 15 ingrédients qu'on n'a pas. Les générateurs IA donnent des recettes génériques et fades.

### La solution FridgeApp
Une app qui part de CE QUE TU AS et qui te propose des recettes VRAIMENT bonnes et INNOVANTES — pas des "omelette aux champignons" quand tu as des oeufs et des champignons. On veut que l'utilisateur dise "wow, j'aurais jamais pensé à ça".

### Différenciation clé vs concurrence

| Feature | Apps classiques | Générateurs IA | **FridgeApp** |
|---------|----------------|----------------|---------------|
| Part de tes ingrédients | Non | Oui | **Oui** |
| Recettes originales | Non (base fixe) | Génériques | **Flavor pairing scientifique** |
| Photo du frigo | Non | Rarement | **Oui (GPT-4o Vision)** |
| Avec/sans courses | Non | Non | **Choix utilisateur** |
| Personnalité/mascotte | Non | Non | **Chef Fridge animé** |
| Base de données pro | Oui mais fixe | Non | **2M+ recettes enrichies par IA** |

---

## 2. STRATÉGIE RECETTES : PAS DE RECETTES IA NULLES

### Le problème des recettes IA
Quand tu demandes à ChatGPT "fais-moi une recette avec du poulet et des tomates", tu obtiens une recette correcte mais ENNUYEUSE. Zéro créativité, zéro surprise, zéro "wow". C'est parce que le LLM génère le résultat le plus probable statistiquement — et le plus probable, c'est le plus banal.

### Notre approche : 3 couches de qualité

#### Couche 1 : Base de données de recettes réelles (RecipeNLG + curation)
On ne part JAMAIS de zéro. On a une base de 2M+ recettes réelles provenant de chefs, blogs culinaires, et traditions du monde entier. Quand l'utilisateur donne ses ingrédients, on cherche D'ABORD dans cette base les recettes qui matchent.

**Logique de matching :**
```
1. Récupérer les ingrédients de l'utilisateur
2. Chercher dans la base les recettes qui utilisent >= 70% de ces ingrédients
3. Scorer par : (a) % d'ingrédients matchés, (b) note de popularité, (c) originalité
4. Sélectionner les top 10 candidates
5. Passer à la Couche 2 pour enrichissement
```

#### Couche 2 : Enrichissement IA avec flavor pairing scientifique
On utilise le concept de FlavorGraph (recherche Sony AI / Korea University) : les ingrédients partagent des composés moléculaires aromatiques. Deux ingrédients avec des composés similaires ou complémentaires créent des combinaisons surprenantes et délicieuses.

**Exemples de pairings non-évidents qui fonctionnent :**
- Fraise + basilic (partagent le linalol)
- Chocolat + avocat (profils lipidiques complémentaires)
- Carotte + cumin + orange (terpènes communs)
- Fromage bleu + poire + noix (contraste acide/gras/croquant)
- Betterave + chèvre + noisette (terreux + acide + torréfié)

**Intégration dans le prompt IA :**
On injecte dans le prompt une instruction de flavor pairing AVANT la génération de recette. Le LLM ne génère pas "la recette la plus probable" mais "la recette la plus intéressante selon les principes de food pairing".

#### Couche 3 : Personnalisation et apprentissage
Au fil du temps, l'app apprend les goûts de l'utilisateur :
- Quelles recettes il sauvegarde en favoris
- Quelles cuisines il préfère (française, asiatique, mexicaine...)
- Son niveau de difficulté préféré
- Ses allergies/restrictions (végétarien, sans gluten, etc.)
- Ses ingrédients fréquents

**Stocké dans Supabase → injecté dans les prompts IA pour personnalisation.**

### Système de scoring des recettes

Chaque recette proposée est scorée sur 5 axes :

```
SCORE TOTAL = (Match × 0.3) + (Originalité × 0.25) + (Faisabilité × 0.2) + (Saveur × 0.15) + (Temps × 0.1)

- Match : % d'ingrédients de l'utilisateur utilisés (0-100)
- Originalité : inverse de la fréquence (recettes communes = score bas)
- Faisabilité : nombre d'étapes, équipement requis, technique
- Saveur : basé sur les principes de flavor pairing
- Temps : inversement proportionnel au temps total
```

---

## 3. DATASETS DE RECETTES À INTÉGRER

### Dataset principal : RecipeNLG
- **Source :** https://recipenlg.cs.put.poznan.pl/
- **Taille :** 2,231,142 recettes
- **Format :** JSON (id, title, ingredients[], directions[], NER tags)
- **Langue :** Anglais (on traduit les plus populaires en FR via IA batch)
- **Licence :** Recherche académique, utilisable pour apps

### Dataset complémentaire : Recipe Dataset 2M+
- **Source :** Kaggle (wilmerarltstrmberg/recipe-dataset-over-2m)
- **Taille :** 2M+ recettes
- **Intérêt :** Catégorisation par type de cuisine, temps de cuisson

### Dataset niché : Epicurious 13.5k
- **Source :** Kaggle (josephmdev/recipes)
- **Taille :** 13,500 recettes
- **Intérêt :** Recettes GOURMET de qualité supérieure, avec ratings

### Stratégie de stockage dans Supabase

On ne stocke PAS 2M de recettes dans Supabase directement (trop cher). Stratégie :

```
Phase 1 (MVP) :
- Importer 5,000 recettes curatées manuellement depuis Epicurious (les mieux notées)
- Importer 15,000 recettes populaires depuis RecipeNLG (filtrées par NER tags)
- Total : ~20,000 recettes de qualité dans Supabase
- Indexer par ingrédients pour recherche rapide

Phase 2 (Post-launch) :
- Pipeline batch : prendre les 2M recettes, les filtrer par qualité (NER tags complets, instructions claires)
- Stocker les meilleures 100k dans Supabase
- Utiliser Supabase Full Text Search pour matching rapide

Phase 3 (Scale) :
- Vector embeddings des recettes dans Supabase pgvector
- Recherche sémantique : "quelque chose de réconfortant avec du poulet" → matching par similarité
```

### Script d'import initial

```python
# Script à exécuter une seule fois pour peupler la base
# 1. Télécharger RecipeNLG depuis HuggingFace
# 2. Filtrer : garder seulement les recettes avec >= 4 ingrédients ET >= 3 étapes
# 3. Scorer par "qualité" (longueur instructions, diversité ingrédients)
# 4. Prendre le top 15,000
# 5. Traduire les 5,000 meilleures en français via batch GPT-4o-mini
# 6. Insérer dans Supabase via API
```

---

## 4. MODES UTILISATEUR : AVEC/SANS COURSES

### Le choix crucial : l'utilisateur décide

Après avoir listé ses ingrédients (photo ou manuel), l'utilisateur voit un écran de choix :

```
┌─────────────────────────────────────┐
│                                     │
│   [Mascotte curious, tête penchée]  │
│                                     │
│   "Tu veux cuisiner comment ?"      │
│                                     │
│   ┌─────────────────────────────┐   │
│   │  🏠  AVEC CE QUE J'AI      │   │
│   │  Recettes faisables         │   │
│   │  maintenant, zéro courses   │   │
│   └─────────────────────────────┘   │
│                                     │
│   ┌─────────────────────────────┐   │
│   │  🛒  JE PEUX FAIRE         │   │
│   │  DES COURSES               │   │
│   │  Recettes plus ambitieuses  │   │
│   │  + liste de courses auto    │   │
│   └─────────────────────────────┘   │
│                                     │
│   ┌─────────────────────────────┐   │
│   │  🎲  SURPRISE MOI          │   │
│   │  Un mix des deux :          │   │
│   │  1 facile + 1 ambitieuse    │   │
│   │  + 1 totalement inattendue  │   │
│   └─────────────────────────────┘   │
│                                     │
└─────────────────────────────────────┘
```

### Mode 1 : "AVEC CE QUE J'AI" (Sans courses)

**Comportement IA :**
- STRICTEMENT limité aux ingrédients fournis + basiques (sel, poivre, huile, eau, farine, sucre)
- Cherche d'abord dans la base de 20k recettes un match >= 85%
- Si trouvé : propose la recette existante enrichie par l'IA (tips, variantes)
- Si pas trouvé : génère via IA avec contrainte stricte "UNIQUEMENT ces ingrédients"
- 3 recettes proposées, classées par originalité décroissante

**Prompt IA spécifique :** Voir section 9.

### Mode 2 : "JE PEUX FAIRE DES COURSES" (Avec courses)

**Comportement IA :**
- Peut ajouter jusqu'à 5 ingrédients supplémentaires maximum
- Priorise les recettes plus ambitieuses et gastronomiques
- Cherche dans la base les recettes les mieux notées qui matchent >= 60%
- Génère une liste de courses automatique pour les ingrédients manquants
- Utilise le flavor pairing pour suggérer des combos surprenantes

**Prompt IA spécifique :** Voir section 9.

### Mode 3 : "SURPRISE MOI" (Mix)

**Comportement IA :**
- Recette 1 : Faisable maintenant (mode 1)
- Recette 2 : Ambitieuse avec courses (mode 2)
- Recette 3 : "Wild card" — recette totalement inattendue basée sur le flavor pairing moléculaire. L'IA cherche des combinaisons non-évidentes qui fonctionnent scientifiquement.

**C'est LE mode qui fait le "wow" et le bouche-à-oreille viral.**

---

## 5. ARCHITECTURE TECHNIQUE COMPLÈTE

### Stack confirmé

```
Frontend:     Expo (React Native) + TypeScript
Backend:      Supabase (PostgreSQL + Auth + Storage + RLS + pgvector)
IA Vision:    OpenAI GPT-4o (analyse photo frigo)
IA Recettes:  OpenAI GPT-4o (génération recettes + flavor pairing)
IA Batch:     OpenAI GPT-4o-mini (traduction recettes, enrichissement base)
Animations:   react-native-reanimated + react-native-svg
i18n:         i18next + react-i18next
State:        React Context API (Auth, Recipe, Language, Mascot, Toast)
Navigation:   React Navigation 6 (Stack + Bottom Tabs)
Images:       expo-image-picker + expo-camera
Payments:     RevenueCat (pour in-app subscriptions iOS/Android)
```

### Arborescence complète des fichiers

```
fridgeapp/
├── app.json
├── eas.json
├── package.json
├── tsconfig.json
├── babel.config.js
├── .env.example
├── App.tsx
│
├── assets/
│   └── fonts/
│       ├── Inter-Regular.ttf
│       ├── Inter-Bold.ttf
│       └── Inter-SemiBold.ttf
│
├── scripts/
│   ├── import-recipes.py          # Script import initial base recettes
│   ├── translate-recipes.py       # Script traduction FR batch
│   └── seed-ingredients.sql       # Seed ingrédients de base
│
├── supabase/
│   ├── schema.sql                 # Schema complet (voir section 6)
│   ├── seed.sql                   # Données initiales
│   └── rls-policies.sql           # Politiques RLS
│
├── src/
│   ├── navigation/
│   │   ├── RootNavigator.tsx      # Switch Auth/App
│   │   ├── AuthNavigator.tsx      # Stack: Splash → Login → Signup → Forgot
│   │   └── AppNavigator.tsx       # Bottom Tabs: Home | Favorites | History | Settings
│   │
│   ├── screens/
│   │   ├── auth/
│   │   │   ├── SplashScreen.tsx
│   │   │   ├── LoginScreen.tsx
│   │   │   ├── SignUpScreen.tsx
│   │   │   └── ForgotPasswordScreen.tsx
│   │   │
│   │   └── main/
│   │       ├── HomeScreen.tsx              # Accueil + nouvelle génération
│   │       ├── AddIngredientsScreen.tsx    # Choix photo/manuel
│   │       ├── CameraScreen.tsx            # Capture photo frigo
│   │       ├── ManualInputScreen.tsx       # Saisie manuelle ingrédients
│   │       ├── ModeSelectionScreen.tsx     # NOUVEAU: choix avec/sans courses/surprise
│   │       ├── RecipeGenerationScreen.tsx  # Loading + 3 résultats
│   │       ├── RecipeDetailScreen.tsx      # Détail 1 recette
│   │       ├── ShoppingListScreen.tsx      # Liste de courses
│   │       ├── FavoritesScreen.tsx         # Recettes sauvegardées
│   │       ├── HistoryScreen.tsx           # Historique générations
│   │       ├── SettingsScreen.tsx          # Paramètres
│   │       ├── ProfileScreen.tsx           # Profil + stats
│   │       ├── PreferencesScreen.tsx       # NOUVEAU: régime, allergies, cuisines préférées
│   │       └── OnboardingScreen.tsx        # NOUVEAU: onboarding première fois
│   │
│   ├── components/
│   │   ├── mascot/
│   │   │   ├── MascotSVG.tsx              # SVG pur du personnage
│   │   │   ├── MascotAnimated.tsx          # Wrapper animations reanimated
│   │   │   ├── MascotBubble.tsx            # Bulle de dialogue de la mascotte
│   │   │   └── useMascotState.ts           # Hook pour changer l'état
│   │   │
│   │   ├── common/
│   │   │   ├── Button.tsx
│   │   │   ├── TextInput.tsx
│   │   │   ├── Card.tsx
│   │   │   ├── Header.tsx
│   │   │   ├── LoadingDots.tsx
│   │   │   ├── ErrorBoundary.tsx
│   │   │   ├── SafeAreaWrapper.tsx
│   │   │   ├── GradientBackground.tsx
│   │   │   └── AnimatedCounter.tsx
│   │   │
│   │   ├── recipe/
│   │   │   ├── RecipeCard.tsx
│   │   │   ├── RecipeList.tsx
│   │   │   ├── RecipeSteps.tsx
│   │   │   ├── DifficultyBadge.tsx
│   │   │   ├── TimeBadge.tsx
│   │   │   ├── FavoriteButton.tsx
│   │   │   └── FlavorPairingBadge.tsx      # NOUVEAU: badge "combo surprise"
│   │   │
│   │   ├── ingredients/
│   │   │   ├── IngredientChip.tsx
│   │   │   ├── IngredientGrid.tsx
│   │   │   ├── IngredientSearch.tsx
│   │   │   └── IngredientCategory.tsx
│   │   │
│   │   ├── shopping/
│   │   │   ├── ShoppingItem.tsx
│   │   │   ├── ShoppingCategory.tsx
│   │   │   └── ShoppingExport.tsx
│   │   │
│   │   └── ui/
│   │       ├── Badge.tsx
│   │       ├── Divider.tsx
│   │       ├── Modal.tsx
│   │       ├── Toast.tsx
│   │       ├── ProgressBar.tsx
│   │       ├── StarRating.tsx
│   │       └── ModeCard.tsx               # NOUVEAU: card pour sélection mode
│   │
│   ├── services/
│   │   ├── supabase.ts                    # Client + config Supabase
│   │   ├── openai.ts                      # Client OpenAI
│   │   ├── auth.ts                        # Login, signup, logout, resetPassword
│   │   ├── vision.ts                      # GPT-4o Vision : photo → ingrédients
│   │   ├── generation.ts                  # GPT-4o : ingrédients → recettes
│   │   ├── recipeSearch.ts                # NOUVEAU: recherche dans base 20k recettes
│   │   ├── flavorPairing.ts               # NOUVEAU: logique flavor pairing
│   │   ├── shoppingList.ts                # Génération liste courses
│   │   ├── favorites.ts                   # CRUD favoris
│   │   ├── history.ts                     # CRUD historique
│   │   ├── preferences.ts                 # NOUVEAU: préférences utilisateur
│   │   ├── storage.ts                     # Upload photos Supabase Storage
│   │   ├── imageProcessing.ts             # Resize, compress avant upload
│   │   └── scoring.ts                     # NOUVEAU: scoring recettes (match, originalité, etc.)
│   │
│   ├── context/
│   │   ├── AuthContext.tsx
│   │   ├── RecipeContext.tsx
│   │   ├── LanguageContext.tsx
│   │   ├── MascotContext.tsx
│   │   ├── PreferencesContext.tsx          # NOUVEAU
│   │   └── ToastContext.tsx
│   │
│   ├── hooks/
│   │   ├── useAuth.ts
│   │   ├── useRecipes.ts
│   │   ├── useLanguage.ts
│   │   ├── useToast.ts
│   │   ├── useCamera.ts
│   │   ├── useRecipeGeneration.ts
│   │   ├── useMascotState.ts
│   │   ├── usePreferences.ts              # NOUVEAU
│   │   └── useShoppingList.ts             # NOUVEAU
│   │
│   ├── types/
│   │   ├── index.ts
│   │   ├── auth.ts
│   │   ├── recipe.ts
│   │   ├── ingredient.ts
│   │   ├── user.ts
│   │   ├── api.ts
│   │   ├── mascot.ts
│   │   ├── mode.ts                        # NOUVEAU: types pour les 3 modes
│   │   └── preferences.ts                 # NOUVEAU
│   │
│   ├── i18n/
│   │   ├── config.ts
│   │   └── translations/
│   │       ├── en.json
│   │       └── fr.json
│   │
│   ├── config/
│   │   ├── api.ts                         # URLs, clés
│   │   ├── prompts.ts                     # TOUS les prompts OpenAI
│   │   ├── constants.ts                   # Constantes globales
│   │   └── flavorPairings.ts              # NOUVEAU: data flavor pairing statique
│   │
│   ├── styles/
│   │   ├── colors.ts
│   │   ├── spacing.ts
│   │   ├── typography.ts
│   │   ├── theme.ts
│   │   └── shadows.ts
│   │
│   └── utils/
│       ├── validation.ts
│       ├── formatting.ts
│       ├── scoring.ts
│       ├── storage.ts                     # AsyncStorage helpers
│       └── logger.ts
```

---

## 6. SCHÉMA SUPABASE COMPLET (SQL)

```sql
-- ==============================================
-- FRIDGEAPP - SCHEMA COMPLET SUPABASE
-- ==============================================

-- Extensions nécessaires
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
-- CREATE EXTENSION IF NOT EXISTS "vector"; -- Pour Phase 3 (pgvector)

-- ==============================================
-- TABLE: profiles (liée à auth.users)
-- ==============================================
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT UNIQUE,
  email TEXT NOT NULL,
  avatar_url TEXT,
  preferred_language TEXT DEFAULT 'fr' CHECK (preferred_language IN ('fr', 'en')),
  dietary_preferences TEXT[] DEFAULT '{}',
    -- Ex: {'vegetarian', 'gluten_free', 'dairy_free', 'vegan', 'halal', 'kosher'}
  allergies TEXT[] DEFAULT '{}',
    -- Ex: {'nuts', 'shellfish', 'eggs', 'soy', 'lactose'}
  preferred_cuisines TEXT[] DEFAULT '{}',
    -- Ex: {'french', 'italian', 'japanese', 'mexican', 'indian', 'thai'}
  skill_level TEXT DEFAULT 'intermediate' CHECK (skill_level IN ('beginner', 'intermediate', 'advanced')),
  household_size INTEGER DEFAULT 2,
  onboarding_completed BOOLEAN DEFAULT FALSE,
  is_premium BOOLEAN DEFAULT FALSE,
  daily_generation_count INTEGER DEFAULT 0,
  last_generation_date DATE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Trigger pour créer un profil à l'inscription
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, email, username)
  VALUES (NEW.id, NEW.email, split_part(NEW.email, '@', 1));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Trigger pour reset daily_generation_count chaque jour
CREATE OR REPLACE FUNCTION reset_daily_generations()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.last_generation_date IS DISTINCT FROM CURRENT_DATE THEN
    NEW.daily_generation_count := 0;
    NEW.last_generation_date := CURRENT_DATE;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER before_profile_update
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION reset_daily_generations();

-- ==============================================
-- TABLE: ingredients_catalog (catalogue global)
-- ==============================================
CREATE TABLE ingredients_catalog (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name_fr TEXT NOT NULL,
  name_en TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN (
    'fruit', 'vegetable', 'dairy', 'meat', 'fish',
    'grain', 'spice', 'oil', 'condiment', 'herb',
    'nut', 'legume', 'egg', 'beverage', 'other'
  )),
  is_basic BOOLEAN DEFAULT FALSE,
    -- TRUE pour sel, poivre, huile, eau, farine, sucre, beurre
  flavor_profile TEXT[] DEFAULT '{}',
    -- Ex: {'sweet', 'umami', 'bitter', 'sour', 'salty', 'spicy', 'earthy', 'floral'}
  common_pairings TEXT[] DEFAULT '{}',
    -- Ex: pour 'tomate': {'basilic', 'mozzarella', 'ail', 'olive'}
  season TEXT[] DEFAULT '{}',
    -- Ex: {'spring', 'summer'} pour les fraises
  icon_name TEXT,
    -- Nom de l'icône pour l'UI (optionnel)
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index pour recherche rapide par nom
CREATE INDEX idx_ingredients_name_fr ON ingredients_catalog USING gin(to_tsvector('french', name_fr));
CREATE INDEX idx_ingredients_name_en ON ingredients_catalog USING gin(to_tsvector('english', name_en));
CREATE INDEX idx_ingredients_category ON ingredients_catalog(category);

-- ==============================================
-- TABLE: recipes_base (base de 20k+ recettes importées)
-- ==============================================
CREATE TABLE recipes_base (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title_fr TEXT,
  title_en TEXT NOT NULL,
  description_fr TEXT,
  description_en TEXT,
  instructions_fr TEXT,
  instructions_en TEXT NOT NULL,
  ingredients_list TEXT[] NOT NULL,
    -- Array simple des noms d'ingrédients pour matching rapide
  ingredients_detailed JSONB,
    -- Ex: [{"name": "tomato", "quantity": "2", "unit": "medium"}, ...]
  difficulty TEXT DEFAULT 'medium' CHECK (difficulty IN ('easy', 'medium', 'hard')),
  prep_time_minutes INTEGER,
  cook_time_minutes INTEGER,
  total_time_minutes INTEGER GENERATED ALWAYS AS (
    COALESCE(prep_time_minutes, 0) + COALESCE(cook_time_minutes, 0)
  ) STORED,
  servings INTEGER DEFAULT 4,
  cuisine_type TEXT,
    -- Ex: 'french', 'italian', 'mexican', 'japanese', 'indian', 'fusion'
  meal_type TEXT,
    -- Ex: 'breakfast', 'lunch', 'dinner', 'snack', 'dessert', 'appetizer'
  source TEXT DEFAULT 'imported',
    -- 'imported' (dataset), 'ai_generated', 'user_submitted'
  source_url TEXT,
  rating DECIMAL(3,2) DEFAULT 0,
    -- Score global 0-5
  popularity_score INTEGER DEFAULT 0,
    -- Nombre de fois sélectionnée/favoritée
  originality_score DECIMAL(3,2) DEFAULT 0,
    -- Score d'originalité calculé (inverse de fréquence combinaison)
  tags TEXT[] DEFAULT '{}',
    -- Ex: {'quick', 'comfort_food', 'healthy', 'budget', 'gourmet', 'one_pot'}
  is_vegetarian BOOLEAN DEFAULT FALSE,
  is_vegan BOOLEAN DEFAULT FALSE,
  is_gluten_free BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index pour recherche Full Text
CREATE INDEX idx_recipes_ingredients ON recipes_base USING gin(ingredients_list);
CREATE INDEX idx_recipes_cuisine ON recipes_base(cuisine_type);
CREATE INDEX idx_recipes_difficulty ON recipes_base(difficulty);
CREATE INDEX idx_recipes_tags ON recipes_base USING gin(tags);
CREATE INDEX idx_recipes_total_time ON recipes_base(total_time_minutes);

-- Fonction de recherche de recettes par ingrédients
CREATE OR REPLACE FUNCTION search_recipes_by_ingredients(
  user_ingredients TEXT[],
  min_match_percent DECIMAL DEFAULT 0.7,
  max_results INTEGER DEFAULT 20,
  cuisine_filter TEXT DEFAULT NULL,
  difficulty_filter TEXT DEFAULT NULL,
  max_time_filter INTEGER DEFAULT NULL
)
RETURNS TABLE (
  recipe_id UUID,
  title_en TEXT,
  title_fr TEXT,
  match_percentage DECIMAL,
  missing_ingredients TEXT[],
  total_time INTEGER
)
LANGUAGE plpgsql AS $$
BEGIN
  RETURN QUERY
  SELECT
    r.id AS recipe_id,
    r.title_en,
    r.title_fr,
    (
      SELECT COUNT(*)::DECIMAL / GREATEST(array_length(r.ingredients_list, 1), 1)
      FROM unnest(r.ingredients_list) AS ri
      WHERE ri = ANY(user_ingredients)
    ) AS match_percentage,
    (
      SELECT ARRAY_AGG(ri)
      FROM unnest(r.ingredients_list) AS ri
      WHERE ri != ALL(user_ingredients)
    ) AS missing_ingredients,
    r.total_time_minutes AS total_time
  FROM recipes_base r
  WHERE
    (cuisine_filter IS NULL OR r.cuisine_type = cuisine_filter)
    AND (difficulty_filter IS NULL OR r.difficulty = difficulty_filter)
    AND (max_time_filter IS NULL OR r.total_time_minutes <= max_time_filter)
  HAVING (
    SELECT COUNT(*)::DECIMAL / GREATEST(array_length(r.ingredients_list, 1), 1)
    FROM unnest(r.ingredients_list) AS ri
    WHERE ri = ANY(user_ingredients)
  ) >= min_match_percent
  ORDER BY match_percentage DESC, r.popularity_score DESC
  LIMIT max_results;
END;
$$;

-- ==============================================
-- TABLE: generations (historique de chaque génération)
-- ==============================================
CREATE TABLE generations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  source_type TEXT NOT NULL CHECK (source_type IN ('photo', 'manual')),
  mode TEXT NOT NULL CHECK (mode IN ('no_shopping', 'with_shopping', 'surprise')),
    -- NOUVEAU: le mode choisi par l'utilisateur
  image_url TEXT,
    -- URL Supabase Storage si source_type = 'photo'
  detected_ingredients TEXT[] NOT NULL,
    -- Ingrédients détectés/saisis
  language TEXT DEFAULT 'fr' CHECK (language IN ('fr', 'en')),
  generated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_generations_user ON generations(user_id);
CREATE INDEX idx_generations_date ON generations(generated_at DESC);

-- ==============================================
-- TABLE: generated_recipes (recettes générées pour une génération)
-- ==============================================
CREATE TABLE generated_recipes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  generation_id UUID NOT NULL REFERENCES generations(id) ON DELETE CASCADE,
  rank INTEGER NOT NULL CHECK (rank BETWEEN 1 AND 3),
    -- Position dans les 3 résultats
  source TEXT NOT NULL CHECK (source IN ('database', 'ai_generated', 'ai_enhanced')),
    -- D'où vient la recette
  base_recipe_id UUID REFERENCES recipes_base(id),
    -- Si source = 'database' ou 'ai_enhanced', lien vers la recette de base
  title_fr TEXT NOT NULL,
  title_en TEXT NOT NULL,
  description_fr TEXT,
  description_en TEXT,
  instructions_fr TEXT NOT NULL,
  instructions_en TEXT NOT NULL,
  ingredients_detailed JSONB NOT NULL,
    -- [{"name": "...", "quantity": "...", "unit": "...", "is_available": true/false}]
  difficulty TEXT DEFAULT 'medium',
  prep_time_minutes INTEGER,
  cook_time_minutes INTEGER,
  servings INTEGER DEFAULT 4,
  cuisine_type TEXT,
  match_score DECIMAL(5,2),
    -- Score de matching avec ingrédients utilisateur
  originality_score DECIMAL(5,2),
    -- Score d'originalité
  flavor_pairing_note TEXT,
    -- NOUVEAU: explication du flavor pairing utilisé (affiché à l'utilisateur)
    -- Ex: "Le cumin et la carotte partagent des terpènes qui créent une synergie aromatique"
  is_wild_card BOOLEAN DEFAULT FALSE,
    -- NOUVEAU: TRUE si c'est la recette "surprise" du mode Surprise
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(generation_id, rank)
);

CREATE INDEX idx_generated_recipes_generation ON generated_recipes(generation_id);

-- ==============================================
-- TABLE: favorites
-- ==============================================
CREATE TABLE favorites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  generated_recipe_id UUID NOT NULL REFERENCES generated_recipes(id) ON DELETE CASCADE,
  notes TEXT,
    -- Notes personnelles de l'utilisateur sur la recette
  personal_rating INTEGER CHECK (personal_rating BETWEEN 1 AND 5),
    -- Note personnelle
  cooked_count INTEGER DEFAULT 0,
    -- Nombre de fois cuisiné
  last_cooked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, generated_recipe_id)
);

CREATE INDEX idx_favorites_user ON favorites(user_id);

-- ==============================================
-- TABLE: shopping_lists
-- ==============================================
CREATE TABLE shopping_lists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  generation_id UUID NOT NULL REFERENCES generations(id) ON DELETE CASCADE,
  name TEXT,
    -- Nom optionnel de la liste ("Courses du 15 avril")
  is_completed BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_shopping_lists_user ON shopping_lists(user_id);

-- ==============================================
-- TABLE: shopping_list_items
-- ==============================================
CREATE TABLE shopping_list_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shopping_list_id UUID NOT NULL REFERENCES shopping_lists(id) ON DELETE CASCADE,
  ingredient_name_fr TEXT NOT NULL,
  ingredient_name_en TEXT NOT NULL,
  quantity TEXT,
    -- "2 moyennes" ou "200g" — texte libre pour flexibilité
  category TEXT,
    -- Pour groupement dans l'UI
  checked BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_shopping_items_list ON shopping_list_items(shopping_list_id);

-- ==============================================
-- TABLE: flavor_pairings (données flavor pairing statiques)
-- ==============================================
CREATE TABLE flavor_pairings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ingredient_a TEXT NOT NULL,
  ingredient_b TEXT NOT NULL,
  pairing_score DECIMAL(3,2) NOT NULL,
    -- 0-1, plus c'est haut plus c'est compatible
  shared_compounds TEXT[],
    -- Ex: {'linalol', 'limonene'}
  pairing_type TEXT CHECK (pairing_type IN ('classic', 'innovative', 'molecular')),
  explanation_fr TEXT,
  explanation_en TEXT,
  UNIQUE(ingredient_a, ingredient_b)
);

CREATE INDEX idx_pairings_a ON flavor_pairings(ingredient_a);
CREATE INDEX idx_pairings_b ON flavor_pairings(ingredient_b);

-- ==============================================
-- RLS POLICIES (Row Level Security)
-- ==============================================
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE generations ENABLE ROW LEVEL SECURITY;
ALTER TABLE generated_recipes ENABLE ROW LEVEL SECURITY;
ALTER TABLE favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE shopping_lists ENABLE ROW LEVEL SECURITY;
ALTER TABLE shopping_list_items ENABLE ROW LEVEL SECURITY;

-- Profiles
CREATE POLICY "Users read own profile" ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);

-- Recipes base (lecture publique)
-- Pas de RLS sur recipes_base : tout le monde peut lire

-- Generations
CREATE POLICY "Users read own generations" ON generations FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users create own generations" ON generations FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Generated recipes (via génération)
CREATE POLICY "Users read own generated recipes" ON generated_recipes FOR SELECT
  USING (generation_id IN (SELECT id FROM generations WHERE user_id = auth.uid()));
CREATE POLICY "Users create generated recipes" ON generated_recipes FOR INSERT
  WITH CHECK (generation_id IN (SELECT id FROM generations WHERE user_id = auth.uid()));

-- Favorites
CREATE POLICY "Users read own favorites" ON favorites FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users create own favorites" ON favorites FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own favorites" ON favorites FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users delete own favorites" ON favorites FOR DELETE USING (auth.uid() = user_id);

-- Shopping lists
CREATE POLICY "Users read own lists" ON shopping_lists FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users create own lists" ON shopping_lists FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own lists" ON shopping_lists FOR UPDATE USING (auth.uid() = user_id);

-- Shopping list items (via shopping list)
CREATE POLICY "Users read own list items" ON shopping_list_items FOR SELECT
  USING (shopping_list_id IN (SELECT id FROM shopping_lists WHERE user_id = auth.uid()));
CREATE POLICY "Users create own list items" ON shopping_list_items FOR INSERT
  WITH CHECK (shopping_list_id IN (SELECT id FROM shopping_lists WHERE user_id = auth.uid()));
CREATE POLICY "Users update own list items" ON shopping_list_items FOR UPDATE
  USING (shopping_list_id IN (SELECT id FROM shopping_lists WHERE user_id = auth.uid()));

-- Flavor pairings (lecture publique)
-- Pas de RLS sur flavor_pairings : données de référence
```

---

## 7. MASCOTTE SVG ANIMÉE : CHEF FRIDGE

### Concept visuel

**"Chef Fridge"** — Un petit frigo anthropomorphe kawaii avec une toque de chef.

```
        ████████
       ██ TOQUE ██          ← Toque de chef (blanc, 3 bosses)
       ██████████
     ┌────────────┐
     │  ◉      ◉  │         ← Yeux ronds avec pupils animables
     │             │
     │    ╰──╯     │         ← Bouche (courbe variable selon état)
     │             │
     │  ┌───────┐  │         ← Poignée du frigo (devient "bras" animé)
     │  │       │  │
     │  └───────┘  │
     │─────────────│         ← Ligne séparation haut/bas frigo
     │             │
     │    ❄️       │         ← Petit flocon décoratif
     │             │
     └────────────┘
        ██    ██             ← Petits pieds
```

### Structure SVG détaillée

Le SVG est composé de groupes `<g>` animables indépendamment :

```xml
<Svg viewBox="0 0 200 280">
  <!-- Groupe: Corps -->
  <G id="body">
    <Rect rx="20" ... fill="#7DD3FC" />  <!-- Corps bleu clair -->
    <Line ... stroke="#BAE6FD" />          <!-- Séparation haut/bas -->
    <Rect rx="5" ... fill="#F0F9FF" />     <!-- Poignée -->
    <Circle r="3" fill="#BAE6FD" />        <!-- Flocon -->
  </G>

  <!-- Groupe: Toque (animable: rotation, saut) -->
  <G id="toque">
    <Path d="..." fill="#FFFFFF" />         <!-- Forme toque 3 bosses -->
    <Rect ... fill="#FFFFFF" />             <!-- Base toque -->
  </G>

  <!-- Groupe: Yeux (animables: position pupille, taille, clignement) -->
  <G id="eyes">
    <Circle id="eye-left-white" r="15" fill="#FFFFFF" />
    <Circle id="eye-left-pupil" r="8" fill="#1E293B" />  <!-- Animable x,y -->
    <Circle id="eye-right-white" r="15" fill="#FFFFFF" />
    <Circle id="eye-right-pupil" r="8" fill="#1E293B" /> <!-- Animable x,y -->
    <!-- Paupières (pour clignement) -->
    <Rect id="eyelid-left" fill="#7DD3FC" opacity="0" />  <!-- Animable opacity -->
    <Rect id="eyelid-right" fill="#7DD3FC" opacity="0" />
  </G>

  <!-- Groupe: Bouche (animable: courbe, taille) -->
  <G id="mouth">
    <Path id="mouth-path" d="M 80,160 Q 100,175 120,160"
          fill="none" stroke="#1E293B" strokeWidth="3" />
    <!-- Le Q (quadratic bezier) contrôle la courbe:
         Q 100,175 = sourire
         Q 100,155 = triste
         Q 100,165 = neutre -->
  </G>

  <!-- Groupe: Pieds (animable: position pour saut) -->
  <G id="feet">
    <Rect rx="8" ... fill="#60A5FA" />
    <Rect rx="8" ... fill="#60A5FA" />
  </G>

  <!-- Groupe: Effets spéciaux (étoiles, coeurs, etc.) -->
  <G id="effects">
    <!-- Étoiles pour celebration (opacity animable) -->
    <Path id="star-1" d="..." fill="#FBBF24" opacity="0" />
    <Path id="star-2" d="..." fill="#FBBF24" opacity="0" />
    <Path id="star-3" d="..." fill="#FBBF24" opacity="0" />
    <!-- Coeur pour favori (scale animable) -->
    <Path id="heart" d="..." fill="#EF4444" opacity="0" />
    <!-- Points de suspension pour loading -->
    <Circle id="dot-1" r="4" fill="#64748B" opacity="0" />
    <Circle id="dot-2" r="4" fill="#64748B" opacity="0" />
    <Circle id="dot-3" r="4" fill="#64748B" opacity="0" />
  </G>
</Svg>
```

### 6 États émotionnels et leurs animations

#### État 1 : IDLE (par défaut)
```
Déclencheur : aucune action en cours
Animations :
  - Clignement yeux : toutes les 3-4 secondes (random)
    → eyelid opacity: 0 → 1 → 0 en 200ms
  - Léger balancement : corps tilt -2° à +2° en boucle (2s cycle)
  - Pupils : léger mouvement aléatoire (±3px)
  - Bouche : neutre (Q 100,165)
Durée : boucle infinie
```

#### État 2 : HAPPY (recette générée, favori ajouté)
```
Déclencheur : recettes reçues, favori ajouté
Animations :
  - Transition depuis état précédent : 300ms
  - Yeux : agrandissement pupils (r: 8 → 10, 200ms)
  - Bouche : grand sourire (Q 100,180, 200ms)
  - Corps : petit saut vertical (-15px puis retour, 400ms, easing bounce)
  - Toque : léger saut aussi (suit le corps avec 50ms delay)
  - Joues : apparition 2 cercles rose pâle (opacity 0 → 0.5)
Durée : 1.5s puis transition vers idle
```

#### État 3 : CURIOUS (pendant saisie, avant détection)
```
Déclencheur : utilisateur tape des ingrédients, photo en cours d'analyse
Animations :
  - Tête penchée : corps tilt 8° droite (300ms)
  - Pupils : suivent vers le haut-droite (comme s'il réfléchissait)
  - Bouche : petite moue (Q 100,160, ouverture réduite)
  - Un sourcil levé (petit arc au-dessus de l'oeil droit)
  - Head tilt : gauche-droite lentement (2s cycle)
Durée : boucle tant que l'état persiste
```

#### État 4 : SAD (erreur, pas d'ingrédients, pas de résultats)
```
Déclencheur : erreur, photo vide, pas de match
Animations :
  - Yeux : pupils vers le bas (tristes), légèrement plus petits (r: 8 → 6)
  - Bouche : inversée (Q 100,150, sourire à l'envers)
  - Corps : léger affaissement (translateY +5px)
  - Toque : penchée (rotate -10°)
  - Petite goutte de sueur (animated path, apparition 0.5s)
Durée : 2s puis transition vers idle
```

#### État 5 : LOADING (génération IA en cours)
```
Déclencheur : appel OpenAI en cours
Animations :
  - Toque : rotation 360° continue (1.2s par tour, linear)
  - Yeux : fermés (paupières opacity 1), clignotement rapide toutes les 0.8s
  - Bouche : neutre concentrée (ligne droite)
  - 3 points de suspension : apparition séquentielle (dot-1 → dot-2 → dot-3)
    → opacity pulse 0 → 1 → 0, décalé de 200ms chacun, boucle
  - Corps : léger vibration (translateX ±1px, 100ms, boucle)
Durée : boucle tant que loading
```

#### État 6 : CELEBRATION (recette sauvée en favori, liste de courses complète)
```
Déclencheur : ajout favori, toutes les courses cochées
Animations :
  - Saut plus haut que happy (-25px, 500ms, easing spring)
  - Yeux : deviennent des étoiles (switch SVG path)
  - Bouche : grand "O" d'excitation (cercle au lieu de courbe)
  - 3 étoiles apparaissent autour : rotation + scale 0 → 1 → 0 (600ms)
  - Coeur : apparaît au-dessus de la tête (scale 0 → 1, float up, fade out)
  - Confettis : 6 petits rectangles de couleurs qui tombent (800ms)
Durée : 2s puis transition vers happy → idle
```

### Bulle de dialogue

La mascotte peut aussi afficher une bulle de dialogue avec du texte contextuel :

```
Contexte                    → Texte bulle (FR)
──────────────────────────────────────────────────
Premier lancement           → "Salut ! Montre-moi ton frigo !"
Après photo                 → "Hmm, voyons ce qu'il y a là-dedans..."
Détection réussie           → "J'ai trouvé [N] ingrédients !"
Génération en cours         → "Je mitonne quelque chose..."
Recettes prêtes             → "Tadaa ! 3 recettes rien que pour toi !"
Favori ajouté               → "Bonne idée de la garder !"
Pas d'ingrédient            → "Ton frigo fait la tête... Photo à refaire ?"
Liste courses vide          → "Tu as tout ce qu'il faut, chef !"
Mode surprise               → "Accroche-toi, je sors l'artillerie !"
```

---

## 8. DESCRIPTION DE CHAQUE ÉCRAN

### 8.0 OnboardingScreen.tsx (NOUVEAU — première utilisation)

**Objectif :** Collecter les préférences pour personnaliser dès le premier usage.

**Layout : 4 slides swipables**

```
SLIDE 1: "Bienvenue !"
  [Mascotte celebration, grande, centrée]
  "Je suis Chef Fridge, ton assistant cuisine !"
  [Bouton "Commencer" ou swipe]

SLIDE 2: "Tu manges comment ?"
  [Mascotte curious]
  [Grille de chips sélectionnables :]
    Omnivore | Végétarien | Végan | Sans gluten
    Sans lactose | Halal | Kasher
  [Multi-select possible]

SLIDE 3: "Quelles cuisines tu aimes ?"
  [Mascotte happy]
  [Grille avec drapeaux :]
    🇫🇷 Française | 🇮🇹 Italienne | 🇯🇵 Japonaise
    🇲🇽 Mexicaine | 🇮🇳 Indienne | 🇹🇭 Thaïe
    🇱🇧 Libanaise | 🇺🇸 Américaine | 🌍 Toutes !
  [Multi-select]

SLIDE 4: "Ton niveau en cuisine ?"
  [Mascotte idle]
  [3 cards :]
    🥚 Débutant — "Je sais faire cuire des pâtes"
    🍳 Intermédiaire — "Je me débrouille bien"
    👨‍🍳 Avancé — "Je veux des défis"
  [Single select]
  [Bouton "C'est parti !" → HomeScreen]
```

**Données sauvées :** profiles.dietary_preferences, profiles.preferred_cuisines, profiles.skill_level, profiles.onboarding_completed = true

### 8.1 SplashScreen.tsx

```
[Fond dégradé bleu #2563EB → #1E40AF, plein écran]
[Mascotte centrée, idle, taille 150x150]
[Texte "FridgeApp" — Inter Bold 48px, blanc]
[Sous-texte "Cuisine ce que tu as" — Inter Regular 16px, #93C5FD]
[Espace]
[Bouton "Connexion" — blanc, full width 85%, rounded 12px]
[Bouton "Créer un compte" — outline blanc, full width 85%]
[Texte petit "Continuer sans compte" — gris clair, underline]
```

### 8.2 LoginScreen.tsx

```
[Header avec bouton retour]
[Mascotte curious, taille 80x80, centrée]
[Bulle: "Content de te revoir !"]
[Champ email — icône enveloppe, placeholder "ton@email.com"]
[Champ mot de passe — icône cadenas, toggle oeil]
[Bouton "Connexion" — bleu, full width]
[Lien "Mot de passe oublié ?" — gris, centré]
[Divider "ou"]
[Bouton "Continuer avec Apple" — noir]
[Bouton "Continuer avec Google" — blanc bordure grise]

ERREUR: Toast rouge en haut, mascotte → sad 1.5s
SUCCÈS: Mascotte → happy, navigation vers Home
```

### 8.3 SignUpScreen.tsx

```
[Header avec bouton retour]
[Mascotte happy, taille 80x80]
[Bulle: "Bienvenue dans la cuisine !"]
[Champ nom d'utilisateur]
[Champ email]
[Champ mot de passe (avec indicateur force)]
[Champ confirmer mot de passe]
[Sélecteur langue : 🇫🇷 FR | 🇬🇧 EN — switch pill]
[Bouton "Créer mon compte" — vert #22C55E]

SUCCÈS: → OnboardingScreen
```

### 8.4 HomeScreen.tsx

```
[Safe area, fond blanc/gris très clair #F8FAFC]

[Header:]
  Gauche: "Salut [prénom] !" — Inter Bold 24px
  Droite: Avatar cercle (initiale si pas de photo)

[Section mascotte:]
  [Mascotte idle, 100x100, centrée]
  [Bulle contextuelle selon heure:]
    Matin: "Envie d'un bon petit-déj ?"
    Midi: "C'est l'heure de se régaler !"
    Soir: "On cuisine quoi ce soir ?"
    Nuit: "Un petit snack de minuit ?"

[CTA principal:]
  [GROS bouton bleu, rounded 16px, shadow, full width 90%]
  [Icône appareil photo + texte "Nouvelle recette"]
  [Sous-texte: "Photo ou saisie manuelle"]

[Section "Dernière recette" (si historique existe):]
  [Card horizontal avec :]
    Titre dernière recette
    "Il y a 2 jours"
    Bouton "Refaire"

[Quick links — grille 2x2:]
  [❤️ Favoris (X recettes)]
  [🕐 Historique]
  [🛒 Mes listes]
  [⚙️ Paramètres]

[Compteur gratuit (si pas premium):]
  [Barre de progression: "2/3 générations aujourd'hui"]
  [Lien "Passer en illimité" → paywall]

[Bottom Tab Bar:]
  🏠 Accueil | ❤️ Favoris | ➕ Générer | 📋 Listes | 👤 Profil
```

### 8.5 AddIngredientsScreen.tsx

```
[Header: "Tes ingrédients"]
[Mascotte curious, 100x100]
[Bulle: "Comment on fait ?"]

[2 grandes cards au choix :]

  ┌─────────────────────────────┐
  │  📷                         │
  │  PRENDRE UNE PHOTO          │
  │  "Montre-moi ton frigo"     │
  │  Fond: bleu clair #DBEAFE   │
  └─────────────────────────────┘

  ┌─────────────────────────────┐
  │  ✍️                         │
  │  SAISIE MANUELLE            │
  │  "Tape tes ingrédients"     │
  │  Fond: vert clair #DCFCE7   │
  └─────────────────────────────┘

[Animation: mascotte pointe alternativement vers chaque card (finger animation)]
```

### 8.6 CameraScreen.tsx

```
[Camera plein écran via expo-camera]
[Overlay semi-transparent avec guide :]
  [Rectangle pointillé centré : "Cadre ton frigo ici"]
  [Texte haut : "Ouvre ton frigo et prends la photo !"]

[Barre du bas :]
  [Bouton gauche: "Galerie" (choisir depuis photos)]
  [Bouton central: GROS cercle blanc (shutter)]
  [Bouton droite: "Flash" toggle]

APRÈS CAPTURE:
  [Preview plein écran de la photo]
  [Overlay bas :]
    [Bouton "Reprendre" — gris outline]
    [Bouton "Analyser !" — bleu fill, avec animation pulse]
  [Mascotte loading en petit dans un coin]

PENDANT ANALYSE:
  [Photo en arrière-plan, overlay sombre]
  [Mascotte loading centrée, grande]
  [Bulle: "Hmm voyons voir..."]
  [Texte animé: "Analyse en cours..."]
  [Barre de progression indéterminée]

RÉSULTATS DÉTECTION:
  [Photo en haut (30% écran)]
  [Liste d'ingrédients détectés en chips editables]
  [Chaque chip: ✅ Tomate | ✅ Oeufs | ✅ Fromage | ...]
  [Bouton "Ajouter un ingrédient oublié" — outline]
  [Bouton "Retirer un ingrédient" — tap sur la chip pour décocher]
  [Mascotte happy, bulle: "J'ai trouvé [N] ingrédients !"]
  [Bouton "Continuer" → ModeSelectionScreen]
```

### 8.7 ManualInputScreen.tsx

```
[Header: "Tes ingrédients"]
[Mascotte curious, 80x80, coin droit]

[Barre de recherche grande :]
  [Icône loupe + placeholder "Tape un ingrédient..."]
  [Auto-suggestions dropdown depuis ingredients_catalog]
  [Au tap sur suggestion: ajoute comme chip]

[Zone chips ingrédients sélectionnés :]
  [Wrap layout, chips avec ✕ pour retirer]
  Ex: [🍅 Tomate ✕] [🥚 Oeufs ✕] [🧀 Fromage ✕]

[Ou : catégories browsables :]
  [Scroll horizontal de catégories :]
    Fruits | Légumes | Viande | Poisson | Produits laitiers | Épices | Autres
  [Au tap: affiche grille d'ingrédients courants de cette catégorie]
  [Chaque ingrédient: icône + nom, tap pour ajouter]

[Compteur: "X ingrédients sélectionnés"]
[Bouton "Continuer" — bleu, disabled si < 2 ingrédients]
  → ModeSelectionScreen
```

### 8.8 ModeSelectionScreen.tsx (NOUVEAU)

```
[Header: "Comment tu veux cuisiner ?"]
[Mascotte curious, tête penchée]
[Bulle: "Tu préfères quoi ?"]

[Résumé ingrédients en haut :]
  [Scroll horizontal de chips : Tomate, Oeufs, Fromage, ...]
  [Texte: "X ingrédients"]

[3 cards de mode, empilées verticalement :]

  ┌─────────────────────────────────────┐
  │  🏠  AVEC CE QUE J'AI              │
  │  ─────────────────────────────      │
  │  Recettes faisables maintenant,     │
  │  avec uniquement tes ingrédients.   │
  │  Zéro courses à faire.             │
  │                                     │
  │  Parfait pour : ce soir             │
  │  Fond: #FEF3C7 (jaune chaud)       │
  └─────────────────────────────────────┘

  ┌─────────────────────────────────────┐
  │  🛒  JE PEUX FAIRE DES COURSES     │
  │  ─────────────────────────────      │
  │  Recettes plus ambitieuses.         │
  │  Max 5 ingrédients en plus.         │
  │  Liste de courses auto générée.     │
  │                                     │
  │  Parfait pour : ce weekend          │
  │  Fond: #DBEAFE (bleu clair)        │
  └─────────────────────────────────────┘

  ┌─────────────────────────────────────┐
  │  🎲  SURPRISE MOI !                │
  │  ─────────────────────────────      │
  │  1 recette facile                   │
  │  + 1 recette ambitieuse             │
  │  + 1 recette WTF (flavor pairing)  │
  │                                     │
  │  Parfait pour : l'aventure          │
  │  Fond: #F3E8FF (violet clair)      │
  │  ✨ Bordure sparkle animée          │
  └─────────────────────────────────────┘

[Au tap: animation card qui s'agrandit, mascotte réagit, puis nav → RecipeGenerationScreen]
```

### 8.9 RecipeGenerationScreen.tsx

```
PHASE 1 — LOADING:
  [Fond blanc]
  [Mascotte loading, grande (150x150), centrée]
  [Toque qui tourne, yeux fermés]
  [Bulle selon mode :]
    Sans courses: "Je cherche avec ce que tu as..."
    Avec courses: "Je prépare quelque chose d'ambitieux..."
    Surprise: "Accroche-toi, ça va décoiffer !"
  [Texte animé en dessous, change toutes les 2s :]
    "Analyse des saveurs..."
    "Recherche dans 20,000 recettes..."
    "Optimisation des combinaisons..."
    "Dernières touches..."
  [Barre de progression animée (fausse mais rassurante)]

PHASE 2 — RÉSULTATS:
  [Transition : mascotte fait un saut → happy]
  [Bulle: "Tadaa ! Voilà ce que j'ai trouvé !"]

  [Header: "Tes 3 recettes"]
  [Sous-header: mode actif en badge]
    Ex: "🏠 Avec ce que tu as" ou "🛒 Avec courses" ou "🎲 Surprise"

  [3 RecipeCards empilées, animation entrée séquentielle (card 1 à 0ms, card 2 à 200ms, card 3 à 400ms)]

  Chaque RecipeCard:
  ┌─────────────────────────────────────┐
  │  #1                                  │
  │  TITRE DE LA RECETTE                 │
  │  "Description courte..."             │
  │                                      │
  │  ⏱ 25 min  |  👨‍🍳 Facile  |  🍽 4 pers │
  │  🇮🇹 Italienne                        │
  │                                      │
  │  [Si mode surprise + wild card:]     │
  │  ✨ "Le cumin et la carotte           │
  │  partagent des terpènes qui..."      │
  │  (FlavorPairingBadge animé)          │
  │                                      │
  │  [Si mode avec courses:]             │
  │  🛒 "3 ingrédients à acheter"        │
  │                                      │
  │  [Bouton "Voir la recette" — bleu]   │
  │  [Bouton ❤️ — coin haut droit]       │
  └─────────────────────────────────────┘

  [Si mode avec courses ou surprise :]
    [Bouton fixe en bas :]
    [🛒 "Voir la liste de courses" — vert, full width]

  [Bouton "Régénérer" — outline gris, centré]
    (Coûte 1 génération quotidienne)
```

### 8.10 RecipeDetailScreen.tsx

```
[Header avec bouton retour + bouton ❤️]

[ScrollView :]

  [Badge cuisine type + difficulté + temps]
  [Titre — Inter Bold 28px]
  [Description — Inter Regular 16px, gris]

  [Si flavor pairing note :]
    [Card violette clair avec ✨ :]
    "Pourquoi ça marche ?"
    [Explication du pairing — italique]

  [Section "Ingrédients" :]
    [Liste avec checkboxes :]
      ✅ 2 tomates moyennes (disponible)
      ✅ 3 oeufs (disponible)
      ❌ 100g parmesan (à acheter) ← en rouge/orange si manquant
    [Ajusteur portions : - [4] +]
      (Recalcule les quantités)

  [Section "Préparation" :]
    [Étapes numérotées, texte clair :]
    1. Préchauffez le four à 180°C...
    2. Coupez les tomates en rondelles...
    3. ...
    [Chaque étape: checkbox pour suivre sa progression]

  [Section "Tips du Chef Fridge" :]
    [Mascotte idle, petite, avec bulle :]
    "Tu peux remplacer le parmesan par du gruyère !"
    (Tip généré par l'IA, contextuel)

[Barre fixe en bas :]
  [Bouton "J'ai cuisiné !" — vert]
    → Incrémente favorites.cooked_count
    → Mascotte celebration
    → Demande note (1-5 étoiles)
  [Bouton "Partager" — outline]
```

### 8.11 ShoppingListScreen.tsx

```
[Header: "Liste de courses"]

[Si aucune liste :]
  [Mascotte happy, grande]
  [Bulle: "Tu as tout ce qu'il faut, chef !"]
  [Bouton "Retour aux recettes"]

[Si liste existe :]
  [Nom de la liste : "Courses du [date]"]
  [Compteur: "X/Y achetés"]
  [Barre de progression]

  [Groupé par catégorie :]

  🥬 LÉGUMES
    □ 2 tomates moyennes
    □ 1 oignon
    ☑ 100g épinards (barré, gris)

  🧀 PRODUITS LAITIERS
    □ 100g parmesan
    □ 200ml crème fraîche

  🌿 ÉPICES
    □ Cumin moulu
    □ Paprika

  [Chaque item: tap pour cocher/décocher]
  [Swipe gauche: supprimer]
  [Long press: modifier quantité]

  [Mascotte réagit au fur et à mesure :]
    50% coché → bulle "On avance bien !"
    100% coché → celebration → bulle "Tu es prêt à cuisiner !"

[Barre fixe en bas :]
  [Bouton "Partager la liste" — bleu outline]
  [Bouton "Tout cocher" — bleu fill]
```

### 8.12 FavoritesScreen.tsx

```
[Header: "Mes favoris"]

[Si zéro favoris :]
  [Mascotte sad]
  [Bulle: "Pas encore de favoris... Génère des recettes !"]
  [Bouton "Découvrir" → HomeScreen]

[Si favoris :]
  [Filtre horizontal : Tous | Facile | Moyen | Difficile]
  [Tri : Plus récents | Plus cuisinés | Mieux notés]

  [Grid 1 colonne, cards complètes :]
    Chaque card:
      Titre
      ⭐ Note personnelle (1-5)
      "Cuisiné X fois"
      Dernière fois: [date]
      Tags: [Italienne] [Facile] [30min]
      [Bouton "Recuisiner"]

  [Mascotte idle en bas, petite]
```

### 8.13 HistoryScreen.tsx

```
[Header: "Historique"]

[Timeline verticale, groupée par date :]

  📅 Aujourd'hui
  ├─ 19:32 — 🏠 "Avec ce que j'ai"
  │  Ingrédients: tomate, oeufs, fromage
  │  → 3 recettes générées
  │  [Tap pour revoir]
  │
  📅 Hier
  ├─ 12:15 — 🎲 "Surprise"
  │  Ingrédients: poulet, riz, curry
  │  → 3 recettes générées
  │  [Tap pour revoir]

[Mascotte idle, coin]
[Infinite scroll pour charger plus]
```

### 8.14 SettingsScreen.tsx

```
[Header: "Paramètres"]

[Section Compte :]
  Avatar + Nom + Email
  [Bouton "Modifier le profil"]

[Section Préférences alimentaires :]
  Régime: [Chips éditables]
  Allergies: [Chips éditables]
  Cuisines: [Chips éditables]
  Niveau: [Sélecteur]

[Section App :]
  Langue: 🇫🇷 Français | 🇬🇧 English [switch]
  Notifications: [toggle]
  Mode sombre: [toggle] (Phase 2)

[Section Abonnement :]
  [Si gratuit:]
    "Plan gratuit — 3 générations/jour"
    [Bouton "Passer en Premium" — doré]
  [Si premium:]
    "Plan Premium — Illimité ✨"
    "Renouvellement: [date]"
    [Bouton "Gérer l'abonnement"]

[Section Données :]
  [Bouton "Exporter mes données"]
  [Bouton "Supprimer mon compte" — rouge outline]

[Bouton "Se déconnecter" — rouge]

[Mascotte idle, tout en bas]
[Texte version: "FridgeApp v1.0.0"]
```

---

## 9. PROMPTS OPENAI DÉTAILLÉS

### 9.1 PROMPT VISION : Photo → Ingrédients

```typescript
export const VISION_PROMPT = (language: 'fr' | 'en') => {
  const base = `You are a culinary expert with exceptional visual recognition skills.
Analyze this photo of a refrigerator or food items.

TASK: Identify every visible food ingredient with precision.

RULES:
1. Be SPECIFIC: say "cherry tomatoes" not "tomatoes", "grated parmesan" not "cheese"
2. Estimate quantities realistically: "about 200g", "3 medium", "1/2 bottle"
3. Include EVERYTHING visible: sauces, condiments, leftovers, drinks
4. If uncertain about an item, include it with "uncertain": true
5. Categorize each ingredient precisely
6. Ignore non-food items (containers, packaging unless relevant)

CATEGORIES: fruit, vegetable, dairy, meat, fish, grain, spice, oil, condiment, herb, nut, legume, egg, beverage, leftover, other

RESPONSE FORMAT (strict JSON, no markdown, no extra text):
{
  "ingredients": [
    {
      "name_en": "cherry tomatoes",
      "name_fr": "tomates cerises",
      "quantity": "about 200g",
      "category": "vegetable",
      "uncertain": false
    }
  ],
  "confidence": 0.85,
  "notes": "Photo is well-lit, good visibility"
}`;
  return base;
};
```

### 9.2 PROMPT GÉNÉRATION MODE 1 : "Avec ce que j'ai" (sans courses)

```typescript
export const GENERATION_NO_SHOPPING_PROMPT = (
  ingredients: string[],
  preferences: UserPreferences,
  language: 'fr' | 'en'
) => {
  const ingredientsList = ingredients.join(', ');
  
  return `You are an innovative, world-class chef who creates EXTRAORDINARY meals from limited ingredients.
You are NOT a basic recipe generator. You are a culinary artist.

AVAILABLE INGREDIENTS: ${ingredientsList}
BASIC PANTRY (always available): salt, pepper, olive oil, water, flour, sugar, butter, garlic

USER PREFERENCES:
- Dietary: ${preferences.dietary.join(', ') || 'none'}
- Allergies: ${preferences.allergies.join(', ') || 'none'}
- Preferred cuisines: ${preferences.cuisines.join(', ') || 'all'}
- Skill level: ${preferences.skillLevel}
- Household size: ${preferences.householdSize}

CRITICAL RULES:
1. Use ONLY the available ingredients + basic pantry. NOTHING ELSE.
2. Create 3 DIFFERENT recipes that are genuinely SURPRISING and DELICIOUS
3. DO NOT generate obvious/boring recipes. No basic "omelette" if they have eggs.
4. Apply FLAVOR PAIRING principles:
   - Identify shared aromatic compounds between ingredients
   - Create unexpected but scientifically valid combinations
   - Example: if they have strawberries and basil → use them together (shared linalool)
5. Each recipe must feel like it came from a creative restaurant, not a student kitchen
6. Vary the 3 recipes: different cooking techniques, different cuisines, different vibes
7. Respect dietary preferences and allergies strictly
8. Adapt complexity to skill level

RECIPE RANKING:
- Recipe 1: The "Safe Bet" — delicious and reliable, slightly creative
- Recipe 2: The "Chef's Touch" — more creative, unexpected technique or combination
- Recipe 3: The "Wild Card" — surprising flavor pairing, the "wow I'd never have thought of this"

For each recipe, include a "flavor_pairing_note" explaining WHY the combination works
(e.g., "Carrot and cumin share terpene compounds that create aromatic synergy").

LANGUAGE: Generate in ${language === 'fr' ? 'French' : 'English'}

RESPONSE FORMAT (strict JSON):
{
  "recipes": [
    {
      "rank": 1,
      "title": "...",
      "description": "One compelling sentence that makes you want to cook this NOW",
      "difficulty": "easy|medium|hard",
      "prep_time_minutes": 15,
      "cook_time_minutes": 20,
      "servings": ${preferences.householdSize},
      "cuisine_type": "french|italian|japanese|mexican|indian|thai|lebanese|fusion|other",
      "ingredients": [
        {"name": "...", "quantity": "...", "unit": "...", "is_available": true}
      ],
      "instructions": [
        "Step 1: ...",
        "Step 2: ...",
        "..."
      ],
      "flavor_pairing_note": "Why this combination works scientifically/culinarily",
      "chef_tip": "One pro tip to elevate this dish",
      "tags": ["quick", "comfort_food", "one_pot", "etc"]
    }
  ]
}`;
};
```

### 9.3 PROMPT GÉNÉRATION MODE 2 : "Je peux faire des courses" (avec courses)

```typescript
export const GENERATION_WITH_SHOPPING_PROMPT = (
  ingredients: string[],
  preferences: UserPreferences,
  language: 'fr' | 'en'
) => {
  const ingredientsList = ingredients.join(', ');
  
  return `You are a Michelin-starred chef creating an exceptional dining experience.
The user has some ingredients and is WILLING TO BUY UP TO 5 MORE.

AVAILABLE INGREDIENTS: ${ingredientsList}
BASIC PANTRY (always available): salt, pepper, olive oil, water, flour, sugar, butter, garlic

USER PREFERENCES:
- Dietary: ${preferences.dietary.join(', ') || 'none'}
- Allergies: ${preferences.allergies.join(', ') || 'none'}
- Preferred cuisines: ${preferences.cuisines.join(', ') || 'all'}
- Skill level: ${preferences.skillLevel}
- Household size: ${preferences.householdSize}

CRITICAL RULES:
1. Each recipe can add MAX 5 extra ingredients beyond what's available
2. Added ingredients should be COMMON and easy to find in any supermarket
3. Create 3 AMBITIOUS recipes — this is the "weekend cooking" mode
4. These recipes should be SIGNIFICANTLY better than what's possible without shopping
5. Apply advanced FLAVOR PAIRING and CULINARY TECHNIQUES:
   - Maillard reaction for depth
   - Acid-fat balance
   - Texture contrasts (crispy + creamy, crunchy + smooth)
   - Temperature play (warm + cold elements)
   - Umami layering
6. Think restaurant-quality but home-achievable
7. Each recipe MUST clearly separate available vs. to-buy ingredients
8. Respect dietary preferences and allergies strictly

RECIPE RANKING:
- Recipe 1: "The Crowd Pleaser" — universally loved, impressive but accessible
- Recipe 2: "The Adventure" — explores a specific cuisine deeply, authentic
- Recipe 3: "The Showstopper" — the one you'd post on Instagram, visually stunning

LANGUAGE: Generate in ${language === 'fr' ? 'French' : 'English'}

RESPONSE FORMAT (strict JSON):
{
  "recipes": [
    {
      "rank": 1,
      "title": "...",
      "description": "One compelling sentence",
      "difficulty": "easy|medium|hard",
      "prep_time_minutes": 15,
      "cook_time_minutes": 30,
      "servings": ${preferences.householdSize},
      "cuisine_type": "...",
      "ingredients": [
        {"name": "...", "quantity": "...", "unit": "...", "is_available": true},
        {"name": "...", "quantity": "...", "unit": "...", "is_available": false}
      ],
      "instructions": ["Step 1: ...", "..."],
      "flavor_pairing_note": "Why this combination is exceptional",
      "chef_tip": "One pro tip",
      "plating_tip": "How to present this beautifully",
      "tags": ["gourmet", "weekend", "impressive"]
    }
  ],
  "shopping_list": {
    "items": [
      {"name": "...", "quantity": "...", "category": "...", "for_recipe": [1, 3]},
      "..."
    ],
    "estimated_cost": "~15€",
    "shopping_notes": "Everything available at any supermarket"
  }
}`;
};
```

### 9.4 PROMPT GÉNÉRATION MODE 3 : "Surprise moi" (mix)

```typescript
export const GENERATION_SURPRISE_PROMPT = (
  ingredients: string[],
  preferences: UserPreferences,
  language: 'fr' | 'en'
) => {
  const ingredientsList = ingredients.join(', ');
  
  return `You are THREE chefs in one:
1. A pragmatic home cook
2. An ambitious weekend chef
3. A mad scientist molecular gastronomy pioneer

AVAILABLE INGREDIENTS: ${ingredientsList}
BASIC PANTRY: salt, pepper, olive oil, water, flour, sugar, butter, garlic

USER PREFERENCES:
- Dietary: ${preferences.dietary.join(', ') || 'none'}
- Allergies: ${preferences.allergies.join(', ') || 'none'}
- Preferred cuisines: ${preferences.cuisines.join(', ') || 'all'}
- Skill level: ${preferences.skillLevel}
- Household size: ${preferences.householdSize}

CREATE EXACTLY 3 RECIPES:

RECIPE 1 — "The Quick Fix" (Home Cook):
- ONLY available ingredients + basic pantry
- Under 30 minutes total
- Comfort food vibes, but with a creative twist
- Must feel like a warm hug but smarter than expected

RECIPE 2 — "The Weekend Project" (Ambitious Chef):
- Can add up to 5 extra ingredients
- Can take up to 90 minutes
- Restaurant-quality, impressive, a specific cuisine done RIGHT
- Must make the user feel like a real chef

RECIPE 3 — "The Wild Experiment" (Mad Scientist):
- THE MOST CREATIVE AND UNEXPECTED recipe possible
- Apply MOLECULAR FLAVOR PAIRING science aggressively:
  * Find the most surprising but scientifically valid ingredient combinations
  * Use shared aromatic compounds (terpenes, esters, aldehydes)
  * Create a dish that sounds WRONG but tastes INCREDIBLE
  * Examples of wild pairings that work:
    - Chocolate + blue cheese (shared pyrazines)
    - Strawberry + balsamic + black pepper (shared furaneol)
    - Mango + chili + lime + cilantro (complementary terpenes)
    - Cauliflower + truffle oil + hazelnut (shared sulfur compounds)
- Can add up to 3 extra ingredients
- MUST include a "why_this_works" explanation that teaches the user something
- This recipe should make the user say "WAIT... REALLY?" then "OMG THIS IS AMAZING"
- Mark this recipe with "is_wild_card": true

LANGUAGE: Generate in ${language === 'fr' ? 'French' : 'English'}

RESPONSE FORMAT (strict JSON):
{
  "recipes": [
    {
      "rank": 1,
      "title": "...",
      "description": "...",
      "recipe_type": "quick_fix",
      "difficulty": "easy",
      "prep_time_minutes": 10,
      "cook_time_minutes": 15,
      "servings": ${preferences.householdSize},
      "cuisine_type": "...",
      "ingredients": [
        {"name": "...", "quantity": "...", "unit": "...", "is_available": true}
      ],
      "instructions": ["..."],
      "flavor_pairing_note": "...",
      "chef_tip": "...",
      "tags": ["quick", "comfort"],
      "is_wild_card": false
    },
    {
      "rank": 2,
      "recipe_type": "weekend_project",
      "is_wild_card": false,
      "..."
    },
    {
      "rank": 3,
      "recipe_type": "wild_experiment",
      "is_wild_card": true,
      "why_this_works": "Detailed scientific explanation of the flavor pairing",
      "..."
    }
  ],
  "shopping_list": {
    "items": [
      {"name": "...", "quantity": "...", "category": "...", "for_recipe": [2, 3]}
    ]
  }
}`;
};
```

### 9.5 PROMPT ENRICHISSEMENT : Base recipe → Version améliorée

```typescript
export const ENHANCE_BASE_RECIPE_PROMPT = (
  baseRecipe: BaseRecipe,
  userIngredients: string[],
  preferences: UserPreferences,
  language: 'fr' | 'en'
) => {
  return `You are a chef who takes good recipes and makes them EXCEPTIONAL.

I found this recipe in my database that matches the user's ingredients:

ORIGINAL RECIPE:
Title: ${baseRecipe.title}
Ingredients: ${baseRecipe.ingredients.join(', ')}
Instructions: ${baseRecipe.instructions}

USER'S AVAILABLE INGREDIENTS: ${userIngredients.join(', ')}

YOUR JOB:
1. Adapt the recipe to use exactly the user's available ingredients
2. ELEVATE it: add a creative twist, a better technique, a flavor boost
3. Add a "chef_tip" that transforms this from "good" to "wow"
4. Add a "flavor_pairing_note" explaining why the key ingredients work together
5. Simplify steps if user is beginner, add finesse if advanced
6. Translate to ${language === 'fr' ? 'French' : 'English'}

IMPORTANT: The enhanced version should feel noticeably BETTER than the original.
Add personality, creativity, and culinary intelligence.

RESPONSE FORMAT (strict JSON):
{
  "title": "...",
  "description": "...",
  "difficulty": "...",
  "prep_time_minutes": ...,
  "cook_time_minutes": ...,
  "servings": ${preferences.householdSize},
  "cuisine_type": "...",
  "ingredients": [{"name": "...", "quantity": "...", "unit": "...", "is_available": true}],
  "instructions": ["..."],
  "flavor_pairing_note": "...",
  "chef_tip": "...",
  "enhancement_note": "What I changed from the original and why",
  "tags": ["..."]
}`;
};
```

---

## 10. SYSTÈME I18N FR/EN

### Configuration : `src/i18n/config.ts`

```typescript
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import AsyncStorage from '@react-native-async-storage/async-storage';
import en from './translations/en.json';
import fr from './translations/fr.json';

const LANGUAGE_KEY = 'app_language';

const languageDetector = {
  type: 'languageDetector',
  async: true,
  detect: async (callback: (lang: string) => void) => {
    const savedLang = await AsyncStorage.getItem(LANGUAGE_KEY);
    callback(savedLang || 'fr');
  },
  init: () => {},
  cacheUserLanguage: async (lang: string) => {
    await AsyncStorage.setItem(LANGUAGE_KEY, lang);
  },
};

i18n
  .use(languageDetector)
  .use(initReactI18next)
  .init({
    resources: { en: { translation: en }, fr: { translation: fr } },
    fallbackLng: 'fr',
    interpolation: { escapeValue: false },
  });

export default i18n;
```

### Traductions FR : `src/i18n/translations/fr.json`

```json
{
  "app": {
    "name": "FridgeApp",
    "tagline": "Cuisine ce que tu as"
  },
  "onboarding": {
    "welcome": "Bienvenue !",
    "mascotIntro": "Je suis Chef Fridge, ton assistant cuisine !",
    "dietQuestion": "Tu manges comment ?",
    "cuisineQuestion": "Quelles cuisines tu aimes ?",
    "skillQuestion": "Ton niveau en cuisine ?",
    "start": "C'est parti !",
    "skip": "Passer"
  },
  "diet": {
    "omnivore": "Omnivore",
    "vegetarian": "Végétarien",
    "vegan": "Végan",
    "glutenFree": "Sans gluten",
    "dairyFree": "Sans lactose",
    "halal": "Halal",
    "kosher": "Kasher"
  },
  "cuisine": {
    "french": "Française",
    "italian": "Italienne",
    "japanese": "Japonaise",
    "mexican": "Mexicaine",
    "indian": "Indienne",
    "thai": "Thaïe",
    "lebanese": "Libanaise",
    "american": "Américaine",
    "all": "Toutes !"
  },
  "skill": {
    "beginner": "Débutant",
    "beginnerDesc": "Je sais faire cuire des pâtes",
    "intermediate": "Intermédiaire",
    "intermediateDesc": "Je me débrouille bien",
    "advanced": "Avancé",
    "advancedDesc": "Je veux des défis"
  },
  "nav": {
    "home": "Accueil",
    "favorites": "Favoris",
    "generate": "Générer",
    "lists": "Listes",
    "profile": "Profil"
  },
  "auth": {
    "login": "Connexion",
    "signup": "Créer un compte",
    "email": "Email",
    "password": "Mot de passe",
    "confirmPassword": "Confirmer le mot de passe",
    "username": "Nom d'utilisateur",
    "forgotPassword": "Mot de passe oublié ?",
    "logout": "Se déconnecter",
    "continueWithout": "Continuer sans compte",
    "continueApple": "Continuer avec Apple",
    "continueGoogle": "Continuer avec Google",
    "welcomeBack": "Content de te revoir !",
    "welcomeNew": "Bienvenue dans la cuisine !",
    "invalidCredentials": "Email ou mot de passe incorrect",
    "accountCreated": "Compte créé !"
  },
  "home": {
    "greeting": "Salut {{name}} !",
    "newRecipe": "Nouvelle recette",
    "newRecipeSubtitle": "Photo ou saisie manuelle",
    "lastRecipe": "Dernière recette",
    "daysAgo": "Il y a {{count}} jour(s)",
    "redo": "Refaire",
    "generationsLeft": "{{count}}/3 générations aujourd'hui",
    "goPremium": "Passer en illimité"
  },
  "home_greetings": {
    "morning": "Envie d'un bon petit-déj ?",
    "noon": "C'est l'heure de se régaler !",
    "evening": "On cuisine quoi ce soir ?",
    "night": "Un petit snack de minuit ?"
  },
  "ingredients": {
    "title": "Tes ingrédients",
    "howTo": "Comment on fait ?",
    "photo": "Prendre une photo",
    "photoSubtitle": "Montre-moi ton frigo",
    "manual": "Saisie manuelle",
    "manualSubtitle": "Tape tes ingrédients",
    "searchPlaceholder": "Tape un ingrédient...",
    "detected": "{{count}} ingrédients détectés !",
    "addForgotten": "Ajouter un ingrédient oublié",
    "continue": "Continuer",
    "minRequired": "Minimum 2 ingrédients",
    "selected": "{{count}} ingrédients sélectionnés"
  },
  "camera": {
    "frameGuide": "Cadre ton frigo ici",
    "openFridge": "Ouvre ton frigo et prends la photo !",
    "gallery": "Galerie",
    "flash": "Flash",
    "retake": "Reprendre",
    "analyze": "Analyser !",
    "analyzing": "Analyse en cours..."
  },
  "mode": {
    "title": "Comment tu veux cuisiner ?",
    "question": "Tu préfères quoi ?",
    "noShopping": "Avec ce que j'ai",
    "noShoppingDesc": "Recettes faisables maintenant, avec uniquement tes ingrédients. Zéro courses.",
    "noShoppingPerfect": "Parfait pour : ce soir",
    "withShopping": "Je peux faire des courses",
    "withShoppingDesc": "Recettes plus ambitieuses. Max 5 ingrédients en plus. Liste de courses auto.",
    "withShoppingPerfect": "Parfait pour : ce weekend",
    "surprise": "Surprise moi !",
    "surpriseDesc": "1 recette facile + 1 ambitieuse + 1 recette WTF",
    "surprisePerfect": "Parfait pour : l'aventure"
  },
  "generation": {
    "title": "Tes 3 recettes",
    "loading": {
      "noShopping": "Je cherche avec ce que tu as...",
      "withShopping": "Je prépare quelque chose d'ambitieux...",
      "surprise": "Accroche-toi, ça va décoiffer !"
    },
    "loadingSteps": {
      "step1": "Analyse des saveurs...",
      "step2": "Recherche dans 20 000 recettes...",
      "step3": "Optimisation des combinaisons...",
      "step4": "Dernières touches..."
    },
    "ready": "Tadaa ! Voilà ce que j'ai trouvé !",
    "viewRecipe": "Voir la recette",
    "viewShoppingList": "Voir la liste de courses",
    "regenerate": "Régénérer",
    "itemsToBuy": "{{count}} ingrédient(s) à acheter",
    "flavorPairing": "Combo saveur ✨"
  },
  "recipe": {
    "ingredients": "Ingrédients",
    "instructions": "Préparation",
    "available": "disponible",
    "toBuy": "à acheter",
    "servings": "Portions",
    "prepTime": "Préparation",
    "cookTime": "Cuisson",
    "difficulty": "Difficulté",
    "easy": "Facile",
    "medium": "Moyen",
    "hard": "Difficile",
    "chefTip": "Astuce du Chef Fridge",
    "whyItWorks": "Pourquoi ça marche ?",
    "iCookedIt": "J'ai cuisiné !",
    "share": "Partager",
    "rateIt": "Note cette recette",
    "replace": "Tu peux remplacer {{original}} par {{replacement}} !"
  },
  "shopping": {
    "title": "Liste de courses",
    "allDone": "Tu as tout ce qu'il faut, chef !",
    "progress": "{{done}}/{{total}} achetés",
    "shareList": "Partager la liste",
    "checkAll": "Tout cocher",
    "halfway": "On avance bien !",
    "complete": "Tu es prêt à cuisiner !"
  },
  "favorites": {
    "title": "Mes favoris",
    "empty": "Pas encore de favoris... Génère des recettes !",
    "discover": "Découvrir",
    "cookedCount": "Cuisiné {{count}} fois",
    "lastCooked": "Dernière fois : {{date}}",
    "reCook": "Recuisiner",
    "added": "Ajouté aux favoris !",
    "removed": "Retiré des favoris"
  },
  "history": {
    "title": "Historique",
    "today": "Aujourd'hui",
    "yesterday": "Hier",
    "recipesGenerated": "{{count}} recettes générées",
    "viewAgain": "Revoir"
  },
  "settings": {
    "title": "Paramètres",
    "editProfile": "Modifier le profil",
    "foodPreferences": "Préférences alimentaires",
    "language": "Langue",
    "notifications": "Notifications",
    "darkMode": "Mode sombre",
    "subscription": "Abonnement",
    "freePlan": "Plan gratuit — 3 générations/jour",
    "premiumPlan": "Plan Premium — Illimité ✨",
    "goPremium": "Passer en Premium",
    "manageSubscription": "Gérer l'abonnement",
    "renewal": "Renouvellement : {{date}}",
    "exportData": "Exporter mes données",
    "deleteAccount": "Supprimer mon compte",
    "version": "FridgeApp v{{version}}"
  },
  "errors": {
    "generic": "Oups, une erreur s'est produite",
    "network": "Pas de connexion internet",
    "photoFailed": "Échec de la capture photo",
    "noIngredients": "Aucun ingrédient détecté. Réessaie avec une meilleure photo !",
    "generationFailed": "Échec de la génération. Réessaie !",
    "limitReached": "Tu as atteint ta limite de 3 générations aujourd'hui",
    "retryPhoto": "Ton frigo fait la tête... Photo à refaire ?"
  },
  "mascot": {
    "firstLaunch": "Salut ! Montre-moi ton frigo !",
    "analyzing": "Hmm, voyons ce qu'il y a là-dedans...",
    "cooking": "Je mitonne quelque chose...",
    "ready": "Tadaa ! 3 recettes rien que pour toi !",
    "favoriteAdded": "Bonne idée de la garder !",
    "noIngredients": "Ton frigo fait la tête... Photo à refaire ?",
    "allPurchased": "Tu as tout ce qu'il faut, chef !",
    "surpriseMode": "Accroche-toi, je sors l'artillerie !"
  },
  "premium": {
    "title": "FridgeApp Premium",
    "subtitle": "Cuisine sans limites",
    "feature1": "Générations illimitées",
    "feature2": "Recettes exclusives",
    "feature3": "Mode Surprise débloqué",
    "feature4": "Pas de pub",
    "price": "5,99 €/mois",
    "cta": "Commencer l'essai gratuit",
    "trial": "7 jours d'essai gratuit",
    "restore": "Restaurer un achat"
  }
}
```

### Traductions EN : `src/i18n/translations/en.json`

(Structure identique, traduire chaque valeur en anglais — fichier miroir de fr.json)

---

## 11. TYPES TYPESCRIPT

### `src/types/recipe.ts`

```typescript
export interface RecipeIngredient {
  name: string;
  quantity: string;
  unit?: string;
  is_available: boolean;
}

export interface GeneratedRecipe {
  id?: string;
  generation_id?: string;
  rank: 1 | 2 | 3;
  source: 'database' | 'ai_generated' | 'ai_enhanced';
  base_recipe_id?: string;
  title_fr: string;
  title_en: string;
  description_fr?: string;
  description_en?: string;
  instructions_fr: string;
  instructions_en: string;
  ingredients_detailed: RecipeIngredient[];
  difficulty: 'easy' | 'medium' | 'hard';
  prep_time_minutes?: number;
  cook_time_minutes?: number;
  servings: number;
  cuisine_type?: string;
  match_score?: number;
  originality_score?: number;
  flavor_pairing_note?: string;
  chef_tip?: string;
  plating_tip?: string;
  is_wild_card: boolean;
  recipe_type?: 'quick_fix' | 'weekend_project' | 'wild_experiment' | 'safe_bet' | 'chefs_touch' | 'crowd_pleaser' | 'adventure' | 'showstopper';
  why_this_works?: string;
  tags: string[];
  created_at?: string;
}

export interface BaseRecipe {
  id: string;
  title_fr?: string;
  title_en: string;
  description_fr?: string;
  description_en?: string;
  instructions_fr?: string;
  instructions_en: string;
  ingredients_list: string[];
  ingredients_detailed?: RecipeIngredient[];
  difficulty: 'easy' | 'medium' | 'hard';
  prep_time_minutes?: number;
  cook_time_minutes?: number;
  total_time_minutes?: number;
  servings: number;
  cuisine_type?: string;
  meal_type?: string;
  source: 'imported' | 'ai_generated' | 'user_submitted';
  rating: number;
  popularity_score: number;
  originality_score: number;
  tags: string[];
  is_vegetarian: boolean;
  is_vegan: boolean;
  is_gluten_free: boolean;
}
```

### `src/types/mode.ts`

```typescript
export type GenerationMode = 'no_shopping' | 'with_shopping' | 'surprise';

export interface ModeConfig {
  mode: GenerationMode;
  maxExtraIngredients: number;   // 0 | 5 | varies
  minMatchPercent: number;       // 0.85 | 0.60 | varies
  allowFlavorPairingWildCard: boolean;
  recipeLabels: string[];        // Labels pour chaque recette du mode
}

export const MODE_CONFIGS: Record<GenerationMode, ModeConfig> = {
  no_shopping: {
    mode: 'no_shopping',
    maxExtraIngredients: 0,
    minMatchPercent: 0.85,
    allowFlavorPairingWildCard: false,
    recipeLabels: ['safe_bet', 'chefs_touch', 'wild_card'],
  },
  with_shopping: {
    mode: 'with_shopping',
    maxExtraIngredients: 5,
    minMatchPercent: 0.60,
    allowFlavorPairingWildCard: false,
    recipeLabels: ['crowd_pleaser', 'adventure', 'showstopper'],
  },
  surprise: {
    mode: 'surprise',
    maxExtraIngredients: 5,
    minMatchPercent: 0.50,
    allowFlavorPairingWildCard: true,
    recipeLabels: ['quick_fix', 'weekend_project', 'wild_experiment'],
  },
};
```

### `src/types/mascot.ts`

```typescript
export type MascotState =
  | 'idle'
  | 'happy'
  | 'curious'
  | 'sad'
  | 'loading'
  | 'celebration';

export interface MascotConfig {
  state: MascotState;
  size: 'small' | 'medium' | 'large';   // 60px | 100px | 150px
  showBubble: boolean;
  bubbleText?: string;
  position: 'center' | 'corner-right' | 'corner-left' | 'bottom';
}
```

### `src/types/preferences.ts`

```typescript
export interface UserPreferences {
  dietary: DietaryPreference[];
  allergies: string[];
  cuisines: string[];
  skillLevel: 'beginner' | 'intermediate' | 'advanced';
  householdSize: number;
  preferredLanguage: 'fr' | 'en';
}

export type DietaryPreference =
  | 'omnivore'
  | 'vegetarian'
  | 'vegan'
  | 'gluten_free'
  | 'dairy_free'
  | 'halal'
  | 'kosher';
```

---

## 12. SERVICES ET LOGIQUE MÉTIER

### Pipeline de génération complet

```
┌─────────────────────────────────────────────────────────────┐
│                    PIPELINE DE GÉNÉRATION                     │
│                                                              │
│  1. INPUT                                                    │
│     ├─ Photo → vision.ts → GPT-4o Vision → ingrédients[]    │
│     └─ Manuel → ingrédients[] directement                    │
│                                                              │
│  2. MODE SELECTION                                           │
│     ├─ no_shopping (minMatch: 85%, extra: 0)                 │
│     ├─ with_shopping (minMatch: 60%, extra: 5)               │
│     └─ surprise (minMatch: 50%, extra: 5, wildCard: true)    │
│                                                              │
│  3. DATABASE SEARCH (recipeSearch.ts)                        │
│     ├─ Appel function search_recipes_by_ingredients()        │
│     ├─ Filtre par préférences (dietary, cuisine, skill)      │
│     ├─ Retourne top 10 candidates avec match_percentage      │
│     └─ Si >= 3 bonnes candidates → passe à étape 4          │
│        Si < 3 → compléter avec génération IA (étape 5)      │
│                                                              │
│  4. ENRICHISSEMENT (si recettes trouvées en base)            │
│     ├─ Pour chaque recette base : ENHANCE_BASE_RECIPE_PROMPT │
│     ├─ L'IA adapte, améliore, ajoute flavor pairing note    │
│     └─ Résultat : recettes "ai_enhanced"                     │
│                                                              │
│  5. GÉNÉRATION IA (si pas assez de recettes en base)         │
│     ├─ Prompt selon mode (section 9)                         │
│     ├─ Inclut preferences utilisateur                        │
│     ├─ Inclut flavor pairing instructions                    │
│     └─ Résultat : recettes "ai_generated"                    │
│                                                              │
│  6. SCORING (scoring.ts)                                     │
│     ├─ Score chaque recette sur 5 axes                       │
│     ├─ Sélectionne les 3 meilleures                          │
│     └─ Ordonne par rank (safe → creative → wild)             │
│                                                              │
│  7. SAUVEGARDE                                               │
│     ├─ INSERT into generations                               │
│     ├─ INSERT into generated_recipes (×3)                    │
│     ├─ Si mode with_shopping/surprise:                        │
│     │   ├─ INSERT into shopping_lists                        │
│     │   └─ INSERT into shopping_list_items                   │
│     └─ UPDATE profiles.daily_generation_count += 1           │
│                                                              │
│  8. DISPLAY                                                  │
│     ├─ Animation mascotte happy                              │
│     ├─ Affichage séquentiel des 3 RecipeCards                │
│     └─ Bouton shopping list si applicable                    │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

### `src/services/recipeSearch.ts` (pseudo-code)

```typescript
export async function searchRecipesInDB(
  ingredients: string[],
  mode: GenerationMode,
  preferences: UserPreferences
): Promise<BaseRecipe[]> {
  const modeConfig = MODE_CONFIGS[mode];
  
  const { data, error } = await supabase.rpc('search_recipes_by_ingredients', {
    user_ingredients: ingredients,
    min_match_percent: modeConfig.minMatchPercent,
    max_results: 10,
    cuisine_filter: preferences.cuisines.length === 1 ? preferences.cuisines[0] : null,
    difficulty_filter: preferences.skillLevel === 'beginner' ? 'easy' : null,
    max_time_filter: mode === 'no_shopping' ? 45 : null,
  });

  if (error || !data || data.length < 3) {
    return []; // Fallback to full AI generation
  }

  return data;
}
```

### `src/services/flavorPairing.ts` (pseudo-code)

```typescript
// Données statiques de flavor pairing (chargées au démarrage)
// Basé sur FlavorGraph (Sony AI / Korea University research)
export const FLAVOR_PAIRINGS: Record<string, string[]> = {
  'strawberry': ['basil', 'balsamic_vinegar', 'black_pepper', 'chocolate', 'mint'],
  'chocolate': ['chili', 'orange', 'coffee', 'avocado', 'blue_cheese'],
  'carrot': ['cumin', 'orange', 'ginger', 'honey', 'coconut'],
  'tomato': ['basil', 'mozzarella', 'watermelon', 'peach', 'vanilla'],
  'chicken': ['lemon', 'tarragon', 'mushroom', 'coconut_milk', 'miso'],
  'egg': ['truffle', 'asparagus', 'smoked_salmon', 'curry', 'avocado'],
  'potato': ['rosemary', 'truffle', 'chorizo', 'blue_cheese', 'saffron'],
  'mushroom': ['thyme', 'parmesan', 'soy_sauce', 'walnut', 'cream'],
  'avocado': ['lime', 'cilantro', 'mango', 'pomegranate', 'sesame'],
  'lemon': ['thyme', 'honey', 'ginger', 'poppy_seed', 'lavender'],
  // ... 200+ entrées
};

export function findSurprisingPairings(ingredients: string[]): string[] {
  // Cherche les pairings non-évidents entre les ingrédients de l'utilisateur
  // Retourne les combinaisons qui ont un score élevé mais sont inattendues
  const surprises: string[] = [];
  for (const ing of ingredients) {
    const pairings = FLAVOR_PAIRINGS[ing.toLowerCase()] || [];
    for (const pair of pairings) {
      if (ingredients.includes(pair)) {
        surprises.push(`${ing}+${pair}`);
      }
    }
  }
  return surprises;
}
```

---

## 13. FLUX UTILISATEUR COMPLET

```
APP LAUNCH
  │
  ├─ [Premier lancement] → SplashScreen → SignUp → OnboardingScreen (4 slides)
  │                                                     ↓
  ├─ [Déjà connecté] ──────────────────────────→ HomeScreen
  │                                                     │
  │                                         "Nouvelle recette"
  │                                                     ↓
  │                                        AddIngredientsScreen
  │                                          ┌─────┴─────┐
  │                                     📷 Photo    ✍️ Manuel
  │                                          │           │
  │                                    CameraScreen  ManualInputScreen
  │                                          │           │
  │                                     [Analyse IA]   [Saisie]
  │                                          │           │
  │                                          └─────┬─────┘
  │                                         Ingrédients validés
  │                                                │
  │                                      ModeSelectionScreen
  │                                     ┌──────┼──────┐
  │                                 🏠 Sans  🛒 Avec  🎲 Surprise
  │                                 courses  courses
  │                                     └──────┼──────┘
  │                                            │
  │                              ┌─────────────┼─────────────┐
  │                              │    PIPELINE GÉNÉRATION     │
  │                              │                            │
  │                              │ 1. Search DB (20k recettes)│
  │                              │ 2. Si trouvé: enhance IA   │
  │                              │ 3. Si pas trouvé: gen IA   │
  │                              │ 4. Score + rank            │
  │                              │ 5. Save to Supabase        │
  │                              └─────────────┼──────────────┘
  │                                            │
  │                              RecipeGenerationScreen
  │                               (loading → 3 résultats)
  │                                     ┌──────┼──────┐
  │                                     │      │      │
  │                                 Recipe  Recipe  Recipe
  │                                  Card    Card    Card
  │                                     │      │      │
  │                              ┌──────┴──────┴──────┴──────┐
  │                              │                            │
  │                        [Tap "Voir"]                [Tap ❤️]
  │                              │                            │
  │                    RecipeDetailScreen              Save to favorites
  │                              │                    Mascotte celebration
  │                     [Tap "J'ai cuisiné!"]
  │                              │
  │                      Rate 1-5 ⭐
  │                     Mascotte celebration
  │                              │
  │                 ┌────────────┴───────────┐
  │                 │                        │
  │          [Si mode avec courses]   [Retour home]
  │                 │
  │          ShoppingListScreen
  │                 │
  │          [Cocher les achats]
  │          [100% → Mascotte celebration]
  │                 │
  │          [Retour home]
  │
  ├─ [Tab Favoris] → FavoritesScreen → RecipeDetailScreen
  ├─ [Tab Listes] → ShoppingListScreen
  ├─ [Tab Historique] → HistoryScreen → RecipeGenerationScreen (revoir)
  └─ [Tab Profil] → SettingsScreen / ProfileScreen / PreferencesScreen
```

---

## 14. ORDRE DE DÉVELOPPEMENT

### Phase 1 : Fondations (Semaines 1-2)

```
1.1  Init Expo + TypeScript + structure dossiers
1.2  Setup Supabase project + exécuter schema.sql
1.3  Configurer Supabase Storage (bucket "fridge-photos")
1.4  Implémenter supabase.ts (client)
1.5  Implémenter AuthContext.tsx + auth.ts
1.6  Implémenter i18n (config + fr.json + en.json)
1.7  Implémenter styles/theme.ts (couleurs, typography, spacing)
1.8  Créer SplashScreen + LoginScreen + SignUpScreen
1.9  Créer RootNavigator + AuthNavigator
1.10 Tester: signup → login → redirect fonctionne
```

### Phase 2 : Mascotte SVG (Semaine 3)

```
2.1  Créer MascotSVG.tsx (SVG statique complet)
2.2  Ajouter react-native-reanimated + react-native-svg
2.3  Implémenter MascotAnimated.tsx (6 états)
2.4  Implémenter MascotBubble.tsx (bulle de dialogue)
2.5  Créer MascotContext.tsx + useMascotState.ts
2.6  Tester chaque animation individuellement
2.7  Intégrer mascotte dans SplashScreen + LoginScreen
```

### Phase 3 : Écrans principaux (Semaines 4-5)

```
3.1  Implémenter OnboardingScreen (4 slides)
3.2  Implémenter HomeScreen
3.3  Implémenter AppNavigator (Bottom Tabs)
3.4  Implémenter AddIngredientsScreen
3.5  Implémenter CameraScreen (expo-camera + expo-image-picker)
3.6  Implémenter ManualInputScreen
3.7  Implémenter ModeSelectionScreen (3 modes)
3.8  Tester: navigation complète du flux
```

### Phase 4 : IA Integration (Semaines 6-7)

```
4.1  Implémenter openai.ts (client)
4.2  Implémenter config/prompts.ts (tous les prompts)
4.3  Implémenter vision.ts (photo → ingrédients)
4.4  Implémenter imageProcessing.ts (compress avant envoi)
4.5  Tester: photo → détection ingrédients fonctionne
4.6  Implémenter generation.ts (3 prompts × 3 modes)
4.7  Implémenter scoring.ts
4.8  Implémenter RecipeGenerationScreen (loading + résultats)
4.9  Tester: end-to-end chaque mode
```

### Phase 5 : Base de recettes (Semaine 8)

```
5.1  Écrire script import-recipes.py
5.2  Télécharger RecipeNLG + Epicurious
5.3  Filtrer, scorer, sélectionner 20k recettes
5.4  Traduire top 5k en français (batch GPT-4o-mini)
5.5  Insérer dans Supabase
5.6  Implémenter recipeSearch.ts
5.7  Implémenter la logique hybride (DB search + IA fallback)
5.8  Peupler flavor_pairings table
5.9  Implémenter flavorPairing.ts
5.10 Tester: résultats avec base vs sans base
```

### Phase 6 : Features complètes (Semaines 9-10)

```
6.1  Implémenter RecipeDetailScreen
6.2  Implémenter favorites.ts + FavoritesScreen
6.3  Implémenter history.ts + HistoryScreen
6.4  Implémenter shoppingList.ts + ShoppingListScreen
6.5  Implémenter PreferencesScreen
6.6  Implémenter SettingsScreen + ProfileScreen
6.7  Intégrer mascotte sur TOUS les écrans avec états contextuels
6.8  Tester: flux complet de A à Z
```

### Phase 7 : Monétisation + Polish (Semaines 11-12)

```
7.1  Intégrer RevenueCat (in-app subscriptions)
7.2  Implémenter paywall screen
7.3  Implémenter compteur de générations quotidiennes
7.4  Dark mode (bonus)
7.5  Animations de transition entre écrans
7.6  Tests sur iOS + Android
7.7  Performance: lazy loading, image caching
7.8  EAS Build + Submit
```

---

## 15. MONÉTISATION ET GROWTH

### Modèle freemium

```
GRATUIT:
  - 3 générations par jour
  - Mode "Avec ce que j'ai" uniquement
  - Historique 7 jours
  - 10 favoris max

PREMIUM ($5.99/mois ou $49.99/an):
  - Générations illimitées
  - 3 modes (dont Surprise)
  - Historique illimité
  - Favoris illimités
  - Recettes de la base gourmet
  - Pas de pub
  - Fonctionnalités futures en avant-première
```

### Stratégie de growth

```
1. VIRALITÉ NATURELLE
   - Mode "Surprise" crée des moments "wow" partageables
   - Bouton partage sur chaque recette (screenshot formaté)
   - "Fait avec FridgeApp" watermark discret

2. CONTENU SEO
   - Blog/landing pages : "Recette avec [ingrédient]"
   - Chaque recette populaire = une page indexable

3. RÉSEAUX SOCIAUX
   - TikTok : "POV je photo mon frigo et l'IA me fait un repas gastronomique"
   - Instagram Reels : avant/après (frigo triste → plat magnifique)
   - Reddit : r/cooking, r/EatCheapAndHealthy

4. PARTENARIATS
   - Food bloggers : intégration/review
   - Supermarchés : co-branding listes de courses
```

---

## RÉCAPITULATIF DES DÉCISIONS CLÉS

| Décision | Justification |
|----------|--------------|
| Base de 20k recettes réelles | Pas de recettes IA nulles — qualité avant tout |
| Flavor pairing scientifique | Différenciation vs tout autre app de recettes |
| 3 modes (sans/avec courses/surprise) | Couvre tous les cas d'usage, le choix revient à l'utilisateur |
| Mascotte SVG animée 6 états | Personnalité de l'app, attachement émotionnel, rétention |
| Scoring hybride (DB + IA) | Le meilleur des deux mondes : fiabilité DB + créativité IA |
| Pipeline enrichissement | Les recettes DB sont bonnes, l'IA les rend exceptionnelles |
| Freemium avec Surprise en premium | Le mode le plus addictif est payant → conversion naturelle |
| Onboarding en 4 slides | Personnalisation dès le premier usage → meilleurs résultats → rétention |
