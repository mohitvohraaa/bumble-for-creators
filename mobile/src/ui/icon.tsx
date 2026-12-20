/**
 * Icons from Lucide (lucide.dev), the same on every phone.
 * Screens ask for an icon by our own name ("heart"); add new ones here.
 */
import type { LucideIcon } from 'lucide-react-native';
import ArrowLeft from 'lucide-react-native/icons/arrow-left';
import BadgeCheck from 'lucide-react-native/icons/badge-check';
import BookOpen from 'lucide-react-native/icons/book-open';
import Briefcase from 'lucide-react-native/icons/briefcase';
import Calendar from 'lucide-react-native/icons/calendar';
import Camera from 'lucide-react-native/icons/camera';
import Check from 'lucide-react-native/icons/check';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import CircleUserRound from 'lucide-react-native/icons/circle-user-round';
import Clapperboard from 'lucide-react-native/icons/clapperboard';
import Clock from 'lucide-react-native/icons/clock';
import Dumbbell from 'lucide-react-native/icons/dumbbell';
import Eye from 'lucide-react-native/icons/eye';
import EyeOff from 'lucide-react-native/icons/eye-off';
import Flag from 'lucide-react-native/icons/flag';
import Globe from 'lucide-react-native/icons/globe';
import Handshake from 'lucide-react-native/icons/handshake';
import Heart from 'lucide-react-native/icons/heart';
import IndianRupee from 'lucide-react-native/icons/indian-rupee';
import Info from 'lucide-react-native/icons/info';
import Languages from 'lucide-react-native/icons/languages';
import MapPin from 'lucide-react-native/icons/map-pin';
import MessageCircle from 'lucide-react-native/icons/message-circle';
import Mic from 'lucide-react-native/icons/mic';
import Moon from 'lucide-react-native/icons/moon';
import Music from 'lucide-react-native/icons/music';
import Pause from 'lucide-react-native/icons/pause';
import Pencil from 'lucide-react-native/icons/pencil';
import Play from 'lucide-react-native/icons/play';
import Plus from 'lucide-react-native/icons/plus';
import Repeat from 'lucide-react-native/icons/repeat';
import RotateCcw from 'lucide-react-native/icons/rotate-ccw';
import Scissors from 'lucide-react-native/icons/scissors';
import Search from 'lucide-react-native/icons/search';
import Send from 'lucide-react-native/icons/send';
import Settings from 'lucide-react-native/icons/settings';
import ShieldCheck from 'lucide-react-native/icons/shield-check';
import Shirt from 'lucide-react-native/icons/shirt';
import SlidersHorizontal from 'lucide-react-native/icons/sliders-horizontal';
import Sparkles from 'lucide-react-native/icons/sparkles';
import Square from 'lucide-react-native/icons/square';
import Star from 'lucide-react-native/icons/star';
import Sun from 'lucide-react-native/icons/sun';
import Trash from 'lucide-react-native/icons/trash-2';
import Undo from 'lucide-react-native/icons/undo-2';
import Users from 'lucide-react-native/icons/users';
import Utensils from 'lucide-react-native/icons/utensils';
import Video from 'lucide-react-native/icons/video';
import X from 'lucide-react-native/icons/x';

import { colors } from './theme';

const ICONS = {
  back: ArrowLeft,
  board: Clapperboard,
  briefcase: Briefcase,
  calendar: Calendar,
  camera: Camera,
  chat: MessageCircle,
  check: Check,
  chevronRight: ChevronRight,
  clock: Clock,
  close: X,
  connect: Handshake,
  dance: Sparkles,
  dumbbell: Dumbbell,
  edit: Scissors,
  eye: Eye,
  eyeOff: EyeOff,
  filter: SlidersHorizontal,
  flag: Flag,
  food: Utensils,
  globe: Globe,
  heart: Heart,
  info: Info,
  language: Languages,
  location: MapPin,
  mic: Mic,
  moon: Moon,
  music: Music,
  pause: Pause,
  pencil: Pencil,
  people: Users,
  play: Play,
  plus: Plus,
  profile: CircleUserRound,
  refresh: RotateCcw,
  repeat: Repeat,
  rupee: IndianRupee,
  search: Search,
  send: Send,
  settings: Settings,
  shield: ShieldCheck,
  shirt: Shirt,
  star: Star,
  stop: Square,
  sun: Sun,
  teach: BookOpen,
  trash: Trash,
  undo: Undo,
  video: Video,
} as const satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof ICONS;

export function Icon({ name, size = 22, color, filled }: { name: IconName; size?: number; color: string; filled?: boolean }) {
  const Glyph = ICONS[name];
  return <Glyph size={size} color={color} fill={filled ? color : 'none'} strokeWidth={2} />;
}

/** Blue tick next to the name of someone whose account or selfie was checked. */
export function VerifiedBadge({ size = 20 }: { size?: number }) {
  return <BadgeCheck size={size} color={colors.onAccent} fill={colors.verified} strokeWidth={1.6} accessibilityLabel="Verified" />;
}
