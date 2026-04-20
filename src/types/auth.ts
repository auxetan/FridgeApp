export interface UserProfile {
  id: string;
  username?: string;
  email: string;
  avatar_url?: string;
  preferred_language: 'fr' | 'en';
  dietary_preferences: string[];
  allergies: string[];
  preferred_cuisines: string[];
  skill_level: 'beginner' | 'intermediate' | 'advanced';
  household_size: number;
  onboarding_completed: boolean;
  is_premium: boolean;
  daily_generation_count: number;
  last_generation_date?: string;
  created_at: string;
  updated_at: string;
}
