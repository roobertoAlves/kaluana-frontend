import { test } from 'node:test'
import assert from 'node:assert/strict'
import { FADE_MS, breath, fadeGain, fadeOutGain, mixLayers, remainingLabel, sleepVolume, stepVolume, suggestSound } from './soundscape.ts'

test('sugestão pelo período do dia', () => {
  assert.equal(suggestSound(new Date(2026, 10, 2, 7, 0)).sound, 'FOREST')
  assert.equal(suggestSound(new Date(2026, 10, 2, 11, 59)).sound, 'FOREST')
  assert.equal(suggestSound(new Date(2026, 10, 2, 12, 0)).sound, 'RAIN')
  assert.equal(suggestSound(new Date(2026, 10, 2, 18, 0)).sound, 'WAVES')
  assert.equal(suggestSound(new Date(2026, 10, 2, 3, 0)).period, 'noite')
})

test('respiração: 4 s inspirando e 6 s soltando, em ciclo', () => {
  assert.deepEqual(breath(0), { phase: 'in', secondsLeft: 4 })
  assert.deepEqual(breath(3500), { phase: 'in', secondsLeft: 1 })
  assert.deepEqual(breath(4000), { phase: 'out', secondsLeft: 6 })
  assert.deepEqual(breath(9999), { phase: 'out', secondsLeft: 1 })
  assert.deepEqual(breath(10000), { phase: 'in', secondsLeft: 4 })
})

test('dormir: volume estável na primeira metade e chega a zero no fim', () => {
  const total = 30 * 60000
  assert.equal(sleepVolume(0, total), 0.6)
  assert.equal(sleepVolume(total / 2, total), 0.6)
  assert.equal(sleepVolume(total * 0.75, total), 0.3)
  assert.equal(sleepVolume(total, total), 0)
  assert.equal(sleepVolume(total + 1000, total), 0)
})

test('tempo restante', () => {
  assert.equal(remainingLabel(462000), '7:42')
  assert.equal(remainingLabel(-5), '0:00')
})

test('fade de 10 s: começa em 0, termina em 1, nunca decresce e é suave nas pontas', () => {
  assert.equal(fadeGain(0), 0)
  assert.equal(fadeGain(FADE_MS), 1)
  assert.equal(fadeGain(FADE_MS * 2), 1)
  assert.equal(fadeGain(-5), 0)
  assert.equal(fadeGain(FADE_MS / 2), 0.5)
  let last = 0
  for (let t = 0; t <= FADE_MS; t += 100) {
    const g = fadeGain(t)
    assert.ok(g >= last)
    last = g
  }
  assert.ok(fadeGain(100) < 0.001)
  assert.ok(fadeGain(FADE_MS - 100) > 0.999)
  assert.equal(fadeOutGain(0), 1)
  assert.equal(fadeOutGain(FADE_MS), 0)
  assert.equal(fadeGain(1000, 0), 1)
})

test('mistura: até 2 sons, cada um com o seu volume', () => {
  assert.deepEqual(mixLayers('RAIN', 0.6, { sound: 'FIRE', volume: 0.3 }), [{ sound: 'RAIN', volume: 0.6 }, { sound: 'FIRE', volume: 0.3 }])
  assert.deepEqual(mixLayers('RAIN', 0.6, { sound: 'RAIN', volume: 0.3 }), [{ sound: 'RAIN', volume: 0.6 }])
  assert.deepEqual(mixLayers('RAIN', 0.6, null), [{ sound: 'RAIN', volume: 0.6 }])
})

test('volume em passos de 10%, entre 10% e 100%', () => {
  assert.equal(stepVolume(0.6, 1), 0.7)
  assert.equal(stepVolume(0.6, -1), 0.5)
  assert.equal(stepVolume(1, 1), 1)
  assert.equal(stepVolume(0.1, -1), 0.1)
  assert.equal(stepVolume(0.3, 1), 0.4)
})
