/**
 * The collab space with a match (route: /chat/[id]).
 *
 * - On top, a short plan (Vampr's collab space): say hi, agree on the
 *   idea, pick a public place. Each step ticks itself off from the chat.
 * - Below, the chat with rich bubbles (Bumble): system notes, liked-section
 *   cards, text, and meetup proposals that are always at a public hub
 *   (ADR-005).
 */
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View, type ScrollViewInstance } from 'react-native';

import { getCreator } from '@/data/sample-creators';
import { getHub, HUBS } from '@/domain/hubs';
import type { Creator } from '@/domain/types';
import { firstName, roleLine, townName } from '@/features/creator/format';
import { coverPhoto } from '@/features/creator/media';
import { useActivity } from '@/state/activity';
import { containsHiddenWord, type Message } from '@/state/activity-logic';
import { useMe } from '@/state/profile';
import { Avatar, Button, Card, colors, EmptyState, Icon, IconButton, Photo, radius, Screen, Sheet, space, Text, type } from '@/ui';

/** A street scene behind meetup cards (free Unsplash photo). */
const MEETUP_PHOTO = 'https://images.unsplash.com/photo-1765644818677-11f5295955ec?w=600&q=70&auto=format&fit=crop';

export function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const creator = getCreator(id);
  const { state } = useActivity();

  if (!creator || !state.matches[creator.id]) {
    return (
      <Screen>
        <EmptyState icon="chat" title="No collab space here" body="It opens once you’ve both connected." action={<Button label="Go back" onPress={() => router.back()} />} />
      </Screen>
    );
  }
  return <Chat creator={creator} messages={state.messages[creator.id] ?? []} />;
}

function Chat({ creator, messages }: { creator: Creator; messages: Message[] }) {
  const me = useMe();
  const { sendMessage, proposeMeetup } = useActivity();
  const [text, setText] = useState('');
  const [hubsOpen, setHubsOpen] = useState(false);
  const scroll = useRef<ScrollViewInstance>(null);

  // Suggest hubs in their town and yours first.
  const hubs = [...HUBS].sort((a, b) => rank(b) - rank(a));
  function rank(h: (typeof HUBS)[number]) {
    return (h.townId === creator.townId ? 2 : 0) + (h.townId === me.townId ? 1 : 0);
  }

  const send = () => {
    sendMessage(creator.id, text);
    setText('');
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        {/* Header */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.md, paddingVertical: space.sm }}>
          <IconButton icon="back" label="Back" onPress={() => router.back()} />
          <Pressable accessibilityRole="button" onPress={() => router.push(`/creator/${creator.id}`)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <Avatar name={creator.name} photo={coverPhoto(creator)} size={42} />
            <View style={{ flex: 1 }}>
              <Text variant="heading" numberOfLines={1}>
                {creator.name}
              </Text>
              <Text variant="caption" color={colors.inkMuted} numberOfLines={1}>
                {roleLine(creator)} in {townName(creator.townId)}
              </Text>
            </View>
          </Pressable>
        </View>

        {/* The plan sits at the top of the scroll, then the messages. */}
        <ScrollView ref={scroll} contentContainerStyle={{ padding: space.md, gap: space.md }} onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}>
          <CollabPlan creator={creator} messages={messages} onPickPlace={() => setHubsOpen(true)} />
          {messages.map((m) => (
            <Bubble key={m.id} message={m} creator={creator} hiddenWords={me.hiddenWords} />
          ))}
        </ScrollView>

        {/* Composer */}
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: space.sm, paddingHorizontal: space.md, paddingVertical: space.sm }}>
          <IconButton icon="location" label="Propose a meetup" size={44} onPress={() => setHubsOpen(true)} />
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder={`Message ${firstName(creator.name)}`}
            placeholderTextColor={colors.inkSubtle}
            selectionColor={colors.accent}
            multiline
            style={[type.body, { flex: 1, color: colors.ink, backgroundColor: colors.surfaceAlt, borderRadius: 22, paddingHorizontal: space.lg, paddingTop: 11, paddingBottom: 11, maxHeight: 120 }]}
          />
          <IconButton icon="send" label="Send" size={44} color={colors.onAccent} background={text.trim() ? colors.accent : colors.surfaceRaised} onPress={send} />
        </View>
      </KeyboardAvoidingView>

      <Sheet visible={hubsOpen} onClose={() => setHubsOpen(false)} title="Meet at a public place">
        <Text variant="caption" color={colors.inkMuted}>
          First meetups happen in busy public places. Pick one to propose.
        </Text>
        {hubs.map((h) => (
          <Pressable
            key={h.id}
            accessibilityRole="button"
            onPress={() => {
              proposeMeetup(creator.id, h.id);
              setHubsOpen(false);
            }}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.sm, opacity: pressed ? 0.6 : 1 })}>
            <View style={{ width: 40, height: 40, borderRadius: radius.sm, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="location" size={18} color={colors.accent} />
            </View>
            <View style={{ flex: 1 }}>
              <Text variant="bodyStrong">{h.name}</Text>
              <Text variant="caption" color={colors.inkMuted}>
                {townName(h.townId)}, {h.kind}
              </Text>
            </View>
          </Pressable>
        ))}
      </Sheet>
    </Screen>
  );
}

