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

import { ROLES } from '@/domain/taxonomy';
import type { Creator } from '@/domain/types';
import { colors, Icon, IconButton, radius, space, Text } from '@/ui';

/** Role-coloured poster with big initials, used when there's no video. */
function Poster({ creator }: { creator: Creator }) {
  const color = ROLES[creator.roles[0]].color;
  const initials = creator.name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('');
  return (
    <LinearGradient colors={[color, '#1A1622', colors.bg]} start={{ x: 0, y: 0 }} end={{ x: 0.9, y: 1 }} style={StyleSheet.absoluteFill}>
      <Text style={{ position: 'absolute', top: '18%', alignSelf: 'center', fontSize: 120, lineHeight: 130, fontWeight: '900', opacity: 0.22 }} color={colors.ink}>
        {initials}
      </Text>
    </LinearGradient>
  );
}

/**
 * expo-video players are controlled by setting properties. The React
 * Compiler lint flags writes to hook results, so they go through here.
 */
function setPlayerMuted(player: VideoPlayer, muted: boolean) {
  player.muted = muted;
}

function Reel({ url, active }: { url: string; active: boolean }) {
  const [muted, setMuted] = useState(true);
  const player = useVideoPlayer(url, (p) => {
    p.loop = true;
    p.muted = true;
  });

  useEffect(() => {
    if (active) player.play();
    else player.pause();
  }, [active, player]);

  return (
    <>
      <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls={false} />
      <View style={{ position: 'absolute', top: space.lg, right: space.lg }}>
        <IconButton
          icon={muted ? 'volumeOff' : 'volumeOn'}
          label={muted ? 'Unmute' : 'Mute'}
          size={36}
          background="rgba(0,0,0,0.45)"
          border="transparent"
          onPress={() => {
            setPlayerMuted(player, !muted);
            setMuted(!muted);
          }}
        />
      </View>
    </>
  );
}

/** Full-bleed top of a profile: reel or poster, with a bottom fade for text. */
export function Hero({
  creator,
  height,
  active,
  children,
}: {
  creator: Creator;
  height: number;
  active: boolean;
  children?: React.ReactNode;
}) {
  return (
    <View style={{ height, backgroundColor: colors.surface, overflow: 'hidden' }}>
      {creator.reel && active ? <Reel url={creator.reel.url} active={active} /> : <Poster creator={creator} />}
      {creator.reel && (
        <View style={{ position: 'absolute', top: space.lg, left: space.lg, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(0,0,0,0.45)', paddingHorizontal: space.sm, paddingVertical: 4, borderRadius: radius.pill }}>
          <Icon name="play" size={12} color={colors.ink} />
          <Text variant="micro">{creator.reel.title}</Text>
        </View>
      )}
      <LinearGradient colors={['transparent', 'rgba(11,10,15,0.65)', colors.bg]} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: height * 0.55 }} />
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: space.lg }}>{children}</View>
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
