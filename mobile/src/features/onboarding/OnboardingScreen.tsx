/**
 * Onboarding: build your creator card in seven short steps.
 *
 * To add, remove or reorder a step, edit the STEPS list at the bottom of
 * this file. Each step is { title, hint, isValid, optional, Body }.
 */
import { useState, type ComponentType } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';

import { errorMessage } from '@/api/messages';
import { PROMPT_IDS, PROMPTS, ROLE_IDS, ROLES, SKILL_IDS, SKILLS, type PromptId } from '@/domain/taxonomy';
import type { MyProfile } from '@/domain/types';
import { suggestPartnerRoles } from '@/matching/complements';
import { useProfile } from '@/state/profile';
import { Button, Chip, ChipGroup, colors, Icon, IconButton, radius, Screen, SectionLabel, Sheet, space, Text, TextField } from '@/ui';

import { BasicsEditor } from './BasicsEditor';
import { SelfieCapture } from './SelfieCapture';
import { VoiceRecorder } from './VoiceRecorder';

type Draft = MyProfile;
type StepProps = { draft: Draft; set: (patch: Partial<Draft>) => void };
type Step = { title: string; hint: string; isValid: (d: Draft) => boolean; optional?: boolean; Body: ComponentType<StepProps> };

const EMPTY: Draft = {
  name: '',
  roles: [],
  lookingFor: [],
  townId: 'indore',
  radiusKm: 25,
  languages: ['hi'],
  terms: ['barter'],
  openToOnline: false,
  intention: 'oneOff',
  availability: ['weekends'],
  skills: [],
  credits: [],
  prompts: [
    { promptId: 'dreamCollab', answer: '' },
    { promptId: 'lookingFor', answer: '' },
  ],
  preferences: { verifiedOnly: false, includeOnline: false },
  hiddenWords: [],
};

function toggle<T>(list: T[], id: T, max = Infinity): T[] {
  if (list.includes(id)) return list.filter((x) => x !== id);
  return list.length < max ? [...list, id] : list;
}

export function OnboardingScreen() {
  const { save } = useProfile();
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [index, setIndex] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const step = STEPS[index];
  const last = index === STEPS.length - 1;
  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));

  const next = async () => {
    if (!last) return setIndex(index + 1);
    // Keep only answered prompts; once the server has it, the guard in _layout opens the tabs.
    setSaving(true);
    setError(null);
    try {
      await save({ ...draft, name: draft.name.trim(), prompts: draft.prompts.filter((p) => p.answer.trim()) });
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, paddingVertical: space.sm }}>
          {index > 0 ? <IconButton icon="back" label="Back" size={40} onPress={() => setIndex(index - 1)} /> : <View style={{ width: 40 }} />}
          <View style={{ flex: 1, flexDirection: 'row', gap: 4 }}>
            {STEPS.map((s, i) => (
              <View key={s.title} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i <= index ? colors.accent : colors.surfaceRaised }} />
            ))}
          </View>
          <Text variant="caption" color={colors.inkMuted}>
            {index + 1}/{STEPS.length}
          </Text>
        </View>

        <ScrollView contentContainerStyle={{ padding: space.xl, gap: space.xl }} keyboardShouldPersistTaps="handled">
          <View style={{ gap: space.sm }}>
            <Text variant="display">{step.title}</Text>
            <Text color={colors.inkMuted}>{step.hint}</Text>
          </View>
          <step.Body draft={draft} set={set} />
        </ScrollView>

        <View style={{ paddingHorizontal: space.xl, paddingVertical: space.md, gap: space.sm }}>
          {error && (
            <Text variant="caption" color={colors.pass} accessibilityLiveRegion="polite">
              {error}
            </Text>
          )}
          <Button label={saving ? 'Saving…' : last ? 'Start discovering' : 'Continue'} disabled={!step.isValid(draft) || saving} onPress={next} />
          {step.optional && !last && <Button label="Skip for now" variant="ghost" onPress={() => setIndex(index + 1)} />}
          {step.optional && last && !draft.selfie && <Button label="Skip and finish" variant="ghost" disabled={saving} onPress={next} />}
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

