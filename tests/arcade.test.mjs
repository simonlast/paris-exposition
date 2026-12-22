import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { carving } from '../src/carving.ts'
import { pierLamp, cap, crest, lampStations, arcProfile, archRelief } from '../src/galleryOrnament.ts'
import { lens } from './galleryRoof.mjs'
import {
  centralAt,
  eastCentral,
  galleryAt,
  portals,
  westAxis,
  deck,
  groundHeight,
  rad,
} from '../src/model.ts'
import { matches } from '../src/matches.ts'

const opening = portals.central
const profile = arcProfile(opening, -0.215)
const eastProfile = arcProfile(eastCentral, -0.215)
test('Curved pier courses turn all four corners form a closed shell', () => {
  for (const g of [cap, crest]) {
    const index = g.index.array,
      p = g.attributes.position,
      edges = new Map()
    const point = (i) => new T.Vector3().fromBufferAttribute(p, i)
    let volume = 0
    for (let i = 0; i < index.length; i += 3) {
      const a = point(index[i]),
        b = point(index[i + 1]),
        c = point(index[i + 2])
      volume += a.dot(new T.Vector3().crossVectors(b, c)) / 6
      for (const [u, v] of [
        [a, b],
        [b, c],
        [c, a],
      ]) {
        const x = u.toArray().join(),
          y = v.toArray().join()
        const key = x < y ? [x, y].join('|') : [y, x].join('|')
        edges.set(key, (edges.get(key) ?? 0) + (x < y ? 1 : -1))
      }
    }
    assert.ok(volume > 0)
    for (const [key, count] of edges) assert.equal(count, 0, key)
  }
})

test('A47154 · two full repeats on the vertical shoulder and a continuous metric chart', () => {
  const g = archRelief(opening, profile, 0),
    { position, normal, uv } = g.attributes
  let low = Infinity,
    high = -Infinity
  for (let i = 0; i < position.count; i++) {
    const depth = position.getZ(i)
    low = Math.min(low, depth)
    high = Math.max(high, depth)
    assert.equal(position.getX(i), uv.getX(i))
    assert.equal(position.getY(i), uv.getY(i))
    assert.ok(normal.getZ(i) > 0)
  }
  assert.ok(low >= 0 && high - low > 0.028 && high < 0.065)
  const m = new T.Mesh(g)
  const height = (x, y) =>
    1 - new T.Raycaster(new T.Vector3(x, y, 1), new T.Vector3(0, 0, -1)).intersectObject(m)[0].distance
  let error = 0
  for (let j = 0; j < 8; j++) {
    const x = -8.9 + j * 0.097,
      y = 4.41 + ((j * 3) % 8) * 0.083
    const h = height(x, y)
    error += Math.abs(h - height(x + 0.96, y)) + Math.abs(h - height(x, y + 0.98))
  }
  assert.ok(error / 16 < 0.005, error / 16)
})

test('Lamp pitch follows the curved cornice across every passage', () => {
  for (const p of [...Object.values(portals), eastCentral]) {
    const lamps = [...lampStations(arcProfile(p, -0.215))]
    for (let i = 1; i < lamps.length; i++) {
      const a = lamps[i - 1],
        b = lamps[i]
      const pitch = Math.hypot(b.x - a.x, b.y - a.y)
      // A straight-line chord spanning a corner can be shorter than the developed pitch.
      assert.ok(pitch > 0.145 && pitch < 0.205, pitch)
    }
  }
})
// Independent samples on the two 2560 × 1900 scans. The gallery is viewed
// obliquely, so check the line, not correspondence to a particular bulb.
for (const [name, x, marks] of [
  [
    'A47154',
    -8.366,
    [
      [1661, 561],
      [1702, 540],
      [1761, 496],
      [1817, 441],
      [1869, 368],
      [1922, 284],
      [1969, 186],
    ],
  ],
  [
    'A45530',
    14.134,
    [
      [1663, 733],
      [1645, 713],
      [1616, 668],
      [1588, 607],
      [1562, 535],
      [1535, 441],
      [1511, 335],
    ],
  ],
]) {
  test(name + ' · light line follows the shoulder of the portal', () => {
    const m = matches.find((q) => q.id === name)
    const eye = new T.PerspectiveCamera(m.fov, m.aspect, 0.12, 2500)
    eye.position.set(m.x, groundHeight(m.x, m.z) + m.eye, m.z)
    eye.rotation.set(m.pitch * rad, -m.yaw * rad, (m.roll ?? 0) * rad, 'YXZ')
    eye.projectionMatrix.elements[9] = 2 * m.shift
    eye.updateMatrixWorld()
    const { axis } = centralAt(x)
    const points = Array.from(lampStations(x < 0 ? profile : eastProfile), (l) => {
      const p = new T.Vector3(x, deck(0, axis) + l.y, axis - l.x).project(eye)
      return [(p.x + 1) * 1280, (1 - p.y) * 950]
    })
    const e = marks.map(([u, v]) => Math.min(...points.map(([a, b]) => Math.hypot(u - a, v - b))))
    const rms = Math.sqrt(e.reduce((s, x) => s + x * x, 0) / e.length)
    // These are regression limits on the current fit, not survey precision.
    assert.ok(rms < (name === 'A47154' ? 35 : 22) && Math.max(...e) < 53, name + ' ' + rms)
  })
}

