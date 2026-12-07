/**
 * Discover: creators ranked for you by the matching engine.
 * Today the list is sample data ranked on the phone; later the server will
 * send an already-ranked list, and this screen won't need to change.
 */
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, ScrollView, View } from 'react-native';

import { CreatorCard } from '@/components/creator-card';
import { Chip, Screen, Text } from '@/components/ui';
import { SAMPLE_CREATORS } from '@/data/sample-creators';
import { getPlace } from '@/domain/places';
import { ROLES, type RoleId } from '@/domain/taxonomy';
import { rankCandidates } from '@/matching/score';
import { useMe } from '@/state/profile';
import { colors, space } from '@/theme/tokens';

export default function Discover() {
  const me = useMe();
  const [roleFilter, setRoleFilter] = useState<RoleId | 'all'>('all');
  const [includeRemote, setIncludeRemote] = useState(me.openToOnline);

  const matches = useMemo(() => {
    const ranked = rankCandidates(me, SAMPLE_CREATORS, { includeRemote: includeRemote && me.openToOnline });
    return roleFilter === 'all' ? ranked : ranked.filter((m) => m.creator.roles.includes(roleFilter));
  }, [me, includeRemote, roleFilter]);

  const town = getPlace(me.townId);

  return (
    <Screen>
      <FlatList
        data={matches}
        keyExtractor={(m) => m.creator.id}
        contentContainerStyle={{ padding: space.lg, gap: space.md, paddingBottom: space.xxl }}
        ListHeaderComponent={
          <View style={{ gap: space.md, marginBottom: space.xs }}>
            <View style={{ gap: 2, paddingHorizontal: space.xs }}>
              <Text variant="display">Discover</Text>
              <Text color={colors.inkMuted}>
                {matches.length} creators within {me.radiusKm} km of {town.name}
                {includeRemote && me.openToOnline ? ', plus online' : ''}
              </Text>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: space.sm, paddingHorizontal: space.xs }}>
              <Chip label="Best matches" selected={roleFilter === 'all'} onPress={() => setRoleFilter('all')} />
              {me.lookingFor.map((r) => (
                <Chip
                  key={r}
                  label={ROLES[r].short}
                  tint={ROLES[r].color}
                  selected={roleFilter === r}
                  onPress={() => setRoleFilter(roleFilter === r ? 'all' : r)}
                />
              ))}
              {me.openToOnline && (
                <Chip label="Include online" selected={includeRemote} onPress={() => setIncludeRemote(!includeRemote)} />
              )}
            </ScrollView>
          </View>
        }
        renderItem={({ item }) => (
          <CreatorCard match={item} onPress={() => router.push(`/creator/${item.creator.id}`)} />
        )}
        ListEmptyComponent={
          <View style={{ padding: space.xxl, alignItems: 'center', gap: space.sm }}>
            <Text variant="heading">No one here yet</Text>
            <Text color={colors.inkMuted} style={{ textAlign: 'center' }}>
              Try a bigger radius in your profile, or include online collabs.
            </Text>
          </View>
        }
      />
    </Screen>
  );
}
