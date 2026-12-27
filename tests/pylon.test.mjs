import { editedCasting } from '../tools/blender/casting.mjs'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { decodeGilding, loadGilding } from '../src/kit/gilding.ts'
import assert from 'node:assert/strict'
import * as T from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { matches } from '../src/archive/matches.ts'
import { groundHeight, pylons, rad, walkable } from '../src/world/model.ts'
import { closeCity, reflectedCity } from '../src/kit/kit.ts'
import { pylon } from '../src/places/bridge/pylon.ts'

const file = new URL('../src/kit/gilding.bin', import.meta.url)
const binary = readFileSync(file)
const gilding = decodeGilding(
  binary.buffer.slice(binary.byteOffset, binary.byteOffset + binary.byteLength),
)
const scene = new T.Scene()
pylon(scene, new T.MeshStandardMaterial(), gilding)
scene.updateMatrixWorld()
const towers = scene.children.filter((o) => o.isMesh && o.layers.isEnabled(closeCity) && !o.position.y)
const mirrors = scene.children.filter((o) => o.layers.isEnabled(reflectedCity) && !o.position.y)

const pairs = towers.map((tower, i) => [tower, mirrors[i]])

function plate(id) {
  const m = matches.find((m) => m.id === id)
  const camera = new T.PerspectiveCamera(m.fov, m.aspect, 0.12, 2500)
  camera.position.set(m.x, m.eye + groundHeight(m.x, m.z), m.z)
  camera.rotation.set(m.pitch * rad, -m.yaw * rad, (m.roll ?? 0) * rad, 'YXZ')
  camera.projectionMatrix.elements[9] = 2 * m.shift
  camera.updateMatrixWorld()
  return camera
}

function extent(id, side, low, high) {
  const camera = plate(id)
  const tower = towers[pylons.findIndex((p) => p.z > 0 && Math.sign(p.x) === side)]
  const mesh = tower
  const frame = mesh.matrixWorld
  const pos = mesh.geometry.attributes.position
  const width = id === '751' ? 960 : 2560
  let left = Infinity,
    right = -Infinity
  for (let i = 0; i < pos.count; i++) {
    const v = new T.Vector3().fromBufferAttribute(pos, i)
    if (v.y < low || v.y > high) continue
    const x = (width * (1 + v.applyMatrix4(frame).project(camera).x)) / 2
    left = Math.min(left, x)
    right = Math.max(right, x)
  }
  assert.ok(left < right)
  return { left, right, width: right - left }
}

test('Pylons share a bounded casting, from the abutment to the Fame seat', () => {
  assert.equal(towers.length, 4)
  assert.equal(mirrors.length, 4)
  for (const [i, pair] of pairs.entries()) {
    for (const [k, mesh] of pair.entries()) {
      assert.equal(mesh.geometry, pairs[0][k].geometry)
      assert.ok(mesh.geometry.index.count / 3 < (k ? 5000 : 35000))
      assert.equal(mesh.layers.isEnabled(closeCity), !k)
      assert.equal(mesh.layers.isEnabled(reflectedCity), !!k)
      assert.ok(mesh.receiveShadow && mesh.frustumCulled)
      assert.equal(mesh.castShadow, !k)
      for (const attr of Object.values(mesh.geometry.attributes))
        assert.ok(attr.array.every(Number.isFinite))
      mesh.geometry.computeBoundingBox()
      assert.ok(Math.abs(mesh.geometry.boundingBox.max.y - 18.99) < 0.001)
      assert.ok(Math.abs(mesh.geometry.boundingBox.max.x - 3.02) < 0.001)
      assert.equal(pylons[i].h, 18.99)
      const pos = mesh.geometry.attributes.position
      let width = 0
      for (let j = 0; j < pos.count; j++)
        if (pos.getY(j) < 1.75) width = Math.max(width, 2 * pos.getX(j))
      assert.equal(width, pylons[i].w)
      assert.equal(width, pylons[i].d)
      assert.ok(Math.abs(mesh.geometry.boundingBox.min.y + 0.045) < 0.005)
    }
    assert.ok(!mirrors[i].layers.isEnabled(closeCity) && mirrors[i].frustumCulled)
    assert.deepEqual(mirrors[i].matrixWorld, towers[i].matrixWorld)
  }
})

