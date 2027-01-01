import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import * as T from 'three'
import { answer, crownWork } from '../src/plants/crownWork.ts'
import { crownLevels } from '../src/plants/treeCrown.ts'
import { forms } from '../src/renderer/standIns.ts'
import { everything, plot } from './plants.mjs'

// Trees that a worker sets out while somebody walks, held against the same trees that the page
// sets out by itself.
const trees = Array.from({ length: 10 }, (_, i) => ({
  x: 9 * (i % 5),
  z: i < 5 ? -5 : 5,
  height: 12,
  width: 1,
  angle: 1.18 * i,
}))
/** Two such avenues, one of them with a worker that answers when it is told to. */
async function avenues() {
  const here = plot(trees)
  let hand
  globalThis.Worker = class {
    waiting = []
    constructor() {
      hand = this
    }
    postMessage(data) {
      const own = structuredClone(data)
      if (Array.isArray(own)) this.work = crownWork(own)
      else this.waiting.push(own)
    }
    answer() {
      const ask = this.waiting.shift()
      if (ask) this.onmessage({ data: structuredClone(answer(this.work, ask)) })
      return !!ask
    }
    terminate() {}
  }
  try {
    return { here, there: plot(trees), hand }
  } finally {
    delete globalThis.Worker
  }
}
const eye = new T.Vector3()
/** What is listed: each bunch with its level, what each tree is told, and the leaves one by one. */
function lists({ scene }) {
  const levels = new Map(),
    rows = new Map(),
    met = new Map()
  let single = 0
  for (const mesh of scene.children) {
    const [, form, blade] = mesh.name.match(/^Trees (\d+) · (\w+)$/) ?? []
    if (blade === 'fine') single += mesh.count
    if (!mesh.userData.trees) continue
    const { data } = mesh.userData.trees.image
    for (let i = 0; i < data.length; i += 24)
      rows.set(`${form} ${i / 24}`, [...data.subarray(i, i + 24)])
    // The meshes of a form come by level.
    const level = (met.get(form) ?? -1) + 1
    met.set(form, level)
    const { array } = mesh.geometry.attributes.bunchAt
    for (const bunch of array.subarray(0, mesh.count)) {
      const key = `${form} ${bunch}`
      assert.ok(!levels.has(key), 'drawn twice')
      levels.set(key, level)
    }
  }
  return { levels, single, rows }
}
const pictures = (both, x, rests = false) => {
  eye.set(x, 1.62, 0.4)
  both.here.advance(0, eye, everything)
  both.there.advance(0, eye, everything, undefined, undefined, rests)
  return [lists(both.here), lists(both.there)]
}
/** How far the eye is from where a tree's nearest leaves were picked. */
const behind = (row) => new T.Vector3().fromArray(row, 20).distanceTo(eye)
/**
 * The same bunches of the same trees. Those far off of which neighbours left nothing are listed until
 * the worker has told so.
 */
function sameBunches(b, a) {
  for (const bunch of a.levels.keys()) assert.ok(b.levels.has(bunch), `${bunch} is missing`)
  for (const bunch of b.levels.keys())
    assert.ok(a.levels.has(bunch) || !(bunch.split(' ')[1] & 2048), `${bunch} is too many`)
}
/** Every bunch at its level. In haste some come along of which neighbours have left nothing. */
function whole(b, a) {
  for (const [bunch, level] of a.levels) assert.equal(b.levels.get(bunch), level, bunch)
}
const settled = () => new Promise((done) => setImmediate(done))

test('While somebody walks no leaf is missing or late, though a worker lists them', async () => {
  const both = await avenues()
  // The first picture is whole at once.
  let [a, b] = pictures(both, -55)
  whole(b, a)
  let differ = 0,
    all = 0,
    asked = 0
  for (let k = 1; k < 280; k++) {
    ;[a, b] = pictures(both, -55 + 0.25 * k)
    // And as many leaves of those far off. The first answer clears up after the haste.
    if (k > 4) sameBunches(b, a)
    else for (const bunch of a.levels.keys()) assert.ok(b.levels.has(bunch), `${bunch} is missing`)
    for (const [bunch, level] of b.levels) {
      if (!a.levels.has(bunch)) continue
      all++
      const off = Math.abs(level - a.levels.get(bunch))
      assert.ok(off <= 1, `${off} levels off`)
      differ += off
    }
    for (const [tree, row] of b.rows) {
      assert.deepEqual(row.slice(0, 20), a.rows.get(tree).slice(0, 20))
      if (row[23]) assert.ok(behind(row) < 1, `${behind(row)} m behind`)
    }
    await settled()
    // The answer comes while the next picture but one is made.
    if (k % 2 && both.hand.answer()) asked++
  }
  assert.ok(asked > 60, `asked ${asked} times`)
  assert.ok(differ < 0.05 * all, `${differ} of ${all} by another level`)
  // One who stops sees everything as if the page had done it, without having to move.
  for (let k = 0; k < 12; k++) {
    pictures(both, 14.75, true)
    await settled()
    both.hand.answer()
  }
  ;[, b] = pictures(both, 14.75, true)
  const close = [...b.rows.values()].filter((row) => row[23])
  assert.ok(b.single > 100 && close.length)
  for (const row of close) assert.ok(behind(row) <= 0.1201, `${behind(row)} m behind`)
  // After a leap the page has the crowns at once. The leaves within reach stay where they were, and so
  // does what the crowns leave out for them, until the worker has told the new ones.
  const { single } = b
  ;[a, b] = pictures(both, 4)
  whole(b, a)
  assert.equal(b.single, single)
  for (const row of b.rows.values()) if (row[23]) assert.ok(behind(row) > 10)
  for (let k = 0; k < 3; k++) {
    await settled()
    both.hand.answer()
    ;[a, b] = pictures(both, 4, true)
  }
  assert.deepEqual(b.levels, a.levels)
  assert.deepEqual(b.rows, a.rows)
  assert.equal(b.single, a.single)
})

