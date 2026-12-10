/**
 * Rooms tab:
 * - Matches: your conversations, "Your turn" first (Hinge).
 * - Requests: people who want to work with you (Inthecircle). Accepting
 *   opens the chat straight away (Bumble).
 * Notes that contain one of your hidden words are hidden (Profile → Safety).
 */
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { FlatList, Pressable, View } from "react-native";

import { getCreator, SAMPLE_CREATORS } from "@/data/sample-creators";
import type { Creator } from "@/domain/types";
import { firstName, roleLine, timeAgo } from "@/features/creator/format";
import { coverPhoto } from "@/features/creator/media";
import { scoreCandidate } from "@/matching/score";
import { useActivity } from "@/state/activity";
import {
  containsHiddenWord,
  matchRows,
  pendingRequests,
  type MatchRow,
  type Message,
} from "@/state/activity-logic";
import { useMe } from "@/state/profile";
import {
  Avatar,
  Button,
  Card,
  MatchPill,
  colors,
  EmptyState,
  Icon,
  IconButton,
  Screen,
  Segmented,
  space,
  TAB_BAR_CLEARANCE,
  TabHeader,
  Text,
} from "@/ui";

type Tab = "matches" | "requests";

/** One-line preview of the last message in a chat. */
export function previewOf(m: Message | undefined, hidden: string[]): string {
  if (!m) return "Say hi: it’s a match";
  if (containsHiddenWord(m.text, hidden))
    return "Message hidden (contains a hidden word)";
  const who = m.from === "me" ? "You: " : "";
  if (m.kind === "like")
    return m.from === "me"
      ? `You liked their ${m.section}`
      : `Liked your ${m.section}`;
  if (m.kind === "meetup") return `${who}${m.text}`;
  return `${who}${m.text}`;
}

export function RoomsScreen() {
  const params = useLocalSearchParams<{ tab?: Tab }>();
  const [tab, setTab] = useState<Tab>(
    params.tab === "requests" ? "requests" : "matches",
  );
  // The tab stays mounted, so follow a new ?tab= link (e.g. the bell on Discover).
  const [linkedTab, setLinkedTab] = useState(params.tab);
  if (params.tab !== linkedTab) {
    setLinkedTab(params.tab);
    if (params.tab) setTab(params.tab);
  }
  const { state } = useActivity();
  const rows = matchRows(state);
  const requests = pendingRequests(state, SAMPLE_CREATORS);

  return (
    <Screen>
      <TabHeader title="Rooms" />
      <View style={{ paddingHorizontal: space.lg, paddingBottom: space.md }}>
        <Segmented
          options={[
            { id: "matches", label: `Matches (${rows.length})` },
            { id: "requests", label: `Requests (${requests.length})` },
          ]}
          value={tab}
          onChange={setTab}
        />
      </View>
      {tab === "matches" ? (
        <Matches rows={rows} />
      ) : (
        <Requests requests={requests} />
      )}
    </Screen>
  );
}

function Matches({ rows }: { rows: MatchRow[] }) {
  const me = useMe();
  if (rows.length === 0) {
    return (
      <EmptyState
        icon="rooms"
        title="No matches yet"
        body="Swipe right on creators in Discover. When they like you back, your chat opens here."
        action={
          <Button label="Go to Discover" onPress={() => router.navigate("/")} />
        }
      />
    );
  }
  return (
    <FlatList
      data={rows}
      keyExtractor={(r) => r.creatorId}
      contentContainerStyle={{
        paddingHorizontal: space.lg,
        paddingBottom: TAB_BAR_CLEARANCE,
      }}
      renderItem={({ item }) => {
        const creator = getCreator(item.creatorId);
        if (!creator) return null;
        return (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push(`/chat/${creator.id}`)}
            style={({ pressed }) => ({
              flexDirection: "row",
              alignItems: "center",
              gap: space.md,
              paddingVertical: space.md,
              opacity: pressed ? 0.7 : 1,
            })}
          >
            <Avatar
              name={creator.name}
              photo={coverPhoto(creator)}
              size={56}
              ring={item.yourTurn ? colors.like : undefined}
            />
            <View style={{ flex: 1, gap: 2 }}>
              <View
                style={{ flexDirection: "row", alignItems: "center", gap: 6 }}
              >
                <Text
                  variant="heading"
                  style={{ flexShrink: 1 }}
                  numberOfLines={1}
                >
                  {creator.name}
                </Text>
                {creator.verificationTier >= 2 && (
                  <Icon name="verified" size={15} color={colors.accent} />
                )}
              </View>
              <Text
                variant="caption"
                color={item.yourTurn ? colors.ink : colors.inkMuted}
                numberOfLines={1}
              >
                {previewOf(item.last, me.hiddenWords)}
              </Text>
              {item.yourTurn && (
                <Text variant="micro" color={colors.like}>
                  Your turn
                </Text>
              )}
            </View>
            <View style={{ alignItems: "flex-end", gap: 6 }}>
              <Text variant="micro" color={colors.inkSubtle}>
                {timeAgo(item.last?.at ?? item.createdAt)}
              </Text>
              {item.yourTurn && (
                <View
                  style={{
                    width: 9,
                    height: 9,
                    borderRadius: 5,
                    backgroundColor: colors.accent,
                  }}
                />
              )}
            </View>
          </Pressable>
        );
      }}
    />
  );
}

