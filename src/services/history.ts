import { supabase } from './supabase';
import { GenerationHistory } from '../types/recipe';

export async function getHistory(userId: string, page = 0, pageSize = 20): Promise<GenerationHistory[]> {
  const from = page * pageSize;
  const to = from + pageSize - 1;

  const { data, error } = await supabase
    .from('generations')
    .select(`
      *,
      recipes:generated_recipes(*)
    `)
    .eq('user_id', userId)
    .order('generated_at', { ascending: false })
    .range(from, to);

  if (error) throw error;
  return (data ?? []) as GenerationHistory[];
}

export async function getGenerationById(generationId: string): Promise<GenerationHistory | null> {
  const { data, error } = await supabase
    .from('generations')
    .select(`
      *,
      recipes:generated_recipes(*)
    `)
    .eq('id', generationId)
    .single();

  if (error) return null;
  return data as GenerationHistory;
}
