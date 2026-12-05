import { useCallback, useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../context/AuthContext'
import { errorMessage } from '../services/http'
import { readJson, writeJson } from '../services/storage'

export interface ObjectRemote<T> {
  load: (token: string) => Promise<T>
  save: (token: string, value: T) => Promise<T>
}

interface Snapshot<T> {
  value: T
  /** Mensagem quando o servidor falhou e o valor veio do cache do aparelho. */
  offline: string | null
}

/**
 * Objeto único por usuário (perfil, preferências), guardado no cache do React Query.
 * Todas as telas que usam o mesmo `name` compartilham a mesma cópia: editar em uma atualiza as outras.
 */
export function useStoredObject<T>(name: string, initial: T, remote?: ObjectRemote<T>) {
  const { user, accessToken } = useAuth()
  const userId = user?.id ?? 'anon'
  const queryClient = useQueryClient()
  const synced = Boolean(remote && accessToken)
  const key = useMemo(() => ['object', userId, name, synced] as const, [userId, name, synced])
  const [mutationError, setMutationError] = useState<string | null>(null)
  const [dismissed, setDismissed] = useState(false)

  const query = useQuery<Snapshot<T>>({
    queryKey: key,
    queryFn: async () => {
      const cached = await readJson<T>(userId, name, initial)
      if (!remote || !accessToken) return { value: cached, offline: null }
      try {
        const fresh = await remote.load(accessToken)
        await writeJson(userId, name, fresh)
        return { value: fresh, offline: null }
      } catch (e) {
        return { value: cached, offline: errorMessage(e, 'Sem conexão. Mostrando os últimos dados salvos.') }
      }
    },
  })

  const update = useCallback(
    async (next: T): Promise<boolean> => {
      const previous = queryClient.getQueryData<Snapshot<T>>(key)
      queryClient.setQueryData<Snapshot<T>>(key, { value: next, offline: null })
      try {
        const saved = remote && accessToken ? await remote.save(accessToken, next) : next
        queryClient.setQueryData<Snapshot<T>>(key, { value: saved, offline: null })
        await writeJson(userId, name, saved)
        setMutationError(null)
        return true
      } catch (e) {
        if (previous) queryClient.setQueryData<Snapshot<T>>(key, previous)
        setMutationError(errorMessage(e))
        return false
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [queryClient, key, userId, name, accessToken],
  )

  /** Troca o valor no cache e no aparelho sem chamar o servidor (ex.: resposta de um upload). */
  const replace = useCallback(
    async (next: T) => {
      queryClient.setQueryData<Snapshot<T>>(key, { value: next, offline: null })
      await writeJson(userId, name, next)
    },
    [queryClient, key, userId, name],
  )

  return {
    value: query.data?.value ?? initial,
    update,
    replace,
    loaded: !query.isPending,
    error: mutationError ?? (dismissed ? null : (query.data?.offline ?? null)),
    clearError: () => {
      setMutationError(null)
      setDismissed(true)
    },
  }
}
