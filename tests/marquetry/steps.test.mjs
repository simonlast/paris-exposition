import assert from 'node:assert/strict'
import test from 'node:test'
import { gunzipSync, gzipSync } from 'node:zlib'
import * as T from 'three'
import { reader, readPieces } from '../../src/marquetry/file.ts'
import { blockSize, layOut, markOf, openLibrary } from '../../src/marquetry/library.ts'
import { unpacked } from '../../src/marquetry/packed.ts'
import { prepare } from '../../src/marquetry/ready.ts'
import { cutShape } from '../../src/marquetry/shape.ts'
import { sharer, steps } from '../../src/marquetry/steps.ts'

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
async function apart(many, packs, spoil = (bytes) => bytes, keep = undefined) {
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
  const asked = [],
    sent = []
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
        // A port gives a copy.
        const copy = structuredClone(spoil(bytes))
        if (!('head' in need)) sent.push(copy)
        obey({ got: need.need, bytes: copy })
      },
      give: (id, read) => waiting.get(id)(read?.pieces),
      unpack,
      blocks: (file) => !!blocks[file]?.length,
      packs,
      keep,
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
  return { library, readers, read, asked, sent, under: () => under }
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

test('What was read stays, but of the blocks it was in only a quarter as much', async () => {
  const size = plain.slice(1, -1).reduce((sum, { length }) => sum + length, 0)
  const all = await apart(1, true, undefined, size)
  const wanted = stepsOf(all)
  const blocksAsked = async () => {
    const from = all.asked.length
    for (const { where, step } of wanted) assert.ok(await all.read(where, step))
    return all.asked.slice(from).filter((need) => 'block' in need)
  }
  const once = await blocksAsked()
  const each = new Set(once.map(({ file, block }) => `${file} ${block}`)).size
  // Neighbours lie together, so few are needed again after a while.
  assert.ok(once.length < 1.5 * each, `${once.length} for ${each}`)
  // All of them would fit.
  assert.ok((await blocksAsked()).length > each / 4)
})

test('What came over the line is let go of as soon as it is read', async () => {
  const all = await apart(2, true)
  const steps = stepsOf(all)
  // Two readers may wait for the same block, which the library then asks for once.
  assert.ok((await Promise.all(steps.map(({ where, step }) => all.read(where, step)))).every(Boolean))
  assert.ok(all.sent.length > 10)
  assert.ok(all.sent.every(({ buffer }) => buffer.detached))
})
