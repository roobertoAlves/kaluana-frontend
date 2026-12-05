import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { Dependent, PatientItem, PatientSummary } from '../../types/domain.ts'
import { comparisonBars, dependentToday, patientFacts, periodRange, summaryHtml, summaryLines, validateProfessional } from './professionalModel.ts'

const ok = { name: 'Ana Souza', email: 'ana@exemplo.com', password: '12345678', councilNumber: '06/12345', councilUf: 'sp' }
const now = new Date(2026, 11, 5, 12, 0)

test('cadastro do profissional: valida cada campo', () => {
  assert.equal(validateProfessional(ok), null)
  assert.match(validateProfessional({ ...ok, email: 'x' }) ?? '', /e-mail/)
  assert.match(validateProfessional({ ...ok, password: '123' }) ?? '', /8 caracteres/)
  assert.match(validateProfessional({ ...ok, councilNumber: 'ab cd' }) ?? '', /conselho/)
  assert.match(validateProfessional({ ...ok, councilUf: 'XX' }) ?? '', /UF/)
})

test('período inclui o dia de hoje', () => {
  assert.deepEqual(periodRange(7, now), { from: '2026-11-29', to: '2026-12-05' })
})

const patient: PatientItem = {
  patientId: 'p', name: 'Caio', avatarUrl: null, blocked: false, permissions: null,
  lastCheckInDay: '2026-12-02', daysWithoutCheckIn: 3, agendaItems: 2, nextAppointment: new Date(2026, 11, 9, 14, 30).toISOString(),
}

test('alertas são só fatos', () => {
  assert.deepEqual(patientFacts(patient, now), ['3 dias sem check-in', '2 itens na pauta', 'Próxima consulta: 09/12 às 14:30'])
  assert.deepEqual(patientFacts({ ...patient, daysWithoutCheckIn: null, agendaItems: null, nextAppointment: null }, now), [])
  assert.deepEqual(patientFacts({ ...patient, blocked: true }, now), ['Aguardando o consentimento do responsável legal.'])
})

test('resumo omite o que não foi liberado e não traz diagnóstico', () => {
  const s: PatientSummary = { patientName: 'Caio <b>', from: '2026-11-29', to: '2026-12-05', disclaimer: '', checkIns: { count: 4 }, tasks: null, usage: null }
  assert.deepEqual(summaryLines(s), ['Check-ins: 4'])
  assert.deepEqual(summaryLines({ ...s, checkIns: null }), ['A pessoa não liberou dados para este período.'])
  const html = summaryHtml(s, ['Sono'])
  assert.ok(html.includes('Caio &lt;b&gt;'))
  assert.ok(html.includes('Não é diagnóstico'))
  assert.ok(html.includes('29/11/2026 a 05/12/2026'))
})

test('comparação some com um dependente só e escala pelo maior valor', () => {
  assert.deepEqual(comparisonBars([{ id: 'a', name: 'A', value: 5 }]), [])
  const bars = comparisonBars([{ id: 'a', name: 'A', value: 4 }, { id: 'b', name: 'B', value: 2 }])
  assert.deepEqual(bars.map((b) => b.ratio), [1, 0.5])
  assert.deepEqual(comparisonBars([{ id: 'a', name: 'A', value: 0 }, { id: 'b', name: 'B', value: 0 }]).map((b) => b.ratio), [0, 0])
})

test('resumo de hoje do dependente respeita bloqueio e permissões', () => {
  const base: Dependent = { id: 'd', name: 'D', avatarUrl: null, blocked: false, permissions: { relationship: 'FAMILY', events: false, checkins: true, usage: false, tasks: true, reports: false, appointments: false }, today: { checkInLevel: 4, tasksDone: 2, tasksOpen: null, focusSessions: null } }
  assert.deepEqual(dependentToday(base), ['Check-in de hoje: nível 4', 'Tarefas concluídas hoje: 2'])
  assert.deepEqual(dependentToday({ ...base, blocked: true, today: null }), ['Aguardando o consentimento do responsável legal.'])
  assert.deepEqual(dependentToday({ ...base, today: null }), ['Nada liberado para você ainda.'])
})
