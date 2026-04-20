import React, { useState, useRef, useEffect } from 'react';
import {
  StyleSheet, View, Animated, Easing, Modal,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import './src/utils/alert';
import './src/i18n/config';
import { AppProvider, useApp } from './src/context/AppContext';
import { ToastProvider } from './src/components/ui/Toast';

import OnboardingScreen from './src/screens/auth/OnboardingScreen';
import LoginScreen from './src/screens/auth/LoginScreen';
import SignUpScreen from './src/screens/auth/SignUpScreen';

import HomeScreen from './src/screens/main/HomeScreen';
import FridgeScreen from './src/screens/main/FridgeScreen';
import RecipesScreen from './src/screens/main/RecipesScreen';
import ProfileScreen from './src/screens/main/ProfileScreen';
import AddIngredientScreen from './src/screens/main/AddIngredientScreen';

import TabBar, { TabKey } from './src/components/ui/TabBar';
import { useColors } from './src/theme/useColors';

type AuthView = 'onboarding' | 'login' | 'signup';
type ScreenProps = {
  onNavigate: (tab: TabKey) => void;
  onOpenAdd: (openCamera?: boolean) => void;
};

const SCREENS: Record<TabKey, React.ComponentType<ScreenProps>> = {
  home: HomeScreen,
  fridge: FridgeScreen,
  recipes: RecipesScreen,
  profile: ProfileScreen,
};

function AppInner() {
  const { loading, hasOnboarded, user, setOnboarded } = useApp();
  const colors = useColors();
  const isDark = user?.darkMode ?? false;

  const [tab, setTab] = useState<TabKey>('home');
  const [current, setCurrent] = useState<TabKey>('home');
  const [authView, setAuthView] = useState<AuthView>('onboarding');
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [addOpenCamera, setAddOpenCamera] = useState(false);

  const fade = useRef(new Animated.Value(1)).current;
  const slide = useRef(new Animated.Value(0)).current;

  // Tab transition animation
  useEffect(() => {
    if (tab === current) return;
    Animated.parallel([
      Animated.timing(fade, { toValue: 0, duration: 120, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(slide, { toValue: -10, duration: 120, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start(() => {
      setCurrent(tab);
      slide.setValue(10);
      Animated.parallel([
        Animated.timing(fade, { toValue: 1, duration: 200, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.timing(slide, { toValue: 0, duration: 200, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      ]).start();
    });
  }, [tab]);

  const openAdd = (openCamera = false) => {
    setAddOpenCamera(openCamera);
    setAddModalVisible(true);
  };

  if (loading) return null;

  // ── Auth flow ──
  if (!hasOnboarded) {
    return (
      <OnboardingScreen
        onFinish={async () => {
          await setOnboarded();
          setAuthView('login');
        }}
      />
    );
  }

  if (!user) {
    if (authView === 'login') {
      return (
        <LoginScreen
          onBack={() => setAuthView('onboarding')}
          onGoToSignUp={() => setAuthView('signup')}
        />
      );
    }
    return (
      <SignUpScreen
        onBack={() => setAuthView('login')}
        onGoToLogin={() => setAuthView('login')}
      />
    );
  }

  // ── Main app ──
  const Screen = SCREENS[current];

  return (
    <SafeAreaView
      key={`${user.language}-${user.darkMode ? 'd' : 'l'}`}
      style={[styles.root, { backgroundColor: colors.snow }]}
      edges={['top']}
    >
      <Animated.View
        style={[styles.screen, { opacity: fade, transform: [{ translateY: slide }] }]}
      >
        <Screen onNavigate={setTab} onOpenAdd={openAdd} />
      </Animated.View>

      <TabBar
        active={tab}
        onChange={setTab}
        onCenterPress={() => openAdd(true)}
      />

      {/* Add Ingredient Modal */}
      <Modal
        visible={addModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setAddModalVisible(false)}
      >
        <AddIngredientScreen
          onClose={() => setAddModalVisible(false)}
          autoOpenCamera={addOpenCamera}
        />
      </Modal>
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="auto" />
      <AppProvider>
        <ToastProvider>
          <AppInner />
        </ToastProvider>
      </AppProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  screen: { flex: 1 },
});