test('A73764X · near and far southern shafts and coping centres', () => {
  // The six-metre IGN upper surface projects 20–22 px wider than the
  // apparent drip. Preserve the discrepancy as a check on the two endpoints.
  for (const [side, shaft, u, v, left, right] of [
    [-1, 2087 - 1980, 2034, 556, 1954, 2112],
    [1, 1824 - 1740, 1783, 630, 1724, 1844],
  ]) {
    assert.ok(Math.abs(extent('A73764X', side, 5.7, 14.6).width - shaft) < 5)
    const cap = extent('A73764X', side, 17.38, 17.64)
    assert.ok(Math.abs(cap.left - left) < 14 && Math.abs(cap.right - right) < 14)
    const p = pylons.find((p) => p.z > 0 && Math.sign(p.x) === side)
    const q = new T.Vector3(p.x, 17.55, p.z).project(plate('A73764X'))
    assert.ok(Math.abs((q.x + 1) * 1280 - u) < 2 && Math.abs((1 - q.y) * 949.5 - v) < 2)
  }
})

test('751 · southwestern plinth and shaft clear the opening', () => {
  assert.ok(extent('751', -1, 0, 1.5).left >= 950)
  assert.ok(extent('751', -1, 4.25, 4.45).left >= 950)
  assert.ok(extent('751', -1, 5.7, 14.6).left >= 990)
})

test('A45534 · walking and flight approaches agree with the two sides of the northeast plinth', () => {
  const m = matches.find((v) => v.id === 'A45534')
  for (const [x, z, blocked, onFoot] of [
    [18, -65, false, true],
    [30, -76, false, true],
    // The original sight lines now fall over the northeast quay, six metres down.
    [30, -75, false, true],
    [30, -69, true, true],
    [30, -65, true, true],
  ]) {
    assert.equal(walkable(x, z), onFoot)
    const eye = new T.Vector3(x, groundHeight(x, z) + 1.72, z)
    const ray = new T.Raycaster(eye, new T.Vector3(m.x, 1.55, m.z).sub(eye).normalize())
    ray.layers.enableAll()
    assert.equal(ray.intersectObjects(scene.children, true).length > 0, blocked)
  }
})

