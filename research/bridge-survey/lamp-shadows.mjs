// Run node research/bridge-survey/lamp-shadows.mjs from the checkout.
// The west lamp at z=7.575 is 22.09 m from (0,16.3) and 9.54 m from
// (-11.25,5). Both can share a cached walk shadow, but the eye changes
// density. How much of the fine silhouette does a fixed medium caster lose?
// M67, 28 sites: mean 826.21 fine texels, 13.57 lost, 1.50 added,
// 98.18% intersection/union (97.57% at Lina). All changes within one texel.
// This measures the isolated silhouette before filtering. Final image error
// also depends on receivers, scene occlusion, bias and the PCF kernel.
import assert from 'node:assert/strict'
import * as T from 'three'
import { standard } from '../../src/places/bridge/bridgeCandelabrum.ts'
import { bridgeLights, lampShadow } from '../../src/places/bridge/bridgeLights.ts'
import { parisLight } from '../../tools/light/photoHours.ts'

const scene = new T.Scene()
bridgeLights(scene)
const medium = scene.children.filter((m) => m.isInstancedMesh && m.layers.isEnabled(lampShadow))
const fine = standard(false, 2).children
const sun = parisLight('walk').sun.clone().normalize()
const right = new T.Vector3().crossVectors(new T.Vector3(0, 1, 0), sun).normalize()
const up = new T.Vector3().crossVectors(sun, right)
const texel = 96 / 2048
assert.equal(medium.length, 2) // metal and glass
assert.equal(medium[0].count, 28)
assert.equal(medium[0].instanceMatrix, medium[1].instanceMatrix)

// Light target shifts by integer texels. Keep the actual subpixel phase
// of each seat while translating it into a small padded local raster.
function raster(parts, matrix, n) {
  const w = 42 * n,
    h = 94 * n
  const mask = new Uint8Array(w * h)
  const p = new T.Vector3().setFromMatrixPosition(matrix)
  const x0 = 21 * n - Math.floor(p.dot(right) / texel) * n
  const y0 = 11 * n - Math.floor(p.dot(up) / texel) * n
  for (const { geometry, material } of parts) {
    assert.equal(material.side, T.FrontSide)
    assert.equal(material.shadowSide, null)
    const pos = geometry.attributes.position,
      index = geometry.index.array
    const pts = Array.from({ length: pos.count }, (_, i) => {
      p.fromBufferAttribute(pos, i).applyMatrix4(matrix)
      const x = x0 + (p.dot(right) * n) / texel
      const y = y0 + (p.dot(up) * n) / texel
      assert.ok(x > 1 && x < w - 1 && y > 1 && y < h - 1)
      return [x, y]
    })
    for (let i = 0; i < index.length; i += 3) {
      const [x, y] = pts[index[i]],
        [a, b] = pts[index[i + 1]],
        [d, e] = pts[index[i + 2]]
      const dx = a - x,
        dy = b - y,
        ex = d - x,
        ey = e - y
      const det = dx * ey - dy * ex
      if (det >= 0) continue // Three PCF depth pass draws back faces
      for (let j = Math.floor(Math.min(y, b, e)); j < Math.max(y, b, e); j++) {
        for (let k = Math.floor(Math.min(x, a, d)); k < Math.max(x, a, d); k++) {
          const u = ((k + 0.5 - x) * ey - (j + 0.5 - y) * ex) / det
          const v = (dx * (j + 0.5 - y) - dy * (k + 0.5 - x)) / det
          if (u < 0 || v < 0 || u + v > 1) continue
          mask[j * w + k] = 1
        }
      }
    }
  }
  return mask
}

function compare(matrix, n) {
  const a = raster(fine, matrix, n),
    b = raster(medium, matrix, n)
  let both = 0,
    lost = 0,
    added = 0,
    beyond = 0
  for (let i = 0; i < a.length; i++) {
    if (a[i] === b[i]) {
      both += a[i]
      continue
    }
    const missing = a[i] ? b : a
    lost += a[i]
    added += b[i]
    if (n === 1 && ![1, -1, 42, -42].some((d) => missing[i + d])) beyond++
  }
  return {
    fine: (both + lost) / n ** 2,
    lost: lost / n ** 2,
    added: added / n ** 2,
    IoU: (100 * both) / (both + lost + added),
    ...(n === 1 ? { beyond } : {}),
  }
}

const sites = Array.from({ length: medium[0].count }, (_, i) => {
  const m = new T.Matrix4()
  medium[0].getMatrixAt(i, m)
  return m
})
const rows = sites.map((m) => compare(m, 1))
console.log(
  'Means',
  Object.fromEntries(
    Object.keys(rows[0]).map((k) => [k, rows.reduce((s, r) => s + r[k], 0) / rows.length]),
  ),
)
console.log('Min IoU (%)', Math.min(...rows.map((r) => r.IoU)))
const lina = sites.findIndex((m) => m.elements[12] < 0 && Math.abs(m.elements[14] - 7.575) < 0.001)
assert.ok(lina >= 0)
console.log('Lina', rows[lina])
console.log('Lina, 16×16 subpixels', compare(sites[lina], 16))
