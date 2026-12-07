/** The bottom tab bar: a floating glass slab with the four main areas. */
import { BlurView } from 'expo-blur';
import { Tabs } from 'expo-router';
import { Platform, StyleSheet, View, type ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useActivity } from '@/state/activity';
import { matchRows } from '@/state/activity-logic';
import { colors, Icon, radius, Sheen, type IconName } from '@/ui';

function tabIcon(name: IconName) {
  return function TabIcon({ color, focused }: { color: ColorValue; focused: boolean }) {
    return (
      <View style={{ width: 46, height: 30, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: focused ? colors.accentSoft : 'transparent' }}>
        <Icon name={name} size={22} color={color} />
      </View>
    );
  };
}

function GlassBackground() {
  return (
    <View style={[StyleSheet.absoluteFill, { borderRadius: radius.xl, overflow: 'hidden' }]}>
      {Platform.OS === 'android' ? (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(17,18,23,0.96)' }]} />
      ) : (
        <BlurView intensity={40} tint="dark" style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(17,18,23,0.7)' }]} />
      )}
      <Sheen strength={0.07} />
    </View>
  );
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
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.inkSubtle,
        tabBarBackground: GlassBackground,
        tabBarStyle: {
          position: 'absolute',
          left: 12,
          right: 12,
          bottom: Math.max(insets.bottom - 6, 10),
          height: 66,
          paddingTop: 7,
          paddingBottom: 7,
          borderRadius: radius.xl,
          borderTopWidth: 1,
          borderWidth: 1,
          borderColor: colors.line,
          borderTopColor: colors.edgeLight,
          backgroundColor: 'transparent',
          elevation: 0,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '700', marginTop: 2 },
        tabBarBadgeStyle: { backgroundColor: colors.accent, color: colors.onAccent, fontSize: 10, fontWeight: '700' },
      }}>
      <Tabs.Screen name="index" options={{ title: 'Discover', tabBarIcon: tabIcon('discover') }} />
      <Tabs.Screen name="posts" options={{ title: 'Posts', tabBarIcon: tabIcon('posts') }} />
      <Tabs.Screen name="rooms" options={{ title: 'Rooms', tabBarIcon: tabIcon('rooms'), tabBarBadge: yourTurn || undefined }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: tabIcon('profile') }} />
    </Tabs>
  );
}
