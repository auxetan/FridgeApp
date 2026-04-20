import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import i18n from '../i18n/config';
import { chatCompletion } from '../services/openai';
import { supabase } from '../services/supabase';
import {
  fetchAllUserData,
  syncUpsertIngredient,
  syncUpsertIngredients,
  syncDeleteIngredient,
  syncClearIngredients,
  syncUpsertShoppingItems,
  syncUpdateShoppingItem,
  syncDeleteShoppingItem,
  syncDeleteCheckedShoppingItems,
  syncClearShopping,
  syncAddFavorite,
  syncRemoveFavorite,
  syncClearFavorites,
  syncAddCookedEntry,
  syncPruneCookedHistory,
  syncClearCookedHistory,
} from '../services/sync';
import { ingredientsMatch } from '../utils/normalizeIngredient';
import { computeStreak } from '../utils/cookingStats';
import {
  scheduleExpiryNotifications,
  cancelIngredientNotifications,
  cancelAllNotifications,
} from '../services/notifications';

// ── Types ──────────────────────────────────────────────────────────────────

export type IngredientCategory = 'légumes' | 'laitier' | 'protéines' | 'féculents' | 'condiments' | 'fruits' | 'autre';

export type Ingredient = {
  id: string;
  name: string;
  qty: string;
  category: IngredientCategory;
  expiresIn: number; // days from now
  addedAt: number;   // timestamp
  photoUri?: string;
};

export type SkillLevel = 'beginner' | 'intermediate' | 'advanced';

// Positive food preferences — what the user LIKES to eat. Distinct from
// `diet` (restrictions) / `allergies` (hard avoidances). Used to bias
// recipe suggestions.
export type TasteId =
  | 'healthy' | 'meat' | 'gourmand' | 'quick' | 'world'
  | 'sweet' | 'veggie' | 'budget' | 'fish' | 'elaborate'
  | 'familyComfort' | 'spicy';

// How much time the user is willing to spend cooking on a typical day. Users
// can select MULTIPLE windows (e.g. "Express + Rapide" = anything under 30 min).
// Empty array = no filter (accepts everything).
export type CookingTimePref = 'express' | 'quick' | 'medium' | 'long';

export type UserProfile = {
  name: string;
  email: string;
  diet: string[];
  allergies: string[];
  // Things the user simply doesn't like (not for health reasons). Softer
  // than allergies — still, the AI should zap them from suggestions.
  dislikes: string[];
  householdSize: number;
  skillLevel: SkillLevel;
  tastePreferences: TasteId[];
  cookingTimes: CookingTimePref[];
  notifications: boolean;
  darkMode: boolean;
  language: 'fr' | 'en';
};

export type CookedEntry = { recipeId: string; at: number };

const DEFAULT_PROFILE_EXT = {
  allergies: [] as string[],
  dislikes: [] as string[],
  householdSize: 2,
  skillLevel: 'intermediate' as SkillLevel,
  tastePreferences: [] as TasteId[],
  cookingTimes: [] as CookingTimePref[],
};

export type RecipeData = {
  id: string;
  title: string;
  subtitle: string;
  time: number;
  score: number;
  difficulty: string;
  tag: string;
  tagTone: 'primary' | 'accent' | 'dark';
  matchIngredients: string[];
  match: number;
};

// ── Keys ───────────────────────────────────────────────────────────────────

const K = {
  ONBOARDED: '@fridgeapp:onboarded',
  USER: '@fridgeapp:user',
  GUEST: '@fridgeapp:guestMode',
  INGREDIENTS: '@fridgeapp:ingredients',
  FAVORITES: '@fridgeapp:favorites',
  SHOPPING: '@fridgeapp:shoppingList',
  RECIPE_CACHE: '@fridgeapp:recipeCache',
  COOKED: '@fridgeapp:cookedHistory',
  ONBOARDING_TASTES: '@fridgeapp:onboardingTastes',
  ONBOARDING_DISLIKES: '@fridgeapp:onboardingDislikes',
  ONBOARDING_COOK_TIME: '@fridgeapp:onboardingCookTime',
};

// ── Supabase profile mapping ───────────────────────────────────────────────
// Keys in `public.profiles` are snake_case; in-app we use camelCase.
type ProfileRow = {
  id: string;
  email: string | null;
  name: string | null;
  username: string | null;
  dietary_preferences: string[] | null;
  allergies: string[] | null;
  dislikes: string[] | null;
  taste_preferences: string[] | null;
  cooking_times: string[] | null;
  household_size: number | null;
  skill_level: SkillLevel | null;
  notifications: boolean | null;
  dark_mode: boolean | null;
  language: 'fr' | 'en' | null;
};

function rowToProfile(row: ProfileRow): UserProfile {
  return {
    name: row.name ?? row.username ?? (row.email ? row.email.split('@')[0] : ''),
    email: row.email ?? '',
    diet: row.dietary_preferences ?? [],
    allergies: row.allergies ?? [],
    dislikes: row.dislikes ?? [],
    householdSize: row.household_size ?? 2,
    skillLevel: row.skill_level ?? 'intermediate',
    tastePreferences: (row.taste_preferences ?? []) as TasteId[],
    cookingTimes: (row.cooking_times ?? []) as CookingTimePref[],
    notifications: row.notifications ?? true,
    darkMode: row.dark_mode ?? false,
    language: row.language ?? 'fr',
  };
}

