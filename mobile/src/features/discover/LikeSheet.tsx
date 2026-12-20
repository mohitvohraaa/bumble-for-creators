/**
 * Like one part of a profile and add a note (Hinge-style). The note opens
 * the chat if it's a match, and shows in their Likes tab
 * otherwise.
 */
import { useState } from 'react';

import { firstName } from '@/features/creator/format';
import type { Creator } from '@/domain/types';
import { Button, colors, Sheet, Text, TextField } from '@/ui';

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
    <Sheet visible={target !== null} onClose={onClose} title={`You like ${name}’s ${target?.section.startsWith('“') ? 'answer' : target?.section}`} footer={<Button label={note.trim() ? 'Send' : 'Connect without a note'} icon="connect" variant="pop" onPress={send} />}>
      <TextField accessibilityLabel="Add a note" placeholder={`Tell ${name} your idea`} value={note} onChangeText={setNote} multiline maxLength={200} />
      <Text color={colors.inkMuted}>An idea gets more replies than “hi”.</Text>
    </Sheet>
  );
}
