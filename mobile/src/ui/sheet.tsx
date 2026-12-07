/**
 * Bottom sheet: slides up over the current screen for quick choices
 * (pick a town, add a note to a like). Built on React Native's Modal so it
 * works in Expo Go, on iOS, Android and web.
 */
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Sheen } from './surfaces';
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
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <Pressable accessibilityLabel="Close" onPress={onClose} style={{ flex: 1, backgroundColor: colors.scrim }} />
        <View
          style={{
            backgroundColor: colors.surface,
            borderTopLeftRadius: radius.xl,
            borderTopRightRadius: radius.xl,
            borderWidth: 1,
            borderColor: colors.line,
            borderTopColor: colors.edgeLight,
            maxHeight: '85%',
            overflow: 'hidden',
            paddingBottom: Math.max(insets.bottom, space.lg),
          }}>
          <Sheen strength={0.07} />
          <View style={{ alignItems: 'center', paddingTop: space.sm + 2 }}>
            <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: colors.surfaceRaised }} />
          </View>
          <Text variant="title" style={{ paddingHorizontal: space.xl, paddingTop: space.lg }}>
            {title}
          </Text>
          <ScrollView contentContainerStyle={{ padding: space.xl, gap: space.lg }} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
          {footer && <View style={{ paddingHorizontal: space.xl }}>{footer}</View>}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
