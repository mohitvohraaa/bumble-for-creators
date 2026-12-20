/**
 * Six photo slots, the first one big: it is the cover of your card. Tap an
 * empty slot to add photos, a full one to move it to the front or remove it.
 * Used in onboarding and on the Profile tab.
 */
import { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { errorMessage } from '@/api/messages';
import { pickPhotos, uploadPhoto } from '@/api/photos';
import { Button, colors, Icon, Photo, PhotoFade, PressableScale, radius, Sheet, Text } from '@/ui';

export const MAX_PHOTOS = 6;
/** Enough for one of you and one of your work. */
export const MIN_PHOTOS = 2;
const GAP = 10;

export function PhotoGrid({ photos, onChange }: { photos: string[]; onChange: (photos: string[]) => void }) {
  const [width, setWidth] = useState(0);
  const [uploading, setUploading] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const unit = (width - GAP * 2) / 3;

  const add = async () => {
    setError(null);
    let done = photos;
    try {
      const picked = await pickPhotos(MAX_PHOTOS - photos.length);
      setUploading(picked.length);
      for (const asset of picked) done = [...done, await uploadPhoto(asset)];
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setUploading(0);
      // Once, at the end: saving the list makes the server delete uploads that aren't in it yet.
      if (done !== photos) onChange(done);
    }
  };

  const slot = (i: number) => {
    const photo = photos[i];
    const big = i === 0;
    const loading = i >= photos.length && i < photos.length + uploading;
    const size = { width: big ? unit * 2 + GAP : unit, height: big ? unit * 2.3 + GAP : unit * 1.15, borderRadius: radius.md + 2 };
    if (photo) {
      return (
        <PressableScale key={photo} accessibilityRole="button" accessibilityLabel={`Photo ${i + 1}, change`} disabled={uploading > 0} onPress={() => setOpen(photo)} style={[size, { overflow: 'hidden' }]}>
          <Photo source={photo} style={{ width: '100%', height: '100%' }} />
          {big && (
            <>
              <PhotoFade height="35%" />
              <Text variant="bodyStrong" color={colors.onPhoto} style={{ position: 'absolute', left: 14, bottom: 10 }}>
                Main photo
              </Text>
            </>
          )}
        </PressableScale>
      );
    }
    return (
      <PressableScale key={i} accessibilityRole="button" accessibilityLabel="Add a photo" disabled={uploading > 0} onPress={add} style={[size, { backgroundColor: colors.soft, borderWidth: 2, borderColor: colors.line, alignItems: 'center', justifyContent: 'center', gap: 6 }]}>
        {loading ? <ActivityIndicator color={colors.accent} /> : <Icon name="plus" size={big ? 34 : 24} color={colors.accent} />}
        {big && !loading && <Text variant="bodyStrong">Your face</Text>}
      </PressableScale>
    );
  };

  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ gap: GAP }}>
      {width > 0 && (
        <>
          <View style={{ flexDirection: 'row', gap: GAP }}>
            {slot(0)}
            <View style={{ gap: GAP }}>{[slot(1), slot(2)]}</View>
          </View>
          <View style={{ flexDirection: 'row', gap: GAP }}>{[slot(3), slot(4), slot(5)]}</View>
        </>
      )}
      {error && (
        <Text color={colors.danger} accessibilityLiveRegion="polite">
          {error}
        </Text>
      )}
      <Sheet visible={open !== null} onClose={() => setOpen(null)} title="This photo">
        {open !== photos[0] && (
          <Button
            label="Make it the main photo"
            onPress={() => {
              onChange([open!, ...photos.filter((p) => p !== open)]);
              setOpen(null);
            }}
          />
        )}
        <Button
          label="Remove"
          icon="trash"
          variant="tint"
          onPress={() => {
            onChange(photos.filter((p) => p !== open));
            setOpen(null);
          }}
        />
      </Sheet>
    </View>
  );
}
