import { smooth } from '../src/geometry/normals.ts'
import { readFileSync } from 'node:fs'
import { matches } from '../src/archive/matches.ts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {
  archSoffit,
  bridgeIron,
  ironPitch,
  ironDatum,
  lampSeat,
  railLimit,
  lampCentres,
  underBridge,
  visibleIron,
} from '../src/places/bridge/bridgeIron.ts'
import { ribTop } from '../src/places/bridge/bridgeProfile.ts'
import { closeCity, reflectedCity } from '../src/kit/kit.ts'
import { deck, groundHeight, rad } from '../src/world/model.ts'
import {
  bridgePoint,
  railOffset,
  railWalk,
  station,
  transverse,
} from '../src/archive/surveys/bridgeSurvey.ts'
import { bridgeLights, lampShadow } from '../src/places/bridge/bridgeLights.ts'

const scene = new T.Scene()
bridgeIron(scene)
scene.updateMatrixWorld()
function fromWorld(p) {
  const b = station(p.x, p.z)
  p.x = transverse(p.x, p.z)
  p.z = b
}
function bridgeVector(x, y, b) {
  const at = bridgePoint(x, b)
  return new T.Vector3(at.x, y, at.z)
}
const on = (layer) => scene.children.filter((m) => m.layers.isEnabled(layer))

// Intersect the generated triangles with a section. Count separated lengths
// of metal without depending on construction order or a particular topology.
function section(meshes, distance, axis, ceiling = Infinity) {
  const cuts = []
  const corners = [new T.Vector3(), new T.Vector3(), new T.Vector3()]
  for (const { geometry, matrixWorld } of meshes) {
    const pos = geometry.attributes.position,
      index = geometry.index.array
    for (let i = 0; i < index.length; i += 3) {
      for (let j = 0; j < 3; j++) {
        corners[j].fromBufferAttribute(pos, index[i + j]).applyMatrix4(matrixWorld)
        fromWorld(corners[j])
      }
      const a = distance(corners[0]),
        b = distance(corners[1]),
        c = distance(corners[2])
      if (Math.min(a, b, c) >= 0 || Math.max(a, b, c) < 0) continue
      if (Math.min(corners[0].y, corners[1].y, corners[2].y) > ceiling) continue
      const heights = [a, b, c],
        hits = []
      for (let j = 0; j < 3; j++) {
        const k = (j + 1) % 3
        if (Math.min(heights[j], heights[k]) >= 0 || Math.max(heights[j], heights[k]) < 0) continue
        hits.push(
          T.MathUtils.lerp(corners[j][axis], corners[k][axis], heights[j] / (heights[j] - heights[k])),
        )
      }
      cuts.push([Math.min(...hits), Math.max(...hits)])
    }
  }
  const spans = []
  for (const [left, right] of cuts.sort((a, b) => a[0] - b[0])) {
    const last = spans.at(-1)
    if (!last || left > last[1] + 0.0001) spans.push([left, right])
    else last[1] = Math.max(last[1], right)
  }
  return spans
}

test('Rol 751 · nine waisted balusters per bay and continuous rails to the end plinths', () => {
  for (const mesh of on(closeCity)) {
    const waist = section([mesh], (p) => p.y - ironDatum(p.z) - 0.91, 'z')
    const posts = waist.filter(([a, b]) => b - a > 0.4)
    assert.equal(posts.length, 32)
    for (let i = 1; i < posts.length; i++)
      assert.equal(waist.filter(([a, b]) => a > posts[i - 1][1] && b < posts[i][0]).length, 9)
    const cap = section([mesh], (p) => p.y - ironDatum(p.z) - 1.214, 'z')
    assert.equal(cap.length, 1)
    assert.ok(Math.abs(cap[0][0] + railLimit) < 0.00001 && Math.abs(cap[0][1] - railLimit) < 0.00001)
  }
})

