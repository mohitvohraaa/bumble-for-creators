/**
 * Base UI kit: the small building blocks every screen is assembled from.
 * Each one reads its look from ./theme and its materials from ./surfaces,
 * so screens stay consistent.
 */
import { LinearGradient } from 'expo-linear-gradient';
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Switch, TextInput, View, type StyleProp, type TextInputProps, type TextStyle, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { Icon, type IconName } from './icon';
import { Backdrop, Glass, PressableScale, Sheen } from './surfaces';
import { Text } from './text';
import { colors, fonts, radius, space, springs, type } from './theme';

export { Text };

// ---------- Screen ----------

/** Page wrapper: graphite ground, the scene's lights, safe-area padding. */
export function Screen({ children, edges = ['top'], style }: { children: ReactNode; edges?: Edge[]; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Backdrop />
      <SafeAreaView edges={edges} style={[{ flex: 1 }, style]}>
        {children}
      </SafeAreaView>
    </View>
  );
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

/**
 * Primary buttons are lit keys: a lighter band on top, darker at the
 * bottom, like a physical button under the key light.
 */
export function Button({ label, onPress, variant = 'primary', disabled, icon, style }: ButtonProps) {
  const fg = variant === 'primary' ? colors.onAccent : variant === 'secondary' ? colors.ink : colors.inkMuted;
  const base: ViewStyle = {
    minHeight: 54,
    paddingHorizontal: space.xl,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: space.sm,
    overflow: 'hidden',
    opacity: disabled ? 0.35 : 1,
  };
  const skin: ViewStyle =
    variant === 'primary'
      ? { backgroundColor: colors.accent, borderWidth: 1, borderColor: colors.accentPressed, borderTopColor: 'rgba(255,255,255,0.35)' }
      : variant === 'secondary'
        ? { backgroundColor: colors.surfaceAlt, borderWidth: 1, borderColor: colors.line, borderTopColor: colors.edgeLight, borderBottomColor: colors.edgeDark }
        : { backgroundColor: 'transparent' };
  return (
    <PressableScale accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} style={[base, skin, style]}>
      {variant === 'primary' && (
        <LinearGradient pointerEvents="none" colors={['rgba(255,255,255,0.22)', 'rgba(255,255,255,0)', 'rgba(0,0,0,0.12)']} locations={[0, 0.5, 1]} style={StyleSheet.absoluteFill} />
      )}
      {icon && <Icon name={icon} size={18} color={fg} />}
      <Text variant="bodyStrong" color={fg}>
        {label}
      </Text>
    </PressableScale>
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
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={8}
      scaleTo={0.9}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: background,
        borderWidth: 1,
        borderColor: border,
        borderTopColor: border === 'transparent' ? 'transparent' : colors.edgeLight,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}>
      <Icon name={icon} size={size * 0.44} color={color} />
    </PressableScale>
  );
}

// ---------- Chip ----------

/** Selectable pill used for roles, languages, terms and filters. */
export function Chip({ label, selected = false, onPress, tint, small, icon }: { label: string; selected?: boolean; onPress?: () => void; tint?: string; small?: boolean; icon?: IconName }) {
  const active = tint ?? colors.accent;
  const style: ViewStyle = {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: small ? space.md - 2 : space.lg,
    paddingVertical: small ? 5 : 9,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: selected ? active : colors.line,
    borderTopColor: selected ? 'rgba(255,255,255,0.3)' : colors.edgeLight,
    backgroundColor: selected ? active : colors.surfaceAlt,
  };
  const content = (
    <>
      {icon && <Icon name={icon} size={small ? 12 : 14} color={selected ? colors.onAccent : colors.inkMuted} />}
      <Text variant={small ? 'micro' : 'caption'} color={selected ? colors.onAccent : colors.ink} style={{ fontWeight: '600' }}>
        {label}
      </Text>
    </>
  );
  if (!onPress) return <View style={style}>{content}</View>;
  return (
    <PressableScale accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress} scaleTo={0.94} style={style}>
      {content}
    </PressableScale>
  );
}

// ---------- Card ----------

export function Card({ children, onPress, style }: { children: ReactNode; onPress?: () => void; style?: StyleProp<ViewStyle> }) {
  return (
    <Glass onPress={onPress} style={[{ padding: space.lg }, style]}>
      {children}
    </Glass>
  );
}

// ---------- Avatar ----------

