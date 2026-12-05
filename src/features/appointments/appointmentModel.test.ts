import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { Appointment } from '../../types/domain.ts'
import { alertTime, itemsSummary, nextAppointment, sortAgenda, toIso, whenLabel } from './appointmentModel.ts'

const make = (id: string, scheduledAt: string): Appointment => ({
  id,
  title: id,
  professionalName: null,
  location: null,
  scheduledAt,
  itemsTotal: 0,
  itemsDone: 0,
  items: [],
  agendaText: null,
})
const now = new Date(2026, 11, 5, 12, 0)

test('toIso mantém data e hora locais e termina com fuso', () => {
  const iso = toIso('2026-12-10', '09:30')
  assert.match(iso, /^2026-12-10T09:30:00[+-]\d\d:\d\d$/)
  assert.equal(new Date(iso).getHours(), 9)
})

test('agenda: próximas em ordem crescente, depois passadas da mais recente', () => {
  const list = [make('antiga', toIso('2026-11-01', '10:00')), make('longe', toIso('2026-12-20', '10:00')), make('perto', toIso('2026-12-06', '10:00'))]
  assert.deepEqual(sortAgenda(list, now).map((a) => a.id), ['perto', 'longe', 'antiga'])
})

test('próxima consulta ignora as passadas e devolve null sem futuras', () => {
  assert.equal(nextAppointment([make('antiga', toIso('2026-11-01', '10:00'))], now), null)
  assert.equal(nextAppointment([make('a', toIso('2026-12-06', '10:00')), make('b', toIso('2026-12-07', '10:00'))], now)?.id, 'a')
})

test('aviso 1 h antes; consulta em menos de 1 h não agenda', () => {
  const soon = alertTime(make('x', toIso('2026-12-05', '12:30')), now)
  assert.equal(soon, null)
  const later = alertTime(make('y', toIso('2026-12-05', '15:00')), now)
  assert.equal(later?.getHours(), 14)
})

test('rótulos', () => {
  assert.equal(whenLabel(toIso('2026-12-06', '09:05'), now), 'amanhã às 09:05')
  assert.equal(itemsSummary(make('z', toIso('2026-12-06', '09:05'))), 'Nada anotado para levar')
  assert.equal(itemsSummary({ ...make('z', toIso('2026-12-06', '09:05')), itemsTotal: 4, itemsDone: 1 }), '1 de 4 itens prontos')
})
