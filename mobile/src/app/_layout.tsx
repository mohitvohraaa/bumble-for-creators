/**
 * Root layout: the outermost "frame" of the app.
 *
 * Expo Router turns files in src/app into screens. Route files stay thin:
 * they only import a screen from src/features. This file sets up the app
 * state (session, profile, activity, discover), gestures, and the navigation
 * structure. Guards send you to sign-in when signed out, to onboarding when
 * signed in without a profile, and to the tabs otherwise.
 */
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { errorMessage } from '@/api/messages';
import { ActivityProvider, useActivity } from '@/state/activity';
import { DiscoverProvider } from '@/state/discover';
import { ProfileProvider, useProfile } from '@/state/profile';
import { SessionProvider, useSession } from '@/state/session';
import { Button, colors, EmptyState, Screen } from '@/ui';

// Keep the splash screen up until the fonts and saved data have loaded.
SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const session = useSession();
  const profile = useProfile();
  const activity = useActivity();
  const [fontsLoaded, fontError] = useFonts({
    // Anek with fixed line heights (assets/fonts/fix-metrics.py), or iPhones cut the tops off text.
    AnekDevanagari_400Regular: require('../../assets/fonts/AnekDevanagari_400Regular.ttf'),
    AnekDevanagari_500Medium: require('../../assets/fonts/AnekDevanagari_500Medium.ttf'),
    AnekDevanagari_600SemiBold: require('../../assets/fonts/AnekDevanagari_600SemiBold.ttf'),
    AnekDevanagari_700Bold: require('../../assets/fonts/AnekDevanagari_700Bold.ttf'),
    AnekGujarati_700Bold: require('../../assets/fonts/AnekGujarati_700Bold.ttf'),
  });
  // A font that fails to load is no reason to keep people out: the phone's own font takes over.
  const ready = (fontsLoaded || fontError !== null) && session.status !== 'loading' && profile.ready && activity.ready;
  const signedIn = session.status === 'signedIn';

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  if (signedIn && profile.loadError) {
    return (
      <Screen edges={['top', 'bottom']}>
        <EmptyState icon="refresh" title="Couldn’t load your profile" body={errorMessage(profile.loadError)} action={<Button label="Try again" onPress={profile.retry} />} />
      </Screen>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg }, animation: 'default' }}>
      <Stack.Protected guard={signedIn && profile.me !== null}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="creator/[id]" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="chat/[id]" options={{ animation: 'slide_from_right' }} />
      </Stack.Protected>
      <Stack.Protected guard={signedIn && profile.me === null}>
        <Stack.Screen name="onboarding" />
      </Stack.Protected>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="sign-in" />
      </Stack.Protected>
      {/* Android hands the Google redirect to the router too; this screen just steps back. */}
      <Stack.Screen name="auth/callback" options={{ animation: 'none' }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.bg }}>
      <SessionProvider>
        <ProfileProvider>
          <ActivityProvider>
            <DiscoverProvider>
              <StatusBar style="dark" />
              <RootNavigator />
            </DiscoverProvider>
          </ActivityProvider>
        </ProfileProvider>
      </SessionProvider>
    </GestureHandlerRootView>
  );
}