function profileToRow(p: Partial<UserProfile>): Partial<Omit<ProfileRow, 'id'>> {
  const out: Partial<Omit<ProfileRow, 'id'>> = {};
  if (p.name !== undefined) out.name = p.name;
  if (p.email !== undefined) out.email = p.email;
  if (p.diet !== undefined) out.dietary_preferences = p.diet;
  if (p.allergies !== undefined) out.allergies = p.allergies;
  if (p.dislikes !== undefined) out.dislikes = p.dislikes;
  if (p.householdSize !== undefined) out.household_size = p.householdSize;
  if (p.skillLevel !== undefined) out.skill_level = p.skillLevel;
  if (p.tastePreferences !== undefined) out.taste_preferences = p.tastePreferences;
  if (p.cookingTimes !== undefined) out.cooking_times = p.cookingTimes;
  if (p.notifications !== undefined) out.notifications = p.notifications;
  if (p.darkMode !== undefined) out.dark_mode = p.darkMode;
  if (p.language !== undefined) out.language = p.language;
  return out;
}

const RECIPE_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

// ── Shopping list ──────────────────────────────────────────────────────────
export type ShoppingItem = {
  id: string;
  name: string;
  qty?: string;
  checked: boolean;
  addedAt: number;
  fromRecipe?: string;
};

// ── Recipe detail cache ────────────────────────────────────────────────────
export type RecipeDetailIngredient = { name: string; qty: number; unit: string };
export type RecipeDetailData = {
  servings: number;
  ingredients: RecipeDetailIngredient[];
  steps: string[];
  tip?: string;
};
export type RecipeCacheEntry = {
  recipe: RecipeData;
  detail?: RecipeDetailData;
  fetchedAt: number;
};

// ── Recipe database ────────────────────────────────────────────────────────

export const RECIPE_DB: Omit<RecipeData, 'match'>[] = [
  {
    id: 'r1', title: 'Risotto tomate & basilic',
    subtitle: 'Crémeux, parfumé, signature italienne',
    time: 25, score: 94, difficulty: 'Facile',
    tag: 'Flavor pair', tagTone: 'primary',
    matchIngredients: ['tomates', 'riz', 'parmesan', 'oignon', 'ail'],
  },
  {
    id: 'r2', title: 'Shakshuka au comté',
    subtitle: 'Œufs pochés, tomates épicées',
    time: 30, score: 91, difficulty: 'Facile',
    tag: 'Original', tagTone: 'dark',
    matchIngredients: ['œufs', 'tomates', 'comté', 'oignon', 'poivron'],
  },
  {
    id: 'r3', title: 'Carottes rôties au cumin',
    subtitle: 'Caramélisées, orange, coriandre',
    time: 40, score: 89, difficulty: 'Moyen',
    tag: 'Healthy', tagTone: 'accent',
    matchIngredients: ['carottes', 'cumin', 'coriandre', 'huile d\'olive'],
  },
  {
    id: 'r4', title: 'Omelette au fromage',
    subtitle: 'Classique, rapide, réconfortante',
    time: 10, score: 85, difficulty: 'Facile',
    tag: 'Rapide', tagTone: 'accent',
    matchIngredients: ['œufs', 'fromage', 'beurre', 'lait'],
  },
  {
    id: 'r5', title: 'Tartine avocat & œuf',
    subtitle: 'Croquante, crémeuse, complète',
    time: 15, score: 90, difficulty: 'Facile',
    tag: 'Trending', tagTone: 'primary',
    matchIngredients: ['pain', 'avocat', 'œufs', 'citron'],
  },
  {
    id: 'r6', title: 'Velouté de carottes',
    subtitle: 'Doux, onctueux, réconfortant',
    time: 30, score: 87, difficulty: 'Facile',
    tag: 'Healthy', tagTone: 'accent',
    matchIngredients: ['carottes', 'lait', 'oignon', 'beurre'],
  },
  {
    id: 'r7', title: 'Pâtes carbonara',
    subtitle: 'Authentique, crémeuse, sans crème',
    time: 20, score: 93, difficulty: 'Facile',
    tag: 'Classique', tagTone: 'dark',
    matchIngredients: ['pâtes', 'œufs', 'parmesan', 'lardons'],
  },
  {
    id: 'r8', title: 'Salade César maison',
    subtitle: 'Croquante, savoureuse, complète',
    time: 20, score: 86, difficulty: 'Facile',
    tag: 'Light', tagTone: 'accent',
    matchIngredients: ['salade', 'poulet', 'parmesan', 'pain', 'œufs'],
  },
  {
    id: 'r9', title: 'Gratin dauphinois',
    subtitle: 'Fondant, doré, pommes de terre',
    time: 60, score: 92, difficulty: 'Moyen',
    tag: 'Classique', tagTone: 'dark',
    matchIngredients: ['pommes de terre', 'lait', 'crème', 'ail'],
  },
  {
    id: 'r10', title: 'Crêpes sucrées',
    subtitle: 'Fines, moelleuses, gourmandes',
    time: 25, score: 88, difficulty: 'Facile',
    tag: 'Dessert', tagTone: 'primary',
    matchIngredients: ['œufs', 'farine', 'lait', 'beurre', 'sucre'],
  },
];

// ── Context ────────────────────────────────────────────────────────────────

interface AppContextType {
  // Auth
  hasOnboarded: boolean;
  user: UserProfile | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  skipAuth: () => Promise<void>;
  setOnboarded: () => Promise<void>;
  setOnboardingTastes: (tastes: TasteId[]) => Promise<void>;
  setOnboardingDislikes: (dislikes: string[]) => Promise<void>;
  setOnboardingCookTime: (times: CookingTimePref[]) => Promise<void>;
  updateProfile: (partial: Partial<UserProfile>) => Promise<void>;

  // Cooking history
  cookedHistory: CookedEntry[];
  cookingStreak: number;
  markRecipeCooked: (recipeId: string) => Promise<void>;
  hasCookedRecipe: (recipeId: string) => boolean;

  // Ingredients
  ingredients: Ingredient[];
  addIngredient: (ing: Omit<Ingredient, 'id' | 'addedAt'>) => Promise<void>;
  addIngredients: (list: Omit<Ingredient, 'id' | 'addedAt'>[]) => Promise<void>;
  removeIngredient: (id: string) => Promise<void>;
  updateIngredient: (id: string, partial: Partial<Ingredient>) => Promise<void>;
  clearAllData: () => Promise<void>;

