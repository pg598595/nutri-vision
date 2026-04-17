import React, { useEffect, useRef } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { FontAwesome5 } from '@expo/vector-icons';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useColorScheme, AppState } from 'react-native';
import { useStore } from './src/store/useStore';

// Screens
import OnboardingScreen from './src/screens/OnboardingScreen';
import HomeScreen       from './src/screens/HomeScreen';
import CameraScreen     from './src/screens/CameraScreen';
import ProfileScreen    from './src/screens/ProfileScreen';
import ProgressScreen   from './src/screens/ProgressScreen';
import WorkoutScreen    from './src/screens/WorkoutScreen';

const Stack = createNativeStackNavigator();
const Tab   = createBottomTabNavigator();

function HomeTabs() {
  const isDark = useColorScheme() === 'dark';

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ color, size }) => {
          let iconName;
          if      (route.name === 'Dashboard') iconName = 'fire';
          else if (route.name === 'Progress')  iconName = 'chart-line';
          else if (route.name === 'Workouts')  iconName = 'dumbbell';
          else if (route.name === 'Profile')   iconName = 'user';
          return <FontAwesome5 name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor:   '#0CA789',
        tabBarInactiveTintColor: isDark ? '#666' : '#CCCCCC',
        tabBarStyle: {
          backgroundColor: isDark ? '#121212' : '#FFFFFF',
          borderTopWidth:  1,
          borderTopColor:  isDark ? '#222' : '#F0F0F0',
          elevation:       0,
          shadowOpacity:   0,
        },
        headerShown: false,
      })}
    >
      <Tab.Screen name="Dashboard" component={HomeScreen} />
      <Tab.Screen name="Progress"  component={ProgressScreen} />
      <Tab.Screen name="Workouts"  component={WorkoutScreen} />
      <Tab.Screen name="Profile"   component={ProfileScreen} />
    </Tab.Navigator>
  );
}

export default function App() {
  const { profile, checkDayRollover, updateDailyProgress } = useStore();
  const appState = useRef(AppState.currentState);

  useEffect(() => {
    // On cold launch
    checkDayRollover();
    updateDailyProgress();

    // On foreground resume (handles midnight crossing while app was backgrounded)
    const sub = AppState.addEventListener('change', (nextState) => {
      if (appState.current.match(/inactive|background/) && nextState === 'active') {
        checkDayRollover();
        updateDailyProgress();
      }
      appState.current = nextState;
    });

    return () => sub.remove();
  }, []);

  return (
    // ✅ Bug fix #2 — SafeAreaProvider required by react-native-safe-area-context
    <SafeAreaProvider>
      <NavigationContainer>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          {!profile ? (
            <Stack.Screen name="Onboarding" component={OnboardingScreen} />
          ) : (
            <>
              <Stack.Screen name="Root"   component={HomeTabs} />
              <Stack.Screen name="Camera" component={CameraScreen} />
            </>
          )}
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
