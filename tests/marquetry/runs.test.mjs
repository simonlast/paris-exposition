import assert from 'node:assert/strict'
import test from 'node:test'
import { run, runsOf } from '../../src/marquetry/runs.ts'

test('no piece that can matter lies behind the runs that are looked at', () => {
  let seed = 7
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  let spared = 0
  for (let n = 0; n < 2000; n++) {
    const many = 1 + Math.floor(64 * random())
    // Mostly from rough to fine, as steps take them in.
    const errors = Array.from({ length: many }, (_, i) => 2 ** (-i * 0.2 + 2 * random()))
    if (n % 2) errors.sort((a, b) => b - a)
    const { error, less } = runsOf(errors)
    assert.equal(error, Math.max(...errors))
    const by = 1 / errors[Math.floor(many * random())]
    // As `consider` in chooser.ts has it.
    let looked = many
    for (let k = 2; k >= 0; k--)
      if ((by * error * ((less >> (8 * k)) & 255)) / 255 <= 1) looked = Math.min(looked, run * (k + 1))
    errors.forEach((v, i) => assert.ok(i < looked || v * by <= 1))
    spared += many - looked
  }
  assert.ok(spared > 10000)
})

test('pieces that nothing takes away without an error of their own ask for nothing', () => {
  assert.deepEqual(runsOf([0, 0]), { error: 0, less: 0 })
})
