import {test} from 'node:test'
import assert from 'node:assert/strict'
import {pose, combine} from '../src/lib/faceScan.ts'

test('Frontal primeiro e laterais opostas, com recusa de giro excessivo', () => {
  assert.ok(pose(26, []))
  assert.equal(pose(4, []), undefined)
  assert.ok(pose(7, [{yaw: 4}]))
  assert.ok(pose(44, [{yaw: 4}]))
  assert.ok(pose(26, [{yaw: 4}, {yaw: 23}]))
  assert.equal(pose(-26, [{yaw: 4}, {yaw: 23}]), undefined)
})

const sample = (yaw, span = 360) => ({
  yaw,
  span,
  points: [[yaw, 1, 0]],
  regions: Array.from({length: 7}, (_, i) => ({light: i < 5 ? 100 : 90, detail: 2, spots: 3})),
})

test('Combina três vistas e evita interpretar pouco detalhe e iluminação divergente', () => {
  const front = sample(0)
  const left = sample(-25)
  const right = sample(25)
  assert.throws(() => combine([front, left]))
  const result = combine([front, left, right])
  assert.deepEqual(result.points, [[0, 1, 0]])
  assert.deepEqual(result.shadows, [10, 10])
  assert.equal(result.regions[1].spots, 3)
  right.regions[6].light = 55
  right.regions[1].detail = 6
  const uncertain = combine([front, left, right])
  assert.equal(uncertain.shadows[1], null)
  assert.equal(uncertain.regions[1].spots, null)
  assert.equal(combine([front, left, sample(24, 250)]).regions[0].spots, null)
})
