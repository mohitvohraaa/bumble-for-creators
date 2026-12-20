/**
 * Who you see in Discover, full screen: distance, what they make, and three
 * switches. The button counts the people left, so you know before you close.
 * Opened from Discover and from the Profile tab.
 */
import { useState } from 'react';
import { Modal, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ROLE_IDS, ROLES, type RoleId } from '@/domain/taxonomy';
import { useDiscover } from '@/state/discover';
import { useMe, useProfile } from '@/state/profile';
import { toggleIn } from '@/state/activity-logic';
import { Button, Card, Chip, colors, DistanceSlider, Divider, IconButton, SectionLabel, space, Text, ToggleRow, type IconName } from '@/ui';

const ROLE_ICONS: Record<RoleId, IconName> = {
  host: 'mic',
  videographer: 'video',
  photographer: 'camera',
  editor: 'edit',
  musician: 'music',
  dancer: 'dance',
  educator: 'teach',
  food: 'food',
  fashion: 'shirt',
  fitness: 'dumbbell',
};

export function FiltersModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const me = useMe();
  const { update } = useProfile();
  const { deck, hasMore, roles, setRoles } = useDiscover();
  const insets = useSafeAreaInsets();
  const [all, setAll] = useState(false);
  /** The distance while you drag, before it's saved. */
  const [previewKm, setPreviewKm] = useState<number | null>(null);
  const prefs = me.preferences;
  // The ones you want to work with first.
  const ordered = [...me.lookingFor, ...ROLE_IDS.filter((r) => !me.lookingFor.includes(r))];
  const shown = all ? ordered : ordered.filter((r, i) => i < 5 || roles.includes(r));
  const count = deck.length;
  const people = `${count}${hasMore && roles.length === 0 ? '+' : ''} ${count === 1 ? 'person' : 'people'}`;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: insets.top }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', height: 56, paddingHorizontal: space.md }}>
          <IconButton icon="close" label="Close" background="transparent" onPress={onClose} />
          <Text variant="heading" accessibilityRole="header" style={{ flex: 1, textAlign: 'center', marginRight: 46 }}>
            Who do you want to see?
          </Text>
        </View>
        <ScrollView contentContainerStyle={{ paddingHorizontal: space.xl, paddingTop: space.md, paddingBottom: space.xl }}>
          <Card tint style={{ paddingHorizontal: 22, paddingBottom: space.lg }}>
            <Text variant="bodyStrong">How far away</Text>
            <Text variant="poster">Up to {previewKm ?? me.radiusKm} km</Text>
            <DistanceSlider label="How far away" value={me.radiusKm} onPreview={setPreviewKm} onChange={(radiusKm) => update({ radiusKm })} />
          </Card>
          <SectionLabel style={{ fontSize: 18, marginTop: 26, marginBottom: 12 }}>What they make</SectionLabel>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 9, marginBottom: 18 }}>
            {shown.map((r) => (
              <Chip key={r} icon={ROLE_ICONS[r]} label={ROLES[r].craft} selected={roles.includes(r)} onPress={() => setRoles(toggleIn(roles, r) as RoleId[])} />
            ))}
            {!all && <Chip label="Show all" onPress={() => setAll(true)} />}
          </View>
          <ToggleRow label="Verified people only" hint="Selfie or social account checked" value={prefs.verifiedOnly} onChange={(v) => update({ preferences: { ...prefs, verifiedOnly: v } })} />
          <Divider />
          <ToggleRow
            label="Include online collabs"
            hint="People further away who work remotely. They can see you too."
            value={prefs.includeOnline && me.openToOnline}
            // Both have to be open to it, so turning this on opens you up too.
            onChange={(v) => update({ preferences: { ...prefs, includeOnline: v }, ...(v && { openToOnline: true }) })}
          />
          <Divider />
          <ToggleRow
            label="Show people further away if I run out"
            hint="When nobody new is left within your distance."
            value={prefs.expandWhenEmpty !== false}
            onChange={(v) => update({ preferences: { ...prefs, expandWhenEmpty: v } })}
          />
          <Divider />
        </ScrollView>
        <View style={{ paddingHorizontal: space.xl, paddingTop: 10, paddingBottom: Math.max(insets.bottom, space.xl) }}>
          <Button label={count ? `Show ${people}` : 'Nobody left, try a wider search'} disabled={count === 0} onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}
