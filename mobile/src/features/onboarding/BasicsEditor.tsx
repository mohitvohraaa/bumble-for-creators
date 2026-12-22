/**
 * The basics: one row per fact, tap a row to change it in a bottom sheet.
 * Used on the Profile tab; onboarding asks the same questions one screen at
 * a time with the fields below.
 */
import { useState } from 'react';
import { View } from 'react-native';

import { getPlace, type Place, placeArea, POPULAR_PLACE_IDS, searchPlaces } from '@/domain/places';
import {
  AVAILABILITY,
  AVAILABILITY_IDS,
  INTENTION_IDS,
  INTENTIONS,
  LANGUAGE_IDS,
  LANGUAGES,
  TERM_IDS,
  TERMS,
  type AvailabilityId,
  type LanguageId,
  type TermId,
} from '@/domain/taxonomy';
import type { MyProfile } from '@/domain/types';
import { describe, townName } from '@/features/creator/format';
import { Button, Card, Chip, ChipGroup, colors, DistanceSlider, Divider, font, Icon, ListRow, PressableScale, radius, SectionLabel, Sheet, Text, TextField, ToggleRow, type IconName } from '@/ui';

import { locateTown, type LocateResult } from './locate';
import { RoleTiles } from './RoleTiles';

export type Basics = Pick<MyProfile, 'roles' | 'lookingFor' | 'intention' | 'townId' | 'radiusKm' | 'languages' | 'terms' | 'availability' | 'openToOnline'>;

type Field = 'roles' | 'lookingFor' | 'intention' | 'town' | 'languages' | 'terms' | 'availability';

/** Add or remove an id from a list, never leaving it empty. */
export function toggleKeepOne<T>(list: T[], id: T, max = Infinity): T[] {
  if (!list.includes(id)) return list.length < max ? [...list, id] : list;
  return list.length > 1 ? list.filter((x) => x !== id) : list;
}

export function BasicsEditor({ value, onChange }: FieldProps) {
  const [open, setOpen] = useState<Field | null>(null);
  const rows: { id: Field; icon: IconName; label: string; text: string }[] = [
    { id: 'roles', icon: 'star', label: 'What you make', text: describe.roles(value) },
    { id: 'lookingFor', icon: 'connect', label: 'Who you want to work with', text: describe.lookingFor(value) },
    { id: 'town', icon: 'location', label: 'Town', text: `${townName(value.townId)}, up to ${value.radiusKm} km away` },
    { id: 'languages', icon: 'language', label: 'Languages', text: describe.languages(value) },
    { id: 'intention', icon: 'heart', label: 'Here for', text: describe.intention(value) },
    { id: 'terms', icon: 'repeat', label: 'Work for', text: describe.terms(value) },
    { id: 'availability', icon: 'calendar', label: 'Free on', text: describe.availability(value) },
  ];
  const sheet = (id: Field, title: string, body: React.ReactNode) => (
    <Sheet visible={open === id} onClose={() => setOpen(null)} title={title} footer={<Button label="Done" onPress={() => setOpen(null)} />}>
      {body}
    </Sheet>
  );

  return (
    <View>
      {rows.map((r) => (
        <View key={r.id}>
          <ListRow icon={r.icon} label={r.label} value={r.text || 'Add'} onPress={() => setOpen(r.id)} />
          <Divider />
        </View>
      ))}
      <ToggleRow label="Open to online collabs" hint="Work remotely with creators further away" value={value.openToOnline} onChange={(v) => onChange({ openToOnline: v })} />

      {sheet('roles', 'What do you make?', <RoleTiles selected={value.roles} onToggle={(id) => onChange({ roles: toggleKeepOne(value.roles, id, 3) })} />)}
      {sheet('lookingFor', 'Who do you want to work with?', <RoleTiles selected={value.lookingFor} onToggle={(id) => onChange({ lookingFor: toggleKeepOne(value.lookingFor, id) })} />)}
      {sheet('town', 'Where do you create?', <TownField value={value} onChange={onChange} />)}
      {sheet('languages', 'Which languages do you create in?', <LanguagesField value={value} onChange={onChange} />)}
      {sheet('intention', 'What are you here for?', <IntentionField value={value} onChange={onChange} />)}
      {sheet('terms', 'What do you work for?', <TermsField value={value} onChange={onChange} />)}
      {sheet('availability', 'When are you free?', <AvailabilityField value={value} onChange={onChange} />)}
    </View>
  );
}

