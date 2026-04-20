import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, radius, typography, shadows, spacing } from '../../theme';
import Button from '../../components/ui/Button';
import ChefFridge from '../../components/mascot/ChefFridge';
import { ChevronLeftIcon } from '../../components/icons';
import { useApp } from '../../context/AppContext';

type Props = {
  onBack: () => void;
  onGoToSignUp: () => void;
};

export default function LoginScreen({ onBack, onGoToSignUp }: Props) {
  const { login } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

  const validate = () => {
    const e: typeof errors = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = 'Email invalide';
    if (password.length < 8) e.password = 'Minimum 8 caractères';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleLogin = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      await login(email, password);
    } catch (err: any) {
      Alert.alert('Erreur', err.message || 'Connexion échouée');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Back */}
          <Pressable onPress={onBack} style={styles.backBtn}>
            <ChevronLeftIcon size={24} color={colors.ink} strokeWidth={2.6} />
          </Pressable>

          {/* Mascot */}
          <View style={styles.mascotRow}>
            <ChefFridge size={120} />
          </View>

          <Text style={styles.title}>Bon retour !</Text>
          <Text style={styles.subtitle}>Connecte-toi pour retrouver ton frigo.</Text>

          {/* Form */}
          <View style={styles.form}>
            <View>
              <Text style={styles.label}>Email</Text>
              <TextInput
                style={[styles.input, errors.email && styles.inputError]}
                placeholder="ton@email.com"
                placeholderTextColor={colors.mist}
                value={email}
                onChangeText={(t) => { setEmail(t); setErrors((e) => ({ ...e, email: undefined })); }}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />
              {errors.email && <Text style={styles.error}>{errors.email}</Text>}
            </View>

            <View>
              <Text style={styles.label}>Mot de passe</Text>
              <TextInput
                style={[styles.input, errors.password && styles.inputError]}
                placeholder="••••••••"
                placeholderTextColor={colors.mist}
                value={password}
                onChangeText={(t) => { setPassword(t); setErrors((e) => ({ ...e, password: undefined })); }}
                secureTextEntry
              />
              {errors.password && <Text style={styles.error}>{errors.password}</Text>}
            </View>

            <Button
              label={loading ? '' : 'Se connecter'}
              size="lg"
              onPress={handleLogin}
              icon={loading ? <ActivityIndicator color={colors.white} /> : undefined}
            />
          </View>

          {/* Footer */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>Pas encore de compte ? </Text>
            <Pressable onPress={onGoToSignUp}>
              <Text style={styles.footerLink}>Créer un compte</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.snow },
  scroll: { flexGrow: 1, padding: 24, gap: 16 },
  backBtn: {
    width: 44, height: 44, borderRadius: 14,
    backgroundColor: colors.paper, alignItems: 'center',
    justifyContent: 'center',
  },
  mascotRow: { alignItems: 'center', marginTop: 8 },
  title: { ...typography.h1, color: colors.ink, textAlign: 'center' },
  subtitle: { ...typography.body, color: colors.slate, textAlign: 'center', marginTop: -4 },
  form: { gap: 16, marginTop: 8 },
  label: { ...typography.caption, color: colors.graphite, marginBottom: 6 },
  input: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    paddingHorizontal: 16,
    paddingVertical: 14,
    ...typography.body,
    color: colors.ink,
    borderWidth: 2,
    borderColor: colors.paper,
    ...shadows.sm,
  },
  inputError: { borderColor: colors.danger },
  error: { ...typography.caption, color: colors.danger, marginTop: 4 },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 16 },
  footerText: { ...typography.body, color: colors.slate },
  footerLink: { ...typography.bodyBold, color: colors.primary },
});
