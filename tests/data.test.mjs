import {test} from 'node:test'
import assert from 'node:assert/strict'
import {routine} from '../src/lib/data.ts'

test('Sugere rotina suave para pele sensível ou seca e completa quando selecionada', () => {
  const sensitive = routine({name: 'Ana', email: '', goal: 2, skin: 0, sensitive: 0, pace: 1})
  assert.equal(sensitive[0].product_name, 'Loção de Limpeza Hidratante')
  assert.equal(sensitive.some(p => p.step === 'Tratamento'), false)

  const oilyFull = routine({name: 'Bia', email: '', goal: 0, skin: 0, sensitive: 1, pace: 1})
  assert.equal(oilyFull[0].product_name, 'Gel de Limpeza')
  assert.equal(oilyFull.some(p => p.step === 'Tratamento'), true)
  assert.equal(oilyFull.at(-1)?.product_name, 'Anthelios Airlicium+ Cores FPS 80')
})
