/**
 * Board tab: projects that need someone, and meetups at public places. Each
 * one looks like a poster: photo, date, title, and what is needed.
 */
import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';

import { BOARD_POSTS, type BoardPost } from '@/data/sample-community';
import { getHub } from '@/domain/hubs';
import { ROLES, TERMS } from '@/domain/taxonomy';
import { firstName } from '@/features/creator/format';
import { coverPhoto } from '@/features/creator/media';
import { useActivity } from '@/state/activity';
import { usePerson } from '@/state/discover';
import { useMe } from '@/state/profile';
import { Avatar, Button, Chip, ChipRow, colors, Icon, Photo, radius, Screen, space, TabHeader, Text } from '@/ui';

const VIEWS = { forYou: 'For you', project: 'Projects', event: 'Events' } as const;
type ViewId = keyof typeof VIEWS;

export function PostsScreen() {
  const me = useMe();
  const [view, setView] = useState<ViewId>('forYou');
  const needsMe = (p: BoardPost) => p.kind === 'project' && p.needs.some((r) => me.roles.includes(r));
  // "For you" puts projects that need what you make on top.
  const posts = view === 'forYou' ? [...BOARD_POSTS].sort((a, b) => Number(needsMe(b)) - Number(needsMe(a))) : BOARD_POSTS.filter((p) => p.kind === view);
  return (
    <Screen>
      <TabHeader title="Projects near you" />
      <ChipRow>
        {(Object.keys(VIEWS) as ViewId[]).map((id) => (
          <Chip key={id} small label={VIEWS[id]} selected={view === id} onPress={() => setView(id)} />
        ))}
      </ChipRow>
      <FlatList data={posts} keyExtractor={(p) => p.id} renderItem={({ item }) => <Poster post={item} />} contentContainerStyle={{ paddingHorizontal: 14, paddingBottom: space.xl, gap: 14 }} />
    </Screen>
  );
}

function Poster({ post }: { post: BoardPost }) {
  const { state, toggleApplied, toggleGoing } = useActivity();
  const author = usePerson(post.authorId);
  const on = (post.kind === 'project' ? state.applied : state.going).includes(post.id);
  const left = post.kind === 'event' ? post.spots - post.going - (on ? 1 : 0) : null;
  const need = post.kind === 'project' ? `Needs ${post.needs.map((r) => `${/^[AEIOU]/.test(ROLES[r].label) ? 'an' : 'a'} ${ROLES[r].label.toLowerCase()}`).join(' and ')}` : `${left} ${left === 1 ? 'spot' : 'spots'} left`;
  const button = post.kind === 'project' ? (on ? 'Interested' : 'I’m interested') : on ? 'You’re going' : 'I’m going';
  return (
    <View style={{ borderRadius: radius.lg, backgroundColor: colors.soft, overflow: 'hidden' }}>
      <View style={{ height: 206 }}>
        <Photo source={post.photo} style={{ width: '100%', height: '100%' }} />
        <View accessible accessibilityLabel={post.date.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })} style={{ position: 'absolute', left: 14, top: 14, backgroundColor: colors.bg, borderRadius: 18, paddingHorizontal: 15, paddingTop: 8, paddingBottom: 4, alignItems: 'center' }}>
          <Text variant="bodyStrong" style={{ lineHeight: 18 }}>
            {post.date.toLocaleDateString('en-IN', { weekday: 'short' })}
          </Text>
          <Text variant="answer" style={{ lineHeight: 30 }}>
            {post.date.getDate()}
          </Text>
        </View>
      </View>
      <View style={{ padding: 18, gap: 4 }}>
        <Text variant="title" style={{ fontSize: 25, lineHeight: 29 }}>
          {post.title}
        </Text>
        <Text color={colors.inkMuted} style={{ fontSize: 18 }}>
          {need}
        </Text>
        {post.kind === 'project' && <Text>{post.body}</Text>}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 }}>
          <Icon name="location" size={18} color={colors.inkMuted} />
          <Text variant="caption" color={colors.inkMuted} style={{ flex: 1 }}>
            {getHub(post.hubId).name}, {post.when}
            {post.kind === 'project' && `, for ${TERMS[post.terms].label.toLowerCase()}`}
          </Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 }}>
          {author && (
            <Pressable accessibilityRole="button" accessibilityLabel={`${author.name}’s profile`} onPress={() => router.push(`/creator/${author.id}`)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Avatar name={author.name} photo={coverPhoto(author)} size={40} />
              <Text variant="bodyStrong">{firstName(author.name)}</Text>
            </Pressable>
          )}
          <Button small label={button} icon={on ? 'check' : undefined} variant={on ? 'tint' : 'primary'} disabled={left === 0 && !on} onPress={() => (post.kind === 'project' ? toggleApplied : toggleGoing)(post.id)} />
        </View>
      </View>
    </View>
  );
}
