import assert from 'node:assert/strict'
import test from 'node:test'
import { gunzipSync, gzipSync } from 'node:zlib'
import * as T from 'three'
import { readPieces } from '../../src/marquetry/file.ts'
import { packHeads, rounded, unpackHeads } from '../../src/marquetry/heads.ts'
import { blockSize, layOut, markOf, openLibrary } from '../../src/marquetry/library.ts'
import { prepare } from '../../src/marquetry/ready.ts'
import { cutShape } from '../../src/marquetry/shape.ts'

const ball = (radius) => prepare(new T.IcosahedronGeometry(radius, 40)).job
const jobs = [ball(1), ball(9), prepare(new T.PlaneGeometry(1, 1)).job]
const cuts = [await cutShape(jobs[0]), await cutShape(jobs[1]), undefined]
const joined = (parts) => new Uint8Array(Buffer.concat(parts))
const laid = layOut(
  jobs.map((job, i) => ({ mark: markOf(job), cut: cuts[i], at: [40 * i, 0, -7], scale: 1 })),
  60000,
)
const files = laid.files.map(joined)

test('A library gives back every byte, whatever is asked for', async () => {
  assert.ok(files.length > 3)
  const library = await openLibrary(async (i) => files[i], { keep: 100000 })
  for (const i of [0, 1]) {
    const { head, source } = library.find(markOf(jobs[i]))
    const { body } = cuts[i]
    assert.deepEqual(head, rounded(cuts[i].head))
    for (const [a, b] of [
      [0, 100],
      [body.length >> 1, body.length],
      [0, body.length],
    ])
      assert.ok(Buffer.from(await source(a, b)).equals(body.subarray(a, b)))
  }
  assert.ok(library.has(markOf(jobs[2])))
  assert.equal(library.find(markOf(jobs[2])), undefined)
  assert.ok(!library.has(markOf(ball(2))))
})

test('The first file is enough for the simplest pieces', async () => {
  const asked = new Set()
  const library = await openLibrary(async (i) => (asked.add(i), files[i]))
  const { head, source } = library.find(markOf(jobs[1]))
  // Where the simplest pieces end.
  await source(0, head[5 + 4 * head[4] + head[2]])
  assert.deepEqual([...asked], [0])
})

test('A shape is known again if its numbers differ in their last bits, and others are not', async () => {
  const library = await openLibrary(async (i) => files[i])
  const near = ball(1)
  for (const { array } of near.numbers)
    for (let i = 0; i < array.length; i++) array[i] += (i % 2 ? 1 : -1) * 1e-7
  assert.deepEqual(library.find(markOf(near))?.head, rounded(cuts[0].head))
  const other = ball(1)
  for (let i = 0; i < other.numbers[0].array.length; i++) other.numbers[0].array[i] *= 1.001
  assert.ok(!library.has(markOf(other)))
  assert.ok(!library.has(markOf({ ...jobs[0], massed: true })))
})

test('What is rough in the largest copy of a shape lies in the first files, and they say so', async () => {
  // The small ball stands there nine times as large, so its steps are as rough as those of the large one.
  const scales = [9, 1, 1]
  const laid = layOut(
    jobs.map((job, i) => ({ mark: markOf(job), cut: cuts[i], at: [0, 0, 0], scale: scales[i] })),
    20000,
  )
  const blocks = laid.files.map((parts, i) => (i ? [joined(parts).length] : []))
  const library = await openLibrary(async () => joined(laid.begin(blocks)))
  const { reach } = library
  assert.equal(reach.length, laid.files.length)
  for (const metres of [1, 0.25, 0.0625]) {
    const last = reach.findLastIndex((off) => off > metres)
    assert.ok(
      reach.slice(1, last).every((off) => off > metres),
      `none finer than ${metres} m in between`,
    )
    for (const k of [0, 1]) {
      const { source } = library.find(markOf(jobs[k]))
      const { at, begin, steps } = readPieces(cuts[k].head)
      for (let s = 0; s + 1 < begin.length; s++) {
        if (steps[5 * s + 4] * scales[k] <= metres * 1.01) continue
        const parts = library.blocksOf(source.where, at[begin[s]], at[begin[s + 1]])
        assert.ok(parts.length && parts.every(([file]) => file <= last), `step ${s} of ball ${k}`)
      }
    }
  }
})

test('A piece needs no other blocks than those that it lies in', async () => {
  const library = await openLibrary(async () => files[0])
  for (const job of [jobs[0], jobs[1]]) {
    const { source } = library.find(markOf(job))
    const end = source.where.at(-3)
    for (let from = source.where[2]; from < end; from += 997) {
      const at = source.lies(from)
      const block = [Math.floor(at / 2 ** 32), Math.floor((at % 2 ** 32) / blockSize)]
      assert.deepEqual(library.blocksOf(source.where, from, from + 1), [block])
    }
  }
})

