import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import * as T from 'three'
import { alexandre } from '../src/places/bridge/shops/alexandre.ts'
import {
  alexandreBow,
  alexandreCase,
  alexandreDoor,
  alexandreLens as lens,
} from '../src/places/bridge/shops/alexandrePlan.ts'
import { alexandreStock } from '../tools/storefront/stock.mjs'

const glass = new T.MeshBasicMaterial({ transparent: true })
const plain = new T.MeshBasicMaterial()
const mats = {
  stucco: plain,
  stone: plain,
  bronze: plain,
  secondaryGlass: glass,
  alexandre: alexandreStock,
}
const parts = []
alexandre(
  (g, m, _c, x, y, z, w, h, d, rx = 0, rz = 0, ry = 0) => {
    const o = new T.Mesh(g, m)
    o.position.set(x, y, z)
    o.scale.set(w, h, d)
    o.rotation.set(rx, ry, rz)
    o.updateMatrixWorld()
    parts.push(o)
  },
  mats,
  new T.BoxGeometry(),
  new T.PlaneGeometry(),
)
const points = (finish) => {
  const mesh = parts.find((o) => o.geometry.name === 'Alexandre · ' + finish)
  const p = mesh.geometry.attributes.position
  return Array.from({ length: p.count }, (_, i) =>
    new T.Vector3().fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld),
  )
}
const plate = (p) => [
  lens.cx + (lens.f * (p.x - lens.x)) / (lens.z - p.z),
  lens.cy - (lens.f * (p.y - lens.y)) / (lens.z - p.z),
]
// Line of the glass on plan.
const pane = (list, x) => {
  const a = Math.abs(x)
  for (let i = 1; i < list.length; i++)
    if (a <= list[i][0] || i === list.length - 1) {
      const [p, q] = [list[i - 1], list[i]]
      return a < p[0] ? p[1] : p[1] + ((a - p[0]) / (q[0] - p[0])) * (q[1] - p[1])
    }
}
const mesh = JSON.parse(
  readFileSync(new URL('../tools/storefront/alexandre_mesh.json', import.meta.url)),
)

test('Every glove, cuff and bag falls where EALP 0 222 has it', () => {
  const seen = [...points('wax'), ...points('goods')]
    .filter((p) => p.z > -0.9 && p.y > 0.4 && p.y < 2.3)
    .map(plate)
  const cells = new Set(seen.map(([x, y]) => Math.round(x / 6) + ',' + Math.round(y / 6)))
  for (const [name, { p, rim }] of Object.entries(mesh)) {
    const edge = p.slice(0, rim)
    const found = edge.filter(([x, y]) => {
      for (const i of [-1, 0, 1])
        for (const j of [-1, 0, 1])
          if (cells.has(Math.round(x / 6 + i) + ',' + Math.round(y / 6 + j))) return true
      return false
    })
    assert.ok(found.length > 0.95 * edge.length, name)
  }
})

test('The goods stand behind the panes and clear of the door', () => {
  for (const p of [...points('wax'), ...points('goods')]) {
    if (p.y < 0.4 || p.y > 2.3 || p.z < -1) continue
    // The bell under the bow is part of the front.
    if (p.y > 1.15 && p.y < 1.4) continue
    const line = pane(p.y > 1.4 ? alexandreBow : alexandreCase, p.x)
    assert.ok(p.z < line + 0.004, p.toArray().join())
    assert.ok(Math.abs(p.x) > 0.5 || p.z < alexandreDoor.z - 0.02, p.toArray().join())
  }
})

test('The door, the cases and the bow are glazed', () => {
  for (const [x, y, z] of [
    [0.2, 1.1, alexandreDoor.z],
    [0.3, 2.6, alexandreDoor.z],
    [1, 0.7, pane(alexandreCase, 1)],
    [-1, 0.7, pane(alexandreCase, 1)],
    [-0.95, 1.6, pane(alexandreBow, 0.95)],
    [1.3, 1.6, pane(alexandreBow, 1.3)],
  ]) {
    const ray = new T.Raycaster(new T.Vector3(x, y, 1), new T.Vector3(0, 0, -1))
    const hits = ray.intersectObjects(parts.filter((o) => o.material === glass))
    assert.ok(hits.length >= 1, [x, y].join())
    assert.ok(Math.abs(hits[0].point.z - z) < 0.03, [x, y, hits[0].point.z].join())
  }
})
