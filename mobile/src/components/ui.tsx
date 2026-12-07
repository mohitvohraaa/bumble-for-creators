/**
 * Base UI kit: small building blocks every screen is assembled from.
 * Each one reads its look from the design tokens, so screens stay consistent.
 */
import type { ReactNode } from 'react';
import {
  Pressable,
  Text as RNText,
  View,
  type StyleProp,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { colors, radius, shadow, space, type, type TypeVariant } from '@/theme/tokens';

// ---------- Text ----------

type AppTextProps = TextProps & {
  variant?: TypeVariant;
  color?: string;
  style?: StyleProp<TextStyle>;
};

export function Text({ variant = 'body', color = colors.ink, style, ...rest }: AppTextProps) {
  return <RNText {...rest} style={[type[variant], { color }, style]} />;
}

// ---------- Screen ----------

/** Page wrapper: background colour plus safe-area padding (notch, status bar). */
export function Screen({
  children,
  edges = ['top'],
  style,
}: {
  children: ReactNode;
  edges?: Edge[];
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <SafeAreaView edges={edges} style={[{ flex: 1, backgroundColor: colors.bg }, style]}>
      {children}
    </SafeAreaView>
  );
}

// ---------- Button ----------

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost';
  disabled?: boolean;
  icon?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

export function Button({ label, onPress, variant = 'primary', disabled, icon, style }: ButtonProps) {
  const palette = {
    primary: { bg: colors.accent, pressed: colors.accentPressed, fg: colors.onAccent, border: colors.accent },
    secondary: { bg: colors.surface, pressed: colors.surfaceAlt, fg: colors.ink, border: colors.line },
    ghost: { bg: 'transparent', pressed: colors.surfaceAlt, fg: colors.inkMuted, border: 'transparent' },
  }[variant];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        {
          minHeight: 50,
          paddingHorizontal: space.xl,
          borderRadius: radius.pill,
          borderWidth: 1,
          borderColor: palette.border,
          backgroundColor: pressed ? palette.pressed : palette.bg,
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'row',
          gap: space.sm,
          opacity: disabled ? 0.4 : 1,
        },
        style,
      ]}>
      {icon}
      <Text variant="bodyStrong" color={palette.fg}>
        {label}
      </Text>
    </Pressable>
  );
}

// ---------- Chip ----------

/** Selectable pill used for roles, languages, terms and filters. */
export function Chip({
  label,
  selected = false,
  onPress,
  tint,
  small,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  tint?: string;
  small?: boolean;
}) {
  const active = tint ?? colors.ink;
  const content = (
    <View
      style={{
        paddingHorizontal: small ? space.sm + 2 : space.lg - 2,
        paddingVertical: small ? 3 : space.sm,
        borderRadius: radius.pill,
        borderWidth: 1,
        borderColor: selected ? active : colors.line,
        backgroundColor: selected ? active : colors.surface,
      }}>
      <Text variant={small ? 'micro' : 'caption'} color={selected ? colors.onAccent : colors.ink}>
        {label}
      </Text>
    </View>
  );
  if (!onPress) return content;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}>
      {content}
    </Pressable>
  );
}

// ---------- Card ----------

export function Card({
  children,
  onPress,
  style,
}: {
  children: ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  const base: ViewStyle = {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: space.lg,
    borderWidth: 1,
    borderColor: colors.line,
    ...shadow,
  };
  if (!onPress) return <View style={[base, style]}>{children}</View>;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [base, { transform: [{ scale: pressed ? 0.985 : 1 }] }, style]}>
      {children}
    </Pressable>
  );
}

// ---------- Avatar ----------

/**
 * Initials on a role-coloured circle. No photo download, which saves data
 * on slow networks and keeps cards about work, not faces (ADR-005).
 */
export function Avatar({ name, color, size = 48 }: { name: string; color: string; size?: number }) {
  const initials = name
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Text style={{ fontSize: size * 0.36, fontWeight: '700' }} color={colors.onAccent}>
        {initials}
      </Text>
    </View>
  );
}

// ---------- Section label ----------

export function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <Text variant="micro" color={colors.inkMuted} style={{ letterSpacing: 0.8, textTransform: 'uppercase' }}>
      {children}
    </Text>
  );
}