// ---------- One question each, shared with onboarding ----------

type FieldProps = { value: Basics; onChange: (patch: Partial<Basics>) => void; label?: string };

export function IntentionField({ value, onChange, label }: FieldProps) {
  return (
    <ChipGroup label={label}>
      {INTENTION_IDS.map((id) => (
        <Chip key={id} label={INTENTIONS[id].label} selected={value.intention === id} onPress={() => onChange({ intention: id })} />
      ))}
    </ChipGroup>
  );
}

/** What to say when "Use my current location" can't pick a town. */
const LOCATE_NOTES: Record<Exclude<LocateResult['kind'], 'found'>, string> = {
  outside: 'We couldn’t match your location to a town. Search for it below.',
  denied: 'Location access is off for Velora. Search your town below, or allow it in Settings.',
  off: 'Your phone’s location is switched off. Turn it on, or search your town below.',
  failed: 'We couldn’t find your location. Search your town below.',
};

/**
 * Pick your town, Bumble/Hinge style: one tap to use your current location,
 * or search any town in India. Before you type, popular cities are listed
 * (with your town first). Only the town is saved, never your exact spot.
 */
export function TownField({ value, onChange }: FieldProps) {
  const [query, setQuery] = useState('');
  const [locating, setLocating] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const searching = query.trim() !== '';
  const shown = searching ? searchPlaces(query) : popularWith(value.townId);

  async function pickFromLocation() {
    setLocating(true);
    setNote(null);
    const result = await locateTown();
    setLocating(false);
    if (result.kind === 'found') {
      onChange({ townId: result.townId });
      setQuery('');
      setNote(`You’re in ${townName(result.townId)}. Not right? Search below.`);
    } else {
      setNote(LOCATE_NOTES[result.kind]);
    }
  }

  return (
    <>
      <View style={{ gap: 8 }}>
        <Button
          variant={value.townId ? 'tint' : 'primary'}
          small
          icon="location"
          label={locating ? 'Finding your town…' : 'Use my current location'}
          onPress={pickFromLocation}
          disabled={locating}
        />
        {note && <Text color={colors.inkMuted}>{note}</Text>}
      </View>
      <View>
        <TextField icon="search" placeholder="Search any town or city" accessibilityLabel="Search any town or city" value={query} onChangeText={setQuery} autoCorrect={false} />
        {!searching && <SectionLabel style={{ marginTop: 16, marginBottom: 2 }}>Popular cities</SectionLabel>}
        {shown.map((p) => {
          const on = p.id === value.townId;
          return (
            <View key={p.id}>
              <PressableScale
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                accessibilityLabel={`${p.name}, ${placeArea(p)}`}
                scaleTo={0.98}
                onPress={() => onChange({ townId: p.id })}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 64, paddingVertical: 8 }}>
                <View style={{ flex: 1 }}>
                  <Text variant="heading" numberOfLines={1}>
                    {p.name}
                  </Text>
                  <Text variant="caption" color={colors.inkMuted} numberOfLines={1}>
                    {placeArea(p)}
                  </Text>
                </View>
                {on && (
                  <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
                    <Icon name="check" size={18} color={colors.onAccent} />
                  </View>
                )}
              </PressableScale>
              <Divider />
            </View>
          );
        })}
        {searching && shown.length === 0 && (
          <Text color={colors.inkMuted} style={{ paddingVertical: 18 }}>
            No town called “{query.trim()}”. Check the spelling, or pick the nearest bigger town.
          </Text>
        )}
      </View>
      <DistanceCard value={value.radiusKm} onChange={(radiusKm) => onChange({ radiusKm })} />
    </>
  );
}

