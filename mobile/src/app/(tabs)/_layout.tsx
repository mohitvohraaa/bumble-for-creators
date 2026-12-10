/**
 * The bottom tab bar, Inthecircle-style: a dark floating bar, each tab an
 * icon with its name, the current one sitting on a lighter rounded tile.
 */
import { Tabs } from 'expo-router';
import { StyleSheet, View, type ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useActivity } from '@/state/activity';
import { matchRows } from '@/state/activity-logic';
import { colors, Icon, radius, type IconName } from '@/ui';

function tabIcon(name: IconName) {
  return function TabIcon({ color, focused }: { color: ColorValue; focused: boolean }) {
    return (
      <View style={{ width: 52, height: 30, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: focused ? colors.surfaceRaised : 'transparent' }}>
        <Icon name={name} size={21} color={color} />
      </View>
    );
  };
}

export default function TabLayout() {
  const { state } = useActivity();
  const insets = useSafeAreaInsets();
  const yourTurn = matchRows(state).filter((r) => r.yourTurn).length;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.bg },
        tabBarActiveTintColor: colors.ink,
        tabBarInactiveTintColor: colors.inkSubtle,
        tabBarStyle: {
          position: 'absolute',
          marginHorizontal: 14,
          bottom: Math.max(insets.bottom - 8, 10),
          height: 64,
          paddingTop: 6,
          paddingBottom: 6,
          borderRadius: radius.xl,
          borderTopWidth: StyleSheet.hairlineWidth,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: colors.line,
          borderTopColor: colors.line,
          backgroundColor: '#161618',
          elevation: 0,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600', marginTop: 2 },
        tabBarBadgeStyle: { backgroundColor: colors.pass, color: colors.onAccent, fontSize: 10, fontWeight: '700' },
      }}>
      <Tabs.Screen name="index" options={{ title: 'Discover', tabBarIcon: tabIcon('discover') }} />
      <Tabs.Screen name="posts" options={{ title: 'Board', tabBarIcon: tabIcon('grid') }} />
      <Tabs.Screen name="rooms" options={{ title: 'Rooms', tabBarIcon: tabIcon('rooms'), tabBarBadge: yourTurn || undefined }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: tabIcon('profile') }} />
    </Tabs>
  );
}
