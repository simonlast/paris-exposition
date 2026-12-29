import assert from 'node:assert/strict'
import test from 'node:test'
import { gunzipSync, gzipSync } from 'node:zlib'
import { MeshoptEncoder } from 'meshoptimizer/encoder'
import * as T from 'three'
import { alone, reader, readPieces } from '../../src/marquetry/file.ts'
import { blockSize, layOut, markOf, openLibrary } from '../../src/marquetry/library.ts'
import { unpacked } from '../../src/marquetry/packed.ts'
import { prepare } from '../../src/marquetry/ready.ts'
import { cutShape } from '../../src/marquetry/shape.ts'
import { shared, sharer, steps } from '../../src/marquetry/steps.ts'

const jobs = [1, 5, 9].map((radius) => prepare(new T.IcosahedronGeometry(radius, 40)).job)
const cuts = await Promise.all(jobs.map((job) => cutShape(job)))
const laid = layOut(
  jobs.map((job, i) => ({ mark: markOf(job), cut: cuts[i], at: [40 * i, 0, -7], scale: 1 })),
  60000,
)
const plain = laid.files.map((parts) => new Uint8Array(Buffer.concat(parts)))
// Every other file comes in packed blocks, the last one whole.
const blocks = plain
  .slice(0, -1)
  .map((file, i) =>
    i
      ? Array.from({ length: Math.ceil(file.length / blockSize) }, (_, k) =>
          gzipSync(file.subarray(k * blockSize, (k + 1) * blockSize)),
        )
      : [],
  )
const unpack = async (bytes) => new Uint8Array(gunzipSync(bytes))

/** A library whose steps are read by `many`, as the workers do it. `spoil` changes a block that comes. */
async function apart(many, packs, spoil = (bytes) => bytes) {
  const first = new Uint8Array(
    Buffer.concat(laid.begin(blocks.map((some) => some.map((b) => b.length)))),
  )
  const kept = new Map()
  const library = await openLibrary(async (i) => (i ? plain[i] : first), {
    unpack,
    spans: async (i, from, to) => new Uint8Array(Buffer.concat(blocks[i]).subarray(from, to)),
    kept: Promise.resolve({
      has: () => false,
      get: (...at) => kept.get(at.slice(0, 2).join()),
      put: (file, k, bytes) => void kept.set([file, k].join(), bytes),
      drop: (file, k) => void kept.delete([file, k].join()),
    }),
  })
  const waiting = new Map()
  const asked = []
  let under = 0
  const readers = Array.from({ length: many }, () => {
    const obey = steps({
      async tell(need) {
        if ('read' in need) return void under--
        if ('broken' in need) return library.broken(...need.broken)
        asked.push(need)
        const bytes =
          'head' in need
            ? new Uint8Array(library.at(need.head).head.buffer)
            : 'block' in need
              ? await library.block(need.file, need.block)
              : await library.at(need.where).source(need.from, need.to)
        obey({ got: need.need, bytes: spoil(bytes) })
      },
      give: (id, read) => waiting.get(id)(read?.pieces),
      unpack,
      blocks: (file) => !!blocks[file]?.length,
      packs,
    })
    return obey
  })
  const share = sharer(many)
  let ids = 0
  const read = (where, step) =>
    new Promise((done) => {
      under++
      waiting.set(ids, (pieces) => (share.done(where), done(pieces)))
      readers[share.give(where)]({ read: ids++, where, step })
    })
  return { library, readers, read, asked, under: () => under }
}
const stepsOf = ({ library }) =>
  library.all().flatMap((where) => {
    const { begin } = readPieces(library.at(where).head)
    return Array.from({ length: begin.length - 1 }, (_, step) => ({ where, step }))
  })

for (const packs of [false, true])
  test(`Several readers give the same steps as one, ${packs ? 'packed' : 'as they are'}`, async () => {
    const all = await apart(3, packs)
    const wanted = stepsOf(all)
    assert.ok(wanted.length > 60)
    const got = await Promise.all(wanted.map(({ where, step }) => all.read(where, step)))
    const readOf = reader()
    const shapes = new Map()
    for (const [i, { where, step }] of wanted.entries()) {
      if (!shapes.has(where)) {
        const { head, source } = all.library.at(where)
        shapes.set(where, readOf(readPieces(head), source))
      }
      const right = await shapes.get(where)(step)
      right.forEach(({ rows, corner }, k) => {
        if (packs)
          return assert.deepEqual(
            unpacked(got[i], got[i].at[k]).subarray(0, rows.length / 4),
            new Uint32Array(rows.buffer, 0, rows.length / 4),
          )
        assert.deepEqual(got[i][k].rows, rows)
        assert.deepEqual(got[i][k].corner, corner)
      })
    }
    assert.equal(all.under(), 0)
  })

