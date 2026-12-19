/**
 * The moment you both want to collab. Instead of a confetti screen it
 * hands you straight into the collab space (Vampr), which is the chat with
 * a short plan pinned on top (Bumble goes straight to chat too).
 */
import { Modal, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';

import type { Creator } from '@/domain/types';
import { firstName } from '@/features/creator/format';
import { coverPhoto } from '@/features/creator/media';
import { useMe } from '@/state/profile';
import { Avatar, Button, colors, space, Text } from '@/ui';

export function MatchModal({ creator, onOpen, onClose }: { creator: Creator | null; onOpen: () => void; onClose: () => void }) {
  const me = useMe();
  return (
    <Modal visible={creator !== null} transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.94)', alignItems: 'center', justifyContent: 'center', padding: space.xl, gap: space.xl }}>
        {creator && (
          <>
            <Animated.View entering={ZoomIn.springify().damping(14)} style={{ flexDirection: 'row' }}>
              <Avatar name={me.name} photo={me.selfie?.uri} size={112} ring={colors.accent} />
              <View style={{ marginLeft: -24 }}>
                <Avatar name={creator.name} photo={coverPhoto(creator)} size={112} ring={colors.like} />
              </View>
            </Animated.View>
            <View style={{ gap: space.sm, alignItems: 'center' }}>
              <Text variant="display" style={{ textAlign: 'center' }}>
                You and {firstName(creator.name)} want to collab
              </Text>
              <Text color={colors.inkMuted} style={{ textAlign: 'center' }}>
                Your collab space is open. Agree on the idea, pick a public place to meet, and start shooting.
              </Text>
            </View>
            <View style={{ alignSelf: 'stretch', gap: space.sm }}>
              <Button label="Open collab space" icon="chat" onPress={onOpen} />
              <Button label="Keep swiping" variant="ghost" onPress={onClose} />
            </View>
          </>
        )}
      </View>
    </Modal>
  );
}
