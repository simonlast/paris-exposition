import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { readFileSync } from 'node:fs'
import { bridgePoint, railOffset, railWalk, surveyPitch } from '../src/archive/surveys/bridgeSurvey.ts'
import { comparisonViews, departure, matches, strolling, walkingAxis } from '../src/archive/matches.ts'
import { standing } from '../src/app/flight.ts'
import { glide, register } from '../src/archive/postcard/register.ts'
import {
  walkable,
  deck,
  eastAxis,
  eastCentral,
  eyeLevel,
  galleryAt,
  groundHeight,
  rad,
  portals,
  pylons,
  inside,
  walkingEye,
} from '../src/world/model.ts'
import { inscription, delzaMark } from '../src/kit/lettering.ts'
import { carving } from '../src/kit/carving.ts'
import { delzaWindow } from '../src/places/bridge/shops/delza.ts'
import { refine } from '../src/renderer/surfaces.ts'
import { acropoleZ, workshop } from '../src/places/bridge/shops/boutiques.ts'
import { drapery, delzaFrame } from '../src/places/bridge/shops/drapery.ts'

// Landmarks read from uncropped A47195 at 1135 × 1530 and the landscape
// scans at 1180 × 876. Unit of residual is percent of the full image width.
import survey from './survey.json' with { type: 'json' }
// Survey heights are absolute. Project the actual deck profile and oblique
// lamp stations against observations, including the held-out shoes and shells.
function riverSurvey(dir, width, height) {
  const rows = (file) =>
    readFileSync(
      new URL('../research/bridge-survey/' + dir + '/' + file + '.csv', import.meta.url),
      'utf8',
    )
      .trim()
      .split(/\r?\n/)
      .slice(1)
      .map((line) => line.split(','))
  const marks = rows('controls').map(([, x, y, z, u, v]) => [+x, +z, +y, +u, +v])
  for (const [index, , u, v, s, t] of rows('lamps')) {
    const b = +index * surveyPitch,
      { x, z } = bridgePoint(-railOffset, b)
    marks.push([x, z, railWalk(b) + 4.05, +u, +v])
    if (s && t) marks.push([x, z, railWalk(b) + (dir === 'rol' ? 1.165 : 0.85), +s, +t])
  }
  return [width, height, marks]
}
const delzaWall = eastAxis - eastCentral.half
const { piers } = galleryAt(-1, 14)
const river = { 751: riverSurvey('rol', 8470, 6167), A73764X: riverSurvey('leon', 2560, 1899) }
const landmarks = {
  ...river,
  ...survey,
  A47195: [
    1135,
    1530,
    [
      [8.415, acropoleZ - 1.8, 0.23, 194, 1238],
      [8.415, acropoleZ + 1.8, 0.23, 952, 1238],
      [8.415, acropoleZ, 0.87, 568, 1106],
      [8.415, acropoleZ, 2.32, 565, 778],
      [8.442, acropoleZ, 3.49, 568, 542],
      [8.497, acropoleZ - 1.377, 4.071, 280, 428],
      [8.497, acropoleZ + 1.377, 4.071, 854, 419],
    ],
  ],
  A45530: [
    1180,
    876,
    [
      [8.5, delzaWall, 0.174, 320, 789],
      [14, delzaWall, 0.174, 701, 806],
      [8.5, delzaWall, 5.112, 324, 422],
      [14, delzaWall, 5.112, 701, 400],
      [11.25, delzaWall - 0.211, 2.978, 506, 579],
      // Centres of the two scalloped crowns, on the axis of each shaft.
      [14.04, -piers[0], 10.37 - deck(0, -piers[0]), 768, 150],
      [14.04, -piers[1], 9.4 - deck(0, -piers[1]), 896, 368],
    ],
  ],
  A47154: [
    1180,
    876,
    [
      [-8.5, 9.02, 0.174, 889, 708],
      [-8.5, 9.02, 5.112, 884, 318],
      [-9.78, 9.02, 0.21, 953, 702],
      [-12.72, 9.02, 0.21, 1110, 700],
      [-11.25, 9.041, 3.129, 1032, 487],
      [-8.46, 12.25, 9.95 - deck(0, 12.25), 735, 70],
      [-8.46, 22.61, 9.2 - deck(0, 22.61), 460, 282],
    ],
  ],
}
function plateCamera(m) {
  const camera = new T.PerspectiveCamera(m.fov, m.aspect, 0.12, 2500)
  camera.position.set(m.x, groundHeight(m.x, m.z) + m.eye, m.z)
  camera.rotation.set(m.pitch * rad, -m.yaw * rad, (m.roll ?? 0) * rad, 'YXZ')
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
      const p = new T.Vector3(x, m.id in river ? h : h + deck(x, z), z).project(camera)
      return (Math.hypot((width * (p.x + 1)) / 2 - u, (height * (1 - p.y)) / 2 - v) / width) * 100
    })
    const rms = Math.sqrt(errors.reduce((s, e) => s + e * e, 0) / points.length)
    console.log(m.id, 'RMS', rms.toFixed(2) + '%', 'max', Math.max(...errors).toFixed(2) + '%')
    const [limit, peak] = m.id in river ? [0.4, 1.2] : [2, 3.5]
    assert.ok(rms < limit && Math.max(...errors) < peak, errors.join(','))
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    const centre = new T.Vector3(0, 0, 0).unproject(camera).sub(camera.position).normalize()
    const { pitch, yaw } = walkingAxis(m)
    const forward = new T.Vector3(0, 0, -1).applyEuler(new T.Euler(pitch * rad, -yaw * rad, 0, 'YXZ'))
    assert.ok(forward.distanceTo(centre) < 1e-10, 'Walk departs from optical centre')
  })
