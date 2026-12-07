/**
 * Record a short voice prompt (Hinge-style), up to 30 seconds.
 * The file stays on the phone for now; uploading comes with the backend.
 */
import { RecordingPresets, requestRecordingPermissionsAsync, setAudioModeAsync, useAudioRecorder, useAudioRecorderState } from 'expo-audio';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { VoicePlayer } from '@/features/creator/media';
import { Button, colors, Icon, radius, space, Text } from '@/ui';

const MAX_SECONDS = 30;

export type VoiceClip = { uri: string; seconds: number };

export function VoiceRecorder({ value, onChange }: { value?: VoiceClip; onChange: (clip: VoiceClip | undefined) => void }) {
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const status = useAudioRecorderState(recorder, 200);
  const [error, setError] = useState<string | null>(null);
  const seconds = Math.floor(status.durationMillis / 1000);

  const start = async () => {
    setError(null);
    const permission = await requestRecordingPermissionsAsync();
    if (!permission.granted) {
      setError('Microphone access is off. Allow it in Settings, or skip this step.');
      return;
    }
    await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
    await recorder.prepareToRecordAsync();
    recorder.record();
  };

  const stop = async () => {
    const duration = recorder.getStatus().durationMillis;
    await recorder.stop();
    await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
    if (recorder.uri) onChange({ uri: recorder.uri, seconds: Math.max(1, Math.round(duration / 1000)) });
  };

  // Stop automatically at the time limit.
  useEffect(() => {
    if (status.isRecording && seconds >= MAX_SECONDS) stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status.isRecording, seconds]);

  if (value && !status.isRecording) {
    return (
      <View style={{ gap: space.md }}>
        <View style={{ backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.lg, borderWidth: 1, borderColor: colors.line }}>
          <VoicePlayer uri={value.uri} seconds={value.seconds} />
        </View>
        <Button label="Record again" variant="secondary" icon="refresh" onPress={() => onChange(undefined)} />
      </View>
    );
  }

  return (
    <View style={{ alignItems: 'center', gap: space.lg, paddingVertical: space.xl }}>
      <View
        style={{
          width: 120,
          height: 120,
          borderRadius: 60,
          backgroundColor: status.isRecording ? colors.passSoft : colors.accentSoft,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        <Icon name="mic" size={48} color={status.isRecording ? colors.pass : colors.accent} />
      </View>
      <Text variant="title">
        0:{String(seconds).padStart(2, '0')} <Text color={colors.inkSubtle}>/ 0:{MAX_SECONDS}</Text>
      </Text>
      {status.isRecording ? <Button label="Stop" icon="stop" onPress={stop} /> : <Button label="Start recording" icon="mic" onPress={start} />}
      {error && (
        <Text variant="caption" color={colors.pass} style={{ textAlign: 'center' }}>
          {error}
        </Text>
      )}
    </View>
  );
}
