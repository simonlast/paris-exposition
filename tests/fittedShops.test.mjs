import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { groups } from '../src/fittedShops.ts'
import { boutiqueStock } from '../tools/storefront/stock.mjs'

const onStreet = /stone|bronze|wood/

test('Every fitted shop has a bay of its own', () => {
  const bays = boutiqueStock.map((s) => s.bay.join())
  assert.equal(new Set(bays).size, bays.length)
  assert.equal(bays.length, Object.values(groups).flatMap((g) => Object.keys(g.shops)).length)
})

for (const { title, stock, pane } of boutiqueStock) {
  test(title + ' · the front fills its opening and the goods stay behind the pane', () => {
    const [x, y, z, w, h] = pane
    const front = new T.Box3()
    for (const { geometry } of stock) {
      const box = new T.Box3().setFromBufferAttribute(geometry.attributes.position)
      box.min.multiplyScalar(6)
      box.max.multiplyScalar(6)
      assert.ok(box.min.x > -1.8 && box.max.x < 1.8, geometry.name + ' is too wide')
      assert.ok(box.min.y > 0.2 && box.max.y < 3.7, geometry.name + ' is too tall')
      assert.ok(box.min.z > -1.56 && box.max.z < 0.3, geometry.name + ' is too deep')
      if (onStreet.test(geometry.name)) front.union(box)
      else if (!/glow/.test(geometry.name))
        assert.ok(box.max.z < z + 0.005, geometry.name + ' stands through the glass, ' + box.max.z)
    }
    // The iron lining of the bay closes the last two centimetres.
    assert.ok(front.min.x < -1.74 && front.max.x > 1.74 && front.min.y < 0.24 && front.max.y > 3.6)
    // Nothing shows round the edge of the pane.
    const ray = new T.Raycaster()
    const solid = stock.map(({ geometry, material }) => {
      const o = new T.Mesh(geometry, new T.MeshBasicMaterial({ side: material.side }))
      o.scale.setScalar(6)
      o.updateMatrixWorld()
      return o
    })
    let open = 0
    for (let u = -1.75; u <= 1.75; u += 0.05)
      for (let v = 0.25; v <= 3.65; v += 0.05) {
        if (Math.abs(u - x) < w / 2 && Math.abs(v - y) < h / 2) continue
        ray.set(new T.Vector3(u, v, 1), new T.Vector3(0, 0, -1))
        const hit = ray.intersectObjects(solid, false)[0]
        if (!hit || hit.point.z < z - 0.01) open++
      }
    assert.ok(open <= 12, title + ' is open at ' + open + ' points beside its glass')
  })
}
