/**
 * Board tab, Inthecircle-style: creators to follow up with on top, then
 * three views:
 * - Projects: asks like "need a videographer Saturday".
 * - Collabs: finished work made by two creators who met here.
 * - Events: meetups at public hubs.
 */
import { router } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useState, type ReactElement } from 'react';
import { FlatList, Pressable, ScrollView, View } from 'react-native';

import { getCreator } from '@/data/sample-creators';
import { BOARD_POSTS, EVENTS, FEED_POSTS, type BoardPost, type CommunityEvent, type FeedPost } from '@/data/sample-community';
import { getHub } from '@/domain/hubs';
import { ROLES, TERMS } from '@/domain/taxonomy';
import { compactCount, firstName, roleLine } from '@/features/creator/format';
import { coverPhoto } from '@/features/creator/media';
import { useDeck } from '@/features/discover/useDeck';
import { useActivity } from '@/state/activity';
import { Avatar, Button, Card, colors, Icon, IconButton, Photo, Pill, radius, Screen, Segmented, space, TAB_BAR_CLEARANCE, TabHeader, Text, type IconName } from '@/ui';

type BoardView = 'projects' | 'collabs' | 'events';

export function PostsScreen() {
  const [tab, setTab] = useState<BoardView>('projects');
  const header = (
    <View style={{ gap: space.lg, paddingBottom: space.sm }}>
      <Suggested />
      <Segmented
        options={[
          { id: 'projects', label: 'Projects' },
          { id: 'collabs', label: 'Collabs' },
          { id: 'events', label: 'Events' },
        ]}
        value={tab}
        onChange={setTab}
      />
    </View>
  );
  return (
    <Screen>
      <TabHeader title="Board" />
      {tab === 'projects' && <List header={header} data={BOARD_POSTS} render={(p) => <ProjectCard post={p} />} />}
      {tab === 'collabs' && <List header={header} data={FEED_POSTS} render={(p) => <CollabCard post={p} />} />}
      {tab === 'events' && <List header={header} data={EVENTS} render={(e) => <EventCard event={e} />} />}
    </Screen>
  );
}

function List<T extends { id: string }>({ header, data, render }: { header: ReactElement; data: T[]; render: (item: T) => ReactElement }) {
  return (
    <FlatList
      data={data}
      keyExtractor={(i) => i.id}
      ListHeaderComponent={header}
      renderItem={({ item }) => render(item)}
      contentContainerStyle={{ padding: space.lg, paddingTop: 0, paddingBottom: TAB_BAR_CLEARANCE + space.lg, gap: space.md }}
    />
  );
}

