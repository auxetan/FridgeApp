import { supabase } from './supabase';
import { UserProfile } from '../types/auth';

export async function signUp(email: string, password: string, username: string) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { username } },
  });
  if (error) throw error;
  return data;
}

export async function signIn(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function resetPassword(email: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(email);
  if (error) throw error;
}

export async function getProfile(userId: string): Promise<UserProfile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();
  if (error) return null;
  return data as UserProfile;
}

export async function updateProfile(userId: string, updates: Partial<UserProfile>) {
  const { data, error } = await supabase
    .from('profiles')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', userId)
    .select()
    .single();
  if (error) throw error;
  return data as UserProfile;
}

export async function completeOnboarding(
  userId: string,
  dietary: string[],
  cuisines: string[],
  skillLevel: string
) {
  return updateProfile(userId, {
    dietary_preferences: dietary,
    preferred_cuisines: cuisines,
    skill_level: skillLevel as UserProfile['skill_level'],
    onboarding_completed: true,
  });
}

export async function incrementDailyGeneration(userId: string) {
  const { error } = await supabase.rpc('increment_daily_generation', { p_user_id: userId });
  if (error) {
    // Fallback: manual update
    const { data: profile } = await supabase
      .from('profiles')
      .select('daily_generation_count, last_generation_date')
      .eq('id', userId)
      .single();

    const today = new Date().toISOString().split('T')[0];
    const isNewDay = profile?.last_generation_date !== today;

    await supabase
      .from('profiles')
      .update({
        daily_generation_count: isNewDay ? 1 : (profile?.daily_generation_count ?? 0) + 1,
        last_generation_date: today,
        updated_at: new Date().toISOString(),
      })
      .eq('id', userId);
  }
}