test('All 28 surveyed caps support a 996 mm diameter footprint', () => {
  const ray = new T.Raycaster()
  ray.layers.set(closeCity)
  const down = new T.Vector3(0, -1, 0)
  for (const mesh of on(closeCity)) mesh.geometry.computeBoundingBox()
  assert.equal(lampCentres.length, 7)
  for (const axis of [-railOffset, railOffset])
    for (const sign of [-1, 1])
      for (const distance of lampCentres) {
        const b = distance * sign,
          { x, z } = bridgePoint(axis, b),
          y = lampSeat(b)
        assert.ok(Math.abs(y - railWalk(b) - 1.165) < 1e-6)
        for (const [u, v] of [
          [0.498, 0],
          [-0.498, 0],
          [0, 0.498],
          [0, -0.498],
        ]) {
          ray.set(new T.Vector3(x + u, y + 0.25, z + v), down)
          const [hit] = ray.intersectObjects(on(closeCity), false)
          assert.ok(hit && Math.abs(hit.point.y - y) < 1e-5)
        }
      }
})

test('AFGC · 15 separate steel ribs and 1:17 rise over 107 m', () => {
  const ribs = section(on(underBridge), (p) => p.z - 0.01, 'x', archSoffit(0) + 0.42)
  assert.equal(ribs.length, 15)
  assert.ok(Math.abs(archSoffit(0) - archSoffit(53.5) - 107 / 17) < 1e-6)
})

test('Only fully occluded iron leaves the street view. Mirrors show the same castings.', () => {
  const eye = new T.PerspectiveCamera()
  eye.layers.enable(closeCity)
  for (const sign of [-1, 1]) {
    eye.position.copy(bridgeVector(sign * 14, ironDatum(50) + 3.499, sign * 50))
    visibleIron(eye)
    assert.equal(eye.layers.isEnabled(underBridge), false)
    assert.equal(eye.layers.isEnabled(closeCity), true)
    eye.position.copy(bridgeVector(sign * 14.001, ironDatum(50) + 3.499, sign * 50))
    visibleIron(eye)
    assert.equal(eye.layers.isEnabled(underBridge), true)
  }
  const p = on(underBridge)[0].geometry.attributes.position
  let high = -Infinity,
    far = 0
  for (let i = 0; i < p.count; i++) {
    far = Math.max(far, Math.abs(p.getX(i)))
    high = Math.max(high, p.getY(i) - ironDatum(p.getZ(i)))
    // W29 resolves the last post beyond the springing. Every part of
    // the extended web must still be behind the same solid sill.
    if (Math.abs(p.getZ(i)) > 53.85) {
      assert.ok(Math.abs(p.getZ(i)) < railLimit)
      assert.ok(p.getX(i) >= 19.36 && p.getX(i) < 20.47)
      assert.ok(p.getY(i) <= ironDatum(p.getZ(i)) - 0.12)
    }
  }
  // The most exposed line of sight still meets the sill below its top.
  assert.ok(high <= -0.1 && far <= 20.65)
  const outer = (far * railOffset) / 19.78
  assert.ok((3.5 * (outer - 20.3) + high * 6.3) / (outer - 14) < 0.274)
  for (const [layer, limit] of [
    // Turned balusters, round from every side.
    [closeCity, 140000],
    [underBridge, 104000],
  ]) {
    const [left, right] = on(layer)
    assert.equal(left.geometry, right.geometry)
    assert.ok(left.geometry.index.count / 3 < limit)
    assert.ok(left.layers.isEnabled(reflectedCity) && right.layers.isEnabled(reflectedCity))
    assert.ok(left.geometry.attributes.normal.array.every(Number.isFinite))
  }
})

