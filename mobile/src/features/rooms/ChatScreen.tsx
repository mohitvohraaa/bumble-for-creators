/**
 * A chat with a match (route: /chat/[id]), Bumble-style rich bubbles:
 * system notes, liked-section cards, text, and meetup proposals that are
 * always at a public hub (ADR-005).
 */
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View, type ScrollViewInstance } from 'react-native';

import { getCreator } from '@/data/sample-creators';
import { getHub, HUBS } from '@/domain/hubs';
import type { Creator } from '@/domain/types';
import { firstName, roleColor, roleLine, townName } from '@/features/creator/format';
import { useActivity } from '@/state/activity';
import { containsHiddenWord, type Message } from '@/state/activity-logic';
import { useMe } from '@/state/profile';
import { Avatar, Button, colors, EmptyState, Icon, IconButton, Pill, radius, Screen, Sheet, space, Text, type } from '@/ui';

export function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const creator = getCreator(id);
  const { state } = useActivity();

  if (!creator || !state.matches[creator.id]) {
    return (
      <Screen>
        <EmptyState icon="chat" title="No chat here" body="You can chat once you’ve both liked each other." action={<Button label="Go back" onPress={() => router.back()} />} />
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
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.md, paddingVertical: space.sm, borderBottomWidth: 1, borderBottomColor: colors.line }}>
          <IconButton icon="back" label="Back" size={40} onPress={() => router.back()} />
          <Pressable accessibilityRole="button" onPress={() => router.push(`/creator/${creator.id}`)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <Avatar name={creator.name} color={roleColor(creator)} size={40} />
            <View style={{ flex: 1 }}>
              <Text variant="heading" numberOfLines={1}>
                {creator.name}
              </Text>
              <Text variant="caption" color={colors.inkMuted} numberOfLines={1}>
                {roleLine(creator)} · {townName(creator.townId)}
              </Text>
            </View>
          </Pressable>
        </View>

        {/* Messages */}
        <ScrollView ref={scroll} contentContainerStyle={{ padding: space.lg, gap: space.md }} onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}>
          {messages.map((m) => (
            <Bubble key={m.id} message={m} creator={creator} hiddenWords={me.hiddenWords} />
          ))}
        </ScrollView>

        {/* Composer */}
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: space.sm, padding: space.md, borderTopWidth: 1, borderTopColor: colors.line }}>
          <IconButton icon="location" label="Propose a meetup" size={44} onPress={() => setHubsOpen(true)} />
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder={`Message ${firstName(creator.name)}`}
            placeholderTextColor={colors.inkSubtle}
            selectionColor={colors.accent}
            multiline
            style={[type.body, { flex: 1, color: colors.ink, backgroundColor: colors.surfaceAlt, borderRadius: radius.lg, paddingHorizontal: space.lg, paddingTop: 12, paddingBottom: 12, maxHeight: 120 }]}
          />
          <IconButton icon="send" label="Send" size={44} color={colors.onAccent} background={text.trim() ? colors.accent : colors.surfaceRaised} border="transparent" onPress={send} />
        </View>
      </KeyboardAvoidingView>

      <Sheet visible={hubsOpen} onClose={() => setHubsOpen(false)} title="Meet at a public hub">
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
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md, borderBottomWidth: 1, borderBottomColor: colors.line, opacity: pressed ? 0.6 : 1 })}>
            <Icon name="location" size={20} color={colors.accent} />
            <View style={{ flex: 1 }}>
              <Text variant="bodyStrong">{h.name}</Text>
              <Text variant="caption" color={colors.inkMuted}>
                {townName(h.townId)} · {h.kind}
              </Text>
            </View>
          </Pressable>
        ))}
      </Sheet>
    </Screen>
  );
}

function Bubble({ message: m, creator, hiddenWords }: { message: Message; creator: Creator; hiddenWords: string[] }) {
  const [revealed, setRevealed] = useState(false);
  const mine = m.from === 'me';
  const align = mine ? 'flex-end' : 'flex-start';

  if (m.kind === 'system') {
    return (
      <View style={{ alignItems: 'center', gap: space.sm, paddingVertical: space.md }}>
        <Pill label={m.text} icon="sparkle" />
        <Text variant="caption" color={colors.inkSubtle} style={{ textAlign: 'center' }}>
          Meet at public hubs. Never pay a “joining fee” to collaborate.
        </Text>
      </View>
    );
  }

  if (!mine && containsHiddenWord(m.text, hiddenWords) && !revealed) {
    return (
      <Pressable accessibilityRole="button" onPress={() => setRevealed(true)} style={{ alignSelf: align, maxWidth: '80%', borderRadius: radius.lg, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.line, padding: space.md, flexDirection: 'row', gap: space.sm, alignItems: 'center' }}>
        <Icon name="eyeOff" size={16} color={colors.inkSubtle} />
        <Text variant="caption" color={colors.inkSubtle}>
          Hidden: contains a hidden word. Tap to show.
        </Text>
      </Pressable>
    );
  }

  if (m.kind === 'like') {
    return (
      <View style={{ alignSelf: align, maxWidth: '85%', backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.accent, padding: space.md, gap: space.xs }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
          <Icon name="heart" size={14} color={colors.accent} />
          <Text variant="micro" color={colors.accent}>
            {mine ? `YOU LIKED ${firstName(creator.name).toUpperCase()}’S ${m.section?.toUpperCase()}` : `LIKED YOUR ${m.section?.toUpperCase()}`}
          </Text>
        </View>
        {m.text ? <Text>“{m.text}”</Text> : null}
      </View>
    );
  }

  if (m.kind === 'meetup' && m.hubId) {
    const hub = getHub(m.hubId);
    return (
      <View style={{ alignSelf: align, width: '80%', backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, overflow: 'hidden' }}>
        <View style={{ height: 72, backgroundColor: colors.surfaceRaised, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="location" size={28} color={colors.accent} />
        </View>
        <View style={{ padding: space.md, gap: space.xs }}>
          <Text variant="micro" color={colors.inkMuted}>
            {mine ? 'YOU PROPOSED A MEETUP' : 'MEETUP PROPOSED'}
          </Text>
          <Text variant="heading">{hub.name}</Text>
          <Text variant="caption" color={colors.inkMuted}>
            {townName(hub.townId)} · public place
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View
      style={{
        alignSelf: align,
        maxWidth: '80%',
        backgroundColor: mine ? colors.accent : colors.surfaceAlt,
        borderRadius: radius.lg,
        borderBottomRightRadius: mine ? 4 : radius.lg,
        borderBottomLeftRadius: mine ? radius.lg : 4,
        paddingHorizontal: space.md,
        paddingVertical: space.sm + 2,
      }}>
      <Text color={mine ? colors.onAccent : colors.ink}>{m.text}</Text>
    </View>
  );
}
