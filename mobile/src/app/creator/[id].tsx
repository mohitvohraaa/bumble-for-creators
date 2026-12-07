/**
 * Creator detail. The [id] in the filename makes this a dynamic route:
 * /creator/c04 opens this screen with id = "c04".
 */
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { MatchPill } from '@/components/creator-card';
import { Icon } from '@/components/icon';
import { Avatar, Button, Card, Chip, Screen, SectionLabel, Text } from '@/components/ui';
import { SAMPLE_CREATORS } from '@/data/sample-creators';
import { LANGUAGES, ROLES, TERMS } from '@/domain/taxonomy';
import { scoreCandidate, type Signal } from '@/matching/score';
import { useMe } from '@/state/profile';
import { colors, radius, space } from '@/theme/tokens';

const SIGNAL_LABELS: Record<Signal, string> = {
  role: 'Role fit',
  distance: 'Distance',
  language: 'Shared language',
  terms: 'Terms',
  reliability: 'Reliability',
};

function formatFollowers(n: number): string {
  return n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}K` : String(n);
}

export default function CreatorDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const me = useMe();
  const [requested, setRequested] = useState(false);

  const creator = SAMPLE_CREATORS.find((c) => c.id === id);
  const match = creator ? scoreCandidate(me, creator, { includeRemote: true }) : null;

  if (!creator || !match) {
    return (
      <Screen>
        <TopBar />
        <View style={{ padding: space.xl }}>
          <Text variant="title">This creator is not available</Text>
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={['top', 'bottom']}>
      <TopBar />
      <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.lg }}>
        <View style={{ alignItems: 'center', gap: space.sm, paddingVertical: space.md }}>
          <Avatar name={creator.name} color={ROLES[creator.roles[0]].color} size={88} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
            <Text variant="title">{creator.name}</Text>
            {creator.verificationTier >= 3 && <Icon name="verified" size={18} color={colors.success} />}
          </View>
          <Text color={colors.inkMuted}>{creator.roles.map((r) => ROLES[r].label).join(' · ')}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
            <Icon name={match.remote ? 'globe' : 'location'} size={14} color={colors.inkMuted} />
            <Text variant="caption" color={colors.inkMuted}>
              {match.reasons.find((r) => r.includes('·')) ?? match.band.label}
            </Text>
          </View>
          <MatchPill score={match.score} />
        </View>

        <Text style={{ textAlign: 'center' }}>{creator.bio}</Text>

        <View style={{ flexDirection: 'row', gap: space.md }}>
          <Stat value={String(creator.completedCollabs)} label="Collabs done" />
          <Stat value={`${Math.round(creator.responseRate * 100)}%`} label="Reply rate" />
          {creator.platforms.map((p) => (
            <Stat key={p.handle} value={formatFollowers(p.followers)} label={p.kind === 'instagram' ? 'Instagram' : 'YouTube'} />
          ))}
        </View>

        <Card style={{ gap: space.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <Icon name="sparkle" size={16} color={colors.accent} />
            <Text variant="heading">Why you match</Text>
          </View>
          {(Object.keys(SIGNAL_LABELS) as Signal[]).map((signal) => (
            <View key={signal} style={{ gap: 4 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text variant="caption">{SIGNAL_LABELS[signal]}</Text>
                <Text variant="caption" color={colors.inkMuted}>
                  {Math.round(match.breakdown[signal] * 100)}
                </Text>
              </View>
              <View style={{ height: 6, borderRadius: 3, backgroundColor: colors.surfaceAlt }}>
                <View
                  style={{
                    height: 6,
                    borderRadius: 3,
                    width: `${Math.round(match.breakdown[signal] * 100)}%`,
                    backgroundColor: colors.accent,
                  }}
                />
              </View>
            </View>
          ))}
          <View style={{ gap: 4, marginTop: space.xs }}>
            {match.reasons.map((reason) => (
              <View key={reason} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                <Icon name="check" size={14} color={colors.success} />
                <Text variant="caption" style={{ flex: 1 }}>
                  {reason}
                </Text>
              </View>
            ))}
          </View>
        </Card>

        <View style={{ gap: space.sm }}>
          <SectionLabel>Languages</SectionLabel>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {creator.languages.map((l) => (
              <Chip key={l} label={LANGUAGES[l].label} />
            ))}
          </View>
        </View>
        <View style={{ gap: space.sm }}>
          <SectionLabel>Open to</SectionLabel>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {creator.terms.map((t) => (
              <Chip key={t} label={TERMS[t].label} />
            ))}
          </View>
        </View>
      </ScrollView>

      <View style={{ padding: space.lg, paddingTop: space.sm, gap: space.sm }}>
        <Button
          label={requested ? 'Request sent' : 'Ask to collaborate'}
          icon={<Icon name={requested ? 'check' : 'send'} size={18} color={colors.onAccent} />}
          disabled={requested}
          onPress={() => setRequested(true)}
        />
        {requested && (
          <Text variant="caption" color={colors.inkMuted} style={{ textAlign: 'center' }}>
            Demo only. When they accept, a collab room opens for your brief, terms and schedule.
          </Text>
        )}
      </View>
    </Screen>
  );
}

function TopBar() {
  return (
    <View style={{ paddingHorizontal: space.md, paddingTop: space.xs }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Go back"
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        hitSlop={12}
        style={({ pressed }) => ({
          width: 40,
          height: 40,
          borderRadius: 20,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: pressed ? colors.surfaceAlt : colors.surface,
          borderWidth: 1,
          borderColor: colors.line,
        })}>
        <Icon name="back" size={20} color={colors.ink} />
      </Pressable>
    </View>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        paddingVertical: space.md,
        backgroundColor: colors.surface,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.line,
      }}>
      <Text variant="heading">{value}</Text>
      <Text variant="micro" color={colors.inkMuted}>
        {label}
      </Text>
    </View>
  );
}
