/**
 * You both said yes: both photos lean into the V, and you can write the first
 * message right here. Sending it opens the chat.
 */
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, TextInput, useWindowDimensions, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Creator } from '@/domain/types';
import { firstName } from '@/features/creator/format';
import { coverPhoto } from '@/features/creator/media';
import { useActivity } from '@/state/activity';
import { useMe } from '@/state/profile';
import { Button, colors, IconButton, radius, space, Text, type, VeePhotos } from '@/ui';

export function MatchModal({ creator, onChat, onClose }: { creator: Creator | null; onChat: (id: string) => void; onClose: () => void }) {
  return (
    <Modal visible={creator !== null} animationType="fade" onRequestClose={onClose}>
      {creator && <ItsAMatch creator={creator} onChat={() => onChat(creator.id)} onClose={onClose} />}
    </Modal>
  );
}

function ItsAMatch({ creator, onChat, onClose }: { creator: Creator; onChat: () => void; onClose: () => void }) {
  const me = useMe();
  const { sendMessage } = useActivity();
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [text, setText] = useState('');
  const name = firstName(creator.name);
  const opener = creator.likesYou?.note ?? creator.prompts[0]?.answer;

  const send = () => {
    sendMessage(creator.id, text);
    onChat();
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: colors.accent, paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, space.lg), overflow: 'hidden' }}>
      <StatusBar style="light" />
      <View style={{ alignItems: 'flex-end', paddingHorizontal: space.md }}>
        <IconButton icon="close" label="Close" color={colors.onAccent} background="transparent" onPress={onClose} />
      </View>
      <View style={{ flex: 1, justifyContent: 'center', overflow: 'hidden' }}>
        <Animated.View entering={ZoomIn.springify().damping(14)}>
          <VeePhotos height={Math.max(140, Math.min(352, height * 0.42))} left={{ name: me.name, photo: coverPhoto(me) }} right={{ name: creator.name, photo: coverPhoto(creator) }} />
        </Animated.View>
      </View>
      <View style={{ paddingHorizontal: space.xl, paddingTop: 34, gap: 10 }}>
        <Text variant="poster" color={colors.onAccent} accessibilityRole="header" style={{ textAlign: 'center' }}>
          You and {name} both said yes
        </Text>
        {opener && (
          <Text color={colors.onAccent} numberOfLines={2} style={{ textAlign: 'center', fontSize: 18 }}>
            Start with “{opener}”
          </Text>
        )}
        <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.bg, borderRadius: radius.pill, height: 64, paddingLeft: 24, paddingRight: 7, marginTop: space.xl }}>
          <TextInput
            value={text}
            onChangeText={setText}
            onSubmitEditing={() => text.trim() && send()}
            placeholder={`Say hi to ${name}`}
            accessibilityLabel={`Say hi to ${name}`}
            placeholderTextColor={colors.inkMuted}
            selectionColor={colors.accent}
            returnKeyType="send"
            style={[type.body, { flex: 1, minWidth: 0, height: 50, fontSize: 18, color: colors.ink, outlineStyle: 'solid', outlineWidth: 0 }]}
          />
          <IconButton icon="send" label="Send" size={50} color={colors.onAccent} background={colors.accent} disabled={!text.trim()} onPress={send} />
        </View>
        <Button label="Keep looking" variant="outline" onPress={onClose} style={{ borderColor: 'transparent' }} />
      </View>
    </KeyboardAvoidingView>
  );
}
