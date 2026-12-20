/**
 * Onboarding: one question per screen, then straight to Discover. Skills, past
 * work, the voice prompt and the selfie come later, on the Profile tab.
 *
 * To add, remove or reorder a step, edit the STEPS list at the bottom of
 * this file. Each step is { title, hint, isValid, Body, next }.
 */
import { useRef, useState, type ComponentType } from 'react';
import { View, type TextInputInstance } from 'react-native';

import { errorMessage } from '@/api/messages';
import type { MyProfile } from '@/domain/types';
import { suggestPartnerRoles } from '@/matching/complements';
import { useProfile } from '@/state/profile';
import { useSession } from '@/state/session';
import { Button, Card, colors, Icon, QuestionScreen, SectionLabel, space, Text, TextField } from '@/ui';

import { ageFrom, MIN_AGE, type Birthday } from './age';
import { AvailabilityField, IntentionField, LanguagesField, TermsField, TownField } from './BasicsEditor';
import { PromptCardEditor, toggle } from './editors';
import { MIN_PHOTOS, PhotoGrid } from './PhotoGrid';
import { RoleTiles } from './RoleTiles';

/** The birthday stays on this phone: it only decides whether you may continue. */
type Draft = MyProfile & { birthday: Birthday };
type StepProps = { draft: Draft; set: (patch: Partial<Draft>) => void };
type Step = { title: string; hint?: string; isValid: (d: Draft) => boolean; Body: ComponentType<StepProps>; next?: (d: Draft) => string };

/** Empty on purpose: nobody should see an answer you didn't give. */
const EMPTY: Draft = {
  name: '',
  birthday: { day: '', month: '', year: '' },
  photos: [],
  roles: [],
  lookingFor: [],
  townId: '',
  radiusKm: 25,
  languages: [],
  terms: [],
  openToOnline: false,
  intention: 'oneOff',
  availability: [],
  skills: [],
  credits: [],
  prompts: [{ promptId: 'dreamCollab', answer: '' }],
  preferences: { verifiedOnly: false, includeOnline: false },
  hiddenWords: [],
};

export function OnboardingScreen() {
  const { save } = useProfile();
  const { signOut } = useSession();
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
    <QuestionScreen
      key={index} // start each question at the top
      progress={(index + 3) / (STEPS.length + 3)} // carries on from the number and the code
      title={step.title}
      hint={step.hint}
      onBack={index > 0 ? () => setIndex(index - 1) : null}
      onClose={{ label: 'Sign out', onPress: signOut }}
      error={error}
      footer={<Button label={saving ? 'Saving…' : (step.next?.(draft) ?? 'Next')} disabled={!step.isValid(draft) || saving} onPress={next} />}>
      <step.Body draft={draft} set={set} />
    </QuestionScreen>
  );
}

// ---------- Steps ----------

function NameAndBirthday({ draft, set }: StepProps) {
  const { deleteAccount } = useSession();
  const [error, setError] = useState<string | null>(null);
  const month = useRef<TextInputInstance>(null);
  const year = useRef<TextInputInstance>(null);
  const { birthday } = draft;
  const age = ageFrom(birthday, new Date());
  const tooYoung = age !== null && age < MIN_AGE;
  const put = (part: keyof Birthday, text: string) => set({ birthday: { ...birthday, [part]: text.replace(/\D/g, '') } });
  return (
    <>
      <TextField big label="First name" value={draft.name} onChangeText={(name) => set({ name })} autoCapitalize="words" autoComplete="given-name" maxLength={40} autoFocus />
      <View style={{ gap: space.sm }}>
        <SectionLabel>Birthday</SectionLabel>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <TextField big accessibilityLabel="Day" placeholder="DD" value={birthday.day} onChangeText={(t) => { put('day', t); if (t.length === 2) month.current?.focus(); }} keyboardType="number-pad" maxLength={2} />
          </View>
          <View style={{ flex: 1 }}>
            <TextField big ref={month} accessibilityLabel="Month" placeholder="MM" value={birthday.month} onChangeText={(t) => { put('month', t); if (t.length === 2) year.current?.focus(); }} keyboardType="number-pad" maxLength={2} />
          </View>
          <View style={{ flex: 1.4 }}>
            <TextField big ref={year} accessibilityLabel="Year" placeholder="YYYY" value={birthday.year} onChangeText={(t) => put('year', t)} keyboardType="number-pad" maxLength={4} />
          </View>
        </View>
        {birthday.year.length === 4 && birthday.day && birthday.month && age === null ? (
          <Text color={colors.danger}>That date doesn’t exist. Check the day and month.</Text>
        ) : (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: space.xs }}>
            <Icon name="shield" color={colors.inkMuted} />
            <Text color={colors.inkMuted} style={{ flex: 1, fontSize: 16 }}>
              Only used to check you’re 18. It isn’t saved.
            </Text>
          </View>
        )}
      </View>
      {tooYoung && (
        <View accessibilityLiveRegion="polite">
          <Card tint style={{ gap: space.md }}>
            <Text variant="heading">Velora is for people 18 and older</Text>
            <Text>If you typed the wrong date, change it above. Otherwise, please remove your account and come back when you’re 18.</Text>
            <Button label="Remove my account" variant="white" small onPress={() => deleteAccount().catch((err) => setError(errorMessage(err)))} />
            {error && <Text color={colors.danger}>{error}</Text>}
          </Card>
        </View>
      )}
    </>
  );
}

