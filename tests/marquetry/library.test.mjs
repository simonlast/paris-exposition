import assert from 'node:assert/strict'
import test from 'node:test'
import { gunzipSync, gzipSync } from 'node:zlib'
import * as T from 'three'
import { readPieces } from '../../src/marquetry/file.ts'
import { readFirst, writeFirst } from '../../src/marquetry/first.ts'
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
  // Half a file is none.
  await library.stock(1, joined(blocks[1]).slice(9))
  assert.equal(await library.stocked(1), 0)
  for (let i = 1; i < files.length; i++) await library.stock(i, joined(blocks[i]))
  assert.equal(await library.stocked(1), joined(blocks[1]).length)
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

// A file as a line brings it.
const comes = (file) => new Blob([file]).stream()

test('What the first view needs comes in one file, and only the rest is fetched', async () => {
  const pack = (file) =>
    Array.from({ length: Math.ceil(file.length / blockSize) }, (_, k) =>
      gzipSync(file.subarray(k * blockSize, (k + 1) * blockSize)),
    )
  const blocks = files.map((file, i) => (i ? pack(file) : []))
  const begin = joined(laid.begin(blocks.map((some) => some.map(({ length }) => length))))
  const packed = blocks.map(joined)
  const plain = await openLibrary(async () => begin)
  const { head, source } = plain.find(markOf(jobs[1]))
  const { at, begin: steps } = readPieces(head)
  const last = steps.length - 2
  const some = plain.blocksOf(source.where, at[steps[last]], at[steps[last + 1]])
  assert.ok(some.length)
  const file = writeFirst(
    new Map([[source.where[0], [last]]]),
    some.map(([i, k]) => [i, k, blocks[i][k]]),
  )
  let asked = 0
  const library = await openLibrary(async () => begin, {
    spans: async (i, from, to) => (asked++, packed[i].slice(from, to)),
    unpack: async (bytes) => new Uint8Array(gunzipSync(bytes)),
    given: readFirst(comes(file)),
  })
  assert.deepEqual([...(await readFirst(comes(file))).steps], [[source.where[0], [last]]])
  const { body } = cuts[1]
  const same = async (from, to) =>
    assert.ok(
      Buffer.from(await library.at(source.where).source(from, to)).equals(body.subarray(from, to)),
    )
  await same(at[steps[last]], at[steps[last + 1]])
  assert.equal(asked, 0)
  await same(0, body.length)
  assert.ok(asked)
})

test('The first view is read while its file still comes', async () => {
  const block = (n) => new Uint8Array(3000).fill(n)
  const file = writeFirst(new Map([[7, [0, 1]]]), [
    [1, 0, block(1)],
    [1, 4, block(2)],
    [2, 0, block(3)],
  ])
  const open = () => {
    let line
    const stream = new ReadableStream({ start: (c) => void (line = c) })
    return { line, coming: readFirst(stream, 50) }
  }
  const { line, coming } = open()
  for (let at = 0; at < file.length - 5000; at += 700)
    line.enqueue(file.slice(at, Math.min(at + 700, file.length - 5000)))
  const { steps, take } = await coming
  assert.deepEqual([...steps], [[7, [0, 1]]])
  assert.deepEqual(await take(1, 0), block(1))
  // Each is handed out once, and what the file has not is said at once.
  assert.equal(take(1, 0), undefined)
  assert.equal(take(9, 0), undefined)
  // The line falls silent. Nobody waits for ever.
  assert.equal(await take(1, 4), undefined)
  assert.equal(await take(2, 0), undefined)
  // It breaks off.
  const other = open()
  other.line.enqueue(file.slice(0, -10))
  other.line.close()
  const rest = await other.coming
  assert.deepEqual(await rest.take(1, 4), block(2))
  assert.equal(await rest.take(2, 0), undefined)
})
