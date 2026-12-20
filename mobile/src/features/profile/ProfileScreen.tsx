/**
 * Profile tab: you first, then the next things to add, then a few rows that
 * each open one thing (selfie check, who you see, safety, account).
 */
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { errorMessage } from '@/api/messages';
import { PROMPTS } from '@/domain/taxonomy';
import { firstName, roleLine, townName } from '@/features/creator/format';
import { coverPhoto } from '@/features/creator/media';
import { FiltersModal } from '@/features/discover/FiltersModal';
import { BasicsEditor } from '@/features/onboarding/BasicsEditor';
import { PromptCardEditor, SkillsAndCredits, VoicePrompt } from '@/features/onboarding/editors';
import { MIN_PHOTOS, PhotoGrid } from '@/features/onboarding/PhotoGrid';
import { SelfieCapture } from '@/features/onboarding/SelfieCapture';
import { useMe, useProfile } from '@/state/profile';
import { useSession } from '@/state/session';
import { Avatar, Button, Card, Chip, colors, Divider, Icon, IconButton, ListRow, PressableScale, Screen, SectionLabel, Sheet, space, Steps, TabHeader, Text, TextField, type IconName } from '@/ui';

type Open = 'edit' | 'prompt' | 'voice' | 'work' | 'selfie' | 'filters' | 'safety' | 'account';

export function ProfileScreen() {
  const me = useMe();
  const { update, syncError } = useProfile();
  const [open, setOpen] = useState<Open | null>(null);
  const close = () => setOpen(null);
  const done = <Button label="Done" onPress={close} />;

  const tasks: { id: Open; icon: IconName; todo: string; title: string; done: boolean }[] = [
    { id: 'edit', icon: 'camera', todo: 'Add two photos', title: 'Photos and basics', done: me.photos.length >= MIN_PHOTOS },
    { id: 'prompt', icon: 'pencil', todo: 'Finish a sentence about you', title: 'Your one line', done: me.prompts.length > 0 },
    { id: 'voice', icon: 'mic', todo: 'Record a voice prompt', title: 'Voice prompt', done: Boolean(me.voice) },
    { id: 'work', icon: 'briefcase', todo: 'Add your past work', title: 'Past work and skills', done: me.credits.length > 0 },
  ];
  const left = tasks.filter((t) => !t.done);
  const rows: { id: Open; icon: IconName; label: string }[] = [
    ...tasks.filter((t) => t.done).map((t) => ({ id: t.id, icon: t.icon, label: t.title })),
    { id: 'selfie', icon: 'shield', label: me.selfie ? 'Selfie taken, waiting for a check' : 'Verify with a selfie' },
    { id: 'filters', icon: 'filter', label: 'Who I see' },
    { id: 'safety', icon: 'flag', label: 'Safety and hidden words' },
  ];

  return (
    <Screen>
      <TabHeader title="Profile" right={<IconButton icon="settings" label="Account" onPress={() => setOpen('account')} />} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 14, paddingBottom: space.xl, gap: 22 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18, paddingHorizontal: 10 }}>
          <PressableScale accessibilityRole="button" accessibilityLabel="Edit your photos and basics" onPress={() => setOpen('edit')}>
            <Avatar name={me.name} photo={coverPhoto(me)} size={124} height={172} />
            <View style={{ position: 'absolute', right: -4, bottom: 6, width: 44, height: 44, borderRadius: 22, backgroundColor: colors.pop, borderWidth: 3, borderColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="pencil" size={20} color={colors.onPop} />
            </View>
          </PressableScale>
          <View style={{ flex: 1, alignItems: 'flex-start' }}>
            <Text variant="ask" numberOfLines={1}>
              {firstName(me.name)}
            </Text>
            <Text color={colors.inkMuted} style={{ fontSize: 18, marginBottom: space.md }}>
              {roleLine(me)} in {townName(me.townId)}
            </Text>
            <Chip small icon="eye" label="See my card" onPress={() => router.push('/creator/me')} />
          </View>
        </View>

        {syncError ? (
          <Text color={colors.danger} accessibilityLiveRegion="polite" style={{ paddingHorizontal: 10 }}>
            Your last change wasn’t saved. {errorMessage(syncError)}
          </Text>
        ) : null}

        {left.length > 0 && (
          <Card style={{ backgroundColor: colors.accent, paddingHorizontal: 22, paddingBottom: space.md }}>
            <Text variant="title" color={colors.onAccent}>
              {left.length === 1 ? 'One more thing' : `${['Two', 'Three', 'Four'][left.length - 2]} more things`} and your card is full
            </Text>
            <View style={{ marginTop: 14, marginBottom: 10 }}>
              <Steps done={tasks.length - left.length} total={tasks.length} height={7} color={colors.onAccent} track="rgba(255,255,255,0.25)" />
            </View>
            {left.map((t) => (
              <PressableScale key={t.id} accessibilityRole="button" scaleTo={0.98} onPress={() => setOpen(t.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 13, height: 48 }}>
                <Icon name={t.icon} color={colors.onAccent} />
                <Text variant="bodyStrong" color={colors.onAccent} style={{ flex: 1, fontSize: 18 }}>
                  {t.todo}
                </Text>
                <Icon name="chevronRight" color={colors.onAccent} />
              </PressableScale>
            ))}
          </Card>
        )}

        <View style={{ paddingHorizontal: 10, marginTop: -8 }}>
          {rows.map((r) => (
            <View key={r.id}>
              <ListRow icon={r.icon} label={r.label} onPress={() => setOpen(r.id)} />
              <Divider />
            </View>
          ))}
        </View>
      </ScrollView>

      <Sheet visible={open === 'edit'} onClose={close} title="Photos and basics" footer={done}>
        <PhotoGrid photos={me.photos} onChange={(photos) => update({ photos })} />
        <BasicsEditor value={me} onChange={update} />
      </Sheet>
      <PromptSheet key={open === 'prompt' ? 'open' : 'closed'} visible={open === 'prompt'} onClose={close} />
      <Sheet visible={open === 'voice'} onClose={close} title="Say it in your voice" footer={done}>
        <VoicePrompt value={me} onChange={update} />
      </Sheet>
      <Sheet visible={open === 'work'} onClose={close} title="Past work and skills" footer={done}>
        <SkillsAndCredits value={me} onChange={update} />
      </Sheet>
      <Sheet visible={open === 'selfie'} onClose={close} title="Verify with a selfie" footer={done}>
        <Text color={colors.inkMuted}>We compare it with your photos. Nobody else sees it.</Text>
        <SelfieCapture value={me.selfie} onChange={(s) => update({ selfie: s ? { uri: s.uri, status: 'pending' } : undefined })} />
      </Sheet>
      <Sheet visible={open === 'safety'} onClose={close} title="Safety" footer={done}>
        <HiddenWords />
      </Sheet>
      <Sheet visible={open === 'account'} onClose={close} title="Account">
        <Account />
      </Sheet>
      <FiltersModal visible={open === 'filters'} onClose={close} />
    </Screen>
  );
}

