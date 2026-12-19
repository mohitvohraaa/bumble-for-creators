/**
 * Base UI kit: the small building blocks every screen is assembled from.
 * Each one reads its look from ./theme, so screens stay consistent.
 */
import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, TextInput, View, type StyleProp, type TextInputProps, type TextStyle, type ViewStyle } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { Icon, type IconName } from './icon';
import { Photo, PressableScale } from './surfaces';
import { Text } from './text';
import { colors, radius, space, type } from './theme';

export { Text };

// ---------- Screen ----------

/** Page wrapper: black canvas and safe-area padding. */
export function Screen({ children, edges = ['top'], style }: { children: ReactNode; edges?: Edge[]; style?: StyleProp<ViewStyle> }) {
  return (
    <SafeAreaView edges={edges} style={[{ flex: 1, backgroundColor: colors.bg }, style]}>
      {children}
    </SafeAreaView>
  );
}

// ---------- Buttons ----------

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost';
  disabled?: boolean;
  icon?: IconName;
  style?: StyleProp<ViewStyle>;
};

/** Pill button. Primary is purple; use one per screen. */
export function Button({ label, onPress, variant = 'primary', disabled, icon, style }: ButtonProps) {
  const fg = variant === 'primary' ? colors.onAccent : variant === 'secondary' ? colors.ink : colors.inkMuted;
  const bg = variant === 'primary' ? colors.accent : variant === 'secondary' ? colors.surfaceAlt : 'transparent';
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[
        { minHeight: 50, paddingHorizontal: space.xl, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: space.sm, backgroundColor: bg, opacity: disabled ? 0.4 : 1 },
        style,
      ]}>
      {icon && <Icon name={icon} size={18} color={fg} />}
      <Text variant="bodyStrong" color={fg}>
        {label}
      </Text>
    </PressableScale>
  );
}

/** Round icon button for toolbars. */
export function IconButton({
  icon,
  onPress,
  size = 40,
  color = colors.ink,
  background = colors.surfaceAlt,
  label,
}: {
  icon: IconName;
  onPress: () => void;
  size?: number;
  color?: string;
  background?: string;
  label: string;
}) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={8}
      scaleTo={0.9}
      style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: background, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={icon} size={size * 0.45} color={color} />
    </PressableScale>
  );
}

// ---------- Chips and tags ----------

/** Selectable pill: roles, languages, terms and filters. Selected turns purple. */
export function Chip({ label, selected = false, onPress, small, icon }: { label: string; selected?: boolean; onPress?: () => void; small?: boolean; icon?: IconName }) {
  const style: ViewStyle = {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: small ? space.md - 2 : space.md + 2,
    paddingVertical: small ? 5 : 8,
    borderRadius: radius.pill,
    backgroundColor: selected ? colors.accent : colors.surfaceAlt,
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

/** Small coloured tag, e.g. "Your turn", "87% match" or a category. */
export function Pill({ label, color = colors.accent, background = colors.accentSoft, icon }: { label: string; color?: string; background?: string; icon?: IconName }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: background, borderRadius: radius.sm - 2, paddingHorizontal: space.sm, paddingVertical: 3, alignSelf: 'flex-start' }}>
      {icon && <Icon name={icon} size={12} color={color} />}
      <Text variant="micro" color={color}>
        {label}
      </Text>
    </View>
  );
}

/** Green match tag, as on Inthecircle cards. */
export function MatchPill({ score }: { score: number }) {
  return <Pill label={`${score}% match`} color={colors.like} background={colors.likeSoft} />;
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

/** A horizontal row of filter chips that scrolls sideways. */
export function ChipRow({ children }: { children: ReactNode }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm, paddingHorizontal: space.lg }} style={{ flexGrow: 0 }}>
      {children}
    </ScrollView>
  );
}

// ---------- Card ----------

export function Card({ children, onPress, style }: { children: ReactNode; onPress?: () => void; style?: StyleProp<ViewStyle> }) {
  const base: ViewStyle = { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line, padding: space.lg, overflow: 'hidden' };
  if (!onPress) return <View style={[base, style]}>{children}</View>;
  return (
    <PressableScale onPress={onPress} scaleTo={0.985} style={[base, style]}>
      {children}
    </PressableScale>
  );
}

// ---------- Avatar ----------

/** Round profile photo. Without a photo it shows initials. `ring` draws a coloured ring. */
export function Avatar({ name, photo, size = 48, ring }: { name: string; photo?: string; size?: number; ring?: string }) {
  const initials = name
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
  const inner = ring ? size - 6 : size;
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, borderWidth: ring ? 2 : 0, borderColor: ring, alignItems: 'center', justifyContent: 'center' }}>
      {photo ? (
        <Photo uri={photo} style={{ width: inner, height: inner, borderRadius: inner / 2 }} />
      ) : (
        <View style={{ width: inner, height: inner, borderRadius: inner / 2, backgroundColor: colors.surfaceRaised, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: inner * 0.36, lineHeight: inner * 0.44, fontWeight: '700' }} color={colors.ink}>
            {initials}
          </Text>
        </View>
      )}
    </View>
  );
}

// ---------- Labels, rows, dividers ----------

/** Section label in sentence case. */
export function SectionLabel({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return (
    <Text variant="caption" color={colors.inkMuted} style={[{ fontWeight: '600' }, style]}>
      {children}
    </Text>
  );
}

function IconTile({ icon }: { icon: IconName }) {
  return (
    <View style={{ width: 34, height: 34, borderRadius: radius.sm, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={icon} size={17} color={colors.inkMuted} />
    </View>
  );
}

/** Hinge-style list row: icon, label, value, chevron. */
export function ListRow({ icon, label, value, onPress, right, placeholder = 'Add' }: { icon: IconName; label: string; value?: string; onPress?: () => void; right?: ReactNode; placeholder?: string }) {
  const body = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md }}>
      <IconTile icon={icon} />
      <View style={{ flex: 1 }}>
        <Text variant="caption" color={colors.inkSubtle}>
          {label}
        </Text>
        <Text variant="bodyStrong" color={value ? colors.ink : colors.accent} numberOfLines={2}>
          {value || placeholder}
        </Text>
      </View>
      {right ?? (onPress && <Icon name="chevronRight" size={16} color={colors.inkSubtle} />)}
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
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.line }} />;
}

/** Tabs with an underline under the selected one (Inthecircle's Activity / Requests). */
export function Segmented<T extends string>({ options, value, onChange }: { options: { id: T; label: string }[]; value: T; onChange: (id: T) => void }) {
  return (
    <View style={{ flexDirection: 'row', borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line }}>
      {options.map((o) => {
        const on = o.id === value;
        return (
          <Pressable key={o.id} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => onChange(o.id)} style={{ flex: 1, alignItems: 'center', paddingTop: space.sm, paddingBottom: space.md - 2 }}>
            <Text variant="bodyStrong" color={on ? colors.ink : colors.inkSubtle}>
              {o.label}
            </Text>
            <View style={{ position: 'absolute', bottom: -1, height: 2, width: '60%', borderRadius: 1, backgroundColor: on ? colors.accent : 'transparent' }} />
          </Pressable>
        );
      })}
    </View>
  );
}

/** Empty state: an invitation, not an apology. */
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

/** Large title at the top of each tab, with optional buttons on the right. */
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
            borderColor: focused ? colors.accent : 'transparent',
            paddingHorizontal: space.lg,
            paddingVertical: space.md,
            minHeight: multiline ? 104 : 50,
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
      <IconTile icon={icon} />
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
