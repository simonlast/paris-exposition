// A hedge from some steps away: one triangle for all leaves of a small cell (src/plants/tufts.ts).
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { leavesOf, packed, reachOf, shown, standing, tufts } from '../src/plants/tufts.ts'
import { apart, lots, stretches, tuftedFrom, cells, step } from '../src/plants/stretches.ts'

const dice = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647
// A heap of single leaves, two centimetres long, that face anywhere.
function heap(many, wide) {
  const roll = dice(7),
    position = [],
    normal = []
  for (let i = 0; i < many; i++) {
    const at = [0, 1, 2].map(() => (roll() - 0.5) * wide)
    const a = new T.Vector3(roll() - 0.5, roll() - 0.5, roll() - 0.5).normalize()
    const b = new T.Vector3(roll() - 0.5, roll() - 0.5, roll() - 0.5).cross(a).normalize()
    const n = a.clone().cross(b)
    for (const [u, v] of [
      [-1, -0.5],
      [1, -0.5],
      [0, 1],
    ]) {
      position.push(...at.map((x, k) => x + 0.01 * (u * a.getComponent(k) + v * b.getComponent(k))))
      normal.push(n.x, n.y, n.z)
    }
  }
  const index = Array.from({ length: 3 * many }, (_, i) => i)
  return leavesOf(position, normal, () => [0.5, 0.1, 0.2, 0.05], index)
}

test('Tufts keep what the leaves have in all, and few are left', () => {
  const leaves = heap(20000, 1)
  const t = tufts(leaves, undefined, 0.1)
  const sum = (list) => list.reduce((a, b) => a + b, 0)
  assert.ok(t.count < leaves.count / 8, `${t.count} tufts`)
  assert.ok(Math.abs(sum(t.area) / sum(leaves.area) - 1) < 1e-3)
  for (let i = 0; i < t.count; i++) {
    assert.ok(Math.abs(t.colour[3 * i + 1] - 0.2) < 1e-4 && Math.abs(t.sky[i] - 0.5) < 1e-4)
    // Leaves that face anywhere leave no direction, and those of one tuft lie in its cell.
    assert.ok(t.flat[i] > 0.3 && t.flat[i] <= 1, `${t.flat[i]}`)
    assert.ok(t.spread[i] < 0.1 ** 2 / 4, `${t.spread[i]}`)
  }
})

test('A tuft of one leaf covers about what the leaf does', () => {
  const leaves = heap(300, 40)
  const t = tufts(leaves, undefined, 0.05)
  assert.ok(t.count > 295)
  let all = 0
  for (let i = 0; i < t.count; i++) {
    const wide = reachOf(t, i, 1)
    all += (wide * wide * 3 * Math.sqrt(3)) / 4
  }
  const once = leaves.area.reduce((a, b) => a + b, 0)
  assert.ok(all > 0.5 * once && all < 1.3 * once, `${all / once} of it`)
})

test('Plants stand where their matrix puts them, and grow with it', () => {
  const one = heap(50, 0.2)
  const place = new T.Matrix4().compose(
    new T.Vector3(3, 1, -2),
    new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), 1),
    new T.Vector3(2, 2, 2),
  )
  const all = standing([one], [...place.elements], [0], [0.5])
  const p = new T.Vector3().fromArray(one.middle).applyMatrix4(place)
  assert.ok(p.distanceTo(new T.Vector3().fromArray(all.middle)) < 1e-5)
  assert.ok(Math.abs(all.area[0] / one.area[0] - 4) < 1e-4)
  assert.ok(Math.abs(all.sky[0] - 0.5 * 0.6) < 1e-6)
})

test('What lies deep inside is seen less often than what lies outside', () => {
  const leaves = heap(60000, 0.6),
    see = shown(leaves, 600)
  const mean = (deep) => {
    let sum = 0,
      many = 0
    for (let i = 0; i < leaves.count; i++) {
      const out = Math.max(...[0, 1, 2].map((k) => Math.abs(leaves.middle[3 * i + k])))
      if (out < 0.15 === deep) {
        sum += see[i]
        many++
      }
    }
    return sum / many
  }
  assert.ok(mean(true) < 0.2 * mean(false))
})

