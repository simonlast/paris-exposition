import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { matches } from '../src/matches.ts'
import { groundHeight, walkable, rad } from '../src/model.ts'
import { group, flush } from '../src/kit.ts'
import { primavera, primaveraDetails } from '../src/primavera.ts'
import { site, primaveraTrees, primaveraSeats, hitsPrimavera } from '../src/primaveraSites.ts'
const scene = new T.Scene(),
  meshes = []
group(site.x, 0, site.z, site.rot, () => primavera())
flush({ add: (...m) => meshes.push(...m) }, null)
primaveraDetails(scene, new T.MeshStandardMaterial())
const m = matches.find((m) => m.id === 'A47102S')
const camera = new T.PerspectiveCamera(m.fov, m.aspect, 0.12, 2500)
camera.position.set(m.x, groundHeight(m.x, m.z) + m.eye, m.z)
camera.rotation.set(m.pitch * rad, -m.yaw * rad, 0, 'YXZ')
camera.projectionMatrix.elements[9] = m.shift * 2
camera.updateMatrixWorld()
const project = (p) => {
  const r = p.clone().project(camera)
  return [1280 * (1 + r.x), 950 * (1 - r.y)]
}
test('Primavera · built crown silhouettes and entrance alignment on A47102S', () => {
  const mesh = scene.getObjectByName('Primavera · baskets and trailing ivy')
  const matrix = new T.Matrix4()
  const pos = mesh.geometry.attributes.position
  const tops = [
    [-3.5, 10.45, 1826, 537],
    [3.5, 10.45, 2086, 696],
  ]
  for (const [x, z, u, v] of tops) {
    const b = new T.Box2()
    const inverse = new T.Matrix4().makeRotationY(-135 * rad)
    const center = new T.Vector3(site.x, 0, site.z)
    for (let j = 0; j < mesh.count; j++) {
      mesh.getMatrixAt(j, matrix)
      const local = new T.Vector3().setFromMatrixPosition(matrix).sub(center).applyMatrix4(inverse)
      if (local.y < 8.45 || Math.hypot(local.x - x, local.z - z) > 1.6) continue
      for (let i = 0; i < pos.count; i++) {
        const point = new T.Vector3().fromBufferAttribute(pos, i).applyMatrix4(matrix)
        b.expandByPoint(new T.Vector2(...project(point)))
      }
    }
    assert.ok(!b.isEmpty(), 'missing leaves above the planter')
    console.log('basket', x, 'top offset', (b.min.y - v).toFixed(1), 'px')
    assert.ok(Math.abs((b.min.x + b.max.x) / 2 - u) < 42 && Math.abs(b.min.y - v) < 42)
  }
})
test('Primavera · seating and tree positions preserve all archive cameras', () => {
  for (const s of [...primaveraTrees, ...primaveraSeats])
    assert.ok(hitsPrimavera(s.x, s.z) && !walkable(s.x, s.z), JSON.stringify(s))
  for (const c of matches) assert.ok(walkable(c.x, c.z))
  for (let i = 0; i < primaveraSeats.length; i++)
    for (let j = i + 1; j < primaveraSeats.length; j++) {
      const a = primaveraSeats[i],
        b = primaveraSeats[j]
      assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 0.445)
    }
})
test('Primavera · each of eight repeated lens fields has finite normals and vertices', () => {
  const crowns = scene.getObjectByName('Primavera · cast glass lenses')
  assert.equal(crowns.count, 8)
  assert.ok(crowns.geometry.index.count > 0)
  assert.ok(crowns.geometry.attributes.normal.array.every(Number.isFinite))
  const { castLens, position } = crowns.geometry.attributes
  assert.equal(castLens.count, position.count)
  assert.ok(castLens.array.every(Number.isFinite))
  const index = crowns.geometry.index
  for (let i = 0; i < index.count; i += 3) {
    const apex = index.getX(i)
    assert.equal(castLens.getX(apex), 0)
    assert.ok(castLens.getY(apex) > 0 && castLens.getY(apex) < 0.08)
    assert.ok(castLens.getZ(apex) >= 0 && castLens.getZ(apex) <= 1)
    for (const rim of [index.getX(i + 1), index.getX(i + 2)]) {
      assert.equal(castLens.getX(rim), 1)
      assert.equal(castLens.getY(rim), castLens.getY(apex))
      assert.equal(castLens.getZ(rim), castLens.getZ(apex))
    }
  }
  for (const m of [...meshes, ...scene.children])
    assert.ok(m.geometry.attributes.position.array.every(Number.isFinite))
})
