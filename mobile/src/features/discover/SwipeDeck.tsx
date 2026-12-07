/**
 * SwipeDeck: a 3D stack of cards. Drag right to collab, left to pass.
 *
 * It only knows about gestures and animation. What a card looks like and
 * what a swipe means are decided by the caller through `renderCard` and
 * `onSwipe`, so the same deck could stack posts or events later.
 *
 * The motion:
 * - Cards sit in a stack that recedes into the screen (perspective, each
 *   one smaller, higher and dimmer). As you drag the top card, the ones
 *   behind move up a step, so the stack "breathes" with your finger.
 * - The top card swings in 3D around its vertical axis, its rim lights
 *   green (collab) or red (pass), and the glass sheen slides across it.
 * - Released past the threshold (or flicked), it flies off; otherwise it
 *   springs back.
 *
 * How it works:
 * - Only the top card listens for drags. Vertical drags fall through to a
 *   ScrollView inside the card (failOffsetY), so cards can scroll.
 * - The gesture runs on the UI thread (a Reanimated "worklet") for 60 fps,
 *   then `scheduleOnRN` hands the result back to normal React code.
 * - `progress` (0 → 1 as the top card leaves) is shared with the cards
 *   behind, so they can move forward in step.
 */
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState, type ReactNode } from 'react';
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  interpolate,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { colors, fonts, radius, springs, Text } from '@/ui';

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

/** How many cards are visible in the stack (top + behind). */
const DEPTH = 3;
const PERSPECTIVE = 1100;

export function SwipeDeck<T>({ items, keyOf, renderCard, onSwipe, empty }: Props<T>) {
  const [height, setHeight] = useState(0);
  const progress = useSharedValue(0);
  const visible = items.slice(0, DEPTH);
  const [top] = visible;

  return (
    <View style={{ flex: 1 }} onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
      {height > 0 && !top && empty}
      {height > 0 &&
        visible
          .map((item, depth) =>
            depth === 0 ? (
              <TopCard key={keyOf(item)} progress={progress} onSwiped={(dir) => onSwipe(item, dir)}>
                {(swipe) => renderCard(item, { active: true, swipe, height })}
              </TopCard>
            ) : (
              <BackCard key={keyOf(item)} depth={depth} progress={progress} height={height}>
                {renderCard(item, { active: false, swipe: () => {}, height })}
              </BackCard>
            ),
          )
          // Draw the deepest card first so the top card is on top.
          .reverse()}
    </View>
  );
}

/** A card waiting in the stack. `depth` 1 is just behind the top card. */
function BackCard({ depth, progress, height, children }: { depth: number; progress: SharedValue<number>; height: number; children: ReactNode }) {
  // Scaling shrinks a card about its centre, so lift it by that much plus a visible step.
  const SCALE_STEP = 0.05;
  const lift = height * (SCALE_STEP / 2) + 15;
  const style = useAnimatedStyle(() => {
    const d = depth - progress.value; // moves one step forward as the top card leaves
    return {
      opacity: interpolate(d, [0, 1, 2, 3], [1, 0.75, 0.4, 0], Extrapolation.CLAMP),
      transform: [
        { perspective: PERSPECTIVE },
        { translateY: -d * lift },
        { scale: 1 - d * SCALE_STEP },
        { rotateX: `${d * 4}deg` },
      ],
    };
  });
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.card, style]}>
      {children}
      {/* Cards further back sit in shadow. */}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(8,9,11,0.35)' }]} />
    </Animated.View>
  );
}

