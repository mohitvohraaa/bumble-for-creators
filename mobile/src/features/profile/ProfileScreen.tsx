/**
 * Profile tab: your card, verification badges, basics, Discover
 * preferences, and safety controls (hidden words).
 */
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { ScrollView, View } from 'react-native';

import { roleColor, roleLine, townName } from '@/features/creator/format';
import { BasicsEditor } from '@/features/onboarding/BasicsEditor';
import { SelfieCapture } from '@/features/onboarding/SelfieCapture';
import { useActivity } from '@/state/activity';
import { useMe, useProfile } from '@/state/profile';
import { Avatar, Button, Chip, colors, Divider, Icon, Pill, radius, Screen, SectionLabel, Sheet, space, TabHeader, Text, TextField, ToggleRow, type IconName } from '@/ui';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={{ gap: space.sm }}>
      <SectionLabel style={{ paddingHorizontal: space.xs }}>{title}</SectionLabel>
      <View style={{ backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, paddingHorizontal: space.lg, paddingVertical: space.xs }}>{children}</View>
    </View>
  );
}

function Badge({ icon, label, status, done, action }: { icon: IconName; label: string; status: string; done: boolean; action?: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md }}>
      <View style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: done ? colors.likeSoft : colors.surfaceAlt }}>
        <Icon name={icon} size={18} color={done ? colors.like : colors.inkSubtle} />
      </View>
      <View style={{ flex: 1 }}>
        <Text variant="bodyStrong">{label}</Text>
        <Text variant="caption" color={colors.inkMuted}>
          {status}
        </Text>
      </View>
      {action}
    </View>
  );
}

export function ProfileScreen() {
  const me = useMe();
  const { update, reset } = useProfile();
  const activity = useActivity();
  const [selfieOpen, setSelfieOpen] = useState(false);
  const [word, setWord] = useState('');
  const prefs = me.preferences;

  const addWord = () => {
    const w = word.trim().toLowerCase();
    if (w && !me.hiddenWords.includes(w)) update({ hiddenWords: [...me.hiddenWords, w] });
    setWord('');
  };

  return (
    <Screen>
      <TabHeader title="Profile" />
      <ScrollView contentContainerStyle={{ padding: space.lg, paddingTop: 0, gap: space.xl }}>
        {/* Your card */}
        <View style={{ alignItems: 'center', gap: space.sm, paddingVertical: space.md }}>
          <Avatar name={me.name} color={roleColor(me)} size={88} />
          <Text variant="display">{me.name}</Text>
          <Text color={colors.inkMuted}>
            {roleLine(me)} · {townName(me.townId)}
          </Text>
          <Button label="Preview your card" variant="secondary" icon="discover" onPress={() => router.push('/creator/me')} style={{ marginTop: space.sm }} />
        </View>

        <Section title="Verification">
          <Badge icon="phone" label="Phone number" status="Comes with sign-in (not built yet)" done={false} />
          <Divider />
          <Badge icon="link" label="Instagram or YouTube" status="Link an account to show your followers (coming soon)" done={false} />
          <Divider />
          <Badge
            icon="camera"
            label="Selfie check"
            status={me.selfie ? 'Taken · waiting for review' : 'Not done yet'}
            done={false}
            action={me.selfie ? <Pill label="Pending" icon="clock" /> : <Button label="Start" variant="secondary" onPress={() => setSelfieOpen(true)} style={{ minHeight: 36, paddingHorizontal: space.lg }} />}
          />
        </Section>

        <Section title="Basics">
          <BasicsEditor value={me} onChange={update} />
        </Section>

        <Section title="Discover preferences">
          <ToggleRow icon="verified" label="Verified creators only" hint="Social linked or selfie verified" value={prefs.verifiedOnly} onChange={(v) => update({ preferences: { ...prefs, verifiedOnly: v } })} />
          <Divider />
          <ToggleRow
            icon="globe"
            label="Include online collabs"
            hint="Show creators beyond your distance who also work online"
            value={prefs.includeOnline}
            onChange={(v) => update({ preferences: { ...prefs, includeOnline: v } })}
          />
        </Section>

        <Section title="Safety: hidden words">
          <View style={{ gap: space.md, paddingVertical: space.md }}>
            <Text variant="caption" color={colors.inkMuted}>
              Likes and messages that contain these words are hidden from Rooms. Useful for “joining fee”, “registration charge”, or anything you don’t want to see.
            </Text>
            <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'flex-end' }}>
              <View style={{ flex: 1 }}>
                <TextField placeholder="Add a word or phrase" value={word} onChangeText={setWord} onSubmitEditing={addWord} autoCapitalize="none" returnKeyType="done" />
              </View>
              <Button label="Add" variant="secondary" disabled={!word.trim()} onPress={addWord} />
            </View>
            {me.hiddenWords.length > 0 && (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
                {me.hiddenWords.map((w) => (
                  <Chip key={w} label={`${w}  ✕`} icon="eyeOff" onPress={() => update({ hiddenWords: me.hiddenWords.filter((x) => x !== w) })} />
                ))}
              </View>
            )}
          </View>
        </Section>

        <Button
          label="Start over (clears this device)"
          variant="ghost"
          icon="trash"
          onPress={() => {
            activity.clearAll();
            reset();
          }}
        />
      </ScrollView>

      <Sheet visible={selfieOpen} onClose={() => setSelfieOpen(false)} title="Selfie check" footer={<Button label="Done" onPress={() => setSelfieOpen(false)} />}>
        <SelfieCapture value={me.selfie} onChange={(s) => update({ selfie: s ? { uri: s.uri, status: 'pending' } : undefined })} />
      </Sheet>
    </Screen>
  );
}