function Photos({ draft, set }: StepProps) {
  return (
    <>
      <PhotoGrid photos={draft.photos} onChange={(photos) => set({ photos })} />
      <Card tint style={{ flexDirection: 'row', gap: space.md, padding: space.lg }}>
        <Icon name="camera" color={colors.ink} />
        <Text style={{ flex: 1 }}>Add one photo of you at work. It tells people more than a selfie.</Text>
      </Card>
    </>
  );
}

function Roles({ draft, set }: StepProps) {
  return <RoleTiles selected={draft.roles} onToggle={(id) => set({ roles: toggle(draft.roles, id, 3) })} />;
}

function LookingFor({ draft, set }: StepProps) {
  return <RoleTiles fits={suggestPartnerRoles(draft.roles)} selected={draft.lookingFor} onToggle={(id) => set({ lookingFor: toggle(draft.lookingFor, id) })} />;
}

function Town({ draft, set }: StepProps) {
  return <TownField value={draft} onChange={set} />;
}

function Languages({ draft, set }: StepProps) {
  return <LanguagesField value={draft} onChange={set} />;
}

function HowYouWork({ draft, set }: StepProps) {
  return (
    <>
      <IntentionField value={draft} onChange={set} label="I’m here for" />
      <TermsField value={draft} onChange={set} label="I work for" />
      <AvailabilityField value={draft} onChange={set} label="I’m free on" />
    </>
  );
}

function Prompt({ draft, set }: StepProps) {
  return <PromptCardEditor value={draft.prompts[0]} onChange={(prompt) => set({ prompts: [prompt] })} />;
}

const picked = (n: number) => (n ? `Next (${n} picked)` : 'Next');

const STEPS: Step[] = [
  { title: 'Tell us who you are', isValid: (d) => d.name.trim().length > 1 && (ageFrom(d.birthday, new Date()) ?? 0) >= MIN_AGE, Body: NameAndBirthday },
  { title: 'Show your face and your work', hint: 'Two photos are enough to start.', isValid: (d) => d.photos.length >= MIN_PHOTOS, Body: Photos },
  { title: 'What do you make?', hint: 'Pick up to 3.', isValid: (d) => d.roles.length > 0, Body: Roles, next: (d) => picked(d.roles.length) },
  { title: 'Who do you want to work with?', isValid: (d) => d.lookingFor.length > 0, Body: LookingFor, next: (d) => picked(d.lookingFor.length) },
  { title: 'Where do you create?', hint: 'People see your town, never your exact spot.', isValid: (d) => d.townId !== '', Body: Town },
  { title: 'Which languages do you create in?', isValid: (d) => d.languages.length > 0, Body: Languages },
  { title: 'How do you like to work?', isValid: (d) => d.terms.length > 0 && d.availability.length > 0, Body: HowYouWork },
  { title: 'Give people something to reply to', isValid: (d) => d.prompts[0].answer.trim().length > 0, Body: Prompt, next: () => 'Start meeting creators' },
];
