import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { matches } from '../src/matches.ts'
import { walkable, deck, groundHeight, rad, portals, pylons, inside } from '../src/model.ts'
import { inscription, delzaMark } from '../src/lettering.ts'
import { carving } from '../src/carving.ts'
import { delzaWindow } from '../src/delza.ts'
import { drapery, delzaFrame } from '../src/drapery.ts'

// Landmarks read from uncropped A47195 at 1135 × 1530 and the landscape
// scans at 1180 × 876. Unit of residual is percent of the full image width.
import survey from './survey.json' with { type: 'json' }
const landmarks = {
  ...survey,
  A47195: [
    1135,
    1530,
    [
      [8.415, -25.925, 0.23, 194, 1238],
      [8.415, -22.325, 0.23, 952, 1238],
      [8.415, -24.125, 0.87, 568, 1106],
      [8.415, -24.125, 2.32, 565, 778],
      [8.442, -24.125, 3.49, 568, 542],
      [8.497, -25.502, 4.071, 280, 428],
      [8.497, -22.748, 4.071, 854, 419],
    ],
  ],
  A45530: [
    1180,
    876,
    [
      [8.5, -6.75, 0.174, 320, 789],
      [14, -6.75, 0.174, 701, 806],
      [8.5, -6.75, 5.112, 324, 422],
      [14, -6.75, 5.112, 701, 400],
      [11.25, -6.961, 2.978, 506, 579],
      [14.5, -9.75, 9.045, 768, 150],
      [14.5, -21.25, 9.045, 896, 368],
    ],
  ],
  A47154: [
    1180,
    876,
    [
      [-8.5, 6.75, 0.174, 889, 708],
      [-8.5, 6.75, 5.112, 884, 318],
      [-9.78, 6.75, 0.21, 953, 702],
      [-12.72, 6.75, 0.21, 1110, 700],
      [-11.25, 6.771, 3.129, 1032, 487],
      [-8, 9.75, 9.045, 735, 70],
      [-8, 21.25, 9.045, 460, 282],
    ],
  ],
}
function plateCamera(m) {
  const camera = new T.PerspectiveCamera(m.fov, m.aspect, 0.12, 2500)
  camera.position.set(m.x, groundHeight(m.x, m.z) + m.eye, m.z)
  camera.rotation.set(m.pitch * rad, -m.yaw * rad, 0, 'YXZ')
  camera.projectionMatrix.elements[9] = 2 * m.shift
  camera.updateMatrixWorld()
  return camera
}
for (const m of matches)
  test(m.id + ' · registered camera and free walking start', () => {
    assert.ok(walkable(m.x, m.z))
    const [width, height, points] = landmarks[m.id]
    const camera = plateCamera(m)
    const errors = points.map(([x, z, h, u, v]) => {
      const p = new T.Vector3(x, h + deck(x, z), z).project(camera)
      return (Math.hypot((width * (p.x + 1)) / 2 - u, (height * (1 - p.y)) / 2 - v) / width) * 100
    })
    const rms = Math.sqrt(errors.reduce((s, e) => s + e * e, 0) / points.length)
    console.log(m.id, 'RMS', rms.toFixed(2) + '%', 'max', Math.max(...errors).toFixed(2) + '%')
    assert.ok(rms < 2 && Math.max(...errors) < 3.5, errors.join(','))
  })
test('Primary lettering and relief have physical depth', () => {
  const { bars, rim, wires } = delzaMark()
  assert.equal(wires.length, 10)
  for (const g of [
    inscription('L ACROPOLE'),
    inscription('LINA MOUTON', true),
    bars,
    rim,
    ...wires,
    carving(),
  ]) {
    g.computeBoundingBox()
    const box = g.boundingBox
    assert.ok(box.max.z - box.min.z > 0.008)
    assert.ok(g.attributes.normal.array.every(Number.isFinite))
  }
})

