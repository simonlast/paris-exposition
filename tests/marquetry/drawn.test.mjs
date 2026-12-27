import assert from 'node:assert/strict'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { MeshoptEncoder } from 'meshoptimizer/encoder'
import * as T from 'three'
import { drawnOf, firstRound, readDrawn, standing, writeDrawn } from '../../src/marquetry/drawn.ts'
import { readAlone, reader, readPieces, ready } from '../../src/marquetry/file.ts'
import { readingApart } from '../../src/marquetry/reading.ts'
import { cutShape, jobOf } from '../../src/marquetry/shape.ts'
import { sheetOf } from '../../src/marquetry/sheet.ts'
import { storeOf } from '../../src/marquetry/store.ts'
import { outlinesOf } from '../../tools/outlineFile.mjs'
import { card } from './card.mjs'

await Promise.all([ready, MeshoptEncoder.ready])
const ball = new T.SphereGeometry(1, 160, 120)
const { head, body } = await cutShape(jobOf(ball, 0, ball.index.count, 1, sheetOf(ball).layout))
const pieces = readPieces(head.slice())
const inMemory = (from, to) => body.subarray(from, to)
const stepOf = reader()(pieces, inMemory)
const takerOf = (i) => pieces.begin.findLastIndex((from) => from <= i)
const finest = pieces.begin.length - 2
const all = standing(pieces, [finest])
const rough = standing(pieces, [all.at(-2)])
const fine = all.filter((s) => !rough.includes(s))

const mark = { name: 'ball', numbers: [1] }
const whereOf = ({ name }) => (name === 'ball' ? [7] : undefined)
const lot = (steps, before) => ({
  mark,
  steps,
  pieces,
  drawn: async () =>
    Promise.all(
      drawnOf(pieces, steps, before).map(async (i) => {
        const s = takerOf(i)
        return (await stepOf(s))[i - pieces.begin[s]]
      }),
    ),
})
const file = await writeDrawn([lot(rough, []), lot(fine, rough)], MeshoptEncoder, (bytes) => bytes)
const open = (some = file) => readDrawn(new Blob([some]).stream(), whereOf, (bytes) => bytes)

const settled = async (store) => {
  for (let i = 0; i < 40; i++) {
    store.load(4e6)
    await new Promise((done) => setTimeout(done))
  }
}
async function shop(cut) {
  const store = storeOf(card(), 31, 512 * 2 ** 20)
  store.reader = {
    moved() {},
    turned() {},
    uses: () => false,
    heard: () => 0,
    wants: () => ({ above: new Float64Array(37), floor: 1, around: new Float64Array(37) }),
  }
  const shape = await store.add(head.slice(), Object.assign(inMemory.bind(null), { cut }))
  return { store, shape }
}

test('Pieces of a place are the same to the last bit when they are read alone', async () => {
  const { drawn, part, whole } = await open()
  await whole
  const lots = drawn.get(7)
  assert.deepEqual(
    lots.map(({ steps }) => steps),
    [rough, fine],
  )
  let before = []
  for (const { steps, chunks } of lots) {
    const which = drawnOf(pieces, steps, before)
    before = [...before, ...steps]
    let at = 0
    for (const [n, from, many] of chunks) {
      const own = which.slice(at, (at += many))
      for (const [k, { rows, corner }] of readAlone(pieces, own, await part(n), from).entries()) {
        const s = takerOf(own[k])
        const same = (await stepOf(s))[own[k] - pieces.begin[s]]
        assert.deepEqual(rows, same.rows)
        assert.deepEqual(corner, same.corner)
      }
    }
    assert.equal(at, which.length)
  }
  // What others replace at once is not in there.
  const many = lots.flatMap(({ chunks }) => chunks).reduce((sum, [, , n]) => sum + n, 0)
  assert.ok(many < all.reduce((sum, s) => sum + pieces.begin[s + 1] - pieces.begin[s], 0))
})

