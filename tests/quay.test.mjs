import { lens } from './galleryRoof.mjs'
import '../research/bridge-survey/portal/geometry.mjs'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { bridgePoint } from '../src/archive/surveys/bridgeSurvey.ts'
import { bridgeIron, underBridge } from '../src/places/bridge/bridgeIron.ts'
import { bridge } from '../src/places/bridge/bridge.ts'
import { flush } from '../src/kit/kit.ts'
import { quay } from '../src/places/quays/quay.ts'
import { findMatch } from '../src/archive/matches.ts'
import { groundHeight, rad, flightFloor, standHeight, walkable } from '../src/world/model.ts'

test('The west vault has a recessed barrel and a physical footing under both springers', () => {
  const scene = new T.Scene()
  quay(scene, new T.MeshStandardMaterial())
  scene.updateMatrixWorld()
  const ray = new T.Raycaster()
  const east = new T.Vector3(1, 0, 0)
  const reach = (z, y) => {
    ray.set(new T.Vector3(-25, y, z), east)
    return ray.intersectObject(scene.getObjectByName('Western passage'))[0]?.distance ?? Infinity
  }
  assert.ok(reach(63.6, -4) > 16)
  assert.ok(reach(63.6, -2.4) > 16)
  for (const z of [58.33, 59.34, 67.46]) {
    assert.ok(reach(z, -7.94) < 2)
    // Cross the complete set of 11 rolls, from below the drip to above the plain footing.
    const profile = Array.from({ length: 176 }, (_, i) => reach(z, -0.433 - i * 0.025))
    assert.ok(profile.every((d) => d < 2))
    const peaks = profile.filter((x, i) => x < profile[i - 1] && x <= profile[i + 1])
    assert.equal(peaks.length, 11)
  }
  for (const z of [60.43, 66.77]) assert.ok(reach(z, -5.88) < 2)
})
test('Low flight stays above the river and walking stays off the quay cut', () => {
  for (const [x, z, y] of [
    [-99.589, 66.185, -3.542],
    [-87, 66, -3.7],
    [-33, 63.45, -3.7],
    [-49, 30, -2],
    [-29, 42, -3],
    [-32, -52, -4],
    [-36, -39, -2],
    [-42, -57, -4.22],
  ]) {
    assert.ok(flightFloor(x, z) <= y && flightFloor(x, z) > -8)
    assert.ok(!walkable(x, z) || standHeight(x, z) < -4, 'street level')
  }
  // The promenade does not open a flight path through the screen or hall.
  assert.equal(flightFloor(-99, 73), 1.7)
  assert.equal(flightFloor(-57, 65), 1.7)
  assert.equal(flightFloor(-42, -60), -4.3)
  assert.equal(flightFloor(-42, -61), 1.7)
  assert.equal(flightFloor(-24, -57), 1.7)
  assert.equal(flightFloor(-17, 61), 1.7)
  assert.equal(flightFloor(-49, 79), 1.7)
})

test('Both footing caps face upward and close the joint inside the dark passage', () => {
  const scene = new T.Scene()
  quay(scene, new T.MeshStandardMaterial())
  scene.updateMatrixWorld()
  const passage = scene.getObjectByName('Western passage')
  const down = new T.Vector3(0, -1, 0)
  for (const side of [-1, 1]) {
    for (const d of [2.9, 5.6, 9.9, 13.2]) {
      for (const x of [2.864, 2.871, 2.88]) {
        const eye = new T.Vector3(-23.647 + d, -4.79, 63.6 + side * x)
        const [hit] = new T.Raycaster(eye, down).intersectObject(passage)
        assert.ok(hit && Math.abs(hit.point.y + 4.815) < 0.0001, 'Missing footing return')
        assert.ok(hit.face.normal.y > 0.99)
      }
    }
  }
})

test('The west apron crosses the threshold without a step and loses sky exposure under the barrel', () => {
  const scene = new T.Scene()
  quay(scene, new T.MeshStandardMaterial())
  scene.updateMatrixWorld()
  const passage = scene.getObjectByName('Western paving')
  const colors = passage.geometry.attributes.color
  const down = new T.Vector3(0, -1, 0)
  assert.ok(
    (passage.geometry.index.count + scene.getObjectByName('Western passage').geometry.index.count) / 3 <
      55000,
  )
  for (const lateral of [-2.1, -1, 0.003, 0.75, 2.1]) {
    const exposure = []
    for (const run of [-13.2, -9.5, -4.15, -0.025, 0.025, 0.331, 4.133, 17, 32, 41]) {
      const eye = new T.Vector3(-23.647 - run, -5.4, 63.6 + lateral + 0.1 * Math.max(run, 0))
      const [hit] = new T.Raycaster(eye, down).intersectObject(passage)
      const slope = -0.122 * (1 - T.MathUtils.smoothstep(Math.abs(run), 0, 16 / 3))
      // The 1.067 m slab chords deviate from the survey grade by <4 mm.
      assert.ok(
        hit && hit.point.y - slope >= -5.9621 && hit.point.y - slope <= -5.9463,
        `Paving gap at ${run}, ${lateral}`,
      )
      assert.ok(hit.face.normal.y > 0.3)
      assert.ok(colors.getY(hit.face.a) < 0)
      exposure.push(colors.getZ(hit.face.a))
    }
    assert.ok(exposure[0] > 0 && exposure[0] < exposure[3] && exposure[3] < exposure[6])
  }
})

