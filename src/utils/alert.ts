import { Alert, Platform, AlertButton } from 'react-native';

// On web, Alert.alert is a no-op (or throws in some setups). Replace it with
// a window.confirm/alert-backed implementation so existing call sites work.
if (Platform.OS === 'web') {
  (Alert as unknown as { alert: (t: string, m?: string, b?: AlertButton[]) => void }).alert = (
    title: string,
    message?: string,
    buttons?: AlertButton[]
  ) => {
    const text = message ? `${title}\n\n${message}` : title;
    const hasCancel = buttons?.some((b) => b.style === 'cancel');
    const confirmBtn = buttons?.find((b) => b.style !== 'cancel');
    const cancelBtn = buttons?.find((b) => b.style === 'cancel');

    if (hasCancel && confirmBtn) {
      const ok = typeof window !== 'undefined' && window.confirm(text);
      if (ok) confirmBtn.onPress?.();
      else cancelBtn?.onPress?.();
      return;
    }

    if (typeof window !== 'undefined') window.alert(text);
    confirmBtn?.onPress?.();
  };
}

export {};
