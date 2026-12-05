import type { AuthenticatedUser } from '../types'
import type { ObjectRemote } from '../hooks/useStoredObject'
import { DEFAULT_PROFILE } from '../features/profile/profile'
import type { LocalProfile } from '../features/profile/profile'
import { apiRequest, apiUpload } from './http'

const toProfile = (u: AuthenticatedUser): LocalProfile => ({
  ...DEFAULT_PROFILE,
  displayName: u.name,
  nickname: u.nickname ?? '',
  avatarColor: u.avatarColor ?? DEFAULT_PROFILE.avatarColor,
  avatarUrl: u.avatarUrl ?? null,
})

export const profileRemote: ObjectRemote<LocalProfile> = {
  load: async (token) => toProfile(await apiRequest<AuthenticatedUser>('/api/users/me', { token })),
  save: async (token, p) =>
    toProfile(
      await apiRequest<AuthenticatedUser>('/api/users/me/profile', {
        method: 'PUT',
        token,
        body: { name: p.displayName, nickname: p.nickname || null, avatarColor: p.avatarColor },
      }),
    ),
}

/** Envia a foto já reduzida (JPEG) e devolve o perfil atualizado. */
export async function uploadAvatar(token: string, fileUri: string): Promise<LocalProfile> {
  const form = new FormData()
  form.append('file', { uri: fileUri, name: 'avatar.jpg', type: 'image/jpeg' } as unknown as Blob)
  return toProfile(await apiUpload<AuthenticatedUser>('/api/users/me/avatar', form, token))
}

export async function removeAvatar(token: string): Promise<LocalProfile> {
  return toProfile(await apiRequest<AuthenticatedUser>('/api/users/me/avatar', { method: 'DELETE', token }))
}
