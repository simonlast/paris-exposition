import assert from 'node:assert/strict'
import test from 'node:test'
import { MeshoptEncoder } from 'meshoptimizer'
import { clusters, cut, ofTheirOwn, ready } from '../../src/marquetry/cut.ts'
import { open, readied } from '../../src/marquetry/store.ts'
import { reader, readPieces, ready as decoder, trimmed, writePieces } from '../../src/marquetry/file.ts'

await Promise.all([ready, decoder, MeshoptEncoder.ready])
// A closed ball with bumps.
const n = 160
const position = [],
  index = []
for (let i = 0; i < n; i++)
  for (let j = 0; j < n; j++) {
    const a = (2 * Math.PI * i) / n,
      b = (2 * Math.PI * j) / n
    const r = 1 + 0.03 * Math.sin(11 * a) * Math.sin(7 * b)
    position.push(
      (3 + r * Math.cos(b)) * Math.cos(a),
      r * Math.sin(b),
      (3 + r * Math.cos(b)) * Math.sin(a),
    )
    const at = (x, y) => (x % n) * n + (y % n)
    index.push(at(i, j), at(i, j + 1), at(i + 1, j), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1))
  }
const p = new Float32Array(position)
const shape = clusters(p, new Uint32Array(index), new Float32Array(p.length), [0, 0, 0])
const own = ofTheirOwn(shape)
const rows = new Float32Array(4 * own.from.length)
own.from.forEach((v, i) => rows.set([...p.subarray(3 * v, 3 * v + 3), v], 4 * i))
const { head, body } = writePieces(shape, own, new Uint8Array(rows.buffer), 16, MeshoptEncoder)

const shapeOf = ({ head, body }) => readied(readPieces(head), (from, to) => body.subarray(from, to))
const pieceOf = ({ read, taker, begin }, i) =>
  taker[i] < 0 ? read(-1)[i] : read(taker[i])[i - begin[taker[i]]]

// What is drawn, as triangles between the vertices of the whole shape.
function drawn(pieces, eye, slope) {
  const { taker, state } = pieces
  const out = []
  cut(pieces, ...eye, slope, (i) => {
    assert.ok(taker[i] < 0 || state[taker[i]] === 2, 'a piece that has not come')
    const { corner, rows } = pieceOf(pieces, i)
    const own = new Float32Array(rows.buffer)
    for (const c of corner) out.push(own[4 * c + 3])
  })
  return out
}
function closed(corners) {
  const edges = new Map()
  for (let t = 0; t < corners.length; t += 3)
    for (let k = 0; k < 3; k++) {
      const a = corners[t + k],
        b = corners[t + ((k + 1) % 3)]
      const e = `${Math.min(a, b)},${Math.max(a, b)}`
      edges.set(e, (edges.get(e) ?? 0) + (a < b ? 1 : -1))
    }
  return [...edges.values()].every((n) => !n)
}
const eye = [3, 0, 4.2]

test('A file gives back the same choice of the same triangles', () => {
  const pieces = shapeOf({ head, body })
  for (let s = 0; s < pieces.begin.length - 1; s++) open(pieces, s)
  for (const slope of [1e-9, 0.0005, 0.005]) {
    const first = []
    cut(shape, ...eye, slope, (i) => {
      for (let k = shape.first[i]; k < shape.first[i] + shape.count[i]; k++) first.push(shape.index[k])
    })
    // A triangle may begin at another corner.
    const name = (list) => {
      const all = []
      for (let t = 0; t < list.length; t += 3) {
        const c = list.slice(t, t + 3)
        const k = c.indexOf(Math.min(...c))
        all.push([c[k], c[(k + 1) % 3], c[(k + 2) % 3]].join())
      }
      return all.sort()
    }
    assert.deepEqual(name(drawn(pieces, eye, slope)), name(first))
  }
})