test('A45530 · both hanging loops and the flared tips register with the original scan', () => {
  const camera = plateCamera(matches.find((m) => m.id === 'A45530'))
  const mesh = drapery()
  const positions = mesh.getAttribute('position')
  const origin = new T.Vector3(11.25, deck(0, -6.75) + delzaFrame.mount, delzaFrame.z)
  const points = Array.from({ length: positions.count }, (_, i) => {
    const p = new T.Vector3().fromBufferAttribute(positions, i).add(origin).project(camera)
    return [(p.x + 1) * 1280, (1 - p.y) * 950]
  })
  // Lower silhouettes marked by hand on the 2560 × 1900 plate. Use a
  // narrow vertical strip to allow for grain and discrete mesh sampling.
  for (const [u, v] of [
    [897, 1271],
    [932, 1191],
    [965, 1212],
    [1008, 1186],
    [1188, 1185],
    [1225, 1208],
    [1264, 1185],
    [1296, 1268],
  ]) {
    const edge = Math.max(...points.filter(([x]) => Math.abs(x - u) < 2).map(([, y]) => y))
    assert.ok(Math.abs(edge - v) < 5, 'lower edge at ' + u + ' projected to ' + edge + ' expected ' + v)
  }
  // A cylindrical rod can match the tip position and still fail this test.
  for (const centre of [898, 1297]) {
    function span(row) {
      const xs = points
        .filter(([x, y]) => Math.abs(x - centre) < 17 && Math.abs(y - row) < 2)
        .map(([x]) => x)
      assert.ok(xs.length > 0)
      return Math.max(...xs) - Math.min(...xs)
    }
    const neck = span(1169),
      skirt = span(1252)
    assert.ok(neck > 4 && skirt > neck * 1.55 && skirt < 21)
  }
  assert.ok(mesh.attributes.normal.array.every(Number.isFinite))
  assert.ok(mesh.index.count / 3 < 60000)
})

test('A45530 · door, seams and bow project onto the lower window of the full scan', () => {
  const camera = plateCamera(matches.find((m) => m.id === 'A45530'))
  const origin = new T.Vector3(11.25, deck(0, -6.75), delzaFrame.z)
  const parts = {}
  delzaWindow(
    (geo, mat, tint, x, y, z, w, h, d, rx = 0, rz = 0, ry = 0) => {
      if (!geo.name) return
      const transform = new T.Object3D()
      transform.position.set(x, y, z)
      transform.scale.set(w, h, d)
      transform.rotation.set(rx, ry, rz)
      transform.updateMatrix()
      const { position, normal } = geo.clone().applyMatrix4(transform.matrix).attributes
      assert.ok(normal.array.every(Number.isFinite))
      const vertices = Array.from({ length: position.count }, (_, i) =>
        new T.Vector3().fromBufferAttribute(position, i),
      )
      const scan = vertices.map((v) => {
        const p = v.clone().add(origin).project(camera)
        return [1280 * (1 + p.x), 950 * (1 - p.y)]
      })
      parts[geo.name] ??= []
      parts[geo.name].push({ vertices, normal, scan })
    },
    { glass: { delza: {} } },
  )
  const errors = []
  function near(points, u, v) {
    const distance = Math.min(...points.map(([x, y]) => Math.hypot(x - u, y - v)))
    errors.push(distance)
    assert.ok(distance < 4, `(${u}, ${v}) missed by ${distance.toFixed(1)} px`)
  }
  const [handle] = parts['door pull']
  near(handle.scan, 914, 1587)
  near(handle.scan, 972, 1480)
  assert.ok(
    Math.max(...handle.vertices.map((p) => p.z)) - Math.min(...handle.vertices.map((p) => p.z)) > 0.06,
  )
  const scrolls = parts['door scroll']
  assert.equal(scrolls.length, 8)
  for (const [i, scroll] of scrolls.entries()) {
    const centre = scroll.scan.reduce(
      ([a, b], [x, y]) => [a + x / scroll.scan.length, b + y / scroll.scan.length],
      [0, 0],
    )
    near([centre], i < 4 ? 904 : 977, [1669, 1579, 1484, 1391][i % 4])
  }
  // Each seam has an outermost point where the vertical piping turns
  // into the two hems. Check both levels so a flat rectangle would fail.
  const [panels] = parts.scallops
  const seams = [983, 1003, 1021, 1045, 1073, 1123, 1174, 1213, 1252, 1288, 1321]
  for (const [i, u] of seams.entries()) {
    near(panels.scan, u, 1582 + i)
    near(panels.scan, u, 1626 + i)
  }
  const [pane] = parts['bow window']
  assert.ok(
    Math.max(...pane.vertices.map((p) => p.z)) - Math.min(...pane.vertices.map((p) => p.z)) > 0.3,
  )
  assert.ok(pane.normal.getX(0) < -0.35 && pane.normal.getZ(0) > 0.75)
  assert.ok(pane.normal.getZ(Math.floor(pane.normal.count / 4)) > 0.99)
  console.log('A45530 window', errors.length, 'samples, maximum', Math.max(...errors).toFixed(2), 'px')
})