test('Five packed castings, one transfer and shared attributes for both levels and mirror', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async (url) => {
    assert.equal(url.href, file.href)
    return new Response(binary)
  })
  const [a, b] = await Promise.all([loadGilding(), loadGilding()])
  assert.equal(fetch.mock.callCount(), 1)
  assert.equal(a, b)
  assert.throws(() => decodeGilding(new ArrayBuffer(16)), /Invalid southwest/)
  const [sw, nw, ne, se, figures] = [
    gilding.southwest,
    gilding.northwest,
    gilding.northeast,
    gilding.southeast,
    gilding.nymphs,
  ].map(
    ({ main, reduced }) =>
      16 + 10 * main.attributes.position.count + 2 * (main.index.count + reduced.index.count),
  )
  assert.ok(sw - gilding.southwest.main.attributes.position.count < 430000)
  assert.ok(nw - gilding.northwest.main.attributes.position.count < 605000)
  assert.ok(ne - gilding.northeast.main.attributes.position.count < 500000)
  assert.ok(se - gilding.southeast.main.attributes.position.count < 500000)
  for (const { main, reduced } of Object.values(gilding)) {
    const a = main.attributes.exposure
    assert.equal(a, reduced.attributes.exposure)
    assert.ok(a.normalized && a.count === main.attributes.position.count)
    assert.ok(
      a.array.every((v) => v >= 30) && a.array.some((v) => v < 70) && a.array.some((v) => v > 240),
    )
  }
  assert.ok(figures < 450000)
  assert.equal(binary.length, sw + nw + ne + se + figures)
  assert.throws(
    () => decodeGilding(binary.buffer.slice(binary.byteOffset, binary.byteOffset + sw + nw + ne + se)),
    /Invalid nymphs/,
  )
  assert.throws(
    () => decodeGilding(binary.buffer.slice(binary.byteOffset, binary.byteOffset + sw + nw)),
    /Invalid northeast/,
  )
  assert.throws(
    () => decodeGilding(binary.buffer.slice(binary.byteOffset, binary.byteOffset + sw + nw + ne)),
    /Invalid southeast/,
  )
  assert.throws(
    () => decodeGilding(binary.buffer.slice(binary.byteOffset, binary.byteOffset + sw)),
    /Invalid northwest/,
  )
  const { main: near, reduced: far } = gilding.southwest
  assert.equal(near.index.count, 36000 * 3)
  assert.ok(far.index.count <= 5800 * 3)
  assert.equal(near.attributes.position, far.attributes.position)
  assert.equal(near.attributes.normal, far.attributes.normal)
  const objects = scene.children.filter((o) => o.isLOD && o.position.y > 0)
  assert.equal(objects.length, 1)
  const [casting] = objects
  assert.ok(casting.position.x < 0 && casting.position.z > 0)
  const reflected = scene.children.filter((o) => o.geometry === far)
  assert.equal(reflected.length, 1)
  assert.deepEqual(reflected[0].matrixWorld, casting.matrixWorld)
  assert.ok(reflected[0].layers.isEnabled(reflectedCity) && !reflected[0].layers.isEnabled(closeCity))
  for (const [i, { object }] of casting.levels.entries()) {
    assert.equal(object.geometry, i ? far : near)
    assert.ok(object.castShadow && object.receiveShadow && object.layers.isEnabled(closeCity))
    assert.ok(object.geometry.index.array.every((k) => k < near.attributes.position.count))
  }
})

test('SW · all twenty rim points touch the raised seat in both levels and register in Léon', () => {
  const casting = scene.children.find((o) => o.isLOD && o.position.y > 0)
  const tower = pairs[pylons.findIndex((p) => p.x < 0 && p.z > 0)]
  const camera = plate('A73764X')
  const centre = casting.position.clone().project(camera)
  assert.ok(Math.abs((centre.x + 1) * 1280 - 2034) < 2)
  assert.ok(Math.abs((1 - centre.y) * 949.5 - 521) < 2)
  for (const [i, { object: mesh }] of casting.levels.entries()) {
    const {
      index,
      attributes: { position },
    } = mesh.geometry
    const ray = new T.Raycaster()
    ray.layers.set(i ? reflectedCity : closeCity)
    let contacts = 0
    const image = new T.Box3()
    for (const j of new Set(index.array)) {
      const p = new T.Vector3().fromBufferAttribute(position, j)
      const rim = p.y === 0
      p.applyMatrix4(mesh.matrixWorld)
      if (rim) {
        contacts++
        ray.set(p.clone().setY(p.y + 0.01), new T.Vector3(0, -1, 0))
        const hit = ray.intersectObject(tower[i])[0]
        assert.ok(hit && hit.point.distanceTo(p) < 0.0001)
      }
      image.expandByPoint(p.project(camera))
    }
    assert.equal(contacts, 20)
    // Left wing, extended hoof and crown in the native 2560 x 1899 scan.
    assert.ok(Math.abs((image.min.x + 1) * 1280 - 1979) < 4)
    assert.ok(Math.abs((image.max.x + 1) * 1280 - 2088) < 10)
    assert.ok(Math.abs((1 - image.max.y) * 949.5 - 411) < 6)
  }
})

