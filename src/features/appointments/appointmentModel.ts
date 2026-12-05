import type { Appointment } from '../../types/domain.ts'
import { dayLabel, formatDay } from '../time/timeValues.ts'

export const REMINDER_LEAD_MINUTES = 60
export const MAX_ITEM_LENGTH = 200

const pad = (n: number) => String(n).padStart(2, '0')

/** Data e hora locais → ISO 8601 com o fuso do aparelho (o backend recebe OffsetDateTime). */
export function toIso(day: string, hhmm: string): string {
  const [y, m, d] = day.split('-').map(Number)
  const [h, min] = hhmm.split(':').map(Number)
  const date = new Date(y, m - 1, d, h, min, 0, 0)
  const offset = -date.getTimezoneOffset()
  const sign = offset >= 0 ? '+' : '-'
  const abs = Math.abs(offset)
  return `${y}-${pad(m)}-${pad(d)}T${pad(h)}:${pad(min)}:00${sign}${pad(Math.floor(abs / 60))}:${pad(abs % 60)}`
}

export function dayOf(iso: string): string {
  return formatDay(new Date(iso))
}

export function timeOf(iso: string): string {
  const d = new Date(iso)
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function whenLabel(iso: string, now: Date = new Date()): string {
  return `${dayLabel(dayOf(iso), now)} às ${timeOf(iso)}`
}

export function isUpcoming(a: Appointment, now: Date = new Date()): boolean {
  return new Date(a.scheduledAt).getTime() >= now.getTime()
}

/** Próximas primeiro (da mais perto para a mais longe); passadas depois (da mais recente para a mais antiga). */
export function sortAgenda(list: Appointment[], now: Date = new Date()): Appointment[] {
  const t = (a: Appointment) => new Date(a.scheduledAt).getTime()
  const upcoming = list.filter((a) => isUpcoming(a, now)).sort((a, b) => t(a) - t(b))
  const past = list.filter((a) => !isUpcoming(a, now)).sort((a, b) => t(b) - t(a))
  return [...upcoming, ...past]
}

export function nextAppointment(list: Appointment[], now: Date = new Date()): Appointment | null {
  return sortAgenda(list, now).find((a) => isUpcoming(a, now)) ?? null
}

/** Quando o aviso local dispara; null se a hora do aviso já passou. */
export function alertTime(a: Appointment, now: Date = new Date()): Date | null {
  const at = new Date(new Date(a.scheduledAt).getTime() - REMINDER_LEAD_MINUTES * 60_000)
  return at.getTime() > now.getTime() ? at : null
}

export function itemsSummary(a: Appointment): string {
  if (a.itemsTotal === 0) return 'Nada anotado para levar'
  return `${a.itemsDone} de ${a.itemsTotal} itens prontos`
}
