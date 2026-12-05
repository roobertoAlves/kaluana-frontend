/** Lado máximo da foto enviada. O servidor aceita até 4096 px e 2 MB; reduzir aqui poupa dados móveis. */
export const AVATAR_MAX_SIDE = 512

export interface Size {
  width: number
  height: number
}

/** Tamanho final: o maior lado vira 512 px, sem ampliar fotos menores e sem distorcer. */
export function avatarTargetSize(width: number, height: number): Size {
  const longest = Math.max(width, height)
  if (longest <= AVATAR_MAX_SIDE || width <= 0 || height <= 0) return { width, height }
  const scale = AVATAR_MAX_SIDE / longest
  return { width: Math.round(width * scale), height: Math.round(height * scale) }
}

export type PhotoSource = 'camera' | 'library'

export function permissionDeniedMessage(source: PhotoSource): string {
  return source === 'camera'
    ? 'Sem acesso à câmera. Libere a câmera para o Kaluanã nas configurações do aparelho ou escolha uma foto da galeria.'
    : 'Sem acesso às fotos. Libere as fotos para o Kaluanã nas configurações do aparelho ou tire uma foto com a câmera.'
}

/** Endereço completo da foto a partir do caminho relativo devolvido pela API. */
export function avatarSourceUrl(baseUrl: string, avatarUrl: string | null | undefined): string | null {
  if (!avatarUrl) return null
  return `${baseUrl.replace(/\/+$/, '')}${avatarUrl.startsWith('/') ? '' : '/'}${avatarUrl}`
}
