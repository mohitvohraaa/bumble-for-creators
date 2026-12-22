/**
 * Distance slider, Bumble/Hinge style: drag anywhere from 2 to 200 km.
 *
 * - Smooth, not in steps: the scale gives short distances more room (see
 *   ./distance-scale), and every value is a round number.
 * - While you drag, the thumb grows, a bubble shows the distance and
 *   `onPreview` lets the screen update its headline live. `onChange` runs
 *   once, when you let go, so the server gets one save rather than fifty.
 * - Tap anywhere on the track to jump there. A light haptic tick at 10, 25,
 *   50, 100 and 150 km and at both ends.
 */
import * as Haptics from 'expo-haptics';
import { useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

import { clampKm, crossesMark, DISTANCE_MAX_KM, DISTANCE_MILESTONES_KM, DISTANCE_MIN_KM, fractionOf, kmAt, stepKm } from './distance-scale';
import { Text } from './text';
import { colors, radius, springs } from './theme';

const THUMB = 30;
const TRACK = 6;
const BUBBLE_W = 76;
/** Height of the touch area; the track runs through its middle. */
const HEIGHT = 56;

type Props = {
  value: number;
  /** Called once, when you let go (or with a screen-reader step). */
  onChange: (km: number) => void;
  /** Called while dragging with the live value, and with null when you let go. */
  onPreview?: (km: number | null) => void;
  label: string;
};

export function DistanceSlider({ value, onChange, onPreview, label }: Props) {
  const [width, setWidth] = useState(0);
  const [live, setLive] = useState<number | null>(null);
  // The latest value during a drag; a ref because release can come before the next render.
  const liveRef = useRef<number | null>(null);
  const grow = useSharedValue(0);

  const km = live ?? clampKm(value);
  const usable = Math.max(1, width - THUMB);
  const at = fractionOf(km) * usable;

  const tick = () => {
    if (Platform.OS !== 'web') Haptics.selectionAsync();
  };

  const move = (x: number) => {
    const next = kmAt((x - THUMB / 2) / usable);
    const before = liveRef.current ?? clampKm(value);
    if (next === liveRef.current) return;
    if (crossesMark(before, next)) tick();
    liveRef.current = next;
    setLive(next);
    onPreview?.(next);
  };

  const start = (x: number) => {
    grow.set(withSpring(1, springs.press));
    move(x);
  };

  const end = () => {
    grow.set(withTiming(0, { duration: 160 }));
    const final = liveRef.current;
    liveRef.current = null;
    setLive(null);
    onPreview?.(null);
    if (final !== null && final !== value) onChange(final);
  };

  const step = (direction: 1 | -1) => {
    const next = stepKm(clampKm(value), direction);
    if (next !== value) onChange(next);
  };

  const thumbStyle = useAnimatedStyle(() => ({ transform: [{ scale: 1 + 0.18 * grow.value }] }));
  const bubbleStyle = useAnimatedStyle(() => ({
    opacity: grow.value,
    transform: [{ translateY: 6 * (1 - grow.value) }, { scale: 0.9 + 0.1 * grow.value }],
  }));

  // Keep the bubble on screen at both ends.
  const bubbleLeft = Math.min(Math.max(at + THUMB / 2 - BUBBLE_W / 2, 0), Math.max(0, width - BUBBLE_W));

  return (
    <View>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        accessibilityValue={{ min: DISTANCE_MIN_KM, max: DISTANCE_MAX_KM, now: km, text: `${km} km` }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => step(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderTerminationRequest={() => false}
        onResponderGrant={(e) => start(e.nativeEvent.locationX)}
        onResponderMove={(e) => move(e.nativeEvent.locationX)}
        onResponderRelease={end}
        onResponderTerminate={end}
        style={{ height: HEIGHT, justifyContent: 'center', marginTop: 34 }}>
        {/* Track, filled up to the thumb, with small marks at the milestones. */}
        <View pointerEvents="none" style={{ height: TRACK, borderRadius: TRACK / 2, marginHorizontal: THUMB / 2 - TRACK / 2, backgroundColor: colors.bg, overflow: 'hidden' }}>
          <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: at + TRACK / 2, backgroundColor: colors.accent }} />
        </View>
        {width > 0 &&
          DISTANCE_MILESTONES_KM.map((m) => {
            const left = fractionOf(m) * usable + THUMB / 2 - 2;
            return (
              <View
                key={m}
                pointerEvents="none"
                style={{ position: 'absolute', left, top: HEIGHT / 2 - 2, width: 4, height: 4, borderRadius: 2, backgroundColor: m <= km ? colors.onAccent : colors.line, opacity: m <= km ? 0.7 : 1 }}
              />
            );
          })}
        {/* Thumb: white with a green core, grows while held. */}
        <Animated.View
          pointerEvents="none"
          style={[
            {
              position: 'absolute',
              left: at,
              top: HEIGHT / 2 - THUMB / 2,
              width: THUMB,
              height: THUMB,
              borderRadius: THUMB / 2,
              backgroundColor: colors.bg,
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 2px 8px rgba(11,33,28,0.25)',
            },
            thumbStyle,
          ]}>
          <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: colors.accent }} />
        </Animated.View>
        {/* Bubble with the live distance, above the thumb while dragging. */}
        <Animated.View
          pointerEvents="none"
          style={[{ position: 'absolute', top: -30, left: bubbleLeft, width: BUBBLE_W, alignItems: 'center' }, bubbleStyle]}>
          <View style={{ backgroundColor: colors.accent, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 4 }}>
            <Text variant="bodyStrong" color={colors.onAccent}>
              {km} km
            </Text>
          </View>
        </Animated.View>
      </View>
      <View pointerEvents="none" style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text variant="caption" color={colors.inkMuted}>
          {DISTANCE_MIN_KM} km
        </Text>
        <Text variant="caption" color={colors.inkMuted}>
          {DISTANCE_MAX_KM} km
        </Text>
      </View>
    </View>
  );
}
