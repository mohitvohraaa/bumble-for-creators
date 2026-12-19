/**
 * Touch and media basics shared by every screen.
 *
 * - PressableScale: every tappable thing sinks a little under your finger.
 * - Photo: a remote picture that fades in and is cached on the phone.
 * - PhotoFade: the dark gradient at the bottom of a photo, so white text
 *   on top of it is always readable.
 */
import { Image, type ImageStyle } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { colors, springs } from './theme';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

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

/** A remote photo, cached and faded in. */
export function Photo({ uri, style }: { uri: string; style?: StyleProp<ImageStyle> }) {
  return <Image source={{ uri }} style={[{ backgroundColor: colors.surfaceAlt }, style]} contentFit="cover" transition={200} cachePolicy="memory-disk" />;
}

/** Bottom-up dark fade over a photo. `height` is how far up it reaches. */
export function PhotoFade({ height, to = colors.bg }: { height: number | `${number}%`; to?: string }) {
  return <LinearGradient pointerEvents="none" colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.55)', to]} locations={[0, 0.55, 1]} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height }} />;
}
