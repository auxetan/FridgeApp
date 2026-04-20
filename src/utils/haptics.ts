import { Platform, Vibration } from 'react-native';

type HapticKind = 'light' | 'medium' | 'heavy' | 'success' | 'warning' | 'error' | 'selection';

let expoHaptics: typeof import('expo-haptics') | null = null;
try {
  // Optional — fall back to Vibration if not installed at runtime.
  expoHaptics = require('expo-haptics');
} catch {}

export function haptic(kind: HapticKind): void {
  if (Platform.OS === 'web') return;
  if (expoHaptics) {
    const H = expoHaptics;
    switch (kind) {
      case 'light':
      case 'selection':
        H.impactAsync(H.ImpactFeedbackStyle.Light);
        return;
      case 'medium':
        H.impactAsync(H.ImpactFeedbackStyle.Medium);
        return;
      case 'heavy':
        H.impactAsync(H.ImpactFeedbackStyle.Heavy);
        return;
      case 'success':
        H.notificationAsync(H.NotificationFeedbackType.Success);
        return;
      case 'warning':
        H.notificationAsync(H.NotificationFeedbackType.Warning);
        return;
      case 'error':
        H.notificationAsync(H.NotificationFeedbackType.Error);
        return;
    }
  }
  // Vibration fallback (Android-only meaningful; iOS ignores short values).
  const ms = kind === 'heavy' ? 30 : kind === 'medium' ? 20 : 10;
  Vibration.vibrate(ms);
}
