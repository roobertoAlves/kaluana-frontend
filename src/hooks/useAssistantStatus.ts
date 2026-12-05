import { useQuery } from '@tanstack/react-query'
import { useAuth } from '../context/AuthContext'
import { fetchAssistantStatus } from '../services/assistantApi'

export interface AssistantAvailability {
  /** Pode chamar a IA: o servidor tem provedor e a pessoa consentiu. */
  enabled: boolean
  serverEnabled: boolean
  consented: boolean
  model: string | null
}

const OFF: AssistantAvailability = { enabled: false, serverEnabled: false, consented: false, model: null }

export const assistantStatusKey = (userId: string | undefined) => ['assistant-status', userId] as const

export function useAssistantStatus(): AssistantAvailability {
  const { user, accessToken } = useAuth()
  const { data } = useQuery({
    queryKey: assistantStatusKey(user?.id),
    queryFn: () => fetchAssistantStatus(accessToken ?? ''),
    enabled: Boolean(accessToken),
    retry: false,
  })
  if (!accessToken || !data) return OFF
  return { enabled: data.enabled && data.consented, serverEnabled: data.enabled, consented: data.consented, model: data.model }
}