test('SW · the installed mesh retains the measured one-way IGN return residuals', () => {
  const casting = scene.children.find((o) => o.isLOD && o.position.y > 0)
  const vertices = gilding.southwest.main.attributes.position
  const world = Array.from({ length: vertices.count }, (_, i) =>
    new T.Vector3().fromBufferAttribute(vertices, i).applyMatrix4(casting.matrixWorld),
  )
  const samples = readFileSync(
    new URL('../research/bridge-survey/southwest/sw.csv', import.meta.url),
    'utf8',
  )
    .trim()
    .split('\n')
    .slice(1)
  const c = Math.cos(4.62 * rad),
    s = Math.sin(4.62 * rad)
  const errors = samples
    .map((line) => {
      const [east, north, height] = line.split(',').map(Number)
      const e = east - 649639.58,
        n = north - 6862845.079
      const p = new T.Vector3(c * e - s * n, height - 35.02, -s * e - c * n)
      let best = Infinity
      for (const v of world) best = Math.min(best, p.distanceToSquared(v))
      return Math.sqrt(best)
    })
    .sort((a, b) => a - b)
  assert.equal(errors.length, 259)
  assert.ok(errors[129] < 0.081 && errors[232] < 0.201)
})

test('SW · the packed close level represents the edited source study within its quantization step', async () => {
  const glb = editedCasting()
  const original = readFileSync(
    new URL('../research/bridge-survey/southwest/pegasus36000.glb', import.meta.url),
  )
  const offset = 28 + original.readUInt32LE(12)
  // Raw header and the complete source index buffer must be byte-identical.
  assert.deepEqual(glb.subarray(0, offset), original.subarray(0, offset))
  assert.deepEqual(glb.subarray(offset + 19212 * 24), original.subarray(offset + 19212 * 24))
  const changed = [0, 1].map((k) => {
    const rows = []
    for (let i = 0; i < 19212; i++) {
      const start = offset + 12 * (19212 * k + i)
      if (!glb.subarray(start, start + 12).equals(original.subarray(start, start + 12))) rows.push(i)
    }
    return rows
  })
  assert.equal(changed[0].length, 72)
  assert.deepEqual(changed[0], changed[1])
  for (const i of changed[0]) {
    const start = offset + 12 * i
    const x = original.readFloatLE(start),
      y = original.readFloatLE(start + 4),
      z = original.readFloatLE(start + 8)
    assert.ok(x < -0.82 && x > -1.45 && y > 2.14 && y < 3 && z > 0.58 && z < 1.58, 'edit outside carpus')
  }
  const source = await new GLTFLoader().parseAsync(
    glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.byteLength),
    '',
  )
  const { attributes, index } = source.scene.children[0].geometry
  const close = gilding.southwest.main
  assert.deepEqual(close.index.array, index.array)
  for (const [name, scale, tolerance] of [
    ['position', 5, 0.000077],
    ['normal', 1, 0.004],
  ]) {
    const actual = close.attributes[name]
    let max = 0
    for (let i = 0; i < actual.count; i++)
      for (let j = 0; j < 3; j++) {
        max = Math.max(
          max,
          Math.abs(scale * actual.getComponent(i, j) - attributes[name].getComponent(i, j)),
        )
      }
    assert.ok(max < tolerance, name + ' error ' + max)
  }
})

const sciences = [gilding.northwest.main, gilding.northwest.reduced].map((g) => {
  const objects = scene.children.filter((o) => o.geometry === g)
  assert.equal(objects.length, 1)
  return objects[0]
})

