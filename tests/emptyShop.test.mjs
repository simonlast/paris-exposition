import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { emptyBays, emptyRoom } from '../src/emptyShop.ts'
import { buildCase, shopCases } from '../src/displayCases.ts'
import plan from '../src/casesPlan.json' with { type: 'json' }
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
    // The metal of the window covers the last of the plaster.
    for (const side of [-1, 1]) {
      const metal = new T.Mesh(new T.BoxGeometry(0.061, 3.471, 0.115))
      metal.position.set(side * (opening.right + 0.0305), 1.9545, -0.037)
      metal.updateMatrixWorld()
      parts.push(metal)
    }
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

test('Every piece in a case is known, stands on its cloth and stays inside its glass', () => {
  const pieces = { ...plan.vases, ...plan.plates }
  for (const [name, spec] of Object.entries(shopCases)) {
    assert.ok(name === 'lalique' || emptyBays[name], name)
    const { parts, edges } = buildCase({ ...spec, x: 0 }, () => 0.5)
    const got = new Map(parts)
    for (const q of spec.pieces ?? []) assert.ok(pieces[q.kind] || ['large', 'small'].includes(q.kind))
    for (const q of spec.plates ?? []) assert.ok(pieces[q], q)
    const glass = new T.Box3().setFromPoints(
      edges.flatMap((e) => [e.from, e.to].map((p) => new T.Vector3(...p))),
    )
    for (const kind of ['vase', 'crystal', 'print']) {
      const g = got.get(kind)
      if (!g) continue
      g.computeBoundingBox()
      const b = g.boundingBox
      assert.ok(b.min.x > glass.min.x + 0.01 && b.max.x < glass.max.x - 0.01, name + ' ' + kind)
      assert.ok(b.min.z > glass.min.z + 0.01 && b.max.z < glass.max.z - 0.01, name + ' ' + kind)
      if (kind !== 'print') {
        assert.ok(Math.abs(b.min.y - spec.height) < 0.002, name + ' floats')
        assert.ok(b.max.y < glass.max.y - 0.05)
      }
    }
    for (const [, g] of parts)
      for (const attribute of ['position', 'normal', 'uv', 'color'])
        for (const v of g.attributes[attribute].array) assert.ok(Number.isFinite(v), name)
  }
})