test('The four portals share one stone mesh with clear approaches', () => {
  const scene = new T.Scene()
  quay(scene, new T.MeshStandardMaterial())
  scene.updateMatrixWorld()
  const west = scene.getObjectByName('Western passage')
  for (const name of ['Northwest passage', 'Southeast study', 'Northeast study']) {
    const opening = scene.getObjectByName(name)
    assert.equal(opening.geometry, west.geometry)
    const normal = opening.geometry.attributes.normal
    assert.ok(normal.normalized && normal.array instanceof Int16Array)
    const ray = new T.Raycaster()
    const forward = new T.Vector3(0, 0, -1).transformDirection(opening.matrixWorld)
    for (const [x, y] of [
      [1, -5],
      [0, -2.41],
      [-0.7, -4.4],
    ]) {
      const start = opening.localToWorld(new T.Vector3(x, y, 1))
      ray.set(start, forward)
      assert.equal(ray.intersectObject(opening, false).length, 0)
    }
  }
})

// Registered coordinates in the 975px judge crop (1950x2040 in 751).
// Four unobstructed vertical stations cross the projecting block under the lamp.
// Fit the middle strip and check the remaining two against mesh vertices.
test('Rol 100132 · eleven horizontal joints under the west lamp', () => {
  const m = findMatch('751'),
    c = new T.PerspectiveCamera(m.fov, m.aspect, 0.12, 2500)
  c.position.set(m.x, groundHeight(m.x, m.z) + m.eye, m.z)
  c.rotation.set(m.pitch * rad, -m.yaw * rad, (m.roll ?? 0) * rad, 'YXZ')
  c.projectionMatrix.elements[9] = m.shift * 2
  c.updateMatrixWorld()
  const scene = new T.Scene()
  quay(scene, new T.MeshStandardMaterial())
  scene.updateMatrixWorld()
  const shell = scene.getObjectByName('Western passage')
  const p = shell.geometry.attributes.position
  function seams(target) {
    const levels = new Map()
    // Pick the crease at the root of each roll, clear of the edge bevel.
    for (let i = 0; i < p.count; i++) {
      const v = new T.Vector3().fromBufferAttribute(p, i)
      if (Math.abs(v.z - target) > 0.0001 || v.x > -1.88 || v.y > -0.7 || v.y < -4.82) continue
      const pair = levels.get(v.y) || []
      const point = v.clone().applyMatrix4(shell.matrixWorld).project(c)
      pair.push([((1 + point.x) * 4235 - 6520) / 2, ((1 - point.y) * 3083.5 - 2960) / 2])
      levels.set(v.y, pair)
    }
    const joints = Array.from(levels)
      .filter(([y]) => Math.abs((y + 4.816) / 0.4056 - Math.round((y + 4.816) / 0.4056)) < 0.0001)
      .sort(([a], [b]) => b - a)
      .map(([, points]) => points.sort(([a], [b]) => a - b))
    assert.equal(joints.length, 11)
    return joints
  }
  const front = seams(0.224)
  for (const [u, observed] of [
    [145, [175, 232, 288, 345, 402, 457, 512, 569, 624, 679, 735]],
    [184, [176, 233, 292, 349, 406, 462, 518, 575, 632, 686, 743]],
    [242, [177, 237, 297, 354, 412, 470, 527, 584, 642, 698, 755]],
    [268, [179, 238, 299, 356, 414, 473, 531, 589, 646, 703, 761]],
  ]) {
    const errors = front.map((points, i) => {
      const [x, y] = points[0],
        [xx, yy] = points.at(-1)
      assert.ok(x < u && u < xx)
      return y + ((yy - y) * (u - x)) / (xx - x) - observed[i]
    })
    const rms = Math.hypot(...errors) / Math.sqrt(errors.length)
    console.log('751 at', u, rms.toFixed(1), 'px rms', errors.map(Math.round).join(','))
    assert.ok(rms < 3.0)
  }
})

