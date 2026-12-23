import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { grow, plantBedding } from '../src/bedding.ts'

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
