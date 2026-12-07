/**
 * SwipeDeck: a Tinder-style stack of cards. Drag right to like, left to
 * pass, with LIKE / PASS stamps that fade in as you drag.
 *
 * It only knows about gestures and animation. What a card looks like and
 * what a swipe means are decided by the caller through `renderCard` and
 * `onSwipe`, so the same deck could stack posts or events later.
 *
 * How it works:
 * - Only the top card listens for drags. Vertical drags fall through to a
 *   ScrollView inside the card (failOffsetY), so cards can scroll.
 * - The gesture runs on the UI thread (a Reanimated "worklet") for 60 fps,
 *   then `scheduleOnRN` hands the result back to normal React code.
 * - Each top card is keyed by item, so it mounts fresh with its own
 *   animation values; no state leaks from the previous card.
 */
import * as Haptics from 'expo-haptics';
import { useEffect, useState, type ReactNode } from 'react';
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { Extrapolation, interpolate, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { colors, radius, Text } from '@/ui';

export type SwipeDirection = 'left' | 'right';

export type CardControls = {
  /** True for the card on top (play its video, enable its buttons). */
  active: boolean;
  /** Fly the card off in a direction, as if swiped. Use for buttons. */
  swipe: (direction: SwipeDirection) => void;
  /** Card size, for layouts that depend on it (e.g. hero height). */
  height: number;
};

type Props<T> = {
  items: T[];
  keyOf: (item: T) => string;
  renderCard: (item: T, controls: CardControls) => ReactNode;
  onSwipe: (item: T, direction: SwipeDirection) => void;
  /** Shown when there are no cards left. */
  empty: ReactNode;
};

const BACK_SCALE = 0.95;

export function SwipeDeck<T>({ items, keyOf, renderCard, onSwipe, empty }: Props<T>) {
  const [height, setHeight] = useState(0);
  const [top, next] = items;

  return (
    <View style={{ flex: 1 }} onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
      {height > 0 && !top && empty}
      {height > 0 && next !== undefined && (
        <View key={keyOf(next)} pointerEvents="none" style={[StyleSheet.absoluteFill, styles.card, { transform: [{ scale: BACK_SCALE }, { translateY: 14 }] }]}>
          {renderCard(next, { active: false, swipe: () => {}, height })}
        </View>
      )}
      {height > 0 && top !== undefined && (
        <TopCard key={keyOf(top)} onSwiped={(dir) => onSwipe(top, dir)}>
          {(swipe) => renderCard(top, { active: true, swipe, height })}
        </TopCard>
      )}
    </View>
  );
}

function TopCard({ onSwiped, children }: { onSwiped: (dir: SwipeDirection) => void; children: (swipe: (dir: SwipeDirection) => void) => ReactNode }) {
  const { width } = useWindowDimensions();
  const threshold = width * 0.28;
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const enter = useSharedValue(BACK_SCALE);
  const leaving = useSharedValue(false);

  // Grow from the "back card" size into place, so the swap looks continuous.
  useEffect(() => {
    enter.value = withSpring(1, { damping: 18, stiffness: 220 });
  }, [enter]);

  const finish = (dir: SwipeDirection) => {
    if (Platform.OS !== 'web') Haptics.impactAsync(dir === 'right' ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light);
    onSwiped(dir);
  };

  function flyOff(dir: SwipeDirection) {
    'worklet';
    if (leaving.value) return;
    leaving.value = true;
    x.value = withTiming((dir === 'right' ? 1 : -1) * width * 1.5, { duration: 260 }, (done) => {
      if (done) scheduleOnRN(finish, dir);
    });
  }

  const pan = usePanGesture({
    activeOffsetX: [-15, 15],
    failOffsetY: [-15, 15],
    onUpdate: (e) => {
      x.value = e.translationX;
      y.value = e.translationY * 0.2;
    },
    onDeactivate: (e) => {
      const fast = Math.abs(e.velocityX) > 900;
      if (Math.abs(x.value) > threshold || fast) {
        const goingRight = Math.abs(x.value) > threshold ? x.value > 0 : e.velocityX > 0;
        flyOff(goingRight ? 'right' : 'left');
      } else {
        x.value = withSpring(0);
        y.value = withSpring(0);
      }
    },
  });

  const cardStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: x.value },
      { translateY: y.value },
      { rotate: `${interpolate(x.value, [-width, 0, width], [-10, 0, 10])}deg` },
      { scale: enter.value },
    ],
  }));
  const likeStamp = useAnimatedStyle(() => ({ opacity: interpolate(x.value, [20, threshold], [0, 1], Extrapolation.CLAMP) }));
  const passStamp = useAnimatedStyle(() => ({ opacity: interpolate(x.value, [-threshold, -20], [1, 0], Extrapolation.CLAMP) }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.card, cardStyle]}>
        {children(flyOff)}
        <Animated.View pointerEvents="none" style={[styles.stamp, { left: 24, borderColor: colors.like, transform: [{ rotate: '-14deg' }] }, likeStamp]}>
          <Text variant="hero" color={colors.like}>
            COLLAB
          </Text>
        </Animated.View>
        <Animated.View pointerEvents="none" style={[styles.stamp, { right: 24, borderColor: colors.pass, transform: [{ rotate: '14deg' }] }, passStamp]}>
          <Text variant="hero" color={colors.pass}>
            PASS
          </Text>
        </Animated.View>
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.xl,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
  },
  stamp: {
    position: 'absolute',
    top: 48,
    borderWidth: 4,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 2,
  },
});