test('DELZA walk · lamp culling preserves every offscreen caster and reflection', () => {
  const scene = new T.Scene(),
    update = bridgeLights(scene)
  const rows = (layer) => scene.children.filter((m) => m.isInstancedMesh && m.layers.isEnabled(layer))
  // The metal stands still and is judged piece by piece. The page fills only the rows of glass.
  const eye = rows(closeCity).filter((m) => m.geometry.attributes.levelMix),
    sun = scene.children.filter((m) => m.isInstancedMesh && m.castShadow),
    mirror = rows(reflectedCity)
  const triangles = (meshes) => meshes.reduce((t, m) => t + (m.count * m.geometry.index.count) / 3, 0)
  const keys = (meshes) =>
    meshes
      .flatMap((m) =>
        Array.from(
          { length: m.count },
          (_, i) =>
            m.geometry.id + ' ' + m.instanceMatrix.array.slice(16 * i + 12, 16 * i + 15).join(','),
        ),
      )
      .sort()
  const fixed = keys(mirror)
  assert.equal(fixed.length, 56)
  const camera = new T.PerspectiveCamera(55, 1.6, 0.12, 2500)
  const frustum = new T.Frustum(),
    matrix = new T.Matrix4()
  const submit = () => {
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(
      matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    )
    update(camera.position, frustum)
  }
  camera.rotation.x = (14 * Math.PI) / 180
  for (let i = 0; i <= 180; i++) {
    const z = 5.75 - i / 16
    camera.position.set(11.25, groundHeight(11.25, z) + 1.72, z)
    submit()
    assert.equal(
      sun.reduce((sum, m) => sum + m.count, 0),
      56,
    )
    assert.ok(triangles(eye) > 0)
  }
  const all = keys(sun)
  camera.rotation.set(Math.PI / 2, 0, 0)
  submit()
  assert.equal(triangles(eye), 0)
  assert.deepEqual(keys(sun), all)
  assert.deepEqual(keys(mirror), fixed)
})

test('Outer flanges follow the variable rib section and run into both abutments', () => {
  const ray = new T.Raycaster()
  for (const layer of [underBridge, reflectedCity]) {
    ray.layers.set(layer)
    for (const x of [-railOffset + 0.13, railOffset - 0.13]) {
      for (const z of [-53.74, -50.3, 0.01, 50.3, 53.74]) {
        // Shoot towards each flange from 10 cm outside the nominal section.
        const soffit = archSoffit(z)
        const top = soffit + 1 + 0.42 * (z / 53.5) ** 2
        for (const [y, sign] of [
          [soffit, 1],
          [top, -1],
        ]) {
          ray.set(bridgeVector(x, y - sign * 0.1, z), new T.Vector3(0, sign, 0))
          const hits = ray.intersectObjects(on(layer), false)
          assert.ok(
            hits.some((h) => Math.abs(h.point.y - y) < 0.008),
            [layer, x, y, z],
          )
        }
      }
    }
  }
})

test('Rol 751 · steel bearings project above the continuous ledge at each bank', () => {
  const ray = new T.Raycaster()
  ray.layers.set(underBridge)
  const web = on(underBridge)
  const ribs = section(web, (p) => p.z - 0.01, 'x', archSoffit(0) + 0.42)
  const centres = ribs.map(([a, b]) => (a + b) / 2)
  const spring = archSoffit(53.5)
  for (const sign of [-1, 1]) {
    const hit = (x, y) => {
      ray.set(bridgeVector(x, y, sign * 51), bridgeVector(0, 0, sign).normalize())
      return ray.intersectObjects(web, false)[0]?.distance
    }
    // Below the last flange each rib centre has a support. The spaces
    // in between are open to the abutment, except at the waterline.
    for (const [i, x] of centres.entries()) {
      assert.ok(hit(x, spring - 0.29) < 2.55)
      if (!i) continue
      const gap = (x + centres[i - 1]) / 2
      assert.equal(hit(gap, spring - 0.29), undefined)
      assert.ok(hit(gap, spring - 0.808) < 2.55)
    }
  }
})

test('The two ends show transverse steel crosses behind the outside columns', () => {
  const ray = new T.Raycaster()
  ray.layers.set(underBridge)
  for (const side of [-1, 1])
    for (const direction of [-1, 1]) {
      const z = direction * 13.5 * ironPitch,
        lo = ribTop(z) - 0.111,
        hi = ironDatum(z) - 0.925
      const gap = railOffset / 7
      for (const u of [0.25, 0.75]) {
        const x = side * (6 + u) * gap
        const hit = (v) => {
          ray.set(bridgeVector(x, lo + v * (hi - lo), z - 0.25), bridgeVector(0, 0, 1).normalize())
          return ray.intersectObjects(scene.children, false)[0]?.distance < 0.5
        }
        assert.ok(hit(u) && hit(1 - u), 'incomplete diagonal pair')
        assert.ok(!hit(0.5), 'closed web')
      }
    }
})

