import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { chain, chained, pieced } from '../../src/marquetry/chained.ts'
import { readPieces } from '../../src/marquetry/file.ts'
import { readyIn } from '../../src/marquetry/ready.ts'

/** Tiles in a row: 640 of four triangles each, then of one, then one tile for two, four and so on. */
function row() {
  const rungs = []
  for (let many = 640, step = 0; ; step++) {
    const last = many < 6
    const middle = new Float32Array(4 * many)
    for (let i = 0; i < many; i++) middle.set([((i + 0.5) * 640) / many, 0, 0, 640 / many], 4 * i)
    rungs.push({
      things: many,
      triangles: step ? 1 : 4,
      vertices: step ? 3 : 6,
      error: step / 10,
      middle,
      parent: last ? undefined : Int32Array.from({ length: many }, (_, i) => (step ? i >> 1 : i)),
    })
    if (last) return rungs
    if (step) many /= 2
    if (many % 1) throw Error('odd')
  }
}
const makes = (rungs) => (rung, things) => {
  const { triangles, vertices, middle } = rungs[rung]
  const g = new T.BufferGeometry()
  const position = Array.from(things, (i) =>
    Array.from({ length: vertices }, (_, k) => [middle[4 * i] + k / 10, 0, rung]),
  )
  g.setAttribute('position', new T.Float32BufferAttribute(position.flat(2), 3))
  const index = Array.from(things, (_, n) =>
    Array.from({ length: 3 * triangles }, (_, k) => vertices * n + (k % vertices)),
  )
  g.setIndex(index.flat())
  return g
}

test('A chain · whatever is put in for a step, each thing of the finest is drawn once', () => {
  const rungs = row()
  const { rung, first, things, begin, step, ball, steps } = pieced(rungs)
  // The finest things that one of a step stands for.
  const under = (r, i) =>
    r
      ? Array.from(rungs[r - 1].parent, (p, k) => (p === i ? k : -1))
          .filter((k) => k >= 0)
          .flatMap((k) => under(r - 1, k))
      : [i]
  for (const limit of [0, 0.15, 0.25, 0.55, 9]) {
    const drawn = []
    const visit = (i) => {
      const s = step[i]
      // Finer on the left than on the right.
      if (s >= 0 && steps[5 * s + 4] > limit * (steps[5 * s] > 320 ? 2 : 1))
        for (let k = begin[s]; k < begin[s + 1]; k++) visit(k)
      else
        drawn.push(
          ...Array.from(things.subarray(first[i], first[i + 1])).flatMap((t) => under(rung[i], t)),
        )
    }
    for (let i = 0; i < begin[0]; i++) visit(i)
    assert.deepEqual(
      drawn.sort((a, b) => a - b),
      Array.from({ length: 640 }, (_, i) => i),
    )
  }
  // A step is asked for by a ball that holds the balls of all that lies under it.
  for (let i = 0; i < step.length; i++) {
    const s = step[i]
    if (s < 0) continue
    for (let k = begin[s]; k < begin[s + 1]; k++)
      for (const [list, at] of [[ball, 4 * k], step[k] >= 0 ? [steps, 5 * step[k]] : [ball, 4 * k]]) {
        const off = Math.hypot(...[0, 1, 2].map((c) => list[at + c] - steps[5 * s + c]))
        assert.ok(off + list[at + 3] <= steps[5 * s + 3] * (1 + 1e-5))
      }
  }
})

test('A chain · its pieces are made when they are asked for, as its head tells them', async () => {
  const rungs = row()
  let made = 0
  const make = makes(rungs)
  const own = chain(rungs, (rung, things) => (made++, make(rung, things)))
  const g = chained(own, own.step)
  assert.equal(made, 1)
  const { head, source } = readyIn(g)
  const { begin, count, vertices, stride, ball } = readPieces(head)
  assert.ok(source.made)
  for (let s = -1; s < begin.length - 1; s++) {
    const from = s < 0 ? 0 : begin[s],
      to = begin[s + 1 || 0]
    const pieces = await source.steps(s)
    assert.equal(pieces.length, to - from)
    pieces.forEach(({ corner, rows }, k) => {
      const i = from + k
      assert.equal(corner.length, count[i])
      assert.equal(rows.length, vertices[i] * stride)
      assert.ok(vertices[i] <= 255 && Math.max(...corner) < vertices[i])
      const place = new Float32Array(rows.slice().buffer)
      for (let v = 0; v < vertices[i]; v++)
        assert.ok(Math.abs(place[(v * stride) / 4] - ball[4 * i]) <= ball[4 * i + 3] + 1e-3)
    })
  }
})
