/**
 * The Velora mark: two pills leaning together into a V, two people meeting.
 * VeePhotos is the same shape with two faces in it (welcome, match).
 */
import { View } from 'react-native';

import { Photo } from './surfaces';
import { Text } from './text';
import { colors } from './theme';

/** `size` is the height. `flat` draws it in one colour, e.g. for a tab that isn't selected. */
export function Mark({ size = 28, onGreen, flat }: { size?: number; onGreen?: boolean; flat?: string }) {
  const u = size / 28;
  const pill = (turn: string, color: string) => (
    <View style={{ position: 'absolute', bottom: 0, left: 9.5 * u, width: 11 * u, height: 27 * u, borderRadius: 9 * u, backgroundColor: color, transformOrigin: '50% 88%', transform: [{ rotate: turn }] }} />
  );
  return (
    <View style={{ width: 30 * u, height: size }}>
      {pill('-27deg', flat ?? (onGreen ? colors.onAccent : colors.accent))}
      {pill('27deg', flat ?? colors.pop)}
    </View>
  );
}

export function Logo({ size = 28, onGreen }: { size?: number; onGreen?: boolean }) {
  return (
    <View accessible accessibilityRole="header" accessibilityLabel="Velora" style={{ flexDirection: 'row', alignItems: 'center', gap: size * 0.28 }}>
      <Mark size={size} onGreen={onGreen} />
      <Text variant="title" color={onGreen ? colors.onAccent : colors.ink} style={{ fontSize: size * 1.1, lineHeight: size * 1.3, letterSpacing: -size * 0.03 }}>
        velora
      </Text>
    </View>
  );
}

const TILT = 18;
/** Width of the green gap between the two photos. */
const RING = 7;

/** Two photos leaning into a V, on a green screen. A missing photo shows the person's initial. */
export function VeePhotos({ left, right, height }: { left: Face; right: Face; height: number }) {
  const width = height * 0.46;
  const arm = (face: Face, side: -1 | 1) => {
    const ring = side === 1 ? RING : 0;
    return (
      <View
        style={{
          position: 'absolute',
          bottom: -ring,
          left: '50%',
          width: width + ring * 2,
          height: height + ring * 2,
          marginLeft: -width / 2 - ring,
          borderWidth: ring,
          borderColor: colors.accent,
          borderRadius: width,
          overflow: 'hidden',
          backgroundColor: colors.tint,
          transformOrigin: [width / 2 + ring, height + ring, 0],
          transform: [{ translateX: side * height * 0.107 }, { rotate: `${side * TILT}deg` }],
        }}>
        {/* Turned back so the person stays upright, and bigger so the corners stay filled. */}
        <View style={{ position: 'absolute', left: -width * 0.25, top: -width * 0.06, width: width * 1.5, height: height * 1.12, transform: [{ rotate: `${-side * TILT}deg` }], alignItems: 'center', justifyContent: 'center' }}>
          {face.photo ? <Photo source={face.photo} style={{ width: '100%', height: '100%' }} /> : <Text variant="poster" style={{ fontSize: width * 0.6, lineHeight: width * 0.75 }}>{face.name[0]?.toUpperCase()}</Text>}
        </View>
      </View>
    );
  };
  return (
    <View style={{ height, alignSelf: 'stretch' }} accessible={false} importantForAccessibility="no-hide-descendants" aria-hidden>
      {arm(left, -1)}
      {arm(right, 1)}
    </View>
  );
}

type Face = { name: string; photo?: string | number };
