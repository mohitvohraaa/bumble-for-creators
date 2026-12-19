/**
 * One creator in the Discover deck, blended from the apps you picked:
 * - Inthecircle: a full photo with the name, match % and details on a dark
 *   fade at the bottom.
 * - Vampr: the purple headline ribbon at the top, skills and credits.
 * - Bumble: scroll down inside the card for the rest of the profile.
 * - Hinge: prompts and photos further down, each with its own heart.
 *
 * Skip and Connect live under the deck (see DiscoverScreen).
 */
import { router } from 'expo-router';
import { View } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';

import { compactCount, describe, roleLine, townName } from '@/features/creator/format';
import { HeadlineRibbon, PhotoHero } from '@/features/creator/media';
import { LikeButton, ProfileSections, type OnLike } from '@/features/creator/sections';
import type { Match } from '@/matching/score';
import { Button, colors, Icon, MatchPill, Pill, space, Text, type IconName } from '@/ui';

import type { CardControls } from './SwipeDeck';

export function CreatorSwipeCard({ match, controls, onLike }: { match: Match; controls: CardControls; onLike: OnLike }) {
  const { creator } = match;
  const like: OnLike | undefined = controls.active ? onLike : undefined;
  const followers = creator.platforms.reduce((sum, p) => sum + p.followers, 0);

  return (
    <ScrollView showsVerticalScrollIndicator={false} scrollEnabled={controls.active} style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: space.lg }}>
      <PhotoHero
        creator={creator}
        height={controls.height - 36}
        fadeTo={colors.surface}
        top={creator.headline ? <HeadlineRibbon text={creator.headline} /> : null}
        corner={like && <LikeButton label="photo" onPress={() => like('photo')} />}>
        <View style={{ gap: 5 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <Text variant="hero" numberOfLines={1} style={{ flexShrink: 1 }}>
              {creator.name}
            </Text>
            {creator.verificationTier >= 2 && <Icon name="verified" size={22} color={colors.accent} />}
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: colors.like }} />
            <Text variant="caption" color={colors.ink}>
              {roleLine(creator)}
            </Text>
          </View>
          {followers > 0 && (
            <Text variant="bodyStrong" color={colors.ink}>
              {compactCount(followers)} followers
            </Text>
          )}
          <View style={{ flexDirection: 'row', gap: space.sm, marginVertical: 2 }}>
            <MatchPill score={match.score} />
          </View>
          <Detail icon={match.remote ? 'globe' : 'location'} text={match.remote ? `${townName(creator.townId)}, works online` : `${townName(creator.townId)}, ${match.band.label.toLowerCase()}`} />
          <Detail icon="rupee" text={`Open to: ${describe.terms(creator)}`} />
          <View style={{ marginTop: 4 }}>
            <Pill label={describe.intention(creator)} color={colors.like} background="rgba(47,203,134,0.28)" />
          </View>
        </View>
      </PhotoHero>

      <View style={{ paddingHorizontal: space.md, gap: space.md }}>
        <ProfileSections creator={creator} match={match} onLike={like} mediaEnabled={controls.active} />
        <Button label="Open full profile" variant="secondary" onPress={() => router.push(`/creator/${creator.id}`)} />
      </View>
    </ScrollView>
  );
}

function Detail({ icon, text }: { icon: IconName; text: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <Icon name={icon} size={14} color={colors.inkMuted} />
      <Text variant="caption" color={colors.ink} numberOfLines={1}>
        {text}
      </Text>
    </View>
  );
}
