import { View } from 'react-native';

import { Avatar, Card, Chip, Text } from '@/components/ui';
import { Icon } from '@/components/icon';
import { ROLES, TERMS } from '@/domain/taxonomy';
import type { Match } from '@/matching/score';
import { colors, radius, space } from '@/theme/tokens';

export function MatchPill({ score }: { score: number }) {
  return (
    <View
      style={{
        backgroundColor: colors.accentSoft,
        borderRadius: radius.pill,
        paddingHorizontal: space.sm + 2,
        paddingVertical: 4,
      }}>
      <Text variant="micro" color={colors.accentPressed}>
        {score}% match
      </Text>
    </View>
  );
}

/** One creator in the Discover feed: who they are and why they're shown. */
export function CreatorCard({ match, onPress }: { match: Match; onPress: () => void }) {
  const { creator } = match;
  const primary = ROLES[creator.roles[0]];

  return (
    <Card onPress={onPress} style={{ gap: space.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <Avatar name={creator.name} color={primary.color} />
        <View style={{ flex: 1, gap: 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
            <Text variant="heading" numberOfLines={1} style={{ flexShrink: 1 }}>
              {creator.name}
            </Text>
            {creator.verificationTier >= 3 && <Icon name="verified" size={16} color={colors.success} />}
          </View>
          <Text variant="caption" color={colors.inkMuted} numberOfLines={1}>
            {creator.roles.map((r) => ROLES[r].label).join(' · ')}
          </Text>
        </View>
        <MatchPill score={match.score} />
      </View>

      <View style={{ gap: space.xs + 2 }}>
        {match.reasons.slice(0, 3).map((reason) => (
          <View key={reason} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <Icon name="check" size={14} color={colors.success} />
            <Text variant="caption" style={{ flex: 1 }} numberOfLines={1}>
              {reason}
            </Text>
          </View>
        ))}
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs + 2 }}>
        {creator.terms.map((t) => (
          <Chip key={t} label={TERMS[t].label} small />
        ))}
        {match.remote && <Chip label="Online collab" small />}
      </View>
    </Card>
  );
}
