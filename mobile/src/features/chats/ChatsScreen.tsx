/**
 * Chats tab: new matches nobody has written to yet on top, conversations
 * below, "your turn" first (Hinge). Messages that contain one of your hidden
 * words are hidden (Profile → Safety).
 */
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, ScrollView, View } from 'react-native';

import type { Creator } from '@/domain/types';
import { firstName, timeAgo } from '@/features/creator/format';
import { coverPhoto } from '@/features/creator/media';
import { useActivity } from '@/state/activity';
import { containsHiddenWord, matchRows, type MatchRow, type Message } from '@/state/activity-logic';
import { useDiscover } from '@/state/discover';
import { useMe } from '@/state/profile';
import { Avatar, Button, colors, EmptyState, IconButton, Screen, SectionLabel, space, TabHeader, Text, TextField } from '@/ui';

/** One-line preview of the last message in a chat. */
function previewOf(m: Message | undefined, hidden: string[]): string {
  if (!m) return '';
  if (containsHiddenWord(m.text, hidden)) return 'Hidden: has one of your hidden words';
  return `${m.from === 'me' ? 'You: ' : ''}${m.text}`;
}

export function ChatsScreen() {
  const me = useMe();
  const { state } = useActivity();
  const { people, refresh } = useDiscover();
  const [query, setQuery] = useState<string | null>(null);
  // Someone may have liked you back while you were elsewhere.
  useFocusEffect(useCallback(() => refresh(), [refresh]));
  // Leaves out matches whose account is gone.
  const all = matchRows(state).filter((r) => people[r.creatorId]);
  const rows = query ? all.filter((r) => people[r.creatorId].name.toLowerCase().includes(query.trim().toLowerCase())) : all;
  const fresh = rows.filter((r) => !r.started);
  const started = rows.filter((r) => r.started);

  if (all.length === 0) {
    return (
      <Screen>
        <TabHeader title="Chats" />
        <EmptyState icon="chat" title="No chats yet" body="When you and someone else both say yes, your chat opens here." action={<Button label="Find people" onPress={() => router.navigate('/')} />} />
      </Screen>
    );
  }
  return (
    <Screen>
      <TabHeader title="Chats" right={<IconButton icon={query === null ? 'search' : 'close'} label={query === null ? 'Search chats' : 'Close search'} onPress={() => setQuery(query === null ? '' : null)} />} />
      {query !== null && (
        <View style={{ paddingHorizontal: space.xl, paddingBottom: space.lg }}>
          <TextField icon="search" placeholder="Search by name" accessibilityLabel="Search by name" value={query} onChangeText={setQuery} autoFocus autoCorrect={false} />
        </View>
      )}
      <FlatList
        data={started}
        keyExtractor={(r) => r.creatorId}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: space.xl }}
        ListHeaderComponent={
          <>
            {fresh.length > 0 && <NewMatches people={fresh.map((r) => people[r.creatorId])} />}
            <SectionLabel style={{ paddingHorizontal: space.xl }}>Messages</SectionLabel>
          </>
        }
        ListEmptyComponent={
          <Text color={colors.inkMuted} style={{ paddingHorizontal: space.xl, paddingTop: space.sm }}>
            {query ? 'Nobody with that name.' : 'Tap a new match and say hi.'}
          </Text>
        }
        renderItem={({ item }) => <Row row={item} creator={people[item.creatorId]} hiddenWords={me.hiddenWords} />}
      />
    </Screen>
  );
}

/** Tall photos with a mango ring. */
function NewMatches({ people }: { people: Creator[] }) {
  return (
    <>
      <SectionLabel style={{ paddingHorizontal: space.xl }}>New matches</SectionLabel>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 14, paddingHorizontal: 18, paddingTop: 10, paddingBottom: 20 }}>
        {people.map((c) => (
          <Pressable key={c.id} accessibilityRole="button" accessibilityLabel={`New match, ${firstName(c.name)}`} onPress={() => router.push(`/chat/${c.id}`)} style={{ alignItems: 'center', gap: 4 }}>
            <View style={{ padding: 3, borderWidth: 3, borderColor: colors.pop, borderRadius: 40 }}>
              <Avatar name={c.name} photo={coverPhoto(c)} size={66} height={96} />
            </View>
            <Text variant="bodyStrong" style={{ fontSize: 15 }}>
              {firstName(c.name)}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
    </>
  );
}

function Row({ row, creator, hiddenWords }: { row: MatchRow; creator: Creator; hiddenWords: string[] }) {
  return (
    <Pressable accessibilityRole="button" onPress={() => router.push(`/chat/${creator.id}`)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, height: 82, paddingHorizontal: space.xl, backgroundColor: pressed ? colors.soft : colors.bg })}>
      <Avatar name={creator.name} photo={coverPhoto(creator)} size={60} />
      <View style={{ flex: 1 }}>
        <Text variant="heading" numberOfLines={1}>
          {firstName(creator.name)}
        </Text>
        <Text variant={row.yourTurn ? 'bodyStrong' : 'body'} color={row.yourTurn ? colors.ink : colors.inkMuted} numberOfLines={1}>
          {previewOf(row.last, hiddenWords)}
        </Text>
      </View>
      <View style={{ alignItems: 'flex-end', gap: 7, alignSelf: 'flex-start', paddingTop: 18 }}>
        <Text variant="caption" color={colors.inkMuted}>
          {timeAgo(row.last?.at ?? row.createdAt)}
        </Text>
        {row.yourTurn && <View accessibilityLabel="Your turn" style={{ width: 13, height: 13, borderRadius: 7, backgroundColor: colors.pop }} />}
      </View>
    </Pressable>
  );
}
