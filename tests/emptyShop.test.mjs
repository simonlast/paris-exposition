import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { emptyBays, emptyRoom } from '../src/emptyShop.ts'
import { displays, museumViews } from '../src/shopDisplays.ts'

const opening = { left: -1.6, right: 1.6, bottom: 0.23, top: 3.685 }
const base = { left: -2.3, right: 2.3, floor: 0.23, ceiling: 3.7, pier: 0.762, opening }
function room(shape) {
  const m = { bareRoom: { plaster: new T.MeshBasicMaterial(), floor: new T.MeshBasicMaterial() } }
  const parts = []
  emptyRoom((g, mat) => parts.push(new T.Mesh(g, mat)), m, shape)
  return parts
}

test('An empty shop is a closed box, seen from anywhere in front of its window', () => {
  const ray = new T.Raycaster()
  for (const depth of [1.7, 3.6]) {
    const parts = room({ ...base, depth })
    for (const eye of [
      new T.Vector3(0, 1.7, 3),
      new T.Vector3(3, 1.7, 1.4),
      new T.Vector3(-3, 1.7, 1.4),
    ])
      for (let x = -1.55; x < 1.6; x += 0.31)
        for (let y = 0.3; y < 3.6; y += 0.33) {
          const target = new T.Vector3(x, y, -0.07)
          ray.set(eye, target.sub(eye).normalize())
          assert.ok(ray.intersectObjects(parts, false).length, [depth, eye.x, x, y].join())
        }
  }
})

test('Daylight falls off from the window to the back, and a second window lifts it', () => {
  const at = (parts, z) => {
    const { position, color } = parts[1].geometry.attributes
    let best = 0
    for (let i = 1; i < position.count; i++) {
      const far = (k) => Math.hypot(position.getX(k), position.getZ(k) - z)
      if (far(i) < far(best)) best = i
    }
    return color.getX(best)
  }
  const deep = room({ ...base, depth: 3.6 })
  assert.ok(at(deep, -1) > 1.5 * at(deep, -3.4) && at(deep, -3.4) > 0.02)
  const open = room({ ...base, depth: 2.75, far: opening })
  assert.ok(at(open, -2.7) > at(deep, -2.7))
  for (const part of [...deep, ...open])
    for (const v of part.geometry.attributes.color.array) assert.ok(v >= 0 && v < 1.6, String(v))
})

test('Only shops without a photograph of their own window stand empty', () => {
  for (const key of Object.keys(emptyBays)) {
    assert.ok(displays[key], key)
    // MAD-Avenue shows the Imans awning at an angle, not what stood behind it.
    if (key !== 'WSStreet6') assert.ok(!museumViews[key], key + ' has a photograph')
  }
})
