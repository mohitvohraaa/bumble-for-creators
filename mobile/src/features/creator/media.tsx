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
import { PROMPTS } from '@/domain/taxonomy';
import type { Match } from '@/matching/score';
import { colors, Icon, Photo, PhotoFade, radius, space, Text, VerifiedBadge } from '@/ui';

import { firstName, roleLine, whereLine } from './format';

/** The first photo, or nothing if the creator hasn't added one. */
export function coverPhoto(creator: Pick<Creator, 'photos'>): string | undefined {
  return creator.photos?.[0];
}

/**
 * The first thing you see of someone: one photo, a name, and one sentence to
 * react to. Everything else is further down the profile. `bottom` leaves room
 * for the buttons that float over the photo.
 */
export function PhotoHero({ creator, match, height, bottom, style }: { creator: Creator; match?: Match; height: number; bottom: number; style?: { borderRadius: number } }) {
  const uri = coverPhoto(creator);
  const [prompt] = creator.prompts;
  return (
    <View style={[{ height, backgroundColor: colors.accent, overflow: 'hidden' }, style]}>
      {uri ? (
        <Photo source={uri} style={StyleSheet.absoluteFill} />
      ) : (
        <Text variant="poster" color={colors.pop} style={{ fontSize: 160, lineHeight: 200, textAlign: 'center', marginTop: height * 0.14 }}>
          {creator.name[0]?.toUpperCase()}
        </Text>
      )}
      <PhotoFade height="62%" />
      <View style={{ position: 'absolute', left: 20, right: 20, bottom }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <Text variant="poster" color={colors.onPhoto} numberOfLines={1} style={{ flexShrink: 1 }}>
            {firstName(creator.name)}
          </Text>
          {creator.verificationTier >= 2 && <VerifiedBadge size={29} />}
        </View>
        <Text color={colors.onPhoto} style={{ fontSize: 19, lineHeight: 25 }}>
          {roleLine(creator)} {whereLine(creator, match)}
        </Text>
        {prompt && (
          <View style={{ backgroundColor: colors.bg, borderRadius: 22, borderBottomLeftRadius: 6, paddingHorizontal: 17, paddingVertical: 12, marginTop: 14 }}>
            <Text variant="caption" color={colors.inkMuted}>
              {PROMPTS[prompt.promptId].label}
            </Text>
            <Text variant="bodyStrong" style={{ fontSize: 19, lineHeight: 24 }}>
              {prompt.answer}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

/** One of the extra photos further down a profile, with an optional heart. */
export function PhotoBlock({ uri, corner }: { uri: string; corner?: ReactNode }) {
  return (
    <View style={{ borderRadius: radius.lg, overflow: 'hidden', aspectRatio: 4 / 5 }}>
      <Photo source={uri} style={StyleSheet.absoluteFill} />
      {corner && <View style={{ position: 'absolute', right: 14, bottom: 14 }}>{corner}</View>}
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
    <View style={{ borderRadius: radius.lg, overflow: 'hidden', aspectRatio: 4 / 5, backgroundColor: colors.ink }}>
      {show ? (
        <ReelPlayer url={creator.reel.url} />
      ) : (
        <Pressable accessibilityRole="button" accessibilityLabel="Play reel" disabled={!enabled} onPress={() => setPlaying(true)} style={StyleSheet.absoluteFill}>
          {poster && <Photo source={poster} style={StyleSheet.absoluteFill} />}
          <PhotoFade height="50%" />
          <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
            <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="play" size={30} color={colors.accent} filled />
            </View>
          </View>
          <View style={{ position: 'absolute', left: 18, bottom: 16, right: 80 }}>
            <Text variant="heading" color={colors.onPhoto}>
              {creator.reel.title}
            </Text>
          </View>
        </Pressable>
      )}
      {corner && !show && <View style={{ position: 'absolute', right: 14, bottom: 14 }}>{corner}</View>}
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
      <View style={{ width: 50, height: 50, borderRadius: 25, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={status.playing ? 'pause' : 'play'} color={colors.onAccent} filled />
      </View>
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 3, overflow: 'hidden' }}>
        {Array.from({ length: 28 }, (_, i) => (
          <View key={i} style={{ width: 4, borderRadius: 2, height: 8 + ((i * 7) % 22), backgroundColor: colors.accent, opacity: 0.45 }} />
        ))}
      </View>
      <Text color={colors.inkMuted}>0:{String(Math.round(seconds)).padStart(2, '0')}</Text>
    </Pressable>
  );
}