function TopCard({
  progress,
  onSwiped,
  children,
}: {
  progress: SharedValue<number>;
  onSwiped: (dir: SwipeDirection) => void;
  children: (swipe: (dir: SwipeDirection) => void) => ReactNode;
}) {
  const { width } = useWindowDimensions();
  const threshold = width * 0.28;
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const leaving = useSharedValue(false);

  // This card just arrived on top: the stack behind starts from rest.
  useEffect(() => {
    progress.set(0);
  }, [progress]);

  const finish = (dir: SwipeDirection) => {
    if (Platform.OS !== 'web') Haptics.impactAsync(dir === 'right' ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light);
    onSwiped(dir);
  };

  function flyOff(dir: SwipeDirection) {
    'worklet';
    if (leaving.value) return;
    leaving.set(true);
    progress.set(withTiming(1, { duration: 280 }));
    x.set(withTiming((dir === 'right' ? 1 : -1) * width * 1.4, { duration: 280 }, (done) => {
      if (done) scheduleOnRN(finish, dir);
    }));
  }

  const pan = usePanGesture({
    activeOffsetX: [-12, 12],
    failOffsetY: [-14, 14],
    onUpdate: (e) => {
      x.set(e.translationX);
      y.set(e.translationY * 0.15);
      progress.set(Math.min(1, Math.abs(e.translationX) / (threshold * 1.6)));
    },
    onDeactivate: (e) => {
      const fast = Math.abs(e.velocityX) > 900;
      if (Math.abs(x.value) > threshold || fast) {
        const goingRight = Math.abs(x.value) > threshold ? x.value > 0 : e.velocityX > 0;
        flyOff(goingRight ? 'right' : 'left');
      } else {
        x.set(withSpring(0, springs.settle));
        y.set(withSpring(0, springs.settle));
        progress.set(withSpring(0, springs.settle));
      }
    },
  });

  const cardStyle = useAnimatedStyle(() => ({
    borderColor: interpolateColor(x.value, [-threshold, 0, threshold], [colors.pass, colors.line, colors.like]),
    transform: [
      { perspective: PERSPECTIVE },
      { translateX: x.value },
      { translateY: y.value },
      { rotateY: `${interpolate(x.value, [-width, 0, width], [22, 0, -22])}deg` },
      { rotateZ: `${interpolate(x.value, [-width, 0, width], [-7, 0, 7])}deg` },
    ],
  }));
  // The glass sheen slides the opposite way, as light would across a turning slab.
  const sheen = useAnimatedStyle(() => ({
    opacity: interpolate(Math.abs(x.value), [0, threshold], [0.5, 1], Extrapolation.CLAMP),
    transform: [{ translateX: interpolate(x.value, [-width, width], [width * 0.5, -width * 0.5]) }],
  }));
  const collab = useAnimatedStyle(() => ({ opacity: interpolate(x.value, [24, threshold], [0, 1], Extrapolation.CLAMP) }));
  const pass = useAnimatedStyle(() => ({ opacity: interpolate(x.value, [-threshold, -24], [1, 0], Extrapolation.CLAMP) }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.card, styles.top, cardStyle]}>
        {children(flyOff)}
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, sheen]}>
          <LinearGradient colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.07)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0.2 }} end={{ x: 1, y: 0.8 }} style={StyleSheet.absoluteFill} />
        </Animated.View>
        <Stamp label="COLLAB" color={colors.like} style={collab} />
        <Stamp label="PASS" color={colors.pass} style={pass} />
      </Animated.View>
    </GestureDetector>
  );
}

/** The decision, framed like a focus box in the viewfinder. */
function Stamp({ label, color, style }: { label: string; color: string; style: ReturnType<typeof useAnimatedStyle> }) {
  const corner = { position: 'absolute' as const, width: 18, height: 18, borderColor: color };
  return (
    <Animated.View pointerEvents="none" style={[styles.stampWrap, style]}>
      <View style={{ paddingHorizontal: 22, paddingVertical: 12 }}>
        <View style={[corner, { top: 0, left: 0, borderTopWidth: 3, borderLeftWidth: 3 }]} />
        <View style={[corner, { top: 0, right: 0, borderTopWidth: 3, borderRightWidth: 3 }]} />
        <View style={[corner, { bottom: 0, left: 0, borderBottomWidth: 3, borderLeftWidth: 3 }]} />
        <View style={[corner, { bottom: 0, right: 0, borderBottomWidth: 3, borderRightWidth: 3 }]} />
        <Text style={{ fontFamily: fonts.display, fontSize: 40, lineHeight: 46, letterSpacing: 1 }} color={color}>
          {label}
        </Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.xl,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderTopColor: colors.edgeLight,
  },
  top: {
    borderWidth: 1.5,
  },
  stampWrap: {
    position: 'absolute',
    top: '26%',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
});
