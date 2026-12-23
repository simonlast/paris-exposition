import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { aim, inView, placedAt } from '../../src/marquetry/aim.ts'
import { listsOf, slotTable } from '../../src/marquetry/lists.ts'
import { cutShape, jobOf } from '../../src/marquetry/shape.ts'
import { sheetOf } from '../../src/marquetry/sheet.ts'
import { storeOf } from '../../src/marquetry/store.ts'
import { card } from './card.mjs'

const ball = new T.SphereGeometry(1, 160, 120)
const { layout } = sheetOf(ball)
const { head, body } = await cutShape(jobOf(ball, 0, ball.index.count, 1, layout))
const inMemory = (from, to) => body.subarray(from, to)

async function row(room, source = inMemory) {
  const renderer = card()
  const store = storeOf(renderer, 31, room)
  const slots = slotTable(renderer, 30)
  const lists = listsOf(renderer.getContext(), slots, store)
  const copies = []
  for (let i = 0; i < 12; i++) {
    const place = new T.Matrix4().setPosition(0, 0, -20 * i)
    const box = new T.Box3().setFromCenterAndSize(new T.Vector3(0, 0, -20 * i), new T.Vector3(2, 2, 2))
    copies.push(placedAt(place, await store.add(head.slice(), source), 4 + 4 * i, box))
  }
  const eye = new T.PerspectiveCamera(75, 1, 0.1, 1000)
  return {
    store,
    look(z) {
      eye.position.set(0, 0, z)
      eye.updateMatrixWorld()
      const frustum = new T.Frustum().setFromProjectionMatrix(
        new T.Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse),
      )
      const view = { frustum, eye: eye.position, focal: 850, error: 0.5 }
      lists.begin()
      let triangles = 0
      for (const copy of copies)
        if (frustum.intersectsBox(copy.box)) triangles += aim(lists, copy, view, store.strain)
      lists.settle(inView(frustum))
      slots.send()
      store.load(4e6)
      return triangles
    },
  }
}

test('Shapes share a fixed room, and what is near is fine wherever the eye goes', async () => {
  const wide = await row(512 * 2 ** 20)
  const tight = await row(2 ** 20)
  let most = 0
  for (let z = 3; z > -210; z -= 1) {
    const a = wide.look(z),
      b = tight.look(z)
    most = Math.max(most, a)
    if (z % 20 === 3 || z % 20 === -17) {
      for (let i = 0; i < 12; i++) (wide.look(z), tight.look(z))
      assert.ok(tight.look(z) > 0.6 * wide.look(z), 'coarser at ' + z)
    }
    assert.ok(b > 0)
    assert.ok(tight.store.used <= 2 ** 20)
  }
  // It comes to rest, and is fine again once there is less to see.
  for (let i = 0; i < 40; i++) tight.look(-130)
  const { version } = tight.store
  for (let i = 0; i < 40; i++) tight.look(-130)
  assert.ok(tight.store.version - version < 4)
  for (let i = 0; i < 400; i++) tight.look(-230 - i / 100)
  assert.equal(tight.store.strain, 1)
  assert.ok(wide.store.used > 1.5 * tight.store.used)
  assert.ok(most > 5000)
})

test('Pieces that come later are asked for once, and one that is lost is asked for again', async () => {
  let asked = 0,
    fail = true
  const late = await row(64 * 2 ** 20, async (from, to) => {
    asked++
    if (from && fail) throw Error('lost')
    return body.subarray(from, to)
  })
  const simple = late.look(3)
  late.look(3)
  const before = asked
  fail = false
  await new Promise((done) => setTimeout(done, 1100))
  assert.equal(late.look(3), simple)
  assert.ok(asked > before)
  assert.ok(late.store.waits())
  // Only so many are on their way at a time.
  for (let i = 0; i < 10 && late.store.waits(); i++) {
    await new Promise(setImmediate)
    late.look(3)
  }
  assert.ok(late.look(3) > 2 * simple)
  assert.ok(!late.store.waits())
})

