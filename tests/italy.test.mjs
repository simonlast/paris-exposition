import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { castItaly, italyFrame } from '../src/places/italy/index.ts'
import { column, hall, level, steps } from '../src/places/italy/plan.ts'
import { survey } from '../src/places/italy/survey.ts'
import { groundHeight, places, rad, walkable } from '../src/world/model.ts'
import { standards } from '../src/kit/furniture/sites.ts'

const frame = italyFrame()
const solid = new T.MeshBasicMaterial({ side: T.DoubleSide })
// The hall behind the front is left out, with its core kept in place.
const meshes = castItaly()
  .filter((c) => c.part !== 'hall')
  .map(({ geometry, matrix }) => {
    const m = new T.Mesh(geometry, solid)
    m.applyMatrix4(matrix.clone().premultiply(frame))
    m.updateMatrixWorld()
    return m
  })
const world = (x, y, z) => new T.Vector3(x, y, z).applyMatrix4(frame)
const inverse = frame.clone().invert()
const ray = new T.Raycaster()
// First surface met from a point, in the frame of the pavilion.
function meet(from, towards) {
  ray.set(world(...from), new T.Vector3(...towards).transformDirection(frame))
  return ray.intersectObjects(meshes)[0]?.point.applyMatrix4(inverse)
}
const near = (a, b, e, what) => assert(Math.abs(a - b) < e, `${what}: ${a} is not ${b}`)

test('Italie · outline agrees with three autochromes', () => {
  for (const lens of survey.filter((l) => l.id !== 'A47910')) {
    const camera = new T.PerspectiveCamera(lens.fov, lens.aspect, 0.12, 2500)
    camera.position.set(lens.x, lens.eye + groundHeight(lens.x, lens.z), lens.z)
    camera.rotation.set(lens.pitch * rad, -lens.yaw * rad, lens.roll * rad, 'YXZ')
    camera.projectionMatrix.elements[9] = 2 * lens.shift
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    camera.updateMatrixWorld()
    const hit = (x, y) => {
      ray.setFromCamera(new T.Vector2(2 * x - 1, 1 - 2 * y), camera)
      return ray.intersectObjects(meshes).length > 0
    }
    // Upper corners of the coping, read from the scans in fractions of the picture.
    const [w, h, corners] = {
      A45525: [
        1800,
        1336,
        [
          [724, 285, 1],
          [1462, 165, -1],
        ],
      ],
      A47919S: [
        1520,
        2048,
        [
          [197.5, 324, 1],
          [1325, 307.5, -1],
        ],
      ],
      A45523S: [
        1520,
        2048,
        [
          [161, 385, 1],
          [1281, 281, -1],
        ],
      ],
    }[lens.id]
    const e = 0.013
    for (const [px, py, side] of corners) {
      const [x, y] = [px / w, py / h]
      assert(hit(x + side * e, y + e), lens.id + ' coping falls short')
      assert(!hit(x - side * e, y + e / 2), lens.id + ' coping stands too wide')
      assert(!hit(x + side * e, y - 2 * e), lens.id + ' coping stands too high')
    }
  }
})

test('Italie · heights and depths of the front', () => {
  near(meet([0, 40, hall.back / 2], [0, -1, 0]).y, level.ridge, 0.25, 'ridge')
  near(meet([7.2, 10, 9], [0, 0, -1]).z, 0, 0.01, 'pier')
  near(meet([5.7, 10, 9], [0, 0, -1]).z, -hall.setback, 0.01, 'brick recess')
  near(meet([-4.71, 11, 9], [0, 0, -1]).z, -hall.setback - 0.38, 0.03, 'niche')
  near(meet([column.x, 8, 9], [0, 0, -1]).z, column.z + 0.52, 0.05, 'column')
  // No daylight through the masonry, seen along the joints of each storey.
  for (const x of [-hall.half, -hall.recess, hall.recess, hall.half])
    for (const y of [4.5, level.string, level.fillet, level.meander, level.lip])
      for (const d of [-0.004, 0.004]) assert(meet([x + d, y + d, 9], [0, 0, -1]))
})

test('Italie · walking up to the door', () => {
  const p = places.find((p) => p.ref === '83')
  assert(p)
  for (let i = 0; i < steps.count; i++) {
    const z = steps.landing + (steps.count - 1 - i - 0.5) * steps.tread
    const top = meet([0.13, 3, i === steps.count - 1 ? 0.9 : z], [0, -1, 0]).y
    near(top, (i + 1) * steps.rise, 0.004, 'step ' + i)
    if (i === steps.count - 1) continue
    const at = world(0, 0, z)
    near(groundHeight(at.x, at.z), top, 0.002, 'footing on step ' + i)
  }
  for (const side of [-0.8, 0, 0.8]) {
    let before = 0
    for (let z = 5; z > 0.9; z -= 0.02) {
      const at = world(side, 0, z)
      assert(walkable(at.x, at.z), `blocked at ${side}, ${z}`)
      const y = groundHeight(at.x, at.z)
      assert(y >= before - 1e-6 && y - before < 0.01)
      before = y
    }
    near(before, steps.count * steps.rise, 0.001, 'landing')
  }
  // Column pedestals, ledge, flanks and wing.
  for (const [x, z] of [
    [2.5, 0.5],
    [-5, 1],
    [9, -6],
    [-6, -25],
    [0, -39],
  ]) {
    const at = world(x, 0, z)
    assert(!walkable(at.x, at.z), `open at ${x}, ${z}`)
  }
})

test('Italie · laurel tubs stand on the steps and ledge', () => {
  for (const { x, z, seat } of standards) {
    const at = new T.Vector3(x, 0, z).applyMatrix4(inverse)
    near(meet([at.x, 3, at.z], [0, -1, 0]).y, seat, 0.02, 'seat of a tub')
  }
})