test('NW · fixed eye and river silhouettes at the surveyed seat', () => {
  const [casting, mirror] = sciences
  const tower = pairs[pylons.findIndex((p) => p.x < 0 && p.z < 0)]
  assert.equal(casting.name, 'La Renommée des Sciences')
  assert.equal(casting.material, mirror.material)
  assert.deepEqual(mirror.matrixWorld, casting.matrixWorld)
  assert.ok(
    casting.castShadow &&
      casting.receiveShadow &&
      casting.layers.isEnabled(closeCity) &&
      !casting.layers.isEnabled(reflectedCity),
  )
  assert.ok(
    !mirror.castShadow &&
      mirror.receiveShadow &&
      mirror.layers.isEnabled(reflectedCity) &&
      !mirror.layers.isEnabled(closeCity),
  )
  assert.ok(gilding.northwest.main.attributes.position.count <= 30000)
  const camera = plate('751')
  for (const [i, object] of sciences.entries()) {
    const g = object.geometry
    assert.ok(g.index.count / 3 <= (i ? 10000 : 53000))
    assert.equal(g.attributes.position, gilding.northwest.main.attributes.position)
    assert.equal(g.attributes.normal, gilding.northwest.main.attributes.normal)
    const ray = new T.Raycaster()
    ray.layers.set(i ? reflectedCity : closeCity)
    const pixels = []
    let feet = 0
    for (const j of new Set(g.index.array)) {
      const p = new T.Vector3().fromBufferAttribute(g.attributes.position, j)
      assert.ok(j < g.attributes.position.count && p.y >= 0)
      const contact = p.y === 0
      p.applyMatrix4(object.matrixWorld)
      if (contact) {
        feet++
        ray.set(p.clone().setY(p.y + 0.005), new T.Vector3(0, -1, 0))
        const h = ray.intersectObject(tower[i])[0]
        assert.ok(h && p.distanceTo(h.point) < 0.00015, 'unseated ' + p.toArray())
      }
      p.project(camera)
      pixels.push([(1 + p.x) * 4235, (1 - p.y) * 3083.5])
    }
    assert.equal(feet, 5)
    // Held in native pixels, without a per-view translation.
    for (const [x, y, d] of [
      [1721, 1591, 8],
      [1458, 1790, 9],
      [1740, 1635, 14],
      [1746, 1692, 12],
      [1544, 1788, 12],
    ]) {
      const distance = Math.min(...pixels.map(([u, v]) => Math.hypot(u - x, v - y)))
      assert.ok(distance < d, 'level ' + i + ' at ' + [x, y] + ', error ' + distance)
    }
  }
})

test('NW · eye and reflection agree with the overhead returns', () => {
  const survey = readFileSync(
    new URL('../research/bridge-survey/northwest/nw.csv', import.meta.url),
    'utf8',
  )
    .trim()
    .split('\n')
    .slice(1)
  assert.equal(survey.length, 184)
  const c = Math.cos(4.62 * rad),
    s = Math.sin(4.62 * rad)
  for (const [i, placement] of sciences.entries()) {
    const g = placement.geometry
    // Only vertices used by this level. The reduced wing has its own sections.
    const p = Array.from(new Set(g.index.array), (j) =>
      new T.Vector3().fromBufferAttribute(g.attributes.position, j).applyMatrix4(placement.matrixWorld),
    )
    const errors = survey
      .map((line) => {
        const [east, north, height] = line.split(',').map(Number)
        const e = east - 649639.58,
          n = north - 6862845.079
        const target = new T.Vector3(c * e - s * n, height - 35.02, -s * e - c * n)
        let best = Infinity
        for (const v of p) best = Math.min(best, v.distanceToSquared(target))
        return Math.sqrt(best)
      })
      .sort((a, b) => a - b)
    assert.ok(
      errors[92] < (i ? 0.137 : 0.097) && errors[165] < (i ? 0.295 : 0.236),
      'level ' + i + ' NW survey',
    )
  }
})