test('Southern portal spans the measured cornice, soffit and spring widths on both scans', () => {
  // Compare widths independently of absolute position. The Léon scan
  // shows drift along the gallery. See research/portal-study.md.
  const { center, half, flat, high, crown } = portals.south
  for (const [id, width, tips, soffit, spring] of [
    ['A73764X', 2560, 1578 - 1457, 1567 - 1474, 1616 - 1423],
    ['751', 8470, 7314 - 6607, 7256 - 6707, 7635 - 6465],
  ]) {
    const camera = plateCamera(matches.find((m) => m.id === id))
    for (const [x, h, radius, measured] of [
      [-14.138, high + 1.555 + 0.255 + 0.15, crown, tips],
      [-14, high, flat, soffit],
      [-14, 5.112, half, spring],
    ]) {
      const u = (z) => new T.Vector3(x, deck(x, center) + h, z).project(camera).x
      const span = (width * (u(center + radius) - u(center - radius))) / 2
      assert.ok(
        Math.abs(span / measured - 1) < 0.06,
        id + ' projected ' + span.toFixed(1) + ' expected ' + measured,
      )
    }
  }
})

test('Pylon centres agree with the plate controls and the near shaft clears the 751 spring', () => {
  assert.equal(pylons.length, 4)
  for (const [x, z] of [...survey['751'][2], ...survey.A73764X[2]]) {
    if (Math.abs(x) > 23) assert.ok(pylons.some((p) => p.x === x && p.z === z))
  }
  const camera = plateCamera(matches.find((m) => m.id === '751'))
  const sw = pylons.find((p) => p.x < 0 && p.z > 0)
  const frame = new T.Matrix4().makeRotationY(-sw.rot * rad).setPosition(sw.x, 0, sw.z)
  const { center, half } = portals.south
  const spring = new T.Vector3(-14, deck(0, center) + 5.112, center + half).project(camera)
  const shaftRadius = sw.w * 2.32 / 5.7
  for (const x of [-shaftRadius, shaftRadius])
    for (const z of [-shaftRadius, shaftRadius]) {
      const shaft = new T.Vector3(x, 5, z).applyMatrix4(frame).project(camera)
      assert.ok(shaft.x > spring.x, 'near pylon hides the spring')
    }
  for (const p of pylons) {
    assert.ok(!walkable(p.x, p.z))
    const corner = new T.Vector3(p.w / 2 - .01, 0, p.d / 2 - .01).applyAxisAngle(new T.Vector3(0, 1, 0), -p.rot * rad)
    assert.ok(inside(p, p.x + corner.x, p.z + corner.z, 0))
    assert.ok(!walkable(p.x + corner.x, p.z + corner.z))
  }
})
