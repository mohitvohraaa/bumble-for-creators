/**
 * First screen when signed out: one colour, one line, two buttons, nothing
 * to type. Two photos lean together into the V of the logo.
 */
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { googleSignInAvailable, SignInCancelled } from '@/api/google';
import { errorMessage } from '@/api/messages';
import { useSession } from '@/state/session';
import { Button, colors, Logo, Screen, space, Text, VeePhotos } from '@/ui';

/** Everything on this screen except the photos, so they shrink on small phones. */
const REST_HEIGHT = 432;

export function WelcomeScreen({ onPhone }: { onPhone: () => void }) {
  const { signInWithGoogle } = useSession();
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const google = async () => {
    setBusy(true);
    setError(null);
    try {
      await signInWithGoogle(); // on success the router moves on by itself
    } catch (err) {
      if (!(err instanceof SignInCancelled)) setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <Screen green edges={['top', 'bottom']} style={{ overflow: 'hidden' }}>
      <StatusBar style="light" />
      <View style={{ alignItems: 'center', paddingTop: 20 }}>
        <Logo onGreen />
      </View>

      <View style={{ flex: 1, justifyContent: 'flex-end', marginTop: 20, marginBottom: 34 }}>
        {/* Free Unsplash photos (unsplash.com/license), kept in the app so they show without internet. */}
        <VeePhotos
          height={Math.max(120, Math.min(340, height - insets.top - insets.bottom - REST_HEIGHT))}
          left={{ name: 'Singer', photo: require('@/assets/images/welcome-left.jpg') }}
          right={{ name: 'Videographer', photo: require('@/assets/images/welcome-right.jpg') }}
        />
      </View>

      <View style={{ paddingHorizontal: space.xl, paddingBottom: space.lg, gap: space.md }}>
        <Text variant="poster" color={colors.onAccent} accessibilityRole="header" style={{ textAlign: 'center', marginBottom: space.md }}>
          Meet someone nearby to create with
        </Text>
        {error && (
          <Text variant="bodyStrong" color={colors.pop} accessibilityLiveRegion="polite" style={{ textAlign: 'center' }}>
            {error}
          </Text>
        )}
        {googleSignInAvailable && <Button label={busy ? 'Opening Google…' : 'Continue with Google'} icon={<GoogleG />} variant="white" disabled={busy} onPress={google} />}
        <Button label="Use phone number" variant={googleSignInAvailable ? 'outline' : 'white'} disabled={busy} onPress={onPhone} />
        <Text variant="caption" color={colors.onAccent} style={{ textAlign: 'center' }}>
          For people 18 and older. Your number and email are never shown to others.
        </Text>
      </View>
    </Screen>
  );
}

/** Google's own mark, in its own colours, as its sign-in rules ask. */
function GoogleG() {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24">
      <Path fill="#4285F4" d="M23 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.2a5.3 5.3 0 0 1-2.3 3.5v2.9h3.7c2.2-2 3.4-5 3.4-8.500z" />
      <Path fill="#34A853" d="M12 23.500c3.100 0 5.700-1 7.600-2.800l-3.700-2.900c-1 .7-2.300 1.100-3.900 1.100-3 0-5.500-2-6.400-4.800H1.800v3A11.500 11.500 0 0 0 12 23.500z" />
      <Path fill="#FBBC05" d="M5.600 14.100a6.900 6.900 0 0 1 0-4.300v-3H1.800a11.500 11.500 0 0 0 0 10.300z" />
      <Path fill="#EA4335" d="M12 5c1.700 0 3.200.6 4.400 1.700L19.700 3.400A11.500 11.500 0 0 0 1.800 6.800l3.800 3C6.500 7.100 9 5 12 5z" />
    </Svg>
  );
}