for (const [id, field, scan, w, h] of [
  ['ne', 'northeast', '751', 8470, 6167],
  ['se', 'southeast', 'A73764X', 2560, 1899],
]) {
  test(field + ' · historical projection, seat, and survey in both render passes', () => {
    const c = Math.cos(4.62 * rad),
      s = Math.sin(4.62 * rad)
    const points = readFileSync(
      new URL('../research/bridge-survey/east/' + id + '-high.csv', import.meta.url),
      'utf8',
    )
      .trim()
      .split('\n')
      .slice(1)
      .map((row) => {
        const [e, n, height] = row.split(',').map(Number)
        const x = e - 649639.58,
          z = n - 6862845.079
        return new T.Vector3(c * x - s * z, height - 35.02, -s * x - c * z)
      })
    const north = id === 'ne'
    assert.equal(points.length, north ? 243 : 259)
    const camera = plate(scan)
    const tower = pairs[pylons.findIndex((p) => p.x > 0 && p.z < 0 === north)]
    const { main, reduced } = gilding[field]
    for (const [level, g] of [main, reduced].entries()) {
      assert.equal(g.attributes.position, main.attributes.position)
      assert.equal(g.attributes.normal, main.attributes.normal)
      assert.ok(g.index.count / 3 <= (level ? 8200 : 43000))
      const objects = scene.children.filter((o) => o.geometry === g)
      assert.equal(objects.length, 1)
      const [obj] = objects
      assert.equal(obj.layers.isEnabled(closeCity), !level)
      assert.equal(obj.layers.isEnabled(reflectedCity), Boolean(level))
      assert.equal(obj.castShadow, !level)
      assert.ok(obj.receiveShadow)
      const mesh = tower[level]
      const cast = new T.Raycaster()
      cast.layers.set(level ? reflectedCity : closeCity)
      const positions = Array.from(new Set(g.index.array), (i) =>
        new T.Vector3().fromBufferAttribute(g.attributes.position, i).applyMatrix4(obj.matrixWorld),
      )
      const feet = positions.filter((p) => p.y === obj.position.y)
      assert.ok(positions.every((p) => Number.isFinite(p.x + p.y + p.z) && p.y >= obj.position.y))
      assert.ok(feet.length >= 4, 'Missing foot of ' + field)
      for (const p of feet) {
        cast.set(p.clone().setY(p.y + 0.005), new T.Vector3(0, -1, 0))
        const hit = cast.intersectObject(mesh)[0]
        assert.ok(hit && p.distanceTo(hit.point) < 0.00015, 'Unseated ' + field + ' at ' + p.toArray())
      }
      const errors = points
        .map((sample) => {
          let best = Infinity
          for (const p of positions) best = Math.min(best, sample.distanceToSquared(p))
          return Math.sqrt(best)
        })
        .sort((a, b) => a - b)
      const pixels = positions.map((p) => {
        const q = p.clone().project(camera)
        return [((1 + q.x) * w) / 2, ((1 - q.y) * h) / 2]
      })
      // A sparse overhead sample can miss the openwork entirely. Evaluate
      // it in metres in addition to checking the two photographic silhouettes.
      const median = errors[Math.floor(errors.length * 0.5)]
      const upper = errors[Math.floor(errors.length * 0.9)]
      const [m, u] = north ? (level ? [0.12, 0.24] : [0.09, 0.19]) : level ? [0.14, 0.26] : [0.1, 0.22]
      assert.ok(median < m && upper < u, field + ' survey ' + level + ' median/p90 ' + [median, upper])
      // Original native pixels. Include Rol's partial obstruction only in
      // the full scene comparison, leaving the two wing tips and ears here.
      const marks = north
        ? [
            [4017, 1719, 41],
            [4289, 1817, 38],
            [4163, 1729, 34],
          ]
        : [
            [1726, 518, 7],
            [1760, 497, 8],
            [1804, 518, 9],
            [1820, 553, 11],
          ]
      for (const [x, y, tolerance] of marks) {
        let closest = Infinity
        for (const [u, v] of pixels) closest = Math.min(closest, Math.hypot(u - x, v - y))
        assert.ok(
          closest < tolerance,
          scan + ' level ' + level + ' at ' + [x, y] + ' misses by ' + closest,
        )
      }
    }
  })
}

