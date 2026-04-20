// Cloud sync for user-owned state. Guest (non-authenticated) users skip all
// of this — their data stays in AsyncStorage only. For authenticated users,
// mutations are written to both AsyncStorage (offline cache) and Supabase.
// We use fire-and-forget writes: a network blip can't block the UI, and the
// next boot will re-read the server as source of truth.
import { supabase } from './supabase';
import type {
  Ingredient,
  ShoppingItem,
  CookedEntry,
} from '../context/AppContext';

// ── Helpers ──────────────────────────────────────────────────────────────
async function currentUid(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  return data.session?.user.id ?? null;
}

// ── Initial hydration on login / boot ────────────────────────────────────
export type HydratedUserData = {
  ingredients: Ingredient[];
  shoppingList: ShoppingItem[];
  favorites: string[];
  cookedHistory: CookedEntry[];
};

export async function fetchAllUserData(uid: string): Promise<HydratedUserData> {
  const [ingRes, shopRes, favRes, cookRes] = await Promise.all([
    supabase.from('user_ingredients').select('*').eq('user_id', uid),
    supabase.from('user_shopping').select('*').eq('user_id', uid),
    supabase.from('user_favorites').select('recipe_id').eq('user_id', uid),
    supabase.from('user_cooked_history').select('recipe_id, cooked_at').eq('user_id', uid),
  ]);

  const ingredients: Ingredient[] = (ingRes.data ?? []).map((r: any) => ({
    id: r.id,
    name: r.name,
    qty: r.qty ?? '',
    category: r.category,
    expiresIn: r.expires_in ?? 7,
    addedAt: Number(r.added_at),
    photoUri: r.photo_uri ?? undefined,
  }));

  const shoppingList: ShoppingItem[] = (shopRes.data ?? []).map((r: any) => ({
    id: r.id,
    name: r.name,
    qty: r.qty ?? undefined,
    checked: !!r.checked,
    addedAt: Number(r.added_at),
    fromRecipe: r.from_recipe ?? undefined,
  }));

  const favorites: string[] = (favRes.data ?? []).map((r: any) => r.recipe_id);

  const cookedHistory: CookedEntry[] = (cookRes.data ?? []).map((r: any) => ({
    recipeId: r.recipe_id,
    at: Number(r.cooked_at),
  }));

  return { ingredients, shoppingList, favorites, cookedHistory };
}

// ── Ingredients ─────────────────────────────────────────────────────────
export async function syncUpsertIngredient(ing: Ingredient): Promise<void> {
  const uid = await currentUid();
  if (!uid) return;
  await supabase.from('user_ingredients').upsert({
    id: ing.id,
    user_id: uid,
    name: ing.name,
    qty: ing.qty,
    category: ing.category,
    expires_in: ing.expiresIn,
    photo_uri: ing.photoUri ?? null,
    added_at: ing.addedAt,
  });
}

export async function syncUpsertIngredients(list: Ingredient[]): Promise<void> {
  const uid = await currentUid();
  if (!uid || list.length === 0) return;
  await supabase.from('user_ingredients').upsert(
    list.map((i) => ({
      id: i.id,
      user_id: uid,
      name: i.name,
      qty: i.qty,
      category: i.category,
      expires_in: i.expiresIn,
      photo_uri: i.photoUri ?? null,
      added_at: i.addedAt,
    })),
  );
}

export async function syncDeleteIngredient(id: string): Promise<void> {
  const uid = await currentUid();
  if (!uid) return;
  await supabase.from('user_ingredients').delete().eq('id', id).eq('user_id', uid);
}

export async function syncClearIngredients(): Promise<void> {
  const uid = await currentUid();
  if (!uid) return;
  await supabase.from('user_ingredients').delete().eq('user_id', uid);
}

// ── Shopping list ───────────────────────────────────────────────────────
export async function syncUpsertShoppingItems(list: ShoppingItem[]): Promise<void> {
  const uid = await currentUid();
  if (!uid || list.length === 0) return;
  await supabase.from('user_shopping').upsert(
    list.map((s) => ({
      id: s.id,
      user_id: uid,
      name: s.name,
      qty: s.qty ?? null,
      checked: s.checked,
      from_recipe: s.fromRecipe ?? null,
      added_at: s.addedAt,
    })),
  );
}

export async function syncUpdateShoppingItem(item: ShoppingItem): Promise<void> {
  const uid = await currentUid();
  if (!uid) return;
  await supabase
    .from('user_shopping')
    .update({
      name: item.name,
      qty: item.qty ?? null,
      checked: item.checked,
      from_recipe: item.fromRecipe ?? null,
    })
    .eq('id', item.id)
    .eq('user_id', uid);
}

export async function syncDeleteShoppingItem(id: string): Promise<void> {
  const uid = await currentUid();
  if (!uid) return;
  await supabase.from('user_shopping').delete().eq('id', id).eq('user_id', uid);
}

export async function syncDeleteCheckedShoppingItems(): Promise<void> {
  const uid = await currentUid();
  if (!uid) return;
  await supabase.from('user_shopping').delete().eq('user_id', uid).eq('checked', true);
}

export async function syncClearShopping(): Promise<void> {
  const uid = await currentUid();
  if (!uid) return;
  await supabase.from('user_shopping').delete().eq('user_id', uid);
}

// ── Favorites ───────────────────────────────────────────────────────────
export async function syncAddFavorite(recipeId: string): Promise<void> {
  const uid = await currentUid();
  if (!uid) return;
  await supabase.from('user_favorites').upsert({ user_id: uid, recipe_id: recipeId });
}

export async function syncRemoveFavorite(recipeId: string): Promise<void> {
  const uid = await currentUid();
  if (!uid) return;
  await supabase.from('user_favorites').delete().eq('user_id', uid).eq('recipe_id', recipeId);
}

export async function syncClearFavorites(): Promise<void> {
  const uid = await currentUid();
  if (!uid) return;
  await supabase.from('user_favorites').delete().eq('user_id', uid);
}

// ── Cooked history ──────────────────────────────────────────────────────
export async function syncAddCookedEntry(entry: CookedEntry): Promise<void> {
  const uid = await currentUid();
  if (!uid) return;
  await supabase.from('user_cooked_history').insert({
    user_id: uid,
    recipe_id: entry.recipeId,
    cooked_at: entry.at,
  });
}

export async function syncPruneCookedHistory(cutoffMs: number): Promise<void> {
  const uid = await currentUid();
  if (!uid) return;
  await supabase
    .from('user_cooked_history')
    .delete()
    .eq('user_id', uid)
    .lt('cooked_at', cutoffMs);
}

export async function syncClearCookedHistory(): Promise<void> {
  const uid = await currentUid();
  if (!uid) return;
  await supabase.from('user_cooked_history').delete().eq('user_id', uid);
}
