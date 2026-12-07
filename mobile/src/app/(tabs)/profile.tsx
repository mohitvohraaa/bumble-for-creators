import { ScrollView, View } from 'react-native';

import { Avatar, Button, Card, Chip, Screen, SectionLabel, Text } from '@/components/ui';
import { getPlace } from '@/domain/places';
import { LANGUAGES, RADIUS_OPTIONS_KM, ROLES, TERMS } from '@/domain/taxonomy';
import { useMe, useProfile } from '@/state/profile';
import { colors, space } from '@/theme/tokens';

export default function Profile() {
  const me = useMe();
  const { update, reset } = useProfile();
  const town = getPlace(me.townId);

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.lg }}>
        <Text variant="display" style={{ paddingHorizontal: space.xs }}>
          Profile
        </Text>

        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
          <Avatar name={me.name} color={ROLES[me.roles[0]].color} size={64} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text variant="title">{me.name}</Text>
            <Text color={colors.inkMuted}>{me.roles.map((r) => ROLES[r].label).join(' · ')}</Text>
            <Text variant="caption" color={colors.inkMuted}>
              {town.name}, {town.district} district
            </Text>
          </View>
        </Card>

        <Section label="Looking for">
          {me.lookingFor.map((r) => (
            <Chip key={r} label={ROLES[r].label} tint={ROLES[r].color} selected />
          ))}
        </Section>

        <Section label="Travel radius (updates Discover instantly)">
          {RADIUS_OPTIONS_KM.map((km) => (
            <Chip key={km} label={`${km} km`} selected={me.radiusKm === km} onPress={() => update({ radiusKm: km })} />
          ))}
        </Section>

        <Section label="Languages">
          {me.languages.map((l) => (
            <Chip key={l} label={LANGUAGES[l].label} />
          ))}
        </Section>

        <Section label="Open to">
          {me.terms.map((t) => (
            <Chip key={t} label={TERMS[t].label} />
          ))}
          <Chip label={me.openToOnline ? 'Online collabs: yes' : 'Online collabs: no'} />
        </Section>

        <Button label="Start over (redo onboarding)" variant="secondary" onPress={reset} />
        <Text variant="caption" color={colors.inkSubtle} style={{ textAlign: 'center' }}>
          Your profile is saved only on this phone for now.
        </Text>
      </ScrollView>
    </Screen>
  );
}

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: space.sm }}>
      <SectionLabel>{label}</SectionLabel>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>{children}</View>
    </View>
  );
}
