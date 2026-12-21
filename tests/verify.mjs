// Smoke test. Samples are support vectors, never a held-out accuracy estimate.
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {strict as assert} from 'node:assert'
import {predict, features} from '../src/lib/model.ts'

const raw = readFileSync('public/aaina.bin')
const w = new Float64Array(raw.buffer, raw.byteOffset, raw.length / 8)
assert.equal(w.length, 18291)
const classes = [0, 0, 0, 0]
const matches = [0, 0, 0]
for (let n = 0; n < 467; n++) {
  const f = Array.from({length: 37}, (_, j) => w[1012 + n * 37 + j] * w[38 + j] + w[1 + j])
  const i = predict(f, w)
  if (i === (n < 171 ? 0 : n < 324 ? 1 : 2)) matches[i]++
  classes[i + 1]++
}
console.log('Model hash', createHash('sha256').update(raw).digest('hex'))
console.log({classes, matches})
assert(matches.every(x => x > 0))
const f = features(new Uint8ClampedArray(64 * 64 * 4).fill(128))
assert.equal(f.length, 37)
assert.equal(f[30], 0)
assert.equal(f[10], 1)
console.log('AAINA OK')