/** Popular cities, with your own town first when it isn't one of them. */
function popularWith(townId: string): Place[] {
  const popular = POPULAR_PLACE_IDS.map(getPlace);
  return townId && !POPULAR_PLACE_IDS.includes(townId) ? [getPlace(townId), ...popular] : popular;
}

function DistanceCard({ value, onChange }: { value: number; onChange: (km: number) => void }) {
  const [previewKm, setPreviewKm] = useState<number | null>(null);
  return (
    <Card tint style={{ borderRadius: radius.md + 4, paddingBottom: 14, gap: 4 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text variant="bodyStrong">How far will you travel?</Text>
        <Text variant="title">{previewKm ?? value} km</Text>
      </View>
      <DistanceSlider label="How far will you travel?" value={value} onPreview={setPreviewKm} onChange={onChange} />
    </Card>
  );
}

/** One letter in each script, so you find your language without reading. */
const LETTERS: Record<LanguageId, string> = { hi: 'हि', en: 'En', malvi: 'मा', mr: 'म', gu: 'ગુ', ur: 'ار' };

export function LanguagesField({ value, onChange }: FieldProps) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -5.5, rowGap: 11 }}>
      {LANGUAGE_IDS.map((id) => {
        const on = value.languages.includes(id);
        const color = on ? colors.onAccent : colors.ink;
        return (
          <View key={id} style={{ width: '50%', paddingHorizontal: 5.5 }}>
            <PressableScale
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
              accessibilityLabel={LANGUAGES[id].english}
              onPress={() => onChange({ languages: toggleKeepOne(value.languages, id) })}
              style={{ height: 118, borderRadius: radius.md + 4, paddingHorizontal: 18, paddingVertical: 12, justifyContent: 'space-between', backgroundColor: on ? colors.accent : colors.soft, borderWidth: 1.5, borderColor: on ? colors.accent : colors.line }}>
              <Text variant="poster" color={color} style={{ lineHeight: 56, textAlign: 'left', ...(id === 'gu' && { fontFamily: font.gujarati }) }}>
                {LETTERS[id]}
              </Text>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                {/* left like the others, though Urdu reads right to left */}
                <Text variant="bodyStrong" color={color} style={{ textAlign: 'left' }}>
                  {LANGUAGES[id].label}
                </Text>
                {on && <Icon name="check" color={color} />}
              </View>
            </PressableScale>
          </View>
        );
      })}
    </View>
  );
}

const TERM_ICONS: Record<TermId, IconName> = { paid: 'rupee', barter: 'repeat', skillSwap: 'connect' };

export function TermsField({ value, onChange, label }: FieldProps) {
  return (
    <ChipGroup label={label}>
      {TERM_IDS.map((id) => (
        <Chip key={id} icon={TERM_ICONS[id]} label={TERMS[id].label} selected={value.terms.includes(id)} onPress={() => onChange({ terms: toggleKeepOne(value.terms, id) })} />
      ))}
    </ChipGroup>
  );
}

const TIME_ICONS: Record<AvailabilityId, IconName> = { weekdays: 'briefcase', weekends: 'calendar', mornings: 'sun', evenings: 'moon' };

export function AvailabilityField({ value, onChange, label }: FieldProps) {
  return (
    <ChipGroup label={label}>
      {AVAILABILITY_IDS.map((id) => (
        <Chip key={id} icon={TIME_ICONS[id]} label={AVAILABILITY[id].label} selected={value.availability.includes(id)} onPress={() => onChange({ availability: toggleKeepOne(value.availability, id) })} />
      ))}
    </ChipGroup>
  );
}
