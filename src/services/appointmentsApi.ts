import type { Appointment, AppointmentItem, Task } from '../types/domain'
import type { CollectionSource } from '../hooks/useCollection'
import { apiRequest } from './http'

const toBody = (a: Appointment) => ({
  title: a.title.trim(),
  professionalName: a.professionalName?.trim() || null,
  location: a.location?.trim() || null,
  scheduledAt: a.scheduledAt,
})

/** A lista do servidor traz só as contagens; os itens vêm na consulta aberta. */
const withItems = (a: Appointment): Appointment => ({ ...a, items: a.items ?? [] })

export const appointmentsSource: CollectionSource<Appointment> = {
  name: 'appointments',
  remote: {
    list: async (token) => (await apiRequest<Appointment[]>('/api/appointments', { token })).map(withItems),
    create: async (token, a) => withItems(await apiRequest<Appointment>('/api/appointments', { method: 'POST', token, body: toBody(a) })),
    update: async (token, a) => withItems(await apiRequest<Appointment>(`/api/appointments/${a.id}`, { method: 'PUT', token, body: toBody(a) })),
    remove: (token, id) => apiRequest<void>(`/api/appointments/${id}`, { method: 'DELETE', token }),
  },
}

export const getAppointment = (token: string, id: string) => apiRequest<Appointment>(`/api/appointments/${id}`, { token })

export const addItem = (token: string, id: string, text: string) =>
  apiRequest<AppointmentItem>(`/api/appointments/${id}/items`, { method: 'POST', token, body: { text: text.trim(), done: false } })

export const setItemDone = (token: string, id: string, item: AppointmentItem, done: boolean) =>
  apiRequest<AppointmentItem>(`/api/appointments/${id}/items/${item.id}`, { method: 'PUT', token, body: { text: item.text, done } })

export const removeItem = (token: string, id: string, itemId: string) =>
  apiRequest<void>(`/api/appointments/${id}/items/${itemId}`, { method: 'DELETE', token })

export const createAgreements = (token: string, id: string, agreements: { text: string; dueDate?: string | null }[]) =>
  apiRequest<Task[]>(`/api/appointments/${id}/agreements`, { method: 'POST', token, body: { agreements } })

export const shareAgenda = (token: string, id: string, text: string) =>
  apiRequest<Appointment>(`/api/appointments/${id}/agenda`, { method: 'PUT', token, body: { text } })
