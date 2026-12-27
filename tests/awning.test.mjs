import * as T from 'three'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { shade, shopShift } from '../src/places/bridge/shops/awning.ts'
import { deck, galleryAt, groundHeight } from '../src/world/model.ts'
import { lens } from './galleryRoof.mjs'

const block = new T.BoxGeometry()
const rod = new T.CylinderGeometry(1, 1, 1, 7, 1, true)
const cloth = new T.MeshStandardMaterial({ side: T.DoubleSide })
const metal = new T.MeshStandardMaterial()

// Native pixels along the camera-side edge, from wall to bar. Compare the
// displacement separately from the large unresolved offsets of the shops.
for (const [name, id, x, sign, i, dx, dy] of [
  ['linaFar', 'A47154', -8.5, 1, 5, -117, 120],
  ['railNear', 'A45530', 14, -1, 3, 113, 114],
  ['railFar', 'A45530', 14, -1, 5, 108, 77],
  ['opposite', 'A45530', -8.5, -1, 4, 48, 78],
])
  test(id + ' · ' + name + ' projection, physical supports and headroom', () => {
    const { piers } = galleryAt(sign, x)
    const j = Math.floor(i / 2),
      width = (piers[j + 1] - piers[j]) / 2
    const z = sign * (piers[j] + ((i % 2) + 0.5) * width)
    const frame = new T.Matrix4()
      .makeRotationY(Math.PI / 2)
      .setPosition(x, deck(0, z), z + (id === 'A47154' ? shopShift(i) : 0))
      .scale(new T.Vector3(width / 5.75, 1, 1))
    const meshes = []
    function put(geometry, material, color, x, y, z, w, h, d, rx = 0, rz = 0, ry = 0) {
      const m = new T.Mesh(geometry, material)
      m.position.set(x, y, z)
      m.scale.set(w, h, d)
      m.rotation.set(rx, ry, rz)
      m.updateMatrixWorld()
      meshes.push(m)
      const p = geometry.attributes.position
      const world = new T.Matrix4().multiplyMatrices(frame, m.matrixWorld)
      const v = new T.Vector3()
      for (let k = 0; k < p.count; k++) {
        v.fromBufferAttribute(p, k).applyMatrix4(world)
        assert.ok(v.y - groundHeight(v.x, v.z) > 1.9)
      }
    }
    shade(put, { awning: cloth, bronze: metal }, block, rod, name)
    const cover = meshes.find((m) => m.material === cloth && m.geometry instanceof T.PlaneGeometry)
    const p = cover.geometry.attributes.position
    const camera = lens(id)
    const points = []
    for (let k = 0; k < p.count; k++) {
      if (p.getX(k) === sign * 0.5)
        points.push(new T.Vector3().fromBufferAttribute(p, k).applyMatrix4(cover.matrixWorld))
    }
    const project = (v) => v.clone().applyMatrix4(frame).project(camera)
    const first = project(points[0])
    const bars = meshes.filter((m) => m.geometry === rod)
    const front = bars.find((m) => m.scale.y > 3 && m.position.z > 1)
    const tip = points.find((v) => Math.abs(v.z - front.position.z) < 1e-6)
    assert.ok(tip && tip.y > front.position.y && tip.y - front.position.y < 0.03)
    // Real cloth has no point just halfway, so take the nearest.
    const half = 0.5 * (points[0].z + tip.z)
    const middle = points.reduce((a, v) => (Math.abs(v.z - half) < Math.abs(a.z - half) ? v : a))
    const along = (middle.z - points[0].z) / (tip.z - points[0].z)
    const sag = points[0].y + (tip.y - points[0].y) * along - middle.y
    assert.ok(name === 'railFar' ? sag > 0.15 : sag < 0.04, `sag ${sag}`)
    const d = project(tip).sub(first)
    if (id === 'A47154') {
      const [u, v] = [508, 1182]
      assert.ok(Math.abs(1280 * (1 + first.x) - u) < 15)
      assert.ok(Math.abs(950 * (1 - first.y) - v) < 5)
      // The fitting must clear the pier return, including the finial.
      assert.ok(width / 2 + (i % 2 ? -1 : 1) * shopShift(i) - (1.85 * width) / 5.75 > 0.86)
    }
    assert.ok(Math.abs(1280 * d.x - dx) < 10)
    // The far end panel is too shallow. Matching all 120 px on the current wall would put the bar at head level.
    assert.ok(Math.abs(-950 * d.y - dy) < 18)
    const arms = bars.filter((m) => m.scale.y < 3)
    assert.equal(arms.length, 2)
    for (const arm of arms) {
      const pivot = arm.localToWorld(new T.Vector3(0, -0.5, 0))
      const end = arm.localToWorld(new T.Vector3(0, 0.5, 0))
      assert.ok(
        meshes.some((m) => m.geometry === block && new T.Box3().setFromObject(m).containsPoint(pivot)),
      )
      const v = front.worldToLocal(end)
      assert.ok(Math.abs(v.y) < 0.5 && Math.hypot(v.x, v.z) < 0.01)
    }
    const panels = meshes.filter((m) => m.material === cloth && !(m.geometry instanceof T.PlaneGeometry))
    assert.equal(panels.length, name === 'linaFar' ? 2 : 0)
    if (panels.length) assert.ok(panels[0].position.x * panels[1].position.x < 0)
    for (const panel of panels) {
      const edge = panel.geometry.attributes.position
      for (let k = 1; k < edge.count; k++) {
        const pt = new T.Vector3().fromBufferAttribute(edge, k).applyMatrix4(panel.matrixWorld)
        pt.x = sign * Math.abs(pt.x)
        assert.ok(points[k - 1].distanceTo(pt) < 1e-6)
      }
    }
  })
