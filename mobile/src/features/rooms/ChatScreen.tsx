/**
 * A chat with a match (route: /chat/[id]), Bumble-style rich bubbles:
 * system notes, liked-section cards, text, and meetup proposals that are
 * always at a public hub (ADR-005).
 */
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View, type ScrollViewInstance } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';

import { getCreator } from '@/data/sample-creators';
import { getHub, HUBS } from '@/domain/hubs';
import type { Creator } from '@/domain/types';
import { firstName, roleColor, roleLine, townName } from '@/features/creator/format';
import { useActivity } from '@/state/activity';
import { containsHiddenWord, type Message } from '@/state/activity-logic';
import { useMe } from '@/state/profile';
import { Avatar, Brackets, Button, colors, EmptyState, Glass, Icon, IconButton, Pill, radius, Screen, Sheet, space, Text, type } from '@/ui';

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
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.md, paddingVertical: space.sm, borderBottomWidth: 1, borderBottomColor: colors.edgeDark }}>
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
            <Animated.View key={m.id} entering={FadeInUp.springify().damping(20)}>
              <Bubble message={m} creator={creator} hiddenWords={me.hiddenWords} />
            </Animated.View>
          ))}
        </ScrollView>

        {/* Composer */}
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: space.sm, padding: space.md, borderTopWidth: 1, borderTopColor: colors.edgeLight, backgroundColor: colors.surface }}>
          <IconButton icon="location" label="Propose a meetup" size={44} onPress={() => setHubsOpen(true)} />
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder={`Message ${firstName(creator.name)}`}
            placeholderTextColor={colors.inkSubtle}
            selectionColor={colors.accent}
            multiline
            style={[type.body, { flex: 1, color: colors.ink, backgroundColor: colors.bg, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, borderTopColor: colors.edgeDark, paddingHorizontal: space.lg, paddingTop: 12, paddingBottom: 12, maxHeight: 120 }]}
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
      <Glass style={{ alignSelf: align, maxWidth: '85%', padding: space.md, gap: space.xs, borderLeftWidth: 2, borderLeftColor: colors.accent }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
          <Icon name="heart" size={14} color={colors.accent} />
          <Text variant="caption" color={colors.accent} style={{ fontWeight: '600' }}>
            {mine ? `You liked ${firstName(creator.name)}’s ${m.section}` : `Liked your ${m.section}`}
          </Text>
        </View>
        {m.text ? <Text variant="quote">“{m.text}”</Text> : null}
      </Glass>
    );
  }

  if (m.kind === 'meetup' && m.hubId) {
    const hub = getHub(m.hubId);
    return (
      <Glass style={{ alignSelf: align, width: '80%', padding: 0 }}>
        {/* The place, framed in the viewfinder. */}
        <View style={{ height: 88, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
          <LinearGradient colors={[colors.accentSoft, 'rgba(125,137,255,0.12)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
          <Brackets size={14} inset={10} color="rgba(255,255,255,0.5)" />
          <Icon name="location" size={28} color={colors.accent} />
        </View>
        <View style={{ padding: space.md, gap: 2 }}>
          <Text variant="caption" color={colors.inkMuted}>
            {mine ? 'You proposed a meetup' : 'Meetup proposed'}
          </Text>
          <Text variant="title">{hub.name}</Text>
          <Text variant="caption" color={colors.inkMuted}>
            {townName(hub.townId)} · public place
          </Text>
        </View>
      </Glass>
    );
  }

  const corners = {
    borderRadius: radius.lg,
    borderBottomRightRadius: mine ? 6 : radius.lg,
    borderBottomLeftRadius: mine ? radius.lg : 6,
  };
  if (!mine) {
    return (
      <Glass style={[corners, { alignSelf: align, maxWidth: '80%', paddingHorizontal: space.md, paddingVertical: space.sm + 2 }]}>
        <Text>{m.text}</Text>
      </Glass>
    );
  }
  // Your messages are lit keys: the same vermilion as the primary button.
  return (
    <View style={[corners, { alignSelf: align, maxWidth: '80%', overflow: 'hidden', backgroundColor: colors.accent, borderWidth: 1, borderColor: colors.accentPressed, borderTopColor: 'rgba(255,255,255,0.3)', paddingHorizontal: space.md, paddingVertical: space.sm + 2 }]}>
      <LinearGradient pointerEvents="none" colors={['rgba(255,255,255,0.18)', 'rgba(255,255,255,0)', 'rgba(0,0,0,0.12)']} locations={[0, 0.5, 1]} style={StyleSheet.absoluteFill} />
      <Text color={colors.onAccent}>{m.text}</Text>
    </View>
  );
}