test('The 28 actual lamp matrices follow the survey and both western plates', () => {
  const scene = new T.Scene()
  bridgeLights(scene)
  const row = scene.children.find((o) => o.isInstancedMesh && o.layers.isEnabled(reflectedCity))
  const matrix = new T.Matrix4(),
    west = new Map()
  assert.equal(row.count, 28)
  for (let i = 0; i < row.count; i++) {
    row.getMatrixAt(i, matrix)
    const shoe = new T.Vector3().applyMatrix4(matrix)
    const globe = new T.Vector3(0, 3.58, 0).applyMatrix4(matrix)
    const b = station(shoe.x, shoe.z)
    const u = transverse(shoe.x, shoe.z)
    assert.ok(Math.abs(Math.abs(u) - 20.14) < 1e-5)
    assert.ok(Math.abs(globe.y - railWalk(b) - 4.05) < 1e-5)
    assert.ok(Math.abs(shoe.y - railWalk(b) - 1.165) < 1e-5)
    const index = Math.round((b / 3.627) * 2) / 2
    assert.ok(Math.abs(b - index * 3.627) < 1e-5)
    if (u < 0) west.set(index, [globe, shoe])
  }
  assert.equal(west.size, 14)
  for (const [id, source, w, h] of [
    ['751', 'rol', 8470, 6167],
    ['A73764X', 'leon', 2560, 1899],
  ]) {
    const m = matches.find((o) => o.id === id)
    const camera = new T.PerspectiveCamera(m.fov, m.aspect, 0.12, 2500)
    camera.position.set(m.x, m.eye + groundHeight(m.x, m.z), m.z)
    camera.rotation.set(m.pitch * rad, -m.yaw * rad, m.roll * rad, 'YXZ')
    camera.projectionMatrix.elements[9] = 2 * m.shift
    camera.updateMatrixWorld()
    const rows = readFileSync('research/bridge-survey/' + source + '/lamps.csv', 'utf8')
      .trim()
      .split('\n')
      .slice(1)
    const errors = [[], []]
    for (const line of rows) {
      const [k, , gx, gy, sx, sy] = line.split(',').map(Number)
      const [globe, shoe] = west.get(k)
      const error = (p, x, y) => {
        const v = p.clone().project(camera)
        return Math.hypot((w / 2) * (1 + v.x) - x, (h / 2) * (1 - v.y) - y)
      }
      errors[0].push(error(globe, gx, gy))
      if (id === '751' && sx) errors[1].push(error(shoe, sx, sy))
    }
    assert.deepEqual(
      errors.map((r) => r.length),
      id === '751' ? [14, 13] : [9, 0],
    )
    for (const a of errors.filter((r) => r.length)) {
      const rms = Math.sqrt(a.reduce((s, v) => s + v * v, 0) / a.length)
      assert.ok(rms < (id === '751' ? 18 : 1.5), id + ' lamp RMS ' + rms)
      assert.ok(Math.max(...a) < (id === '751' ? 36 : 2.5))
    }
  }
})

test('ironwork normals fit signed shorts without clipping the lighting on a fold', () => {
  for (const geometry of new Set(scene.children.map((m) => m.geometry))) {
    const { position, normal } = geometry.attributes
    const raw = smooth(position.array, geometry.index.array)
    assert.equal(normal.array.byteLength, position.count * 6)
    assert.ok(normal.normalized)
    let max = 0
    for (let i = 0; i < normal.count; i++) {
      const x = normal.getX(i),
        y = normal.getY(i),
        z = normal.getZ(i)
      const k = 3 * i
      const err = Math.hypot(x - raw[k], y - raw[k + 1], z - raw[k + 2])
      max = Math.max(max, err)
      assert.ok(Math.abs(1 - Math.hypot(x, y, z)) < 0.00003)
    }
    assert.ok(max < 0.000027)
  }
})

