import { useCallback, useMemo, useState } from 'react'
import { useFocusEffect } from '@react-navigation/native'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../context/AuthContext'
import { errorMessage } from '../services/http'
import { readJson, writeJson } from '../services/storage'

export interface CollectionRemote<T> {
  list: (token: string) => Promise<T[]>
  create: (token: string, item: T) => Promise<T>
  update?: (token: string, item: T) => Promise<T>
  remove?: (token: string, id: string) => Promise<void>
}

export interface CollectionSource<T> {
  name: string
  remote?: CollectionRemote<T>
}

interface Snapshot<T> {
  items: T[]
  offline: string | null
}

/** Lista por usuário no cache do React Query: criar ou editar em uma tela aparece nas outras sem remontar. */
export function useCollection<T extends { id: string }>(source: string | CollectionSource<T>) {
  const { name, remote } = typeof source === 'string' ? { name: source, remote: undefined } : source
  const { user, accessToken } = useAuth()
  const userId = user?.id ?? 'anon'
  const api = remote && accessToken ? { remote, token: accessToken } : null
  const queryClient = useQueryClient()
  const hasApi = Boolean(api)
  const key = useMemo(() => ['collection', userId, name, hasApi] as const, [userId, name, hasApi])
  const [mutationError, setMutationError] = useState<string | null>(null)
  const [dismissed, setDismissed] = useState(false)

  const query = useQuery<Snapshot<T>>({
    queryKey: key,
    queryFn: async () => {
      const cached = await readJson<T[]>(userId, name, [])
      if (!api) return { items: cached, offline: null }
      try {
        const fresh = await api.remote.list(api.token)
        await writeJson(userId, name, fresh)
        return { items: fresh, offline: null }
      } catch (e) {
        return { items: cached, offline: errorMessage(e, 'Sem conexão. Mostrando os últimos dados salvos.') }
      }
    },
  })

  const current = useCallback(() => queryClient.getQueryData<Snapshot<T>>(key)?.items ?? [], [queryClient, key])

  const persist = useCallback(
    async (next: T[]) => {
      queryClient.setQueryData<Snapshot<T>>(key, { items: next, offline: null })
      await writeJson(userId, name, next)
    },
    [queryClient, key, userId, name],
  )

  const { refetch, isFetched } = query
  const reload = useCallback(async () => {
    setDismissed(false)
    await refetch()
  }, [refetch])

  useFocusEffect(
    useCallback(() => {
      if (isFetched) void reload()
    }, [isFetched, reload]),
  )

  const run = useCallback(
    async <R,>(call: (() => Promise<R>) | null, fallback: R, apply: (result: R) => T[]): Promise<R | null> => {
      try {
        const result = call ? await call() : fallback
        await persist(apply(result))
        setMutationError(null)
        return result
      } catch (e) {
        setMutationError(errorMessage(e))
        return null
      }
    },
    [persist],
  )

  const add = (item: T) => run(api && (() => api.remote.create(api.token, item)), item, (saved) => [saved, ...current()])

  const upsert = (item: T) => {
    const exists = current().some((x) => x.id === item.id)
    const save = exists && api?.remote.update ? api.remote.update : api?.remote.create
    return run(api && save ? () => save(api.token, item) : null, item, (saved) =>
      exists ? current().map((x) => (x.id === item.id ? saved : x)) : [saved, ...current()],
    )
  }

  const remove = async (id: string) => {
    const removeRemote = api?.remote.remove
    const ok = await run(api && removeRemote ? () => removeRemote(api.token, id) : null, undefined, () =>
      current().filter((x) => x.id !== id),
    )
    return ok !== null
  }

  const mutate = (remoteCall: (token: string) => Promise<T>, local: T) =>
    run(api ? () => remoteCall(api.token) : null, local, (saved) => current().map((x) => (x.id === saved.id ? saved : x)))

  return {
    items: query.data?.items ?? [],
    loading: query.isPending,
    error: mutationError ?? (dismissed ? null : (query.data?.offline ?? null)),
    clearError: () => {
      setMutationError(null)
      setDismissed(true)
    },
    reload,
    add,
    upsert,
    remove,
    mutate,
    replaceAll: persist,
  }
}
