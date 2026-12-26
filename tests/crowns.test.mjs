import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { answer, crownWork } from '../src/plants/crownWork.ts'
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
