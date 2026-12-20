import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { matches } from '../src/matches.ts'
import { groundHeight, places, rad, walkable } from '../src/model.ts'
import { britain, britishPlanting } from '../src/britain.ts'
import { britishTrees, britishPots } from '../src/britainGarden.ts'
import { group, flush } from '../src/kit.ts'

// Crown centres in x and top edges in y, read from both 2560 × 1900
// photographs. The last four plants are concealed from the front.
const marks = {
  A45534: [
    [523, 1333],
    [779, 1360],
    [1028, 1331],
    [1297, 1331],
    [1567, 1364],
    [1855, 1367],
    [426, 1324],
  ],
  A45536: [
    [1306, 1357],
    [1678, 1399],
    [1807, 1377],
    [1999, 1375],
    [2277, 1423],
    [2323, 1426],
    [962, 1347],
    [555, 1385],
    [517, 1435],
    [442, 1447],
    [168, 1450],
  ],
}
test('British entrance · positions, clipped crowns and physical street lamps', () => {
  const scene = new T.Scene()
  const site = places.find((p) => p.ref === '76' && p.w > 40)
  group(site.x, 0, site.z, site.rot, () => britain(site))
  const meshes = []
  flush({ add: (...items) => meshes.push(...items) }, null)
  const built = []
  for (const mesh of meshes) {
    const mat = new T.Matrix4()
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, mat)
      built.push({
        lamp: mesh.geometry instanceof T.SphereGeometry && mesh.geometry.parameters.widthSegments === 12,
        stem:
          mesh.geometry instanceof T.CylinderGeometry && mesh.geometry.parameters.radialSegments === 7,
        pos: new T.Vector3().setFromMatrixPosition(mat),
        scale: new T.Vector3().setFromMatrixScale(mat),
      })
    }
  }
  britishPlanting(scene, new T.MeshStandardMaterial())
  const mesh = scene.getObjectByName('Britain · clipped standards')
  assert.equal(mesh.count, 11)
  for (const [id, targets] of Object.entries(marks)) {
    const m = matches.find((m) => m.id === id)
    const camera = new T.PerspectiveCamera(m.fov, m.aspect, 0.12, 2500)
    camera.position.set(m.x, groundHeight(m.x, m.z) + m.eye, m.z)
    camera.rotation.set(m.pitch * rad, -m.yaw * rad, 0, 'YXZ')
    camera.projectionMatrix.elements[9] = 2 * m.shift
    camera.updateMatrixWorld()
    function project(v) {
      const p = v.project(camera)
      return new T.Vector2(1280 * (1 + p.x), 950 * (1 - p.y))
    }
    const errors = targets.map(([u, v], i) => {
      const matrix = new T.Matrix4()
      mesh.getMatrixAt(i, matrix)
      const box = new T.Box2(),
        pos = mesh.geometry.attributes.position
      for (let j = 0; j < pos.count; j++)
        box.expandByPoint(project(new T.Vector3().fromBufferAttribute(pos, j).applyMatrix4(matrix)))
      const { x, z } = britishPots[i]
      assert.ok(
        built.some((p) => p.stem && Math.hypot(p.pos.x - x, p.pos.z - z) < 0.002 && p.scale.y > 0.5),
        'missing physical stem',
      )
      return Math.hypot((box.min.x + box.max.x) / 2 - u, box.min.y - v)
    })
    const rms = Math.sqrt(errors.reduce((v, e) => v + e ** 2, 0) / errors.length)
    console.log(id, 'crown tops RMS', rms.toFixed(1), 'px')
    // One percent of plate width maximum, about a third of the smallest crown.
    assert.ok(Math.max(...errors) < 25.6 && rms < 13)
    if (id === 'A45534') {
      const lamps = built.filter((p) => p.lamp && Math.abs(p.scale.y - 0.399) < 0.001 && p.pos.y > 7)
      assert.equal(lamps.length, 2)
      for (const [u, v] of [
        [254, 465],
        [392, 567],
      ]) {
        assert.ok(lamps.some((p) => project(p.pos.clone()).distanceTo(new T.Vector2(u, v)) < 24))
      }
    }
  }
  for (const { x, z } of [...britishPots, ...britishTrees]) assert.equal(walkable(x, z), false)
  for (const { x, z } of matches) assert.equal(walkable(x, z), true)
})
