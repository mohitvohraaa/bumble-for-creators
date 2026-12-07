/**
 * Icons. Each platform gets its native icon set: SF Symbols on iOS,
 * Material Symbols on Android and web. Screens ask for an icon by our own
 * name ("discover"), so swapping icon sets later is a change to this file only.
 */
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import type { ColorValue } from 'react-native';

const ICONS = {
  discover: { ios: 'safari', android: 'explore', web: 'explore' },
  posts: { ios: 'megaphone', android: 'campaign', web: 'campaign' },
  rooms: { ios: 'bubble.left.and.bubble.right', android: 'forum', web: 'forum' },
  profile: { ios: 'person.crop.circle', android: 'account_circle', web: 'account_circle' },
  back: { ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' },
  verified: { ios: 'checkmark.seal.fill', android: 'verified', web: 'verified' },
  location: { ios: 'mappin.and.ellipse', android: 'location_on', web: 'location_on' },
  check: { ios: 'checkmark', android: 'check', web: 'check' },
  globe: { ios: 'globe', android: 'public', web: 'public' },
  sparkle: { ios: 'sparkles', android: 'auto_awesome', web: 'auto_awesome' },
  send: { ios: 'paperplane.fill', android: 'send', web: 'send' },
} as const satisfies Record<string, Extract<SymbolViewProps['name'], object>>;

export type IconName = keyof typeof ICONS;

export function Icon({ name, size = 20, color }: { name: IconName; size?: number; color: ColorValue }) {
  return <SymbolView name={ICONS[name]} size={size} tintColor={color} />;
}
