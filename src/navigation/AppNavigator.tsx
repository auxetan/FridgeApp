import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { View, StyleSheet } from 'react-native';

import HomeScreen from '../screens/main/HomeScreen';
import AddIngredientsScreen from '../screens/main/AddIngredientsScreen';
import CameraScreen from '../screens/main/CameraScreen';
import ManualInputScreen from '../screens/main/ManualInputScreen';
import ModeSelectionScreen from '../screens/main/ModeSelectionScreen';
import RecipeGenerationScreen from '../screens/main/RecipeGenerationScreen';
import RecipeDetailScreen from '../screens/main/RecipeDetailScreen';
import ShoppingListScreen from '../screens/main/ShoppingListScreen';
import FavoritesScreen from '../screens/main/FavoritesScreen';
import HistoryScreen from '../screens/main/HistoryScreen';
import SettingsScreen from '../screens/main/SettingsScreen';
import OnboardingScreen from '../screens/main/OnboardingScreen';

import { Colors } from '../styles/colors';
import { Typography } from '../styles/typography';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

// Main flow stack (shared across tabs)
function MainStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Tabs" component={Tabs} />
      <Stack.Screen name="Onboarding" component={OnboardingScreen} />
      <Stack.Screen name="AddIngredients" component={AddIngredientsScreen} />
      <Stack.Screen name="Camera" component={CameraScreen} />
      <Stack.Screen name="ManualInput" component={ManualInputScreen} />
      <Stack.Screen name="ModeSelection" component={ModeSelectionScreen as React.ComponentType<any>} />
      <Stack.Screen name="RecipeGeneration" component={RecipeGenerationScreen as React.ComponentType<any>} />
      <Stack.Screen name="RecipeDetail" component={RecipeDetailScreen as React.ComponentType<any>} />
      <Stack.Screen name="ShoppingList" component={ShoppingListScreen as React.ComponentType<any>} />
    </Stack.Navigator>
  );
}

function GenerateButton({ focused }: { focused: boolean }) {
  return (
    <View style={styles.generateBtn}>
      <Ionicons
        name={focused ? 'add-circle' : 'add-circle-outline'}
        size={32}
        color={Colors.white}
      />
    </View>
  );
}

function Tabs() {
  const { t } = useTranslation();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.textTertiary,
        tabBarLabelStyle: { ...Typography.label, fontSize: 10, marginBottom: 2 },
        tabBarIcon: ({ color, size, focused }) => {
          const icons: Record<string, { active: string; inactive: string }> = {
            Home: { active: 'home', inactive: 'home-outline' },
            Favorites: { active: 'heart', inactive: 'heart-outline' },
            Generate: { active: 'add-circle', inactive: 'add-circle-outline' },
            History: { active: 'time', inactive: 'time-outline' },
            Settings: { active: 'settings', inactive: 'settings-outline' },
          };
          const icon = icons[route.name];
          if (route.name === 'Generate') {
            return <GenerateButton focused={focused} />;
          }
          return (
            <Ionicons
              name={(focused ? icon?.active : icon?.inactive) as never ?? 'ellipse'}
              size={size}
              color={color}
            />
          );
        },
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} options={{ tabBarLabel: t('nav.home') }} />
      <Tab.Screen name="Favorites" component={FavoritesScreen} options={{ tabBarLabel: t('nav.favorites') }} />
      <Tab.Screen
        name="Generate"
        component={AddIngredientsScreen}
        options={{
          tabBarLabel: t('nav.generate'),
          tabBarItemStyle: styles.generateTabItem,
        }}
      />
      <Tab.Screen name="History" component={HistoryScreen} options={{ tabBarLabel: t('nav.history') }} />
      <Tab.Screen name="Settings" component={SettingsScreen} options={{ tabBarLabel: t('nav.settings') }} />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  return <MainStack />;
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: Colors.white,
    borderTopColor: Colors.borderLight,
    borderTopWidth: 1,
    height: 84,
    paddingBottom: 20,
    paddingTop: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 8,
  },
  generateBtn: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 6,
  },
  generateTabItem: {
    marginTop: -16,
  },
});
