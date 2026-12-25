import assert from 'node:assert/strict'
import test from 'node:test'
import { MeshoptEncoder } from 'meshoptimizer'
import { clusters, ofTheirOwn, ready } from '../../src/marquetry/cut.ts'
import { reader, readPieces, ready as decoder, writePieces } from '../../src/marquetry/file.ts'
import { numbered } from '../../src/marquetry/numbers.ts'

await Promise.all([ready, decoder, MeshoptEncoder.ready])
// A field of bumps. The fourth number of every corner says which it was.
const n = 200
const p = new Float32Array(3 * n * n),
  index = []
for (let i = 0; i < n; i++)
  for (let j = 0; j < n; j++) {
    p.set([i / 20, 0.1 * Math.sin(i / 3) * Math.cos(j / 5), j / 20], 3 * (i * n + j))
    if (i + 1 === n || j + 1 === n) continue
    const a = i * n + j
    index.push(a, a + 1, a + n, a + n, a + 1, a + n + 1)
  }
const shape = clusters(p, new Uint32Array(index), new Float32Array(p.length), [0, 0, 0])
const own = ofTheirOwn(shape)
const rows = new Float32Array(4 * own.from.length)
own.from.forEach((v, i) => rows.set([...p.subarray(3 * v, 3 * v + 3), v], 4 * i))
const { head, body } = writePieces(shape, own, new Uint8Array(rows.buffer), 16, MeshoptEncoder)
const pieces = readPieces(head)
const { numbers, first } = numbered(pieces, body)

test('a number stands for one corner, in whatever piece it lies', () => {
  const read = reader()(pieces, (from, to) => body.subarray(from, to))
  const taker = new Int32Array(pieces.step.length).fill(-1)
  for (let s = 0; s < pieces.begin.length - 1; s++) taker.fill(s, pieces.begin[s], pieces.begin[s + 1])
  const which = new Map()
  numbers.forEach((list, i) => {
    const t = taker[i]
    const rows = new Float32Array(read(t)[i - (t < 0 ? 0 : pieces.begin[t])].rows.buffer)
    assert.equal(list.length, pieces.vertices[i])
    list.forEach((number, k) => {
      const v = rows[4 * k + 3]
      if (which.has(number)) assert.equal(which.get(number), v)
      which.set(number, v)
    })
  })
  assert.equal(which.size, first.at(-1))
})

test('what is drawn from afar needs only the beginning of the list', () => {
  const simplest = Math.max(...numbers.slice(0, pieces.top.length).flatMap((list) => [...list]))
  assert.ok(simplest < 0.02 * first.at(-1), `${simplest} of ${first.at(-1)}`)
  // Any piece needs nothing beyond what it wrote itself.
  numbers.forEach((list, i) => list.forEach((number) => assert.ok(number < first[i + 1])))
})
