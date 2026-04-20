import React, { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { useColors } from '../../theme/useColors';
import { radius, typography, shadows } from '../../theme';
import { haptic } from '../../utils/haptics';

export type ToastTone = 'success' | 'error' | 'info' | 'warning';

type Toast = {
  id: number;
  message: string;
  tone: ToastTone;
  duration: number;
};

type ShowOpts = { tone?: ToastTone; duration?: number; hapticOff?: boolean };

interface ToastContextType {
  show: (message: string, opts?: ShowOpts) => void;
  success: (message: string, opts?: Omit<ShowOpts, 'tone'>) => void;
  error: (message: string, opts?: Omit<ShowOpts, 'tone'>) => void;
  warning: (message: string, opts?: Omit<ShowOpts, 'tone'>) => void;
}

const ToastContext = createContext<ToastContextType>({
  show: () => {},
  success: () => {},
  error: () => {},
  warning: () => {},
});

export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const idRef = useRef(0);

  const show = useCallback((message: string, opts: ShowOpts = {}) => {
    const id = ++idRef.current;
    const tone = opts.tone ?? 'info';
    const duration = opts.duration ?? 2500;
    if (!opts.hapticOff) {
      haptic(tone === 'success' ? 'success' : tone === 'error' ? 'error' : tone === 'warning' ? 'warning' : 'light');
    }
    setToasts((prev) => [...prev, { id, message, tone, duration }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, duration);
  }, []);

  const success = useCallback((m: string, o?: Omit<ShowOpts, 'tone'>) => show(m, { ...o, tone: 'success' }), [show]);
  const error = useCallback((m: string, o?: Omit<ShowOpts, 'tone'>) => show(m, { ...o, tone: 'error' }), [show]);
  const warning = useCallback((m: string, o?: Omit<ShowOpts, 'tone'>) => show(m, { ...o, tone: 'warning' }), [show]);

  return (
    <ToastContext.Provider value={{ show, success, error, warning }}>
      {children}
      <View pointerEvents="box-none" style={styles.container}>
        {toasts.map((t) => (
          <ToastItem key={t.id} toast={t} />
        ))}
      </View>
    </ToastContext.Provider>
  );
}

const ToastItem: React.FC<{ toast: Toast }> = ({ toast }) => {
  const colors = useColors();
  const opacity = useRef(new Animated.Value(0)).current;
  const ty = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: true }),
      Animated.spring(ty, { toValue: 0, useNativeDriver: true, speed: 18, bounciness: 8 }),
    ]).start();
    const t = setTimeout(() => {
      Animated.parallel([
        Animated.timing(opacity, { toValue: 0, duration: 220, useNativeDriver: true }),
        Animated.timing(ty, { toValue: 20, duration: 220, useNativeDriver: true }),
      ]).start();
    }, toast.duration - 240);
    return () => clearTimeout(t);
  }, [toast.duration, opacity, ty]);

  const bg =
    toast.tone === 'success' ? colors.accent
    : toast.tone === 'error' ? colors.danger
    : toast.tone === 'warning' ? colors.warning
    : colors.ink;

  const fg = toast.tone === 'warning' ? colors.ink : colors.white;

  return (
    <Animated.View
      style={[
        styles.toast,
        shadows.md,
        { backgroundColor: bg, opacity, transform: [{ translateY: ty }] },
      ]}
      accessibilityLiveRegion="polite"
      accessibilityRole="alert"
    >
      <Text style={[styles.text, { color: fg }]} numberOfLines={3}>
        {toast.message}
      </Text>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 110,
    left: 20,
    right: 20,
    gap: 8,
  },
  toast: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: radius.lg,
  },
  text: { ...typography.bodyBold },
});

export default ToastProvider;
