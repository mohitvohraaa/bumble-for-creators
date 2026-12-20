/**
 * Selfie verification step (Hinge / Bumble style).
 *
 * Today this only takes the photo and marks it "pending". The real check
 * (a liveness test and a face match against profile media) needs the
 * backend and a verification vendor; see the README.
 */
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRef, useState } from 'react';
import { Image, View } from 'react-native';

import { Button, colors, space, Text } from '@/ui';

const SIZE = 240;

export function SelfieCapture({ value, onChange }: { value?: { uri: string }; onChange: (selfie: { uri: string } | undefined) => void }) {
  const [permission, requestPermission] = useCameraPermissions();
  const camera = useRef<CameraView>(null);
  const [busy, setBusy] = useState(false);

  const take = async () => {
    if (!camera.current) return;
    setBusy(true);
    try {
      const photo = await camera.current.takePictureAsync({ quality: 0.5 });
      if (photo?.uri) onChange({ uri: photo.uri });
    } finally {
      setBusy(false);
    }
  };

  const circle = { width: SIZE, height: SIZE, borderRadius: SIZE / 2, overflow: 'hidden' as const, borderWidth: 3, borderColor: colors.accent, backgroundColor: colors.soft };

  if (value) {
    return (
      <View style={{ alignItems: 'center', gap: space.lg }}>
        <View style={circle}>
          <Image source={{ uri: value.uri }} style={{ width: '100%', height: '100%' }} />
        </View>
        <Text color={colors.inkMuted}>Taken. We’ll check it soon.</Text>
        <Button label="Retake" variant="tint" icon="refresh" onPress={() => onChange(undefined)} />
      </View>
    );
  }

  if (!permission?.granted) {
    return (
      <View style={{ alignItems: 'center', gap: space.lg }}>
        <View style={[circle, { alignItems: 'center', justifyContent: 'center', borderStyle: 'dashed' }]}>
          <Text color={colors.inkMuted}>Camera is off</Text>
        </View>
        <Button label="Turn on camera" icon="camera" onPress={requestPermission} />
        {permission && !permission.canAskAgain && (
          <Text color={colors.inkMuted} style={{ textAlign: 'center' }}>
            Camera access was denied. Allow it in Settings, or skip for now.
          </Text>
        )}
      </View>
    );
  }

  return (
    <View style={{ alignItems: 'center', gap: space.lg }}>
      <View style={circle}>
        <CameraView ref={camera} facing="front" mirror style={{ flex: 1 }} />
      </View>
      <Text color={colors.inkMuted} style={{ textAlign: 'center' }}>
        Face the camera, in good light, nothing covering your face.
      </Text>
      <Button label={busy ? 'Taking…' : 'Take selfie'} icon="camera" disabled={busy} onPress={take} />
    </View>
  );
}
