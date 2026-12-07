/**
 * Posts tab, three views:
 * - Board: project asks ("need a videographer Saturday"), Inthecircle-style.
 * - Feed: finished collabs, Instagram-style.
 * - Events: meetups at public hubs.
 */
import { router } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useState } from 'react';
import { FlatList, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { getCreator } from '@/data/sample-creators';
import { BOARD_POSTS, EVENTS, FEED_POSTS, type BoardPost, type CommunityEvent, type FeedPost } from '@/data/sample-community';
import { getHub } from '@/domain/hubs';
import { ROLES, TERMS } from '@/domain/taxonomy';
import { compactCount, firstName, roleColor, roleLine } from '@/features/creator/format';
import { useActivity } from '@/state/activity';
import { Avatar, Button, Card, Chip, colors, Icon, IconButton, Pill, Screen, Segmented, space, TAB_BAR_CLEARANCE, TabHeader, Text } from '@/ui';

type PostsView = 'board' | 'feed' | 'events';

export function PostsScreen() {
  const [tab, setTab] = useState<PostsView>('board');
  return (
    <Screen>
      <TabHeader title="Posts" subtitle="Projects, finished collabs and meetups near you" />
      <View style={{ paddingHorizontal: space.lg, paddingBottom: space.md }}>
        <Segmented
          options={[
            { id: 'board', label: 'Board' },
            { id: 'feed', label: 'Feed' },
            { id: 'events', label: 'Events' },
          ]}
          value={tab}
          onChange={setTab}
        />
      </View>
      {tab === 'board' && <List data={BOARD_POSTS} render={(p) => <BoardCard post={p} />} />}
      {tab === 'feed' && <List data={FEED_POSTS} render={(p) => <FeedCard post={p} />} />}
      {tab === 'events' && <List data={EVENTS} render={(e) => <EventCard event={e} />} />}
    </Screen>
  );
}

function List<T extends { id: string }>({ data, render }: { data: T[]; render: (item: T) => React.ReactElement }) {
  return (
    <FlatList
      data={data}
      keyExtractor={(i) => i.id}
      renderItem={({ item, index }) => <Animated.View entering={FadeInDown.delay(index * 70).springify().damping(18)}>{render(item)}</Animated.View>}
      contentContainerStyle={{ padding: space.lg, paddingTop: 0, paddingBottom: TAB_BAR_CLEARANCE, gap: space.md }}
    />
  );
}

function Author({ id, meta }: { id: string; meta: string }) {
  const author = getCreator(id);
  if (!author) return null;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
      <Avatar name={author.name} color={roleColor(author)} size={36} />
      <View style={{ flex: 1 }}>
        <Text variant="bodyStrong" onPress={() => router.push(`/creator/${id}`)}>
          {author.name}
        </Text>
        <Text variant="caption" color={colors.inkMuted}>
          {meta}
        </Text>
      </View>
    </View>
  );
}

function BoardCard({ post }: { post: BoardPost }) {
  const { state, toggleApplied } = useActivity();
  const applied = state.applied.includes(post.id);
  const author = getCreator(post.authorId);
  return (
    <Card style={{ gap: space.md }}>
      <Author id={post.authorId} meta={author ? roleLine(author) : ''} />
      <Text variant="title">{post.title}</Text>
      <Text color={colors.inkMuted}>{post.body}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        {post.needs.map((r) => (
          <Chip key={r} small label={`Needs ${ROLES[r].short.toLowerCase()}`} tint={ROLES[r].color} selected />
        ))}
        <Chip small label={TERMS[post.terms].label} />
      </View>
      <View style={{ gap: 4 }}>
        <Meta icon="calendar" text={post.when} />
        <Meta icon="location" text={getHub(post.hubId).name} />
      </View>
      <Button label={applied ? 'Interest sent' : 'I’m interested'} icon={applied ? 'check' : 'send'} variant={applied ? 'secondary' : 'primary'} onPress={() => toggleApplied(post.id)} />
    </Card>
  );
}

function Meta({ icon, text }: { icon: 'calendar' | 'location' | 'people'; text: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
      <Icon name={icon} size={14} color={colors.inkMuted} />
      <Text variant="caption" color={colors.inkMuted}>
        {text}
      </Text>
    </View>
  );
}

function FeedVideo({ url }: { url: string }) {
  const player = useVideoPlayer(url, (p) => {
    p.loop = true;
    p.muted = true;
  });
  return <VideoView player={player} style={{ width: '100%', aspectRatio: 4 / 5, backgroundColor: colors.surfaceAlt }} contentFit="cover" nativeControls />;
}

function FeedCard({ post }: { post: FeedPost }) {
  const { state, toggleFeedLike } = useActivity();
  const liked = state.feedLikes.includes(post.id);
  const [a, b] = post.authorIds.map((id) => getCreator(id));
  if (!a || !b) return null;
  return (
    <Card style={{ padding: 0, overflow: 'hidden' }}>
      <View style={{ padding: space.lg }}>
        <Author id={a.id} meta={`with ${b.name} · ${post.postedAgo}`} />
      </View>
      {post.reelUrl ? (
        <FeedVideo url={post.reelUrl} />
      ) : (
        <View style={{ width: '100%', aspectRatio: 4 / 5, flexDirection: 'row' }}>
          <View style={{ flex: 1, backgroundColor: roleColor(a), alignItems: 'center', justifyContent: 'center' }}>
            <Text variant="hero">{firstName(a.name)}</Text>
          </View>
          <View style={{ flex: 1, backgroundColor: roleColor(b), alignItems: 'center', justifyContent: 'center' }}>
            <Text variant="hero">{firstName(b.name)}</Text>
          </View>
        </View>
      )}
      <View style={{ padding: space.lg, gap: space.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <IconButton icon="heart" label={liked ? 'Unlike' : 'Like'} size={40} color={liked ? colors.accent : colors.inkMuted} onPress={() => toggleFeedLike(post.id)} />
          <Text variant="bodyStrong">{compactCount(post.likes + (liked ? 1 : 0))}</Text>
          <View style={{ flex: 1 }} />
          <Pill label="Made on Velora" icon="sparkle" />
        </View>
        <Text>{post.caption}</Text>
      </View>
    </Card>
  );
}

function EventCard({ event }: { event: CommunityEvent }) {
  const { state, toggleGoing } = useActivity();
  const going = state.going.includes(event.id);
  const count = event.going + (going ? 1 : 0);
  const full = count >= event.spots && !going;
  const host = getCreator(event.hostId);
  return (
    <Card style={{ gap: space.md }}>
      <Text variant="title">{event.title}</Text>
      <View style={{ gap: 4 }}>
        <Meta icon="calendar" text={event.when} />
        <Meta icon="location" text={`${getHub(event.hubId).name} · public place`} />
        <Meta icon="people" text={`${count} going · ${Math.max(0, event.spots - count)} spots left${host ? ` · hosted by ${firstName(host.name)}` : ''}`} />
      </View>
      <Button
        label={going ? 'You’re going' : full ? 'Full' : 'I’m going'}
        icon={going ? 'check' : 'calendar'}
        variant={going ? 'secondary' : 'primary'}
        disabled={full}
        onPress={() => toggleGoing(event.id)}
      />
    </Card>
  );
}
