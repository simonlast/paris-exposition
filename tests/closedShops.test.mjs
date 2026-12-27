import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { closedBays, curtains } from '../src/places/bridge/shops/closedShops.ts'
import { falls } from '../tools/storefront/stock.mjs'
import { displays, museumViews } from '../src/places/bridge/shops/shopDisplays.ts'

const cube = new T.BoxGeometry()
const m = { falls }
for (const k of ['stucco', 'stone', 'curtain']) m[k] = new T.MeshBasicMaterial()
function shop(opening, colour, options) {
  const parts = []
  curtains(
    (shape, material, c, x, y, z, w, h, d) => {
      const mesh = new T.Mesh(shape, material)
      mesh.position.set(x, y, z)
      mesh.scale.set(w, h, d)
      mesh.updateMatrixWorld()
      parts.push(mesh)
    },
    m,
    cube,
    opening,
    colour,
    options,
  )
  return parts
}
const shapes = [
  [{ left: -1.7, right: 1.7, bottom: 0.23, top: 3.685 }, {}],
  [
    { left: -2.69, right: 2.69, bottom: 0.2, top: 3.34 },
    { at: -0.2, parts: [-0.44, 0.44] },
  ],
  [
    { left: -0.9, right: 1.8, bottom: 0.23, top: 3.39 },
    { at: 0.27, pane: 0.51 },
  ],
]

test('Nobody sees past the curtains, but for the slit where two of them nearly meet', () => {
  const ray = new T.Raycaster()
  for (const [o, options] of shapes)
    for (const colour of [...new Set(Object.values(closedBays))]) {
      const parts = shop(o, colour, options)
      const pane = options.pane ?? 0
      for (const x0 of [-4, 0, 4]) {
        // The walls beside the glass close the last centimetres.
        let dark = 0,
          seen = 0
        for (let x = o.left + 0.25; x < o.right - 0.25; x += 0.05)
          for (let y = o.bottom + 0.25; y < o.top - 0.2; y += 0.4) {
            const eye = new T.Vector3((o.left + o.right) / 2 + x0, 1.6, pane + 2.5)
            const target = new T.Vector3(x, y, pane)
            ray.set(eye, target.sub(eye).normalize())
            const hit = ray.intersectObjects(parts, false)[0]
            assert.ok(hit, [x0, x, y].join())
            // Cloth, the lining at its side, or the dark board behind.
            seen++
            if (hit.object.material === m.stone && hit.object.scale.y > 2) dark++
          }
        assert.ok(dark < 0.1 * seen, `${colour.toString(16)} from ${x0}: ${dark} of ${seen}`)
      }
    }
})

test('The cloth hangs clear of the glass and of the sill', () => {
  for (const [o, options] of shapes)
    for (const part of shop(o, 0x9a8a70, options)) {
      if (part.material !== m.curtain) continue
      const b = new T.Box3().setFromObject(part, true)
      assert.ok(b.max.z < (options.pane ?? 0) - 0.03)
      assert.ok(b.min.y > o.bottom && b.min.y < o.bottom + 0.08 && b.max.y < o.top)
      const { color } = part.geometry.attributes
      for (const v of color.array) assert.ok(v > 0 && v <= 1)
    }
})

test('Only shops without a photograph of their own window are closed', () => {
  for (const key of Object.keys(closedBays)) {
    assert.match(displays[key], /curtain/i, key)
    // MAD-Avenue shows the Imans awning at an angle, not what stood behind it.
    if (key !== 'WSStreet6') assert.ok(!museumViews[key], key + ' has a photograph')
  }
})

test('No two neighbours hang alike', () => {
  const names = Object.entries(closedBays)
  for (let i = 1; i < names.length; i++) {
    const [a, b] = [names[i - 1], names[i]]
    if (a[0].slice(0, -1) !== b[0].slice(0, -1)) continue
    const [p, q] = [a, b].map(([, colour]) => shop(...shapes[0].toSpliced(1, 0, colour)).filter((x) => x.material === m.curtain)) // prettier-ignore
    assert.ok(
      p.every((x, k) => x.geometry !== q[k].geometry),
      [a[0], b[0]].join(),
    )
  }
})