test('Opposite sides of the repeating plaster mould meet in depth and occlusion', () => {
  const g = carving('repeat')
  const { widthSegments: w, heightSegments: h } = g.parameters
  const { position, color } = g.attributes
  const check = (i, j) => {
    assert.equal(position.getZ(i), position.getZ(j))
    assert.equal(color.getX(i), color.getX(j))
  }
  for (let i = 0; i <= w; i++) check(i, h * (w + 1) + i)
  for (let j = 0; j <= h; j++) check(j * (w + 1), j * (w + 1) + w)
})
test('Portal cheek carries the same physical leaf and slope into the next repeat', () => {
  for (const side of [0, 6]) {
    const g = archRelief(opening, profile, side)
    const { position, normal } = g.attributes
    const { widthSegments: w, heightSegments: h } = g.parameters
    const nx = Math.round((w * 0.96) / 2.34)
    const ny = Math.round(0.98 / (position.getY((h - 1) * (w + 1)) - position.getY(h * (w + 1))))
    let slope = 0,
      pairs = 0
    // Stay clear of the smooth margin beside the opening.
    const a = new T.Vector3(),
      b = new T.Vector3()
    for (let y = 4; y < ny - 7; y++)
      for (let x = 12; x < w - nx - 12; x++) {
        const i = (h - y) * (w + 1) + x
        a.fromBufferAttribute(normal, i)
        slope = Math.max(slope, Math.hypot(a.x, a.y))
        for (const k of [i + nx, i - ny * (w + 1)]) {
          assert.ok(Math.abs(position.getZ(k) - position.getZ(i)) < 0.00001)
          assert.ok(a.distanceTo(b.fromBufferAttribute(normal, k)) < 0.01)
          pairs++
        }
      }
    assert.ok(pairs > 500 && slope > 0.6)
  }
})

