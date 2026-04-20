export type IngredientCategory =
  | 'fruit' | 'vegetable' | 'dairy' | 'meat' | 'fish'
  | 'grain' | 'spice' | 'oil' | 'condiment' | 'herb'
  | 'nut' | 'legume' | 'egg' | 'beverage' | 'other';

export interface IngredientCatalog {
  id: string;
  name_fr: string;
  name_en: string;
  category: IngredientCategory;
  is_basic: boolean;
  flavor_profile: string[];
  common_pairings: string[];
  season: string[];
  icon_name?: string;
}

export interface DetectedIngredient {
  name_en: string;
  name_fr: string;
  quantity?: string;
  category: IngredientCategory;
  uncertain: boolean;
}

export interface VisionResult {
  ingredients: DetectedIngredient[];
  confidence: number;
  notes?: string;
}

export const CATEGORY_ICONS: Record<IngredientCategory, string> = {
  fruit: '🍎',
  vegetable: '🥦',
  dairy: '🧀',
  meat: '🥩',
  fish: '🐟',
  grain: '🌾',
  spice: '🌶️',
  oil: '🫒',
  condiment: '🍯',
  herb: '🌿',
  nut: '🥜',
  legume: '🫘',
  egg: '🥚',
  beverage: '🧃',
  other: '🍽️',
};
