/**
 * One creator in the Discover deck: one photo, a name and one sentence to
 * react to. Scroll up (or tap the photo) to read the rest of the profile.
 * Skip and Connect float on top and stay in reach while you read.
 */
import { LinearGradient } from 'expo-linear-gradient';
import { useRef, useState } from 'react';
import { Pressable, View, type ScrollViewInstance } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';

import { firstName } from '@/features/creator/format';
import { PhotoHero } from '@/features/creator/media';
import { ProfileSections, type OnLike } from '@/features/creator/sections';
import type { Match } from '@/matching/score';
import { Button, colors, IconButton, radius, space } from '@/ui';

import type { CardControls, Swipe } from './SwipeDeck';

type Props = {
  match: Match;
  controls: CardControls;
  onLike: OnLike;
  onSwipe: Swipe;
  /** True once the photo has scrolled away, false when it is back. */
  onReading: (reading: boolean) => void;
};

export function CreatorSwipeCard({ match, controls, onLike, onSwipe, onReading }: Props) {
  const { creator } = match;
  const { active, height } = controls;
  const scroll = useRef<ScrollViewInstance>(null);
  const [reading, setReading] = useState(false);

  const onScroll = (y: number) => {
    const now = y > height * 0.5;
    if (now === reading) return;
    setReading(now);
    onReading(now);
  };

  return (
    <View style={{ flex: 1 }}>
      <ScrollView ref={scroll} showsVerticalScrollIndicator={false} scrollEnabled={active} scrollEventThrottle={32} onScroll={(e) => active && onScroll(e.nativeEvent.contentOffset.y)} contentContainerStyle={{ paddingBottom: 100, gap: space.md }}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Read ${firstName(creator.name)}’s profile`} onPress={() => scroll.current?.scrollTo({ y: height + space.md, animated: true })}>
          <PhotoHero creator={creator} match={match} height={height} bottom={104} style={{ borderRadius: radius.xl }} />
        </Pressable>
        <ProfileSections creator={creator} match={match} onLike={active ? onLike : undefined} mediaEnabled={active} />
      </ScrollView>
      {reading && <LinearGradient pointerEvents="none" colors={['rgba(255,255,255,0)', colors.bg]} locations={[0, 0.7]} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 120 }} />}
      <SkipOrConnect name={firstName(creator.name)} onSkip={() => onSwipe('left')} onConnect={() => onSwipe('right')} />
    </View>
  );
}

const shadow = { boxShadow: '0 3px 14px rgba(0,0,0,0.2)' };

/** The two answers, floating at the bottom. Also used on a full profile. */
export function SkipOrConnect({ name, onSkip, onConnect, bottom = 20, inset = 20 }: { name: string; onSkip: () => void; onConnect: () => void; bottom?: number; inset?: number }) {
  return (
    <View style={{ position: 'absolute', left: inset, right: inset, bottom, flexDirection: 'row', gap: space.md }}>
      <IconButton icon="close" label={`Skip ${name}`} size={64} background={colors.bg} onPress={onSkip} style={shadow} />
      <Button label="Connect" icon="connect" variant="pop" onPress={onConnect} style={[{ flex: 1, minHeight: 64 }, shadow]} />
    </View>
  );
}
