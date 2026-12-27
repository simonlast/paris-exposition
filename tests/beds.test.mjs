import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { grow, plantBedding } from '../src/plants/bedding.ts'
import { clusters, ready } from '../src/marquetry/cut.ts'

test('Beds that are left alone on a walk look as if they had been asked at each step', () => {
  for (const kind of ['salvia', 'yew', 'ivy'])
    grow(
      kind,
      Array.from({ length: 240 }, (_, i) => ({
        x: 13 * (i % 20) - 130,
        y: 0,
        z: 17 * Math.floor(i / 20) - 100,
        size: 1,
        height: 1,
        turn: i,
        tilt: new T.Vector3(0, 1, 0),
        colour: 0xffffff,
        shade: 1,
      })),
    )
  const scene = new T.Scene()
  const show = plantBedding(scene, { value: 0 })
  const state = () => scene.children.map((m) => `${m.name} ${m.visible} ${m.layers.mask}`)
  const eye = new T.Vector3(-150, 1.6, -120)
  let changes = 0,
    before
  for (let i = 0; i < 900; i++) {
    const quick = i % 100 < 10 ? 20 : 1
    eye.x += quick * 0.5 * Math.cos(i * 0.013)
    eye.z += quick * 0.5 * Math.sin(i * 0.017)
    eye.y = i % 300 < 200 ? 1.6 : 1.6 + (i % 300) - 200
    show(eye)
    const now = state()
    if (before && now.some((s, k) => s !== before[k])) changes++
    before = now
    if (i % 5) continue
    // Another lens asks all of them again.
    show(eye, 1 + 1e-9)
    assert.deepEqual(state(), now, `step ${i}`)
    if (i % 2) show(eye)
  }
  assert.ok(changes > 100, `${changes} changes`)
})

test('A lawn cut into pieces keeps the blades that stand far away', async () => {
  await ready
  grow('sward', [{ x: 0, y: 0, z: 0 }])
  const scene = new T.Scene()
  plantBedding(scene, { value: 0 })
  const lawn = scene.children.find(({ name }) => name === 'Bedding · sward · middle')
  const { attributes, index, userData } = lawn.geometry
  const { position, normal, data, tone } = attributes
  const plain = (a) =>
    Float32Array.from({ length: a.count * a.itemSize }, (_, i) =>
      a.getComponent(Math.floor(i / a.itemSize), i % a.itemSize),
    )
  const given = position.count
  const told = userData.massed
  // The same numbers as src/marquetry/shape.ts hands on.
  const lists = { normal, data, tone }
  const size = normal.itemSize + data.itemSize + tone.itemSize
  const extra = Float32Array.from({ length: given * size })
  const mixes = told.mixes && []
  let start = 0
  for (const [name, a] of Object.entries(lists)) {
    const own = plain(a)
    own.forEach((v, i) => (extra[Math.floor(i / a.itemSize) * size + start + (i % a.itemSize)] = v))
    for (let k = 0; k < a.itemSize; k++) mixes?.push(k < (told.mixes[name] ?? 0))
    start += a.itemSize
  }
  const shape = clusters(
    plain(position),
    Uint32Array.from(index.array),
    extra,
    Array(size).fill(1),
    Array(size).fill(6),
    true,
    true,
    Array.from({ length: given }, (_, i) => data.getComponent(i, told.at)),
    mixes,
  )
  const at = (v) =>
    v < given
      ? new T.Vector3().fromBufferAttribute(position, v)
      : new T.Vector3().fromArray(shape.stand, 3 * (v - given))
  // A blade's rank says how far away it still stands.
  const rank = (v) =>
    v < given
      ? normal.getY(v)
      : mixes
        ? shape.looks[size * (v - given) + 1]
        : normal.getY(shape.like[v - given])
  const standing = new Map()
  shape.step.forEach((step, piece) => {
    for (let k = shape.first[piece]; k < shape.first[piece] + shape.count[piece]; k += 3) {
      const corners = [0, 1, 2].map((c) => shape.index[k + c])
      if (rank(corners[0]) > 0.03) continue
      const area = new T.Triangle(...corners.map(at)).getArea()
      const error = step < 0 ? 0 : shape.steps[5 * step + 4]
      standing.set(error, (standing.get(error) ?? 0) + area)
    }
  })
  const steps = new Set(Array.from(shape.step, (step) => (step < 0 ? 0 : shape.steps[5 * step + 4])))
  assert.ok(steps.size > 3)
  for (const error of steps) {
    const share = (standing.get(error) ?? 0) / standing.get(0)
    assert.ok(share > 0.7, `At ${error} m only ${share} of the far blades are left`)
  }
})