/** The three steps from "matched" to "shooting", ticked off from the chat itself. */
function CollabPlan({ creator, messages, onPickPlace }: { creator: Creator; messages: Message[]; onPickPlace: () => void }) {
  const me = useMe();
  const iSaid = messages.some((m) => m.from === 'me' && m.kind === 'text');
  const theySaid = messages.some((m) => m.from === 'them' && m.kind === 'text');
  const place = messages.some((m) => m.kind === 'meetup');
  const steps = [
    { label: 'Say hi', done: iSaid },
    { label: 'Agree on the idea', done: iSaid && theySaid },
    { label: 'Pick a public place to meet', done: place, action: place ? undefined : onPickPlace },
  ];
  const done = steps.filter((s) => s.done).length;
  return (
    <Card style={{ gap: space.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <View style={{ flexDirection: 'row' }}>
          <Avatar name={me.name} photo={me.selfie?.uri} size={36} />
          <View style={{ marginLeft: -10 }}>
            <Avatar name={creator.name} photo={coverPhoto(creator)} size={36} />
          </View>
        </View>
        <View style={{ flex: 1 }}>
          <Text variant="heading">Collab space</Text>
          <Text variant="caption" color={colors.inkMuted}>
            {done} of {steps.length} done
          </Text>
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 4 }}>
        {steps.map((s) => (
          <View key={s.label} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: s.done ? colors.like : colors.surfaceRaised }} />
        ))}
      </View>
      {steps.map((s) => (
        <Pressable key={s.label} disabled={!s.action} onPress={s.action} accessibilityRole={s.action ? 'button' : undefined} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <Icon name={s.done ? 'checkCircle' : 'circle'} size={18} color={s.done ? colors.like : colors.inkSubtle} />
          <Text style={{ flex: 1 }} color={s.done ? colors.inkMuted : colors.ink}>
            {s.label}
          </Text>
          {s.action && (
            <Text variant="caption" color={colors.accent} style={{ fontWeight: '700' }}>
              Choose
            </Text>
          )}
        </Pressable>
      ))}
    </Card>
  );
}

function Bubble({ message: m, creator, hiddenWords }: { message: Message; creator: Creator; hiddenWords: string[] }) {
  const [revealed, setRevealed] = useState(false);
  const mine = m.from === 'me';
  const align = mine ? 'flex-end' : 'flex-start';

  if (m.kind === 'system') {
    return (
      <View style={{ alignItems: 'center', gap: 4, paddingVertical: space.sm }}>
        <Text variant="caption" color={colors.inkMuted} style={{ fontWeight: '600' }}>
          {m.text}
        </Text>
        <Text variant="caption" color={colors.inkSubtle} style={{ textAlign: 'center' }}>
          Meet at public places. Never pay a “joining fee” to collaborate.
        </Text>
      </View>
    );
  }

  if (!mine && containsHiddenWord(m.text, hiddenWords) && !revealed) {
    return (
      <Pressable accessibilityRole="button" onPress={() => setRevealed(true)} style={{ alignSelf: align, maxWidth: '80%', borderRadius: radius.lg, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.surfaceRaised, padding: space.md, flexDirection: 'row', gap: space.sm, alignItems: 'center' }}>
        <Icon name="eyeOff" size={16} color={colors.inkSubtle} />
        <Text variant="caption" color={colors.inkSubtle}>
          Hidden: contains a hidden word. Tap to show.
        </Text>
      </Pressable>
    );
  }

  if (m.kind === 'like') {
    return (
      <View style={{ alignSelf: align, maxWidth: '85%', backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.accentSoft, padding: space.md, gap: space.xs }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
          <Icon name="heart" size={14} color={colors.accent} />
          <Text variant="caption" color={colors.accent} style={{ fontWeight: '700' }}>
            {mine ? `You liked ${firstName(creator.name)}’s ${m.section}` : `Liked your ${m.section}`}
          </Text>
        </View>
        {m.text ? <Text variant="heading">“{m.text}”</Text> : null}
      </View>
    );
  }

  if (m.kind === 'meetup' && m.hubId) {
    const hub = getHub(m.hubId);
    return (
      <View style={{ alignSelf: align, width: '78%', backgroundColor: colors.surface, borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: colors.line }}>
        <View style={{ height: 88, alignItems: 'center', justifyContent: 'center' }}>
          <Photo uri={MEETUP_PHOTO} style={[StyleSheet.absoluteFill, { opacity: 0.5 }]} />
          <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="location" size={22} color={colors.onAccent} />
          </View>
        </View>
        <View style={{ padding: space.md, gap: 2 }}>
          <Text variant="caption" color={colors.inkMuted}>
            {mine ? 'You proposed a meetup' : 'Meetup proposed'}
          </Text>
          <Text variant="title">{hub.name}</Text>
          <Text variant="caption" color={colors.inkMuted}>
            {townName(hub.townId)}, a public place
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View
      style={{
        alignSelf: align,
        maxWidth: '78%',
        backgroundColor: mine ? colors.accent : colors.surfaceAlt,
        borderRadius: 20,
        borderBottomRightRadius: mine ? 6 : 20,
        borderBottomLeftRadius: mine ? 20 : 6,
        paddingHorizontal: space.md + 2,
        paddingVertical: space.sm + 2,
      }}>
      <Text color={mine ? colors.onAccent : colors.ink}>{m.text}</Text>
    </View>
  );
}
