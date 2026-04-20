import { supabase } from './supabase';
import { FavoriteRecipe } from '../types/recipe';

export async function getFavorites(userId: string): Promise<FavoriteRecipe[]> {
  const { data, error } = await supabase
    .from('favorites')
    .select(`
      *,
      recipe:generated_recipes(*)
    `)
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data ?? []) as FavoriteRecipe[];
}

export async function addFavorite(userId: string, generatedRecipeId: string): Promise<void> {
  const { error } = await supabase.from('favorites').insert({
    user_id: userId,
    generated_recipe_id: generatedRecipeId,
  });
  if (error && error.code !== '23505') throw error; // Ignore duplicate
}

export async function removeFavorite(userId: string, generatedRecipeId: string): Promise<void> {
  const { error } = await supabase
    .from('favorites')
    .delete()
    .eq('user_id', userId)
    .eq('generated_recipe_id', generatedRecipeId);
  if (error) throw error;
}

export async function isFavorited(userId: string, generatedRecipeId: string): Promise<boolean> {
  const { data } = await supabase
    .from('favorites')
    .select('id')
    .eq('user_id', userId)
    .eq('generated_recipe_id', generatedRecipeId)
    .single();
  return !!data;
}

export async function markAsCooked(favoriteId: string): Promise<void> {
  const { data } = await supabase
    .from('favorites')
    .select('cooked_count')
    .eq('id', favoriteId)
    .single();

  await supabase
    .from('favorites')
    .update({
      cooked_count: (data?.cooked_count ?? 0) + 1,
      last_cooked_at: new Date().toISOString(),
    })
    .eq('id', favoriteId);
}

export async function rateFavorite(favoriteId: string, rating: number): Promise<void> {
  await supabase
    .from('favorites')
    .update({ personal_rating: rating })
    .eq('id', favoriteId);
}