/** Your best matches you haven't decided on yet, as a row of faces. */
function Suggested() {
  const top = useDeck().slice(0, 8);
  if (top.length === 0) return null;
  return (
    <View style={{ gap: space.md }}>
      <Text variant="heading">Suggested for you</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.md, paddingHorizontal: space.lg }} style={{ marginHorizontal: -space.lg }}>
        {top.map(({ creator, score }) => (
          <Pressable key={creator.id} accessibilityRole="button" accessibilityLabel={`${creator.name}, ${score}% match`} onPress={() => router.push(`/creator/${creator.id}`)} style={{ width: 72, alignItems: 'center', gap: 6 }}>
            <Avatar name={creator.name} photo={coverPhoto(creator)} size={68} ring={colors.accent} />
            <Text variant="caption" numberOfLines={1}>
              {firstName(creator.name)}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

function Author({ id, meta, right }: { id: string; meta: string; right?: ReactElement }) {
  const author = getCreator(id);
  if (!author) return null;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
      <Pressable accessibilityRole="button" onPress={() => router.push(`/creator/${id}`)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <Avatar name={author.name} photo={coverPhoto(author)} size={44} />
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <Text variant="bodyStrong" numberOfLines={1} style={{ flexShrink: 1 }}>
              {author.name}
            </Text>
            {author.verificationTier >= 2 && <Icon name="verified" size={14} color={colors.accent} />}
          </View>
          <Text variant="caption" color={colors.inkMuted} numberOfLines={1}>
            {meta}
          </Text>
        </View>
      </Pressable>
      {right}
    </View>
  );
}

function ProjectCard({ post }: { post: BoardPost }) {
  const { state, toggleApplied } = useActivity();
  const applied = state.applied.includes(post.id);
  const author = getCreator(post.authorId);
  return (
    <Card style={{ gap: space.md }}>
      <Author id={post.authorId} meta={author ? roleLine(author) : ''} />
      <View style={{ gap: space.xs }}>
        <Text variant="title">{post.title}</Text>
        <Text color={colors.inkMuted}>{post.body}</Text>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        {post.needs.map((r) => (
          <Pill key={r} label={`Needs ${ROLES[r].short.toLowerCase()}`} color={colors.accent} background={colors.accentSoft} />
        ))}
        <Pill label={TERMS[post.terms].label} />
      </View>
      <View style={{ gap: 6 }}>
        <Meta icon="calendar" text={post.when} />
        <Meta icon="location" text={getHub(post.hubId).name} />
      </View>
      <Button label={applied ? 'Interest sent' : 'I’m interested'} icon={applied ? 'check' : 'send'} variant={applied ? 'secondary' : 'primary'} onPress={() => toggleApplied(post.id)} />
    </Card>
  );
}

function Meta({ icon, text }: { icon: IconName; text: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
      <Icon name={icon} size={15} color={colors.inkMuted} />
      <Text variant="caption" color={colors.ink}>
        {text}
      </Text>
    </View>
  );
}

function CollabVideo({ url }: { url: string }) {
  const player = useVideoPlayer(url, (p) => {
    p.loop = true;
    p.muted = true;
  });
  return <VideoView player={player} style={{ width: '100%', aspectRatio: 4 / 5, backgroundColor: colors.surfaceAlt }} contentFit="cover" nativeControls />;
}

function CollabCard({ post }: { post: FeedPost }) {
  const { state, toggleFeedLike } = useActivity();
  const liked = state.feedLikes.includes(post.id);
  const [a, b] = post.authorIds.map((id) => getCreator(id));
  if (!a || !b) return null;
  return (
    <Card style={{ padding: 0, overflow: 'hidden' }}>
      <View style={{ padding: space.lg }}>
        <Author id={a.id} meta={`With ${b.name}, ${post.postedAgo} ago`} />
      </View>
      {post.reelUrl ? (
        <CollabVideo url={post.reelUrl} />
      ) : (
        <View style={{ width: '100%', aspectRatio: 4 / 5, flexDirection: 'row', gap: 2 }}>
          {[a, b].map((c) => (
            <View key={c.id} style={{ flex: 1 }}>
              <Photo uri={coverPhoto(c) ?? ''} style={{ flex: 1 }} />
              <View style={{ position: 'absolute', left: space.md, bottom: space.md, backgroundColor: colors.scrim, borderRadius: radius.pill, paddingHorizontal: space.md, paddingVertical: 4 }}>
                <Text variant="caption" style={{ fontWeight: '700' }}>
                  {firstName(c.name)}
                </Text>
              </View>
            </View>
          ))}
        </View>
      )}
      <View style={{ padding: space.lg, gap: space.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
          <IconButton icon="heart" label={liked ? 'Unlike' : 'Like'} size={40} color={liked ? colors.accent : colors.ink} background="transparent" onPress={() => toggleFeedLike(post.id)} />
          <Text variant="bodyStrong">{compactCount(post.likes + (liked ? 1 : 0))}</Text>
          <View style={{ flex: 1 }} />
          <Pill label="Made on Velora" icon="sparkle" color={colors.accent} background={colors.accentSoft} />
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
  const left = Math.max(0, event.spots - count);
  const full = left === 0 && !going;
  const host = getCreator(event.hostId);
  return (
    <Card style={{ gap: space.md }}>
      {host && <Author id={host.id} meta="Hosting" />}
      <Text variant="title">{event.title}</Text>
      <View style={{ gap: 6 }}>
        <Meta icon="calendar" text={event.when} />
        <Meta icon="location" text={`${getHub(event.hubId).name}, a public place`} />
        <Meta icon="people" text={`${count} going, ${left} spots left`} />
      </View>
      <Button label={going ? 'You’re going' : full ? 'Full' : 'I’m going'} icon={going ? 'check' : 'calendar'} variant={going ? 'secondary' : 'primary'} disabled={full} onPress={() => toggleGoing(event.id)} />
    </Card>
  );
}
