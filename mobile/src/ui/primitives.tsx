/**
 * Base UI kit: the small building blocks every screen is assembled from.
 * Each one reads its look from ./theme, so screens stay consistent.
 */
import { useState, type ReactNode } from 'react';
import { ScrollView, Switch, TextInput, View, type StyleProp, type TextInputInstance, type TextInputProps, type TextStyle, type ViewStyle } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { Icon, type IconName } from './icon';
import { Photo, PressableScale } from './surfaces';
import { Text } from './text';
import { colors, font, radius, space, type } from './theme';

export { Text };

// ---------- Screen ----------

/** Page wrapper: white page and safe-area padding. `green` is for welcome and match. */
export function Screen({ children, edges = ['top'], green, style }: { children: ReactNode; edges?: Edge[]; green?: boolean; style?: StyleProp<ViewStyle> }) {
  return (
    <SafeAreaView edges={edges} style={[{ flex: 1, backgroundColor: green ? colors.accent : colors.bg }, style]}>
      {children}
    </SafeAreaView>
  );
}

// ---------- Buttons ----------

const BUTTONS = {
  primary: { color: colors.onAccent, backgroundColor: colors.accent, borderColor: colors.accent },
  pop: { color: colors.onPop, backgroundColor: colors.pop, borderColor: colors.pop },
  tint: { color: colors.ink, backgroundColor: colors.tint, borderColor: colors.tint },
  ghost: { color: colors.inkMuted, backgroundColor: 'transparent', borderColor: 'transparent' },
  danger: { color: colors.danger, backgroundColor: 'transparent', borderColor: 'transparent' },
  /** For green screens. */
  white: { color: colors.ink, backgroundColor: colors.onAccent, borderColor: colors.onAccent },
  outline: { color: colors.onAccent, backgroundColor: 'transparent', borderColor: colors.onAccent },
} as const;

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: keyof typeof BUTTONS;
  small?: boolean;
  disabled?: boolean;
  icon?: IconName | ReactNode;
  style?: StyleProp<ViewStyle>;
};

/** Pill button. Use one primary (green) per screen; pop (mango) is for Connect. */
export function Button({ label, onPress, variant = 'primary', small, disabled, icon, style }: ButtonProps) {
  const { color, ...look } = BUTTONS[variant];
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[
        { minHeight: small ? 46 : 58, paddingHorizontal: small ? 20 : space.xl, borderRadius: radius.pill, borderWidth: 2, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 10, opacity: disabled ? 0.4 : 1 },
        look,
        style,
      ]}>
      {typeof icon === 'string' ? <Icon name={icon as IconName} size={small ? 19 : 23} color={color} /> : icon}
      <Text variant="bodyStrong" color={color} style={small ? null : { fontSize: 18.5 }}>
        {label}
      </Text>
    </PressableScale>
  );
}

/** Round icon button for toolbars and on photos. */
export function IconButton({
  icon,
  onPress,
  size = 46,
  color = colors.ink,
  background = colors.soft,
  filled,
  disabled,
  label,
  style,
}: {
  icon: IconName;
  onPress: () => void;
  size?: number;
  color?: string;
  background?: string;
  filled?: boolean;
  disabled?: boolean;
  label: string;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={6}
      scaleTo={0.9}
      style={[{ width: size, height: size, borderRadius: size / 2, backgroundColor: background, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.35 : 1 }, style]}>
      <Icon name={icon} size={Math.min(27, size * 0.5)} color={color} filled={filled} />
    </PressableScale>
  );
}

// ---------- Chips and tags ----------

/** Selectable pill for answers and filters. Selected turns green. Without `onPress` it is a tag. */
export function Chip({ label, selected = false, onPress, small, icon }: { label: string; selected?: boolean; onPress?: () => void; small?: boolean; icon?: IconName }) {
  const color = selected ? colors.onAccent : colors.ink;
  const style: ViewStyle = {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: small ? 38 : 48,
    paddingHorizontal: small ? 14 : 17,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: selected ? colors.accent : colors.line,
    backgroundColor: selected ? colors.accent : colors.bg,
  };
  const content = (
    <>
      {icon && <Icon name={icon} size={small ? 17 : 19} color={color} />}
      <Text variant="bodyStrong" color={color} style={small ? { fontSize: 15.5, lineHeight: 20 } : null}>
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

/** Chip group with a label above, used in forms and filters. */
export function ChipGroup({ label, children }: { label?: string; children: ReactNode }) {
  return (
    <View style={{ gap: 10 }}>
      {label && <SectionLabel>{label}</SectionLabel>}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 9 }}>{children}</View>
    </View>
  );
}

