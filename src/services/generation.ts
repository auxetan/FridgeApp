import { chatCompletion } from './openai';
import {
  GENERATION_NO_SHOPPING_PROMPT,
  GENERATION_WITH_SHOPPING_PROMPT,
  GENERATION_SURPRISE_PROMPT,
} from '../config/prompts';
import { GeneratedRecipe, ShoppingListItem } from '../types/recipe';
import { GenerationMode } from '../types/mode';
import { UserPreferences } from '../types/preferences';
import { supabase } from './supabase';
import { incrementDailyGeneration } from './auth';

export interface GenerationResult {
  recipes: GeneratedRecipe[];
  shoppingItems?: ShoppingListItem[];
  generationId?: string;
}

export async function generateRecipes(
  ingredients: string[],
  mode: GenerationMode,
  preferences: UserPreferences,
  language: 'fr' | 'en',
  userId?: string,
  sourceType: 'photo' | 'manual' = 'manual',
  imageUrl?: string
): Promise<GenerationResult> {
  // Build prompt per mode
  let prompt: string;
  switch (mode) {
    case 'no_shopping':
      prompt = GENERATION_NO_SHOPPING_PROMPT(ingredients, preferences, language);
      break;
    case 'with_shopping':
      prompt = GENERATION_WITH_SHOPPING_PROMPT(ingredients, preferences, language);
      break;
    case 'surprise':
      prompt = GENERATION_SURPRISE_PROMPT(ingredients, preferences, language);
      break;
  }

  const rawResponse = await chatCompletion([
    { role: 'user', content: prompt },
  ]);

  let parsed: {
    recipes: GeneratedRecipe[];
    shopping_list?: { items: Array<{ name: string; quantity?: string; category?: string; for_recipe?: number[] }> };
  };

  try {
    parsed = JSON.parse(rawResponse);
  } catch {
    throw new Error('Failed to parse generation response');
  }

  // Normalize recipes
  const recipes: GeneratedRecipe[] = (parsed.recipes || []).map((r, idx) => ({
    ...r,
    title_fr: r.title_fr ?? r.title_en ?? '',
    title_en: r.title_en ?? r.title_fr ?? '',
    description_fr: r.description_fr ?? r.description_en,
    description_en: r.description_en ?? r.description_fr,
    instructions_fr: r.instructions_fr ?? (Array.isArray((r as unknown as { instructions?: string[] }).instructions)
      ? (r as unknown as { instructions: string[] }).instructions.join('\n')
      : r.instructions_en ?? ''),
    instructions_en: r.instructions_en ?? (Array.isArray((r as unknown as { instructions?: string[] }).instructions)
      ? (r as unknown as { instructions: string[] }).instructions.join('\n')
      : r.instructions_fr ?? ''),
    ingredients_detailed: r.ingredients_detailed ?? (r as unknown as { ingredients?: GeneratedRecipe['ingredients_detailed'] }).ingredients ?? [],
    tags: r.tags ?? [],
    is_wild_card: r.is_wild_card ?? false,
    source: 'ai_generated',
    rank: (r.rank ?? idx + 1) as 1 | 2 | 3,
  }));

  // Save to Supabase if authenticated
  let generationId: string | undefined;
  if (userId) {
    try {
      const { data: gen } = await supabase
        .from('generations')
        .insert({
          user_id: userId,
          source_type: sourceType,
          mode,
          image_url: imageUrl,
          detected_ingredients: ingredients,
          language,
        })
        .select()
        .single();

      if (gen) {
        generationId = gen.id;

        // Save recipes
        for (const recipe of recipes) {
          await supabase.from('generated_recipes').insert({
            generation_id: gen.id,
            rank: recipe.rank,
            source: recipe.source,
            title_fr: recipe.title_fr,
            title_en: recipe.title_en,
            description_fr: recipe.description_fr,
            description_en: recipe.description_en,
            instructions_fr: recipe.instructions_fr,
            instructions_en: recipe.instructions_en,
            ingredients_detailed: recipe.ingredients_detailed,
            difficulty: recipe.difficulty,
            prep_time_minutes: recipe.prep_time_minutes,
            cook_time_minutes: recipe.cook_time_minutes,
            servings: recipe.servings,
            cuisine_type: recipe.cuisine_type,
            flavor_pairing_note: recipe.flavor_pairing_note,
            is_wild_card: recipe.is_wild_card,
          });
        }

        await incrementDailyGeneration(userId);
      }
    } catch (e) {
      console.warn('Failed to save generation to Supabase:', e);
    }
  }

  // Format shopping items
  const shoppingItems: ShoppingListItem[] | undefined = parsed.shopping_list?.items?.map(
    (item, idx) => ({
      id: `temp-${idx}`,
      shopping_list_id: '',
      ingredient_name_fr: item.name,
      ingredient_name_en: item.name,
      quantity: item.quantity,
      category: item.category,
      checked: false,
      created_at: new Date().toISOString(),
    })
  );

  return { recipes, shoppingItems, generationId };
}