/** Saved on Save, not on every letter. */
function PromptSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const me = useMe();
  const { update } = useProfile();
  const [first, ...others] = me.prompts;
  const [prompt, setPrompt] = useState(first ?? { promptId: 'dreamCollab' as const, answer: '' });
  const answer = prompt.answer.trim();
  const taken = others.some((p) => p.promptId === prompt.promptId);
  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="Your one line"
      footer={
        <Button
          label="Save"
          disabled={!answer || taken}
          onPress={() => {
            update({ prompts: [{ ...prompt, answer }, ...others] });
            onClose();
          }}
        />
      }>
      <PromptCardEditor value={prompt} onChange={setPrompt} />
      {taken && <Text color={colors.danger}>You already answered “{PROMPTS[prompt.promptId].label}”. Pick another sentence.</Text>}
    </Sheet>
  );
}

function HiddenWords() {
  const me = useMe();
  const { update } = useProfile();
  const [word, setWord] = useState('');
  const add = () => {
    const w = word.trim().toLowerCase();
    if (w && !me.hiddenWords.includes(w)) update({ hiddenWords: [...me.hiddenWords, w] });
    setWord('');
  };
  return (
    <>
      <View style={{ gap: space.xs }}>
        <SectionLabel>Hidden words</SectionLabel>
        <Text color={colors.inkMuted}>Likes and messages with these words are hidden. Good for “joining fee” or “registration charge”.</Text>
      </View>
      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
        <View style={{ flex: 1 }}>
          <TextField placeholder="Add a word" accessibilityLabel="Add a word" value={word} onChangeText={setWord} onSubmitEditing={add} autoCapitalize="none" returnKeyType="done" maxLength={30} />
        </View>
        <Button label="Add" variant="tint" disabled={!word.trim()} onPress={add} />
      </View>
      {me.hiddenWords.length > 0 && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {me.hiddenWords.map((w) => (
            <PressableScale key={w} accessibilityRole="button" accessibilityLabel={`Remove ${w}`} onPress={() => update({ hiddenWords: me.hiddenWords.filter((x) => x !== w) })}>
              <Chip small icon="close" label={w} />
            </PressableScale>
          ))}
        </View>
      )}
    </>
  );
}

function Account() {
  const session = useSession();
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!asking) {
    return (
      <>
        <Button label="Sign out" variant="tint" onPress={session.signOut} />
        <Button label="Delete my account" variant="danger" onPress={() => setAsking(true)} />
      </>
    );
  }
  return (
    <>
      <Text>Your profile, photos, likes and sign-in are removed for good. This can’t be undone.</Text>
      {error && <Text color={colors.danger}>{error}</Text>}
      <Button label="Delete for good" variant="danger" icon="trash" style={{ borderColor: colors.danger }} onPress={() => session.deleteAccount().catch((err) => setError(errorMessage(err)))} />
      <Button label="Keep my account" onPress={() => setAsking(false)} />
    </>
  );
}