test('It is known with which part the first picture is complete', () => {
  const lot = (...parts) => ({ steps: [0], chunks: parts.map((part) => [part, 0, 1]) })
  const drawn = new Map([
    [1, [lot(0, 1), lot(4)]],
    [2, [lot(1, 2), lot(3)]],
    [3, [lot(5)]],
  ])
  assert.equal(firstRound(drawn), 2)
  assert.equal(firstRound(new Map()), -1)
})

test('A shape comes from the file of a place, and whatever breaks off comes as ever', async () => {
  const { drawn, part } = await open()
  let broken = false
  const cut = async ({ part: n, from, which }) => {
    if (broken) throw Error('It broke off')
    return readAlone(pieces, which, await part(n), from)
  }
  const { store, shape } = await shop(cut)
  store.bringDrawn(1, () => drawn.get(7), true)
  assert.ok(store.waits())
  // Nobody asks for them a second time.
  assert.ok(all.every((s) => shape.state[s] === 1))
  await settled(store)
  assert.ok(all.every((s) => shape.here[s]))
  assert.equal(store.waits(), false)
  // Whoever comes back finds all of it there.
  store.bringDrawn(2, () => drawn.get(7), true)
  assert.equal(store.waits(), false)

  broken = true
  const other = await shop(cut)
  other.store.bringDrawn(1, () => drawn.get(7))
  await settled(other.store)
  assert.equal(other.store.waits(), false)
  assert.ok(all.every((s) => !other.shape.state[s]))
  other.store.bring(() => all)
  await settled(other.store)
  assert.ok(all.every((s) => other.shape.here[s]))
})

test('The outlines of all come beside the file of a place, and nobody has to wait for them', async () => {
  const { drawn, part } = await open()
  let hand = () => {}
  const late = new Promise((done) => (hand = done))
  const { store, shape } = await shop(async ({ of, part: n, from, which }) => {
    if (!of) await late
    return readAlone(pieces, which, await part(n), from)
  })
  const outlines = [drawn.get(7)[0]]
  store.bringDrawn(0, () => outlines)
  // Whoever misses some meanwhile still asks for it.
  assert.ok(rough.every((s) => !shape.state[s]))
  store.bringDrawn(1, () => drawn.get(7))
  store.bringDrawn(2, () => drawn.get(7))
  await settled(store)
  assert.ok(all.every((s) => shape.here[s]))
  assert.ok(store.waits())
  hand()
  await settled(store)
  assert.equal(store.waits(), false)
  assert.ok(all.every((s) => shape.here[s]))

  // By themselves they are there as well, and what was asked for one by one does no harm.
  const other = await shop(async ({ part: n, from, which }) =>
    readAlone(pieces, which, await part(n), from),
  )
  other.store.bringDrawn(0, () => outlines)
  other.store.bring(() => rough.slice(0, 1))
  await settled(other.store)
  assert.equal(other.store.waits(), false)
  assert.ok(rough.every((s) => other.shape.here[s]))
})

test('What was asked for before the file told that it has it does not come twice', async () => {
  const { drawn, part } = await open()
  const { store, shape } = await shop(async ({ part: n, from, which }) =>
    readAlone(pieces, which, await part(n), from),
  )
  // Those that have set out are given up, and what comes of them all the same does no harm.
  const ends = new Map(),
    ranks = []
  shape.read = (s, by) => {
    ranks.push([s, by])
    if (!ends.has(s)) ends.set(s, Promise.withResolvers())
    return ends.get(s).promise
  }
  store.bring(() => all)
  store.load(1)
  assert.equal(ends.size, all.length)
  store.bring(() => [])
  store.bringDrawn(1, () => drawn.get(7))
  assert.deepEqual(
    ranks.filter(([, by]) => !by).map(([s]) => s),
    all,
  )
  ends.get(all[0]).resolve(await stepOf(all[0]))
  ends.get(all[1]).reject(new DOMException('Nobody wants it any more', 'AbortError'))
  // Gaps are filled later, and that is another question.
  ends.set(all[1], { promise: stepOf(all[1]) })
  await settled(store)
  assert.ok(all.every((s) => shape.here[s]))
  for (const s of all.slice(2)) ends.get(s).resolve(await stepOf(s))
  await settled(store)
  assert.equal(store.waits(), false)
  assert.ok(all.every((s) => shape.here[s] && shape.state[s] === 2))

  // Those that wait for their turn never set out.
  const other = await shop(async ({ part: n, from, which }) =>
    readAlone(pieces, which, await part(n), from),
  )
  const read = other.shape.read
  let alone = 0
  other.shape.read = (...a) => (alone++, read(...a))
  other.store.bring(() => all)
  other.store.bringDrawn(1, () => drawn.get(7))
  await settled(other.store)
  assert.equal(alone, 0)
  assert.ok(all.every((s) => other.shape.here[s]))
})

