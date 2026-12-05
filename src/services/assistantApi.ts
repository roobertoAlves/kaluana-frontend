import { apiRequest } from './http'
import type { AssistantParsedTask } from '../features/tasks/assistantParse'

export interface AssistantStatus {
  /** O servidor tem um provedor configurado. */
  enabled: boolean
  model: string | null
  /** A pessoa deu o consentimento para usar a IA. */
  consented: boolean
}

export function fetchAssistantStatus(token: string) {
  return apiRequest<AssistantStatus>('/api/assistant/status', { token })
}

export function suggestSteps(token: string, taskId: string) {
  return apiRequest<{ steps: string[] }>(`/api/assistant/tasks/${taskId}/steps`, { method: 'POST', token })
}

export function rankGuideOptions(token: string, question: string, options: string[], energyLevel?: number | null) {
  return apiRequest<{ order: number[] }>('/api/assistant/guide/rank', { method: 'POST', token, body: { question, options, energyLevel: energyLevel ?? null } })
}

export function parseTaskPhrase(token: string, phrase: string, today: string) {
  return apiRequest<AssistantParsedTask>('/api/assistant/tasks/parse', { method: 'POST', token, body: { phrase, today } })
}

export const giveAiConsent = (token: string) => apiRequest<void>('/api/assistant/consent', { method: 'POST', token })
export const revokeAiConsent = (token: string) => apiRequest<void>('/api/assistant/consent', { method: 'DELETE', token })

/** O guia roda no aparelho; o servidor só precisa de um identificador para a chamada. */
export function newSessionId(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.floor(Math.random() * 16)
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16)
  })
}

export function guideSupport(token: string, sessionId: string, body: { question: string; options: string[]; text?: string; energyLevel?: number | null }) {
  return apiRequest<{ message: string; order: number[] }>(`/api/assistant/guide/${sessionId}/support`, { method: 'POST', token, body })
}

export function taskChecklist(token: string, taskId: string) {
  return apiRequest<{ steps: string[] }>(`/api/assistant/tasks/${taskId}/checklist`, { method: 'POST', token })
}

export function appointmentAgenda(token: string, appointmentId: string, includeWeekFacts: boolean) {
  return apiRequest<{ topics: string[]; text: string }>(`/api/assistant/appointments/${appointmentId}/agenda`, { method: 'POST', token, body: { includeWeekFacts } })
}

export type SuggestionType = 'AGENDA_REVIEW' | 'BRING_ITEMS' | 'BREAK_TASK'
export interface AgentSuggestion {
  id: string
  type: SuggestionType
  refId: string | null
  message: string
}
export interface AcceptedSuggestion {
  id: string
  type: SuggestionType
  refId: string | null
  action: 'OPEN_AGENDA' | 'OPEN_APPOINTMENT' | 'OPEN_CHECKLIST'
}

export const listSuggestions = (token: string) => apiRequest<AgentSuggestion[]>('/api/assistant/suggestions', { token })
export const acceptSuggestion = (token: string, id: string) => apiRequest<AcceptedSuggestion>(`/api/assistant/suggestions/${id}/accept`, { method: 'POST', token })
export const dismissSuggestion = (token: string, id: string) => apiRequest<void>(`/api/assistant/suggestions/${id}/dismiss`, { method: 'POST', token })
