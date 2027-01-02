import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { aim, inView, placedAt } from '../../src/marquetry/aim.ts'
import { listsOf, slotTable } from '../../src/marquetry/lists.ts'
import { reader, readPieces } from '../../src/marquetry/file.ts'
import { cutShape, jobOf } from '../../src/marquetry/shape.ts'
import { packUp } from '../../src/marquetry/packed.ts'
import { sheetOf } from '../../src/marquetry/sheet.ts'
import { asSeen, laterOf, offWithout, storeOf } from '../../src/marquetry/store.ts'
import { notches, notchOf } from '../../src/marquetry/notches.ts'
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

test('A piece that is not there is asked for less and less, and said once', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const said = t.mock.method(console, 'warn', () => {})
  let asked = 0
  const store = storeOf(card(), 31, 64 * 2 ** 20)
  const shape = await store.add(head.slice(), async (from, to) => {
    if (!from) return body.subarray(from, to)
    asked++
    throw Error('lost')
  })
  const s = shape.under.findIndex((list, i) => !list.length && !shape.here[i])
  assert.ok(s >= 0)
  const seconds = async (n) => {
    const before = asked
    for (let i = 0; i < n; i++) {
      t.mock.timers.tick(1000)
      store.ask(shape, s, 2)
      store.load(4e6)
      for (let k = 0; k < 5; k++) await new Promise(setImmediate)
    }
    return asked - before
  }
  const first = await seconds(60),
    later = await seconds(600)
  assert.ok(first >= 6 && first <= 8, 'first minute: ' + first)
  assert.ok(later >= 38 && later <= 42, 'ten more: ' + later)
  assert.equal(said.mock.callCount(), 1)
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

// A reader as the card is one. It chooses by itself, its answers are some looks old, and only
// now and then does it tell what it needs.
async function chosen(room, many, late = 2) {
  const store = storeOf(card(), 31, room, true)
  const shapes = []
  for (let i = 0; i < many; i++) shapes.push(await store.add(head.slice(), inMemory))
  const never = (what) => new Map(shapes.map((s) => [s, new Float32Array(s.bytes.length).fill(what)]))
  const since = never(-1000)
  let needed = never(0)
  let frame = 0,
    heard = 0,
    toldAt = 0,
    asOf = 0,
    wants = { above: new Float64Array(notches + 1), floor: 1, around: new Float64Array(notches + 1) }
  store.reader = {
    moved() {},
    turned: (shape, s) => shape.here[s] && (since.get(shape)[s] = frame),
    uses: (shape, s) => needed.get(shape)[s] > store.strain || since.get(shape)[s] >= asOf,
    heard: () => heard,
    wants: () => wants,
  }
  const answers = []
  function tell(then, floor, at) {
    asOf = at
    needed = then
    wants = { above: new Float64Array(notches + 1), floor, around: new Float64Array(notches + 1) }
    for (const [shape, list] of then)
      for (let s = list.length; s--;) {
        for (const u of shape.under[s]) list[u] = Math.max(list[u], list[s])
        if (list[s] > 1) wants.above[notchOf(list[s])] += shape.bytes[s]
      }
    heard++
  }
  return {
    store,
    /** How many pieces are drawn rougher than they should be. */
    look(far) {
      frame++
      store.load(4e6)
      const missed = [],
        needs = never(0),
        { strain } = store,
        near = Math.min(1.25, strain)
      let rough = 0
      shapes.forEach((shape, n) => {
        const over = (s) => {
          const [x, y, z, r, error] = shape.steps.subarray(5 * s, 5 * s + 5)
          const away = Math.hypot(x + 3 * (n - many / 2), y, z - far) - r
          return away > 0 ? error / (5e-4 * strain * away) : 1e9
        }
        for (let i = 0; i < shape.count.length; i++) {
          const taker = shape.taker[i],
            own = shape.step[i]
          const above = taker < 0 ? 2 : over(taker)
          if (above * near <= 1) continue
          if (taker >= 0) needs.get(shape)[taker] = Math.max(needs.get(shape)[taker], above * strain)
          if (above <= 1) continue
          const by = own < 0 ? 0 : over(own)
          if (by <= 1) continue
          needs.get(shape)[own] = Math.max(needs.get(shape)[own], by * strain)
          if (shape.here[own]) continue
          rough++
          if (!shape.state[own]) missed.push([shape, own, by])
        }
      })
      answers.push(() => missed.forEach((one) => store.ask(...one)))
      if (frame - toldAt > 20) {
        toldAt = frame
        const at = frame
        answers.push(() => tell(needs, strain / near, at))
      }
      while (answers.length > late) answers.shift()()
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

test('A view that does not fit ends the same, whichever way it was come to', async () => {
  const ends = new Set()
  for (const [late, before] of [
    [0, []],
    [2, [80]],
    [9, [1, 80, 2]],
    [25, [30, 1]],
  ]) {
    const { store, look } = await chosen(1.5 * 2 ** 20, 12, late)
    for (const far of before) for (let i = 0; i < 170; i++) look(far)
    let most = 0
    for (let i = 0; i < 900; i++) {
      look(4)
      if (i > 60) most = Math.max(most, store.strain)
    }
    assert.equal(look(4), 0)
    if (!before.length) assert.equal(most, store.strain)
    ends.add(store.strain)
  }
  assert.equal(ends.size, 1, [...ends].join())
})

test('What a place is known to need goes before what a view asks for on the way', async () => {
  const before = await row(64 * 2 ** 20)
  for (let i = 0; i < 40; i++) before.look(3)
  const [{ steps }] = before.store.present()
  const { store } = await row(64 * 2 ** 20)
  const [{ shape: there }, { shape: here }] = store.present()
  const asked = []
  for (const [name, one] of Object.entries({ there, here })) {
    const { read } = one
    one.read = (step, by) => (asked.push([name, step]), read(step, by))
  }
  const last = there.here.length - 1
  store.ask(here, 0, 2)
  store.bring((one) => (one === there ? steps : undefined), true)
  // It can't be drawn without what it stands on, so that has to come before it.
  while (store.waits()) store.load(1e9)
  const own = asked.filter(([name]) => name === 'there').map(([, step]) => step)
  assert.deepEqual(
    [...own].sort((a, b) => a - b),
    steps,
  )
  own.forEach((step, i) =>
    assert.ok(
      there.under[step].every((u) => own.indexOf(u) < i),
      `${step} before what it stands on`,
    ),
  )
  assert.deepEqual(asked.at(-1), ['here', 0])
  // Whoever turns back on the way doesn't wait for the rest of it.
  asked.length = 0
  store.bring((one) => (one === there ? [last] : undefined), true)
  assert.equal(there.state[last], 1)
  store.keepNone()
  assert.equal(there.state[last], 0)
  store.load(1e9)
  assert.deepEqual(asked, [])
})

test('Once one is there the view tells what is missed first, also of what a list has', async () => {
  const { store } = await row(64 * 2 ** 20)
  const [{ shape: there }, { shape: here }] = store.present()
  const asked = []
  for (const [name, one] of Object.entries({ there, here })) {
    const { read } = one
    one.read = (step, by) => (asked.push([name, step]), read(step, by))
  }
  const steps = [...there.here.keys()]
  store.bring((one) => (one === there ? steps : undefined), true)
  store.arrive()
  const seen = steps[steps.length >> 1]
  const first = new Set([seen])
  for (const step of first) for (const u of there.under[step]) first.add(u)
  assert.ok(first.size < steps.length)
  store.ask(there, seen, 1e6)
  store.ask(here, 1, 1e5)
  while (store.waits()) store.load(1e9)
  assert.deepEqual(new Set(asked.slice(0, first.size).map(([, step]) => step)), first)
  assert.equal(asked.findIndex(([name]) => name === 'here') >= first.size, true)
  assert.ok(asked.findIndex(([name]) => name === 'here') < asked.length - 1)
})

test('What others stand on comes before them, also if somebody else asked for it who misses it less', async () => {
  const later = (from, to) => Promise.resolve(inMemory(from, to))
  for (const source of [inMemory, later]) {
    const { store } = await row(64 * 2 ** 20, source)
    const [{ shape }, { shape: other }] = store.present()
    const read = []
    for (const one of [shape, other]) {
      const own = one.read
      one.read = (step, by) => (read.push([one, step, by]), own(step, by))
    }
    // The finest one that stands on others.
    const last = [...shape.here.keys()].filter((s) => shape.under[s].length).at(-1)
    const stands = new Set([last])
    for (const s of stands) for (const u of shape.under[s]) stands.add(u)
    // A mirror asks for the simple ones, and somebody else for a lot.
    for (const s of stands) if (s !== last) store.ask(shape, s, 0.1, 'mirror')
    for (const s of other.here.keys()) store.ask(other, s, 1)
    if (source === later) {
      // Those that are being read already are told of it.
      store.load(1)
      store.ask(shape, last, 5)
      const told = new Set(read.filter(([one, , by]) => one === shape && by >= 5).map(([, s]) => s))
      for (const s of stands) if (s !== last) assert.ok(told.has(s), `${s} is missed more now`)
      continue
    }
    store.ask(shape, last, 5)
    store.load(1e9)
    const order = read.map(([one, step]) => (one === shape ? step : -1))
    assert.deepEqual(new Set(order.slice(0, stands.size)), stands)
    assert.equal(order[stands.size - 1], last)
  }
})

test('Shapes get their outline before anyone looks, those first that are missed, and keep it', async () => {
  const { store, look } = await row(64 * 2 ** 20)
  const shapes = store.present().map(({ shape }) => shape)
  // As if each were a house whose simplest pieces are off by a third of its width.
  for (const { steps } of shapes) steps[4] = 0.66 * steps[3]
  const lacks = () => shapes.filter(({ here }) => !here[0]).length
  store.load(1e9)
  assert.equal(lacks(), shapes.length)
  store.outline((shape) => (shape === shapes[5] ? 9 : undefined))
  store.load(1e9)
  assert.equal(lacks(), shapes.length - 1)
  assert.ok(shapes[5].here[0])
  store.outlined = true
  for (let i = 0; i < 20; i++) store.load(1e9)
  assert.equal(lacks(), 0)
  // The rest of a shape waits for somebody who sees it.
  assert.ok(shapes[11].here.some((there) => !there))
  for (let i = 0; i < 40; i++) look(3)
  assert.equal(lacks(), 0)
})

test('What throws another shadow without its later steps counts as shapeless until they are there', async () => {
  const { store } = await row(64 * 2 ** 20)
  const [near, far, plain] = store.present().map(({ shape }) => shape)
  // None is so far off that it has lost its outline.
  const later = 0.9 * Math.max(...near.here.keys().map((s) => near.steps[5 * s + 4]))
  near.everywhere = far.everywhere = { later, shade: true }
  plain.everywhere = { later }
  const lacks = (one, quiet = false) => store.shapeless((shape) => shape === one, quiet)
  assert.equal(lacks(plain), false, 'only its look changes, not its shade')
  assert.equal(lacks(near, true), true)
  store.load(1e9)
  assert.equal(lacks(near, true), true, 'nobody has asked for them')
  assert.equal(lacks(near), true)
  store.load(1e9)
  assert.equal(lacks(near), false)
  assert.equal(lacks(far, true), true)
  assert.ok(
    near.here.some((there) => !there),
    'the finer ones wait',
  )
})

test('Where somebody goes on a slow line, nothing comes before the outlines there', async () => {
  // A line that takes a while for each step, and all that are on it share it.
  let open = []
  const slow = (from, to) => new Promise((done) => open.push(() => done(inMemory(from, to))))
  const { store } = await (async () => {
    const coming = row(64 * 2 ** 20, slow)
    let there = false
    void coming.then(() => (there = true))
    while (!there) {
      for (const done of open.splice(0)) done()
      await new Promise((done) => setTimeout(done))
    }
    return coming
  })()
  const shapes = store.present().map(({ shape }) => shape)
  for (const { steps } of shapes) steps[4] = 0.66 * steps[3]
  const read = []
  for (const [i, one] of shapes.entries()) {
    const own = one.read
    one.read = (step, by) => (read.push([i, step]), own(step, by))
  }
  const near = shapes[7]
  // The door is open: outlines come for all, and what is around asks for much more.
  let all = false
  void store.outlinesNow().then(() => (all = true))
  store.load(1e9)
  // It is on its way already, or has been asked for by somebody who misses it little.
  store.ask(near, 0, 1, 'around')
  for (const [i, one] of shapes.entries()) for (const s of one.here.keys()) store.ask(one, s, 60 + i)
  const before = read.length
  store.outline((shape) => (shape === near ? 100 : undefined))
  for (let k = 0; k < 50 && !near.here[0]; k++) {
    store.load(1e9)
    const later = read.slice(before).filter(([i, s]) => i !== 7 || s !== 0)
    if (!near.here[0]) assert.deepEqual(later, [], 'something else is on the line')
    open.shift()?.()
    await new Promise((done) => setTimeout(done))
  }
  assert.ok(near.here[0])
  // Then all the rest comes, and it is told when each has its outline.
  for (let k = 0; k < 500 && !all; k++) {
    store.load(1e9)
    for (const done of open.splice(0, 5)) done()
    await new Promise((done) => setTimeout(done))
  }
  assert.ok(all && shapes.every(({ here }) => here[0]))
})

test('What stands everywhere comes once all have an outline, and stays', async () => {
  const { store } = await row(64 * 2 ** 20, async (from, to) => inMemory(from, to))
  const errorOf = ({ steps }, s) => steps[5 * s + 4]
  const errors = [...store.present()[0].shape.here.keys()].map((s) =>
    errorOf(store.present()[0].shape, s),
  )
  errors.sort((a, b) => b - a)
  const later = errors[errors.length >> 1],
    outline = errors[errors.length >> 2]
  assert.ok(outline > later)
  const everywhere = { outline, later }
  const shape = await store.add(head.slice(), async (from, to) => inMemory(from, to), everywhere)
  const settle = async () => {
    for (let k = 0; k < 100; k++) {
      store.load(1e9)
      await new Promise((done) => setTimeout(done))
    }
  }
  await settle()
  assert.ok(!shape.here.some(Boolean), 'nothing before the door is open')
  const from = (least) => [...shape.here.keys()].filter((s) => errorOf(shape, s) >= least)
  let atFirst
  void store.outlinesNow().then(() => (atFirst = from(outline).every((s) => shape.here[s])))
  await settle()
  assert.ok(atFirst, 'what gives it its look belongs to the outlines')
  const wanted = from(later)
  assert.ok(wanted.length > 1 && wanted.every((s) => shape.here[s]))
  assert.ok(!shape.here.every(Boolean), 'and not the finest')
})

test('What may be rougher is asked for later, and what has to be there always stays the same', async () => {
  const { store } = await row(64 * 2 ** 20)
  const errors = ({ steps }) => Array.from(steps.filter((_, i) => i % 5 === 4))
  const as = await store.add(head.slice(), inMemory)
  const later = errors(as).sort((a, b) => b - a)[errors(as).length >> 1]
  const plain = await store.add(head.slice(), inMemory, { later })
  const rough = await store.add(head.slice(), inMemory, { later }, undefined, 2)
  assert.deepEqual(
    errors(rough),
    errors(plain).map((e) => e / 2),
  )
  // Of steps with a mark for thin lines all that stands on them is as strict at least, and nothing else.
  const pieces = readPieces(head)
  pieces.lines[pieces.lines.length - 1] = 1
  const seen = asSeen(pieces, 1, 4)
  for (let s = 0; s < pieces.begin.length - 1; s++)
    for (const i of pieces.from.subarray(pieces.begin[s], pieces.begin[s + 1]))
      if (pieces.step[i] >= 0) assert.ok(seen[5 * s + 4] >= seen[5 * pieces.step[i] + 4])
  assert.equal(seen.at(-1), 4 * pieces.steps.at(-1))
  for (const [s] of errors(plain).entries()) assert.equal(offWithout(rough, s), offWithout(plain, s))
  assert.equal(laterOf({ later: 9, share: 0.5 }, rough), laterOf({ later: 9, share: 0.5 }, plain))
  void store.outlinesNow()
  for (let k = 0; k < 100; k++) {
    store.load(1e9)
    await new Promise((done) => setTimeout(done))
  }
  assert.ok(plain.here.some(Boolean) && !plain.here.every(Boolean))
  assert.deepEqual([...rough.here], [...plain.here])
})

test('Whoever reads gets more to do before the next picture', async () => {
  const { store } = await row(64 * 2 ** 20, async (from, to) => inMemory(from, to))
  const [{ shape }] = store.present()
  for (const s of shape.here.keys()) store.ask(shape, s, 60)
  store.load(1e9)
  for (let k = 0; k < 200 && store.waits(); k++) {
    await new Promise((done) => setTimeout(done))
    store.feed(1e9, 1e3)
  }
  assert.ok(!store.waits() && shape.here.every(Boolean))
  assert.equal(store.forgotten, 0)
})

test('What had to leave the card goes there again without being read', async () => {
  const read = []
  const layer = { waits: () => false, add() {}, send() {}, pack: packUp }
  const store = storeOf(card(), 31, 2 ** 21, false, layer)
  const shapes = []
  for (let i = 0; i < 12; i++) shapes.push(await store.add(head.slice(), inMemory))
  for (const [i, one] of shapes.entries()) {
    const own = one.read
    one.read = (step, by) => (read.push(`${i} ${step}`), own(step, by))
  }
  const bring = (one) => {
    for (const s of one.here.keys()) store.ask(one, s, 60)
    store.load(1e9)
  }
  bring(shapes[0])
  const first = read.length
  assert.ok(first && shapes[0].here.every(Boolean))
  for (const one of shapes.slice(1)) bring(one)
  assert.ok(!shapes[0].here.every(Boolean), 'there was room for all')
  const before = read.length
  bring(shapes[0])
  assert.ok(shapes[0].here.every(Boolean))
  assert.equal(read.length, before)
})

test('What a view had can be brought before anyone looks, and then nothing is missed', async () => {
  const before = await row(64 * 2 ** 20)
  for (let i = 0; i < 40; i++) before.look(3)
  const steps = before.store.present().map(({ steps }) => steps)
  assert.ok(steps[0].length)
  const later = (from, to) => Promise.resolve(inMemory(from, to))
  const { store, look } = await row(64 * 2 ** 20, later)
  const { version } = store
  const shapes = store.present().map(({ shape }) => shape)
  store.bring((shape) => steps[shapes.indexOf(shape)])
  while (store.waits()) {
    store.load(1e5)
    await new Promise((done) => setTimeout(done))
  }
  assert.ok(store.version > version)
  assert.deepEqual(
    store.present().map(({ steps }) => steps),
    steps,
  )
  const { sent } = store
  assert.equal(look(3), before.look(3))
  assert.equal(store.sent, sent)
})

test('What stands around keeps enough to turn to, even where the view fills everything', async () => {
  const limit = 2 ** 20
  const store = storeOf(card(), 31, limit, true)
  let heard = 0
  const above = new Float64Array(notches + 1),
    around = new Float64Array(notches + 1)
  // The view would fill the store three times over, and gets smaller with every notch.
  for (let k = 1; k <= notches; k++) above[k] = (3 * limit) / notches
  // What is around needs a tenth of it to be a few times too coarse, and far more to be finer.
  around.fill(limit / 10 / 31, 6).fill(limit, 0, 6)
  store.reader = {
    moved() {},
    turned() {},
    uses: () => false,
    heard: () => ++heard,
    wants: () => ({ above, floor: 1, around }),
  }
  for (let i = 0; i < 40; i++) store.load(4e6)
  assert.ok(store.wide < 8, `${store.wide} times too coarse`)
  assert.ok(store.read + store.around <= limit)
})

test('What stands around leaves room for mirrors, but not all it has', async () => {
  const limit = 2 ** 20
  const wide = []
  for (const passes of [0, limit / 4, 4 * limit]) {
    const store = storeOf(card(), 31, limit, true)
    let heard = 0
    const around = new Float64Array(notches + 1).fill(limit / 10 / 31, 6).fill(limit / 10, 0, 6)
    store.reader = {
      moved() {},
      turned() {},
      uses: () => false,
      heard: () => ++heard,
      wants: () => ({ above: new Float64Array(notches + 1), floor: 1, around, passes }),
    }
    for (let i = 0; i < 40; i++) store.load(4e6)
    assert.equal(store.strain, 1)
    wide.push(store.wide)
  }
  assert.ok(wide[0] < wide[1] && wide[1] < wide[2] && wide[2] < 8, wide.join())
})

test('What was needed a moment ago, is near behind one or kept for later goes after what nobody wants', async () => {
  for (const how of ['lately', 'near', 'kept', 'neither']) {
    // Room for as many steps of two shapes, but not of all three.
    const store = storeOf(card(), 31, 1.5 * 2 ** 20, true)
    const shapes = []
    for (let i = 0; i < 3; i++) shapes.push(await store.add(head.slice(), inMemory))
    const [first, second, third] = shapes
    let heard = 0
    store.reader = {
      moved() {},
      turned() {},
      uses: () => false,
      // A moment is eight seconds, and one passes with each picture.
      clock: () => 1e6 + 1000 * heard,
      usedAt: (shape) => (how === 'lately' && shape === first ? 1e6 + 1000 * heard : 0),
      round: (shape) => (how === 'near' && shape === first ? 1.5 : 0),
      heard: () => heard,
      wants: () => ({ above: new Float64Array(37), floor: 1, around: new Float64Array(37) }),
    }
    const some = (shape) => [...shape.here.keys()].slice(0, 24)
    const there = (shape) => some(shape).filter((s) => shape.here[s]).length
    const come = (shape, keep) => {
      store.bring((one) => (one === shape ? some(shape) : undefined), keep)
      for (let i = 0; i < 20; i++, heard++) store.load(4e6)
    }
    come(first, how === 'kept')
    const before = there(first)
    assert.ok(before > 0)
    const went = () => before - there(first)
    for (let i = 0; i < 6; i++) come(i % 2 ? second : third)
    if (how === 'neither') assert.ok(went() > 0)
    else assert.equal(went(), 0, how)
    store.keepNone()
  }
})

test('Room that is made ahead lets shapes come without anything having to go for them', async () => {
  const bytes = 12 * 2 ** 20
  const used = []
  for (const ahead of [false, true]) {
    const store = storeOf(card(), 31, bytes, true)
    const shapes = []
    for (let i = 0; i < 24; i++) shapes.push(await store.add(head.slice(), inMemory))
    let heard = 0,
      gone = 0
    store.reader = {
      moved: (shape, i) => void (gone += +(shape.place[i] < 0)),
      turned() {},
      uses: () => false,
      heard: () => heard,
      wants: () => ({ above: new Float64Array(37), floor: 1, around: new Float64Array(37) }),
    }
    let forced = 0,
      came = 0
    for (let round = 0; round < 48; round++) {
      store.bring((one) => (one === shapes[round % 24] ? [...one.here.keys()].slice(0, 24) : undefined))
      for (let i = 0; i < 30; i++, heard++) {
        if (ahead) store.makeRoom()
        const [before, sent] = [gone, store.sent]
        // A little at a time, as a picture does.
        store.load(1e4)
        if (round < 24) continue
        came += +(store.sent > sent)
        forced += +(gone > before)
      }
    }
    assert.ok(came > 20)
    if (ahead) assert.ok(forced <= came / 100, `${forced} of ${came}`)
    else assert.ok(forced > 5, 'only ' + forced)
    used.push(store.used)
  }
  // Only a little is given up for it.
  assert.ok(used[1] > 0.85 * used[0], used.join())
})

test('pieces that a worker hands over leave the page once they are on the card', async () => {
  for (const onCard of [true, false]) {
    const store = storeOf(card(), 31, 512 * 2 ** 20)
    if (onCard)
      store.reader = {
        moved() {},
        turned() {},
        uses: () => true,
        heard: () => 0,
        wants: () => ({ above: new Float64Array(37), floor: 1, around: new Float64Array(37) }),
      }
    const given = []
    const read = reader()(readPieces(head.slice()), inMemory)
    const source = Object.assign((from, to) => body.subarray(from, to), {
      async steps(s) {
        const pieces = (await read(s)).map(({ corner, rows }) => {
          const buffer = rows.buffer.slice(0)
          return {
            rows: new Uint8Array(buffer, 0, rows.length),
            corner: new Uint16Array(buffer, rows.length, corner.length),
          }
        })
        given.push(...pieces.map(({ rows }) => rows.buffer))
        return pieces
      },
    })
    const shape = await store.add(head.slice(), source)
    store.bring((one) => one === shape && [shape.here.length - 1, 0])
    for (let i = 0; i < 20; i++) {
      store.load(4e6)
      await new Promise((done) => setTimeout(done))
    }
    assert.ok(given.length > 0)
    assert.ok(shape.state.some((state) => state === 2))
    for (const { detached } of given) assert.equal(detached, onCard)
  }
})

test('A shape can come with only the pieces that are drawn, and gets the others later', async () => {
  const store = storeOf(card(), 31, 512 * 2 ** 20)
  store.reader = {
    moved() {},
    turned() {},
    uses: () => false,
    heard: () => 0,
    wants: () => ({ above: new Float64Array(37), floor: 1, around: new Float64Array(37) }),
  }
  const shape = await store.add(head.slice(), inMemory)
  const { begin, step, under, place, here } = shape
  // The finest step and all that it stands on.
  const all = new Set([here.length - 1])
  for (const s of all) for (const u of under[s]) all.add(u)
  const lots = []
  for (const s of all) {
    const pieces = await shape.read(s)
    const which = [...pieces.keys()].map((k) => begin[s] + k).filter((i) => !all.has(step[i]))
    lots.push({ which, pieces: which.map((i) => pieces[i - begin[s]]) })
  }
  const missing = () => {
    let sum = 0
    for (let s = 0; s < here.length; s++)
      if (here[s]) for (let i = begin[s]; i < begin[s + 1]; i++) sum += place[i] < 0
    return sum
  }
  // Without a step that others stand on, or a piece that is drawn, nothing is taken.
  const steps = [...all]
  const last = Math.min(...all)
  const without = steps.filter((s) => s !== last)
  assert.equal(store.fill(shape, without, lots), false)
  const short = lots.map((one, n) =>
    n ? one : { which: one.which.slice(1), pieces: one.pieces.slice(1) },
  )
  assert.equal(store.fill(shape, steps, short), false)
  assert.equal(store.used > 0 && here.some(Boolean), false)

  assert.equal(store.fill(shape, steps, lots), true)
  assert.ok(store.gaps() && missing() > 0)
  // Not while nobody can walk.
  store.mends = false
  store.load(1e9)
  assert.ok(!store.waits())
  store.mends = true
  // Whatever replaces a missing piece has to be drawn from everywhere.
  for (const s of all)
    for (let i = begin[s]; i < begin[s + 1]; i++) if (place[i] < 0) assert.ok(shape.lean[step[i]])
  // Nor while somebody may still wait for something else.
  for (let i = 0; i < 50; i++) store.load(4e6)
  assert.ok(!store.waits())
  for (let i = 0; i < 100 && store.gaps(); i++) {
    store.load(4e6)
    await new Promise((done) => setTimeout(done))
  }
  assert.equal(missing(), 0)
  assert.equal(shape.lean, undefined)
})

test('The card knows as how much missed a step waits, so that somebody who misses it more can say so', async () => {
  const store = storeOf(card(), 31, 8 * 2 ** 20, true)
  const shape = await store.add(head.slice(), inMemory)
  const waits = []
  store.reader = {
    moved() {},
    turned() {},
    waits: (_, step, by) => step === 0 && waits.push(by),
    uses: () => false,
    heard: () => 0,
    wants: () => ({ above: new Float64Array(37), floor: 1, around: new Float64Array(37) }),
  }
  store.ask(shape, 0, 20, 'mirror')
  store.ask(shape, 0, 3, 'sun')
  store.ask(shape, 0, 1200, 'eye')
  assert.deepEqual(waits, [20, 1200])
})

test('Of what nobody uses that goes first which was used longest ago, whenever it came', async () => {
  const store = storeOf(card(), 31, 1.5 * 2 ** 20, true)
  const shapes = []
  for (let i = 0; i < 3; i++) shapes.push(await store.add(head.slice(), inMemory))
  let heard = 0
  const used = new Map()
  store.reader = {
    moved() {},
    turned() {},
    uses: () => false,
    clock: () => 1e6 + 1000 * heard,
    usedAt: (shape) => used.get(shape) ?? 0,
    heard: () => heard,
    wants: () => ({ above: new Float64Array(37), floor: 1, around: new Float64Array(37) }),
  }
  const some = (shape) => [...shape.here.keys()].slice(0, 24)
  const there = (shape) => some(shape).filter((s) => shape.here[s]).length
  const come = (shape) => {
    used.set(shape, 1e6 + 1000 * heard)
    store.bring((one) => (one === shape ? some(shape) : undefined))
    for (let i = 0; i < 20; i++, heard++) store.load(4e6)
  }
  const [first, second, third] = shapes
  come(first)
  come(second)
  const [a, b] = [there(first), there(second)]
  assert.ok(a && b)
  // The first is looked at again, but it lies there already and nothing has to come.
  used.set(first, 1e6 + 1000 * heard)
  heard += 20
  come(third)
  assert.equal(there(first), a)
  assert.ok(there(second) < b)
})

test('Just after a leap nothing goes until the card has told what is in view, and then all comes', async () => {
  const store = storeOf(card(), 31, 1.5 * 2 ** 20, true)
  const shapes = []
  for (let i = 0; i < 3; i++) shapes.push(await store.add(head.slice(), inMemory))
  let heard = 0,
    unsure = false,
    gone = 0
  store.reader = {
    moved: (shape, i) => void (gone += +(shape.place[i] < 0)),
    turned() {},
    uses: () => false,
    clock: () => 1e6 + 1000 * heard,
    usedAt: () => 0,
    unsure: () => unsure,
    heard: () => heard,
    wants: () => ({ above: new Float64Array(37), floor: 1, around: new Float64Array(37) }),
  }
  const some = (shape) => [...shape.here.keys()].slice(0, 24)
  const all = (shape) => some(shape).every((s) => shape.here[s])
  const load = () => {
    store.makeRoom()
    for (let i = 0; i < 20; i++) store.load(4e6)
  }
  for (const shape of [shapes[0], shapes[1]]) {
    store.bring((one) => (one === shape ? some(shape) : undefined))
    load()
  }
  unsure = true
  gone = 0
  store.bring((one) => (one === shapes[2] ? some(shapes[2]) : undefined))
  load()
  assert.equal(gone, 0)
  assert.ok(!all(shapes[2]) && store.waits())
  // Nothing is asked for twice, and nothing is taken for too large.
  assert.ok(!store.full())
  unsure = false
  heard++
  load()
  assert.ok(all(shapes[2]) && gone > 0)
})

test('What waits for room after a leap is still whole when the room comes, however much came since', async () => {
  const layer = { waits: () => false, add() {}, send() {}, pack: packUp }
  // Hardly anything stays in memory, so whatever comes pushes out the rest.
  const store = storeOf(card(), 31, 1.5 * 2 ** 20, true, layer, 0.94, 1, 3e5)
  const shapes = []
  for (let i = 0; i < 4; i++) shapes.push(await store.add(head.slice(), inMemory))
  let heard = 0,
    unsure = false
  store.reader = {
    moved() {},
    turned() {},
    uses: () => false,
    clock: () => 1e6 + 1000 * heard,
    usedAt: () => 0,
    unsure: () => unsure,
    heard: () => heard,
    wants: () => ({ above: new Float64Array(37), floor: 1, around: new Float64Array(37) }),
  }
  const some = (shape) => [...shape.here.keys()].slice(0, 24)
  const go = (to) => {
    store.bring((one) => (one === shapes[to] ? some(shapes[to]) : undefined))
    for (let i = 0; i < 20; i++) {
      if (!unsure) store.makeRoom()
      store.load(4e6)
    }
  }
  let k = 0
  for (let round = 0; round < 40; round++) {
    unsure = round % 2 === 0
    heard++
    go(k++ % 4)
  }
  unsure = false
  heard++
  // Where there was no room for a moment whoever looks asks again.
  for (let i = 0; i < 3; i++) go(0)
  assert.ok(some(shapes[0]).every((s) => shapes[0].here[s]))
})

/** A row whose steps come from a line of its own, and what is on it: who reads, and how to let it end. */
async function onALine() {
  const open = new Map()
  const source = Object.assign(inMemory, {})
  const { store } = await row(64 * 2 ** 20, source)
  const shapes = store.present().map(({ shape }) => shape)
  for (const [i, shape] of shapes.entries()) {
    const own = shape.read
    shape.read = (step, by = 1) => {
      const name = `${i} ${step}`
      const one = open.get(name)
      if (one && by > 0) return one.comes
      if (one) return (one.stops(), one.comes)
      let ends, stops
      const comes = new Promise((done, failed) => {
        ends = () => (open.delete(name), done(own(step)))
        stops = () => (open.delete(name), failed(new DOMException('', 'AbortError')))
      })
      open.set(name, { comes, ends, stops })
      return comes
    }
  }
  const rest = () => new Promise((done) => setTimeout(done))
  return { store, shapes, open, rest, names: () => [...open.keys()].sort() }
}

test('While a new place comes nothing is read but for the eye and its shade, and the rest goes on by itself after that', async () => {
  const { store, shapes, open, rest, names } = await onALine()
  store.ask(shapes[0], 0, 90, 'outline')
  store.ask(shapes[1], 0, 90, 'mirror')
  store.load(1e9)
  assert.deepEqual(names(), ['0 0', '1 0'])
  store.only(true, true)
  store.ask(shapes[2], 0, 500, 'mirror')
  store.ask(shapes[3], 0, 1.1, 'eye')
  store.ask(shapes[4], 0, 1.1, 'cast')
  // One that others wait for is needed here as well.
  store.ask(shapes[1], 0, 1.1, 'eye')
  await rest()
  store.load(1e9)
  assert.deepEqual(names(), ['1 0', '3 0', '4 0'])
  for (const { ends } of [...open.values()]) ends()
  await rest()
  store.load(1e9)
  store.load(1e9)
  assert.deepEqual(names(), [])
  for (const i of [1, 3, 4]) assert.ok(shapes[i].here[0])
  // However long it takes, nobody has to ask again.
  for (let k = 0; k < 100; k++) store.load(1e9)
  store.only(false)
  store.load(1e9)
  assert.deepEqual(names(), ['0 0', '2 0'])
})

test('While a new place comes the eye is heard about what others had asked for, however much they miss it', async () => {
  const { store, shapes, rest, names } = await onALine()
  const waits = new Map()
  const reader = {
    moved() {},
    turned() {},
    uses: () => true,
    usedAt: () => 0,
    clock: () => 0,
    unsure: () => false,
    heard: () => 0,
    wants: () => ({ above: new Float64Array(37), floor: 1, around: new Float64Array(37) }),
  }
  store.reader = { ...reader, waits: (shape, step, by) => waits.set(shape, by) }
  store.ask(shapes[0], 0, 90, 'outline')
  store.ask(shapes[1], 0, 3, 'eye')
  assert.deepEqual([...waits.values()], [90, 3])
  // What the eye missed before the leap is missed no more either.
  store.only(true, true)
  assert.deepEqual([...waits.values()], [0, 0])
  store.ask(shapes[2], 0, 90, 'outline')
  assert.equal(waits.get(shapes[2]), 0)
  store.ask(shapes[0], 0, 2, 'eye')
  assert.ok(waits.get(shapes[0]) >= 2)
  await rest()
  store.load(1e9)
  assert.deepEqual(names(), ['0 0'])
  store.only(false)
  assert.equal(waits.get(shapes[2]), 90)
})

test('Whatever others ask for and however often one leaps, what the eye misses comes while it has its turn, and its shade', async () => {
  // The last three and 2 each found a way of their own in which something stayed missing.
  for (const seed of [...Array(20).keys(), 133, 139, 355].map((k) => k || 2)) {
    let state = seed
    const any = (n) => Math.floor(((state = (state * 48271) % 2147483647) / 2147483647) * n)
    const { store, shapes, open, rest } = await onALine()
    const waits = new Map()
    const name = (shape, step) => shapes.indexOf(shape) * 1000 + step
    store.reader = {
      moved() {},
      turned: (shape, step) => waits.set(name(shape, step), shape.state[step] === 1 ? 1e30 : 0),
      waits: (shape, step, by) => waits.set(name(shape, step), by),
      uses: () => true,
      usedAt: () => 0,
      clock: () => 0,
      unsure: () => false,
      heard: () => 0,
      wants: () => ({ above: new Float64Array(37), floor: 1, around: new Float64Array(37) }),
    }
    // As the card does it: it keeps quiet about what somebody else misses more (`sooner` in chooser.ts).
    const look = (who, seen, by, rank) => {
      for (const [shape, step] of seen)
        if (!shape.here[step] && by * rank > 2 * (waits.get(name(shape, step)) ?? 0))
          store.ask(shape, step, by * rank, who)
    }
    const some = (n) => Array.from({ length: n }, () => [shapes[any(shapes.length)], any(4)])
    const go = async (place, answers, shade = some(2)) => {
      look('eye', place, 1.5, 1)
      look('cast', shade, 2, 1)
      store.load(1e9)
      for (let k = 0; k < answers; k++) [...open.values()][any(open.size)]?.ends()
      await rest()
    }
    for (let leap = 0; leap < 4; leap++) {
      store.only(false)
      for (const [shape, step] of some(6)) store.ask(shape, step, 20 + any(9), 'outline')
      for (let k = any(3); k > 0; k--) await go(some(2), any(2))
      store.only(true, true)
      const place = some(5),
        shade = some(2)
      for (let k = 0; k < 40; k++) await go(place, 1, shade)
      const lacks = [...place, ...shade]
        .filter(([shape, step]) => !shape.here[step])
        .map(([s, i]) => name(s, i))
      assert.deepEqual(lacks, [], `seed ${seed}, leap ${leap}`)
    }
  }
})

test('What the page writes itself waits for no line, and a picture takes in no more of it than it may', async () => {
  const { store, shapes, rest } = await onALine()
  const slow = shapes.slice(0, 6),
    own = shapes.slice(6)
  for (const shape of own) {
    shape.source = Object.assign(() => new Uint8Array(0), { written: true })
    shape.read = (step) => simple(shape, step)
  }
  const near = reader()
  const simple = (_, step) => near(readPieces(head.slice()), inMemory)(step)
  // All places on the line are taken by what comes before them.
  for (const shape of slow) for (const s of shape.here.keys()) store.ask(shape, s, 2000, 'eye')
  store.load(1e9)
  store.outline(() => 50)
  for (const shape of own) store.ask(shape, 0, 1.5, 'eye')
  store.load(1)
  const there = () => own.filter(({ here }) => here[0]).length
  assert.ok(there() > 0 && there() < own.length, `${there()} are there`)
  assert.ok(store.writes())
  for (let k = 0; k < 20; k++) store.load(1)
  await rest()
  assert.equal(there(), own.length)
  assert.ok(!store.writes() && store.waits(), 'only the line is waited for')
})

test('For where somebody is going nothing is asked that stays anyway, unless it is missed much there', async () => {
  const { store, shapes } = await onALine()
  const [near, far] = shapes
  store.stay((shape) => (shape === far ? () => true : undefined))
  void store.outlinesNow()
  store.only(true)
  store.load(1e9)
  const last = far.here.length - 1
  for (const by of [3, 5]) {
    store.ask(near, last, by, 'goal')
    store.ask(far, last, by, 'goal')
    assert.equal(near.state[last], 1)
    assert.equal(far.state[last], by === 3 ? 0 : 1)
  }
})
