/**
 * Android delivers the Google sign-in redirect (…/auth/callback?code=…) as a
 * deep link too. The sign-in screen already handles the code through
 * expo-web-browser, so this route only steps back to it, keeping its state.
 */
import { router } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator } from 'react-native';

import { colors, Screen } from '@/ui';

export default function AuthCallback() {
  useEffect(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }, []);
  return (
    <Screen edges={['top', 'bottom']} style={{ justifyContent: 'center', alignItems: 'center' }}>
      <ActivityIndicator color={colors.accent} />
    </Screen>
  );
}
