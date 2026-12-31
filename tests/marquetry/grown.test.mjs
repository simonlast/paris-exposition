import test from 'node:test'
import assert from 'node:assert/strict'
import { grow, piecesOf } from '../../src/marquetry/grown.ts'
import { readPieces } from '../../src/marquetry/file.ts'

const parts = 6000
let seed = 7
const chance = () => (seed = (seed * 48271) % 2147483647) / 2147483647
const balls = new Float32Array(4 * parts)
for (let i = 0; i < parts; i++) {
  const a = 6.28 * chance(),
    h = chance()
  balls.set([5 * h * Math.cos(a), 8 * chance(), 5 * h * Math.sin(a), 0.1], 4 * i)
}
// So many stand on one spot that no plane can part them.
for (let i = 0; i < 40; i++) balls.set([1, 1, 1, 0.1], 4 * (i * 97))
const levels = [
  { corners: 72, vertices: 38, parts, error: 0 },
  { corners: 24, vertices: 15, parts, error: 0.01 },
  { corners: 6, vertices: 5, parts, error: 0.03 },
  { corners: 6, vertices: 5, parts: 1500, error: 0.06 },
  { corners: 6, vertices: 5, parts: 60, error: 0.3, reach: 6 },
]
const grown = grow({ balls, levels, stride: 32 })
const told = readPieces(grown.head)
const steps = told.begin.length - 1
const taker = new Int32Array(told.count.length).fill(-1)
for (let s = 0; s < steps; s++) taker.fill(s, told.begin[s], told.begin[s + 1])

/** The pieces that are drawn if each step may be off by what its distance allows, as the chooser has it. */
function chosen(eye, slope, here = () => true) {
  const rough = (s) => {
    const [x, y, z, r, error] = told.steps.subarray(5 * s, 5 * s + 5)
    return error > slope * Math.max(0, Math.hypot(x - eye[0], y - eye[1], z - eye[2]) - r)
  }
  const finer = Array.from({ length: steps }, (_, s) => rough(s) && here(s))
  return [...told.count.keys()].filter(
    (i) => (taker[i] < 0 || finer[taker[i]]) && !(told.step[i] >= 0 && finer[told.step[i]]),
  )
}

test('each part is drawn once, on one level, however near one stands', () => {
  for (const [eye, slope] of [
    [[0, 0, 0], 0.001],
    [[6, 4, 0], 0.004],
    [[9, 1, 3], 0.004],
    [[15, 1, 0], 0.002],
    [[60, 1, 0], 0.002],
    [[900, 1, 0], 0.002],
  ]) {
    const seen = new Map()
    for (const i of chosen(eye, slope))
      for (const p of grown.parts.subarray(grown.from[i], grown.from[i + 1])) {
        assert(!seen.has(p), `part ${p} twice from ${eye}`)
        seen.set(p, grown.level[i])
      }
    // Of the first parts, which no level leaves out, none is missing.
    for (let p = 0; p < 60; p++) assert(seen.has(p), `part ${p} missing from ${eye}`)
  }
  const near = chosen([0, 4, 0], 1e-9)
  assert.equal(near.reduce((sum, i) => sum + told.count[i], 0) / 3, 24 * parts)
  const far = chosen([9000, 4, 0], 1)
  assert.equal(far.reduce((sum, i) => sum + told.count[i], 0) / 3, 120)
})
test('a finer step lies inside the one above it and is less off', () => {
  told.step.forEach((s, i) => {
    if (s < 0 || taker[i] < 0) return
    const [x, y, z, r, e] = told.steps.subarray(5 * s, 5 * s + 5),
      [X, Y, Z, R, E] = told.steps.subarray(5 * taker[i], 5 * taker[i] + 5)
    assert(e < E && Math.hypot(x - X, y - Y, z - Z) + r <= R + 1e-4)
  })
  for (let s = 0; s < steps; s++) assert(told.step.includes(s), 'a step that leaves nothing')
})
test('pieces are small, full, and written as they are asked for', () => {
  let full = 0
  told.count.forEach((n, i) => {
    assert(n <= 3 * 256 && n > 0)
    full += n / 3
  })
  assert(full / told.count.length > 110, `${full / told.count.length} triangles in a piece`)
  const asked = []
  for (let s = -1; s < steps; s++) {
    const list = piecesOf(grown, s, (level, some, rows, corner) => {
      asked.push(level, ...some)
      new Float32Array(rows, 0, 1)[0] = 1
      corner.fill(3)
    })
    const at = s < 0 ? 0 : told.begin[s]
    list.forEach(({ rows, corner }, k) => {
      assert.equal(rows.length, 32 * told.vertices[at + k])
      assert.equal(corner.length, told.count[at + k])
      assert.equal(rows.buffer.byteLength % 16, 0)
    })
  }
  assert(asked.length > parts)
})
test('a shape of few parts is a single piece', () => {
  const small = grow({
    balls: balls.slice(0, 40),
    levels: levels.slice(0, 1).map((l) => ({ ...l, parts: 10 })),
    stride: 32,
  })
  assert.equal(readPieces(small.head).top.length, 1)
})