test('What was asked for comes even if nobody asks for what stands beside it', async () => {
  const store = storeOf(card(), 31, 512 * 2 ** 20)
  const shape = await store.add(head.slice(), inMemory)
  // A step that needs others, as when those are behind something.
  const s = shape.under.findIndex((list) => list.some((u) => shape.under[u].length))
  assert.ok(s >= 0)
  store.ask(shape, s, 2)
  for (let i = 0; i < 40 && !shape.here[s]; i++) store.load(4e6)
  assert.ok(shape.here[s])
  // Nor may it wait for ever if one of them was given up.
  const late = await store.add(head.slice(), inMemory)
  late.state[late.under[s][0]] = 1
  store.ask(late, s, 2)
  store.load(4e6)
  assert.ok(!late.here[s])
  late.state[late.under[s][0]] = 0
  for (let i = 0; i < 40 && !late.here[s]; i++) store.load(4e6)
  assert.ok(late.here[s])
})

// A reader as the card is one. It chooses by itself, its answers are two looks old, and only
// now and then does it tell what it used.
async function chosen(room, many) {
  const store = storeOf(card(), 31, room, true)
  const shapes = []
  for (let i = 0; i < many; i++) shapes.push(await store.add(head.slice(), inMemory))
  const never = () => new Map(shapes.map((s) => [s, new Int32Array(s.bytes.length).fill(-1000)]))
  const marks = never(),
    used = never()
  let frame = 0,
    heard = 0,
    toldAt = 0
  store.reader = {
    moved() {},
    turned: (shape, s) => shape.here[s] && (used.get(shape)[s] = frame),
    uses: (shape, s) => used.get(shape)[s] + 90 > frame,
    heard: () => heard,
  }
  const answers = []
  function tell(then) {
    let bytes = 0
    for (const [shape, list] of then) {
      const last = used.get(shape)
      for (let s = list.length; s--;) {
        last[s] = Math.max(last[s], list[s])
        if (!shape.here[s] || last[s] + 90 <= frame) continue
        bytes += shape.bytes[s]
        for (const u of shape.under[s]) last[u] = Math.max(last[u], last[s])
      }
    }
    store.read = bytes
    heard++
  }
  return {
    store,
    /** How many pieces are drawn rougher than they should be. */
    look(far) {
      frame++
      store.load(4e6)
      const missed = []
      let rough = 0
      shapes.forEach((shape, n) => {
        const over = (s) => {
          const [x, y, z, r, error] = shape.steps.subarray(5 * s, 5 * s + 5)
          const away = Math.hypot(x + 3 * (n - many / 2), y, z - far) - r
          return away > 0 ? error / (5e-4 * store.strain * away) : 1e9
        }
        for (let i = 0; i < shape.count.length; i++) {
          const taker = shape.taker[i],
            own = shape.step[i]
          if (taker >= 0 && over(taker) <= 1) continue
          const by = own < 0 ? 0 : over(own)
          if (by > 1) {
            if (shape.here[own]) continue
            rough++
            if (!shape.state[own]) missed.push([shape, own, by])
          }
          if (taker >= 0 && shape.here[taker]) marks.get(shape)[taker] = frame
        }
      })
      answers.push(() => missed.forEach((one) => store.ask(...one)))
      if (frame - toldAt > 20) {
        toldAt = frame
        const then = [...marks].map(([shape, list]) => [shape, list.slice()])
        answers.push(() => tell(then))
      }
      if (answers.length > 2) answers.shift()()
      return rough
    },
  }
}

test('With too little room for a view everything gets a little coarser, and then it rests', async () => {
  const { store, look } = await chosen(1.5 * 2 ** 20, 12)
  for (let i = 0; i < 900; i++) look(4)
  const { sent, strain } = store
  for (let i = 0; i < 600; i++) assert.equal(look(4), 0)
  assert.equal(store.sent, sent)
  assert.equal(store.strain, strain)
  assert.ok(strain > 1 && strain < 4, `${strain} times coarser`)
  // What is far off needs less, so nothing has to be coarser there.
  for (let i = 0; i < 3000; i++) look(80)
  assert.equal(store.strain, 1)
  assert.equal(look(80), 0)
})