test('Primary lettering and relief have physical depth', () => {
  const { bars, rim, wires } = delzaMark()
  assert.equal(wires.length, 9)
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
  const origin = new T.Vector3(11.25, deck(0, delzaWall) + delzaFrame.mount, delzaFrame.z)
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
  const origin = new T.Vector3(11.25, deck(0, delzaWall), delzaFrame.z)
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

test('DELZA · both glass edges seat in the same upright and never cross', () => {
  const front = new T.MeshBasicMaterial()
  const parts = []
  delzaWindow(
    (g, mat, tint, x, y, z, w, h, d, rx = 0, rz = 0, ry = 0) => {
      if (
        !g.name.endsWith('glass') &&
        g.name !== 'bow window' &&
        !(g instanceof T.BoxGeometry && h >= 2 && x < 0)
      )
        return
      const mesh = new T.Mesh(refine(g, w, h, d), front)
      mesh.name = g.name
      mesh.position.set(x, y, z)
      mesh.rotation.set(rx, ry, rz)
      mesh.scale.set(w, h, d)
      mesh.updateMatrixWorld()
      parts.push(mesh)
    },
    { glass: { delza: {} } },
  )
  const edge = (name, dir) => {
    const mesh = parts.find((p) => p.name === name)
    const pos = mesh.geometry.attributes.position
    const vertices = Array.from({ length: pos.count }, (_, i) =>
      new T.Vector3().fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld),
    )
    return vertices.sort((a, b) => dir * (a.x - b.x))[0].setY(1.5)
  }
  const door = edge('door glass', -1),
    bow = edge('bow window', 1)
  // A plane can project beautifully onto the plate and still cut through its neighbour.
  assert.ok(door.x < bow.x)
  const post = parts.find(
    (p) =>
      !p.name &&
      [door, bow].every((v) =>
        p
          .worldToLocal(v.clone())
          .toArray()
          .every((value) => Math.abs(value) < 0.5),
      ),
  )
  assert.ok(post)
  const centre = door.clone().lerp(bow, 0.5)
  const ray = new T.Raycaster()
  // Travel across the mouth at street height, including grazing angles.
  for (const x of [-4, -2, -0.5, 0, 1, 2, 4]) {
    const eye = new T.Vector3(x, centre.y, 1)
    for (let mm = -45; mm <= 45; mm += 3) {
      const point = centre.clone()
      point.x += mm / 1000
      ray.set(eye, point.sub(eye).normalize())
      assert.ok(ray.intersectObjects(parts).length, 'Open joint at ' + x + ' m, ' + mm + ' mm')
    }
  }
})

import { arcProfile } from '../src/places/bridge/galleryOrnament.ts'

test('Southern portal · both corners of the lip, soffit and spring register in each scan', () => {
  const { center, half, flat, high, crown, spring, westProjection } = portals.south
  const outer = -14 - westProjection
  const lip = arcProfile(portals.south, 0.15).find((p) => p.x === crown)
  const marks = readFileSync(
    new URL('../research/bridge-survey/leon/gallery.csv', import.meta.url),
    'utf8',
  )
    .trim()
    .split(/\r?\n/)
    .map((row) => row.split(','))
  for (const [id, offset, limit] of [
    ['A73764X', 1, 5],
    ['751', 3, 42],
  ]) {
    const [width, height] = river[id]
    const camera = plateCamera(matches.find((m) => m.id === id))
    for (const [name, x, h, radius] of [
      ['tip', outer - 0.138, lip.y, crown],
      ['soffit', outer, high, flat],
      ['spring', outer, spring, half],
    ]) {
      const errors = []
      const u = []
      for (const [side, k] of [
        ['left', -1],
        ['right', 1],
      ]) {
        const point = new T.Vector3(x, deck(0, center) + h, center + k * radius).project(camera)
        const row = marks.find(([feature]) => feature === 'South ' + side + ' ' + name)
        const du = (width * (1 + point.x)) / 2 - Number(row[offset])
        const dv = (height * (1 - point.y)) / 2 - Number(row[offset + 1])
        u.push(Number(row[offset]))
        errors.push(du)
        assert.ok(
          Math.hypot(du, dv) < limit,
          id + ' ' + name + ' ' + side + ' missed by ' + [du, dv] + ' px',
        )
      }
      assert.ok(Math.abs((errors[1] - errors[0]) / (u[1] - u[0])) < 0.05, id + ' ' + name + ' width')
    }
  }
})

test('Pylon axes project onto the photographs and clear the 751 spring', () => {
  assert.equal(pylons.length, 4)
  for (const [id, north, limit] of [
    ['751', true, 21],
    ['A73764X', false, 2],
  ]) {
    const [width, height, marks] = river[id]
    const camera = plateCamera(matches.find((m) => m.id === id))
    for (const p of pylons.filter((p) => p.z < 0 === north)) {
      // NE has only the outline of the wing as a survey control. Check
      // the axis at that height, independently of the provisional figure.
      const h = north && p.x > 0 ? 23.5 : 17.55
      const mark = marks.find(
        ([x, z, y]) => Math.abs(x - p.x) < 0.01 && Math.abs(z - p.z) < 0.01 && y === h,
      )
      assert.ok(mark, 'missing measured axis for ' + id)
      const q = new T.Vector3(p.x, h, p.z).project(camera)
      assert.ok(
        Math.hypot((width * (q.x + 1)) / 2 - mark[3], (height * (1 - q.y)) / 2 - mark[4]) < limit,
      )
    }
  }
  const camera = plateCamera(matches.find((m) => m.id === '751'))
  const sw = pylons.find((p) => p.x < 0 && p.z > 0)
  const frame = new T.Matrix4().makeRotationY(-sw.rot * rad).setPosition(sw.x, 0, sw.z)
  const { center, half, westProjection, spring } = portals.south
  const end = new T.Vector3(-14 - westProjection, deck(0, center) + spring, center + half).project(
    camera,
  )
  for (const x of [-sw.w / 2, sw.w / 2])
    for (const z of [-sw.d / 2, sw.d / 2]) {
      const plinth = new T.Vector3(x, 4.42, z).applyMatrix4(frame).project(camera)
      assert.ok(plinth.x > end.x, 'near pylon hides the spring')
    }
  for (const p of pylons) {
    assert.ok(!walkable(p.x, p.z))
    const corner = new T.Vector3(p.w / 2 - 0.01, 0, p.d / 2 - 0.01).applyAxisAngle(
      new T.Vector3(0, 1, 0),
      -p.rot * rad,
    )
    assert.ok(inside(p, p.x + corner.x, p.z + corner.z, 0))
    assert.ok(!walkable(p.x + corner.x, p.z + corner.z))
  }
})

test('A45530 · keyed DELZA strokes share the enamel plane and close the five slots', () => {
  const m = { enamel: 'enamel', gold: 'gold', inlay: 'inlay', glass: { transom: {}, delza: {} } }
  const parts = []
  workshop((g, mat, tint, x, y, z, w, h, d, rx = 0, rz = 0, ry = 0) => {
    if (!mat || y < 2.55 || ![m.enamel, m.gold, m.inlay].includes(mat)) return
    const p = new T.Mesh(g)
    p.name = mat
    p.position.set(x, y, z)
    p.scale.set(w, h, d)
    p.rotation.set(rx, ry, rz)
    p.updateMatrixWorld()
    parts.push(p)
  }, m).endShop(true)
  const enamel = parts.find((p) => p.name === m.enamel)
  const bounds = (p) => new T.Box3().setFromObject(p)
  const level = bounds(enamel).max.z
  const backing = parts.find((p) => p.geometry.type === 'LatheGeometry')
  const letters = parts.filter((p) => p.geometry.type === 'ExtrudeGeometry')
  assert.equal(letters.length, 2)
  const probe = new T.Raycaster(
    new T.Vector3(0, enamel.position.y, level + 0.03),
    new T.Vector3(0, 0, -1),
  )
  const rear = probe.intersectObject(backing)[0].point.z
  for (const p of letters) {
    const box = bounds(p)
    assert.ok(Math.abs(box.min.z - rear) < 1e-4, 'insert seated on metal back')
    assert.ok(Math.abs(box.max.z - level) < 0.001, 'bar and surround level with enamel')
  }
  const filigree = parts.filter((p) => ['TubeGeometry', 'SphereGeometry'].includes(p.geometry.type))
  assert.equal(filigree.length, 15)
  for (const p of filigree) {
    const box = bounds(p)
    assert.ok(
      box.min.z < level && box.min.z > rear && box.max.z > level && box.max.z <= level + 0.003,
      'set wire or terminal',
    )
  }

  // Native dark stroke centres on the June plate. The probe uses the
  // shifted optical axis and the real common mounting transform.
  const camera = plateCamera(matches.find((m) => m.id === 'A45530'))
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  const origin = new T.Vector3(11.25, deck(0, delzaWall), delzaFrame.z)
  for (const [y, row] of [
    [1261, [1007, 1059, 1091, 1124, 1171]],
    [1287, [1007, 1058, 1090, 1116, 1181]],
  ]) {
    for (const x of row) {
      probe.setFromCamera({ x: x / 1280 - 1, y: 1 - y / 950 }, camera)
      probe.ray.origin.sub(origin)
      assert.equal(probe.intersectObject(enamel).length, 0, 'no enamel across insert ' + x)
      assert.equal(probe.intersectObjects(parts)[0]?.object.name, m.inlay, 'dark core at ' + [x, y])
    }
  }
})

test('The way from every photograph into the walk is smooth, and ends where walking begins', () => {
  // The points of the window as they move from one picture to the next, on a wide screen and a tall one.
  for (const [w, h] of [
    [1440, 900],
    [390, 844],
  ]) {
    const usual = w < h ? 70 : 55
    const eye = (v, p) => {
      const camera = new T.PerspectiveCamera(p.fov, w / h, 0.1, 1000)
      camera.projectionMatrix.elements[9] = p.rise
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
      camera.position.set(v.x, eyeLevel({ ...v, y: p.y }), v.z)
      camera.rotation.set(p.pitch * rad, -p.yaw * rad, p.roll * rad, 'YXZ')
      camera.updateMatrixWorld()
      return camera
    }
    // How far any of nine points, 4 m away, moves between two of them, in pixels.
    const apart = (a, b) => {
      let most = 0
      for (const x of [-0.8, 0, 0.8])
        for (const y of [-0.8, 0, 0.8]) {
          const p = new T.Vector3(x, y, 0.5).unproject(a).sub(a.position).setLength(4)
          p.add(a.position).project(b)
          most = Math.max(most, Math.hypot(((p.x - x) * w) / 2, ((p.y - y) * h) / 2))
        }
      return most
    }
    for (const m of comparisonViews) {
      const { view } = departure(m, 1)
      const high = Math.min(h - 180, (w - 60) / m.aspect)
      const from = { ...register(m, (h - high) / 2, high, h), yaw: m.yaw, pitch: m.pitch, y: view.y }
      const { fov, yaw, pitch, y } = strolling(m, usual, standing)
      const to = { fov, yaw, pitch, y, rise: 0, roll: 0 }
      let last = eye(view, from),
        before = 0
      const turns = 108
      for (let i = 1; i <= turns; i++) {
        const next = eye(view, glide(from, to, i / turns)),
          step = apart(last, next)
        assert.ok(step < w / 50, `${m.id} leaps ${step.toFixed(1)} px at ${i} of ${turns}`)
        assert.ok(Math.abs(step - before) < 1.5, `${m.id} jerks at ${i}: ${before} then ${step}`)
        last = next
        before = step
      }
      assert.ok(before < 0.5, `${m.id} still moves ${before} px at its end`)
      // The walk that takes over sees exactly the same.
      const walk = eye(view, { ...strolling(m, usual, standing), rise: 0, roll: 0 })
      assert.ok(apart(last, walk) < 1e-6, m.id)
    }
  }
})

test('Whoever steps into a photograph stands there as one walks', () => {
  for (const m of comparisonViews) {
    const { view } = departure(m, 1),
      there = strolling(m, 55, standing)
    assert.equal(there.fov, 55, m.id)
    assert.deepEqual([there.x, there.z, there.yaw], [view.x, view.z, view.yaw], m.id)
    const ground = view.y < 4.2 && standing({ ...view, y: walkingEye })
    assert.equal(there.y, ground ? walkingEye : view.y, m.id)
    // Never further from level than the photographer, and never past it.
    assert.ok(Math.abs(there.pitch) <= Math.abs(view.pitch) && there.pitch * view.pitch >= 0, m.id)
  }
})
