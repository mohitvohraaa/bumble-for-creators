/**
 * Onboarding: four short steps that build the user's matching profile.
 * Nothing here asks for GPS, a follower count, or a photo.
 */
import { useState } from 'react';
import { Pressable, ScrollView, Switch, TextInput, View } from 'react-native';

import { Button, Chip, Screen, SectionLabel, Text } from '@/components/ui';
import { PLACES } from '@/domain/places';
import {
  LANGUAGE_IDS,
  LANGUAGES,
  RADIUS_OPTIONS_KM,
  ROLE_IDS,
  ROLES,
  TERM_IDS,
  TERMS,
  type LanguageId,
  type RoleId,
  type TermId,
} from '@/domain/taxonomy';
import { suggestPartnerRoles } from '@/matching/complements';
import { useProfile } from '@/state/profile';
import { colors, radius, space } from '@/theme/tokens';

const STEPS = ['you', 'partners', 'place', 'details'] as const;

function toggle<T>(list: T[], item: T, max = Infinity): T[] {
  if (list.includes(item)) return list.filter((x) => x !== item);
  if (list.length >= max) return [...list.slice(1), item];
  return [...list, item];
}

export default function Onboarding() {
  const { save } = useProfile();
  const [step, setStep] = useState(0);

  const [name, setName] = useState('');
  const [roles, setRoles] = useState<RoleId[]>([]);
  const [lookingFor, setLookingFor] = useState<RoleId[]>([]);
  const [townId, setTownId] = useState<string | null>(null);
  const [radiusKm, setRadiusKm] = useState(50);
  const [openToOnline, setOpenToOnline] = useState(true);
  const [languages, setLanguages] = useState<LanguageId[]>(['hi']);
  const [terms, setTerms] = useState<TermId[]>(['barter', 'skillSwap']);

  const current = STEPS[step];
  const canContinue = {
    you: name.trim().length >= 2 && roles.length > 0,
    partners: lookingFor.length > 0,
    place: townId !== null,
    details: languages.length > 0 && terms.length > 0,
  }[current];

  function next() {
    if (current === 'you' && lookingFor.length === 0) {
      // Pre-fill partner roles from the complementary-role matrix.
      setLookingFor(suggestPartnerRoles(roles));
    }
    if (step < STEPS.length - 1) {
      setStep(step + 1);
      return;
    }
    save({ name: name.trim(), roles, lookingFor, townId: townId!, radiusKm, openToOnline, languages, terms });
  }

  return (
    <Screen edges={['top', 'bottom']}>
      {/* Progress bar */}
      <View style={{ flexDirection: 'row', gap: space.xs, paddingHorizontal: space.xl, paddingTop: space.lg }}>
        {STEPS.map((s, i) => (
          <View
            key={s}
            style={{
              flex: 1,
              height: 4,
              borderRadius: 2,
              backgroundColor: i <= step ? colors.accent : colors.line,
            }}
          />
        ))}
      </View>

      <ScrollView contentContainerStyle={{ padding: space.xl, gap: space.xl }} keyboardShouldPersistTaps="handled">
        {current === 'you' && (
          <>
            <Header
              eyebrow="Welcome to Velora"
              title="Make content with creators near you"
              subtitle="No follower count needed. Tell us what you do and we'll find people who complete your skills."
            />
            <View style={{ gap: space.sm }}>
              <SectionLabel>Your name</SectionLabel>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="e.g. Priya Sharma"
                placeholderTextColor={colors.inkSubtle}
                autoCapitalize="words"
                style={{
                  backgroundColor: colors.surface,
                  borderWidth: 1,
                  borderColor: colors.line,
                  borderRadius: radius.md,
                  paddingHorizontal: space.lg,
                  paddingVertical: space.md,
                  fontSize: 16,
                  color: colors.ink,
                }}
              />
            </View>
            <ChipGroup label="What do you create? (up to 2)">
              {ROLE_IDS.map((r) => (
                <Chip
                  key={r}
                  label={ROLES[r].label}
                  tint={ROLES[r].color}
                  selected={roles.includes(r)}
                  onPress={() => setRoles(toggle(roles, r, 2))}
                />
              ))}
            </ChipGroup>
          </>
        )}

        {current === 'partners' && (
          <>
            <Header
              eyebrow="Step 2 of 4"
              title="Who do you want to work with?"
              subtitle="We've picked roles that usually pair well with yours. Change them freely."
            />
            <ChipGroup label="Looking for (up to 3)">
              {ROLE_IDS.filter((r) => !roles.includes(r)).map((r) => (
                <Chip
                  key={r}
                  label={ROLES[r].label}
                  tint={ROLES[r].color}
                  selected={lookingFor.includes(r)}
                  onPress={() => setLookingFor(toggle(lookingFor, r, 3))}
                />
              ))}
            </ChipGroup>
          </>
        )}

        {current === 'place' && (
          <>
            <Header
              eyebrow="Step 3 of 4"
              title="Where are you based?"
              subtitle="Others only ever see your town and a rough distance, never your exact location."
            />
            <View style={{ gap: space.sm }}>
              <SectionLabel>Your town (sample region)</SectionLabel>
              {PLACES.map((p) => {
                const selected = p.id === townId;
                return (
                  <Pressable
                    key={p.id}
                    onPress={() => setTownId(p.id)}
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: space.lg,
                      borderRadius: radius.md,
                      borderWidth: 1.5,
                      borderColor: selected ? colors.accent : colors.line,
                      backgroundColor: selected ? colors.accentSoft : colors.surface,
                    }}>
                    <Text variant="bodyStrong">
                      {p.name} <Text color={colors.inkMuted}>{p.nameLocal}</Text>
                    </Text>
                    <Text variant="caption" color={colors.inkMuted}>
                      {p.district} district
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <ChipGroup label="How far will you travel?">
              {RADIUS_OPTIONS_KM.map((km) => (
                <Chip key={km} label={`${km} km`} selected={radiusKm === km} onPress={() => setRadiusKm(km)} />
              ))}
            </ChipGroup>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.lg }}>
              <View style={{ flex: 1 }}>
                <Text variant="bodyStrong">Open to online collabs</Text>
                <Text variant="caption" color={colors.inkMuted}>
                  Match with creators further away for remote work like edits or audio.
                </Text>
              </View>
              <Switch
                value={openToOnline}
                onValueChange={setOpenToOnline}
                trackColor={{ true: colors.accent, false: colors.line }}
              />
            </View>
          </>
        )}

        {current === 'details' && (
          <>
            <Header
              eyebrow="Step 4 of 4"
              title="Languages and terms"
              subtitle="Collabs go smoother when you share a language and agree on what you're trading."
            />
            <ChipGroup label="Languages you create in">
              {LANGUAGE_IDS.map((l) => (
                <Chip
                  key={l}
                  label={LANGUAGES[l].label}
                  selected={languages.includes(l)}
                  onPress={() => setLanguages(toggle(languages, l))}
                />
              ))}
            </ChipGroup>
            <ChipGroup label="Open to">
              {TERM_IDS.map((t) => (
                <Chip
                  key={t}
                  label={TERMS[t].label}
                  selected={terms.includes(t)}
                  onPress={() => setTerms(toggle(terms, t))}
                />
              ))}
            </ChipGroup>
          </>
        )}
      </ScrollView>

      <View style={{ flexDirection: 'row', gap: space.md, padding: space.xl, paddingTop: space.sm }}>
        {step > 0 && <Button label="Back" variant="secondary" onPress={() => setStep(step - 1)} />}
        <Button
          label={step === STEPS.length - 1 ? 'Find collaborators' : 'Continue'}
          onPress={next}
          disabled={!canContinue}
          style={{ flex: 1 }}
        />
      </View>
    </Screen>
  );
}

function Header({ eyebrow, title, subtitle }: { eyebrow: string; title: string; subtitle: string }) {
  return (
    <View style={{ gap: space.sm }}>
      <Text variant="micro" color={colors.accent} style={{ letterSpacing: 0.8, textTransform: 'uppercase' }}>
        {eyebrow}
      </Text>
      <Text variant="display">{title}</Text>
      <Text color={colors.inkMuted}>{subtitle}</Text>
    </View>
  );
}

function ChipGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: space.sm }}>
      <SectionLabel>{label}</SectionLabel>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>{children}</View>
    </View>
  );
}
