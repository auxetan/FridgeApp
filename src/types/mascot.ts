export type MascotState =
  | 'idle'
  | 'happy'
  | 'curious'
  | 'sad'
  | 'loading'
  | 'celebration';

export type MascotSize = 'small' | 'medium' | 'large';

export interface MascotConfig {
  state: MascotState;
  size: MascotSize;
  showBubble: boolean;
  bubbleText?: string;
  position: 'center' | 'corner-right' | 'corner-left' | 'bottom';
}

export const MASCOT_SIZES: Record<MascotSize, number> = {
  small: 60,
  medium: 100,
  large: 150,
};
