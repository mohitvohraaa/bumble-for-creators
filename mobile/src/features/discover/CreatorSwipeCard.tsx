/**
 * One creator in the Discover deck.
 *
 * - Top: full-bleed reel (plays only on the top card) or a poster, with
 *   name, roles, distance band and match %.
 * - Scroll down inside the card (Bumble) for prompts, basics, skills and
 *   credits; each likeable section has its own heart (Hinge).
 * - Pass and Collab buttons float at the bottom (Inthecircle).
 */
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { View } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';

import { townName, roleLine } from '@/features/creator/format';
import { Hero } from '@/features/creator/media';
import { LikeButton, ProfileSections, type OnLike } from '@/features/creator/sections';
import type { Match } from '@/matching/score';
import { Button, colors, Icon, IconButton, Pill, space, Text } from '@/ui';

import type { CardControls } from './SwipeDeck';

const ACTIONS_HEIGHT = 96;

export function CreatorSwipeCard({ match, controls, onLike }: { match: Match; controls: CardControls; onLike: OnLike }) {
  const { creator } = match;
  const like: OnLike | undefined = controls.active ? onLike : undefined;

  return (
    <View style={{ flex: 1 }}>
      <ScrollView showsVerticalScrollIndicator={false} scrollEnabled={controls.active} contentContainerStyle={{ paddingBottom: ACTIONS_HEIGHT + space.lg }}>
        <Hero creator={creator} height={controls.height * 0.74} active={controls.active}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: space.md }}>
            <View style={{ flex: 1, gap: space.xs }}>
              <Pill label={`${match.score}% match`} icon="sparkle" color={colors.onAccent} background={colors.accent} />
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                <Text variant="hero" numberOfLines={1} style={{ flexShrink: 1 }}>
                  {creator.name}
                </Text>
                {creator.verificationTier >= 2 && <Icon name="verified" size={22} color={colors.like} />}
              </View>
              <Text variant="heading">{roleLine(creator)}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
                <Icon name={match.remote ? 'globe' : 'location'} size={14} color={colors.inkMuted} />
                <Text variant="caption" color={colors.inkMuted}>
                  {match.remote ? 'Online collab' : match.band.label} · {townName(creator.townId)}
                </Text>
              </View>
            </View>
            {like && <LikeButton label={creator.reel ? 'reel' : 'profile'} onPress={() => like(creator.reel ? 'reel' : 'profile')} />}
          </View>
        </Hero>

        <View style={{ padding: space.md, gap: space.md }}>
          <ProfileSections creator={creator} match={match} onLike={like} />
          <Button label="Open full profile" variant="secondary" icon="info" onPress={() => router.push(`/creator/${creator.id}`)} />
        </View>
      </ScrollView>

      {/* Floating actions (Inthecircle-style). */}
      <LinearGradient
        pointerEvents="box-none"
        colors={['transparent', colors.scrim, colors.bg]}
        style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: ACTIONS_HEIGHT + space.xl, paddingTop: space.xl, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: space.xxl }}>
        <IconButton icon="close" label="Pass" size={60} color={colors.pass} background={colors.surfaceRaised} border={colors.pass} onPress={() => controls.swipe('left')} />
        <IconButton icon="heart" label="Collab" size={68} color={colors.onAccent} background={colors.accent} border={colors.accent} onPress={() => controls.swipe('right')} />
      </LinearGradient>
    </View>
  );
}
