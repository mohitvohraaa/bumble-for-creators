/**
 * Likes tab: people who said yes to you first, as photos with their note on
 * top. Tap one to read their profile and answer. Notes that contain one of
 * your hidden words are hidden (Profile → Safety).
 */
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, View } from 'react-native';

import { ROLES, type RoleId } from '@/domain/taxonomy';
import type { Creator } from '@/domain/types';
import { firstName } from '@/features/creator/format';
import { coverPhoto } from '@/features/creator/media';
import { distanceKm } from '@/matching/geo';
import { containsHiddenWord } from '@/state/activity-logic';
import { useDiscover } from '@/state/discover';
import { useMe } from '@/state/profile';
import { Button, Chip, ChipRow, colors, EmptyState, Photo, PhotoFade, PressableScale, radius, Screen, space, TabHeader, Text } from '@/ui';

type Filter = 'all' | 'near' | RoleId;

export function LikesScreen() {
  const me = useMe();
  const { requests, refresh } = useDiscover();
  // Someone may have liked you while you were elsewhere.
  useFocusEffect(useCallback(() => refresh(), [refresh]));
  const [filter, setFilter] = useState<Filter>('all');
  const shown = requests.filter((c) => (filter === 'all' ? true : filter === 'near' ? distanceKm(me.townId, c.townId) <= me.radiusKm : c.roles.includes(filter)));
  const roles = me.lookingFor.filter((r) => requests.some((c) => c.roles.includes(r)));
  const n = requests.length;

  if (n === 0) {
    return (
      <Screen>
        <TabHeader title="Likes" />
        <EmptyState icon="heart" title="Nobody yet" body="When someone likes you first, they show up here. The more people you connect with, the more see you." action={<Button label="Find people" onPress={() => router.navigate('/')} />} />
      </Screen>
    );
  }
  return (
    <Screen>
      <TabHeader title={`${n} ${n === 1 ? 'person likes' : 'people like'} you`} />
      <ChipRow>
        <Chip small label="All" selected={filter === 'all'} onPress={() => setFilter('all')} />
        <Chip small label="Near me" selected={filter === 'near'} onPress={() => setFilter('near')} />
        {roles.map((r) => (
          <Chip key={r} small label={ROLES[r].craft} selected={filter === r} onPress={() => setFilter(r)} />
        ))}
      </ChipRow>
      <FlatList
        data={shown}
        numColumns={2}
        keyExtractor={(c) => c.id}
        columnWrapperStyle={{ gap: space.md }}
        contentContainerStyle={{ paddingHorizontal: 14, paddingBottom: space.xl, gap: space.md }}
        renderItem={({ item }) => <Tile creator={item} hiddenWords={me.hiddenWords} />}
        ListEmptyComponent={
          <Text color={colors.inkMuted} style={{ textAlign: 'center', padding: space.xxl }}>
            Nobody here with this filter.
          </Text>
        }
      />
    </Screen>
  );
}

function Tile({ creator, hiddenWords }: { creator: Creator; hiddenWords: string[] }) {
  const { note } = creator.likesYou!;
  const hidden = containsHiddenWord(note, hiddenWords);
  const photo = coverPhoto(creator);
  const role = ROLES[creator.roles[0]].label;
  return (
    // Half the row at most, so an odd last one keeps its size.
    <View style={{ flex: 1, maxWidth: '50%' }}>
      <PressableScale accessibilityRole="button" accessibilityLabel={`${firstName(creator.name)}, ${role}. ${hidden ? '' : (note ?? '')}`} onPress={() => router.push(`/creator/${creator.id}`)} style={{ height: 292, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.accent }}>
        {photo && <Photo source={photo} style={{ width: '100%', height: '100%' }} />}
        <PhotoFade height="50%" />
        {note && (
          <View style={{ position: 'absolute', left: 10, right: 10, top: 10, backgroundColor: colors.bg, borderRadius: 18, borderBottomLeftRadius: 5, paddingHorizontal: 12, paddingVertical: 9 }}>
            <Text variant="bodyStrong" numberOfLines={4} color={hidden ? colors.inkMuted : colors.ink} style={{ fontSize: 15.5, lineHeight: 19 }}>
              {hidden ? 'Hidden: has one of your hidden words' : note}
            </Text>
          </View>
        )}
        <View style={{ position: 'absolute', left: 15, right: 12, bottom: 12 }}>
          <Text variant="title" color={colors.onPhoto} numberOfLines={1} style={{ lineHeight: 26 }}>
            {firstName(creator.name)}
          </Text>
          <Text color={colors.onPhoto}>{role}</Text>
        </View>
      </PressableScale>
    </View>
  );
}
