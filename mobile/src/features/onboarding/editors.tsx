/**
 * Editors for the written and recorded parts of a profile: the prompt answer,
 * skills, past work and the voice prompt. Onboarding only asks for the
 * prompt; the rest opens from the Profile tab.
 */
import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { PROMPT_IDS, PROMPTS, SKILL_IDS, SKILLS, type PromptId } from '@/domain/taxonomy';
import type { MyProfile, PromptAnswer } from '@/domain/types';
import { Button, Card, Chip, ChipGroup, colors, Divider, Icon, IconButton, radius, SectionLabel, Sheet, space, Text, TextField, type } from '@/ui';

import { VoiceRecorder } from './VoiceRecorder';

type EditorProps = { value: MyProfile; onChange: (patch: Partial<MyProfile>) => void };

export function toggle<T>(list: T[], id: T, max = Infinity): T[] {
  if (list.includes(id)) return list.filter((x) => x !== id);
  return list.length < max ? [...list, id] : list;
}

const ANSWER_LENGTH = 150;

/** The mango card: pick a sentence, finish it in big letters. */
export function PromptCardEditor({ value, onChange }: { value: PromptAnswer; onChange: (p: PromptAnswer) => void }) {
  return (
    <View style={{ backgroundColor: colors.pop, borderRadius: radius.lg, paddingHorizontal: 22, paddingVertical: 20, gap: space.md }}>
      <PromptPicker value={value.promptId} color={colors.onPop} onPick={(promptId) => onChange({ ...value, promptId })} />
      <TextInput
        accessibilityLabel={PROMPTS[value.promptId].label}
        placeholder="Finish the sentence"
        placeholderTextColor="rgba(42,27,0,0.6)"
        selectionColor={colors.onPop}
        value={value.answer}
        onChangeText={(answer) => onChange({ ...value, answer })}
        multiline
        maxLength={ANSWER_LENGTH}
        style={[type.answer, { color: colors.onPop, minHeight: 130, textAlignVertical: 'top', outlineStyle: 'solid', outlineWidth: 0 }]}
      />
      <Text variant="caption" color={colors.onPop}>
        {value.answer.length} of {ANSWER_LENGTH}
      </Text>
    </View>
  );
}

export function SkillsAndCredits({ value, onChange }: EditorProps) {
  const [title, setTitle] = useState('');
  const [detail, setDetail] = useState('');
  const add = () => {
    onChange({ credits: [...value.credits, { title: title.trim(), detail: detail.trim() }] });
    setTitle('');
    setDetail('');
  };
  return (
    <>
      <View style={{ gap: space.md }}>
        <SectionLabel>Work you’ve done (up to 3)</SectionLabel>
        {value.credits.map((c, i) => (
          <Card key={`${c.title}-${i}`} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, padding: 14, borderRadius: radius.md }}>
            <View style={{ flex: 1 }}>
              <Text variant="bodyStrong">{c.title}</Text>
              {c.detail ? <Text color={colors.inkMuted}>{c.detail}</Text> : null}
            </View>
            <IconButton icon="trash" label={`Remove ${c.title}`} size={40} background={colors.bg} onPress={() => onChange({ credits: value.credits.filter((_, j) => j !== i) })} />
          </Card>
        ))}
        {value.credits.length < 3 && (
          <>
            <TextField placeholder="What, like “Sarafa food walk”" accessibilityLabel="What you made" value={title} onChangeText={setTitle} maxLength={60} />
            <TextField placeholder="Your part, like “Edited 12 reels”" accessibilityLabel="Your part in it" value={detail} onChangeText={setDetail} maxLength={60} />
            <Button label="Add" variant="tint" icon="plus" disabled={!title.trim()} onPress={add} />
          </>
        )}
      </View>
      <ChipGroup label="Skills and tools">
        {SKILL_IDS.map((id) => (
          <Chip key={id} label={SKILLS[id].label} small selected={value.skills.includes(id)} onPress={() => onChange({ skills: toggle(value.skills, id) })} />
        ))}
      </ChipGroup>
    </>
  );
}

export function PromptPicker({ value, onPick, color = colors.ink }: { value: PromptId; onPick: (id: PromptId) => void; color?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable accessibilityRole="button" hitSlop={8} onPress={() => setOpen(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <Text variant="bodyStrong" color={color} style={{ flex: 1 }}>
          {PROMPTS[value].label}
        </Text>
        <Text variant="bodyStrong" color={color} style={{ textDecorationLine: 'underline' }}>
          Change
        </Text>
      </Pressable>
      <Sheet visible={open} onClose={() => setOpen(false)} title="Pick a sentence">
        <View>
          {PROMPT_IDS.map((id) => (
            <View key={id}>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  onPick(id);
                  setOpen(false);
                }}
                style={{ flexDirection: 'row', alignItems: 'center', minHeight: 58, gap: space.md }}>
                <Text variant="bodyStrong" style={{ flex: 1, fontSize: 18 }}>
                  {PROMPTS[id].label}
                </Text>
                {id === value && <Icon name="check" color={colors.accent} />}
              </Pressable>
              <Divider />
            </View>
          ))}
        </View>
      </Sheet>
    </>
  );
}

export function VoicePrompt({ value, onChange }: EditorProps) {
  const [promptId, setPromptId] = useState<PromptId>(value.voice?.promptId ?? 'pitch');
  const pick = (id: PromptId) => {
    setPromptId(id);
    if (value.voice) onChange({ voice: { ...value.voice, promptId: id } });
  };
  return (
    <Card style={{ gap: space.md }}>
      <PromptPicker value={promptId} onPick={pick} />
      <VoiceRecorder value={value.voice} onChange={(clip) => onChange({ voice: clip ? { ...clip, promptId } : undefined })} />
    </Card>
  );
}