  // Shopping list
  shoppingList: ShoppingItem[];
  addToShoppingList: (items: { name: string; qty?: string; fromRecipe?: string }[]) => Promise<void>;
  toggleShoppingItem: (id: string) => Promise<void>;
  removeShoppingItem: (id: string) => Promise<void>;
  clearCheckedShopping: () => Promise<void>;

  // Favorites
  favorites: Set<string>;
  toggleFavorite: (recipeId: string) => void;

  // Recipes
  recipes: RecipeData[];
  aiRecipes: RecipeData[];
  generatingRecipes: boolean;
  generateAIRecipes: () => Promise<void>;

  // Recipe detail cache
  getCachedRecipeDetail: (recipeId: string) => RecipeDetailData | null;
  cacheRecipeDetail: (recipe: RecipeData, detail: RecipeDetailData) => Promise<void>;
  getFavoriteRecipes: () => RecipeData[];
}

export const AppContext = createContext<AppContextType>({} as AppContextType);

// ── Provider ───────────────────────────────────────────────────────────────

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [hasOnboarded, setHasOnboarded] = useState(false);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [shoppingList, setShoppingList] = useState<ShoppingItem[]>([]);
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [aiRecipes, setAiRecipes] = useState<RecipeData[]>([]);
  const [generatingRecipes, setGeneratingRecipes] = useState(false);
  const [recipeCache, setRecipeCache] = useState<Record<string, RecipeCacheEntry>>({});
  const [cookedHistory, setCookedHistory] = useState<CookedEntry[]>([]);

  // Refs for stable-closure access inside callbacks.
  const ingredientsRef = useRef<Ingredient[]>([]);
  const shoppingRef = useRef<ShoppingItem[]>([]);
  const favoritesRef = useRef<Set<string>>(new Set());
  const userRef = useRef<UserProfile | null>(null);
  const recipeCacheRef = useRef<Record<string, RecipeCacheEntry>>({});
  const cookedHistoryRef = useRef<CookedEntry[]>([]);

  ingredientsRef.current = ingredients;
  shoppingRef.current = shoppingList;
  favoritesRef.current = favorites;
  userRef.current = user;
  recipeCacheRef.current = recipeCache;
  cookedHistoryRef.current = cookedHistory;

  // ── Boot ───────────────────────────────────────────────────────────────
  useEffect(() => {
    (async () => {
      try {
        const [ob, u, guest, ing, fav, sh, rc, ck, sessionResult] = await Promise.all([
          AsyncStorage.getItem(K.ONBOARDED),
          AsyncStorage.getItem(K.USER),
          AsyncStorage.getItem(K.GUEST),
          AsyncStorage.getItem(K.INGREDIENTS),
          AsyncStorage.getItem(K.FAVORITES),
          AsyncStorage.getItem(K.SHOPPING),
          AsyncStorage.getItem(K.RECIPE_CACHE),
          AsyncStorage.getItem(K.COOKED),
          supabase.auth.getSession(),
        ]);
        if (ob === 'true') setHasOnboarded(true);

        // Auth priority: Supabase session > local guest cache > nothing.
        const sessionUid = sessionResult.data.session?.user.id;
        if (sessionUid && guest !== 'true') {
          // Hydrate from Supabase. Fall back to local cache on network error.
          try {
            const [profileRes, userData] = await Promise.all([
              supabase.from('profiles').select('*').eq('id', sessionUid).maybeSingle(),
              fetchAllUserData(sessionUid),
            ]);
            if (profileRes.error) throw profileRes.error;
            if (profileRes.data) {
              const profile = rowToProfile(profileRes.data as ProfileRow);
              setUser(profile);
              userRef.current = profile;
              await AsyncStorage.setItem(K.USER, JSON.stringify(profile));
              if (profile.language && i18n.language !== profile.language) {
                try { await i18n.changeLanguage(profile.language); } catch {}
              }
            }
            // Hydrate synced state. Server is source of truth when online.
            setIngredients(userData.ingredients);
            ingredientsRef.current = userData.ingredients;
            await AsyncStorage.setItem(K.INGREDIENTS, JSON.stringify(userData.ingredients));
            setShoppingList(userData.shoppingList);
            shoppingRef.current = userData.shoppingList;
            await AsyncStorage.setItem(K.SHOPPING, JSON.stringify(userData.shoppingList));
            const favSet = new Set(userData.favorites);
            setFavorites(favSet);
            favoritesRef.current = favSet;
            await AsyncStorage.setItem(K.FAVORITES, JSON.stringify([...favSet]));
            setCookedHistory(userData.cookedHistory);
            cookedHistoryRef.current = userData.cookedHistory;
            await AsyncStorage.setItem(K.COOKED, JSON.stringify(userData.cookedHistory));
          } catch (e) {
            console.warn('[AppContext] hydrate failed, using local cache:', e);
          }
        }

        // Local cache fallback (offline, guest mode, or Supabase hydrate failed).
        if (u && !userRef.current) {
          const raw = JSON.parse(u) as Partial<UserProfile> & { cookingTime?: string };
          // Migrate legacy scalar `cookingTime` ('express' | ... | 'any') to the
          // new plural `cookingTimes` array. 'any' becomes []; any other value
          // becomes a one-element array.
          const migratedTimes: CookingTimePref[] = Array.isArray(raw.cookingTimes)
            ? (raw.cookingTimes as CookingTimePref[])
            : raw.cookingTime && raw.cookingTime !== 'any'
              ? [raw.cookingTime as CookingTimePref]
              : [];
          const parsed: UserProfile = {
            name: raw.name ?? '',
            email: raw.email ?? '',
            diet: raw.diet ?? [],
            allergies: raw.allergies ?? DEFAULT_PROFILE_EXT.allergies,
            dislikes: raw.dislikes ?? DEFAULT_PROFILE_EXT.dislikes,
            householdSize: raw.householdSize ?? DEFAULT_PROFILE_EXT.householdSize,
            skillLevel: raw.skillLevel ?? DEFAULT_PROFILE_EXT.skillLevel,
            tastePreferences: raw.tastePreferences ?? DEFAULT_PROFILE_EXT.tastePreferences,
            cookingTimes: migratedTimes,
            notifications: raw.notifications ?? true,
            darkMode: raw.darkMode ?? false,
            language: raw.language ?? 'fr',
          };
          setUser(parsed);
          if (parsed.language && i18n.language !== parsed.language) {
            try { await i18n.changeLanguage(parsed.language); } catch (e) {
              console.warn('[AppContext] i18n change failed:', e);
            }
          }
        }
        // Local cache fallback for ingredients/shopping/favorites/cooked only
        // when server hydrate didn't already populate them (offline or guest).
        if (ing && ingredientsRef.current.length === 0) setIngredients(JSON.parse(ing));
        const favSet: Set<string> = favoritesRef.current.size > 0
          ? favoritesRef.current
          : (fav ? new Set(JSON.parse(fav)) : new Set());
        if (fav && favoritesRef.current.size === 0) setFavorites(favSet);
        if (sh && shoppingRef.current.length === 0) setShoppingList(JSON.parse(sh));
        if (rc) {
          const parsed = JSON.parse(rc) as Record<string, RecipeCacheEntry>;
          const cutoff = Date.now() - RECIPE_CACHE_TTL_MS;
          const pruned: Record<string, RecipeCacheEntry> = {};
          for (const [id, entry] of Object.entries(parsed)) {
            if (favSet.has(id) || entry.fetchedAt > cutoff) pruned[id] = entry;
          }
          setRecipeCache(pruned);
        }
        if (ck && cookedHistoryRef.current.length === 0) {
          const parsed = JSON.parse(ck) as CookedEntry[];
          if (Array.isArray(parsed)) setCookedHistory(parsed);
        }
      } catch (err) {
        console.warn('[AppContext] boot error:', err);
      }
      setLoading(false);
    })();
  }, []);

  // ── Persist helpers ────────────────────────────────────────────────────
  const persistUser = useCallback(async (u: UserProfile | null) => {
    setUser(u);
    userRef.current = u;
    if (u) await AsyncStorage.setItem(K.USER, JSON.stringify(u));
    else await AsyncStorage.removeItem(K.USER);
  }, []);

  const persistIngredients = useCallback(async (list: Ingredient[]) => {
    setIngredients(list);
    ingredientsRef.current = list;
    await AsyncStorage.setItem(K.INGREDIENTS, JSON.stringify(list));
  }, []);

  const persistShopping = useCallback(async (list: ShoppingItem[]) => {
    setShoppingList(list);
    shoppingRef.current = list;
    await AsyncStorage.setItem(K.SHOPPING, JSON.stringify(list));
  }, []);

  const persistFavorites = useCallback(async (s: Set<string>) => {
    setFavorites(s);
    favoritesRef.current = s;
    await AsyncStorage.setItem(K.FAVORITES, JSON.stringify([...s]));
  }, []);

  const persistRecipeCache = useCallback(async (c: Record<string, RecipeCacheEntry>) => {
    setRecipeCache(c);
    recipeCacheRef.current = c;
    await AsyncStorage.setItem(K.RECIPE_CACHE, JSON.stringify(c));
  }, []);

  const persistCookedHistory = useCallback(async (h: CookedEntry[]) => {
    setCookedHistory(h);
    cookedHistoryRef.current = h;
    await AsyncStorage.setItem(K.COOKED, JSON.stringify(h));
  }, []);

  // ── Auth ───────────────────────────────────────────────────────────────
  const setOnboarded = useCallback(async () => {
    setHasOnboarded(true);
    await AsyncStorage.setItem(K.ONBOARDED, 'true');
  }, []);

  const setOnboardingTastes = useCallback(async (tastes: TasteId[]) => {
    // Persist pre-login so signup/login/skipAuth can seed the profile.
    await AsyncStorage.setItem(K.ONBOARDING_TASTES, JSON.stringify(tastes));
  }, []);

  const setOnboardingDislikes = useCallback(async (dislikes: string[]) => {
    await AsyncStorage.setItem(K.ONBOARDING_DISLIKES, JSON.stringify(dislikes));
  }, []);

  const setOnboardingCookTime = useCallback(async (times: CookingTimePref[]) => {
    await AsyncStorage.setItem(K.ONBOARDING_COOK_TIME, JSON.stringify(times));
  }, []);

  // Reads (and clears) the pre-login taste selection captured during
  // onboarding. Returns [] if none — safe default.
  const consumeOnboardingTastes = useCallback(async (): Promise<TasteId[]> => {
    try {
      const raw = await AsyncStorage.getItem(K.ONBOARDING_TASTES);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      // Don't remove — users might sign up after skip-auth; keep the seed
      // around so that subsequent auth still carries it. It's tiny.
      return parsed as TasteId[];
    } catch {
      return [];
    }
  }, []);

  const consumeOnboardingDislikes = useCallback(async (): Promise<string[]> => {
    try {
      const raw = await AsyncStorage.getItem(K.ONBOARDING_DISLIKES);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as string[]) : [];
    } catch {
      return [];
    }
  }, []);

  const consumeOnboardingCookTime = useCallback(async (): Promise<CookingTimePref[]> => {
    try {
      const raw = await AsyncStorage.getItem(K.ONBOARDING_COOK_TIME);
      if (!raw) return [];
      const allowed: CookingTimePref[] = ['express', 'quick', 'medium', 'long'];
      // New format: JSON array. Legacy: bare string ('express' | ... | 'any').
      if (raw.startsWith('[')) {
        try {
          const parsed = JSON.parse(raw);
          return Array.isArray(parsed)
            ? parsed.filter((x): x is CookingTimePref => allowed.includes(x))
            : [];
        } catch {
          return [];
        }
      }
      return allowed.includes(raw as CookingTimePref) ? [raw as CookingTimePref] : [];
    } catch {
      return [];
    }
  }, []);

  // Fetch the profile row; if none exists (rare: trigger failed), upsert a
  // seed row from onboarding selections. Returns the hydrated UserProfile.
  const loadOrSeedProfile = useCallback(async (
    userId: string,
    email: string,
    fallbackName: string,
  ): Promise<UserProfile> => {
    const [seededTastes, seededDislikes, seededCookTime] = await Promise.all([
      consumeOnboardingTastes(),
      consumeOnboardingDislikes(),
      consumeOnboardingCookTime(),
    ]);
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();
    if (error) throw error;

    if (data) {
      const profile = rowToProfile(data as ProfileRow);
      // Seed onboarding-captured prefs on first login if profile is bare.
      const patch: Partial<UserProfile> = {};
      if (profile.tastePreferences.length === 0 && seededTastes.length > 0) patch.tastePreferences = seededTastes;
      if (profile.dislikes.length === 0 && seededDislikes.length > 0) patch.dislikes = seededDislikes;
      if (profile.cookingTimes.length === 0 && seededCookTime.length > 0) patch.cookingTimes = seededCookTime;
      if (Object.keys(patch).length > 0) {
        await supabase.from('profiles').update(profileToRow(patch)).eq('id', userId);
        return { ...profile, ...patch };
      }
      return profile;
    }

    // Trigger didn't fire (or row was deleted) — upsert a seed.
    const seed: UserProfile = {
      name: fallbackName,
      email,
      diet: [],
      allergies: [],
      dislikes: seededDislikes,
      householdSize: 2,
      skillLevel: 'intermediate',
      tastePreferences: seededTastes,
      cookingTimes: seededCookTime,
      notifications: true,
      darkMode: false,
      language: 'fr',
    };
    const { error: upErr } = await supabase
      .from('profiles')
      .upsert({ id: userId, ...profileToRow(seed) });
    if (upErr) throw upErr;
    return seed;
  }, [consumeOnboardingTastes, consumeOnboardingDislikes, consumeOnboardingCookTime]);

  // After auth, pull the server's view of user data into local state + cache.
  // Used by login; on signup the server is empty so we push local instead.
  const hydrateFromServer = useCallback(async (uid: string) => {
    try {
      const d = await fetchAllUserData(uid);
      setIngredients(d.ingredients);
      ingredientsRef.current = d.ingredients;
      setShoppingList(d.shoppingList);
      shoppingRef.current = d.shoppingList;
      const favSet = new Set(d.favorites);
      setFavorites(favSet);
      favoritesRef.current = favSet;
      setCookedHistory(d.cookedHistory);
      cookedHistoryRef.current = d.cookedHistory;
      await Promise.all([
        AsyncStorage.setItem(K.INGREDIENTS, JSON.stringify(d.ingredients)),
        AsyncStorage.setItem(K.SHOPPING, JSON.stringify(d.shoppingList)),
        AsyncStorage.setItem(K.FAVORITES, JSON.stringify(d.favorites)),
        AsyncStorage.setItem(K.COOKED, JSON.stringify(d.cookedHistory)),
      ]);
    } catch (e) {
      console.warn('[AppContext] hydrate failed:', e);
    }
  }, []);

  // Guest → account: preserve any data the user built up anonymously by
  // pushing it all to the server under their new uid.
  const pushLocalToServer = useCallback(async () => {
    try {
      await Promise.all([
        syncUpsertIngredients(ingredientsRef.current),
        syncUpsertShoppingItems(shoppingRef.current),
        ...[...favoritesRef.current].map((id) => syncAddFavorite(id)),
        ...cookedHistoryRef.current.map((e) => syncAddCookedEntry(e)),
      ]);
    } catch (e) {
      console.warn('[AppContext] push failed:', e);
    }
  }, []);

  const signup = useCallback(async (name: string, email: string, password: string) => {
    if (password.length < 8) throw new Error('Le mot de passe doit faire au moins 8 caractères.');
    const key = email.toLowerCase().trim();
    const { data, error } = await supabase.auth.signUp({
      email: key,
      password,
      options: { data: { name, username: name } },
    });
    if (error) throw new Error(error.message);
    const userId = data.user?.id;
    if (!userId) throw new Error("Impossible de créer le compte.");
    const profile = await loadOrSeedProfile(userId, key, name);
    await AsyncStorage.removeItem(K.GUEST);
    await persistUser(profile);
    // Preserve any data the user accumulated in guest mode.
    pushLocalToServer().catch(() => {});
  }, [persistUser, loadOrSeedProfile, pushLocalToServer]);

  const login = useCallback(async (email: string, password: string) => {
    const key = email.toLowerCase().trim();
    const { data, error } = await supabase.auth.signInWithPassword({ email: key, password });
    if (error) throw new Error('Email ou mot de passe incorrect.');
    const userId = data.user?.id;
    if (!userId) throw new Error('Connexion impossible.');
    const profile = await loadOrSeedProfile(userId, key, key.split('@')[0]);
    await AsyncStorage.removeItem(K.GUEST);
    await persistUser(profile);
    // Replace local guest/empty state with the account's server data.
    await hydrateFromServer(userId);
  }, [persistUser, loadOrSeedProfile, hydrateFromServer]);

  const logout = useCallback(async () => {
    try { await supabase.auth.signOut(); } catch (e) {
      console.warn('[AppContext] signOut failed:', e);
    }
    await AsyncStorage.removeItem(K.GUEST);
    await persistUser(null);
  }, [persistUser]);

  const skipAuth = useCallback(async () => {
    const [seededTastes, seededDislikes, seededCookTime] = await Promise.all([
      consumeOnboardingTastes(),
      consumeOnboardingDislikes(),
      consumeOnboardingCookTime(),
    ]);
    const profile: UserProfile = {
      name: 'Invité',
      email: '',
      diet: [],
      ...DEFAULT_PROFILE_EXT,
      tastePreferences: seededTastes,
      dislikes: seededDislikes,
      cookingTimes: seededCookTime,
      notifications: true,
      darkMode: false,
      language: 'fr',
    };
    await AsyncStorage.setItem(K.GUEST, 'true');
    await persistUser(profile);
  }, [persistUser, consumeOnboardingTastes, consumeOnboardingDislikes, consumeOnboardingCookTime]);

  const updateProfile = useCallback(async (partial: Partial<UserProfile>) => {
    const current = userRef.current;
    if (!current) return;
    const updated = { ...current, ...partial };
    await persistUser(updated);
    // Sync to Supabase when authenticated. Guest mode = local only.
    const { data: sess } = await supabase.auth.getSession();
    const uid = sess.session?.user.id;
    if (uid) {
      const { error } = await supabase
        .from('profiles')
        .update(profileToRow(partial))
        .eq('id', uid);
      if (error) console.warn('[AppContext] profile sync failed:', error.message);
    }
    if (partial.language && partial.language !== current.language) {
      try { await i18n.changeLanguage(partial.language); } catch (e) {
        console.warn('[AppContext] i18n change failed:', e);
      }
    }
  }, [persistUser]);

  // ── Ingredients ────────────────────────────────────────────────────────
  const addIngredient = useCallback(async (ing: Omit<Ingredient, 'id' | 'addedAt'>) => {
    const now = Date.now();
    const created: Ingredient = { ...ing, id: `${now}_${Math.random().toString(36).slice(2, 7)}`, addedAt: now };
    const next = [...ingredientsRef.current, created];
    await persistIngredients(next);
    syncUpsertIngredient(created).catch(() => {});
    if (userRef.current?.notifications) {
      scheduleExpiryNotifications(created).catch(() => {});
    }
  }, [persistIngredients]);

  const addIngredients = useCallback(async (list: Omit<Ingredient, 'id' | 'addedAt'>[]) => {
    if (list.length === 0) return;
    const now = Date.now();
    const newOnes: Ingredient[] = list.map((ing, idx) => ({
      ...ing,
      id: `${now}_${idx}_${Math.random().toString(36).slice(2, 5)}`,
      addedAt: now,
    }));
    const next = [...ingredientsRef.current, ...newOnes];
    await persistIngredients(next);
    syncUpsertIngredients(newOnes).catch(() => {});
    if (userRef.current?.notifications) {
      for (const ing of newOnes) {
        scheduleExpiryNotifications(ing).catch(() => {});
      }
    }
  }, [persistIngredients]);

  const removeIngredient = useCallback(async (id: string) => {
    const next = ingredientsRef.current.filter((i) => i.id !== id);
    await persistIngredients(next);
    syncDeleteIngredient(id).catch(() => {});
    cancelIngredientNotifications(id).catch(() => {});
  }, [persistIngredients]);

  const updateIngredient = useCallback(async (id: string, partial: Partial<Ingredient>) => {
    const next = ingredientsRef.current.map((i) => (i.id === id ? { ...i, ...partial } : i));
    await persistIngredients(next);
    const updated = next.find((i) => i.id === id);
    if (updated) syncUpsertIngredient(updated).catch(() => {});
    if (userRef.current?.notifications && updated) {
      scheduleExpiryNotifications(updated).catch(() => {});
    }
  }, [persistIngredients]);

  // ── Shopping list ──────────────────────────────────────────────────────
  const addToShoppingList = useCallback(async (items: { name: string; qty?: string; fromRecipe?: string }[]) => {
    if (items.length === 0) return;
    const existing = new Set(shoppingRef.current.map((s) => s.name.toLowerCase().trim()));
    const now = Date.now();
    const newOnes: ShoppingItem[] = items
      .filter((i) => i.name.trim() && !existing.has(i.name.toLowerCase().trim()))
      .map((i, idx) => ({
        id: `${now}_${idx}_${Math.random().toString(36).slice(2, 5)}`,
        name: i.name.trim(),
        qty: i.qty,
        checked: false,
        addedAt: now,
        fromRecipe: i.fromRecipe,
      }));
    if (newOnes.length === 0) return;
    const next = [...shoppingRef.current, ...newOnes];
    await persistShopping(next);
    syncUpsertShoppingItems(newOnes).catch(() => {});
  }, [persistShopping]);

  const toggleShoppingItem = useCallback(async (id: string) => {
    const next = shoppingRef.current.map((s) =>
      s.id === id ? { ...s, checked: !s.checked } : s
    );
    await persistShopping(next);
    const item = next.find((s) => s.id === id);
    if (item) syncUpdateShoppingItem(item).catch(() => {});
  }, [persistShopping]);

  const removeShoppingItem = useCallback(async (id: string) => {
    const next = shoppingRef.current.filter((s) => s.id !== id);
    await persistShopping(next);
    syncDeleteShoppingItem(id).catch(() => {});
  }, [persistShopping]);

  const clearCheckedShopping = useCallback(async () => {
    const next = shoppingRef.current.filter((s) => !s.checked);
    await persistShopping(next);
    syncDeleteCheckedShoppingItems().catch(() => {});
  }, [persistShopping]);

  const clearAllData = useCallback(async () => {
    await AsyncStorage.multiRemove([K.INGREDIENTS, K.FAVORITES, K.SHOPPING, K.RECIPE_CACHE, K.COOKED]);
    setIngredients([]);
    ingredientsRef.current = [];
    setFavorites(new Set());
    favoritesRef.current = new Set();
    setShoppingList([]);
    shoppingRef.current = [];
    setAiRecipes([]);
    setRecipeCache({});
    recipeCacheRef.current = {};
    setCookedHistory([]);
    cookedHistoryRef.current = [];
    cancelAllNotifications().catch(() => {});
    // Fan out server-side clears. Guest-mode returns immediately inside each helper.
    Promise.all([
      syncClearIngredients(),
      syncClearShopping(),
      syncClearFavorites(),
      syncClearCookedHistory(),
    ]).catch(() => {});
  }, []);

  // ── Cooking history ────────────────────────────────────────────────────
  const cookingStreak = useMemo(() => computeStreak(cookedHistory), [cookedHistory]);

  const markRecipeCooked = useCallback(async (recipeId: string) => {
    const entry: CookedEntry = { recipeId, at: Date.now() };
    const next = [...cookedHistoryRef.current, entry];
    // Keep only the last 365 days — history can grow unbounded otherwise.
    const cutoff = Date.now() - 365 * 86400000;
    const pruned = next.filter((e) => e.at > cutoff);
    await persistCookedHistory(pruned);
    syncAddCookedEntry(entry).catch(() => {});
    if (pruned.length < next.length) {
      syncPruneCookedHistory(cutoff).catch(() => {});
    }
  }, [persistCookedHistory]);

  const hasCookedRecipe = useCallback((recipeId: string): boolean => {
    return cookedHistoryRef.current.some((e) => e.recipeId === recipeId);
  }, []);

  // ── Favorites ──────────────────────────────────────────────────────────
  const toggleFavorite = useCallback((recipeId: string) => {
    const next = new Set(favoritesRef.current);
    const willHave = !next.has(recipeId);
    if (willHave) next.add(recipeId); else next.delete(recipeId);
    persistFavorites(next);
    (willHave ? syncAddFavorite(recipeId) : syncRemoveFavorite(recipeId)).catch(() => {});
  }, [persistFavorites]);

  // ── Recipe detail cache ────────────────────────────────────────────────
  const getCachedRecipeDetail = useCallback((recipeId: string): RecipeDetailData | null => {
    return recipeCacheRef.current[recipeId]?.detail ?? null;
  }, []);

  const cacheRecipeDetail = useCallback(async (recipe: RecipeData, detail: RecipeDetailData) => {
    const next = {
      ...recipeCacheRef.current,
      [recipe.id]: { recipe, detail, fetchedAt: Date.now() },
    };
    await persistRecipeCache(next);
  }, [persistRecipeCache]);

  // ── Recipes ────────────────────────────────────────────────────────────
  // Compute match % once per ingredients change, not every render.
  const recipes = useMemo<RecipeData[]>(() => {
    const userNames = ingredients.map((i) => i.name);
    return RECIPE_DB.map((r) => {
      const matched = r.matchIngredients.filter((m) =>
        userNames.some((u) => ingredientsMatch(u, m))
      );
      const match = r.matchIngredients.length > 0
        ? Math.round((matched.length / r.matchIngredients.length) * 100)
        : 0;
      return { ...r, match };
    }).sort((a, b) => b.match - a.match);
  }, [ingredients]);

  // Favorites resolved from cache (survives regens), then static, then AI list.
  const getFavoriteRecipes = useCallback((): RecipeData[] => {
    const out: RecipeData[] = [];
    favoritesRef.current.forEach((id) => {
      const r =
        recipeCacheRef.current[id]?.recipe ??
        recipes.find((x) => x.id === id) ??
        aiRecipes.find((x) => x.id === id);
      if (r) out.push(r);
    });
    return out;
  }, [recipes, aiRecipes]);

  // ── AI Recipe generation ───────────────────────────────────────────────
  const generateAIRecipes = useCallback(async () => {
    if (ingredientsRef.current.length === 0) return;
    setGeneratingRecipes(true);
    try {
      const list = ingredientsRef.current.map((i) => i.name).join(', ');
      const u = userRef.current;
      const prefs: string[] = [];
      if (u?.diet && u.diet.length > 0) {
        prefs.push(`- Régime alimentaire STRICT : ${u.diet.join(', ')} (aucun écart, même un ingrédient).`);
      }
      if (u?.allergies && u.allergies.length > 0) {
        prefs.push(`- Allergies / à éviter ABSOLUMENT : ${u.allergies.join(', ')}.`);
      }
      if (u?.dislikes && u.dislikes.length > 0) {
        // Not health-risk — preference only. But user will reject the recipe
        // if these show up, so we ask the LLM to fully omit them.
        prefs.push(`- Ingrédients détestés (à NE PAS inclure, même en accompagnement) : ${u.dislikes.join(', ')}.`);
      }
      if (u?.cookingTimes && u.cookingTimes.length > 0) {
        // User picked one or more time windows. If 'long' is in the set, there's
        // no upper bound. Otherwise take the widest ceiling across selections.
        const ceilings: Record<CookingTimePref, number> = {
          express: 15,
          quick:   30,
          medium:  60,
          long:    Infinity,
        };
        const hasLong = u.cookingTimes.includes('long');
        if (hasLong) {
          prefs.push('- Temps de cuisine souple : toutes les durées acceptées, y compris 1h et plus (mijotés bienvenus).');
        } else {
          const maxMin = u.cookingTimes.reduce((m, t) => Math.max(m, ceilings[t]), 0);
          if (Number.isFinite(maxMin) && maxMin > 0) {
            prefs.push(`- Temps MAX : ${maxMin} minutes (prépa + cuisson incluses). Ne propose pas de recette plus longue.`);
          }
        }
      }
      if (u?.householdSize && u.householdSize > 0) {
        prefs.push(`- Foyer : ${u.householdSize} personne${u.householdSize > 1 ? 's' : ''} (adapte les quantités).`);
      }
      if (u?.skillLevel) {
        const skillMap = {
          beginner: 'Niveau débutant — recettes simples, étapes basiques, pas de techniques pointues.',
          intermediate: 'Niveau intermédiaire — techniques courantes acceptées.',
          advanced: 'Niveau avancé — techniques professionnelles bienvenues.',
        } as const;
        prefs.push(`- ${skillMap[u.skillLevel]}`);
      }
      if (u?.tastePreferences && u.tastePreferences.length > 0) {
        // Positive signal — describe what the user loves, ask the LLM to bias
        // suggestions toward these styles. Not as strict as diet/allergies.
        const tasteLabels: Record<TasteId, string> = {
          healthy: 'cuisine saine et équilibrée',
          meat: 'plats à base de viande',
          gourmand: 'plats gourmands et réconfortants',
          quick: 'recettes rapides (< 20 min)',
          world: 'cuisine du monde (asiatique, mex, med...)',
          sweet: 'plats ou desserts sucrés',
          veggie: 'cuisine végétarienne',
          budget: 'recettes économiques',
          fish: 'poisson et fruits de mer',
          elaborate: 'recettes élaborées / techniques',
          familyComfort: 'plats familiaux simples',
          spicy: 'plats épicés',
        };
        const labels = u.tastePreferences
          .map((t) => tasteLabels[t])
          .filter(Boolean)
          .join(', ');
        if (labels) {
          prefs.push(`- Goûts préférés (à privilégier, sans être exclusif) : ${labels}.`);
        }
      }
      const prefsBlock = prefs.length > 0
        ? `\nPRÉFÉRENCES UTILISATEUR (à respecter impérativement) :\n${prefs.join('\n')}\n`
        : '';

      const raw = await chatCompletion([
        {
          role: 'system',
          content:
            "Tu es un chef français professionnel. Tu proposes des recettes réalistes, éprouvées et réalisables par un cuisinier amateur. Tu respectes scrupuleusement les restrictions alimentaires et allergies. Réponds uniquement en JSON valide, sans markdown.",
        },
        {
          role: 'user',
          content:
            `Ingrédients disponibles chez l'utilisateur : ${list}.${prefsBlock}\n\n` +
            `Propose 3 recettes variées qui maximisent l'usage de ces ingrédients.\n\n` +
            `RÈGLES :\n` +
            `- "matchIngredients" contient TOUS les ingrédients principaux de la recette (pas juste ceux du frigo, mais tous ceux dont on a besoin, même sel, poivre, huile s'ils sont essentiels). Utilise des noms simples au singulier (ex: "tomate", "riz", "ail").\n` +
            `- Le "time" inclut préparation + cuisson, en minutes.\n` +
            `- "score" entre 75 et 98 (qualité / goût).\n` +
            `- "difficulty" : "Facile" | "Moyen" | "Difficile".\n` +
            `- "tagTone" : "primary" | "accent" | "dark".\n` +
            `- "subtitle" : phrase courte et appétissante (max 10 mots).\n\n` +
            `Format JSON EXACT :\n` +
            `{"recipes":[{"title":"...","subtitle":"...","time":30,"score":90,"difficulty":"Facile","tag":"Original","tagTone":"primary","matchIngredients":["tomate","riz","parmesan"]}]}`,
        },
      ]);
      const parsed = JSON.parse(raw) as { recipes: Omit<RecipeData, 'match'>[] };
      if (!parsed.recipes || !Array.isArray(parsed.recipes)) {
        throw new Error('Réponse IA invalide');
      }
      const userNames = ingredientsRef.current.map((i) => i.name);
      const mapped: RecipeData[] = parsed.recipes.map((r, idx) => {
        const matched = (r.matchIngredients || []).filter((m) =>
          userNames.some((u) => ingredientsMatch(u, m))
        );
        const match = r.matchIngredients?.length > 0
          ? Math.round((matched.length / r.matchIngredients.length) * 100)
          : 0;
        return { ...r, id: `ai_${Date.now()}_${idx}`, match };
      });
      setAiRecipes(mapped);
    } catch (err) {
      console.warn('[AppContext] AI recipe gen failed:', err);
      throw err instanceof Error ? err : new Error('Erreur de génération');
    } finally {
      setGeneratingRecipes(false);
    }
  }, []);

  const value = useMemo<AppContextType>(() => ({
    hasOnboarded, user, loading,
    login, signup, logout, skipAuth, setOnboarded,
    setOnboardingTastes, setOnboardingDislikes, setOnboardingCookTime,
    updateProfile,
    cookedHistory, cookingStreak, markRecipeCooked, hasCookedRecipe,
    ingredients, addIngredient, addIngredients, removeIngredient, updateIngredient, clearAllData,
    shoppingList, addToShoppingList, toggleShoppingItem, removeShoppingItem, clearCheckedShopping,
    favorites, toggleFavorite,
    recipes, aiRecipes, generatingRecipes, generateAIRecipes,
    getCachedRecipeDetail, cacheRecipeDetail, getFavoriteRecipes,
  }), [
    hasOnboarded, user, loading,
    login, signup, logout, skipAuth, setOnboarded,
    setOnboardingTastes, setOnboardingDislikes, setOnboardingCookTime,
    updateProfile,
    cookedHistory, cookingStreak, markRecipeCooked, hasCookedRecipe,
    ingredients, addIngredient, addIngredients, removeIngredient, updateIngredient, clearAllData,
    shoppingList, addToShoppingList, toggleShoppingItem, removeShoppingItem, clearCheckedShopping,
    favorites, toggleFavorite,
    recipes, aiRecipes, generatingRecipes, generateAIRecipes,
    getCachedRecipeDetail, cacheRecipeDetail, getFavoriteRecipes,
  ]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export const useApp = () => useContext(AppContext);
