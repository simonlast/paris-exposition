import assert from 'node:assert/strict'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { MeshoptEncoder } from 'meshoptimizer/encoder'
import * as T from 'three'
import {
  drawnOf,
  firstOf,
  firstRound,
  readDrawn,
  standing,
  writeDrawn,
} from '../../src/marquetry/drawn.ts'
import { readAlone, reader, readPieces, ready } from '../../src/marquetry/file.ts'
import { readingApart } from '../../src/marquetry/reading.ts'
import { cutShape, jobOf } from '../../src/marquetry/shape.ts'
import { sheetOf } from '../../src/marquetry/sheet.ts'
import { offWithout, storeOf } from '../../src/marquetry/store.ts'
import { filled } from '../../tools/filled.mjs'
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
const lot = (steps, before, round) => ({
  mark,
  steps,
  round,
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

test('Whoever never shows more than the first picture hears of nothing else', () => {
  const lot = (part, round) => ({ steps: [part], chunks: [[part, 0, 1]], round })
  const some = firstOf(
    new Map([
      [1, [lot(0), lot(4)]],
      // All of this one is for the finer picture.
      [2, [lot(3)]],
      [3, [lot(1, 0), lot(2, 1), lot(5, 2)]],
    ]),
  )
  assert.deepEqual(
    [...some].map(([where, lots]) => [where, lots.map(({ steps, round }) => [steps[0], round])]),
    [
      [1, [[0, 0]]],
      [3, [[1, 0]]],
    ],
  )
})

test('Where a visit begins, nobody waits for the last touch', async () => {
  const first = standing(pieces, [rough.at(-2)])
  const second = rough.filter((s) => !first.includes(s))
  assert.ok(first.length && second.length)
  const some = [lot(first, [], 0), lot(second, first, 1), lot(fine, rough, 2)]
  const { drawn, part } = await open(await writeDrawn(some, MeshoptEncoder, (bytes) => bytes))
  assert.equal(firstRound(drawn), Math.max(...drawn.get(7)[0].chunks.map(([part]) => part)))
  // Each round comes when it is let go.
  const come = []
  const go = [0, 1, 2].map((i) => new Promise((done) => (come[i] = done)))
  let asked = 0
  const roundOf = drawn.get(7).flatMap(({ round, chunks }) => chunks.map(() => round))
  const { store, shape } = await shop(async ({ part: n, from, which }) => {
    await go[roundOf[asked++]]
    return readAlone(pieces, which, await part(n), from)
  })
  store.bringDrawn(1, () => drawn.get(7))
  const told = () => [store.begins(), store.lacks(), store.arrives()]
  assert.deepEqual(told(), [true, true, true])
  const after = []
  for (const go of come) {
    go()
    await settled(store)
    after.push(told())
  }
  assert.deepEqual(after, [
    [false, true, true],
    [false, false, true],
    [false, false, false],
  ])
  assert.ok(all.every((s) => shape.here[s]))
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

test('Gaps that have too much drawn are filled whatever else is missing, but only where they cost', async () => {
  const { drawn, part } = await open()
  for (const [burdened, near] of [
    [true, false],
    [true, true],
    [false, false],
  ]) {
    const { store, shape } = await shop(async ({ part: n, from, which }) =>
      readAlone(pieces, which, await part(n), from),
    )
    let heard = 0
    // With `near` all of it is needed as fine as it is drawn.
    Object.assign(store.reader, { uses: () => near, heard: () => heard })
    store.burdened = burdened
    store.mends = false
    // Another shape is missed all the time and never comes.
    let comes = true
    const other = await store.add(head.slice(), (...at) =>
      comes ? inMemory(...at) : new Promise(() => {}),
    )
    comes = false
    store.bringDrawn(1, () => drawn.get(7))
    const lean = () => !!shape.lean?.some((on) => on)
    let had = false
    for (let i = 0; i < 50; i++, heard++) {
      store.ask(other, all[i % all.length], 50)
      store.load(4e6)
      had ||= lean()
      await new Promise((done) => setTimeout(done))
    }
    assert.ok(had)
    assert.equal(lean(), !burdened || near)
    assert.equal(store.gaps(), !burdened || near)
  }
})

test('What many copies draw too fine is mended first, even if one of them is needed so fine', async () => {
  const { drawn, part } = await open()
  for (const near of [false, true]) {
    const cut = async ({ part: n, from, which }) => readAlone(pieces, which, await part(n), from)
    const { store, shape: house } = await shop(cut)
    const sprig = await store.add(head.slice(), Object.assign(inMemory.bind(null), { cut }))
    sprig.copies = 20_000
    // A house has more bytes to it.
    house.bytes.forEach((n, s) => (house.bytes[s] = 50 * n))
    let heard = 0
    Object.assign(store.reader, { uses: () => near, heard: () => heard })
    store.mends = false
    store.bringDrawn(1, () => drawn.get(7))
    const lean = (shape) => !!shape.lean?.some((on) => on)
    await settled(store)
    assert.ok(lean(house) && lean(sprig))
    store.burdened = true
    const mended = []
    for (let i = 0; i < 50; i++, heard++) {
      store.load(4e6)
      await new Promise((done) => setTimeout(done))
      for (const [name, shape] of Object.entries({ house, sprig }))
        if (!lean(shape) && !mended.includes(name)) mended.push(name)
    }
    assert.deepEqual(mended, near ? ['sprig'] : ['sprig', 'house'])
  }
})

test('What very many copies draw too fine does not wait until the card tells of too much', async () => {
  const { drawn, part } = await open()
  for (const [copies, mends, arriving] of [
    [1, true, false],
    [20_000, true, false],
    [20_000, true, true],
    [20_000, false, false],
  ]) {
    const { store, shape } = await shop(async ({ part: n, from, which }) =>
      readAlone(pieces, which, await part(n), from),
    )
    let heard = 0
    Object.assign(store.reader, { heard: () => heard })
    Object.assign(store, { mends, arriving })
    shape.copies = copies
    store.bringDrawn(1, () => drawn.get(7))
    let had = false
    // Not so long that nobody waits for anything any more.
    for (let i = 0; i < 40; i++, heard++) {
      store.load(4e6)
      had ||= store.gaps()
      await new Promise((done) => setTimeout(done))
    }
    assert.ok(had)
    assert.equal(store.gaps(), copies === 1 || !mends || arriving)
  }
})

// A page three times slower has a third of the pictures, and in each a third of the work gets done.
// What a view misses once waited for eight seconds behind a large file there.
async function slowly(t, costs, each) {
  const { drawn, part } = await open()
  const { store, shape: other } = await shop()
  // Fifty shapes whose pieces are all at hand, and one that a view misses far more.
  const cut = async ({ part: n, from, which }) => readAlone(pieces, which, await part(n), from)
  const files = []
  for (let i = 0; i < 50; i++)
    files.push(await store.add(head.slice(), Object.assign(inMemory.bind(null), { cut })))
  let asked = 0
  other.source.steps = undefined
  other.read = async (s) => (asked++, stepOf(s))
  store.bringDrawn(0, (shape) => (files.includes(shape) ? drawn.get(7) : undefined))
  await new Promise((done) => setTimeout(done, 20))
  // From here on the clock moves only by what is laid in.
  let now = 0
  t.mock.method(performance, 'now', () => now)
  const { land } = costs
  const heard = store.reader.moved
  store.reader.moved = (...all) => ((now += land), heard?.(...all))
  const picture = async () => {
    each?.(store, other)
    store.load(2e6, 2)
    now += 80
    await new Promise((done) => setTimeout(done))
  }
  return { store, other, files, picture, asked: () => asked }
}
test('What a view misses is asked for and laid in while a large file comes', async (t) => {
  const { store, other, files, picture, asked } = await slowly(t, { land: 1 }, (store, shape) => {
    for (const s of rough) store.ask(shape, s, 40)
  })
  const wanted = rough.filter((s) => !other.here[s]).length
  assert.ok(wanted)
  await picture()
  assert.equal(asked(), wanted, 'asked for with the first picture')
  let n = 0
  while (!rough.every((s) => other.here[s]) && n < 1000) (await picture(), n++)
  const rest = files.filter((shape) => !all.every((s) => shape.here[s])).length
  assert.ok(rest > 30, `it came after ${50 - rest} shapes of the file`)
  // And the file still gets on meanwhile.
  assert.ok(rest < 50)
  store.reader = undefined
})
test('What somebody might need next is fetched only once nothing else fills the picture', async (t) => {
  const { store, other, files, picture } = await slowly(t, { land: 1 })
  const [missed, might] = rough.filter((s) => !other.here[s])
  const read = []
  other.read = async (s) => (read.push(s), stepOf(s))
  store.ask(other, missed, 2, 'eye')
  let n = 0
  for (; !read.includes(might) && n < 1000; n++) {
    store.ask(other, might, 40, 'ahead')
    await picture()
    assert.ok(read.includes(missed), 'what a view misses is fetched with the first picture')
  }
  // Each of the shapes takes a picture of its own.
  assert.ok(n >= files.length && n < 1000, `fetched after ${n} pictures`)
  store.reader = undefined
})
test('What waits for its turn is given up only after a while without anybody who misses it', async (t) => {
  let now = 0
  t.mock.method(performance, 'now', () => now)
  const { store } = await shop()
  const never = Object.assign((from) => (from ? new Promise(() => {}) : inMemory(0, body.length)), {})
  const shapes = []
  while (shapes.length * all.length < 700) shapes.push(await store.add(head.slice(), never))
  const last = shapes.at(-1)
  const [s] = rough.filter((s) => !last.here[s])
  // The line is full with others before its turn comes.
  for (const shape of shapes.slice(0, -1)) for (const s of all) store.ask(shape, s, 9)
  store.ask(last, s, 2)
  const pictures = (n, each) => {
    for (let i = 0; i < n; i++) (store.load(4e6), (now += each))
  }
  // Forty pictures are two thirds of a second, or two seconds where the page is slow.
  pictures(40, 45)
  assert.equal(last.state[s], 1)
  pictures(40, 45)
  assert.equal(last.state[s], 0)
  store.reader = undefined
})

test('A tiled roof has its tiles in the file of outlines, though it is off by little without them', async () => {
  const roof = new T.BufferGeometry()
  const tile = new T.BoxGeometry(0.4, 0.02, 0.3).toNonIndexed()
  const places = [],
    normals = []
  // Four layers, as the simplest form covers half of what one sees in any case.
  for (let i = 0; i < 1600; i++) {
    const [x, y, z] = [i % 20, Math.floor(i / 400), Math.floor(i / 20) % 20]
    const at = tile.clone().translate(0.42 * x, 0.05 * y, 0.32 * z).attributes
    places.push(...at.position.array)
    normals.push(...at.normal.array)
  }
  roof.setAttribute('position', new T.Float32BufferAttribute(places, 3))
  roof.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  roof.setIndex([...Array(places.length / 3).keys()])
  const cut = await cutShape(jobOf(roof, 0, roof.index.count, 1, sheetOf(roof).layout))
  const own = readPieces(cut.head)
  // As if nobody had looked how it looks without them, in the file too.
  own.steps.forEach((v, i) => i % 5 === 4 && (own.steps[i] = v / 10))
  assert.deepEqual(readPieces(cut.head.slice()).steps, own.steps)
  assert.ok(!own.begin.slice(1).some((_, s) => offWithout(own, s)), 'its outline is right')
  const more = await filled(
    own,
    reader()(own, (from, to) => cut.body.subarray(from, to)),
  )
  assert.ok(more.steps.length > 0)
  const costs = (steps) =>
    steps.reduce((sum, s) => sum + own.at[own.begin[s + 1]] - own.at[own.begin[s]], 0)
  assert.ok(costs(more.steps) < own.at.at(-1), 'and not all of it')
  // Those it needs come along, or it could not be drawn.
  assert.deepEqual(more.steps, standing(own, more.steps))
  // A ball shows all of itself at its simplest.
  assert.equal(await filled(pieces, stepOf), undefined)
  const library = {
    named: () => [[mark, [7]]],
    where: whereOf,
    at: () => ({ head: cut.head.slice(), source: (from, to) => cut.body.subarray(from, to) }),
  }
  const bytes = await outlinesOf(library, [], { marks: [], metres: [], door: [] })
  const { drawn } = await readDrawn(
    new Blob([bytes]).stream(),
    whereOf,
    async (packed) => new Uint8Array(gunzipSync(packed)),
  )
  assert.deepEqual(
    drawn.get(7).map(({ steps }) => steps),
    [more.steps],
  )
})

test('What somebody might need next is given up after thirty pictures, unless a view misses it by then', async (t) => {
  let now = 0
  t.mock.method(performance, 'now', () => now)
  const { store } = await shop()
  const never = Object.assign((from) => (from ? new Promise(() => {}) : inMemory(0, body.length)), {})
  const shapes = []
  while (shapes.length * all.length < 900) shapes.push(await store.add(head.slice(), never))
  const [ahead, course, seen] = shapes.slice(-3)
  const [s] = rough.filter((s) => !seen.here[s])
  // The line is full with others before their turn comes.
  for (const shape of shapes.slice(0, -3)) for (const s of all) store.ask(shape, s, 9)
  store.ask(ahead, s, 2, 'ahead')
  store.ask(course, s, 2, 'course')
  store.ask(seen, s, 2, 'ahead')
  store.ask(seen, s, 1, 'eye')
  for (let i = 0; i < 40; i++) (store.load(4e6), (now += 17))
  assert.deepEqual(
    [ahead, course, seen].map(({ state }) => state[s]),
    [0, 0, 1],
  )
  store.reader = undefined
})
test('What a view asked for is not fetched again once the file of the place has brought it', async () => {
  const { drawn, part, whole } = await open()
  await whole
  const { store, shape } = await shop(async ({ part: n, from, which }) =>
    readAlone(pieces, which, await part(n), from),
  )
  store.mends = false
  const read = []
  shape.source.steps = undefined
  shape.read = async (s) => (read.push(s), stepOf(s))
  // The line is full with others at first.
  const free = []
  const later = Object.assign(
    (from, to) =>
      from ? new Promise((done) => free.push(() => done(inMemory(from, to)))) : inMemory(from, to),
    {},
  )
  const others = []
  while (others.length * all.length < 700) others.push(await store.add(head.slice(), later))
  for (const one of others) for (const s of all) store.ask(one, s, 9)
  for (const s of all) store.ask(shape, s, 2)
  store.bringDrawn(1, (one) => (one === shape ? drawn.get(7) : undefined))
  await settled(store)
  assert.ok(all.every((s) => shape.here[s]) && store.gaps())
  // Now there is room on the line.
  others.forEach((one) => store.remove(one))
  while (free.length) {
    free.splice(0).forEach((done) => done())
    await settled(store)
  }
  assert.deepEqual(read, [])
  assert.ok(store.gaps())
  store.reader = undefined
})
test('Whatever is given up can be asked for again, however late the clock is looked at', async (t) => {
  // It goes on while the queue is gone through, as a real one does.
  let now = 0
  t.mock.method(performance, 'now', () => (now += 0.01))
  const { store } = await shop()
  const never = Object.assign((from) => (from ? new Promise(() => {}) : inMemory(0, body.length)), {})
  const shapes = []
  while (shapes.length * all.length < 1400) shapes.push(await store.add(head.slice(), never))
  for (const shape of shapes) {
    for (const s of all) store.ask(shape, s, 9)
    now += 3
  }
  for (let i = 0; i < 1000; i++) (store.load(4e6), (now += 2))
  assert.ok(store.forgotten > 0)
  const { asked, away, came } = store.queue()
  const marked = shapes.reduce((sum, { state }) => sum + state.filter((v) => v === 1).length, 0)
  assert.equal(marked, asked + away + came, 'steps that say they come and are on no list')
  store.reader = undefined
})
