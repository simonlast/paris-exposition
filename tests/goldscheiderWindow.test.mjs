import * as T from 'three'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { femmeDeMarrakech } from '../src/south/femmeDeMarrakech.ts'
import { shop } from '../src/south/goldscheiderSites.ts'
import { room } from '../src/south/goldscheiderWindow.ts'

const figure = femmeDeMarrakech()
const p = figure.attributes.position
const body = []
for (let k = 0; k < p.count; k++) body.push(new T.Vector3().fromBufferAttribute(p, k))
// Width across x or z of the points near one height.
const across = (y, axis) => {
  const near = body.filter((v) => Math.abs(v.y - y) < 0.006).map((v) => v[axis])
  return Math.max(...near) - Math.min(...near)
}

test('Femme de Marrakech keeps the height and the spindle of the faience cast', () => {
  const box = new T.Box3().setFromBufferAttribute(p)
  assert.ok(Math.abs(box.max.y - 0.75) < 0.006 && Math.abs(box.min.y) < 0.002)
  // The bronze is 135 pixels to a side at its widest, of 1296 in height.
  const wide = across(0.443, 'x')
  assert.ok(Math.abs(wide / 0.75 - 270 / 1296) < 0.012, `widest ${wide}`)
  // It narrows to the hem and to the head, and is flatter than it is broad.
  assert.ok(across(0.12, 'x') < wide * 0.45)
  assert.ok(across(0.7, 'x') < wide * 0.62)
  assert.ok(across(0.443, 'z') < wide * 0.72)
})

test('The figurine is one closed skin with sound normals on every side', () => {
  const n = figure.attributes.normal
  for (let k = 0; k < p.count; k += 7) {
    const v = new T.Vector3().fromBufferAttribute(n, k)
    assert.ok(Number.isFinite(v.x + v.y + v.z) && Math.abs(v.length() - 1) < 0.05)
  }
  // The body faces outward: seen from above, normals point away from the axis.
  let out = 0,
    all = 0
  for (let k = 0; k < p.count; k++) {
    const v = body[k]
    if (v.y < 0.15 || v.y > 0.6) continue
    all++
    if (v.x * n.getX(k) + v.z * n.getZ(k) > 0) out++
  }
  assert.ok(out / all > 0.97, `${out} of ${all}`)
})

test('The room behind the glass lies inside the hall', () => {
  assert.ok(room.half < shop.half - 0.3)
  assert.ok(room.back > -shop.hall + 0.5)
  assert.ok(room.ceiling < 5.6)
})
