export interface RecipeIngredient {
  name: string;
  quantity: string;
  unit?: string;
  is_available: boolean;
}

export type Difficulty = 'easy' | 'medium' | 'hard';
export type CuisineType =
  | 'french' | 'italian' | 'japanese' | 'mexican'
  | 'indian' | 'thai' | 'lebanese' | 'american' | 'fusion' | 'other';
export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack' | 'dessert' | 'appetizer';
export type RecipeSource = 'database' | 'ai_generated' | 'ai_enhanced';
export type RecipeType =
  | 'quick_fix' | 'weekend_project' | 'wild_experiment'
  | 'safe_bet' | 'chefs_touch' | 'wild_card'
  | 'crowd_pleaser' | 'adventure' | 'showstopper';

export interface GeneratedRecipe {
  id?: string;
  generation_id?: string;
  rank: 1 | 2 | 3;
  source: RecipeSource;
  base_recipe_id?: string;
  title_fr: string;
  title_en: string;
  description_fr?: string;
  description_en?: string;
  instructions_fr: string;
  instructions_en: string;
  ingredients_detailed: RecipeIngredient[];
  difficulty: Difficulty;
  prep_time_minutes?: number;
  cook_time_minutes?: number;
  servings: number;
  cuisine_type?: CuisineType;
  match_score?: number;
  originality_score?: number;
  flavor_pairing_note?: string;
  chef_tip?: string;
  plating_tip?: string;
  is_wild_card: boolean;
  recipe_type?: RecipeType;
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
  difficulty: Difficulty;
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

export interface FavoriteRecipe {
  id: string;
  user_id: string;
  generated_recipe_id: string;
  recipe: GeneratedRecipe;
  notes?: string;
  personal_rating?: number;
  cooked_count: number;
  last_cooked_at?: string;
  created_at: string;
}

export interface GenerationHistory {
  id: string;
  user_id: string;
  source_type: 'photo' | 'manual';
  mode: 'no_shopping' | 'with_shopping' | 'surprise';
  image_url?: string;
  detected_ingredients: string[];
  language: 'fr' | 'en';
  generated_at: string;
  recipes?: GeneratedRecipe[];
}

export interface ShoppingList {
  id: string;
  user_id: string;
  generation_id: string;
  name?: string;
  is_completed: boolean;
  created_at: string;
  items?: ShoppingListItem[];
}

export interface ShoppingListItem {
  id: string;
  shopping_list_id: string;
  ingredient_name_fr: string;
  ingredient_name_en: string;
  quantity?: string;
  category?: string;
  checked: boolean;
  created_at: string;
}
