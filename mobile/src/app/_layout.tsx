/**
 * Root layout: the outermost "frame" of the app.
 *
 * Expo Router turns files in src/app into screens. This file decides the
 * navigation structure: a Stack (screens slide over each other) holding
 * the tab bar and the creator detail screen, guarded so that anyone
 * without a profile is sent to onboarding first.
 */
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { ProfileProvider, useProfile } from '@/state/profile';
import { colors } from '@/theme/tokens';

// Keep the splash screen up until we've loaded the saved profile.
SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const { ready, me } = useProfile();

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
      <Stack.Protected guard={me !== null}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="creator/[id]" />
      </Stack.Protected>
      <Stack.Protected guard={me === null}>
        <Stack.Screen name="onboarding" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <ProfileProvider>
      <StatusBar style="dark" />
      <RootNavigator />
    </ProfileProvider>
  );
}
