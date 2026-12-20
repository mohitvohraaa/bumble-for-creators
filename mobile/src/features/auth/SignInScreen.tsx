/**
 * Sign in: welcome → Google, or phone number → 6-digit code. Same screens for
 * new and returning creators; afterwards the router opens onboarding or the tabs.
 * New people give their birthday in onboarding, which stops anyone under 18 (ADR-005).
 */
import { useEffect, useState } from 'react';
import { Platform, TextInput, View } from 'react-native';

import { errorMessage } from '@/api/messages';
import { useSession } from '@/state/session';
import { Button, colors, QuestionScreen, radius, Text, TextField } from '@/ui';

import { WelcomeScreen } from './WelcomeScreen';

const CODE_LENGTH = 6;
const digitsOnly = (s: string) => s.replace(/\D/g, '');
/** "9876543210" → "98765 43210" */
const grouped = (ten: string) => (ten.length > 5 ? `${ten.slice(0, 5)} ${ten.slice(5)}` : ten);

export function SignInScreen() {
  const [step, setStep] = useState<'welcome' | 'phone' | 'code'>('welcome');
  const [phone, setPhone] = useState('');

  if (step === 'welcome') return <WelcomeScreen onPhone={() => setStep('phone')} />;
  if (step === 'code') return <CodeStep phone={phone} onBack={() => setStep('phone')} />;
  return (
    <PhoneStep
      initial={phone}
      onBack={() => setStep('welcome')}
      onSent={(ten) => {
        setPhone(ten);
        setStep('code');
      }}
    />
  );
}

function PhoneStep({ initial, onBack, onSent }: { initial: string; onBack: () => void; onSent: (phone: string) => void }) {
  const { requestCode } = useSession();
  const [ten, setTen] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const valid = /^[6-9]\d{9}$/.test(ten);

  const send = async () => {
    setBusy(true);
    setError(null);
    try {
      await requestCode(ten);
      onSent(ten);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <QuestionScreen
      progress={0.08}
      title="What’s your number?"
      hint="We’ll text you a code. Nobody else sees your number."
      onBack={onBack}
      error={error}
      footer={<Button label={busy ? 'Sending…' : 'Send code'} disabled={!valid || busy} onPress={send} />}>
      <TextField
        big
        prefix="+91"
        value={grouped(ten)}
        // Autofill and paste may bring +91 or a leading 0 along.
        onChangeText={(t) => setTen(digitsOnly(t).replace(/^(91|0)(?=\d{10}$)/, '').slice(0, 10))}
        onSubmitEditing={() => valid && !busy && send()}
        placeholder="98765 43210"
        keyboardType="phone-pad"
        autoComplete="tel"
        textContentType="telephoneNumber"
        accessibilityLabel="Mobile number"
        autoFocus
      />
    </QuestionScreen>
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
    if (busy) return;
    const v = digitsOnly(text).slice(0, CODE_LENGTH);
    setCode(v);
    if (v.length === CODE_LENGTH) verify(v);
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
    <QuestionScreen
      progress={0.14}
      title="Enter the code"
      hint={
        <>
          Sent to +91 {grouped(phone)}.{' '}
          <Text variant="bodyStrong" color={colors.accent} accessibilityRole="button" onPress={onBack}>
            Change
          </Text>
        </>
      }
      onBack={onBack}
      error={error}
      footer={<Button label={busy ? 'Checking…' : 'Next'} disabled={code.length < CODE_LENGTH || busy} onPress={() => verify(code)} />}>
      <CodeBoxes value={code} onChange={onChange} />
      {resendIn > 0 ? (
        <Text color={colors.inkMuted}>
          Send again in {resendIn} {resendIn === 1 ? 'second' : 'seconds'}
        </Text>
      ) : (
        <Text variant="bodyStrong" color={colors.accent} accessibilityRole="button" onPress={resend} style={{ alignSelf: 'flex-start' }}>
          Send again
        </Text>
      )}
    </QuestionScreen>
  );
}

/** Six boxes drawn under one invisible text field, so paste and SMS autofill still work. */
function CodeBoxes({ value, onChange }: { value: string; onChange: (text: string) => void }) {
  return (
    <View style={{ height: 66 }}>
      <View style={{ flexDirection: 'row', gap: 8, height: 66 }} aria-hidden importantForAccessibility="no-hide-descendants">
        {Array.from({ length: CODE_LENGTH }, (_, i) => {
          const next = i === value.length;
          return (
            <View key={i} style={{ flex: 1, borderRadius: radius.md, backgroundColor: next ? colors.bg : colors.soft, borderWidth: 2, borderColor: next ? colors.accent : colors.line, alignItems: 'center', justifyContent: 'center' }}>
              <Text variant="ask" style={{ fontSize: 30 }}>
                {value[i] ?? ''}
              </Text>
            </View>
          );
        })}
      </View>
      <TextInput
        value={value}
        onChangeText={onChange}
        keyboardType="number-pad"
        autoComplete={Platform.OS === 'android' ? 'sms-otp' : 'one-time-code'}
        textContentType="oneTimeCode"
        accessibilityLabel="6-digit code"
        autoFocus
        caretHidden
        selectionColor="transparent"
        style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, color: 'transparent', fontSize: 1, outlineStyle: 'solid', outlineWidth: 0 }}
      />
    </View>
  );
}