test('A worker that fails leaves the trees to the page', async () => {
  const both = await avenues()
  pictures(both, 0)
  pictures(both, 0.5)
  await settled()
  both.hand.onerror()
  both.hand.answer()
  for (let k = 1; k < 30; k++) {
    const [a, b] = pictures(both, 0.5 + 0.2 * k)
    sameBunches(b, a)
    assert.deepEqual(b.rows, a.rows)
    await settled()
  }
  const [a, b] = pictures(both, 20)
  assert.deepEqual(b.levels, a.levels)
  assert.deepEqual(b.rows, a.rows)
})

test('Balls from the worker are those that the page would make', async () => {
  const both = await avenues()
  const ballsOf = ({ scene }) => {
    const told = new Set()
    const gl = { getExtension: () => ({ stays: (balls) => told.add(balls) }) }
    for (const mesh of scene.children)
      if (mesh.userData.trees) mesh.onBeforeRender({ getContext: () => gl })
    return [...told]
  }
  // To and fro between far and near, so that room is given back and taken again.
  for (const from of [10, 700, 20])
    for (let k = 0; k < 120; k++) {
      pictures(both, from + (k % 2) * 0.4)
      await settled()
      both.hand.answer()
    }
  /** The balls by tree and bunch, wherever their page lies. */
  const placed = (grove) => {
    const at = new Map()
    for (const [i, { at: all }] of ballsOf(grove).entries())
      for (const key of lists(grove).levels.keys()) {
        const [form, bunch] = key.split(' ').map(Number)
        if (form !== forms[i]) continue
        const o = 4 * (all[bunch >> 11] + (bunch & 2047))
        at.set(key, [...all.subarray(o, o + 4)])
      }
    return at
  }
  const forms = [
    ...new Set(both.here.scene.children.filter((m) => m.userData.trees).map((m) => Number(m.name[6]))),
  ]
  const [a, b] = [both.here, both.there].map(placed)
  assert.ok(a.size > 1000)
  for (const [key, ball] of b) assert.deepEqual(ball, a.get(key), key)
})

test('In flight half of the trees are listed anew in each picture, and none in view is missing', () => {
  const grove = Array.from({ length: 160 }, (_, i) => ({
    x: 12 * (i % 16) - 90,
    z: 14 * Math.floor(i / 16),
    height: 9 + (i % 3) * 2,
    width: 1,
    angle: 1.18 * i,
  }))
  const [flown, true_] = [plot(grove), plot(grove)]
  const lens = new T.PerspectiveCamera(55, 1.5, 0.45, 2500),
    view = new T.Frustum()
  const go = (z, yaw = 0) => {
    lens.position.set(0, 45, z)
    lens.rotation.set(-0.35, Math.PI + yaw, 0, 'YXZ')
    lens.updateMatrixWorld()
    view.setFromProjectionMatrix(
      new T.Matrix4().multiplyMatrices(lens.projectionMatrix, lens.matrixWorldInverse),
    )
  }
  const listed = ({ scene }) => {
    const trees = new Map()
    for (const [bunch, level] of lists({ scene }).levels) {
      const [form, at] = bunch.split(' '),
        tree = `${form} ${Number(at) >> 12}`
      trees.set(tree, Math.min(level, trees.get(tree) ?? Infinity))
    }
    return trees
  }
  // How many trees are looked at, by the question that each is asked first.
  const { intersectsBox } = T.Frustum.prototype
  let asked = 0
  T.Frustum.prototype.intersectsBox = function (box) {
    asked++
    return intersectsBox.call(this, box)
  }
  after(() => (T.Frustum.prototype.intersectsBox = intersectsBox))
  const right = () => {
    // The second time nothing moves, so all of them get their turn.
    for (let i = 0; i < 2; i++) true_.advance(0, lens.position, view)
    return listed(true_)
  }
  const work = []
  for (let i = 0; i < 60; i++) {
    go(-90 + 0.9 * i)
    asked = 0
    flown.advance(0, lens.position, view)
    work.push(asked)
    const now = listed(flown)
    for (const tree of right().keys()) assert.ok(now.has(tree), `${tree} is missing in picture ${i}`)
  }
  const [first, ...rest] = work
  assert.ok(Math.max(...rest) < 0.7 * first, `${rest} of ${first} trees`)
  // Whoever turns or stops sees what belongs there at once.
  go(-36, 0.2)
  flown.advance(0, lens.position, view)
  assert.deepEqual(listed(flown), right())
  go(-35, 0.2)
  flown.advance(0, lens.position, view)
  flown.advance(0, lens.position, view)
  assert.deepEqual(listed(flown), right())
})

