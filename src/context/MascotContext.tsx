import React, { createContext, useContext, useState, useCallback } from 'react';
import { MascotState } from '../types/mascot';

interface MascotContextType {
  state: MascotState;
  bubbleText: string | null;
  setState: (state: MascotState, bubble?: string, durationMs?: number) => void;
  clearBubble: () => void;
}

const MascotContext = createContext<MascotContextType>({
  state: 'idle',
  bubbleText: null,
  setState: () => {},
  clearBubble: () => {},
});

export function MascotProvider({ children }: { children: React.ReactNode }) {
  const [state, setStateRaw] = useState<MascotState>('idle');
  const [bubbleText, setBubbleText] = useState<string | null>(null);
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const setState = useCallback((newState: MascotState, bubble?: string, durationMs?: number) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setStateRaw(newState);
    setBubbleText(bubble ?? null);
    if (durationMs) {
      timerRef.current = setTimeout(() => {
        setStateRaw('idle');
        setBubbleText(null);
      }, durationMs);
    }
  }, []);

  const clearBubble = useCallback(() => setBubbleText(null), []);

  return (
    <MascotContext.Provider value={{ state, bubbleText, setState, clearBubble }}>
      {children}
    </MascotContext.Provider>
  );
}

export const useMascot = () => useContext(MascotContext);
