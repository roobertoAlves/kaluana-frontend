import type { Appointment, Dependent, PatientPage, PatientSummary } from '../types/domain'
import type { LinkedUser } from '../types'
import { apiRequest } from './http'

export const listPatients = (token: string, page = 0, size = 50) =>
  apiRequest<PatientPage>(`/api/professional/patients?page=${page}&size=${size}`, { token })

export const patientSummary = (token: string, patientId: string, from: string, to: string) =>
  apiRequest<PatientSummary>(`/api/professional/patients/${patientId}/summary?from=${from}&to=${to}`, { token })

export const linkByCode = (token: string, code: string) =>
  apiRequest<LinkedUser>('/api/pairing/link-by-code', { method: 'POST', token, body: { code: code.trim() } })

export const linkedAppointments = (token: string, primaryUserId: string) =>
  apiRequest<Appointment[]>(`/api/appointments/linked/${primaryUserId}`, { token })

export const listDependents = (token: string) => apiRequest<Dependent[]>('/api/responsible/dependents', { token })
