/**
 * Profile tab: your card, verification badges, basics, Discover
 * preferences, and safety controls (hidden words).
 */
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Alert, ScrollView, View } from 'react-native';

import { errorMessage } from '@/api/messages';
import { roleLine, townName } from '@/features/creator/format';
import { matchRows } from '@/state/activity-logic';
import { BasicsEditor } from '@/features/onboarding/BasicsEditor';
import { SelfieCapture } from '@/features/onboarding/SelfieCapture';
import { useActivity } from '@/state/activity';
import { useMe, useProfile } from '@/state/profile';
import { useSession } from '@/state/session';
import { Avatar, Button, Card, Chip, colors, Divider, Icon, Pill, Screen, SectionLabel, Sheet, space, TAB_BAR_CLEARANCE, TabHeader, Text, TextField, ToggleRow, type IconName } from '@/ui';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={{ gap: space.sm }}>
      <SectionLabel style={{ paddingHorizontal: space.xs }}>{title}</SectionLabel>
      <Card style={{ paddingVertical: space.xs }}>{children}</Card>
    </View>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <View style={{ alignItems: 'center', gap: 2 }}>
      <Text variant="title">{value}</Text>
      <Text variant="caption" color={colors.inkMuted}>
        {label}
      </Text>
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
  const { update, syncError } = useProfile();
  const session = useSession();
  const [accountError, setAccountError] = useState<string | null>(null);
  const activity = useActivity();
  const [selfieOpen, setSelfieOpen] = useState(false);
  const [basicsOpen, setBasicsOpen] = useState(false);
  const matches = matchRows(activity.state).length;
  const requests = Object.keys(activity.state.decisions).filter((id) => activity.state.decisions[id] === 'like' && !activity.state.matches[id]).length;
  const [word, setWord] = useState('');
  const prefs = me.preferences;
  const phoneVerified = (me.verificationTier ?? 0) >= 1;

  const addWord = () => {
    const w = word.trim().toLowerCase();
    if (w && !me.hiddenWords.includes(w)) update({ hiddenWords: [...me.hiddenWords, w] });
    setWord('');
  };

  return (
    <Screen>
      <TabHeader title="Profile" />
      <ScrollView contentContainerStyle={{ padding: space.lg, paddingTop: 0, paddingBottom: TAB_BAR_CLEARANCE + space.lg, gap: space.xl }}>
        {syncError ? (
          <Text variant="caption" color={colors.pass} accessibilityLiveRegion="polite">
            Your last change wasn’t saved. {errorMessage(syncError)}
          </Text>
        ) : null}
        {/* Your card */}
        <View style={{ alignItems: 'center', gap: space.sm, paddingVertical: space.md }}>
          <Avatar name={me.name} photo={me.selfie?.uri} size={104} ring={colors.accent} />
          <Text variant="display" style={{ marginTop: space.sm }}>
            {me.name}
          </Text>
          <Text color={colors.inkMuted}>
            {roleLine(me)} in {townName(me.townId)}
          </Text>
          <View style={{ flexDirection: 'row', alignSelf: 'stretch', justifyContent: 'space-around', paddingVertical: space.md }}>
            <Stat value={matches} label="Collab spaces" />
            <Stat value={requests} label="Sent" />
            <Stat value={activity.state.applied.length} label="Projects" />
          </View>
          <View style={{ flexDirection: 'row', gap: space.sm, alignSelf: 'stretch' }}>
            <View style={{ flex: 1 }}>
              <Button label="Preview card" icon="discover" onPress={() => router.push('/creator/me')} />
            </View>
            <View style={{ flex: 1 }}>
              <Button label="Edit basics" variant="secondary" icon="profile" onPress={() => setBasicsOpen(true)} />
            </View>
          </View>
        </View>

        <Section title="Verification">
          <Badge icon="phone" label="Phone number" status={phoneVerified ? 'Verified' : 'Not added. You signed in with Google.'} done={phoneVerified} />
          <Divider />
          <Badge icon="link" label="Instagram or YouTube" status="Link an account to show your followers (coming soon)" done={false} />
          <Divider />
          <Badge
            icon="camera"
            label="Selfie check"
            status={me.selfie ? 'Taken, waiting for review' : 'Not done yet'}
            done={false}
            action={me.selfie ? <Pill label="Pending" icon="clock" /> : <Button label="Start" variant="secondary" onPress={() => setSelfieOpen(true)} style={{ minHeight: 36, paddingHorizontal: space.lg }} />}
          />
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

        <View style={{ gap: space.sm }}>
          {accountError && (
            <Text variant="caption" color={colors.pass}>
              {accountError}
            </Text>
          )}
          <Button
            label="Sign out"
            variant="secondary"
            onPress={() => {
              activity.clearAll();
              session.signOut();
            }}
          />
          <Button
            label="Delete account"
            variant="ghost"
            icon="trash"
            onPress={() =>
              confirmDelete(async () => {
                try {
                  await session.deleteAccount();
                  activity.clearAll();
                } catch (err) {
                  setAccountError(errorMessage(err));
                }
              })
            }
          />
        </View>
      </ScrollView>

      <Sheet visible={basicsOpen} onClose={() => setBasicsOpen(false)} title="Basics" footer={<Button label="Done" onPress={() => setBasicsOpen(false)} />}>
        <BasicsEditor value={me} onChange={update} />
      </Sheet>
      <Sheet visible={selfieOpen} onClose={() => setSelfieOpen(false)} title="Selfie check" footer={<Button label="Done" onPress={() => setSelfieOpen(false)} />}>
        <SelfieCapture value={me.selfie} onChange={(s) => update({ selfie: s ? { uri: s.uri, status: 'pending' } : undefined })} />
      </Sheet>
    </Screen>
  );
}

/** Deleting is permanent, so ask first. */
function confirmDelete(onConfirm: () => void) {
  Alert.alert('Delete your account?', 'Your profile and sign-in are removed for good. This can’t be undone.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: onConfirm },
  ]);
}