test('A shape stays with one reader, whoever has least to do gets the next, and an old one goes anew', () => {
  const { give, done } = sharer(3, 50)
  assert.deepEqual([give([1]), give([1]), give([2]), give([3]), give([4])], [0, 0, 1, 2, 1])
  // The first reader is through, but what it began stays there.
  done([1], 2)
  assert.equal(give([2]), 1)
  assert.equal(give([5]), 0)
  assert.equal(give([1], 60), 0)
  // The second shape still waits, the third doesn't.
  done([3])
  assert.equal(give([2]), 1)
  assert.equal(give([6]), 2)
  done([1], 60)
  done([5])
  assert.equal(give([3]), 0)
})

test('Steps read early are handed over when they are asked for, each once', async () => {
  const all = await apart(1, false)
  const { where, step } = stepsOf(all)[0]
  all.readers[0]({ early: [[where, [step]]] })
  const [first, second] = [await all.read(where, step), await all.read(where, step)]
  assert.ok(first.length)
  assert.deepEqual(second[0].rows, first[0].rows)
  all.readers[0]({ late: true })
  assert.ok(await all.read(where, step))
})

test('A block that came broken is fetched anew by whoever asks again', async () => {
  let spoilt = 1
  const all = await apart(2, false, (bytes) =>
    bytes[0] === 31 && spoilt-- > 0 ? bytes.slice(9) : bytes,
  )
  const wanted = stepsOf(all)
  const once = await Promise.all(wanted.map(({ where, step }) => all.read(where, step)))
  assert.ok(once.some((got) => !got))
  const again = await Promise.all(wanted.map(({ where, step }) => all.read(where, step)))
  assert.ok(again.every(Boolean))
})

test('A step that lies in the store of what places share is read from there, and from the library if that fails', async () => {
  await MeshoptEncoder.ready
  const { library } = await apart(1, false)
  const where = library.all()[2]
  const { head, source } = library.at(where)
  const pieces = readPieces(head)
  const step = pieces.begin.length - 2,
    from = pieces.begin[step],
    to = pieces.begin[step + 1]
  const right = await reader()(pieces, source)(step)
  const half = right.length >> 1
  assert.ok(half)
  const parts = [right.slice(0, half), right.slice(half)].map((some) =>
    gzipSync(Buffer.concat(some.map((piece) => Buffer.from(alone(piece, pieces, MeshoptEncoder))))),
  )
  const lies = [
    { part: 0, from: 0, which: Array.from({ length: half }, (_, i) => from + i) },
    { part: 1, from: 0, which: Array.from({ length: to - from - half }, (_, i) => from + half + i) },
  ]
  for (const there of [true, false]) {
    const needs = []
    const got = await new Promise((done) => {
      const obey = steps({
        async tell(need) {
          if ('read' in need) return
          needs.push(need)
          if ('parts' in need)
            return obey({
              all: need.parts.map(([id, part]) => [id, there ? new Uint8Array(parts[part]) : undefined]),
            })
          const bytes =
            'head' in need
              ? new Uint8Array(library.at(need.head).head.buffer)
              : 'block' in need
                ? await library.block(need.file, need.block)
                : await library.at(need.where).source(need.from, need.to)
          obey({ got: need.need, bytes: bytes || undefined })
        },
        give: (_, read) => done(read.pieces),
        unpack,
        blocks: (file) => !!blocks[file]?.length,
      })
      obey({ read: 0, where, step, lies })
    })
    assert.deepEqual(
      needs.flatMap(({ parts, of }) => (of === shared ? parts.map(([, part]) => part) : [])),
      [0, 1],
    )
    assert.equal(
      needs.some((need) => 'block' in need || 'where' in need),
      !there,
    )
    assert.equal(got.length, right.length)
    for (const [k, { rows, corner }] of right.entries()) {
      assert.deepEqual(got[k].rows, rows)
      assert.deepEqual(got[k].corner, corner)
    }
  }
})