test('Whatever has come so far makes one closed shape', () => {
  const pieces = shapeOf({ head, body })
  let last = drawn(pieces, eye, 1e-9).length
  assert.ok(last > 0 && last < index.length / 4, `${last} corners first`)
  // The steps come in any order.
  const order = [...Array(pieces.begin.length - 1).keys()]
  for (let i = 0; i < order.length; i++) {
    const j = (i * 31) % order.length
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  for (const s of order) {
    open(pieces, s)
    const corners = drawn(pieces, eye, 1e-9)
    assert.ok(closed(corners), `open after ${s}`)
    assert.ok(corners.length >= last)
    last = corners.length
  }
  assert.equal(last, index.length)
})

test('Rounded numbers are as near as promised, the same in every piece, and take less room', () => {
  const step = 2 ** -10
  const round = writePieces(shape, own, new Uint8Array(rows.slice().buffer), 16, MeshoptEncoder, [
    { at: 0, size: 3, step, real: true },
  ])
  assert.ok(round.body.length < 0.8 * body.length)
  const then = shapeOf({ head, body }),
    now = shapeOf(round)
  const known = new Map()
  for (let i = 0; i < then.count.length; i++) {
    const a = pieceOf(then, i),
      b = pieceOf(now, i)
    assert.deepEqual(a.corner, b.corner)
    const [x, y] = [a, b].map(({ rows }) => new Float32Array(rows.buffer))
    for (let v = 0; v < x.length; v += 4) {
      assert.equal(x[v + 3], y[v + 3])
      const place = [...y.subarray(v, v + 3)]
      for (let k = 0; k < 3; k++) assert.ok(Math.abs(x[v + k] - place[k]) <= step / 2)
      const key = [...x.subarray(v, v + 3)].join()
      assert.deepEqual(known.get(key) ?? place, place)
      known.set(key, place)
    }
  }
})

test('What is too large for the steps stays as it is', () => {
  const step = 2 ** -30
  const same = writePieces(shape, own, new Uint8Array(rows.slice().buffer), 16, MeshoptEncoder, [
    { at: 0, size: 3, step, real: true },
  ])
  assert.deepEqual(same.body, body)
  assert.deepEqual(readPieces(same.head).grains, [])
})

test('A step can be read before the simpler ones, and little is kept of what was read', () => {
  const pieces = readPieces(head)
  const last = pieces.begin.length - 2
  const all = shapeOf({ head, body })
  const asked = []
  const read = reader(1)(pieces, (from, to) => (asked.push(from), body.subarray(from, to)))
  assert.deepEqual(read(last), all.read(last))
  const first = asked.length
  assert.ok(first > 2)
  read(last)
  assert.ok(asked.length === first, 'the last one read stays')
  read(-1)
  read(last)
  assert.ok(asked.length > first + 1)
})

test('Vertices that a simpler piece has are not written again', () => {
  const pieces = readPieces(head)
  const vertices = pieces.vertices.reduce((a, b) => a + b, 0)
  // Every vertex took more than this before.
  assert.ok(body.length / vertices < 8, `${body.length / vertices} bytes a vertex`)
})

test('Steps that nobody can come near enough to see are left out, and nothing else changes', () => {
  const slope = 4e-4
  // Nobody comes nearer than this to the middle.
  const near = 12
  const less = trimmed({ head, body }, (x, y, z, r, error) => {
    const away = near - Math.hypot(x, y, z) - r
    return away <= 0 || error > slope * away
  })
  assert.ok(less.body.length < 0.7 * body.length, `${less.body.length} of ${body.length} bytes`)
  const whole = shapeOf({ head, body }),
    trim = shapeOf(less)
  for (const shape of [whole, trim])
    for (let round = 0; round < 40; round++) for (let s = 0; s < shape.here.length; s++) open(shape, s)
  for (const eye of [
    [0, near, 0],
    [near, 0, 0],
    [0, -9, 9],
    [0, 40, 3],
  ]) {
    const [a, b] = [whole, trim].map((shape) => drawn(shape, eye, slope).sort().join())
    assert.equal(a, b)
  }
  assert.deepEqual(trimmed({ head, body }, () => true).body, body)
  assert.equal(readPieces(trimmed({ head, body }, () => false).head).begin.length, 1)
})
