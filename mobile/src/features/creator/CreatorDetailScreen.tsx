/**
 * Full creator profile (route: /creator/[id]). `/creator/me` previews your
 * own card the way others see it.
 *
 * Hinge-style intentions list plus media, Vampr-style skills and credits,
 * and the match breakdown so the score is never a black box.
 */
import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getCreator } from '@/data/sample-creators';
import { scoreCandidate, WEIGHTS, type Match, type Signal } from '@/matching/score';
import { useActivity } from '@/state/activity';
import { useMe } from '@/state/profile';
import { Button, colors, EmptyState, Icon, IconButton, MatchPill, radius, Screen, space, Text } from '@/ui';

import { profileAsCreator, roleLine, townName } from './format';
import { HeadlineRibbon, PhotoHero } from './media';
import { ProfileSections } from './sections';

const SIGNAL_LABELS: Record<Signal, string> = {
  role: 'Roles',
  distance: 'Distance',
  language: 'Language',
  terms: 'Terms',
  reliability: 'Reliability',
};

export function CreatorDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const me = useMe();
  const activity = useActivity();
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const isMe = id === 'me';
  const creator = isMe ? profileAsCreator(me) : getCreator(id);

  if (!creator) {
    return (
      <Screen>
        <EmptyState icon="info" title="Profile not found" body="This creator may have left." action={<Button label="Go back" onPress={() => router.back()} />} />
      </Screen>
    );
  }

  const match = isMe ? null : scoreCandidate(me, creator, { includeRemote: true });
  const decision = activity.state.decisions[creator.id];
  const matched = Boolean(activity.state.matches[creator.id]);

  return (
    <Screen edges={[]}>
      <ScrollView contentContainerStyle={{ paddingBottom: 120 }}>
        <PhotoHero creator={creator} height={height * 0.62} top={creator.headline ? <View style={{ marginTop: insets.top + 48 }}><HeadlineRibbon text={creator.headline} /></View> : null}>
          <View style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <Text variant="display" style={{ flexShrink: 1 }}>
                {creator.name}
              </Text>
              {creator.verificationTier >= 2 && <Icon name="verified" size={22} color={colors.accent} />}
            </View>
            <Text variant="heading" color={colors.ink}>
              {roleLine(creator)}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              {match && <MatchPill score={match.score} />}
              <Text variant="caption" color={colors.ink}>
                {townName(creator.townId)}
                {match ? `, ${match.remote ? 'works online' : match.band.label.toLowerCase()}` : ''}
              </Text>
            </View>
          </View>
        </PhotoHero>
        <View style={{ padding: space.md, gap: space.md }}>
          {isMe && (
            <Text variant="caption" color={colors.inkMuted} style={{ textAlign: 'center' }}>
              This is how other creators see your card.
            </Text>
          )}
          <ProfileSections creator={creator} match={match ?? undefined} />
          {match && <Breakdown match={match} />}
        </View>
      </ScrollView>

      <View style={{ position: 'absolute', top: insets.top + space.sm, left: space.lg }}>
        <IconButton icon="back" label="Back" background="rgba(0,0,0,0.55)" onPress={() => router.back()} />
      </View>

      {!isMe && (
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: space.lg, paddingBottom: Math.max(insets.bottom, space.lg), backgroundColor: colors.bg, borderTopWidth: 1, borderTopColor: colors.line }}>
          {matched ? (
            <Button label="Open collab space" icon="chat" onPress={() => router.push(`/chat/${creator.id}`)} />
          ) : decision === 'like' ? (
            <Button label="Request sent" icon="check" variant="secondary" disabled onPress={() => {}} />
          ) : (
            <Button
              label="Connect"
              icon="connect"
              onPress={() => {
                const isMatch = activity.like(creator, { section: 'profile' });
                if (isMatch) router.replace(`/chat/${creator.id}`);
                else router.back();
              }}
            />
          )}
        </View>
      )}
    </Screen>
  );
}

/** How the score was built, signal by signal. */
function Breakdown({ match }: { match: Match }) {
  return (
    <View style={{ backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, padding: space.lg, gap: space.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <Icon name="info" size={16} color={colors.inkMuted} />
        <Text variant="heading">How {match.score}% is worked out</Text>
      </View>
      {(Object.keys(WEIGHTS) as Signal[]).map((signal) => (
        <View key={signal} style={{ gap: 4 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text variant="caption">{SIGNAL_LABELS[signal]}</Text>
            <Text variant="caption" color={colors.inkMuted}>
              {Math.round(match.breakdown[signal] * 100)}%, counts {Math.round(WEIGHTS[signal] * 100)}%
            </Text>
          </View>
          <View style={{ height: 6, borderRadius: 3, backgroundColor: colors.surfaceRaised }}>
            <View style={{ height: 6, borderRadius: 3, width: `${Math.round(match.breakdown[signal] * 100)}%`, backgroundColor: colors.like }} />
          </View>
        </View>
      ))}
    </View>
  );
}
