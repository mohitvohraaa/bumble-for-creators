/** The bottom tab bar: the four main areas of the app. */
import { Tabs } from 'expo-router';
import type { ColorValue } from 'react-native';

import { useActivity } from '@/state/activity';
import { matchRows } from '@/state/activity-logic';
import { colors, Icon, type IconName } from '@/ui';

function tabIcon(name: IconName) {
  return function TabIcon({ color }: { color: ColorValue }) {
    return <Icon name={name} size={24} color={color} />;
  };
}

export default function TabLayout() {
  const { state } = useActivity();
  const yourTurn = matchRows(state).filter((r) => r.yourTurn).length;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.inkSubtle,
        tabBarStyle: { backgroundColor: colors.bg, borderTopColor: colors.line },
        tabBarBadgeStyle: { backgroundColor: colors.accent, color: colors.onAccent, fontSize: 10 },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      }}>
      <Tabs.Screen name="index" options={{ title: 'Discover', tabBarIcon: tabIcon('discover') }} />
      <Tabs.Screen name="posts" options={{ title: 'Posts', tabBarIcon: tabIcon('posts') }} />
      <Tabs.Screen name="rooms" options={{ title: 'Rooms', tabBarIcon: tabIcon('rooms'), tabBarBadge: yourTurn || undefined }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: tabIcon('profile') }} />
    </Tabs>
  );
}
