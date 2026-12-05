import * as ImagePicker from 'expo-image-picker'
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator'
import { AVATAR_MAX_SIDE, avatarTargetSize, permissionDeniedMessage } from '../features/profile/avatarPhoto'
import type { PhotoSource } from '../features/profile/avatarPhoto'

export type PickResult = { kind: 'photo'; uri: string } | { kind: 'cancelled' } | { kind: 'denied'; message: string }

/** Pede a permissão, abre a câmera ou a galeria e devolve uma foto quadrada de até 512 px (JPEG). */
export async function pickAvatar(source: PhotoSource): Promise<PickResult> {
  const permission =
    source === 'camera' ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync()
  if (!permission.granted) return { kind: 'denied', message: permissionDeniedMessage(source) }

  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.9 }
  const picked = source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options)
  const asset = picked.canceled ? null : picked.assets[0]
  if (!asset) return { kind: 'cancelled' }

  const target = avatarTargetSize(asset.width, asset.height)
  const context = ImageManipulator.manipulate(asset.uri)
  if (Math.max(asset.width, asset.height) > AVATAR_MAX_SIDE) context.resize({ width: target.width, height: target.height })
  const image = await context.renderAsync()
  const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.8 })
  return { kind: 'photo', uri: saved.uri }
}