test('Whoever asks again for the same file loses nothing of what is on its way', async () => {
  const { drawn, part } = await open()
  let cuts = 0
  const { store, shape } = await shop(async ({ part: n, from, which }) => {
    cuts++
    return readAlone(pieces, which, await part(n), from)
  })
  store.bringDrawn(1, () => drawn.get(7))
  const once = cuts
  store.bringDrawn(1, () => drawn.get(7), true)
  assert.equal(cuts, once)
  await settled(store)
  assert.ok(all.every((s) => shape.here[s]))
})

test('The file of a place is asked for once, and again only if it did not come', async (t) => {
  const posted = []
  const workers = []
  globalThis.Worker = class {
    constructor() {
      workers.push(this)
    }
    postMessage = (data) => 'place' in data && posted.push(data)
    terminate() {}
  }
  globalThis.document = { baseURI: 'https://fair.test/' }
  t.after(() => {
    delete globalThis.Worker
    delete globalThis.document
  })
  const { goTo } = readingApart([], new Promise(() => {}))
  const answer = (steps) => workers[0].onmessage({ data: { steps: new Map(), ...steps } })
  const first = goTo('a.bin')
  assert.equal(goTo('a.bin'), first)
  answer({ of: 1, drawn: new Map() })
  await first
  assert.equal(goTo('a.bin'), first)
  goTo('b.bin')
  answer({ of: 2 })
  await new Promise((done) => setTimeout(done))
  goTo('b.bin')
  assert.deepEqual(
    posted.map(({ place, of }) => [place.slice(-5), of]),
    [
      ['a.bin', 1],
      ['b.bin', 2],
      ['b.bin', 3],
    ],
  )
})

test('The file of outlines takes along what a shape needs to look like itself', async () => {
  const errorOf = (s) => pieces.steps[5 * s + 4]
  const errors = [...pieces.begin.slice(1).keys()].map(errorOf).sort((a, b) => b - a)
  const metres = errors[errors.length >> 1]
  const library = {
    named: () => [[mark, [7]]],
    where: whereOf,
    at: () => ({ head: head.slice(), source: inMemory }),
  }
  const stepsIn = async (more) => {
    const bytes = await outlinesOf(library, [], more)
    const { drawn } = await readDrawn(
      new Blob([bytes]).stream(),
      whereOf,
      async (packed) => new Uint8Array(gunzipSync(packed)),
    )
    return [...drawn.values()].flat().flatMap(({ steps }) => steps)
  }
  const without = await stepsIn({ marks: [], metres: [], door: [] })
  const other = { name: 'gone', numbers: [2] }
  const along = await stepsIn({ marks: [other, mark], metres: [0, metres], door: [1] })
  assert.ok(along.length > without.length)
  for (const s of pieces.begin.slice(1).keys())
    if (errorOf(s) >= metres) assert.ok(along.includes(s), `step ${s} is off by ${errorOf(s)}`)
  assert.ok(along.length < pieces.begin.length - 1, 'and not the finest')
})
