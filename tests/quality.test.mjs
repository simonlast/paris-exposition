import test from 'node:test'
import assert from 'node:assert/strict'

import { asShown } from '../src/renderer/pictures.ts'
import { ratioFor } from '../src/renderer/dots.ts'
import { fineRough, quality, qualityFrom } from '../src/renderer/quality.ts'

const [low, usual, high] = ['.5', '1', '2'].map((dial) => qualityFrom(`?quality=${dial}`))

test('without a word in the address the dial stands where everybody has it', () => {
  assert.deepEqual(qualityFrom('?v=1'), quality)
  assert.deepEqual(qualityFrom(''), usual)
  for (const wrong of ['?quality', '?quality=', '?quality=much', '?quality=0'])
    assert.deepEqual(qualityFrom(wrong), usual)
})
test('one turn of the dial changes all together, and lower is never finer in anything', () => {
  // What may be off or too small, which gets larger as the dial goes down. All else gets smaller.
  const off = new Set(['error', 'lines', 'fine', 'shade'])
  const turned = []
  for (const name in usual) {
    const [a, b, c] = [low, usual, high].map((of) => of[name] * (off.has(name) ? -1 : 1))
    assert.ok(a <= b && b <= c, name)
    if (a < c) turned.push(name)
  }
  for (const name of ['dots', 'error', 'lines', 'fine', 'shade', 'picture', 'mirrors', 'planes'])
    assert.ok(turned.includes(name), name)
})
test('at every place of the dial the sizes are ones that a card takes, and kinds keep to each other', () => {
  for (let dial = 0.25; dial <= 4; dial += 0.05) {
    const of = qualityFrom(`?quality=${dial}`)
    assert.ok(Number.isInteger(Math.log2(of.picture)) && of.picture >= 256 && of.picture <= 4096)
    // Shapes made in workers and at the build know only how much finer they are than others.
    assert.ok(Math.abs(of.fine / of.error - fineRough) < 1e-9)
    // The sheet that all mirrors lie in, a good two views wide (reflections.ts).
    assert.ok(of.mirrors * 2.4 <= 4096)
    for (const n of Object.values(of)) assert.ok(Number.isFinite(n) && n > 0)
  }
  assert.deepEqual(qualityFrom('?quality=100'), qualityFrom('?quality=4'))
})
test('for trials single numbers can stand behind it', () => {
  assert.deepEqual(qualityFrom('?quality=2,dots:1.1e6,unknown:3,error:'), { ...high, dots: 1.1e6 })
  assert.deepEqual(qualityFrom('?quality=,shade:2'), { ...usual, shade: 2 })
})
test('a picture has no more dots than it may', () => {
  for (const [w, h] of [
    [1338, 806],
    [1700, 1000],
    [390, 844],
  ])
    assert.ok(w * h * ratioFor(w, h, 2) ** 2 <= usual.dots + 1)
})
test('a picture that is cut for good keeps its shape, and its sides come in fours so that the card can pack it', () => {
  const size = (width, height, level) => asShown({ width, height, level }, 1024)
  assert.deepEqual(size(2048, 2048, 3), { width: 1024, height: 1024, level: 2, cut: 1 })
  assert.deepEqual(size(1000, 700, 2), { width: 1000, height: 700, level: 2, cut: 0 })
  assert.deepEqual(size(1, 1, 0), { width: 1, height: 1, level: 0, cut: 0 })
  for (const [w, h] of [
    [1620, 486],
    [1475, 1101],
    [4096, 1629],
    [3120, 2],
  ]) {
    const { width, height, level, cut } = size(w, h, 4)
    assert.ok(Math.max(width, height) <= 1024 && !(width % 4 || height % 4), `${width} x ${height}`)
    assert.equal(level + cut, 4)
    assert.ok(Math.abs(width - w / 2 ** cut) <= 2)
  }
  // It is there in full already, so nothing is cut.
  assert.equal(size(6144, 2048, 0).width, 6144)
})