test('Coursed pylon · scrolls, pendants, oak frieze and 25 dentils on each face in both levels', () => {
  for (const object of pairs[0]) {
    const bvh = new MeshBVH(object.geometry, { indirect: true })
    for (let face = 0; face < 4; face++) {
      const rotation = new T.Matrix4().makeRotationY((face * Math.PI) / 2)
      function hit(x, y) {
        const ray = new T.Ray(new T.Vector3(x, y, 4), new T.Vector3(0, 0, -1))
        const first = bvh.raycastFirst(ray.applyMatrix4(rotation))
        assert.ok(first, 'Missing stone at ' + [face, x, y])
        return 4 - first.distance
      }
      for (const side of [-1, 1])
        for (const dir of [-1, 1]) {
          const capital = 1.35 * side + 0.482 * dir
          assert.ok(hit(capital, 14.974) > 2.02)
          // The hanging cluster is offset relative to the volute and projects
          // well beyond the cylindrical surface at this height.
          assert.ok(hit(1.35 * side + 0.238 * dir, 14.387) > 1.91)
          assert.ok(hit(1.35 * side + 0.238 * dir, 14.17) < 1.872)
          if (object === pairs[0][0]) {
            // The three visible skirts of each pendant return to a
            // neck. Their individual leaves are below mirror resolution.
            const u = 1.35 * side + 0.238 * dir
            for (const y of [14.417, 14.596, 14.769]) {
              const neck = hit(u, y)
              assert.ok(hit(u, y - 0.056) > neck + 0.02)
              assert.ok(hit(u, y + 0.063) > neck + 0.01)
            }
          }
        }
      for (let i = -12; i <= 12; i++) {
        assert.ok(hit(i * 0.194, 16.726) > 2.47)
        if (i < 12) assert.ok(hit((i + 0.5) * 0.194, 16.726) < 2.4)
      }
      // Cast from below into the separate soffits over the dentils
      // and under the coping. Keep the underside visible at the mitre.
      for (const [r, y] of [
        [2.652, 16.918],
        [2.987, 17.38],
      ]) {
        for (const x of [-r + 0.002, 0, r - 0.002]) {
          const ray = new T.Ray(new T.Vector3(x, 16.71, r), new T.Vector3(0, 1, 0))
          const underside = bvh.raycastFirst(ray.applyMatrix4(rotation))
          assert.ok(
            underside && Math.abs(underside.point.y - y) < 0.004 && underside.face.normal.y < -0.99,
          )
        }
      }
      let carved = 0
      for (let i = -20; i <= 20; i++)
        for (let j = -2; j <= 2; j++) {
          if (hit(i * 0.097, 16.194 + j * 0.084) > 2.21) carved++
        }
      assert.ok(carved > 32, 'Missing upper relief, samples ' + carved)
    }
  }
})

test('Eye and reflection at 47 m · the frieze and hanging corners keep their silhouette', () => {
  const levels = pairs[0].map((object) => new MeshBVH(object.geometry, { indirect: true }))
  for (const [yaw, y] of [
    [0, 1.72],
    [24, 1.72],
    [45, 1.72],
    [36, 19],
  ]) {
    // Same image rays for both meshes. Two-pixel pitch around the crown at
    // a 960 px focal length. Include the outward view from above.
    const eye = new T.Vector3(0, y, Math.sqrt(47 ** 2 - y * y)).applyAxisAngle(
      new T.Vector3(0, 1, 0),
      yaw * rad,
    )
    const projection = new T.Matrix4().lookAt(eye, new T.Vector3(0, 15.8, 0), new T.Vector3(0, 1, 0))
    let area = 0,
      exchanged = 0
    const drift = []
    const ray = new T.Ray(eye)
    for (let j = -34; j <= 34; j += 2)
      for (let i = -94; i <= 94; i += 2) {
        ray.direction.set(i + 0.5, j + 0.5, -960).transformDirection(projection)
        const a = levels[0].raycastFirst(ray),
          b = levels[1].raycastFirst(ray)
        if (a || b) area++
        if (a && b) drift.push(Math.abs(a.distance - b.distance))
        else if (a || b) exchanged++
      }
    drift.sort((a, b) => a - b)
    assert.ok(area > 1500 && exchanged / area < 0.004, 'sky/stone exchange at ' + [yaw, y])
    assert.ok(drift[Math.floor(0.95 * drift.length)] < 0.1, 'depth jump at ' + [yaw, y])
  }
})
