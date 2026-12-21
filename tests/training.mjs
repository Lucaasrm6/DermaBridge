// Reproducible smoke experiment. The source vectors were selected during
// AAINA training. This split is not independent clinical validation.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {train, valid} from '../src/lib/learn.ts'

const buf = readFileSync('public/aaina.bin')
const w = new Float64Array(buf.buffer, buf.byteOffset, buf.length / 8)
const data = Array.from({length: 467}, (_, n) => ({
  label: n < 171 ? 0 : n < 324 ? 1 : 2,
  x: Array.from(w.slice(1012 + n * 37, 1012 + (n + 1) * 37), v => Math.max(-5, Math.min(5, v))),
}))
const fit = []
const hold = []
for (let c = 0; c < 3; c++) {
  const rows = data.filter(r => r.label === c)
  rows.forEach((r, i) => ((i % 8 === 0 && i < 128) ? fit : hold).push(r))
}
assert.equal(fit.length, 48)
const model = train(fit)
const results = hold.map(r => model.predict(r.x))
const correct = results.filter((v, i) => v === hold[i].label).length
console.log({fit: fit.length, test: hold.length, correct, abstentions: results.filter(n => n === -1).length})
const row = fit[0]
assert(!valid({...row, label: 20}))
assert(!valid({label: 0, x: [NaN]}))
assert.equal(train([]).predict(row.x), -1)
assert.equal(train([row]).predict(row.x), 0)
const revised = train([row, {...row, label: 3}])
assert.equal(revised.size, 1)
assert.equal(revised.predict(row.x), 3)
assert.equal(revised.predict(Array(37).fill(5)), -1)
console.log('Consent-free empty set, correction, duplicate and outlier tests passed.')