/** Initials on a role-coloured lit disc: no photo download, cards stay about work. */
export function Avatar({ name, color, size = 48 }: { name: string; color: string; size?: number }) {
  const initials = name
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)' }}>
      <LinearGradient pointerEvents="none" colors={['rgba(255,255,255,0.28)', 'rgba(0,0,0,0.25)']} style={StyleSheet.absoluteFill} />
      <Text style={{ fontFamily: fonts.display, fontSize: size * 0.36, lineHeight: size * 0.44 }} color={colors.onAccent}>
        {initials}
      </Text>
    </View>
  );
}

// ---------- Small labels ----------

/** Section label in sentence case. */
export function SectionLabel({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return (
    <Text variant="caption" color={colors.inkMuted} style={[{ fontWeight: '600' }, style]}>
      {children}
    </Text>
  );
}

/** Small coloured status pill, e.g. "Your turn" or "Pending". */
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
    <View style={{ gap: space.sm + 2 }}>
      {label && <SectionLabel>{label}</SectionLabel>}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>{children}</View>
    </View>
  );
}

/** Hinge-style list row: icon, label, value, chevron. */
export function ListRow({ icon, label, value, onPress, right, placeholder = 'Add' }: { icon: IconName; label: string; value?: string; onPress?: () => void; right?: ReactNode; placeholder?: string }) {
  const body = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md + 2 }}>
      <View style={{ width: 34, height: 34, borderRadius: radius.sm, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.line, borderTopColor: colors.edgeLight }}>
        <Icon name={icon} size={17} color={colors.inkMuted} />
      </View>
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
    <PressableScale accessibilityRole="button" onPress={onPress} scaleTo={0.98}>
      {body}
    </PressableScale>
  );
}

export function Divider() {
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: 'rgba(255,255,255,0.09)' }} />;
}

/** Segmented tabs with a lit slab that slides to the selected option. */
export function Segmented<T extends string>({ options, value, onChange }: { options: { id: T; label: string }[]; value: T; onChange: (id: T) => void }) {
  const [width, setWidth] = useState(0);
  const index = Math.max(0, options.findIndex((o) => o.id === value));
  const segment = width > 0 ? (width - 8) / options.length : 0;
  const thumb = useAnimatedStyle(() => ({ transform: [{ translateX: withSpring(index * segment, springs.snappy) }], width: segment }));
  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{ flexDirection: 'row', backgroundColor: colors.surface, borderRadius: radius.pill, padding: 4, borderWidth: 1, borderColor: colors.line, borderBottomColor: colors.edgeLight, borderTopColor: colors.edgeDark }}>
      {segment > 0 && (
        <Animated.View
          pointerEvents="none"
          style={[{ position: 'absolute', top: 4, bottom: 4, left: 4, borderRadius: radius.pill, backgroundColor: colors.surfaceRaised, borderWidth: 1, borderColor: colors.line, borderTopColor: colors.edgeLight, overflow: 'hidden' }, thumb]}>
          <Sheen strength={0.08} />
        </Animated.View>
      )}
      {options.map((o) => {
        const on = o.id === value;
        return (
          <Pressable key={o.id} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => onChange(o.id)} style={{ flex: 1, paddingVertical: space.sm + 2, alignItems: 'center' }}>
            <Text variant="caption" color={on ? colors.ink : colors.inkSubtle} style={{ fontWeight: '700' }}>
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
      <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.line, borderTopColor: colors.edgeLight, overflow: 'hidden' }}>
        <Sheen strength={0.1} />
        <Icon name={icon} size={30} color={colors.accent} />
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
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: space.lg + 2, paddingTop: space.sm, paddingBottom: space.md, gap: space.md }}>
      <View style={{ flex: 1 }}>
        <Text variant="display">{title}</Text>
        {subtitle && (
          <Text variant="caption" color={colors.inkMuted} style={{ marginTop: 2 }}>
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
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: space.sm }}>
      {label && <SectionLabel>{label}</SectionLabel>}
      <TextInput
        placeholderTextColor={colors.inkSubtle}
        selectionColor={colors.accent}
        multiline={multiline}
        {...rest}
        onFocus={(e) => {
          setFocused(true);
          rest.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          rest.onBlur?.(e);
        }}
        style={[
          type.body,
          {
            color: colors.ink,
            backgroundColor: colors.surfaceAlt,
            borderRadius: radius.md,
            borderWidth: 1,
            borderColor: focused ? colors.accent : colors.line,
            borderTopColor: focused ? colors.accent : colors.edgeDark,
            paddingHorizontal: space.lg,
            paddingVertical: space.md,
            minHeight: multiline ? 104 : 52,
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
      <View style={{ width: 34, height: 34, borderRadius: radius.sm, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.line, borderTopColor: colors.edgeLight }}>
        <Icon name={icon} size={17} color={colors.inkMuted} />
      </View>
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
