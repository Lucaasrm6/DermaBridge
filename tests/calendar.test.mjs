import test from 'node:test'
import assert from 'node:assert/strict'
import {week, shift, readLog, writeDay} from '../src/lib/calendar.ts'

test('Semana local começa na segunda e cruza ano e dia bissexto', () => {
  assert.deepEqual(
    week('2027-01-03'),
    ['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03'],
  )
  assert.equal(shift('2024-03-01', -1), '2024-02-29')
})

test('Preserva dia legado e separa registros de manhã e noite', () => {
  const old = JSON.stringify({day: '2026-12-28', done: ['dayGel']})
  const data = new Map([['db-tasks', old]])
  const storage = {getItem: key => data.get(key) ?? null, setItem: (k, v) => data.set(k, v)}
  const record = {done: ['dayGel', 'nightGel'], plan: []}
  writeDay(storage, '2026-12-29', record)
  writeDay(storage, '2026-12-30', {done: []})
  assert.deepEqual(readLog(storage)['2026-12-29'], record)
  assert.deepEqual(readLog(storage)['2026-12-28'].done, ['dayGel'])
  assert.equal(data.get('db-tasks'), old)
})
