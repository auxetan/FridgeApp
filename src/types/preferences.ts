export type DietaryPreference =
  | 'omnivore'
  | 'vegetarian'
  | 'vegan'
  | 'gluten_free'
  | 'dairy_free'
  | 'halal'
  | 'kosher';

export type SkillLevel = 'beginner' | 'intermediate' | 'advanced';

export interface UserPreferences {
  dietary: DietaryPreference[];
  allergies: string[];
  cuisines: string[];
  skillLevel: SkillLevel;
  householdSize: number;
  preferredLanguage: 'fr' | 'en';
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  dietary: ['omnivore'],
  allergies: [],
  cuisines: [],
  skillLevel: 'intermediate',
  householdSize: 2,
  preferredLanguage: 'fr',
};
