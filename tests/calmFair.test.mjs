import test from 'node:test'
import assert from 'node:assert/strict'

// The address is read once, as the first of these is loaded.
globalThis.location = { search: '?calm' }
const { calmFrom } = await import('../src/renderer/calm.ts')
const { ratioFor, drawnAt, restOf } = await import('../src/renderer/dots.ts')
delete globalThis.location

test('the calm fair is only there when asked for, and its numbers can stand in the address', () => {
  assert.equal(calmFrom('?v=1'), undefined)
  assert.equal(calmFrom('', '/paris-exposition/'), undefined)
  const plain = calmFrom('?v=1&calm')
  assert.deepEqual(calmFrom('?v=1', '/paris-exposition/calm.html'), plain)
  assert.ok(plain.dots > 1e6)
  assert.deepEqual(calmFrom('?calm=dots:1.2e6,corners:0,unknown:3,error:'), {
    ...plain,
    dots: 1.2e6,
    corners: 0,
  })
})

test('in the calm fair a picture has as many dots in motion as at rest', () => {
  for (const [w, h] of [
    [1338, 806],
    [1700, 1000],
    [390, 844],
  ]) {
    for (const stage of [0, 1, 2, 3]) {
      assert.equal(ratioFor(w, h, 2, false, stage), ratioFor(w, h, 2, true))
      assert.equal(drawnAt(stage, w, h, 2), 1)
    }
    assert.ok(w * h * ratioFor(w, h, 2, true) ** 2 <= calmFrom('?calm').dots + 1)
  }
  const eye = restOf()
  for (let i = 0; i < 20; i++)
    assert.deepEqual(eye([i % 7], 16 * i, i < 9), { rests: true, soon: false })
})
