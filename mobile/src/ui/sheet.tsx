/**
 * Bottom sheet: slides up over the current screen for quick choices
 * (pick a prompt, add a note to a like). Built on React Native's Modal so it
 * works in Expo Go, on iOS, Android and web.
 */
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from './text';
import { colors, radius, space } from './theme';

export function Sheet({
  visible,
  onClose,
  title,
  children,
  footer,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: colors.scrim }}>
        <Pressable accessibilityLabel="Close" onPress={onClose} style={{ flex: 1, minHeight: 60 }} />
        <View
          style={{
            backgroundColor: colors.bg,
            borderTopLeftRadius: radius.xl,
            borderTopRightRadius: radius.xl,
            flexShrink: 1,
            overflow: 'hidden',
            paddingBottom: Math.max(insets.bottom, space.lg),
          }}>
          <View style={{ alignItems: 'center', paddingTop: 10 }}>
            <View style={{ width: 44, height: 5, borderRadius: 3, backgroundColor: colors.line }} />
          </View>
          <Text variant="answer" accessibilityRole="header" style={{ paddingHorizontal: space.xl, paddingTop: space.lg }}>
            {title}
          </Text>
          <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={{ padding: space.xl, paddingTop: space.lg, gap: space.lg }} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
          {footer && <View style={{ paddingHorizontal: space.xl, paddingTop: space.sm }}>{footer}</View>}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