/** A horizontal row of small filter chips that scrolls sideways. */
export function ChipRow({ children }: { children: ReactNode }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm, paddingHorizontal: space.xl, paddingBottom: 14 }} style={{ flexGrow: 0, flexShrink: 0 }}>
      {children}
    </ScrollView>
  );
}

// ---------- Card ----------

/** Rounded block. Soft by default; `tint` for the one that should stand out. */
export function Card({ children, tint, style }: { children: ReactNode; tint?: boolean; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ backgroundColor: tint ? colors.tint : colors.soft, borderRadius: radius.lg, padding: 20, overflow: 'hidden' }, style]}>{children}</View>;
}

// ---------- People ----------

/** A person's photo, round or as a tall oval. Without a photo it shows their initial. */
export function Avatar({ name, photo, size = 48, height = size }: { name: string; photo?: string; size?: number; height?: number }) {
  const shape = { width: size, height, borderRadius: size / 2 };
  if (photo) return <Photo source={photo} style={shape} />;
  return (
    <View style={[shape, { backgroundColor: colors.tint, alignItems: 'center', justifyContent: 'center' }]}>
      <Text variant="title" color={colors.accent} style={{ fontSize: size * 0.42, lineHeight: size * 0.56 }}>
        {name[0]?.toUpperCase()}
      </Text>
    </View>
  );
}

// ---------- Labels, rows, dividers ----------

/** Section label in sentence case. */
export function SectionLabel({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return (
    <Text variant="bodyStrong" style={[{ fontSize: 16 }, style]}>
      {children}
    </Text>
  );
}

/** List row: icon, label, optional value underneath, chevron when it can be tapped. */
export function ListRow({ icon, label, value, onPress }: { icon: IconName; label: string; value?: string; onPress?: () => void }) {
  const body = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 60, paddingVertical: 10 }}>
      <Icon name={icon} color={colors.ink} />
      <View style={{ flex: 1 }}>
        <Text variant={value ? 'caption' : 'bodyStrong'} color={value ? colors.inkMuted : colors.ink} style={value ? null : { fontSize: 18 }}>
          {label}
        </Text>
        {value ? <Text variant="bodyStrong">{value}</Text> : null}
      </View>
      {onPress && <Icon name="chevronRight" color={colors.inkMuted} />}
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
  return <View style={{ height: 1.5, backgroundColor: colors.line }} />;
}

/** How far along you are, in equal parts. */
export function Steps({ done, total, color = colors.accent, track = colors.bg, height = 6 }: { done: number; total: number; color?: string; track?: string; height?: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: 5 }} accessible accessibilityLabel={`${done} of ${total} done`}>
      {Array.from({ length: total }, (_, i) => (
        <View key={i} style={{ flex: 1, height, borderRadius: height, backgroundColor: i < done ? color : track }} />
      ))}
    </View>
  );
}

/** Empty state: an invitation, not an apology. */
export function EmptyState({ icon, title, body, action }: { icon: IconName; title: string; body: string; action?: ReactNode }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.md, padding: space.xxl }}>
      <View style={{ width: 84, height: 84, borderRadius: 42, backgroundColor: colors.tint, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={36} color={colors.accent} />
      </View>
      <Text variant="title" style={{ textAlign: 'center', marginTop: space.sm }}>
        {title}
      </Text>
      <Text color={colors.inkMuted} style={{ textAlign: 'center', marginBottom: space.sm }}>
        {body}
      </Text>
      {action}
    </View>
  );
}

/** The top of each tab: a title (or anything else) and optional buttons on the right. */
export function TabHeader({ title, right }: { title: string | ReactNode; right?: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 60, paddingHorizontal: 22, paddingBottom: space.md, gap: space.sm }}>
      <View style={{ flex: 1 }}>{typeof title === 'string' ? <Text variant="ask" accessibilityRole="header">{title}</Text> : title}</View>
      {right}
    </View>
  );
}

// ---------- Inputs ----------