test('What the card gets says the same to half a percent', () => {
  const t = tufts(heap(5000, 1), undefined, 0.1),
    p = packed(t)
  for (let i = 0; i < t.count; i++) {
    for (let k = 0; k < 3; k++)
      assert.ok(
        Math.abs(p.low[k] + (p.place[12 * i + k] * p.wide) / 65535 - t.middle[3 * i + k]) <
          1e-4 * p.wide,
      )
    const two = Math.floor(p.place[12 * i + 3] / 256)
    assert.ok(Math.abs((two / 255) * p.most[0] - Math.sqrt(t.room[i])) < 0.005 * p.most[0])
  }
})

test('Every place of a hedge is drawn from any distance, by plants or by tufts of one step', async () => {
  const scene = new T.Scene(),
    places = new Float32Array(16 * 40)
  for (let i = 0; i < 40; i++) new T.Matrix4().setPosition(i / 5, 0, 0).toArray(places, 16 * i)
  const own = lots(places)
  assert.deepEqual(
    own.flat().sort((a, b) => a - b),
    [...Array(40).keys()],
  )
  const lay = () =>
    own.map((lot) => {
      const mesh = new T.InstancedMesh(new T.BufferGeometry(), undefined, lot.length)
      lot.forEach((i, n) => mesh.setMatrixAt(n, new T.Matrix4().setPosition(i / 5, 0, 0)))
      return mesh
    })
  const plants = lay(),
    before = plants.map((m) => m.instanceMatrix.array.slice())
  const made = []
  const { Worker: had, dispatchEvent: told } = globalThis
  globalThis.Worker = class {
    terminate() {}
    postMessage({ name }) {
      const few = tufts(heap(500, 1), undefined, 0.3)
      queueMicrotask(() => this.onmessage({ data: { name, steps: cells.map(() => packed(few)) } }))
      made.push(name)
    }
  }
  globalThis.dispatchEvent = () => true
  try {
    const all = stretches(scene, new T.MeshStandardMaterial())
    const stretch = () => ({
      kind: 'box',
      places: new Float32Array(16),
      which: new Uint8Array(1),
      dim: [0],
    })
    const ball = new T.Sphere(new T.Vector3(4, 0, 0), 4.2)
    all.add('hedge', new T.Matrix4(), stretch, plants, ball)
    all.add('hedge', new T.Matrix4(), stretch, lay(), ball)
    const at = new T.Vector3(-9, 0, 0)
    all.begin()
    all.show(at, 1)
    const on = () => own.flatMap((lot, k) => lot.map((i) => plants[k].visible && 9 + i / 5))
    // Until the tufts are there every plant stays.
    assert.equal(on().filter(Boolean).length, 40)
    await new Promise((n) => setTimeout(n))
    assert.deepEqual(made, ['hedge'])
    const now = performance.now
    let clock = now.call(performance)
    performance.now = () => (clock += 100)
    for (let i = 0; i < 80; i++) all.show(at, 1)
    performance.now = now
    const stay = on().filter(Boolean)
    assert.ok(
      Math.max(...stay) >= tuftedFrom && Math.max(...stay) < tuftedFrom + 0.7 + apart,
      `${Math.max(...stay)}`,
    )
    const bands = scene.children.filter((m) => m.visible).map((m) => m.geometry.attributes.band.array)
    assert.ok(bands.length > 0)
    // Without normals three.js lights each as if it faced the eye.
    assert.ok(
      scene.children.every((m) => m.geometry.attributes.normal && m.geometry.attributes.position),
    )
    const steps = scene.children
      .filter((_, i) => i % 2 === 0)
      .map((m) => [...m.geometry.attributes.band.array])
    steps.slice(1).forEach(([from], k) => assert.equal(from, steps[k][1]))
    assert.ok(Math.abs(steps[3][1] / steps[3][0] - step) < 1e-4)
    // Back to it, and its leaves are there again.
    all.show(new T.Vector3(4, 0, 0), 1)
    assert.equal(on().filter(Boolean).length, 40)
    // Their lists stay as they are: one that is filled again leaves the core's choice of pieces.
    for (const [k, { instanceMatrix: m }] of plants.entries()) {
      assert.equal(m.usage, T.StaticDrawUsage)
      assert.equal(m.version, 0)
      assert.deepEqual(m.array, before[k])
    }
  } finally {
    globalThis.Worker = had
    globalThis.dispatchEvent = told
  }
})
