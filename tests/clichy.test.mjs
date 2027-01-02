import { courtFloor } from '../src/places/clichy/clichySites.ts'
import * as T from 'three'
import test from 'node:test'
import assert from 'node:assert/strict'
import { clichy } from '../src/places/clichy/clichy.ts'
import { bows, floorAt, gallery as g, turn, level } from '../src/places/clichy/clichySites.ts'
import { closeCity, flush, reliefTemplate } from '../src/kit/kit.ts'
import { walkable, walkStep, groundHeight, places } from '../src/world/model.ts'
import { clichyFloor } from '../src/ground/clichyFloor.ts'

const assembly = new T.Scene()
clichy()
flush(assembly, new T.MeshBasicMaterial())
assembly.updateMatrixWorld()
const ray = new T.Raycaster()
function first(x, y, z, dx, dy, dz) {
  ray.ray.origin.set(x, y, z)
  ray.ray.direction.set(dx, dy, dz).normalize()
  return ray.intersectObjects(assembly.children, false)[0]
}
const near = (v, target, tol = 0.002) => assert.ok(Math.abs(v - target) < tol, `${v} vs ${target}`)

test('Place Clichy keeps both bows and their angled case recesses', () => {
  const sites = places.filter((p) => p.ref === '44')
  assert.equal(sites.length, 2)
  for (const { x, z } of bows) {
    const u = x + turn / 2,
      v = z + turn / 2
    const arrival = (y) => first(u - 1, y, v + 1, 1, 0, -1).distance
    near(arrival(0.69), Math.SQRT2)
    near(arrival(3.433), Math.SQRT2)
    // Painted pieces, such as the dark linings behind the glass, have a layer of their own.
    ray.layers.enable(closeCity)
    near(first(u - 0.64, 2.658, v + 1.36, 1, 0, -1).distance, Math.SQRT2 + 1.2)
    ray.layers.set(0)
    assert.ok(!walkable(u, v))
    assert.ok(walkable(u - 0.89, v + 0.89))
    assert.ok(
      sites.some(
        (p) => Math.abs(p.x - p.w / 2 - x) < 0.001 && Math.abs(p.z + p.d / 2 - v - turn / 2) < 0.001,
      ),
    )
  }
})

test('Every inscription stands clear of the upper cornice on its own face', () => {
  const target = ['west', 'east', 'corner', 'front', 'north']
  for (const face of target) {
    const shape = reliefTemplate('sign-clichy-' + face)
    const { position, normal: facing } = shape.attributes
    const corner = (i) => new T.Vector3().fromBufferAttribute(position, shape.index.getX(i))
    let count = 0
    for (const mesh of assembly.children.filter((m) => m.geometry === shape)) {
      for (let i = 0; i < mesh.count; i++) {
        const matrix = new T.Matrix4()
        mesh.getMatrixAt(i, matrix)
        const normal = new T.Vector3(0, 0, 1).transformDirection(matrix)
        let marks = 0
        // Probe the middle of the front faces, throughout the full height.
        for (let j = 0; j < shape.index.count; j += 21) {
          if (facing.getZ(shape.index.getX(j)) < 0.9) continue
          const middle = corner(j)
            .add(corner(j + 1))
            .add(corner(j + 2))
            .divideScalar(3)
          assert.ok(Number.isFinite(middle.x))
          const start = middle.applyMatrix4(matrix).addScaledVector(normal, 0.17)
          const hit = first(...start.toArray(), ...normal.clone().negate().toArray())
          if (hit?.object === mesh) marks++
          else assert.ok(hit && hit.distance > 0.165, `${face} obstructed at ${start.toArray()}`)
        }
        assert.ok(marks > 4)
        count++
      }
    }
    // The front's lines repeat on the west face of both displays.
    assert.equal(count, { west: 1, east: 1, corner: 2, front: 4, north: 1 }[face])
  }
})
test('Six risers toward the avenue, grade follows the visible treads', () => {
  assert.equal(g.count, 6)
  {
    const edge = g.edge,
      z = g.entry
    for (let j = 0; j < g.count; j++) {
      const x = edge - (g.count - j - 0.5) * g.tread
      for (const side of [-1, 1]) {
        const v = z + side * 0.306
        assert.ok(walkable(x, v))
        // From the lower court up to the floor of the gallery.
        const tread = courtFloor + ((j + 1) * (floorAt(g.edge) - courtFloor)) / 6
        near(first(x, 1.8, v, 0, -1, 0).point.y, tread)
        near(groundHeight(x, v), tread)
      }
    }
  }
})
test('Continuous foot route from the avenue, along the gallery and out onto the walk before the arcade', () => {
  // Between the beds, then north of the seated figure.
  const axis = 49.4,
    past = 170.15
  const v = { x: 39.31, z: g.entry }
  for (const [X, Z] of [
    [46.4, g.entry],
    [46.9, g.exit],
    [48.45, g.exit],
    [48.6, past],
    [axis, past],
    [axis, g.north + 0.57],
    [axis, past],
    [50.02, past],
    [50.02, 172.6],
    [axis, 172.6],
    [axis, g.south - 0.55],
    [axis, 172.6],
    [50.02, 172.6],
    [50.02, g.exit],
    [g.back - 1, g.exit],
    [g.back + 1.5, g.exit],
    [g.back + 3, g.north + 0.9],
  ]) {
    const n = Math.ceil(Math.hypot(X - v.x, Z - v.z) / 0.061)
    const dx = (X - v.x) / n,
      dz = (Z - v.z) / n
    for (let i = 0; i < n; i++) {
      const prev = groundHeight(v.x, v.z)
      walkStep(v, dx, dz)
      const { x, z } = v,
        h = groundHeight(x, z)
      assert.ok(walkable(x, z))
      assert.ok(Math.abs(h - prev) < 0.025)
      if (i % 4) continue
      const floor = first(x, h + 1.62, z, 0, -1, 0)
      // On the stair the way slopes, so it is off by up to half a riser.
      // Past the platform the paving belongs to the arcade, tested with it.
      // The ground itself is not in this scene. Its height is the paving's.
      if (x < g.back) near(floor?.point.y ?? clichyFloor(x, z), h, 0.08)
      const ceiling = first(x, h + 0.06, z, 0, 1, 0)
      if (x > g.west - 0.1 && x < g.east + 0.1) assert.ok(ceiling && ceiling.point.y - level > 2.27)
      if (ceiling) assert.ok(ceiling.point.y - h > 2.18)
    }
    near(v.x, X)
    near(v.z, Z)
  }
  for (const x of [g.west, g.east]) {
    for (const z of x === g.west ? g.piers : g.eastPiers) {
      assert.ok(!walkable(x, z))
      near(first(x, 2.8, z + 0.8, 0, 0, -1).point.z - z, 0.173)
    }
  }
  for (const [x, z] of [
    [38.4, 170.287],
    [34.098, 191.451],
  ]) {
    assert.ok(walkable(x, z))
    near(groundHeight(x, z), clichyFloor(x, z))
  }
})
