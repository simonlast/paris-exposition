import test from 'node:test'
import assert from 'node:assert/strict'

// The address is read once, as the first of these is loaded.
globalThis.location = { search: '?calm' }
const { calmFrom } = await import('../src/renderer/calm.ts')
const { asShown } = await import('../src/renderer/pictures.ts')
const { ratioFor, drawnAt, restOf } = await import('../src/renderer/dots.ts')
delete globalThis.location

test('every visitor gets the calm fair, a page of the tools only when it asks, and its numbers can stand in the address', () => {
  const plain = calmFrom('?v=1&calm')
  for (const path of ['/paris-exposition/', '/paris-exposition/index.html', '/'])
    assert.deepEqual(calmFrom('?v=1', path), plain)
  assert.equal(calmFrom('?gpu&core=new', '/library.html'), undefined)
  assert.equal(calmFrom('', '/assets/reading.worker.js'), undefined)
  assert.ok(plain.dots > 1e6)
  assert.deepEqual(calmFrom('?calm=dots:1.1e6,corners:1,unknown:3,error:'), {
    ...plain,
    dots: 1.1e6,
    corners: 1,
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
