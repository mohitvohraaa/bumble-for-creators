/**
 * Sign in: Google, or phone number → 6-digit code. Same screen for new and returning
 * creators; afterwards the router opens onboarding or the tabs.
 * The 18+ confirmation sits here and gates both methods, so nobody under 18
 * creates an account (ADR-005).
 */
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';

import { googleSignInAvailable, SignInCancelled } from '@/api/google';
import { errorMessage } from '@/api/messages';
import { useSession } from '@/state/session';
import { Button, colors, Icon, IconButton, radius, Screen, space, Text, TextField } from '@/ui';

const digitsOnly = (s: string) => s.replace(/\D/g, '');
const pretty = (ten: string) => `+91 ${ten.slice(0, 5)} ${ten.slice(5)}`;

export function SignInScreen() {
  const [phone, setPhone] = useState<string | null>(null);
  return phone ? <CodeStep phone={phone} onBack={() => setPhone(null)} /> : <PhoneStep onSent={setPhone} />;
}

function PhoneStep({ onSent }: { onSent: (phone: string) => void }) {
  const { requestCode, signInWithGoogle } = useSession();
  const [number, setNumber] = useState('');
  const [adult, setAdult] = useState(false);
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ten = digitsOnly(number).replace(/^(91|0)(?=\d{10}$)/, '');
  const valid = /^[6-9]\d{9}$/.test(ten);

  const send = async () => {
    setBusy(true);
    setError(null);
    try {
      await requestCode(ten);
      onSent(ten);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const google = async () => {
    setGoogleBusy(true);
    setError(null);
    try {
      await signInWithGoogle(); // on success the router moves on by itself
    } catch (err) {
      if (!(err instanceof SignInCancelled)) setError(errorMessage(err));
      setGoogleBusy(false);
    }
  };

  return (
    <Layout title="Sign in" hint="Your phone number and email are never shown to other creators.">
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: adult }}
        onPress={() => setAdult(!adult)}
        style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.sm }}
      >
        <View style={{ width: 26, height: 26, borderRadius: 8, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: adult ? colors.accent : colors.inkSubtle, backgroundColor: adult ? colors.accent : 'transparent' }}>
          {adult && <Icon name="check" size={16} color={colors.onAccent} />}
        </View>
        <Text style={{ flex: 1 }}>I’m 18 or older</Text>
      </Pressable>

      {googleSignInAvailable && (
        <>
          <Button label={googleBusy ? 'Opening Google…' : 'Continue with Google'} variant="secondary" disabled={!adult || googleBusy || busy} onPress={google} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <View style={{ flex: 1, height: 1, backgroundColor: colors.line }} />
            <Text variant="caption" color={colors.inkMuted}>or use your phone</Text>
            <View style={{ flex: 1, height: 1, backgroundColor: colors.line }} />
          </View>
        </>
      )}

      <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center' }}>
        <View style={{ minHeight: 52, justifyContent: 'center', paddingHorizontal: space.lg, borderRadius: radius.md, backgroundColor: colors.surfaceAlt, borderWidth: 1, borderColor: colors.line }}>
          <Text variant="bodyStrong">+91</Text>
        </View>
        <View style={{ flex: 1 }}>
          <TextField
            value={number}
            onChangeText={setNumber}
            placeholder="98765 43210"
            keyboardType="phone-pad"
            autoComplete="tel"
            textContentType="telephoneNumber"
            maxLength={14}
            accessibilityLabel="Mobile number"
          />
        </View>
      </View>
      <Text variant="caption" color={colors.inkMuted}>We’ll send you a 6-digit code by SMS.</Text>

      <ErrorText message={error} />
      <Button label={busy ? 'Sending…' : 'Send code'} disabled={!valid || !adult || busy || googleBusy} onPress={send} />
    </Layout>
  );
}

function CodeStep({ phone, onBack }: { phone: string; onBack: () => void }) {
  const { requestCode, verifyCode } = useSession();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resendIn, setResendIn] = useState(30);

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  const verify = async (value: string) => {
    setBusy(true);
    setError(null);
    try {
      await verifyCode(phone, value); // on success the router moves on by itself
    } catch (err) {
      setError(errorMessage(err));
      setCode('');
      setBusy(false);
    }
  };

  const onChange = (text: string) => {
    const v = digitsOnly(text).slice(0, 6);
    setCode(v);
    if (v.length === 6 && !busy) verify(v);
  };

  const resend = async () => {
    setError(null);
    try {
      setResendIn(await requestCode(phone));
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <Layout title="Enter the code" hint={`Sent to ${pretty(phone)}`} onBack={onBack}>
      <TextField
        value={code}
        onChangeText={onChange}
        placeholder="••••••"
        keyboardType="number-pad"
        autoComplete="sms-otp"
        textContentType="oneTimeCode"
        maxLength={6}
        accessibilityLabel="6-digit code"
        autoFocus
        editable={!busy}
        style={{ fontSize: 28, letterSpacing: 12, textAlign: 'center' }}
      />
      <ErrorText message={error} />
      <Button label={busy ? 'Checking…' : 'Continue'} disabled={code.length !== 6 || busy} onPress={() => verify(code)} />
      <Button
        label={resendIn > 0 ? `Resend code in ${resendIn}s` : 'Resend code'}
        variant="ghost"
        disabled={resendIn > 0 || busy}
        onPress={resend}
      />
    </Layout>
  );
}

function Layout({ title, hint, onBack, children }: { title: string; hint: string; onBack?: () => void; children: React.ReactNode }) {
  return (
    <Screen edges={['top', 'bottom']}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <View style={{ paddingHorizontal: space.lg, paddingVertical: space.sm, minHeight: 56 }}>
          {onBack && <IconButton icon="back" label="Change number" size={40} onPress={onBack} />}
        </View>
        <ScrollView contentContainerStyle={{ padding: space.xl, gap: space.lg }} keyboardShouldPersistTaps="handled">
          <View style={{ gap: space.sm, marginBottom: space.md }}>
            <Text variant="display">{title}</Text>
            <Text color={colors.inkMuted}>{hint}</Text>
          </View>
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

function ErrorText({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center' }} accessibilityLiveRegion="polite">
      <Icon name="info" size={16} color={colors.pass} />
      <Text variant="caption" color={colors.pass} style={{ flex: 1 }}>
        {message}
      </Text>
    </View>
  );
}
