import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Modal, TextInput, Pressable } from 'react-native';
import { useColors } from '../../theme/useColors';
import { radius, typography, shadows } from '../../theme';
import Button from './Button';
import { haptic } from '../../utils/haptics';

type Props = {
  visible: boolean;
  title: string;
  message: string;
  confirmWord?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
};

export default function DangerConfirm({
  visible,
  title,
  message,
  confirmWord,
  confirmLabel = 'Confirmer',
  cancelLabel = 'Annuler',
  onConfirm,
  onCancel,
}: Props) {
  const colors = useColors();
  const [typed, setTyped] = useState('');

  useEffect(() => {
    if (!visible) setTyped('');
    else haptic('warning');
  }, [visible]);

  const canConfirm = !confirmWord || typed.trim().toUpperCase() === confirmWord.toUpperCase();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.overlay}>
        <View style={[styles.sheet, shadows.lg, { backgroundColor: colors.white }]}>
          <View style={[styles.iconWrap, { backgroundColor: colors.dangerLight }]}>
            <Text style={{ fontSize: 28 }}>⚠️</Text>
          </View>
          <Text style={[styles.title, { color: colors.ink }]}>{title}</Text>
          <Text style={[styles.message, { color: colors.slate }]}>{message}</Text>

          {confirmWord ? (
            <>
              <Text style={[styles.hint, { color: colors.slate }]}>
                Tape <Text style={{ color: colors.danger, fontWeight: '900' }}>{confirmWord}</Text> pour confirmer
              </Text>
              <TextInput
                value={typed}
                onChangeText={setTyped}
                autoCapitalize="characters"
                autoCorrect={false}
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.paper,
                    color: colors.ink,
                    borderColor: canConfirm ? colors.danger : colors.cloud,
                  },
                ]}
                placeholder={confirmWord}
                placeholderTextColor={colors.mist}
              />
            </>
          ) : null}

          <View style={{ gap: 10, marginTop: 16 }}>
            <Pressable
              onPress={canConfirm ? () => { haptic('error'); onConfirm(); } : undefined}
              disabled={!canConfirm}
              style={({ pressed }) => [
                styles.confirmBtn,
                {
                  backgroundColor: canConfirm ? colors.danger : colors.cloud,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <Text style={{ ...typography.bodyBold, color: colors.white }}>{confirmLabel}</Text>
            </Pressable>
            <Button label={cancelLabel} variant="ghost" onPress={onCancel} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(13,13,18,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  sheet: {
    width: '100%',
    maxWidth: 400,
    borderRadius: radius.xl,
    padding: 24,
    alignItems: 'center',
  },
  iconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  title: { ...typography.h2, textAlign: 'center' },
  message: { ...typography.body, textAlign: 'center', marginTop: 6 },
  hint: { ...typography.caption, marginTop: 16, textAlign: 'center' },
  input: {
    width: '100%',
    borderWidth: 2,
    borderRadius: radius.md,
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginTop: 8,
    fontWeight: '800',
    fontSize: 16,
    letterSpacing: 2,
    textAlign: 'center',
  },
  confirmBtn: {
    paddingVertical: 14,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