/**
 * Text input with an optional label. `big` is for the one question on a
 * sign-up screen; `prefix` shows fixed text in front (+91).
 */
export function TextField({ label, big, prefix, icon, style, multiline, ref, ...rest }: TextInputProps & { label?: string; big?: boolean; prefix?: string; icon?: IconName; ref?: React.Ref<TextInputInstance> }) {
  const [focused, setFocused] = useState(false);
  const text: TextStyle = big ? { fontSize: 25, lineHeight: 32, fontFamily: font.semibold } : type.body;
  return (
    <View style={{ gap: space.sm }}>
      {label && <SectionLabel>{label}</SectionLabel>}
      <View
        style={{
          flexDirection: 'row',
          alignItems: multiline ? 'flex-start' : 'center',
          gap: space.md,
          minHeight: multiline ? 110 : big ? 68 : 58,
          borderRadius: radius.md,
          borderWidth: 2,
          borderColor: focused ? colors.accent : colors.line,
          backgroundColor: focused ? colors.bg : colors.soft,
          paddingHorizontal: 18,
        }}>
        {icon && <Icon name={icon} color={colors.inkMuted} />}
        {prefix && (
          <>
            <Text style={text} color={colors.inkMuted}>
              {prefix}
            </Text>
            <View style={{ width: 2, height: 28, backgroundColor: colors.line }} />
          </>
        )}
        <TextInput
          ref={ref}
          accessibilityLabel={label}
          placeholderTextColor={colors.inkMuted}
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
            text,
            // The green border shows focus, so hide the browser's own ring.
            { flex: 1, minWidth: 0, color: colors.ink, outlineStyle: 'solid', outlineWidth: 0, paddingVertical: multiline ? 14 : 0, minHeight: multiline ? 106 : big ? 64 : 54, textAlignVertical: multiline ? 'top' : 'center' },
            style,
          ]}
        />
      </View>
    </View>
  );
}

/** A labelled on/off switch row. */
export function ToggleRow({ label, hint, value, onChange }: { label: string; hint?: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14 }}>
      <View style={{ flex: 1 }}>
        <Text variant="bodyStrong" style={{ fontSize: 18 }}>
          {label}
        </Text>
        {hint && <Text color={colors.inkMuted} style={{ fontSize: 16 }}>{hint}</Text>}
      </View>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: colors.accent, false: colors.off }} thumbColor={colors.onAccent} ios_backgroundColor={colors.off} accessibilityLabel={label} {...{ activeThumbColor: colors.onAccent }} />
    </View>
  );
}

const THUMB = 31;

/** Slider that snaps to a short list of values, e.g. 10, 25, 50 and 100 km. */
export function StopSlider<T extends number>({ stops, value, onChange, label, unit }: { stops: readonly T[]; value: T; onChange: (v: T) => void; label: string; unit: string }) {
  const [width, setWidth] = useState(0);
  const last = stops.length - 1;
  // A value that isn't one of the stops (set by an older app) sits on the next one up.
  const index = Math.max(0, stops.findIndex((s) => s >= value));
  const pick = (i: number) => {
    const next = stops[Math.max(0, Math.min(last, i))];
    if (next !== value) onChange(next);
  };
  const usable = Math.max(1, width - THUMB);
  const at = (index / last) * usable;
  const fromTouch = (x: number) => pick(Math.round(((x - THUMB / 2) / usable) * last));
  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ text: `${value} ${unit}` }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => pick(index + (e.nativeEvent.actionName === 'increment' ? 1 : -1))}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false}
      onResponderGrant={(e) => fromTouch(e.nativeEvent.locationX)}
      onResponderMove={(e) => fromTouch(e.nativeEvent.locationX)}
      style={{ height: 44, justifyContent: 'center' }}>
      <View pointerEvents="none" style={{ height: 7, borderRadius: 4, backgroundColor: colors.bg }}>
        <View style={{ height: 7, borderRadius: 4, width: at + THUMB / 2, backgroundColor: colors.accent }} />
      </View>
      <View pointerEvents="none" style={{ position: 'absolute', left: at, width: THUMB, height: THUMB, borderRadius: THUMB / 2, backgroundColor: colors.pop, borderWidth: 4, borderColor: colors.bg, boxShadow: '0 1px 5px rgba(0,0,0,0.3)' }} />
    </View>
  );
}
