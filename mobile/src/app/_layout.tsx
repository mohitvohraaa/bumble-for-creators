/**
 * Root layout: the outermost "frame" of the app.
 *
 * Expo Router turns files in src/app into screens. Route files stay thin:
 * they only import a screen from src/features. This file sets up the app
 * state (profile, activity), gestures, and the navigation structure: a
 * Stack holding the tabs, profiles and chats, guarded so anyone without a
 * profile goes to onboarding first.
 */
import { Syne_600SemiBold, Syne_700Bold, Syne_800ExtraBold, useFonts } from '@expo-google-fonts/syne';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { ActivityProvider, useActivity } from '@/state/activity';
import { ProfileProvider, useProfile } from '@/state/profile';
import { colors } from '@/ui';

// Keep the splash screen up until saved data has loaded.
SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const profile = useProfile();
  const activity = useActivity();
  // Display font (see src/ui/theme.ts). If it fails to load, the system font is used.
  const [fontsLoaded, fontError] = useFonts({ Syne_600SemiBold, Syne_700Bold, Syne_800ExtraBold });
  const ready = profile.ready && activity.ready && (fontsLoaded || fontError !== null);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg }, animation: 'fade_from_bottom' }}>
      <Stack.Protected guard={profile.me !== null}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="creator/[id]" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="chat/[id]" options={{ animation: 'slide_from_right' }} />
      </Stack.Protected>
      <Stack.Protected guard={profile.me === null}>
        <Stack.Screen name="onboarding" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.bg }}>
      <ProfileProvider>
        <ActivityProvider>
          <StatusBar style="light" />
          <RootNavigator />
        </ActivityProvider>
      </ProfileProvider>
    </GestureHandlerRootView>
  );
}
