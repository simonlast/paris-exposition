import assert from 'node:assert/strict'
import test from 'node:test'
import { gunzipSync, gzipSync } from 'node:zlib'
import * as T from 'three'
import { reader, readPieces } from '../../src/marquetry/file.ts'
import { readFirst, writeFirst } from '../../src/marquetry/first.ts'
import { blockSize, layOut, markOf, openLibrary } from '../../src/marquetry/library.ts'
import { unpacked } from '../../src/marquetry/packed.ts'
import { prepare } from '../../src/marquetry/ready.ts'
import { cutShape } from '../../src/marquetry/shape.ts'
import { mixer } from '../../src/marquetry/samples.ts'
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
async function apart(many, packs, spoil = (bytes) => bytes, part = () => undefined) {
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
  const over = [],
    mixed = []
  const readers = Array.from({ length: many }, () => {
    const obey = steps({
      async tell(need) {
        if ('read' in need) return void under--
        if ('over' in need) return void over.push(need.over)
        if ('broken' in need) return library.broken(...need.broken)
        asked.push(need)
        if ('part' in need) return obey({ got: need.need, bytes: await part(need.part) })
        const bytes =
          'head' in need
            ? new Uint8Array(library.at(need.head).head.buffer)
            : 'block' in need
              ? await library.block(need.file, need.block)
              : await library.at(need.where).source(need.from, need.to)
        obey({ got: need.need, bytes: spoil(bytes) })
      },
      give: (id, read) => waiting.get(id)(read?.pieces),
      mixed: (shape, step, mix) => mixed.push([shape, step, mix]),
      unpack,
      blocks: (file) => !!blocks[file]?.length,
      packs,
    })
    return obey
  })
  const readerOf = sharer(many, (where) => library.at(where).head)
  let ids = 0
  const read = (where, step, shape = where[0]) =>
    new Promise((done) => {
      under++
      waiting.set(ids, done)
      readers[readerOf(where, step)]({ read: ids++, shape, where, step })
    })
  return { library, readers, readerOf, read, over, mixed, asked, under: () => under }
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

test('A large shape is shared out, and each step goes with one that it is written against', async () => {
  const { library } = await apart(1, false)
  for (const where of library.all()) {
    const { head } = library.at(where)
    const { begin, step } = readPieces(head)
    const readerOf = sharer(3, () => head)
    const many = [0, 0, 0]
    for (let s = 0; s < begin.length - 1; s++) many[readerOf(where, s)]++
    if (begin.length > 200) assert.ok(Math.min(...many) > 0.1 * begin.length, many.join())
    for (let s = 24; s < begin.length - 1; s++) {
      const under = []
      for (let t = 0; t < s; t++)
        if (step.slice(begin[t], begin[t + 1]).includes(s)) under.push(readerOf(where, t))
      if (under.length) assert.ok(under.includes(readerOf(where, s)))
    }
  }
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

test('Every reader of a shape knows what its corners mix', async () => {
  const all = await apart(3, false)
  // The largest is shared out, and so all of them have to hear.
  const where = all.library.all().at(-1)
  const readers = all.readerOf.all(where).map((i) => all.readers[i])
  assert.ok(readers.length > 1)
  const { head, source } = all.library.at(where)
  const { stride, begin } = readPieces(head)
  const layout = {
    fields: [
      { name: 'position', word: 0, type: 'float', one: 1 },
      { name: 'normal', word: 0, type: 'float', one: 1 },
    ],
  }
  const sampled = { many: 40, size: [1, 1, 1] }
  const ways = Float32Array.from({ length: 120 }, (_, i) => Math.sin(i * i))
  const places = { level: 0, patches: [0], places: ways.map((v) => 9 * v), ways, space: 3 }
  const known = mixer(sampled, layout)
  const none = known.mix
  for (const tell of readers) tell({ shape: 7, at: where, sampled, layout })
  const readOf = reader()
  const right = readOf(readPieces(head), source)
  const wanted = [0, 5, begin.length - 2]
  const mixes = async (step) => (await right(step)).map(({ rows }) => none(rows, stride))
  // Before it knows any, each says that there is no mix.
  for (const step of wanted)
    assert.deepEqual(
      (await all.read(where, step, 7)).map(({ mix }) => mix),
      await mixes(step),
    )
  known.learn(places)
  for (const tell of readers) tell({ shape: 7, learn: places, name: 'all' })
  for (const step of wanted) {
    const now = (await all.read(where, step, 7)).map(({ mix }) => mix)
    assert.deepEqual(now, await mixes(step))
    assert.ok(now[0].some((v) => v))
  }
  // Pieces that are on the card are looked through again, but only if something has changed for them.
  for (const step of wanted) all.readers[all.readerOf(where, step)]({ shape: 7, again: [step] })
  const over = async (id) => {
    const before = all.over.length
    for (const tell of readers) tell({ shape: 7, over: id })
    while (all.over.length < before + readers.length) await new Promise((done) => setTimeout(done, 5))
  }
  await over(2)
  assert.equal(all.mixed.length, 0)
  const others = { ...places, ways: ways.map((v) => -v) }
  known.learn(others)
  for (const tell of readers) tell({ shape: 7, learn: others, name: 'others' })
  for (const step of wanted) all.readers[all.readerOf(where, step)]({ shape: 7, again: [step] })
  await over(3)
  assert.equal(all.mixed.length, wanted.length)
  for (const [shape, step, mix] of all.mixed) {
    assert.equal(shape, 7)
    assert.deepEqual(
      [...mix],
      (await mixes(step)).flatMap((one) => [...one]),
    )
  }
  // The same shape under another name has none.
  assert.equal((await all.read(where, 0, 8))[0].mix, undefined)
})

test('What the first view needs comes from its one file, and else from the library', async () => {
  const pieces = (got) => got.map(({ rows, corner }) => [Buffer.from(rows), Buffer.from(corner)])
  const right = await apart(1, false)
  const { library } = right
  const where = library.all().at(-1)
  const { head, source } = library.at(where)
  const { at, begin } = readPieces(head)
  const wanted = [...begin.keys()]
    .slice(0, -1)
    .filter((s) => library.blocksOf(where, at[begin[s]], at[begin[s + 1]]).length)
  assert.ok(wanted.length > 20)
  const some = new Map([[where[0], wanted]])
  const cuttings = []
  for (const step of wanted.toReversed())
    cuttings.push({ where: where[0], step, bytes: await source(at[begin[step]], at[begin[step + 1]]) })
  const file = writeFirst(some, cuttings, (bytes) => gzipSync(bytes))
  for (const breaks of [false, true]) {
    const all = await readFirst(new Blob([breaks ? file.slice(0, file.length / 2) : file]).stream())
    const mine = await apart(2, false, undefined, all.part)
    for (const one of mine.readers) one({ first: all })
    for (const step of wanted)
      assert.deepEqual(pieces(await mine.read(where, step)), pieces(await right.read(where, step)))
    assert.equal(
      mine.asked.some((need) => 'block' in need),
      breaks,
    )
  }
})
