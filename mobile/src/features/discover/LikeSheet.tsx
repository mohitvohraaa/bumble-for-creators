/**
 * Like one part of a profile and add a note (Hinge-style). The note opens
 * the chat if it's a match, and shows in their "wants to work with you"
 * inbox otherwise.
 */
import { useState } from 'react';
import { View } from 'react-native';

import { firstName } from '@/features/creator/format';
import type { Creator } from '@/domain/types';
import { Button, colors, Icon, radius, Sheet, space, Text, TextField } from '@/ui';

export function LikeSheet({
  target,
  onClose,
  onSend,
}: {
  target: { creator: Creator; section: string } | null;
  onClose: () => void;
  onSend: (note: string) => void;
}) {
  const [note, setNote] = useState('');
  const name = target ? firstName(target.creator.name) : '';

  const send = () => {
    onSend(note.trim());
    setNote('');
  };

  return (
    <Sheet
      visible={target !== null}
      onClose={onClose}
      title={`Collab with ${name}?`}
      footer={<Button label={note.trim() ? 'Send like with note' : 'Send like'} icon="heart" onPress={send} />}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, backgroundColor: colors.accentSoft, borderRadius: radius.md, padding: space.md }}>
        <Icon name="heart" size={16} color={colors.accent} />
        <Text variant="caption" style={{ flex: 1 }}>
          You’re liking their {target?.section}
        </Text>
      </View>
      <TextField
        label="Add a note (optional)"
        placeholder={`Pitch ${name} a shoot idea…`}
        value={note}
        onChangeText={setNote}
        multiline
        maxLength={200}
      />
      <Text variant="caption" color={colors.inkSubtle}>
        A specific idea gets more replies than “hi”.
      </Text>
    </Sheet>
  );
}
