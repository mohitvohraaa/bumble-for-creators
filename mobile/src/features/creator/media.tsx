/**
 * Profile media: the reel at the top of every card, and voice prompts.
 *
 * Data saving: a video only loads and plays when `active` (the card on top
 * of the deck, or an open profile). Every other card shows a poster.
 */
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { LinearGradient } from 'expo-linear-gradient';
import { useVideoPlayer, VideoView, type VideoPlayer } from 'expo-video';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { ROLES } from '@/domain/taxonomy';
import type { Creator } from '@/domain/types';
import { Brackets, colors, fonts, Icon, IconButton, space, Text } from '@/ui';

/**
 * Poster for profiles without a reel: the role's colour as a lit field,
 * with oversized initials cropped off the bottom-right edge.
 */
function Poster({ creator }: { creator: Creator }) {
  const color = ROLES[creator.roles[0]].color;
  const initials = creator.name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('');
  return (
    <View style={StyleSheet.absoluteFill}>
      <LinearGradient colors={[color, '#14131A', colors.bg]} locations={[0, 0.62, 1]} start={{ x: 0, y: 0 }} end={{ x: 0.8, y: 1 }} style={StyleSheet.absoluteFill} />
      {/* Fine horizontal scanlines: a monitor, not a flat fill. */}
      <View style={[StyleSheet.absoluteFill, { opacity: 0.08 }]}>
        {Array.from({ length: 60 }, (_, i) => (
          <View key={i} style={{ height: 1, marginBottom: 5, backgroundColor: '#000' }} />
        ))}
      </View>
      <Text style={{ position: 'absolute', right: -18, top: '8%', fontFamily: fonts.display, fontSize: 210, lineHeight: 220, opacity: 0.16, letterSpacing: -8 }} color={colors.ink}>
        {initials}
      </Text>
    </View>
  );
}

/**
 * expo-video players are controlled by setting properties. The React
 * Compiler lint flags writes to hook results, so they go through here.
 */
function setPlayerMuted(player: VideoPlayer, muted: boolean) {
  player.muted = muted;
}

function Reel({ url, active, muted }: { url: string; active: boolean; muted: boolean }) {
  const player = useVideoPlayer(url, (p) => {
    p.loop = true;
    p.muted = true;
  });

  useEffect(() => {
    if (active) player.play();
    else player.pause();
  }, [active, player]);

  useEffect(() => {
    setPlayerMuted(player, muted);
  }, [muted, player]);

  return <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls={false} />;
}

/** Blinking record light, like a camera that's rolling. */
function RecLight() {
  const on = useSharedValue(1);
  useEffect(() => {
    on.set(withRepeat(withTiming(0.25, { duration: 700 }), -1, true));
  }, [on]);
  const style = useAnimatedStyle(() => ({ opacity: on.value }));
  return <Animated.View style={[{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.pass }, style]} />;
}

/**
 * Full-bleed top of a profile, framed like a viewfinder: corner brackets,
 * a record light when the reel plays, and a fade into the card for text.
 * `actions` sit top-right (mute, like).
 */
export function Hero({
  creator,
  height,
  active,
  actions,
  children,
}: {
  creator: Creator;
  height: number;
  active: boolean;
  actions?: React.ReactNode;
  children?: React.ReactNode;
}) {
  const [muted, setMuted] = useState(true);
  const playing = Boolean(creator.reel && active);
  return (
    <View style={{ height, backgroundColor: colors.surface, overflow: 'hidden' }}>
      {playing && creator.reel ? <Reel url={creator.reel.url} active={active} muted={muted} /> : <Poster creator={creator} />}
      {/* Frame the subject (upper part of the shot), clear of the name below. */}
      <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: height * 0.52 }}>
        <Brackets inset={16} size={20} color="rgba(255,255,255,0.55)" />
      </View>
      <View style={{ position: 'absolute', top: 26, left: 28, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        {playing ? <RecLight /> : <View style={{ width: 8, height: 8, borderRadius: 4, borderWidth: 1, borderColor: colors.inkMuted }} />}
        <Text variant="micro" color={colors.ink} style={{ letterSpacing: 0.4 }}>
          {creator.reel ? (playing ? 'REEL' : 'REEL · paused') : 'NO REEL YET'}
        </Text>
      </View>
      <View style={{ position: 'absolute', top: 18, right: 24, gap: space.sm }}>
        {playing && (
          <IconButton icon={muted ? 'volumeOff' : 'volumeOn'} label={muted ? 'Unmute' : 'Mute'} size={38} background="rgba(8,9,11,0.5)" border="transparent" onPress={() => setMuted(!muted)} />
        )}
        {actions}
      </View>
      <LinearGradient colors={['rgba(8,9,11,0)', 'rgba(17,18,23,0.7)', colors.surface]} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: height * 0.6 }} />
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: space.xl, paddingBottom: space.xl }}>{children}</View>
    </View>
  );
}

/** Play a recorded voice prompt. */
export function VoicePlayer({ uri, seconds }: { uri: string; seconds: number }) {
  const player = useAudioPlayer(uri);
  const status = useAudioPlayerStatus(player);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={status.playing ? 'Pause voice prompt' : 'Play voice prompt'}
      onPress={() => {
        if (status.playing) player.pause();
        else {
          if (status.didJustFinish || status.currentTime >= status.duration) player.seekTo(0);
          player.play();
        }
      }}
      style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
      <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={status.playing ? 'pause' : 'play'} size={20} color={colors.onAccent} />
      </View>
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 3 }}>
        {Array.from({ length: 28 }, (_, i) => (
          <View key={i} style={{ width: 3, borderRadius: 2, height: 6 + ((i * 7) % 18), backgroundColor: colors.inkMuted }} />
        ))}
      </View>
      <Text variant="caption" color={colors.inkMuted}>
        0:{String(Math.round(seconds)).padStart(2, '0')}
      </Text>
    </Pressable>
  );
}
