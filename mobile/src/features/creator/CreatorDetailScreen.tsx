/**
 * Full creator profile (route: /creator/[id]), opened from Likes, Chats and
 * the Board. `/creator/me` previews your own card the way others see it.
 */
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Creator } from '@/domain/types';
import { SkipOrConnect } from '@/features/discover/CreatorSwipeCard';
import { MatchModal } from '@/features/discover/MatchModal';
import { scoreCandidate, WEIGHTS, type Match, type Signal } from '@/matching/score';
import { useActivity } from '@/state/activity';
import { usePerson } from '@/state/discover';
import { useMe } from '@/state/profile';
import { Button, Card, colors, EmptyState, IconButton, Screen, space, Text } from '@/ui';

import { firstName, profileAsCreator } from './format';
import { PhotoHero } from './media';
import { ProfileSections } from './sections';

const SIGNAL_LABELS: Record<Signal, string> = {
  role: 'What you each make',
  distance: 'Distance',
  language: 'Languages',
  terms: 'What you work for',
  reliability: 'Track record',
};

export function CreatorDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const me = useMe();
  const activity = useActivity();
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [matchWith, setMatchWith] = useState<Creator | null>(null);
  const isMe = id === 'me';
  const person = usePerson(id);
  const creator = isMe ? profileAsCreator(me) : person;

  if (!creator) {
    return (
      <Screen>
        <EmptyState icon="info" title="Profile not found" body="They may have left Velora." action={<Button label="Go back" onPress={() => router.back()} />} />
      </Screen>
    );
  }

  const match = isMe ? null : scoreCandidate(me, creator, { includeRemote: true });
  const matched = Boolean(activity.state.matches[creator.id]);
  const decided = isMe || matched || activity.state.decisions[creator.id] === 'like';
  const bottom = Math.max(insets.bottom, space.lg);

  return (
    <Screen edges={[]}>
      <ScrollView contentContainerStyle={{ paddingBottom: bottom + 90 }}>
        <PhotoHero creator={creator} match={match ?? undefined} height={height * 0.78} bottom={decided ? 24 : 104} />
        <View style={{ padding: space.md, gap: space.md }}>
          <ProfileSections creator={creator} match={match ?? undefined} />
          {match && <Breakdown match={match} />}
        </View>
      </ScrollView>

      <IconButton icon="back" label="Back" background={colors.bg} onPress={() => router.back()} style={{ position: 'absolute', top: insets.top + space.sm, left: space.lg }} />

      {/* So the floating buttons don't sit on top of text. */}
      {!isMe && <LinearGradient pointerEvents="none" colors={['rgba(255,255,255,0)', colors.bg]} locations={[0, 0.55]} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: bottom + 110 }} />}
      {!decided ? (
        <SkipOrConnect
          name={firstName(creator.name)}
          bottom={bottom}
          onSkip={() => {
            if (creator.likesYou) activity.declineRequest(creator.id);
            else activity.pass(creator.id);
            router.back();
          }}
          onConnect={() => {
            if (activity.like(creator, { section: 'profile' })) setMatchWith(creator);
            else router.back();
          }}
        />
      ) : isMe ? null : (
        <View style={{ position: 'absolute', left: 20, right: 20, bottom }}>
          {matched ? <Button label="Open chat" icon="chat" onPress={() => router.push(`/chat/${creator.id}`)} /> : <Button label={`${firstName(creator.name)} can see you like them`} variant="tint" disabled style={{ opacity: 1 }} onPress={() => {}} />}
        </View>
      )}
      <MatchModal
        creator={matchWith}
        onClose={() => {
          setMatchWith(null);
          router.back();
        }}
        onChat={(chatId) => {
          setMatchWith(null);
          router.replace(`/chat/${chatId}`);
        }}
      />
    </Screen>
  );
}

/** How the score was built, so it is never a black box. */
function Breakdown({ match }: { match: Match }) {
  return (
    <Card style={{ gap: 14, paddingHorizontal: 22 }}>
      <Text variant="title">{match.score}% match, and why</Text>
      {(Object.keys(WEIGHTS) as Signal[]).map((signal) => {
        const percent = Math.round(match.breakdown[signal] * 100);
        return (
          <View key={signal} style={{ gap: 6 }} accessible accessibilityLabel={`${SIGNAL_LABELS[signal]} ${percent}%`}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text>{SIGNAL_LABELS[signal]}</Text>
              <Text variant="bodyStrong">{percent}%</Text>
            </View>
            <View style={{ height: 7, borderRadius: 4, backgroundColor: colors.line }}>
              <View style={{ height: 7, borderRadius: 4, width: `${percent}%`, backgroundColor: colors.accent }} />
            </View>
          </View>
        );
      })}
    </Card>
  );
}
