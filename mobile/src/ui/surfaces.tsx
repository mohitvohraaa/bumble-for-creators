/**
 * Touch and media basics shared by every screen.
 *
 * - PressableScale: every tappable thing sinks a little under your finger.
 * - Photo: a picture that fades in and is cached on the phone.
 * - PhotoFade: the dark gradient at the bottom of a photo, so white text
 *   on top of it is always readable.
 */
import { Image, type ImageStyle } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { API_URL } from '@/api/client';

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

/** Cropped towards the top, where faces are. `source` is an address, a path on our server, or a bundled picture. */
export function Photo({ source, style }: { source: string | number; style?: StyleProp<ImageStyle> }) {
  const src = typeof source !== 'string' ? source : // bundled: a number on phones, an object on web
    { uri: source.startsWith('/v1/') ? API_URL + source : source };
  return <Image source={src} style={[{ backgroundColor: colors.tint }, style]} contentFit="cover" contentPosition={{ top: '20%', left: '50%' }} transition={200} cachePolicy="memory-disk" />;
}

/** Bottom-up dark fade over a photo. `height` is how far up it reaches. */
export function PhotoFade({ height }: { height: number | `${number}%` }) {
  return <LinearGradient pointerEvents="none" colors={['rgba(0,0,0,0)', colors.photoShade]} locations={[0, 0.75]} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height }} />;
}
