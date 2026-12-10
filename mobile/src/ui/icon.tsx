/**
 * Icons: SF Symbols on iOS, Material Symbols on Android and web.
 * Screens ask for an icon by our own name ("heart"); add new ones here.
 */
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import type { ColorValue } from 'react-native';

const ICONS = {
  discover: { ios: 'safari', android: 'explore', web: 'explore' },
  posts: { ios: 'megaphone', android: 'campaign', web: 'campaign' },
  rooms: { ios: 'bubble.left.and.bubble.right', android: 'forum', web: 'forum' },
  profile: { ios: 'person.crop.circle', android: 'account_circle', web: 'account_circle' },
  back: { ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' },
  chevronRight: { ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' },
  verified: { ios: 'checkmark.seal.fill', android: 'verified', web: 'verified' },
  shield: { ios: 'checkmark.shield', android: 'verified_user', web: 'verified_user' },
  location: { ios: 'mappin.and.ellipse', android: 'location_on', web: 'location_on' },
  check: { ios: 'checkmark', android: 'check', web: 'check' },
  close: { ios: 'xmark', android: 'close', web: 'close' },
  heart: { ios: 'heart.fill', android: 'favorite', web: 'favorite' },
  globe: { ios: 'globe', android: 'public', web: 'public' },
  sparkle: { ios: 'sparkles', android: 'auto_awesome', web: 'auto_awesome' },
  send: { ios: 'paperplane.fill', android: 'send', web: 'send' },
  bell: { ios: 'bell', android: 'notifications', web: 'notifications' },
  mic: { ios: 'mic.fill', android: 'mic', web: 'mic' },
  play: { ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' },
  pause: { ios: 'pause.fill', android: 'pause', web: 'pause' },
  stop: { ios: 'stop.fill', android: 'stop', web: 'stop' },
  camera: { ios: 'camera.fill', android: 'photo_camera', web: 'photo_camera' },
  plus: { ios: 'plus', android: 'add', web: 'add' },
  calendar: { ios: 'calendar', android: 'calendar_month', web: 'calendar_month' },
  clock: { ios: 'clock', android: 'schedule', web: 'schedule' },
  people: { ios: 'person.2', android: 'group', web: 'group' },
  eyeOff: { ios: 'eye.slash', android: 'visibility_off', web: 'visibility_off' },
  filter: { ios: 'slider.horizontal.3', android: 'tune', web: 'tune' },
  refresh: { ios: 'arrow.counterclockwise', android: 'refresh', web: 'refresh' },
  phone: { ios: 'phone', android: 'call', web: 'call' },
  link: { ios: 'link', android: 'link', web: 'link' },
  flag: { ios: 'flag', android: 'flag', web: 'flag' },
  language: { ios: 'character.bubble', android: 'translate', web: 'translate' },
  rupee: { ios: 'indianrupeesign', android: 'currency_rupee', web: 'currency_rupee' },
  star: { ios: 'star.fill', android: 'star', web: 'star' },
  volumeOff: { ios: 'speaker.slash.fill', android: 'volume_off', web: 'volume_off' },
  volumeOn: { ios: 'speaker.wave.2.fill', android: 'volume_up', web: 'volume_up' },
  chat: { ios: 'bubble.left', android: 'chat_bubble', web: 'chat_bubble' },
  quote: { ios: 'quote.opening', android: 'format_quote', web: 'format_quote' },
  trash: { ios: 'trash', android: 'delete', web: 'delete' },
  info: { ios: 'info.circle', android: 'info', web: 'info' },
  grid: { ios: 'square.grid.2x2', android: 'grid_view', web: 'grid_view' },
  near: { ios: 'location.fill', android: 'near_me', web: 'near_me' },
  connect: { ios: 'person.badge.plus', android: 'person_add', web: 'person_add' },
  undo: { ios: 'arrow.uturn.backward', android: 'undo', web: 'undo' },
  briefcase: { ios: 'briefcase', android: 'work', web: 'work' },
  checklist: { ios: 'checklist', android: 'checklist', web: 'checklist' },
  circle: { ios: 'circle', android: 'radio_button_unchecked', web: 'radio_button_unchecked' },
  checkCircle: { ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' },
} as const satisfies Record<string, Extract<SymbolViewProps['name'], object>>;

export type IconName = keyof typeof ICONS;

export function Icon({ name, size = 20, color }: { name: IconName; size?: number; color: ColorValue }) {
  return <SymbolView name={ICONS[name]} size={size} tintColor={color} />;
}
