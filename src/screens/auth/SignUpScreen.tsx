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
import { colors, radius, typography, shadows } from '../../theme';
import Button from '../../components/ui/Button';
import ChefFridge from '../../components/mascot/ChefFridge';
import { ChevronLeftIcon } from '../../components/icons';
import { useApp } from '../../context/AppContext';

type Props = {
  onBack: () => void;
  onGoToLogin: () => void;
};

export default function SignUpScreen({ onBack, onGoToLogin }: Props) {
  const { signup } = useApp();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const e: Record<string, string> = {};
    if (name.trim().length < 2) e.name = 'Minimum 2 caractères';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = 'Email invalide';
    if (password.length < 8) e.password = 'Minimum 8 caractères';
    if (password !== confirm) e.confirm = 'Les mots de passe ne correspondent pas';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSignUp = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      await signup(name.trim(), email, password);
    } catch (err: any) {
      Alert.alert('Erreur', err.message || 'Inscription échouée');
    } finally {
      setLoading(false);
    }
  };

  // Password strength
  const strength = password.length >= 8
    ? (password.match(/[A-Z]/) && password.match(/[0-9]/) ? 3 : 2)
    : password.length >= 4 ? 1 : 0;
  const strengthLabel = ['', 'Faible', 'Moyen', 'Fort'][strength];
  const strengthColor = ['', colors.danger, colors.warning, colors.accent][strength];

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
          <Pressable onPress={onBack} style={styles.backBtn}>
            <ChevronLeftIcon size={24} color={colors.ink} strokeWidth={2.6} />
          </Pressable>

          <View style={styles.mascotRow}>
            <ChefFridge size={100} />
          </View>

          <Text style={styles.title}>Crée ton compte</Text>
          <Text style={styles.subtitle}>Et commence à cuisiner intelligemment.</Text>

          <View style={styles.form}>
            <Field
              label="Prénom"
              placeholder="Auguste"
              value={name}
              onChange={(t) => { setName(t); setErrors((e) => ({ ...e, name: '' })); }}
              error={errors.name}
            />
            <Field
              label="Email"
              placeholder="ton@email.com"
              value={email}
              onChange={(t) => { setEmail(t); setErrors((e) => ({ ...e, email: '' })); }}
              error={errors.email}
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <View>
              <Field
                label="Mot de passe"
                placeholder="••••••••"
                value={password}
                onChange={(t) => { setPassword(t); setErrors((e) => ({ ...e, password: '' })); }}
                error={errors.password}
                secure
              />
              {password.length > 0 && (
                <View style={styles.strengthRow}>
                  <View style={styles.strengthBars}>
                    {[1, 2, 3].map((s) => (
                      <View
                        key={s}
                        style={[
                          styles.strengthBar,
                          { backgroundColor: s <= strength ? strengthColor : colors.cloud },
                        ]}
                      />
                    ))}
                  </View>
                  <Text style={[styles.strengthLabel, { color: strengthColor }]}>
                    {strengthLabel}
                  </Text>
                </View>
              )}
            </View>
            <Field
              label="Confirmer"
              placeholder="••••••••"
              value={confirm}
              onChange={(t) => { setConfirm(t); setErrors((e) => ({ ...e, confirm: '' })); }}
              error={errors.confirm}
              secure
            />

            <Button
              label={loading ? '' : 'Créer mon compte'}
              size="lg"
              onPress={handleSignUp}
              icon={loading ? <ActivityIndicator color={colors.white} /> : undefined}
            />
          </View>

          <View style={styles.footer}>
            <Text style={styles.footerText}>Déjà un compte ? </Text>
            <Pressable onPress={onGoToLogin}>
              <Text style={styles.footerLink}>Se connecter</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const Field: React.FC<{
  label: string;
  placeholder: string;
  value: string;
  onChange: (t: string) => void;
  error?: string;
  secure?: boolean;
  keyboardType?: 'default' | 'email-address';
  autoCapitalize?: 'none' | 'sentences';
}> = ({ label, placeholder, value, onChange, error, secure, keyboardType, autoCapitalize }) => (
  <View>
    <Text style={styles.label}>{label}</Text>
    <TextInput
      style={[styles.input, error ? styles.inputError : null]}
      placeholder={placeholder}
      placeholderTextColor={colors.mist}
      value={value}
      onChangeText={onChange}
      secureTextEntry={secure}
      keyboardType={keyboardType}
      autoCapitalize={autoCapitalize}
      autoCorrect={false}
    />
    {error ? <Text style={styles.error}>{error}</Text> : null}
  </View>
);

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.snow },
  scroll: { flexGrow: 1, padding: 24, gap: 12 },
  backBtn: {
    width: 44, height: 44, borderRadius: 14,
    backgroundColor: colors.paper, alignItems: 'center',
    justifyContent: 'center',
  },
  mascotRow: { alignItems: 'center', marginTop: 4 },
  title: { ...typography.h1, color: colors.ink, textAlign: 'center' },
  subtitle: { ...typography.body, color: colors.slate, textAlign: 'center', marginTop: -4 },
  form: { gap: 14, marginTop: 4 },
  label: { ...typography.caption, color: colors.graphite, marginBottom: 6 },
  input: {
    backgroundColor: colors.white, borderRadius: radius.lg,
    paddingHorizontal: 16, paddingVertical: 14,
    ...typography.body, color: colors.ink,
    borderWidth: 2, borderColor: colors.paper,
    ...shadows.sm,
  },
  inputError: { borderColor: colors.danger },
  error: { ...typography.caption, color: colors.danger, marginTop: 4 },
  strengthRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  strengthBars: { flexDirection: 'row', gap: 4, flex: 1 },
  strengthBar: { flex: 1, height: 4, borderRadius: 2 },
  strengthLabel: { ...typography.caption, fontWeight: '700', minWidth: 40 },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 12 },
  footerText: { ...typography.body, color: colors.slate },
  footerLink: { ...typography.bodyBold, color: colors.primary },
});
