/**
 * Profile media: photos, the reel, and voice prompts.
 *
 * Data saving: a reel only loads when someone taps play, and only on the
 * card on top of the deck or an open profile.
 */
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { Creator } from '@/domain/types';
import { colors, Icon, Photo, PhotoFade, radius, space, Text } from '@/ui';

/** The first photo, or nothing if the creator hasn't added one. */
export function coverPhoto(creator: Pick<Creator, 'photos'>): string | undefined {
  return creator.photos?.[0];
}

/**
 * Full-bleed cover photo with a dark fade at the bottom for the name and
 * details (`children`). `top` floats over the top-left (the headline ribbon),
 * `corner` over the bottom-right (the like heart).
 */
export function PhotoHero({ creator, height, top, corner, children, fadeTo = colors.bg }: { creator: Creator; height: number; top?: ReactNode; corner?: ReactNode; children?: ReactNode; fadeTo?: string }) {
  const uri = coverPhoto(creator);
  return (
    <View style={{ height, backgroundColor: colors.surfaceAlt, overflow: 'hidden' }}>
      {uri ? (
        <Photo uri={uri} style={StyleSheet.absoluteFill} />
      ) : (
        <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
          <Icon name="camera" size={40} color={colors.inkSubtle} />
          <Text variant="caption" color={colors.inkSubtle} style={{ marginTop: space.sm }}>
            No photo yet
          </Text>
        </View>
      )}
      <PhotoFade height="55%" to={fadeTo} />
      {top && <View style={{ position: 'absolute', top: space.lg, left: space.lg, right: space.lg }}>{top}</View>}
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: space.lg, flexDirection: 'row', alignItems: 'flex-end', gap: space.md }}>
        <View style={{ flex: 1 }}>{children}</View>
        {corner}
      </View>
    </View>
  );
}

/** Vampr's purple headline ribbon, across the top of a card. */
export function HeadlineRibbon({ text }: { text: string }) {
  return (
    <View style={{ alignSelf: 'flex-start', backgroundColor: colors.accent, borderRadius: radius.sm - 2, paddingHorizontal: space.md, paddingVertical: 6, maxWidth: '100%' }}>
      <Text variant="caption" color={colors.onAccent} style={{ fontWeight: '700' }} numberOfLines={1}>
        {text}
      </Text>
    </View>
  );
}

/** One of the extra photos further down a profile, with an optional heart. */
export function PhotoBlock({ uri, corner }: { uri: string; corner?: ReactNode }) {
  return (
    <View style={{ borderRadius: radius.lg, overflow: 'hidden', aspectRatio: 4 / 5, backgroundColor: colors.surfaceAlt }}>
      <Photo uri={uri} style={StyleSheet.absoluteFill} />
      {corner && <View style={{ position: 'absolute', right: space.md, bottom: space.md }}>{corner}</View>}
    </View>
  );
}

function ReelPlayer({ url }: { url: string }) {
  const player = useVideoPlayer(url, (p) => {
    p.loop = true;
    p.play();
  });
  return <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls />;
}

/** Their latest reel: a poster until you tap play. */
export function ReelTile({ creator, enabled, corner }: { creator: Creator; enabled: boolean; corner?: ReactNode }) {
  const [playing, setPlaying] = useState(false);
  if (!creator.reel) return null;
  const poster = creator.photos?.[1] ?? coverPhoto(creator);
  const show = playing && enabled;
  return (
    <View style={{ borderRadius: radius.lg, overflow: 'hidden', aspectRatio: 4 / 5, backgroundColor: colors.surfaceAlt }}>
      {show ? (
        <ReelPlayer url={creator.reel.url} />
      ) : (
        <Pressable accessibilityRole="button" accessibilityLabel="Play reel" disabled={!enabled} onPress={() => setPlaying(true)} style={StyleSheet.absoluteFill}>
          {poster && <Photo uri={poster} style={StyleSheet.absoluteFill} />}
          <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.35)', alignItems: 'center', justifyContent: 'center' }]}>
            <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: 'rgba(255,255,255,0.92)', alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="play" size={28} color={colors.bg} />
            </View>
          </View>
          <View style={{ position: 'absolute', left: space.lg, bottom: space.lg }}>
            <Text variant="heading">Latest reel</Text>
            <Text variant="caption" color={colors.inkMuted}>
              {creator.reel.title}
            </Text>
          </View>
        </Pressable>
      )}
      {corner && !show && <View style={{ position: 'absolute', right: space.md, bottom: space.md }}>{corner}</View>}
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
