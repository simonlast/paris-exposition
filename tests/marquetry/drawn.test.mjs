import assert from 'node:assert/strict'
import test from 'node:test'
import { MeshoptEncoder } from 'meshoptimizer/encoder'
import * as T from 'three'
import { drawnOf, firstRound, readDrawn, standing, writeDrawn } from '../../src/marquetry/drawn.ts'
import { readAlone, reader, readPieces } from '../../src/marquetry/file.ts'
import { cutShape, jobOf } from '../../src/marquetry/shape.ts'
import { sheetOf } from '../../src/marquetry/sheet.ts'
import { storeOf } from '../../src/marquetry/store.ts'
import { card } from './card.mjs'

await MeshoptEncoder.ready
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
