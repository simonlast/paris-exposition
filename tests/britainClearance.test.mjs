import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { britain, britishPlanting } from '../src/places/britain/index.ts'
import { standards } from '../src/plants/clippedCrown.ts'
import { sites } from '../src/places/britain/garden.ts'
import { places } from '../src/world/model.ts'
import { group, flush } from '../src/kit/kit.ts'

// Keep the local axes of the entrance for the sill checks. Compare actual
// triangles in the merged portal, never its mostly empty overall box.
function* triangles(g, m) {
  const { position } = g.attributes
  const points = Array.from({ length: position.count }, (_, i) =>
    new T.Vector3().fromBufferAttribute(position, i).applyMatrix4(m),
  )
  const id = (i) => (g.index ? g.index.getX(i) : i)
  for (let j = 0; j < (g.index?.count ?? position.count); j += 3) {
    yield new T.Triangle(points[id(j)], points[id(j + 1)], points[id(j + 2)])
  }
}
test('British topiary clears the return and the sill vessels meet their stems', () => {
  const site = places.find((p) => p.ref === '76' && p.w > 40)
  const scene = new T.Scene()
  group(site.x, 0, site.z, site.rot, () => britain(site))
  flush(scene, null)
  const local = new T.Matrix4()
    .makeRotationY((-site.rot * Math.PI) / 180)
    .setPosition(site.x, 0, site.z)
    .multiply(new T.Matrix4().makeRotationY(Math.PI / 2).setPosition(site.w / 2 - 1.75, 0, 0))
    .invert()
  function pose(mesh, i) {
    const m = new T.Matrix4()
    mesh.getMatrixAt(i, m)
    return m.premultiply(local)
  }
  const parts = []
  // The pooled chairs also add a holder that has no shape of its own.
  for (const mesh of scene.children) {
    if (!mesh.isInstancedMesh) continue
    const g = mesh.geometry
    g.computeBoundingBox()
    for (let i = 0; i < mesh.count; i++) {
      const m = pose(mesh, i)
      const box = g.boundingBox.clone().applyMatrix4(m)
      if (box.max.y >= 1 && box.min.y <= 3.5) parts.push({ g, m, box })
    }
  }
  britishPlanting(standards(scene, new T.MeshStandardMaterial()))
  const stems = scene.getObjectByName('Britain · standard stems')
  assert.equal(stems.count, sites.length)
  for (let i = 0; i < stems.count; i++) {
    const frame = pose(stems, i)
    // Give the cut wood 15 mm from structure. Flexible tips are
    // intentionally excluded. Check box solids in their local frames.
    stems.geometry.computeBoundingBox()
    const envelope = stems.geometry.boundingBox.clone().applyMatrix4(frame).expandByScalar(0.015)
    const wood = [...triangles(stems.geometry, frame)]
    assert.ok(wood.length)
    const bounds = wood.map((t) => new T.Box3().setFromPoints([t.a, t.b, t.c]).expandByScalar(0.015))
    for (const { g, m, box } of parts) {
      if (!box.intersectsBox(envelope)) continue
      // The stem grows out of its own vessel.
      if (
        g.type === 'CylinderGeometry' &&
        Math.hypot(m.elements[12] - frame.elements[12], m.elements[14] - frame.elements[14]) < 0.002
      )
        continue
      if (g.type === 'BoxGeometry') {
        const inv = m.clone().invert()
        const q = inv.elements
        const half = new T.Vector3(...[0, 1, 2].map((j) => 0.015 * Math.hypot(q[j], q[j + 4], q[j + 8])))
        const b = g.boundingBox.clone().expandByVector(half)
        for (const t of triangles(stems.geometry, inv.multiply(frame)))
          assert.ok(!b.intersectsTriangle(t), 'Wood against pier ' + i)
      } else {
        for (const t of triangles(g, m))
          if (envelope.intersectsTriangle(t))
            assert.ok(!bounds.some((b) => b.intersectsTriangle(t)), 'Wood against return ' + i)
      }
    }
    if (sites[i][4] !== 'sill') continue
    const foot = new T.Vector3().setFromMatrixPosition(pose(stems, i))
    const pot = parts.filter(
      ({ g, m }) =>
        g.type === 'CylinderGeometry' &&
        Math.hypot(m.elements[12] - foot.x, m.elements[14] - foot.z) < 0.002,
    )
    assert.ok(
      pot.some(({ box }) => box.containsPoint(foot)),
      'Foot misses soil ' + i,
    )
    assert.ok(pot.length >= 3, 'Missing sill vessel components')
    // The left chest stands turned by 40 degrees. Measure in its own frame.
    const own = new T.Matrix4()
      .makeRotationY(sites[i][0] < 0 ? (40 * Math.PI) / 180 : 0)
      .multiply(new T.Matrix4().makeTranslation(-foot.x, 0, -foot.z))
    const rim = new T.Box3()
    for (const { g, m } of pot)
      for (const t of triangles(g, m))
        for (const p of [t.a, t.b, t.c]) rim.expandByPoint(p.clone().applyMatrix4(own))
    // The rigid vessels need no wind margin. Include a 5 mm gap at
    // the splayed reveal and the screen behind the plants.
    rim.expandByScalar(0.005)
    for (const { g, m, box } of parts)
      if (g.type === 'BufferGeometry' && box.clone().applyMatrix4(own).intersectsBox(rim))
        for (const t of triangles(g, own.clone().multiply(m)))
          assert.ok(!rim.intersectsTriangle(t), 'Pot against return ' + i)
  }
})