test('A45530 and A47154 · pier lamp stems are inside their hoods and meet the glass', () => {
  const metal = new T.MeshBasicMaterial({ side: T.DoubleSide })
  const rod = new T.CylinderGeometry(1, 1, 1, 7, 1, true)
  const globe = new T.SphereGeometry(1, 8, 6)
  for (const side of [-1, 1]) {
    for (const neck of [0, 0.314]) {
      const parts = []
      function put(g, mat, c, x, y, z, w, h, d, rx = 0, rz = 0, ry = 0) {
        const m = new T.Mesh(g, metal)
        m.position.set(x, y, z)
        m.rotation.set(rx, ry, rz)
        m.scale.set(w, h, d)
        m.updateMatrixWorld()
        parts.push(m)
      }
      pierLamp(put, {}, new T.BoxGeometry(), rod, globe, side, neck)
      const [base, shell, cheek, stem, bulb] = parts
      const ray = new T.Raycaster(new T.Vector3(), new T.Vector3(0, 1, 0))
      // The open stem must enter the underside but cannot break through
      // the curved top. Sample every generator around both ends.
      const pos = stem.geometry.attributes.position
      for (let i = 0; i < pos.count; i++) {
        const v = stem.localToWorld(new T.Vector3().fromBufferAttribute(pos, i))
        if (pos.getY(i) < 0) {
          assert.ok(v.distanceTo(bulb.position) < bulb.scale.x)
          continue
        }
        ray.ray.origin.copy(v)
        assert.equal(ray.intersectObject(shell).length, 1, 'mount outside shell')
      }
      assert.ok(new T.Box3().setFromObject(base).intersectsBox(new T.Box3().setFromObject(cheek)))
      const opening = new T.Box3().setFromObject(cheek)
      assert.ok(opening.distanceToPoint(bulb.position) > bulb.scale.x)
      // Clearance to the tilted bracket in its own axes, and to the
      // 127 × 149 mm vertical blade that runs up the ordinary piers.
      const point = base.worldToLocal(bulb.position.clone())
      const offset = point.clone().clampScalar(-0.5, 0.5).sub(point).multiply(base.scale)
      const blade = Math.hypot(
        Math.max(0, side * bulb.position.x - 0.7685),
        Math.max(0, bulb.position.z - 0.6425),
      )
      assert.ok(Math.min(offset.length(), blade) > bulb.scale.x + 0.001)
      // From the two archival stations the centre of the recessed bead
      // should remain visible below the cheek, even with a closed end.
      const east = side < 0
      if (east === (neck === 0)) {
        const x = east ? 14 : -8.5
        const z = side * galleryAt(side, x).piers[0]
        const y = deck(0, z)
        const camera = lens(east ? 'A45530' : 'A47154')
        const eye = camera.position
        const scale = east ? 1 : (9.95 - y) / 9.04
        const start = new T.Vector3(z - eye.z, (eye.y - y) / scale, eye.x - x)
        ray.set(start, bulb.position.clone().sub(start).normalize())
        assert.equal(ray.intersectObjects(parts)[0].object, bulb)

        // Across the tall, dark cheek and the bright lip. Measure
        // width independently of the absolute aiming residual.
        const span = new T.Box2()
        const vertices = shell.geometry.attributes.position
        for (let i = 0; i < vertices.count; i++) {
          const p = shell.localToWorld(new T.Vector3().fromBufferAttribute(vertices, i))
          p.set(x + p.z, y + scale * p.y, z - p.x).project(camera)
          span.expandByPoint(new T.Vector2(1280 * p.x, 950 * p.y))
        }
        const size = span.getSize(new T.Vector2())
        assert.ok(Math.abs(size.x - (east ? 44 : 55)) < 6)
        assert.ok(Math.abs(size.y - 77) < 12)
      }
      ray.ray.origin.copy(bulb.position)
      ray.ray.direction.set(0, -1, 0)
      assert.equal(ray.intersectObjects([shell, cheek, base]).length, 0)
    }
  }
})

// Isolate the drum from its much wider scalloped shoulder. Registration
// uncertainty affects the centre, so measure projected span per exposure.
test('Gallery turrets · sight widths from street and river', () => {
  const profiles = [
    ['A45530', 14, 0, 178],
    ['A45530', 14, 1, 127],
    ['A47154', -8.5, 0, 199],
    ['751', -14, 2, 209],
    ['A73764X', -14, 1, 31],
    ['A73764X', -14, 2, 29],
  ]
  let sum = 0
  const v = new T.Vector3(),
    p = crest.attributes.position
  for (const [id, x, i, width] of profiles) {
    const m = matches.find((a) => a.id === id)
    const c = lens(m)
    const sign = x === 14 ? -1 : 1,
      dir = x === -14 ? -1 : 1
    const z = galleryAt(sign, x).piers[i] * sign
    const y = deck(0, z)
    const h = x === 14 ? (i === 0 ? 1 : (9.5 - y) / 9.04) : ((i === 0 ? 9.95 : 8.31) - y) / 9.04
    const pixels = id === '751' ? 8470 : 2560
    let lo = Infinity,
      hi = -Infinity
    for (let j = 0; j < p.count; j++) {
      if (p.getY(j) < -0.16) continue
      v.set(x + dir * (p.getZ(j) + 0.04), y + h * (8.953 + p.getY(j)), z - dir * p.getX(j)).project(c)
      lo = Math.min(lo, v.x)
      hi = Math.max(hi, v.x)
    }
    const diff = ((hi - lo) * pixels * 0.5) / width - 1
    assert.ok(Math.abs(diff) < 0.155, id + ' turret ' + i)
    sum += diff ** 2
  }
  assert.ok(Math.sqrt(sum / profiles.length) < 0.08)
})
