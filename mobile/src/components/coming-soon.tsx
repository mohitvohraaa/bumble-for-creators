import { View } from 'react-native';

import { Icon, type IconName } from '@/components/icon';
import { Screen, Text } from '@/components/ui';
import { colors, space } from '@/theme/tokens';

/** Placeholder for tabs whose feature is planned but not built yet. */
export function ComingSoon({ icon, title, body, items }: { icon: IconName; title: string; body: string; items: string[] }) {
  return (
    <Screen>
      <View style={{ padding: space.xl, gap: space.lg, flex: 1, justifyContent: 'center' }}>
        <View
          style={{
            width: 64,
            height: 64,
            borderRadius: 32,
            backgroundColor: colors.accentSoft,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <Icon name={icon} size={30} color={colors.accent} />
        </View>
        <Text variant="display">{title}</Text>
        <Text color={colors.inkMuted}>{body}</Text>
        <View style={{ gap: space.sm }}>
          {items.map((item) => (
            <View key={item} style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center' }}>
              <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: colors.accent }} />
              <Text>{item}</Text>
            </View>
          ))}
        </View>
        <Text variant="micro" color={colors.inkSubtle} style={{ textTransform: 'uppercase', letterSpacing: 0.8 }}>
          Coming next
        </Text>
      </View>
    </Screen>
  );
}
