export interface LocalProfile {
  nickname: string
  displayName: string
  avatarColor: string
  avatarUrl: string | null
  language: 'pt-BR'
  theme: 'light'
}

export const AVATAR_COLORS = ['#E9782D', '#3E7BCE', '#7DAA84', '#F2C94C', '#1F3556'] as const

export const DEFAULT_PROFILE: LocalProfile = {
  nickname: '',
  displayName: '',
  avatarColor: AVATAR_COLORS[0],
  avatarUrl: null,
  language: 'pt-BR',
  theme: 'light',
}