// ---------- Steps ----------

function NameAndRoles({ draft, set }: StepProps) {
  return (
    <>
      <TextField label="Your name" placeholder="As creators know you" value={draft.name} onChangeText={(name) => set({ name })} autoCapitalize="words" maxLength={40} />
      <ChipGroup label="What do you do? (up to 3)">
        {ROLE_IDS.map((id) => (
          <Chip key={id} label={ROLES[id].label} selected={draft.roles.includes(id)} onPress={() => set({ roles: toggle(draft.roles, id, 3) })} />
        ))}
      </ChipGroup>
    </>
  );
}

function Basics({ draft, set }: StepProps) {
  return (
    <View style={{ backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, paddingHorizontal: space.lg }}>
      <BasicsEditor value={draft} onChange={set} />
    </View>
  );
}

function LookingFor({ draft, set }: StepProps) {
  const suggested = suggestPartnerRoles(draft.roles);
  const others = ROLE_IDS.filter((r) => !suggested.includes(r));
  const chip = (id: (typeof ROLE_IDS)[number]) => (
    <Chip key={id} label={ROLES[id].label} selected={draft.lookingFor.includes(id)} onPress={() => set({ lookingFor: toggle(draft.lookingFor, id) })} />
  );
  return (
    <>
      {suggested.length > 0 && <ChipGroup label="Pairs well with what you do">{suggested.map(chip)}</ChipGroup>}
      <ChipGroup label="Everyone else">{others.map(chip)}</ChipGroup>
    </>
  );
}

function SkillsAndCredits({ draft, set }: StepProps) {
  const [title, setTitle] = useState('');
  const [detail, setDetail] = useState('');
  const add = () => {
    set({ credits: [...draft.credits, { title: title.trim(), detail: detail.trim() }] });
    setTitle('');
    setDetail('');
  };
  return (
    <>
      <ChipGroup label="Skills and tools">
        {SKILL_IDS.map((id) => (
          <Chip key={id} label={SKILLS[id].label} small selected={draft.skills.includes(id)} onPress={() => set({ skills: toggle(draft.skills, id) })} />
        ))}
      </ChipGroup>
      <View style={{ gap: space.md }}>
        <SectionLabel>Credits: work you’ve done (up to 3)</SectionLabel>
        {draft.credits.map((c, i) => (
          <View key={`${c.title}-${i}`} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: colors.surface, borderRadius: radius.md, padding: space.md }}>
            <Icon name="star" size={16} color={colors.accent} />
            <View style={{ flex: 1 }}>
              <Text variant="bodyStrong">{c.title}</Text>
              {c.detail ? (
                <Text variant="caption" color={colors.inkMuted}>
                  {c.detail}
                </Text>
              ) : null}
            </View>
            <IconButton icon="trash" label={`Remove ${c.title}`} size={36} onPress={() => set({ credits: draft.credits.filter((_, j) => j !== i) })} />
          </View>
        ))}
        {draft.credits.length < 3 && (
          <>
            <TextField placeholder="Title, e.g. “Sarafa food walk series”" value={title} onChangeText={setTitle} maxLength={60} />
            <TextField placeholder="Your part, e.g. “Editor, 12 reels”" value={detail} onChangeText={setDetail} maxLength={60} />
            <Button label="Add credit" variant="secondary" icon="plus" disabled={!title.trim()} onPress={add} />
          </>
        )}
      </View>
    </>
  );
}

