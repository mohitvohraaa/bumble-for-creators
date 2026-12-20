/**
 * The chat with a match (route: /chat/[id]).
 *
 * - On top, the next step towards making something together: say hi, agree on
 *   the idea, pick a public place. Each step ticks itself off from the chat.
 * - Below, the messages: system notes, liked parts of a profile, text, and
 *   meetup proposals that are always at a public hub (ADR-005).
 */
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View, type ScrollViewInstance } from 'react-native';

import { getHub, HUBS } from '@/domain/hubs';
import type { Creator } from '@/domain/types';
import { firstName, roleLine, townName } from '@/features/creator/format';
import { coverPhoto } from '@/features/creator/media';
import { useActivity } from '@/state/activity';
import { containsHiddenWord, type Message } from '@/state/activity-logic';
import { usePerson } from '@/state/discover';
import { useMe } from '@/state/profile';
import { Avatar, Button, Card, colors, Divider, EmptyState, Icon, IconButton, Photo, Screen, Sheet, space, Steps, Text, type, type IconName } from '@/ui';

/** A street scene on meetup cards (free Unsplash photo). */
const MEETUP_PHOTO = 'https://images.unsplash.com/photo-1765644818677-11f5295955ec?w=600&q=70&auto=format&fit=crop';

export function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const creator = usePerson(id);
  const { state } = useActivity();

  if (!creator || !state.matches[creator.id]) {
    return (
      <Screen>
        <EmptyState icon="chat" title="No chat here" body="It opens once you’ve both said yes." action={<Button label="Go back" onPress={() => router.back()} />} />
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
        <View style={{ flexDirection: 'row', alignItems: 'center', height: 62, paddingHorizontal: space.md, gap: space.xs }}>
          <IconButton icon="back" label="Back" background="transparent" onPress={() => router.back()} />
          <Pressable accessibilityRole="button" accessibilityLabel={`${firstName(creator.name)}’s profile`} onPress={() => router.push(`/creator/${creator.id}`)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <Avatar name={creator.name} photo={coverPhoto(creator)} size={44} />
            <View style={{ flex: 1 }}>
              <Text variant="heading" numberOfLines={1} style={{ lineHeight: 22 }}>
                {firstName(creator.name)}
              </Text>
              <Text variant="caption" color={colors.inkMuted} numberOfLines={1}>
                {roleLine(creator)}
              </Text>
            </View>
          </Pressable>
        </View>

        <NextStep name={firstName(creator.name)} messages={messages} onPickPlace={() => setHubsOpen(true)} />

        <ScrollView ref={scroll} contentContainerStyle={{ flexGrow: 1, justifyContent: 'flex-end', padding: space.lg, gap: space.sm }} onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}>
          {messages.map((m) => (
            <Bubble key={m.id} message={m} creator={creator} hiddenWords={me.hiddenWords} />
          ))}
        </ScrollView>

        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10, paddingHorizontal: space.lg, paddingVertical: space.sm }}>
          <IconButton icon="location" label="Propose a place to meet" size={52} onPress={() => setHubsOpen(true)} />
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder={`Message ${firstName(creator.name)}`}
            accessibilityLabel={`Message ${firstName(creator.name)}`}
            placeholderTextColor={colors.inkMuted}
            selectionColor={colors.accent}
            multiline
            rows={1}
            style={[type.body, { flex: 1, minWidth: 0, fontSize: 18, color: colors.ink, backgroundColor: colors.soft, borderWidth: 1.5, borderColor: colors.line, borderRadius: 26, paddingHorizontal: 20, paddingTop: 13, paddingBottom: 13, minHeight: 52, maxHeight: 130, outlineStyle: 'solid', outlineWidth: 0 }]}
          />
          <IconButton icon="send" label="Send" size={52} color={colors.onAccent} background={colors.accent} disabled={!text.trim()} onPress={send} />
        </View>
      </KeyboardAvoidingView>

      <Sheet visible={hubsOpen} onClose={() => setHubsOpen(false)} title="Meet at a public place">
        <Text color={colors.inkMuted}>First meetups happen where other people are around.</Text>
        <View>
          {hubs.map((h) => (
            <View key={h.id}>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  proposeMeetup(creator.id, h.id);
                  setHubsOpen(false);
                }}
                style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 66, opacity: pressed ? 0.6 : 1 })}>
                <Icon name="location" color={colors.accent} />
                <View style={{ flex: 1 }}>
                  <Text variant="bodyStrong" style={{ fontSize: 18 }}>
                    {h.name}
                  </Text>
                  <Text variant="caption" color={colors.inkMuted}>
                    {townName(h.townId)}
                  </Text>
                </View>
              </Pressable>
              <Divider />
            </View>
          ))}
        </View>
      </Sheet>
    </Screen>
  );
}