test('Only the blocks that hold a piece are fetched, and neighbours come together', async () => {
  const blocks = files.map((file, i) =>
    i
      ? Array.from({ length: Math.ceil(file.length / blockSize) }, (_, k) =>
          gzipSync(file.subarray(k * blockSize, (k + 1) * blockSize)),
        )
      : [],
  )
  const begin = joined(laid.begin(blocks.map((some) => some.map(({ length }) => length))))
  const packed = blocks.map(joined)
  // Together they are still one packed file.
  for (let i = 1; i < files.length; i++) assert.ok(gunzipSync(packed[i]).equals(files[i]))
  let asks = []
  let away = false
  const library = await openLibrary(
    async (i) => {
      assert.equal(i, 0)
      return begin
    },
    {
      keep: 4 * blockSize,
      spans: async (i, from, to) => {
        asks.push([i, from, to])
        if (away) throw Error('Away')
        return packed[i].slice(from, to)
      },
      unpack: async (bytes) => new Uint8Array(gunzipSync(bytes)),
    },
  )
  const { source } = library.find(markOf(jobs[1]))
  const { body } = cuts[1]
  const end = body.length
  const same = async (a, b) =>
    assert.ok(Buffer.from(await source(a, b)).equals(body.subarray(a, b)), `${a} to ${b}`)
  await same(end - 100, end)
  assert.equal(asks.length, 1)
  assert.ok(asks[0][2] - asks[0][1] <= blockSize)
  // It is still there.
  await same(end - 50, end)
  assert.equal(asks.length, 1)
  asks = []
  await Promise.all([same(0, end), same(end >> 2, end), same(end >> 1, end - 7)])
  const bytes = asks.reduce((sum, [, from, to]) => sum + to - from, 0)
  assert.ok(bytes <= packed.reduce((sum, { length }) => sum + length, 0), 'nothing comes twice')
  assert.ok(asks.length < blocks.flat().length, 'neighbours come in one go')
  for (let i = 0; i < 40; i++) {
    const a = Math.floor((end * ((i * 7) % 40)) / 40)
    await same(a, Math.min(end, a + 1 + 977 * i))
  }
  // What failed is asked for again.
  away = true
  await assert.rejects(source(0, end))
  away = false
  await same(0, end)
})

test('A file that came ahead is not fetched again', async () => {
  const blocks = files.map((file, i) =>
    i
      ? Array.from({ length: Math.ceil(file.length / blockSize) }, (_, k) =>
          gzipSync(file.subarray(k * blockSize, (k + 1) * blockSize)),
        )
      : [],
  )
  const begin = joined(laid.begin(blocks.map((some) => some.map(({ length }) => length))))
  const store = new Map()
  let asked = 0
  const library = await openLibrary(async () => begin, {
    spans: async (i, from, to) => (asked++, joined(blocks[i]).slice(from, to)),
    unpack: async (bytes) => new Uint8Array(gunzipSync(bytes)),
    kept: Promise.resolve({
      has: (file, k, size) => store.get(`${file} ${k}`)?.length === size,
      get: (file, k) => store.get(`${file} ${k}`),
      put: (file, k, packed) => store.set(`${file} ${k}`, packed.slice()),
    }),
  })
  blocks.forEach((some, i) => some.forEach((packed, k) => store.set(`${i} ${k}`, packed)))
  const { source } = library.find(markOf(jobs[1]))
  const { body } = cuts[1]
  assert.ok(Buffer.from(await source(0, body.length)).equals(body))
  assert.equal(asked, 0)
})

test('Heads take little room, and still hold what they held', async () => {
  const given = cuts.filter(Boolean).map(({ head }) => head)
  const heads = given.map(rounded)
  // Rounded again they stay as they are, or a shape would change from build to build.
  assert.deepEqual(heads.map(rounded), heads)
  const packed = packHeads(heads)
  assert.deepEqual(unpackHeads(packed), Uint32Array.from(heads.flatMap((head) => [...head])))
  assert.ok(
    gzipSync(packed).length <
      gzipSync(joined(given.map(({ buffer }) => Buffer.from(buffer)))).length * 0.6,
  )
  heads.forEach((head, i) => {
    const old = readPieces(given[i]),
      { ball, steps, step, begin } = readPieces(head)
    const holds = (a, b, at, to = at) => {
      const away = Math.hypot(a[at] - b[to], a[at + 1] - b[to + 1], a[at + 2] - b[to + 2])
      assert.ok(a[at + 3] >= (away + b[to + 3]) * (1 - 1e-6))
      assert.ok(a[at + 3] <= (away + b[to + 3]) * 1.05 + 0.01)
    }
    for (let k = 0; k < ball.length; k += 4) holds(ball, old.ball, k)
    for (let s = 0; s + 1 < begin.length; s++) {
      assert.ok(steps[5 * s + 4] >= old.steps[5 * s + 4])
      for (let k = begin[s]; k < begin[s + 1]; k++) {
        const finer = step[k]
        if (finer < 0) continue
        const [a, b] = [5 * s, 5 * finer]
        const away = Math.hypot(...[0, 1, 2].map((c) => steps[a + c] - steps[b + c]))
        assert.ok(steps[a + 3] >= away + steps[b + 3] - 1e-6 && steps[a + 4] >= steps[b + 4])
      }
    }
  })
})