function PromptPicker({ value, exclude, onPick }: { value: PromptId; exclude: PromptId[]; onPick: (id: PromptId) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable accessibilityRole="button" onPress={() => setOpen(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <Text variant="heading" style={{ flex: 1 }}>
          {PROMPTS[value].label}
        </Text>
        <Text variant="caption" color={colors.accent}>
          Change
        </Text>
      </Pressable>
      <Sheet visible={open} onClose={() => setOpen(false)} title="Pick a prompt">
        {PROMPT_IDS.filter((id) => id === value || !exclude.includes(id)).map((id) => (
          <Pressable
            key={id}
            accessibilityRole="button"
            onPress={() => {
              onPick(id);
              setOpen(false);
            }}
            style={{ paddingVertical: space.md, borderBottomWidth: 1, borderBottomColor: colors.line }}>
            <Text variant="bodyStrong" color={id === value ? colors.accent : colors.ink}>
              {PROMPTS[id].label}
            </Text>
          </Pressable>
        ))}
      </Sheet>
    </>
  );
}

function Prompts({ draft, set }: StepProps) {
  const used = draft.prompts.map((p) => p.promptId);
  const change = (i: number, patch: Partial<Draft['prompts'][number]>) => set({ prompts: draft.prompts.map((p, j) => (j === i ? { ...p, ...patch } : p)) });
  return (
    <>
      {draft.prompts.map((p, i) => (
        <View key={i} style={{ gap: space.md, backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, padding: space.lg }}>
          <PromptPicker value={p.promptId} exclude={used} onPick={(promptId) => change(i, { promptId })} />
          <TextField placeholder="Your answer" value={p.answer} onChangeText={(answer) => change(i, { answer })} multiline maxLength={150} />
        </View>
      ))}
    </>
  );
}

function Voice({ draft, set }: StepProps) {
  const [promptId, setPromptId] = useState<PromptId>(draft.voice?.promptId ?? 'pitch');
  const pick = (id: PromptId) => {
    setPromptId(id);
    if (draft.voice) set({ voice: { ...draft.voice, promptId: id } });
  };
  return (
    <View style={{ gap: space.md, backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, padding: space.lg }}>
      <PromptPicker value={promptId} exclude={[]} onPick={pick} />
      <VoiceRecorder value={draft.voice} onChange={(clip) => set({ voice: clip ? { ...clip, promptId } : undefined })} />
    </View>
  );
}

function Selfie({ draft, set }: StepProps) {
  return (
    <View style={{ gap: space.lg }}>
      <SelfieCapture value={draft.selfie} onChange={(s) => set({ selfie: s ? { uri: s.uri, status: 'pending' } : undefined })} />
      <View style={{ flexDirection: 'row', gap: space.sm, backgroundColor: colors.surface, borderRadius: radius.md, padding: space.md }}>
        <Icon name="shield" size={18} color={colors.inkMuted} />
        <Text variant="caption" color={colors.inkMuted} style={{ flex: 1 }}>
          Used only to confirm you’re real. It’s never shown on your profile.
        </Text>
      </View>
    </View>
  );
}

const STEPS: Step[] = [
  { title: 'Who are you?', hint: 'Your name and what you create.', isValid: (d) => d.name.trim().length > 1 && d.roles.length > 0, Body: NameAndRoles },
  { title: 'The basics', hint: 'Tap a row to change it. Others see a distance band, never your exact location.', isValid: () => true, Body: Basics },
  { title: 'Who do you want to work with?', hint: 'Pick every role you’d team up with.', isValid: (d) => d.lookingFor.length > 0, Body: LookingFor },
  { title: 'Your work', hint: 'Skills and past work help people trust you. Optional, but it helps.', isValid: () => true, optional: true, Body: SkillsAndCredits },
  { title: 'Answer two prompts', hint: 'Creators like and reply to these. Be specific.', isValid: (d) => d.prompts.some((p) => p.answer.trim().length > 0), Body: Prompts },
  { title: 'Add a voice prompt', hint: 'Up to 30 seconds. Let people hear how you talk on camera.', isValid: () => true, optional: true, Body: Voice },
  { title: 'Verify it’s you', hint: 'A quick selfie earns the verified badge once it’s reviewed.', isValid: (d) => Boolean(d.selfie), optional: true, Body: Selfie },
];
