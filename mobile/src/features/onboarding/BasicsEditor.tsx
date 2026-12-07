/**
 * Hinge-style "basics" editor: one row per fact, tap a row to change it in
 * a bottom sheet. Used in onboarding and on the Profile tab.
 */
import { useState } from 'react';
import { View } from 'react-native';

import { PLACES } from '@/domain/places';
import {
  AVAILABILITY,
  AVAILABILITY_IDS,
  INTENTION_IDS,
  INTENTIONS,
  LANGUAGE_IDS,
  LANGUAGES,
  RADIUS_OPTIONS_KM,
  TERM_IDS,
  TERMS,
} from '@/domain/taxonomy';
import type { MyProfile } from '@/domain/types';
import { describe, townName } from '@/features/creator/format';
import { Button, Chip, ChipGroup, Divider, ListRow, Sheet, ToggleRow } from '@/ui';

export type Basics = Pick<MyProfile, 'intention' | 'townId' | 'radiusKm' | 'languages' | 'terms' | 'availability' | 'openToOnline'>;

type Field = 'intention' | 'town' | 'languages' | 'terms' | 'availability';

/** Add or remove an id from a list, never leaving it empty. */
export function toggleKeepOne<T>(list: T[], id: T): T[] {
  if (!list.includes(id)) return [...list, id];
  return list.length > 1 ? list.filter((x) => x !== id) : list;
}

export function BasicsEditor({ value, onChange }: { value: Basics; onChange: (patch: Partial<Basics>) => void }) {
  const [open, setOpen] = useState<Field | null>(null);
  const close = () => setOpen(null);

  return (
    <View>
      <ListRow icon="sparkle" label="Here for" value={describe.intention(value)} onPress={() => setOpen('intention')} />
      <Divider />
      <ListRow icon="location" label="Town" value={`${townName(value.townId)} · within ${value.radiusKm} km`} onPress={() => setOpen('town')} />
      <Divider />
      <ListRow icon="language" label="Languages" value={describe.languages(value)} onPress={() => setOpen('languages')} />
      <Divider />
      <ListRow icon="rupee" label="Works on" value={describe.terms(value)} onPress={() => setOpen('terms')} />
      <Divider />
      <ListRow icon="clock" label="Free on" value={describe.availability(value)} onPress={() => setOpen('availability')} />
      <Divider />
      <ToggleRow icon="globe" label="Open to online collabs" hint="Work with creators beyond your area, remotely" value={value.openToOnline} onChange={(v) => onChange({ openToOnline: v })} />

      <Sheet visible={open === 'intention'} onClose={close} title="What are you here for?" footer={<Button label="Done" onPress={close} />}>
        <ChipGroup>
          {INTENTION_IDS.map((id) => (
            <Chip key={id} label={INTENTIONS[id].label} selected={value.intention === id} onPress={() => onChange({ intention: id })} />
          ))}
        </ChipGroup>
      </Sheet>

      <Sheet visible={open === 'town'} onClose={close} title="Where are you based?" footer={<Button label="Done" onPress={close} />}>
        <ChipGroup label="Town (we only ever show a distance band, never your exact spot)">
          {PLACES.map((p) => (
            <Chip key={p.id} label={`${p.name} · ${p.nameLocal}`} selected={value.townId === p.id} onPress={() => onChange({ townId: p.id })} />
          ))}
        </ChipGroup>
        <ChipGroup label="How far will you travel?">
          {RADIUS_OPTIONS_KM.map((km) => (
            <Chip key={km} label={`${km} km`} selected={value.radiusKm === km} onPress={() => onChange({ radiusKm: km })} />
          ))}
        </ChipGroup>
      </Sheet>

      <Sheet visible={open === 'languages'} onClose={close} title="Languages you create in" footer={<Button label="Done" onPress={close} />}>
        <ChipGroup>
          {LANGUAGE_IDS.map((id) => (
            <Chip key={id} label={LANGUAGES[id].label} selected={value.languages.includes(id)} onPress={() => onChange({ languages: toggleKeepOne(value.languages, id) })} />
          ))}
        </ChipGroup>
      </Sheet>

      <Sheet visible={open === 'terms'} onClose={close} title="How do you like to work?" footer={<Button label="Done" onPress={close} />}>
        <ChipGroup>
          {TERM_IDS.map((id) => (
            <Chip key={id} label={TERMS[id].label} selected={value.terms.includes(id)} onPress={() => onChange({ terms: toggleKeepOne(value.terms, id) })} />
          ))}
        </ChipGroup>
      </Sheet>

      <Sheet visible={open === 'availability'} onClose={close} title="When are you free to shoot?" footer={<Button label="Done" onPress={close} />}>
        <ChipGroup>
          {AVAILABILITY_IDS.map((id) => (
            <Chip key={id} label={AVAILABILITY[id].label} selected={value.availability.includes(id)} onPress={() => onChange({ availability: toggleKeepOne(value.availability, id) })} />
          ))}
        </ChipGroup>
      </Sheet>
    </View>
  );
}
