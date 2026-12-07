/**
 * Base UI kit: the small building blocks every screen is assembled from.
 * Each one reads its look from ./theme, so screens stay consistent.
 */
import type { ReactNode } from 'react';
import {
  Pressable,
  Switch,
  Text as RNText,
  TextInput,
  type TextInputProps,
  View,
  type StyleProp,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { Icon, type IconName } from './icon';
import { colors, radius, space, type, type TypeVariant } from './theme';

// ---------- Text ----------

type AppTextProps = TextProps & { variant?: TypeVariant; color?: string; style?: StyleProp<TextStyle> };

export function Text({ variant = 'body', color = colors.ink, style, ...rest }: AppTextProps) {
  return <RNText {...rest} style={[type[variant], { color }, style]} />;
}

// ---------- Screen ----------

/** Page wrapper: dark background plus safe-area padding (notch, status bar). */
export function Screen({ children, edges = ['top'], style }: { children: ReactNode; edges?: Edge[]; style?: StyleProp<ViewStyle> }) {
  return <SafeAreaView edges={edges} style={[{ flex: 1, backgroundColor: colors.bg }, style]}>{children}</SafeAreaView>;
}

// ---------- Button ----------

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost';
  disabled?: boolean;
  icon?: IconName;
  style?: StyleProp<ViewStyle>;
};

export function Button({ label, onPress, variant = 'primary', disabled, icon, style }: ButtonProps) {
  const p = {
    primary: { bg: colors.accent, pressed: colors.accentPressed, fg: colors.onAccent, border: colors.accent },
    secondary: { bg: colors.surfaceAlt, pressed: colors.surfaceRaised, fg: colors.ink, border: colors.line },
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
          borderColor: p.border,
          backgroundColor: pressed ? p.pressed : p.bg,
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'row',
          gap: space.sm,
          opacity: disabled ? 0.4 : 1,
        },
        style,
      ]}>
      {icon && <Icon name={icon} size={18} color={p.fg} />}
      <Text variant="bodyStrong" color={p.fg}>
        {label}
      </Text>
    </Pressable>
  );
}

/** Round icon button, used for swipe actions and toolbars. */
export function IconButton({
  icon,
  onPress,
  size = 44,
  color = colors.ink,
  background = colors.surfaceAlt,
  border = colors.line,
  label,
}: {
  icon: IconName;
  onPress: () => void;
  size?: number;
  color?: string;
  background?: string;
  border?: string;
  label: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => ({
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: background,
        borderWidth: 1,
        borderColor: border,
        alignItems: 'center',
        justifyContent: 'center',
        transform: [{ scale: pressed ? 0.92 : 1 }],
      })}>
      <Icon name={icon} size={size * 0.45} color={color} />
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
  icon,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  tint?: string;
  small?: boolean;
  icon?: IconName;
}) {
  const active = tint ?? colors.accent;
  const content = (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        paddingHorizontal: small ? space.sm + 2 : space.lg - 2,
        paddingVertical: small ? 4 : space.sm,
        borderRadius: radius.pill,
        borderWidth: 1,
        borderColor: selected ? active : colors.line,
        backgroundColor: selected ? active : colors.surfaceAlt,
      }}>
      {icon && <Icon name={icon} size={small ? 12 : 14} color={selected ? colors.onAccent : colors.inkMuted} />}
      <Text variant={small ? 'micro' : 'caption'} color={selected ? colors.onAccent : colors.ink}>
        {label}
      </Text>
    </View>
  );
  if (!onPress) return content;
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}>
      {content}
    </Pressable>
  );
}

// ---------- Card ----------

export function Card({ children, onPress, style }: { children: ReactNode; onPress?: () => void; style?: StyleProp<ViewStyle> }) {
  const base: ViewStyle = {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: space.lg,
    borderWidth: 1,
    borderColor: colors.line,
  };
  if (!onPress) return <View style={[base, style]}>{children}</View>;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [base, { transform: [{ scale: pressed ? 0.985 : 1 }] }, style]}>
      {children}
    </Pressable>
  );
}

// ---------- Avatar ----------

/** Initials on a role-coloured circle: no photo download, cards stay about work. */
export function Avatar({ name, color, size = 48 }: { name: string; color: string; size?: number }) {
  const initials = name
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontSize: size * 0.36, fontWeight: '700' }} color={colors.onAccent}>
        {initials}
      </Text>
    </View>
  );
}

// ---------- Small labels ----------

export function SectionLabel({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return (
    <Text variant="micro" color={colors.inkSubtle} style={[{ letterSpacing: 0.9, textTransform: 'uppercase' }, style]}>
      {children}
    </Text>
  );
}

/** Small coloured status pill, e.g. "92% match" or "Your turn". */
export function Pill({ label, color = colors.accent, background = colors.accentSoft, icon }: { label: string; color?: string; background?: string; icon?: IconName }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: background, borderRadius: radius.pill, paddingHorizontal: space.sm + 2, paddingVertical: 4, alignSelf: 'flex-start' }}>
      {icon && <Icon name={icon} size={12} color={color} />}
      <Text variant="micro" color={color}>
        {label}
      </Text>
    </View>
  );
}

