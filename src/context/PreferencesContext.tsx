import React, { createContext, useContext, useState, useCallback } from 'react';
import { UserPreferences, DEFAULT_PREFERENCES } from '../types/preferences';
import { useAuth } from './AuthContext';
import { updateProfile } from '../services/auth';

interface PreferencesContextType {
  preferences: UserPreferences;
  updatePreferences: (updates: Partial<UserPreferences>) => Promise<void>;
}

const PreferencesContext = createContext<PreferencesContextType>({
  preferences: DEFAULT_PREFERENCES,
  updatePreferences: async () => {},
});

export function PreferencesProvider({ children }: { children: React.ReactNode }) {
  const { profile, user, refreshProfile } = useAuth();

  const preferences: UserPreferences = {
    dietary: (profile?.dietary_preferences as UserPreferences['dietary']) ?? DEFAULT_PREFERENCES.dietary,
    allergies: profile?.allergies ?? DEFAULT_PREFERENCES.allergies,
    cuisines: profile?.preferred_cuisines ?? DEFAULT_PREFERENCES.cuisines,
    skillLevel: (profile?.skill_level as UserPreferences['skillLevel']) ?? DEFAULT_PREFERENCES.skillLevel,
    householdSize: profile?.household_size ?? DEFAULT_PREFERENCES.householdSize,
    preferredLanguage: (profile?.preferred_language as 'fr' | 'en') ?? DEFAULT_PREFERENCES.preferredLanguage,
  };

  const updatePreferences = useCallback(async (updates: Partial<UserPreferences>) => {
    if (!user?.id) return;
    const profileUpdates: Record<string, unknown> = {};
    if (updates.dietary) profileUpdates.dietary_preferences = updates.dietary;
    if (updates.allergies) profileUpdates.allergies = updates.allergies;
    if (updates.cuisines) profileUpdates.preferred_cuisines = updates.cuisines;
    if (updates.skillLevel) profileUpdates.skill_level = updates.skillLevel;
    if (updates.householdSize !== undefined) profileUpdates.household_size = updates.householdSize;
    if (updates.preferredLanguage) profileUpdates.preferred_language = updates.preferredLanguage;
    await updateProfile(user.id, profileUpdates as Parameters<typeof updateProfile>[1]);
    await refreshProfile();
  }, [user?.id, refreshProfile]);

  return (
    <PreferencesContext.Provider value={{ preferences, updatePreferences }}>
      {children}
    </PreferencesContext.Provider>
  );
}

export const usePreferences = () => useContext(PreferencesContext);
