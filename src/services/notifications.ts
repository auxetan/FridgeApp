import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Ingredient } from '../context/AppContext';
import type * as ExpoNotifications from 'expo-notifications';

type NotifModule = typeof ExpoNotifications;
let Notifications: NotifModule | null = null;
try {
  Notifications = require('expo-notifications');
} catch {}

const STORAGE_KEY = '@fridgeapp:notifIds'; // map of ingredient.id -> notification id
const PERM_KEY = '@fridgeapp:notifPerm';   // 'granted' | 'denied'

type NotifMap = Record<string, string[]>; // ingredient id → [notification ids]

// Default handler: show alert even when foregrounded.
function configureHandler(): void {
  if (!Notifications) return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
    }),
  });
}

configureHandler();

async function readMap(): Promise<NotifMap> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as NotifMap) : {};
  } catch {
    return {};
  }
}

async function writeMap(map: NotifMap): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(map));
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (!Notifications || Platform.OS === 'web') return false;
  try {
    const { status: existing } = await Notifications.getPermissionsAsync();
    let status = existing;
    if (status !== 'granted') {
      const res = await Notifications.requestPermissionsAsync();
      status = res.status;
    }
    await AsyncStorage.setItem(PERM_KEY, status);
    return status === 'granted';
  } catch (err) {
    console.warn('[notifications] perm request failed:', err);
    return false;
  }
}

export async function scheduleExpiryNotifications(ing: Ingredient): Promise<void> {
  if (!Notifications || Platform.OS === 'web') return;
  if (ing.expiresIn < 0) return;

  // Only schedule if permission granted.
  const perm = await AsyncStorage.getItem(PERM_KEY);
  if (perm !== 'granted') return;

  try {
    const map = await readMap();

    // Clean previous notifs for this id (e.g. on updateIngredient).
    const prev = map[ing.id] ?? [];
    for (const n of prev) {
      try { await Notifications.cancelScheduledNotificationAsync(n); } catch {}
    }

    const now = Date.now();
    const expiresAt = now + ing.expiresIn * 86400000;
    const next: string[] = [];

    // Notify 1 day before and on expiry morning (9 AM local).
    const schedules: { label: string; triggerAt: number }[] = [
      { label: 'expiresTomorrow', triggerAt: expiresAt - 86400000 },
      { label: 'expiresToday', triggerAt: expiresAt },
    ];

    for (const s of schedules) {
      // Round to 9 AM on that day.
      const d = new Date(s.triggerAt);
      d.setHours(9, 0, 0, 0);
      if (d.getTime() <= now + 60000) continue; // skip past / imminent

      const title =
        s.label === 'expiresTomorrow'
          ? `Bientôt périmé — ${ing.name}`
          : `${ing.name} expire aujourd'hui`;
      const body =
        s.label === 'expiresTomorrow'
          ? `${ing.qty || ''} · pense à le cuisiner vite`.trim()
          : 'Cuisine-le ou ajoute-le à une recette anti-gaspi';

      const id = await Notifications.scheduleNotificationAsync({
        content: { title, body, data: { ingredientId: ing.id } },
        trigger: {
          type: 'date' as ExpoNotifications.SchedulableTriggerInputTypes.DATE,
          date: d,
        },
      });
      next.push(id);
    }

    map[ing.id] = next;
    await writeMap(map);
  } catch (err) {
    console.warn('[notifications] schedule failed:', err);
  }
}

export async function cancelIngredientNotifications(ingredientId: string): Promise<void> {
  if (!Notifications) return;
  try {
    const map = await readMap();
    const ids = map[ingredientId];
    if (!ids || ids.length === 0) return;
    for (const n of ids) {
      try { await Notifications.cancelScheduledNotificationAsync(n); } catch {}
    }
    delete map[ingredientId];
    await writeMap(map);
  } catch (err) {
    console.warn('[notifications] cancel failed:', err);
  }
}

export async function cancelAllNotifications(): Promise<void> {
  if (!Notifications) return;
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    await AsyncStorage.removeItem(STORAGE_KEY);
  } catch (err) {
    console.warn('[notifications] cancel-all failed:', err);
  }
}

export async function rescheduleAll(ingredients: Ingredient[]): Promise<void> {
  if (!Notifications) return;
  await cancelAllNotifications();
  for (const ing of ingredients) {
    await scheduleExpiryNotifications(ing);
  }
}
