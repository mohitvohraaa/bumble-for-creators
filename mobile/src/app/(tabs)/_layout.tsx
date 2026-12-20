/**
 * The bottom tab bar: five tabs, each an icon with its name. The current one
 * is green, counts are mango.
 */
import { Tabs } from 'expo-router';
import type { ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useActivity } from '@/state/activity';
import { matchRows } from '@/state/activity-logic';
import { useDiscover } from '@/state/discover';
import { colors, font, Icon, Mark, type IconName } from '@/ui';

function tabIcon(name: IconName) {
  return function TabIcon({ color }: { color: ColorValue }) {
    return <Icon name={name} size={25} color={color as string} />;
  };
}

function MarkIcon({ focused }: { focused: boolean }) {
  return <Mark size={24} flat={focused ? undefined : colors.inkMuted} />;
}

export default function TabLayout() {
  const { state } = useActivity();
  const { people, requests } = useDiscover();
  const insets = useSafeAreaInsets();
  const yourTurn = matchRows(state).filter((r) => r.yourTurn && people[r.creatorId]).length;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.bg },
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.inkMuted,
        // The default 49 pt squeezes our bigger icons and names: names got cut.
        tabBarStyle: { height: 64 + insets.bottom, paddingTop: 7, backgroundColor: colors.bg, borderTopColor: colors.line, borderTopWidth: 1, elevation: 0 },
        tabBarLabelStyle: { fontFamily: font.semibold, fontSize: 12.5, lineHeight: 16 },
        tabBarLabelPosition: 'below-icon',
        tabBarBadgeStyle: { backgroundColor: colors.pop, color: colors.onPop, fontFamily: font.bold, fontSize: 12, lineHeight: 18 },
      }}>
      <Tabs.Screen name="index" options={{ title: 'Discover', tabBarIcon: MarkIcon }} />
      <Tabs.Screen name="posts" options={{ title: 'Board', tabBarIcon: tabIcon('board') }} />
      <Tabs.Screen name="likes" options={{ title: 'Likes', tabBarIcon: tabIcon('heart'), tabBarBadge: requests.length || undefined }} />
      <Tabs.Screen name="chats" options={{ title: 'Chats', tabBarIcon: tabIcon('chat'), tabBarBadge: yourTurn || undefined }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: tabIcon('profile') }} />
    </Tabs>
  );
}
