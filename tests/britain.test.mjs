import { standards } from '../src/plants/clippedCrown.ts'
import { britishLamp } from '../src/places/britain/lamp.ts'
import { britishArms } from '../src/places/britain/arms.ts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { matches } from '../src/archive/matches.ts'
import { groundHeight, places, rad, walkable } from '../src/world/model.ts'
import { britain, britishPlanting } from '../src/places/britain/index.ts'
import { britishTrees, britishPots } from '../src/places/britain/garden.ts'
import { group, flush } from '../src/kit/kit.ts'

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
  britishPlanting(standards(scene, new T.MeshStandardMaterial()))
  // Drop the clipped cores, which belong to the garden rather than the arch.
  flush({ add() {} }, null)
  const stems = scene.getObjectByName('Britain · standard stems')
  assert.equal(stems.count, 11)
  const { heads } = stems.userData
  assert.equal(heads.length, 11)
  for (const [id, targets] of Object.entries(marks)) {
    const m = matches.find((m) => m.id === id)
    const camera = new T.PerspectiveCamera(m.fov, m.aspect, 0.12, 2500)
    camera.position.set(m.x, groundHeight(m.x, m.z) + m.eye, m.z)
    camera.rotation.set(m.pitch * rad, -m.yaw * rad, 0, 'YXZ')
    camera.projectionMatrix.elements[9] = 2 * m.shift
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    camera.updateMatrixWorld()
    function project(v) {
      const p = v.project(camera)
      return new T.Vector2(1280 * (1 + p.x), 950 * (1 - p.y))
    }
    const errors = targets.map(([u, v], i) => {
      // A short upright skirt below a dome, as clipped.
      const head = heads[i]
      const box = new T.Box2()
      for (let j = 0; j <= 20; j++)
        for (let a = 0; a < 24; a++) {
          const level = j / 20,
            dome = Math.max(0, (level - 0.365) / 0.635)
          const r = 0.5 * head.width * Math.sqrt(1 - dome * dome),
            t = (a * Math.PI) / 12
          box.expandByPoint(
            project(
              new T.Vector3(
                head.x + r * Math.cos(t),
                head.top - head.height * (1 - level),
                head.z + r * Math.sin(t),
              ),
            ),
          )
        }
      const { x, z } = britishPots[i]
      const stem = new T.Matrix4()
      stems.getMatrixAt(i, stem)
      const foot = new T.Vector3().applyMatrix4(stem)
      const tip = new T.Vector3(0, 1, 0).applyMatrix4(stem)
      assert.ok(
        Math.hypot(foot.x - x, foot.z - z) < 0.002 && tip.y - foot.y > 0.5,
        'missing physical stem',
      )
      assert.ok(
        meshes.some((m) => {
          const mat = new T.Matrix4()
          for (let k = 0; k < m.count; k++) {
            m.getMatrixAt(k, mat)
            if (
              Math.hypot(mat.elements[12] - x, mat.elements[14] - z) < 0.002 &&
              Math.abs(mat.elements[13] - foot.y) < 0.018
            )
              return true
          }
          return false
        }),
        'stem foot must meet soil in an actual box or tub',
      )
      assert.ok(head.top - head.height * 0.93 < tip.y, 'stem must enter crown')
      return Math.hypot((box.min.x + box.max.x) / 2 - u, box.min.y - v)
    })
    const rms = Math.sqrt(errors.reduce((v, e) => v + e ** 2, 0) / errors.length)
    console.log(id, 'crown tops RMS', rms.toFixed(1), 'px')
    // One percent of plate width maximum, about a third of the smallest crown.
    assert.ok(Math.max(...errors) < 25.6 && rms < 13)
    if (id === 'A45534') {
      britishLamp(scene)
      const lamp = scene.getObjectByName('Britain · verge lamp')
      lamp.updateMatrixWorld()
      const g = lamp.geometry
      const { position, color, normal } = g.attributes
      const boxes = [new T.Box2(), new T.Box2()]
      const globes = [new T.Box3(), new T.Box3()]
      assert.ok(g.index.count / 3 < 7500)
      // A tight turn can fold the inside of the swept tube back through
      // itself. Compare the actual winding to the local shading normals.
      const face = new T.Triangle()
      const n = new T.Vector3(),
        v = new T.Vector3()
      for (let i = 0; i < g.index.count; i += 3) {
        const a = g.index.getX(i),
          b = g.index.getX(i + 1),
          c = g.index.getX(i + 2)
        face.setFromAttributeAndIndices(position, a, b, c)
        n.fromBufferAttribute(normal, a)
          .add(v.fromBufferAttribute(normal, b))
          .add(v.fromBufferAttribute(normal, c))
        assert.ok(face.getNormal(v).dot(n) > 0, 'Folded or collapsed lamp triangle ' + i / 3)
      }
      for (let i = 0; i < position.count; i++) {
        const v = new T.Vector3().fromBufferAttribute(position, i)
        assert.ok(Math.abs(new T.Vector3().fromBufferAttribute(normal, i).length() - 1) < 1e-5)
        // Recover the two actual opal domes independently of vertex order.
        if (color.getZ(i) > 0.43) {
          const side = Number(v.x > 0)
          globes[side].expandByPoint(v.applyMatrix4(lamp.matrixWorld))
          boxes[side].expandByPoint(project(v))
        }
      }
      // Check the actual casting in metres before comparing its projection.
      // A pair of unequal pendants in the image plane also passed the old test.
      const [a, b] = globes.map((box) => box.getCenter(new T.Vector3()))
      const [sizeA, sizeB] = globes.map((box) => box.getSize(new T.Vector3()))
      assert.ok(Math.abs(a.y - b.y) < 0.001, 'glass centres must be level')
      assert.ok(sizeA.distanceTo(sizeB) < 0.001, 'matching glass profiles')
      assert.ok(Math.abs(a.x - b.x) > 2.3 && Math.abs(a.z - b.z) < 0.02, 'span across verge')
      assert.ok(Math.abs((a.x + b.x) / 2 - lamp.position.x) < 0.001, 'balanced on shaft')
      // The nearer (+X) pendant appears on the left of the plate.
      boxes.sort((a, b) => a.min.x - b.min.x)
      for (const [i, x, y, w, h] of [
        [0, 254, 465, 55, 53],
        [1, 392, 567, 50, 47],
      ]) {
        // The brass skirt partly masks the globe. Compare visible extent,
        // not the hidden top vertices or the centre of an ideal sphere.
        const bounds = new T.Box2()
        const ray = new T.Raycaster()
        const area = boxes[i]
        for (let a = Math.floor(area.min.x); a < area.max.x; a += 3) {
          for (let b = Math.floor(area.min.y); b < area.max.y; b += 3) {
            ray.setFromCamera(new T.Vector2(a / 1280 - 1, 1 - b / 950), camera)
            const front = ray.intersectObject(lamp, false)[0]
            if (front && color.getZ(front.face.a) > 0.43) bounds.expandByPoint(new T.Vector2(a, b))
          }
        }
        const centre = bounds.getCenter(new T.Vector2())
        console.log(
          'A45534 visible glass',
          i,
          centre.toArray(),
          bounds.getSize(new T.Vector2()).toArray(),
        )
        assert.ok(centre.distanceTo(new T.Vector2(x, y)) < 5)
        const size = bounds.getSize(new T.Vector2())
        assert.ok(Math.abs(size.x - w) < 9 && Math.abs(size.y - h) < 9, JSON.stringify(size))
      }
    }
  }
  for (const { x, z } of [...britishPots, ...britishTrees]) assert.equal(walkable(x, z), false)
  for (const { x, z } of matches) assert.equal(walkable(x, z), true)
})
test('British arms · raised openwork at the arch in both registered views', () => {
  const meshes = []
  const site = places.find((p) => p.ref === '76' && p.w > 40)
  group(site.x, 0, site.z, site.rot, () => group(site.w / 2 - 1.75, 0, 0, -90, britishArms))
  flush({ add: (...items) => meshes.push(...items) }, null)
  assert.ok(meshes.length <= 5)
  const vertices = []
  let triangles = 0
  for (const mesh of meshes) {
    const mat = new T.Matrix4()
    mesh.getMatrixAt(0, mat)
    const g = mesh.geometry
    g.computeBoundingBox()
    assert.ok(g.boundingBox.max.z - g.boundingBox.min.z > 0.012)
    assert.ok(g.boundingBox.max.z < 0.073)
    triangles += g.index.count / 3
    const pos = g.attributes.position
    for (let i = 0; i < pos.count; i++)
      vertices.push(new T.Vector3().fromBufferAttribute(pos, i).applyMatrix4(mat))
  }
  console.log('Arms', triangles, 'triangles')
  assert.ok(triangles < 5500)
  // Outer extent from the visible tip of the crown and ends of the ribbon.
  // At the same two poses used for the topiary tests.
  for (const [id, box] of [
    ['A45534', [1048, 547, 1259, 727]],
    ['A45536', [1878, 433, 2036, 650]],
  ]) {
    const m = matches.find((m) => m.id === id)
    const camera = new T.PerspectiveCamera(m.fov, m.aspect, 0.12, 2500)
    camera.position.set(m.x, groundHeight(m.x, m.z) + m.eye, m.z)
    camera.rotation.set(m.pitch * rad, -m.yaw * rad, 0, 'YXZ')
    camera.projectionMatrix.elements[9] = 2 * m.shift
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    camera.updateMatrixWorld()
    const bounds = new T.Box2()
    for (const vertex of vertices) {
      const p = vertex.clone().project(camera)
      bounds.expandByPoint(new T.Vector2(1280 * (1 + p.x), 950 * (1 - p.y)))
    }
    const diffs = [bounds.min.x, bounds.min.y, bounds.max.x, bounds.max.y].map((v, i) => v - box[i])
    console.log(
      id,
      'projected crest extent errors',
      diffs.map((v) => v.toFixed(1)),
    )
    assert.ok(diffs.every((v) => Math.abs(v) < 14))
  }
})
