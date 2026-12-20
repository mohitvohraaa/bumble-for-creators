/**
 * Pick photos from the phone and upload them. Each one is made smaller and
 * saved again as a JPEG first, which also drops where and when it was taken.
 */
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { launchImageLibraryAsync, type ImagePickerAsset } from 'expo-image-picker';

import { request } from './client';

const MAX_WIDTH = 1080;

/** Empty when they cancel. */
export async function pickPhotos(max: number): Promise<ImagePickerAsset[]> {
  const res = await launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: max > 1, selectionLimit: max, orderedSelection: true });
  return res.canceled ? [] : res.assets.slice(0, max); // web ignores the limit
}

/** Returns the path to put in the profile's `photos`. */
export async function uploadPhoto({ uri, width }: ImagePickerAsset): Promise<string> {
  const picture = ImageManipulator.manipulate(uri);
  if (width > MAX_WIDTH) picture.resize({ width: MAX_WIDTH });
  const { base64 } = await (await picture.renderAsync()).saveAsync({ format: SaveFormat.JPEG, compress: 0.75, base64: true });
  // The web version hands back a data: address, phones hand back the plain text.
  const jpeg = base64!.replace(/^data:[^,]*,/, '');
  return (await request<{ photo: string }>('POST', '/v1/me/photos', { jpeg })).photo;
}
