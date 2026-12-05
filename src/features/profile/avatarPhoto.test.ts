import assert from 'node:assert/strict'
import { test } from 'node:test'
import { avatarSourceUrl, avatarTargetSize, permissionDeniedMessage } from './avatarPhoto.ts'

test('foto grande vira 512 px no maior lado, mantendo a proporção', () => {
  assert.deepEqual(avatarTargetSize(4000, 3000), { width: 512, height: 384 })
  assert.deepEqual(avatarTargetSize(3000, 4000), { width: 384, height: 512 })
})

test('foto pequena não é ampliada', () => {
  assert.deepEqual(avatarTargetSize(300, 200), { width: 300, height: 200 })
  assert.deepEqual(avatarTargetSize(512, 512), { width: 512, height: 512 })
})

test('mensagem de permissão negada orienta o que fazer', () => {
  assert.match(permissionDeniedMessage('camera'), /câmera.*galeria/)
  assert.match(permissionDeniedMessage('library'), /fotos.*câmera/)
})

test('monta o endereço da foto sem barras duplas e sem foto devolve null', () => {
  assert.equal(avatarSourceUrl('http://api:8080/', '/api/users/1/avatar?v=2'), 'http://api:8080/api/users/1/avatar?v=2')
  assert.equal(avatarSourceUrl('http://api:8080', null), null)
})
