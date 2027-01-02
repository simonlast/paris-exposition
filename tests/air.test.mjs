import { test } from 'node:test'
import assert from 'node:assert/strict'
import { blocksAround, paceOf, runsOf } from '../src/light/air.ts'
import { readCells } from '../src/light/cells.ts'
import { tooBright } from '../src/light/covered.ts'

// Cells as `bytes_of` in tools/light/air/air.py writes them: number by number, x fastest, each as its difference
// to the middle one of the three beside it that came before.
const [w, h, d] = [5, 4, 3]
const steps = [255, 63, 63, 1, 63, 63, 63, 63]
const value = (number, x, y, z) => (number * 31 + x * 17 + y * y * 7 + z * 53) % (steps[number] + 1)
const packed = () => {
  const out = []
  for (let number = 0; number < 8; number++)
    for (let z = 0; z < d; z++)
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const before = [
            x ? value(number, x - 1, y, z) : 0,
            y ? value(number, x, y - 1, z) : 0,
            z ? value(number, x, y, z - 1) : 0,
          ].sort((a, b) => a - b)
          out.push(value(number, x, y, z) - before[1])
        }
  return Uint8Array.from(out)
}

test('cells of soft light come out of their file as they went in', () => {
  const { light, way } = readCells(packed(), [w, h, d])
  for (let number = 0; number < 8; number++) {
    const [to, k] = number < 4 ? [light, number] : [way, number - 4]
    for (let z = 0, i = 0; z < d; z++)
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++, i++)
          assert.equal(
            to[4 * i + k],
            Math.round((value(number, x, y, z) * 255) / steps[number]),
            [number, x, y, z].join(),
          )
  }
})

test('a place has five by five blocks a level, and all but the coarsest level come in blocks', () => {
  const some = blocksAround([0.5, 1, 2, 8], -3, 40)
  assert.equal(some.length, 75)
  // The one that the place lies in is nearest: 16 m wide at half a metre a cell.
  const [own] = some.filter(({ level }) => !level).sort((a, b) => a.away - b.away)
  assert.equal(own.name, '0,-1,2')
  assert.ok(some.every(({ away }) => away <= 2.5))
})

test('blocks that lie together in the file come in one request, and none is lost', () => {
  const spans = [
    [500, 900],
    [0, 400],
    [100_000, 100_400],
    [400, 500],
    [30_000, 31_000],
  ].map(([from, to]) => ({ from, to }))
  const runs = runsOf(spans)
  assert.deepEqual(
    runs.map((run) => [run[0].from, run.at(-1).to, run.length]),
    [
      [0, 31_000, 4],
      [100_000, 100_400, 1],
    ],
  )
})

test('whoever lands has all the light of a place within half a second, and whoever walks never sees it step', () => {
  const landed = paceOf(false, false, 0.1)
  // 75 blocks at 60 frames a second, and then the time a level takes to come in.
  assert.ok(75 / landed.most / 60 + landed.slowly < 0.5)
  assert.ok(paceOf(false, false, 10).slowly >= 4)
  assert.equal(paceOf(true, true, 0).slowly, 0)
})

test('until its own light has come a room is known to be darker than the coarse cells say', () => {
  // The painted hall of Poland, the square at the entrance, and far outside the fair.
  assert.ok(tooBright(189.8, -111.9) >= 2)
  assert.equal(tooBright(0, -220), 0)
  assert.equal(tooBright(-5000, 9000), 0)
})