test('What the wood lacks is asked once for each level, however many trees there are', () => {
  const { off, wish } = forms
  after(() => Object.assign(forms, { off, wish }))
  const row = (many) =>
    Array.from({ length: many }, (_, i) => ({
      x: 6,
      z: 9 * i,
      height: 12,
      width: 1,
      angle: 1.18 * i,
    }))
  // Of the finer wood nothing is there, all else is good.
  const asked = [30, 240].map((many) => {
    const { advance } = plot(row(many))
    let questions = 0
    const finer = new Set(),
      due = []
    forms.off = (set) => {
      // The levels of a form are asked one after the other.
      if (questions++ % crownLevels.length < 4) finer.add(set)
      return finer.has(set) ? Infinity : 1
    }
    forms.wish = (set, away, share) => share === 1 && due.push([finer.has(set), away])
    eye.set(0, 1.62, 40)
    advance(0, eye, everything)
    return { questions, due }
  })
  // The nearest tree that wants it speaks for all.
  assert.ok(asked[0].due.length > 0 && asked[0].due.every(([finer]) => finer))
  assert.ok(asked[0].questions > 0)
  assert.deepEqual(asked[0], asked[1])
})

test('Strips of a mirror have together the leaves of the whole, and each only its own', () => {
  const grove = Array.from({ length: 48 }, (_, i) => ({
    x: 9 * (i % 12) - 50,
    z: -20 - 14 * Math.floor(i / 12),
    height: 9 + (i % 3) * 2,
    width: 1,
    angle: 1.18 * i,
  }))
  const planted = plot(grove)
  const lens = new T.PerspectiveCamera(55, 1.5, 0.45, 2500)
  lens.position.set(0, 1.62, 0)
  lens.updateMatrixWorld()
  const seen = new T.Matrix4().multiplyMatrices(lens.projectionMatrix, lens.matrixWorldInverse)
  const view = new T.Frustum().setFromProjectionMatrix(seen)
  const across = 4,
    along = 6
  const windowAt = (i, k) =>
    new T.Frustum().setFromProjectionMatrix(
      new T.Matrix4()
        .makeScale(across, along, 1)
        .setPosition(across - 1 - 2 * i, along - 1 - 2 * k, 0)
        .multiply(seen),
    )
  const put = (windows, coarser = 1) => {
    planted.advance(0, lens.position, view, undefined, false, { of: 'mirror', coarser, windows })
    return new Set(lists(planted).levels.keys())
  }
  // The balls of a tree come a few at a time. Until then all of it stands for each of its bunches.
  for (let n = 0; n < 200; n++) planted.advance(0, lens.position, view, undefined, false, 'mirror')
  const whole = put([view])
  const together = new Set()
  let sum = 0
  for (let i = 0; i < across; i++)
    for (let k = 0; k < along; k++) {
      const strip = put([windowAt(i, k)])
      for (const bunch of strip) together.add(bunch)
      sum += strip.size
    }
  assert.deepEqual(
    [...whole].filter((bunch) => !together.has(bunch)),
    [],
  )
  assert.deepEqual(
    [...together].filter((bunch) => !whole.has(bunch)),
    [],
  )
  assert.ok(sum < 3 * whole.size, `${sum} for ${whole.size}`)
  // Two panes in one picture have what stands in either.
  const panes = put([windowAt(0, 3), windowAt(3, 3)])
  assert.deepEqual(panes, new Set([...put([windowAt(0, 3)]), ...put([windowAt(3, 3)])]))
  // Coarser dots need fewer leaves, or simpler ones.
  assert.ok(put([view], 2).size <= whole.size)
})
