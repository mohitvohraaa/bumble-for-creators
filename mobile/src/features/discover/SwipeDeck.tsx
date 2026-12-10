/**
 * SwipeDeck: a stack of cards. Drag right to connect, left to skip.
 *
 * It only knows about gestures and animation. What a card looks like and
 * what a swipe means are decided by the caller (`renderCard`, `onSwipe`),
 * so the same deck could stack posts or events later. Buttons elsewhere
 * can swipe the top card through `swipeRef`.
 *
 * The motion:
 * - The top card follows your finger and tilts, with a Tinder-style stamp
 *   ("CONNECT" or "SKIP") fading in as you drag.
 * - The next card waits behind, slightly smaller, and grows into place as
 *   the top one leaves.
 * - Released past the threshold (or flicked), the card flies off;
 *   otherwise it springs back.
 *
 * How it works:
 * - Only the top card listens for drags. Vertical drags fall through to a
 *   ScrollView inside the card (failOffsetY), so cards can scroll.
 * - The gesture runs on the UI thread (a Reanimated "worklet") for 60 fps,
 *   then `scheduleOnRN` hands the result back to normal React code.
 * - `progress` (0 → 1 as the top card leaves) is shared with the card
 *   behind, so it can move forward in step.
 */
import * as Haptics from "expo-haptics";
import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { Platform, StyleSheet, useWindowDimensions, View } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { colors, radius, springs, Text } from "@/ui";

export type SwipeDirection = "left" | "right";
export type Swipe = (direction: SwipeDirection) => void;

export type CardControls = {
  /** True for the card on top (enable its buttons and media). */
  active: boolean;
  /** Card size, for layouts that depend on it (e.g. cover photo height). */
  height: number;
};

type Props<T> = {
  items: T[];
  keyOf: (item: T) => string;
  renderCard: (item: T, controls: CardControls) => ReactNode;
  onSwipe: (item: T, direction: SwipeDirection) => void;
  /** Shown when there are no cards left. */
  empty: ReactNode;
  /** Filled with a function that flies the top card off as if dragged (for buttons). */
  swipeRef?: RefObject<Swipe | null>;
};

/** How many cards are mounted (top + the one waiting). */
const DEPTH = 2;

export function SwipeDeck<T>({
  items,
  keyOf,
  renderCard,
  onSwipe,
  empty,
  swipeRef: outerRef,
}: Props<T>) {
  const [height, setHeight] = useState(0);
  const progress = useSharedValue(0);
  const ownRef = useRef<Swipe | null>(null);
  const swipeRef = outerRef ?? ownRef;
  const visible = items.slice(0, DEPTH);
  const [top] = visible;

  return (
    <View
      style={{ flex: 1 }}
      onLayout={(e) => setHeight(e.nativeEvent.layout.height)}
    >
      {height > 0 && !top && empty}
      {height > 0 &&
        visible
          .map((item, depth) =>
            depth === 0 ? (
              <TopCard
                key={keyOf(item)}
                progress={progress}
                swipeRef={swipeRef}
                onSwiped={(dir) => onSwipe(item, dir)}
              >
                {renderCard(item, { active: true, height })}
              </TopCard>
            ) : (
              <BackCard key={keyOf(item)} progress={progress}>
                {renderCard(item, { active: false, height })}
              </BackCard>
            ),
          )
          // Draw the deepest card first so the top card is on top.
          .reverse()}
    </View>
  );
}

/** The card waiting behind the top one. */
function BackCard({
  progress,
  children,
}: {
  progress: SharedValue<number>;
  children: ReactNode;
}) {
  const style = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 1], [0.5, 1]),
    transform: [{ scale: interpolate(progress.value, [0, 1], [0.93, 1]) }],
  }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, styles.card, style]}
    >
      {children}
    </Animated.View>
  );
}