function Requests({ requests }: { requests: Creator[] }) {
  if (requests.length === 0) {
    return (
      <EmptyState
        icon="bell"
        title="No requests right now"
        body="When someone likes your profile first, they show up here."
      />
    );
  }
  return (
    <FlatList
      data={requests}
      keyExtractor={(c) => c.id}
      contentContainerStyle={{
        padding: space.lg,
        paddingTop: 0,
        paddingBottom: TAB_BAR_CLEARANCE,
        gap: space.md,
      }}
      ListHeaderComponent={
        <Text
          variant="caption"
          color={colors.inkMuted}
          style={{ marginBottom: space.sm }}
        >
          These creators want to work with you. Accept to start chatting.
        </Text>
      }
      renderItem={({ item }) => <RequestCard creator={item} />}
    />
  );
}

function RequestCard({ creator }: { creator: Creator }) {
  const me = useMe();
  const { acceptRequest, declineRequest } = useActivity();
  const like = creator.likesYou!;
  const hidden = containsHiddenWord(like.note, me.hiddenWords);
  const score = scoreCandidate(me, creator, { includeRemote: true })?.score;

  return (
    <Card style={{ gap: space.md }}>
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push(`/creator/${creator.id}`)}
        style={{ flexDirection: "row", alignItems: "center", gap: space.md }}
      >
        <Avatar name={creator.name} photo={coverPhoto(creator)} size={56} />
        <View style={{ flex: 1 }}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: space.xs,
            }}
          >
            <Text variant="heading">{creator.name}</Text>
            {creator.verificationTier >= 2 && (
              <Icon name="verified" size={16} color={colors.accent} />
            )}
          </View>
          <Text variant="caption" color={colors.inkMuted}>
            {roleLine(creator)}
          </Text>
          {score !== undefined && (
            <View style={{ marginTop: 4 }}>
              <MatchPill score={score} />
            </View>
          )}
        </View>
        <Icon name="chevronRight" size={18} color={colors.inkSubtle} />
      </Pressable>

      <View
        style={{
          backgroundColor: colors.surfaceAlt,
          borderRadius: 14,
          padding: space.md,
          gap: 4,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: space.xs }}>
          <Icon name="heart" size={14} color={colors.accent} />
          <Text variant="caption" color={colors.accent} style={{ fontWeight: "600" }}>
            Liked your {like.section}
          </Text>
        </View>
        {like.note &&
          (hidden ? (
            <Text variant="caption" color={colors.inkSubtle}>
              Note hidden: it contains one of your hidden words.
            </Text>
          ) : (
            <Text variant="heading">“{like.note}”</Text>
          ))}
      </View>

      <View
        style={{ flexDirection: "row", gap: space.md, alignItems: "center" }}
      >
        <IconButton
          icon="close"
          label={`Decline ${firstName(creator.name)}`}
          size={50}
          color={colors.pass}
          onPress={() => declineRequest(creator.id)}
        />
        <Button
          label="Accept and open collab"
          icon="chat"
          style={{ flex: 1 }}
          onPress={() => {
            acceptRequest(creator);
            router.push(`/chat/${creator.id}`);
          }}
        />
      </View>
    </Card>
  );
}