test('Diffuse light reaches the walkway face and inset of each iron post', () => {
  // Both panel corners and the centre of the backing can lie inside
  // the applied trim. Probe the visible faces from the footway.
  const rail = on(closeCity)[0].clone()
  rail.matrixWorld.identity()
  const ray = new T.Raycaster()
  ray.layers.set(closeCity)
  for (let i = 0; i < 32; i++) {
    const z = i === 0 ? -railLimit + 0.255 : i === 31 ? railLimit - 0.255 : (i - 15.5) * ironPitch
    for (const height of [0.7, 1.11]) {
      ray.set(new T.Vector3(19, ironDatum(z) + height, z), new T.Vector3(1, 0, 0))
      const hit = ray.intersectObject(rail)[0]
      const { a, b, c } = hit.face
      const field = rail.geometry.attributes.access
      const value = hit.barycoord.dot(new T.Vector3(field.getX(a), field.getX(b), field.getX(c)))
      assert.ok(
        value > 0.7 && value <= 1.000001,
        'Unexpected sky access at post ' + i + ' and height ' + height,
      )
    }
  }
})

// Conservative targets combine the highest and farthest allowed limits.
// From each upper corner of the culled volume the cast sill must hide
// them. Lifting the same ray above the sill should reveal a real gap.
test('The solid railing foot screens the terminal web below the open balusters', () => {
  const ray = new T.Raycaster()
  ray.layers.set(closeCity)
  const rail = on(closeCity)
  const outer = (20.47 * railOffset) / 19.78
  for (const side of [-1, 1])
    for (const bank of [-1, 1])
      for (const eyeB of [-50, 50]) {
        const eye = bridgeVector(side * 14, ironDatum(eyeB) + 3.5, eyeB)
        for (const b of [53.86, 54.97, 55.78]) {
          const target = bridgeVector(side * outer, ironDatum(b) - 0.12, bank * b)
          ray.set(eye, target.clone().sub(eye).normalize())
          const [hit] = ray.intersectObjects(rail, false)
          assert.ok(hit && hit.distance < eye.distanceTo(target) - 0.1)
          const stationAtHit = station(hit.point.x, hit.point.z)
          assert.ok(hit.point.y - ironDatum(stationAtHit) < 0.38)
          if (b === 54.97 && bank * eyeB > 0) {
            target.y += 0.67
            ray.set(eye, target.sub(eye).normalize())
            assert.equal(ray.intersectObjects(rail, false).length, 0)
          }
        }
      }
})

test('Walking sight lines shelter the web to u=16, retaining the original higher-view limit', () => {
  const eye = new T.PerspectiveCamera()
  for (const side of [-1, 1])
    for (const [offset, height, visible] of [
      [16, 2.099, false],
      [16.01, 2.099, true],
      [16, 2.101, true],
    ]) {
      eye.position.copy(bridgeVector(side * offset, ironDatum(0) + height, 0))
      visibleIron(eye)
      assert.equal(eye.layers.isEnabled(underBridge), visible)
    }
  assert.ok(-0.1 + (2.2 * (21.03 - 20.3)) / (21.03 - 16) < 0.22)
})

test('Both solid sills overlap the deck and reach the occlusion height', () => {
  const caster = new T.Raycaster()
  caster.layers.set(closeCity)
  const down = new T.Vector3(0, -1, 0)
  const up = new T.Vector3(0, 1, 0)
  for (const side of [-1, 1])
    for (const b of [-19, -16, -12, -9, -4, 0, 4, 9, 12, 16, 19]) {
      const point = bridgeVector(side * 19.92, 0, b)
      caster.set(point, up)
      const bottom = caster.intersectObjects(on(closeCity), false).at(0)
      assert.ok(bottom && bottom.point.y < deck(point.x, point.z) - 0.03)
      point.y = 3
      caster.set(point, down)
      const hits = caster.intersectObjects(on(closeCity), false)
      assert.ok(
        hits.some((hit) => hit.point.y >= (Math.abs(b) <= 16 ? 1.07 : 1.02) && hit.point.y < 1.3),
      )
    }
})