function TopCard({
  progress,
  swipeRef,
  onSwiped,
  children,
}: {
  progress: SharedValue<number>;
  swipeRef: RefObject<Swipe | null>;
  onSwiped: (dir: SwipeDirection) => void;
  children: ReactNode;
}) {
  const { width } = useWindowDimensions();
  const threshold = width * 0.28;
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const leaving = useSharedValue(false);

  const finish = (dir: SwipeDirection) => {
    if (Platform.OS !== "web")
      Haptics.impactAsync(
        dir === "right"
          ? Haptics.ImpactFeedbackStyle.Medium
          : Haptics.ImpactFeedbackStyle.Light,
      );
    onSwiped(dir);
  };

  function flyOff(dir: SwipeDirection) {
    "worklet";
    if (leaving.value) return;
    leaving.set(true);
    progress.set(withTiming(1, { duration: 260 }));
    x.set(
      withTiming(
        (dir === "right" ? 1 : -1) * width * 1.5,
        { duration: 260 },
        (done) => {
          if (done) scheduleOnRN(finish, dir);
        },
      ),
    );
  }

  // This card just arrived on top: the card behind starts from rest, and
  // the buttons under the deck now swipe this card.
  useEffect(() => {
    progress.set(0);
    swipeRef.current = flyOff;
  });

  const pan = usePanGesture({
    activeOffsetX: [-12, 12],
    failOffsetY: [-14, 14],
    onUpdate: (e) => {
      x.set(e.translationX);
      y.set(e.translationY * 0.2);
      progress.set(Math.min(1, Math.abs(e.translationX) / (threshold * 1.6)));
    },
    onDeactivate: (e) => {
      const fast = Math.abs(e.velocityX) > 900;
      if (Math.abs(x.value) > threshold || fast) {
        const goingRight =
          Math.abs(x.value) > threshold ? x.value > 0 : e.velocityX > 0;
        flyOff(goingRight ? "right" : "left");
      } else {
        x.set(withSpring(0, springs.settle));
        y.set(withSpring(0, springs.settle));
        progress.set(withSpring(0, springs.settle));
      }
    },
  });

  const cardStyle = useAnimatedStyle(() => ({
    transform: [
      { perspective: 1200 },
      { translateX: x.value },
      { translateY: y.value },
      {
        rotateY: `${interpolate(x.value, [-width, 0, width], [10, 0, -10])}deg`,
      },
      { rotateZ: `${interpolate(x.value, [-width, 0, width], [-9, 0, 9])}deg` },
    ],
  }));
  const connect = useAnimatedStyle(() => ({
    opacity: interpolate(x.value, [20, threshold], [0, 1], Extrapolation.CLAMP),
  }));
  const skip = useAnimatedStyle(() => ({
    opacity: interpolate(
      x.value,
      [-threshold, -20],
      [1, 0],
      Extrapolation.CLAMP,
    ),
  }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.card, cardStyle]}>
        {children}
        <Stamp
          label="CONNECT"
          color={colors.like}
          side="left"
          style={connect}
        />
        <Stamp label="SKIP" color={colors.pass} side="right" style={skip} />
      </Animated.View>
    </GestureDetector>
  );
}

/** Tinder's stamp: a tilted, outlined word in a top corner. */
function Stamp({
  label,
  color,
  side,
  style,
}: {
  label: string;
  color: string;
  side: "left" | "right";
  style: ReturnType<typeof useAnimatedStyle>;
}) {
  const place =
    side === "left"
      ? { left: 24, transform: [{ rotate: "-14deg" }] }
      : { right: 24, transform: [{ rotate: "14deg" }] };
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: "absolute",
          top: 64,
          borderWidth: 4,
          borderColor: color,
          borderRadius: radius.sm,
          paddingHorizontal: 12,
          paddingVertical: 2,
        },
        place,
        style,
      ]}
    >
      <Text
        style={{
          fontSize: 34,
          lineHeight: 42,
          fontWeight: "900",
          letterSpacing: 1,
        }}
        color={color}
      >
        {label}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.xl,
    overflow: "hidden",
    backgroundColor: colors.surface,
  },
});
