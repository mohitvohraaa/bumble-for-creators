/**
 * One question per screen (sign-in and sign-up): progress on top, a big
 * question, one thing to fill in, and the button above the keyboard.
 */
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';

import { IconButton, Screen } from './primitives';
import { Text } from './text';
import { colors, space } from './theme';
import { useBackButton } from './use-back-button';

export function QuestionScreen({
  progress,
  title,
  hint,
  onBack,
  onClose,
  error,
  footer,
  children,
}: {
  /** 0 to 1. */
  progress: number;
  title: string;
  hint?: ReactNode;
  onBack: (() => void) | null;
  /** Shown as an X when there is nothing to go back to. */
  onClose?: { label: string; onPress: () => void };
  error?: string | null;
  footer: ReactNode;
  children: ReactNode;
}) {
  useBackButton(onBack);
  return (
    <Screen edges={['top', 'bottom']}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', height: 52, paddingLeft: space.md, paddingRight: 46, gap: space.sm }}>
          <IconButton icon={onBack ? 'back' : 'close'} label={onBack ? 'Back' : (onClose?.label ?? 'Close')} background="transparent" onPress={onBack ?? onClose?.onPress ?? (() => {})} />
          <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }} style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: colors.tint }}>
            <View style={{ height: 6, borderRadius: 3, width: `${progress * 100}%`, backgroundColor: colors.pop }} />
          </View>
        </View>
        <ScrollView contentContainerStyle={{ paddingHorizontal: space.xl, paddingTop: 18, paddingBottom: space.xl, gap: space.xl }} keyboardShouldPersistTaps="handled">
          <View style={{ gap: space.sm }}>
            <Text variant="ask" accessibilityRole="header">
              {title}
            </Text>
            {hint && <Text color={colors.inkMuted}>{hint}</Text>}
          </View>
          {children}
        </ScrollView>
        <View style={{ paddingHorizontal: space.xl, paddingTop: space.md, paddingBottom: space.lg, gap: space.sm }}>
          {error && (
            <Text color={colors.danger} accessibilityLiveRegion="polite">
              {error}
            </Text>
          )}
          {footer}
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}
