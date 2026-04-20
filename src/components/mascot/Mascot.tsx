import React from 'react';
import { View, StyleSheet } from 'react-native';
import MascotAnimated from './MascotAnimated';
import MascotBubble from './MascotBubble';
import { useMascot } from '../../context/MascotContext';
import { MascotSize } from '../../types/mascot';

interface Props {
  size?: MascotSize;
  showBubble?: boolean;
  bubbleText?: string;
  overrideState?: import('../../types/mascot').MascotState;
}

export default function Mascot({ size = 'medium', showBubble = true, bubbleText, overrideState }: Props) {
  const { state, bubbleText: ctxBubble } = useMascot();
  const effectiveState = overrideState ?? state;
  const effectiveBubble = bubbleText ?? ctxBubble;

  return (
    <View style={styles.container}>
      {showBubble && effectiveBubble ? (
        <MascotBubble text={effectiveBubble} visible={!!effectiveBubble} />
      ) : null}
      <MascotAnimated state={effectiveState} size={size} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
});
