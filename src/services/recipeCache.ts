// Shared recipe-detail cache (Supabase). Avoids re-asking the LLM for the same
// recipe when any user has already paid for it. Keys are human-readable:
// `<lowercased title>|<sorted match_ingredients>`.
import { supabase } from './supabase';
import type { RecipeDetailData } from '../context/AppContext';

export function cacheKeyFor(title: string, matchIngredients: string[]): string {
  const t = title.toLowerCase().trim();
  const ings = matchIngredients
    .map((m) => m.toLowerCase().trim())
    .filter(Boolean)
    .sort()
    .join(',');
  return `${t}|${ings}`;
}

// Read: callable by anon + authenticated. Returns null on miss or error.
// Uses the `recipe_cache_hit` RPC so the row's hit_count/last_hit_at are
// bumped atomically on every retrieval (telemetry for hot recipes).
export async function fetchCachedDetail(
  title: string,
  matchIngredients: string[],
): Promise<RecipeDetailData | null> {
  try {
    const key = cacheKeyFor(title, matchIngredients);
    const { data, error } = await supabase
      .rpc('recipe_cache_hit', { p_cache_key: key })
      .maybeSingle();
    if (error || !data) return null;
    const row = data as {
      servings: number;
      ingredients: Array<{ name: string; qty: number; unit: string }>;
      steps: string[];
      tip: string | null;
    };
    return {
      servings: row.servings,
      ingredients: row.ingredients ?? [],
      steps: row.steps ?? [],
      tip: row.tip ?? undefined,
    };
  } catch {
    return null;
  }
}

// Write: authenticated only (guest-mode users still benefit from reads, but
// the only writers are logged-in users, which bounds abuse). Fire-and-forget.
export async function putCachedDetail(
  title: string,
  subtitle: string,
  matchIngredients: string[],
  detail: RecipeDetailData,
): Promise<void> {
  try {
    const { data: sess } = await supabase.auth.getSession();
    if (!sess.session) return;
    const key = cacheKeyFor(title, matchIngredients);
    await supabase.rpc('recipe_cache_put', {
      p_cache_key:         key,
      p_title:             title,
      p_subtitle:          subtitle,
      p_match_ingredients: matchIngredients,
      p_servings:          detail.servings,
      p_ingredients:       detail.ingredients,
      p_steps:             detail.steps,
      p_tip:               detail.tip ?? null,
    });
  } catch {
    // Best-effort — a failed cache write must never break the UX.
  }
}
