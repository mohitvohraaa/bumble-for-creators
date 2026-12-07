/**
 * One creator in the Discover deck.
 *
 * - Top: the shot. Full-bleed reel (plays only on the top card) or poster,
 *   framed like a viewfinder, with name, roles, distance and the match %
 *   on a focus ring.
 * - Scroll down inside the card (Bumble) for prompts, basics, skills and
 *   credits; each likeable section has its own heart (Hinge).
 * - Pass and Collab float at the bottom (Inthecircle).
 */
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';

import { roleLine, townName } from '@/features/creator/format';
import { Hero } from '@/features/creator/media';
import { LikeButton, ProfileSections, type OnLike } from '@/features/creator/sections';
import type { Match } from '@/matching/score';
import { Button, colors, FocusRing, Icon, PressableScale, space, Text } from '@/ui';

import type { CardControls } from './SwipeDeck';

const ACTIONS_HEIGHT = 104;

export function CreatorSwipeCard({ match, controls, onLike }: { match: Match; controls: CardControls; onLike: OnLike }) {
  const { creator } = match;
  const like: OnLike | undefined = controls.active ? onLike : undefined;
  const heroSection = creator.reel ? 'reel' : 'profile';

  return (
    <View style={{ flex: 1 }}>
      <ScrollView showsVerticalScrollIndicator={false} scrollEnabled={controls.active} contentContainerStyle={{ paddingBottom: ACTIONS_HEIGHT + space.lg }}>
        <Hero creator={creator} height={controls.height * 0.78} active={controls.active} actions={like && <LikeButton label={heroSection} onPress={() => like(heroSection)} />}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: space.md }}>
            <View style={{ flex: 1, gap: 6 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                <Text variant="hero" numberOfLines={2} style={{ flexShrink: 1 }}>
                  {creator.name}
                </Text>
                {creator.verificationTier >= 2 && <Icon name="verified" size={22} color={colors.like} />}
              </View>
              <Text variant="heading" color={colors.ink}>
                {roleLine(creator)}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                <Icon name={match.remote ? 'globe' : 'location'} size={14} color={colors.inkMuted} />
                <Text variant="caption" color={colors.inkMuted}>
                  {match.remote ? 'Online collab' : match.band.label} · {townName(creator.townId)}
                </Text>
              </View>
            </View>
            <FocusRing value={match.score} size={70} />
          </View>
        </Hero>

        <View style={{ padding: space.md, gap: space.md }}>
          <ProfileSections creator={creator} match={match} onLike={like} />
          <Button label="Open full profile" variant="secondary" icon="info" onPress={() => router.push(`/creator/${creator.id}`)} />
        </View>
      </ScrollView>

      {/* Floating actions over a fade, so they never sit on top of text. */}
      <LinearGradient
        pointerEvents="box-none"
        colors={['rgba(17,18,23,0)', 'rgba(17,18,23,0.92)', colors.surface]}
        locations={[0, 0.45, 1]}
        style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: ACTIONS_HEIGHT, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: space.xl, paddingTop: space.lg }}>
        <ActionButton kind="pass" onPress={() => controls.swipe('left')} />
        <ActionButton kind="collab" onPress={() => controls.swipe('right')} />
      </LinearGradient>
    </View>
  );
}

/** The two big round controls: lit discs with a glass highlight. */
function ActionButton({ kind, onPress }: { kind: 'pass' | 'collab'; onPress: () => void }) {
  const collab = kind === 'collab';
  const size = collab ? 70 : 60;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={collab ? 'Collab' : 'Pass'}
      onPress={onPress}
      scaleTo={0.88}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        backgroundColor: collab ? colors.accent : colors.surfaceRaised,
        borderWidth: 1,
        borderColor: collab ? colors.accentPressed : 'rgba(255,77,106,0.45)',
        borderTopColor: 'rgba(255,255,255,0.32)',
      }}>
      <LinearGradient pointerEvents="none" colors={['rgba(255,255,255,0.25)', 'rgba(255,255,255,0)', 'rgba(0,0,0,0.2)']} locations={[0, 0.5, 1]} style={StyleSheet.absoluteFill} />
      <Icon name={collab ? 'heart' : 'close'} size={collab ? 30 : 26} color={collab ? colors.onAccent : colors.pass} />
    </PressableScale>
  );
}