test('The cut deck sits behind the upper courses on both banks', () => {
  const scene = new T.Scene()
  const stone = new T.MeshStandardMaterial()
  quay(scene, stone)
  bridge(scene)
  const batches = []
  flush({ add: (...objects) => batches.push(...objects) }, stone)
  scene.updateMatrixWorld()
  const ray = new T.Raycaster()
  const east = new T.Vector3(1, 0, 0)
  for (const [name, sign] of [
    ['Western passage', 1],
    ['Northwest passage', -1],
  ]) {
    const mouth = scene.getObjectByName(name)
    for (const dx of [-4.35, -2.6, 0, 1.3, 3.4]) {
      for (const y of [-0.46, -0.51, -0.59]) {
        const distance = (sign > 0 ? 63.6 : 58.707) + dx
        ray.set(new T.Vector3(-25, y, sign * distance), east)
        const stoneHit = ray.intersectObject(mouth, false)[0]
        const behind = ray.intersectObjects(batches, false)[0]
        assert.ok(stoneHit && behind && stoneHit.distance < behind.distance, name + ' at ' + distance)
      }
    }
  }
})

test('The Rol sunlight reaches the projecting drip between two shaded courses', () => {
  const scene = new T.Scene()
  quay(scene, new T.MeshStandardMaterial())
  scene.updateMatrixWorld()
  const shell = scene.getObjectByName('Western passage')
  const ray = new T.Raycaster()
  const east = new T.Vector3(1, 0, 0)
  // Direction from the estimated April sun in parisLight for Rol 751.
  const sun = new T.Vector3(-0.723, 0.567, 0.394).normalize()
  for (const z of [59.34, 61, 63.54]) {
    for (const [y, lit] of [
      [-0.75, true],
      [-0.398, false],
      [-0.198, true],
      [-0.148, false],
      [0.24, true],
    ]) {
      ray.set(new T.Vector3(-25, y, z), east)
      const [hit] = ray.intersectObject(shell, false)
      assert.ok(hit && hit.distance < 2.3)
      ray.set(hit.point.addScaledVector(sun, 0.002), sun)
      assert.equal(ray.intersectObject(shell, false).length === 0, lit, 'height ' + y + ' at ' + z)
    }
  }
})

test('Southwest shoe joins the surveyed shelf and the rear masonry', () => {
  const scene = new T.Scene()
  quay(scene, new T.MeshStandardMaterial())
  bridgeIron(scene)
  scene.updateMatrixWorld()
  const stone = scene.getObjectByName('Bridge bearings')
  const ray = new T.Raycaster()
  const down = new T.Vector3(0, -1, 0)
  const point = (u, b, y) => {
    const { x, z } = bridgePoint(u, b)
    return new T.Vector3(x, y, z)
  }
  const surface = (u, b) => {
    ray.set(point(u, b, -4.95), down)
    return ray.intersectObject(stone, false)[0]?.point.y
  }
  // Individual fit controls in the 4.62° frame. Expect a level bed
  // followed by a rise of roughly a quarter metre towards the masonry.
  for (const [u, b, y] of [
    [-19.911, 53.933, -5.87],
    [-20.178, 54.297, -5.88],
    [-19.934, 54.474, -5.85],
    [-20.151, 54.499, -5.85],
    [-20.165, 55.251, -5.57],
    [-20.014, 54.813, -5.63],
  ])
    assert.ok(Math.abs(surface(u, b) - y) < 0.07, [u, b, y])
  // At the outboard edge, one conflicting return lies at y -7.11.
  // Keep the estimated seat narrow until the outer limit is resolved.
  assert.equal(surface(-20.41, 54.492), undefined)
  assert.equal(surface(-21.2, 54.5), undefined)
  // A reversed side or an unclosed shell would expose water through the shelf.
  const east = point(1, 0, 0).normalize()
  for (const b of [54, 54.75, 55.3]) {
    ray.set(point(-21, b, -6.25), east)
    const face = ray.intersectObject(stone, false)[0]
    assert.ok(face && face.face.normal.x < -0.95 && face.distance < 0.7)
  }
  const web = scene.children.filter((o) => o.layers.isEnabled(underBridge))
  for (const u of [-20.15, -19.8]) {
    for (let k = 0; k < 55; k++) {
      const b = 53.81 + k * 0.042
      const y = surface(u, b)
      assert.ok(y > -5.91 && y < -5.55, [u, b, y])
    }
    // The top overlaps both neighbours. Check the actual built shoe
    // and keep the vertical clearance back to the abutment.
    ray.layers.set(underBridge)
    ray.set(point(u, 53.81, -4.95), down)
    assert.ok(ray.intersectObjects(web, false)[0]?.point.y > -5.5)
    ray.layers.set(0)
    ray.set(point(u, 55.8, -5.2), new T.Vector3(0, 0, 1))
    const wall = ray.intersectObject(stone, false)[0]?.point.z
    assert.ok(wall < point(u, 56.07, 0).z && wall > point(u, 55.8, 0).z)
  }
})