/** Chip group with a label above, used in forms and filters. */
export function ChipGroup({ label, children }: { label?: string; children: ReactNode }) {
  return (
    <View style={{ gap: space.sm }}>
      {label && <SectionLabel>{label}</SectionLabel>}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>{children}</View>
    </View>
  );
}

/** Hinge-style list row: icon, label, value, chevron. */
export function ListRow({
  icon,
  label,
  value,
  onPress,
  right,
  placeholder = 'Add',
}: {
  icon: IconName;
  label: string;
  value?: string;
  onPress?: () => void;
  right?: ReactNode;
  placeholder?: string;
}) {
  const body = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md + 2 }}>
      <Icon name={icon} size={20} color={colors.inkMuted} />
      <View style={{ flex: 1 }}>
        <Text variant="caption" color={colors.inkSubtle}>
          {label}
        </Text>
        <Text variant="bodyStrong" color={value ? colors.ink : colors.accent} numberOfLines={2}>
          {value || placeholder}
        </Text>
      </View>
      {right ?? (onPress && <Icon name="chevronRight" size={18} color={colors.inkSubtle} />)}
    </View>
  );
  if (!onPress) return body;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}>
      {body}
    </Pressable>
  );
}

export function Divider() {
  return <View style={{ height: 1, backgroundColor: colors.line }} />;
}

/** Segmented tabs inside a screen, e.g. Board / Feed / Events. */
export function Segmented<T extends string>({ options, value, onChange }: { options: { id: T; label: string }[]; value: T; onChange: (id: T) => void }) {
  return (
    <View style={{ flexDirection: 'row', backgroundColor: colors.surface, borderRadius: radius.pill, padding: 4, borderWidth: 1, borderColor: colors.line }}>
      {options.map((o) => {
        const on = o.id === value;
        return (
          <Pressable
            key={o.id}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(o.id)}
            style={{ flex: 1, paddingVertical: space.sm, borderRadius: radius.pill, backgroundColor: on ? colors.surfaceRaised : 'transparent', alignItems: 'center' }}>
            <Text variant="caption" color={on ? colors.ink : colors.inkMuted} style={{ fontWeight: '600' }}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Friendly empty state: an invitation, not an apology. */
export function EmptyState({ icon, title, body, action }: { icon: IconName; title: string; body: string; action?: ReactNode }) {
  return (
    <View style={{ alignItems: 'center', gap: space.md, padding: space.xxl }}>
      <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={28} color={colors.accent} />
      </View>
      <Text variant="title" style={{ textAlign: 'center' }}>
        {title}
      </Text>
      <Text color={colors.inkMuted} style={{ textAlign: 'center' }}>
        {body}
      </Text>
      {action}
    </View>
  );
}

/** Header used at the top of each tab. */
export function TabHeader({ title, subtitle, right }: { title: string; subtitle?: string; right?: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.lg, paddingTop: space.sm, paddingBottom: space.md, gap: space.md }}>
      <View style={{ flex: 1 }}>
        <Text variant="display">{title}</Text>
        {subtitle && (
          <Text variant="caption" color={colors.inkMuted}>
            {subtitle}
          </Text>
        )}
      </View>
      {right}
    </View>
  );
}

/** Single- or multi-line text input with an optional label. */
export function TextField({ label, style, multiline, ...rest }: TextInputProps & { label?: string }) {
  return (
    <View style={{ gap: space.sm }}>
      {label && <SectionLabel>{label}</SectionLabel>}
      <TextInput
        placeholderTextColor={colors.inkSubtle}
        selectionColor={colors.accent}
        multiline={multiline}
        {...rest}
        style={[
          type.body,
          {
            color: colors.ink,
            backgroundColor: colors.surfaceAlt,
            borderRadius: radius.md,
            borderWidth: 1,
            borderColor: colors.line,
            paddingHorizontal: space.lg,
            paddingVertical: space.md,
            minHeight: multiline ? 96 : 50,
            textAlignVertical: multiline ? 'top' : 'center',
          },
          style,
        ]}
      />
    </View>
  );
}

/** A labelled on/off switch row. */
export function ToggleRow({ icon, label, hint, value, onChange }: { icon: IconName; label: string; hint?: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md }}>
      <Icon name={icon} size={20} color={colors.inkMuted} />
      <View style={{ flex: 1 }}>
        <Text variant="bodyStrong">{label}</Text>
        {hint && (
          <Text variant="caption" color={colors.inkMuted}>
            {hint}
          </Text>
        )}
      </View>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: colors.accent, false: colors.surfaceRaised }} thumbColor={colors.ink} accessibilityLabel={label} />
    </View>
  );
}
