/** Pick roles by picture: three photo tiles per row. `fits` marks the ones that pair well with you. */
import { View } from 'react-native';

import { ROLE_IDS, ROLES, type RoleId } from '@/domain/taxonomy';
import { colors, Icon, Photo, PhotoFade, PressableScale, radius, Text } from '@/ui';

/** Free Unsplash photos (unsplash.com/license). */
const PICTURES: Record<RoleId, number> = {
  host: require('@/assets/images/roles/host.jpg'),
  videographer: require('@/assets/images/roles/videographer.jpg'),
  photographer: require('@/assets/images/roles/photographer.jpg'),
  editor: require('@/assets/images/roles/editor.jpg'),
  musician: require('@/assets/images/roles/musician.jpg'),
  dancer: require('@/assets/images/roles/dancer.jpg'),
  educator: require('@/assets/images/roles/educator.jpg'),
  food: require('@/assets/images/roles/food.jpg'),
  fashion: require('@/assets/images/roles/fashion.jpg'),
  fitness: require('@/assets/images/roles/fitness.jpg'),
};

export function RoleTiles({ selected, onToggle, fits = [] }: { selected: RoleId[]; onToggle: (id: RoleId) => void; fits?: RoleId[] }) {
  // The ones that fit come first.
  const roles = [...fits, ...ROLE_IDS.filter((r) => !fits.includes(r))];
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -5, rowGap: 10 }}>
      {roles.map((id) => {
        const on = selected.includes(id);
        return (
          <View key={id} style={{ width: '33.333%', paddingHorizontal: 5 }}>
            <PressableScale accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={ROLES[id].craft} onPress={() => onToggle(id)} style={{ height: 134, borderRadius: radius.md + 2, overflow: 'hidden' }}>
              <Photo source={PICTURES[id]} style={{ width: '100%', height: '100%' }} />
              <PhotoFade height="55%" />
              {on && <View style={{ position: 'absolute', inset: 0, borderWidth: 4, borderColor: colors.accent, borderRadius: radius.md + 2 }} />}
              <Text variant="bodyStrong" color={colors.onPhoto} style={{ position: 'absolute', left: 12, bottom: 9, fontSize: 16.5 }}>
                {ROLES[id].craft}
              </Text>
              {on ? (
                <View style={{ position: 'absolute', right: 9, top: 9, width: 28, height: 28, borderRadius: 14, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name="check" size={18} color={colors.onAccent} />
                </View>
              ) : (
                fits.includes(id) && (
                  <View style={{ position: 'absolute', left: 8, top: 8, backgroundColor: colors.pop, borderRadius: radius.pill, paddingHorizontal: 9, paddingVertical: 3 }}>
                    <Text variant="micro" color={colors.onPop}>
                      Fits you
                    </Text>
                  </View>
                )
              )}
            </PressableScale>
          </View>
        );
      })}
    </View>
  );
}