test('Rol 751 vertical joints dip into the rolls on the outside and inside the passage', () => {
  const scene = new T.Scene()
  quay(scene, new T.MeshStandardMaterial())
  scene.updateMatrixWorld()
  const wall = scene.getObjectByName('Western passage')
  const ray = new T.Raycaster()
  const read = (x, y, z, direction) => {
    ray.set(
      new T.Vector3(x, y, z).applyMatrix4(wall.matrixWorld),
      direction.transformDirection(wall.matrixWorld),
    )
    const [hit] = ray.intersectObject(wall, false)
    assert.ok(hit)
    return hit.distance
  }
  // Sample the shoulder, raised joint centre and uncut limestone independently.
  for (const [k, x] of [
    [1, -4.265],
    [2, -4.775],
    [2, -3.805],
    [8, -3.785],
    [9, -4.275],
  ]) {
    for (const t of [4 / 14, 0.5, 10 / 14]) {
      const y = -4.816 + 0.4056 * (k + t)
      const depth = (off) => read(x + off, y, 1, new T.Vector3(0, 0, -1))
      for (const sign of [-1, 1]) {
        const face = depth(sign * 0.04),
          cut = depth(sign * 0.02)
        assert.ok(cut > depth(0) && depth(0) > face + 0.0005)
        assert.ok(cut - face > 0.002 && cut - face < 0.0031)
      }
    }
  }
  // Inner joints have a constant station along the passage, even as the
  // radius changes across a course. Shoot radially from the spring line.
  for (const [k, d, a, b] of [
    [1, 0.53, 1.9, 9.3],
    [2, 0.76, 9.3, 16.2],
    [3, 0.53, 16.2, 23],
    [4, 0.735, 23, 30.2],
  ]) {
    for (const t of [4 / 14, 0.5, 10 / 14]) {
      const angle = T.MathUtils.degToRad(a + (b - a) * t)
      const radius = (offset) =>
        read(0, -4.5, -d + offset, new T.Vector3(-Math.cos(angle), Math.sin(angle), 0))
      for (const sign of [-1, 1]) {
        const cut = radius(0) - radius(0.04 * sign)
        assert.ok(cut > 0.002 && cut < 0.0031, `Missing joint at course ${k}`)
      }
    }
  }
})

test('Rol 751 · exposed stone return behind the terminal scroll and flared toe', () => {
  const scene = new T.Scene()
  quay(scene, new T.MeshStandardMaterial())
  scene.updateMatrixWorld()
  const stone = scene.getObjectByName('Bridge bearings')
  const ray = new T.Raycaster()
  // Two returns near the outward face, one above. Strip 39 only.
  for (const [x, y, z] of [
    [-23.233, -5.81, 57.136],
    [-23.112, -5.77, 57.146],
    [-23.396, -4.66, 57.239],
  ]) {
    ray.set(new T.Vector3(x, y, 56), new T.Vector3(0, 0, 1))
    const [hit] = ray.intersectObject(stone, false)
    assert.ok(hit && Math.abs(hit.point.z - z) < 0.065, 'Return at ' + [x, y])
  }
  const camera = lens('751')
  const cast = (x, y) => {
    ray.setFromCamera(new T.Vector2(x / 4235 - 1, 1 - y / 3083.5), camera)
    return ray.intersectObject(stone, false)[0]
  }
  // Native silhouette. Test both faces of the bracket at each station
  // without mistaking the diagonal and handrail for stone.
  for (const [x, y] of [
    [6670, 4610],
    [6670, 4660],
    [6583, 4754],
  ]) {
    assert.ok(!cast(x - 10, y) && cast(x + 10, y), 'Waterline at ' + [x, y])
  }
  for (const [x, y] of [
    [6590, 4736],
    [6610, 4716],
    [6630, 4705],
    [6650, 4700],
  ]) {
    assert.ok(!cast(x, y - 11) && cast(x, y + 11), 'Upper rim at ' + [x, y])
  }
  // The former square ledge protruded 6 cm above the round footing.
  for (const x of [6660, 6670, 6680]) {
    const lip = cast(x, 4742)
    assert.ok(lip && Math.abs(lip.point.y + 6.17) < 0.002, 'Interrupted stone shelf at ' + x)
  }
  const back = cast(6710, 4650)
  assert.ok(back?.face.normal.x < -0.9 && back.point.z < 58, 'Exposed west-facing return')
})
