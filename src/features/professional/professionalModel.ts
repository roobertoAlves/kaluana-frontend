import type { Dependent, PatientItem, PatientSummary, Profession } from '../../types/domain.ts'
import { formatDay } from '../time/timeValues.ts'

export const PROFESSIONS: { value: Profession; label: string }[] = [
  { value: 'PSICOLOGO', label: 'Psicólogo(a)' },
  { value: 'PSIQUIATRA', label: 'Psiquiatra' },
  { value: 'OUTRO', label: 'Outro' },
]

const UFS = new Set('AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' '))

export const SUMMARY_DISCLAIMER =
  'Resumo informativo de registros feitos pela própria pessoa. Não é diagnóstico, não indica prognóstico nem recomendação de tratamento.'

export interface ProfessionalForm {
  name: string
  email: string
  password: string
  councilNumber: string
  councilUf: string
}

export function validateProfessional(f: ProfessionalForm): string | null {
  if (f.name.trim().length < 2) return 'Informe seu nome.'
  if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) return 'Informe um e-mail válido.'
  if (f.password.length < 8) return 'A senha precisa ter pelo menos 8 caracteres.'
  if (!/^[0-9A-Za-z./-]{1,20}$/.test(f.councilNumber.trim())) return 'Informe o número do conselho (letras, números, ponto, barra ou hífen).'
  if (!UFS.has(f.councilUf.trim().toUpperCase())) return 'Informe uma UF válida, por exemplo SP.'
  return null
}

/** Período terminado hoje, com `days` dias contando o de hoje. */
export function periodRange(days: number, now: Date = new Date()): { from: string; to: string } {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (days - 1))
  return { from: formatDay(start), to: formatDay(now) }
}

/** Alertas só com fatos. Sem interpretação, sem classificação de risco. */
export function patientFacts(p: PatientItem, now: Date = new Date()): string[] {
  if (p.blocked) return ['Aguardando o consentimento do responsável legal.']
  const facts: string[] = []
  if (p.daysWithoutCheckIn !== null) {
    facts.push(p.daysWithoutCheckIn === 0 ? 'Check-in feito hoje' : `${p.daysWithoutCheckIn} ${p.daysWithoutCheckIn === 1 ? 'dia' : 'dias'} sem check-in`)
  }
  if (p.agendaItems !== null && p.agendaItems > 0) facts.push(`${p.agendaItems} ${p.agendaItems === 1 ? 'item' : 'itens'} na pauta`)
  if (p.nextAppointment) {
    const d = new Date(p.nextAppointment)
    if (d.getTime() >= now.getTime()) {
      facts.push(`Próxima consulta: ${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')} às ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`)
    }
  }
  return facts
}

const br = (day: string) => day.split('-').reverse().join('/')

export function summaryLines(s: PatientSummary): string[] {
  const lines: string[] = []
  if (s.checkIns) lines.push(`Check-ins: ${s.checkIns.count}`)
  if (s.tasks) lines.push(`Tarefas concluídas: ${s.tasks.completed}`, `Tarefas em aberto: ${s.tasks.open}`, `Tarefas adiadas: ${s.tasks.postponed}`)
  if (s.usage) {
    lines.push(
      `Sessões de foco concluídas: ${s.usage.focusDone}`,
      `Sessões de foco canceladas: ${s.usage.focusCanceled}`,
      `Pausas de relaxamento: ${s.usage.relax}`,
      `Sessões do guia: ${s.usage.guideSessions}`,
      `Revisões do dia: ${s.usage.dayReviews}`,
      `Lembretes ativos: ${s.usage.remindersActive}`,
    )
  }
  if (lines.length === 0) lines.push('A pessoa não liberou dados para este período.')
  return lines
}

const escapeHtml = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export function summaryHtml(s: PatientSummary, agenda: string[] = []): string {
  const items = summaryLines(s).map((l) => `<li>${escapeHtml(l)}</li>`).join('')
  const topics = agenda.length ? `<h2>Pauta</h2><ul>${agenda.map((a) => `<li>${escapeHtml(a)}</li>`).join('')}</ul>` : ''
  return `<html><head><meta charset="utf-8"/><style>body{font-family:sans-serif;padding:24px;color:#111}h1{font-size:20px}h2{font-size:15px;margin-top:20px}li{margin:4px 0}.note{margin-top:24px;font-size:12px;color:#444}</style></head><body><h1>${escapeHtml(s.patientName)}</h1><p>Período: ${br(s.from)} a ${br(s.to)}</p><ul>${items}</ul>${topics}<p class="note">${escapeHtml(SUMMARY_DISCLAIMER)}</p></body></html>`
}

export interface Bar {
  id: string
  name: string
  value: number
  /** 0 a 1, em relação ao maior valor. */
  ratio: number
}

/** Barras por dependente. Com menos de 2 dependentes, não há o que comparar. */
export function comparisonBars(values: { id: string; name: string; value: number }[]): Bar[] {
  if (values.length < 2) return []
  const max = Math.max(...values.map((v) => v.value), 0)
  return values.map((v) => ({ ...v, ratio: max === 0 ? 0 : v.value / max }))
}

export const dependentToday = (d: Dependent): string[] => {
  if (d.blocked) return ['Aguardando o consentimento do responsável legal.']
  if (!d.today) return ['Nada liberado para você ainda.']
  const t = d.today
  const out: string[] = []
  if (t.checkInLevel !== null) out.push(`Check-in de hoje: nível ${t.checkInLevel}`)
  if (t.tasksDone !== null) out.push(`Tarefas concluídas hoje: ${t.tasksDone}`)
  if (t.tasksOpen !== null) out.push(`Tarefas em aberto: ${t.tasksOpen}`)
  if (t.focusSessions !== null) out.push(`Sessões de foco hoje: ${t.focusSessions}`)
  return out.length ? out : ['Nada liberado para você ainda.']
}