/** The next of three steps from "matched" to "making something", worked out from the chat itself. */
function NextStep({ name, messages, onPickPlace }: { name: string; messages: Message[]; onPickPlace: () => void }) {
  const iSaid = messages.some((m) => m.from === 'me' && m.kind === 'text');
  const theySaid = messages.some((m) => m.from === 'them' && m.kind === 'text');
  const place = messages.some((m) => m.kind === 'meetup');
  const steps: { icon: IconName; label: string; done: boolean }[] = [
    { icon: 'chat', label: `Say hi to ${name}`, done: iSaid },
    { icon: 'people', label: 'Agree on the idea', done: iSaid && theySaid },
    { icon: 'location', label: 'Pick a public place to meet', done: place },
  ];
  const next = steps.find((s) => !s.done);
  if (!next) return null;
  return (
    <Card tint style={{ marginHorizontal: space.lg, marginTop: 6, borderRadius: 22, paddingVertical: 13, paddingHorizontal: space.lg, flexDirection: 'row', alignItems: 'center', gap: space.md }}>
      <Icon name={next.icon} color={colors.ink} />
      <View style={{ flex: 1, gap: space.sm }}>
        <Text variant="bodyStrong">{next.label}</Text>
        <Steps done={steps.filter((s) => s.done).length} total={steps.length} height={5} />
      </View>
      {next.icon === 'location' && (
        <Text variant="bodyStrong" color={colors.accent} accessibilityRole="button" onPress={onPickPlace} suppressHighlighting style={{ paddingVertical: space.sm }}>
          Choose
        </Text>
      )}
    </Card>
  );
}

const bubble = (mine: boolean) =>
  ({
    alignSelf: mine ? 'flex-end' : 'flex-start',
    maxWidth: '78%',
    borderRadius: 24,
    borderBottomRightRadius: mine ? 7 : 24,
    borderBottomLeftRadius: mine ? 24 : 7,
    paddingHorizontal: 17,
    paddingVertical: 11,
  }) as const;

function Bubble({ message: m, creator, hiddenWords }: { message: Message; creator: Creator; hiddenWords: string[] }) {
  const [revealed, setRevealed] = useState(false);
  const mine = m.from === 'me';

  if (m.kind === 'system') {
    return (
      <View style={{ alignItems: 'center', gap: 4, paddingVertical: space.md, paddingHorizontal: space.xl }}>
        <Text variant="bodyStrong" style={{ textAlign: 'center' }}>
          {m.text}
        </Text>
        <Text variant="caption" color={colors.inkMuted} style={{ textAlign: 'center' }}>
          Meet at public places. Never pay a “joining fee” to make something together.
        </Text>
      </View>
    );
  }

  if (!mine && containsHiddenWord(m.text, hiddenWords) && !revealed) {
    return (
      <Pressable accessibilityRole="button" onPress={() => setRevealed(true)} style={[bubble(false), { borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.line, flexDirection: 'row', gap: space.sm, alignItems: 'center' }]}>
        <Icon name="eyeOff" size={18} color={colors.inkMuted} />
        <Text color={colors.inkMuted} style={{ flexShrink: 1 }}>
          Has one of your hidden words. Tap to show.
        </Text>
      </Pressable>
    );
  }

  if (m.kind === 'like') {
    return (
      <View style={[bubble(mine), { backgroundColor: colors.tint, gap: 4 }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Icon name="heart" size={16} color={colors.accent} filled />
          <Text variant="caption" color={colors.accent} style={{ flexShrink: 1 }}>
            {mine ? `You liked ${firstName(creator.name)}’s ${m.section}` : `Liked your ${m.section}`}
          </Text>
        </View>
        {m.text ? <Text style={{ fontSize: 18 }}>{m.text}</Text> : null}
      </View>
    );
  }

  if (m.kind === 'meetup' && m.hubId) {
    const hub = getHub(m.hubId);
    return (
      <View style={[bubble(mine), { width: '78%', backgroundColor: colors.tint, paddingHorizontal: 0, paddingVertical: 0, overflow: 'hidden' }]}>
        <Photo source={MEETUP_PHOTO} style={{ height: 110, width: '100%' }} />
        <View style={{ paddingHorizontal: 17, paddingVertical: 13 }}>
          <Text variant="caption" color={colors.inkMuted}>
            {mine ? 'You want to meet at' : `${firstName(creator.name)} wants to meet at`}
          </Text>
          <Text variant="heading">{hub.name}</Text>
          <Text variant="caption" color={colors.inkMuted}>
            {townName(hub.townId)}, a public place
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[bubble(mine), { backgroundColor: mine ? colors.accent : colors.bubble }]}>
      <Text color={mine ? colors.onAccent : colors.ink} style={{ fontSize: 18 }}>
        {m.text}
      </Text>
    </View>
  );
}
