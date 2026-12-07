/**
 * Materials and motion: the pieces that make the app feel physical.
 *
 * - PressableScale: every tappable thing sinks a little under your finger.
 * - Glass: a slab lit from the top-left (light top edge, dark bottom edge,
 *   a faint sheen). Cards, sheets and bars are made of it.
 * - Backdrop: the two lights of the scene, very soft, behind every screen.
 * - Brackets: viewfinder corner marks that frame a shot.
 * - FocusRing: the match % drawn as a lens focus ring.
 */
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import Svg, { Circle, Defs, Line, RadialGradient, Rect, Stop } from 'react-native-svg';

import { Text } from './text';
import { colors, fonts, radius, springs } from './theme';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

// ---------- PressableScale ----------

type PressableScaleProps = Omit<PressableProps, 'style'> & { style?: StyleProp<ViewStyle>; scaleTo?: number; children?: ReactNode };

export function PressableScale({ style, scaleTo = 0.96, onPressIn, onPressOut, disabled, children, ...rest }: PressableScaleProps) {
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <AnimatedPressable
      {...rest}
      disabled={disabled}
      onPressIn={(e) => {
        scale.set(withSpring(scaleTo, springs.press));
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        scale.set(withSpring(1, springs.press));
        onPressOut?.(e);
      }}
      style={[style, animated]}>
      {children}
    </AnimatedPressable>
  );
}

// ---------- Glass ----------

export const glassStyle: ViewStyle = {
  backgroundColor: colors.surface,
  borderRadius: radius.lg,
  borderWidth: 1,
  borderColor: colors.line,
  borderTopColor: colors.edgeLight,
  borderBottomColor: colors.edgeDark,
  overflow: 'hidden',
};

/** The faint diagonal sheen on a glass slab. Put it first inside the slab. */
export function Sheen({ strength = 0.06 }: { strength?: number }) {
  return (
    <LinearGradient
      pointerEvents="none"
      colors={[`rgba(255,255,255,${strength})`, 'rgba(255,255,255,0)']}
      start={{ x: 0, y: 0 }}
      end={{ x: 0.7, y: 0.6 }}
      style={StyleSheet.absoluteFill}
    />
  );
}

export function Glass({ children, style, onPress }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) {
  if (onPress) {
    return (
      <PressableScale onPress={onPress} scaleTo={0.985} style={[glassStyle, style]}>
        <Sheen />
        {children}
      </PressableScale>
    );
  }
  return (
    <View style={[glassStyle, style]}>
      <Sheen />
      {children}
    </View>
  );
}

// ---------- Backdrop ----------

/** The scene's two lights. Static on purpose: it costs nothing to draw. */
export function Backdrop() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%">
        <Defs>
          <RadialGradient id="key" cx="0%" cy="0%" r="75%">
            <Stop offset="0" stopColor={colors.accent} stopOpacity="0.16" />
            <Stop offset="1" stopColor={colors.accent} stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="rim" cx="100%" cy="100%" r="70%">
            <Stop offset="0" stopColor={colors.rim} stopOpacity="0.12" />
            <Stop offset="1" stopColor={colors.rim} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#key)" />
        <Rect width="100%" height="100%" fill="url(#rim)" />
      </Svg>
    </View>
  );
}

// ---------- Brackets ----------

/** Viewfinder corner marks. `inset` is the distance from the frame's edge. */
export function Brackets({ color = 'rgba(255,255,255,0.7)', size = 22, inset = 14, thickness = 2 }: { color?: string; size?: number; inset?: number; thickness?: number }) {
  const arm = (pos: ViewStyle, h: boolean): ViewStyle => ({ position: 'absolute', backgroundColor: color, width: h ? size : thickness, height: h ? thickness : size, ...pos });
  const corners: [ViewStyle, ViewStyle][] = [
    [arm({ top: inset, left: inset }, true), arm({ top: inset, left: inset }, false)],
    [arm({ top: inset, right: inset }, true), arm({ top: inset, right: inset }, false)],
    [arm({ bottom: inset, left: inset }, true), arm({ bottom: inset, left: inset }, false)],
    [arm({ bottom: inset, right: inset }, true), arm({ bottom: inset, right: inset }, false)],
  ];
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {corners.flat().map((s, i) => (
        <View key={i} style={s} />
      ))}
    </View>
  );
}

// ---------- FocusRing ----------

/** Match score as a lens focus ring: ticks all round, lit up to the score. */
export function FocusRing({ value, size = 64 }: { value: number; size?: number }) {
  const ticks = 40;
  const c = size / 2;
  const outer = c - 2;
  const inner = c - 7;
  const lit = Math.round((value / 100) * ticks);
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }} accessibilityLabel={`${value}% match`}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle cx={c} cy={c} r={inner - 3} fill="rgba(8,9,11,0.55)" />
        {Array.from({ length: ticks }, (_, i) => {
          const a = (i / ticks) * Math.PI * 2 - Math.PI / 2;
          const on = i < lit;
          const long = i % 5 === 0;
          const r1 = long ? inner - 2 : inner;
          return (
            <Line
              key={i}
              x1={c + Math.cos(a) * r1}
              y1={c + Math.sin(a) * r1}
              x2={c + Math.cos(a) * outer}
              y2={c + Math.sin(a) * outer}
              stroke={on ? colors.accent : 'rgba(255,255,255,0.22)'}
              strokeWidth={long ? 2 : 1.4}
              strokeLinecap="round"
            />
          );
        })}
      </Svg>
      <Text style={{ fontFamily: fonts.display, fontSize: size * 0.3, lineHeight: size * 0.34 }}>{value}</Text>
      <Text style={{ fontSize: 8, lineHeight: 10, fontWeight: '700', marginTop: -1 }} color={colors.inkMuted}>
        MATCH
      </Text>
    </View>
  );
}
