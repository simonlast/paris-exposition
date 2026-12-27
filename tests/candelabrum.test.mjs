import { parisLight } from '../src/light/parisLight.ts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { quayPipe } from '../src/places/quays/quayPipe.ts'
import { portal } from '../src/places/quays/quayPortal.ts'
import * as T from 'three'
import { bridgeCandelabra, candelabraSeats, standard } from '../src/places/bridge/bridgeCandelabrum.ts'
import { matches } from '../src/archive/matches.ts'
import { lampCentres, lampSeat } from '../src/places/bridge/bridgeIron.ts'
import { groundHeight, rad } from '../src/world/model.ts'
import { bridgePoint, railOffset } from '../src/archive/surveys/bridgeSurvey.ts'
import { ordinaryScale } from '../src/places/bridge/bridgeLights.ts'
import { closeCity, reflectedCity } from '../src/kit/kit.ts'

function closed(geometry) {
  const { position, normal } = geometry.attributes
  assert.ok(position.array.every(Number.isFinite))
  assert.ok(normal.array.every(Number.isFinite))
  const index = geometry.index.array
  const edges = new Map()
  for (let i = 0; i < index.length; i++) {
    const a = index[i],
      b = index[i % 3 === 2 ? i - 2 : i + 1]
    const id = Math.min(a, b) * position.count + Math.max(a, b)
    edges.set(id, (edges.get(id) ?? 0) + (a < b ? 1 : -1))
  }
  assert.ok(
    [...edges.values()].every((v) => v === 0),
    'A casting has open boundaries or reversed triangles',
  )
}

test('Both standard families have capped sweeps and bounded detail costs', () => {
  for (const large of [true, false]) {
    const ceilings = large ? [3500, 20500, 89000] : [2100, 10500, 41500]
    for (const level of [0, 1, 2]) {
      const lamp = standard(large, level)
      assert.equal(lamp.children.length, large ? 3 : 2)
      let count = 0
      for (const mesh of lamp.children) {
        closed(mesh.geometry)
        count += mesh.geometry.index.count / 3
      }
      assert.ok(count < ceilings[level], String(count))
    }
  }
})

function rolCamera() {
  const m = matches.find((m) => m.id === '751')
  const camera = new T.PerspectiveCamera(m.fov, m.aspect, 0.12, 2500)
  camera.position.set(m.x, groundHeight(m.x, m.z) + m.eye, m.z)
  camera.rotation.set(m.pitch * rad, -m.yaw * rad, m.roll * rad, 'YXZ')
  camera.projectionMatrix.elements[9] = 2 * m.shift
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  camera.updateMatrixWorld()
  return camera
}

test('Rol 751 · finial and three visible side lanterns of the SW standard', () => {
  const scene = new T.Scene()
  bridgeCandelabra(scene)
  const lamps = scene.children.filter((o) => o.isLOD)
  assert.equal(lamps.length, 4)
  const lamp = lamps.find((o) => o.position.x < 0 && o.position.z > 0)
  const camera = rolCamera()
  scene.updateMatrixWorld()
  lamp.update(camera)
  assert.equal(lamp.getCurrentLevel(), 1)
  const [, metal, glass] = lamp.levels[1].object.children
  // Measure from generated vertices, in the 1175 × 1920 crop at 6420,1090.
  const project = (mesh) => {
    const v = mesh.geometry.attributes.position
    return Array.from({ length: v.count }, (_, i) => {
      const p = new T.Vector3().fromBufferAttribute(v, i)
      const y = p.y
      p.applyMatrix4(mesh.matrixWorld).project(camera)
      return [(1 + p.x) * 4235 - 6420, (1 - p.y) * 3083.5 - 1090, y]
    })
  }
  const panes = project(glass)
  const lower = panes.filter(([, , h]) => h > 6.35 && h < 6.93)
  const left = Math.min(...lower.map(([x]) => x))
  const right = Math.max(...lower.map(([x]) => x))
  const top = Math.min(...project(metal).map(([, y]) => y))
  assert.ok(Math.abs(top - 86) < 25)
  assert.ok(Math.abs(left - 271) < 40 && Math.abs(right - 940) < 40)
  const front = lower.filter(([x]) => x > 540 && x < 685)
  const frontTop = Math.min(...front.map(([, y]) => y))
  assert.ok(Math.abs(frontTop - 480) < 30)
  // The southwest has independent geometry. Each reflection must use the
  // coarse mesh of the corresponding casting, including the other three.
  for (const level of lamp.levels) for (const part of level.object.children) closed(part.geometry)
  assert.notEqual(
    lamp.levels[2].object.children[1].geometry,
    lamps[0].levels[2].object.children[1].geometry,
  )
  const mirrors = scene.children.filter((o) => o.layers.isEnabled(reflectedCity))
  assert.equal(mirrors.length, 4)
  for (const mirror of mirrors) {
    const matching = lamps.find((o) => o.position.equals(mirror.position))
    assert.ok(mirror.matrixWorld.equals(matching.matrixWorld))
    const seat = candelabraSeats.find((p) => Math.abs(p.z - mirror.position.z) < 0.001)
    for (const { object } of matching.levels) {
      const mesh = object.children[0],
        pos = mesh.geometry.attributes.position
      const p = new T.Vector3()
      let floor = Infinity
      for (let i = 0; i < pos.count; i++) {
        p.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld)
        floor = Math.min(floor, p.y)
        if (p.y < 1.21) {
          assert.ok(Math.abs(p.z - seat.z) < 1.055)
          assert.ok(Math.abs(p.x - seat.x) < 1.055)
        }
      }
      assert.ok(Math.abs(floor - 1.205) < 1e-5)
    }
    assert.equal(mirror.children[1].geometry, matching.levels[2].object.children[1].geometry)
    assert.ok(!mirror.children[1].layers.isEnabled(closeCity))
  }
})

test('Rol 751 · narrow corner panes framed in metal at every distance', () => {
  const camera = rolCamera()
  const ray = new T.Raycaster()
  const scene = new T.Scene()
  bridgeCandelabra(scene)
  const sw = scene.children.find((o) => o.isLOD && o.position.x < 0 && o.position.z > 0)
  for (const big of [true, false])
    for (const level of [0, 1, 2]) {
      const g = standard(big, level)
      if (big) {
        g.position.copy(sw.position)
        g.rotation.copy(sw.rotation)
        g.scale.copy(sw.scale)
      } else {
        const b = lampCentres.at(-1),
          { x, z } = bridgePoint(-railOffset, b)
        g.position.set(x, lampSeat(b), z)
        g.scale.setScalar(ordinaryScale)
      }
      g.updateMatrixWorld()
      const [metal, glass] = g.children.slice(-2)
      const { x, y } = new T.Vector3(0, big ? 7.875 : 3.58, 0)
        .applyMatrix4(g.matrixWorld)
        .project(camera)
      // Use the model's own centre and silhouette. This measures the lens
      // proportions independently of placement error in the registered photograph.
      const surfaceAt = (u) => {
        ray.setFromCamera(new T.Vector2(x + u / 4235, y), camera)
        return ray.intersectObjects([metal, glass], false)[0]?.object
      }
      function edge(sign) {
        let lo = 0,
          hi = 160
        for (let i = 0; i < 8; i++) {
          const t = (lo + hi) / 2
          if (surfaceAt(sign * t)) lo = t
          else hi = t
        }
        return sign * lo
      }
      const left = edge(-1),
        right = edge(1)
      // The paired stiles are at 6987 and 7040 on the large southwest
      // lantern and 6190 and 6220 on the nearest ordinary lantern.
      const at = (t) => surfaceAt(left + t * (right - left))
      for (const t of big ? [0.235, 0.54, 0.83] : [0.19, 0.455, 0.78]) assert.ok(at(t) === glass)
      for (const t of big ? [0.42, 0.65] : [0.35, 0.55]) {
        assert.ok(
          [0, 0.014, -0.014, 0.028, -0.028, 0.042, -0.042].some((dt) => at(t + dt) === metal),
          'missing stile',
        )
      }
    }
})

test('The waist band and flared finial remain visible in the distant copies', () => {
  const ray = new T.Raycaster()
  for (const large of [false, true])
    for (const level of [0, 1, 2]) {
      const g = standard(large, level)
      const [metal, glass] = g.children.slice(-2)
      const y = large ? 7.875 : 3.58,
        r = large ? 0.536 : 0.386
      function fromCorner(dy) {
        const h = y + r * dy
        ray.set(new T.Vector3(-1, h, 1), new T.Vector3(1, 0, -1).normalize())
        return ray.intersectObjects([metal, glass], false)[0]
      }
      assert.ok(fromCorner(-0.51).object === metal)
      assert.ok(fromCorner(-0.32).object === glass)
      assert.ok(fromCorner(1.24).distance < fromCorner(1.16).distance - 0.006)
    }
})

test('Rol 751 · west upright clears the lamp seat, passes behind the drip and reappears', () => {
  const scene = new T.Scene()
  const stone = portal(scene, new T.MeshStandardMaterial())
  const metal = new T.Group()
  scene.add(metal)
  quayPipe(metal)
  scene.updateMatrixWorld()
  const [pipe] = metal.children
  assert.equal(metal.children.length, 1)
  assert.ok(pipe.geometry.index.count / 3 < 600)
  const camera = rolCamera(),
    ray = new T.Raycaster()
  for (const [u, v] of [
    [6620, 2800],
    [6630, 3010],
    [6634, 3050],
    [6644, 3200],
    [6668, 3550],
  ]) {
    ray.setFromCamera(new T.Vector2(u / 4235 - 1, 1 - v / 3083.5), camera)
    assert.ok(ray.intersectObject(pipe).length, 'missing pipe at ' + v)
    assert.equal(
      ray.intersectObjects([stone, pipe])[0].object,
      v === 3050 ? stone : pipe,
      'occlusion at ' + v,
    )
  }
})

test('Rol 751 · the table follows the quay, with a recessed throat and two distinct lips', () => {
  const scene = new T.Scene(),
    copies = []
  bridgeCandelabra(scene, copies)
  scene.updateMatrixWorld()
  assert.equal(copies.length, 4)
  const [table] = copies
  for (const copy of copies) {
    assert.equal(copy.geometry, table.geometry)
    assert.ok(copy.matrixWorld.equals(table.matrixWorld))
  }
  const p = table.geometry.attributes.position
  const points = Array.from({ length: p.count }, (_, i) =>
    new T.Vector3().fromBufferAttribute(p, i).applyMatrix4(table.matrixWorld),
  )
  const camera = rolCamera()
  // Native pixels from the cap in Rol. Test the two contour breaks
  // and the arris separately, independent of tessellation or vertex order.
  for (const [lo, hi, x, y, cx, cy] of [
    [1.8, 1.9, 275, 153, 551, 137],
    [1.62, 1.71, 326, 202, 557, 190],
    [1.4, 1.45, 217, 271, 564, 258],
  ]) {
    const band = points.filter((v) => v.y >= lo && v.y <= hi)
    const west = Math.min(...band.map((v) => v.x))
    const face = band.filter((v) => v.x < west + 0.01)
    const ends = [Math.min(...face.map((v) => v.z)), Math.max(...face.map((v) => v.z))]
    for (const [z, u, v] of [
      [ends[0], x, y],
      [ends[1], cx, cy],
    ]) {
      const q = new T.Vector3(west, (lo + hi) / 2, z).project(camera)
      const error = Math.hypot((1 + q.x) * 4235 - 6510 - u, (1 - q.y) * 3083.5 - 2430 - v)
      assert.ok(error < 15, 'capital misses ' + [u, v] + ' by ' + error.toFixed(2) + ' pixels')
    }
  }
  // Cast toward the fitted April sun. Only the underside is occluded.
  const ray = new T.Raycaster()
  ray.layers.enableAll()
  const axis = new T.Vector3(0, 0, -1)
  const { sun } = parisLight('751')
  function shaded(y) {
    ray.set(new T.Vector3(-22.94, y, 61), axis)
    const [hit] = ray.intersectObject(table)
    ray.set(hit.point.clone().addScaledVector(axis, -0.001), sun)
    return !!ray.intersectObject(table).length
  }
  assert.ok(shaded(1.68))
  assert.ok(!shaded(1.53))
})

test('Principal lamps · daylight between basket stays with solid rim and shaft seat', () => {
  const ray = new T.Raycaster()
  for (const big of [true, false])
    for (const level of [1, 2]) {
      const metal = standard(big, level).children.at(-2)
      const [y, r, width] = big ? [7.875, 0.536, 0.504] : [3.58, 0.386, 0.401]
      // Restrict the segment to the central basket, excluding the side lanterns.
      function blocked(x, h) {
        ray.set(new T.Vector3(x * width, y + h * r, width), new T.Vector3(0, 0, -1))
        ray.far = 2 * width
        return ray.intersectObject(metal, false).length > 0
      }
      assert.ok(!blocked(0, -1.39), 'basket centre blocked')
      assert.ok(blocked(0, -1.19) && blocked(0, -1.59), 'missing rim or socket')
      for (const side of [-1, 1]) {
        assert.ok(blocked(side * 0.23, -1.39), 'missing inner stay')
        assert.ok(!blocked(side * 0.3, -1.39), 'infill between stays')
        assert.ok(blocked(side * 0.365, -1.39), 'missing outer stay')
      }
    }
})

test('Principal lamps · no glazing bar projects through the groove above the rim', () => {
  const ray = new T.Raycaster()
  for (const big of [true, false])
    for (const level of [1, 2]) {
      const metal = standard(big, level).children.at(-2)
      const [y, r, width] = big ? [7.875, 0.536, 0.504] : [3.58, 0.386, 0.401]
      // The tightest section is between the lip and the roof. Checking
      // only the top vertices misses penetration halfway along the bar.
      for (const degrees of [32, 58]) {
        const a = (degrees * Math.PI) / 180
        const d = new T.Vector3(Math.sin(a), 0, Math.cos(a))
        ray.set(
          d
            .clone()
            .multiplyScalar(width)
            .setY(y + 0.629 * r),
          d.negate(),
        )
        const hit = ray.intersectObject(metal, false)[0]
        const radius = (0.927 * width * Math.cos(Math.PI / 8)) / Math.cos((13 * Math.PI) / 180)
        assert.ok(hit && Math.abs(width - hit.distance - radius) < 0.001)
      }
    }
})

test('Corner lamps share the glass at each density and retain the independent SW bronze', () => {
  const scene = new T.Scene()
  bridgeCandelabra(scene)
  const lamps = scene.children.filter((o) => o.isLOD)
  const sw = lamps.find((o) => o.position.x < 0 && o.position.z > 0)
  for (const [i, { object }] of sw.levels.entries()) {
    const [, metal, glass] = object.children
    for (const lamp of lamps) assert.ok(lamp.levels[i].object.children[2].geometry === glass.geometry)
    const [, soloMetal, soloGlass] = standard(true, 2 - i, true).children
    for (const [assembled, solo] of [
      [metal, soloMetal],
      [glass, soloGlass],
    ]) {
      const a = assembled.geometry,
        b = solo.geometry
      assert.deepEqual(a.userData.marks, b.userData.marks)
      assert.deepEqual(a.index.array, b.index.array)
      for (const name in b.attributes)
        assert.deepEqual(a.attributes[name].array, b.attributes[name].array)
    }
  }
})

test('Rol 751 · main globe lies between the eave, the belt and the basket lip', () => {
  const scene = new T.Scene()
  bridgeCandelabra(scene)
  const sw = scene.children.find((o) => o.isLOD && o.position.x < 0 && o.position.z > 0)
  const camera = rolCamera()
  scene.updateMatrixWorld()
  sw.update(camera)
  const [, metal, glass] = sw.levels[sw.getCurrentLevel()].object.children
  const ray = new T.Raycaster()
  ray.layers.set(closeCity)
  // The wide lower panes and the taller pressed faces must both stay clear.
  // Native scan columns clear of the two narrow corner stiles. Offsets
  // sample the front edge of a broad dark band, not a rendered highlight.
  for (const [x, lid, belt, lip] of [
    [6960, 1330, 1446, 1515],
    [7065, 1330, 1440, 1510],
  ]) {
    for (const [h, expected] of [
      [lid - 10, metal],
      [lid + 21, glass],
      [belt - 18, glass],
      [belt - 2, metal],
      [belt + 20, glass],
      [lip - 21, glass],
      [lip - 6, metal],
    ]) {
      ray.setFromCamera(new T.Vector2(x / 4235 - 1, 1 - h / 3083.5), camera)
      assert.ok(
        ray.intersectObjects([metal, glass], false)[0]?.object === expected,
        'Missing lamp section at ' + [x, h],
      )
    }
  }
})

// A direct build and the scene assembled before a worker reply must use
// identical slots. Do not silently regenerate a second copy of the glass.
test('Every corner and its reflection retain the reserved density slots', () => {
  const slots = Array.from({ length: 9 }, () => new T.BufferGeometry())
  const scene = new T.Scene()
  bridgeCandelabra(scene, [], slots)
  assert.equal(scene.children.length, 8)
  assert.equal(scene.children.filter((o) => o.isLOD).length, 4)
  for (const lamp of scene.children) {
    const sw = lamp.position.x < 0 && lamp.position.z > 0
    const groups = lamp.isLOD ? lamp.levels.map((l) => l.object) : [lamp]
    assert.equal(groups.length, lamp.isLOD ? 3 : 1)
    for (const [i, group] of groups.entries()) {
      const level = lamp.isLOD ? 2 - i : 0
      const [, metal, glass] = group.children
      assert.ok(metal.geometry === slots[3 * level + Number(sw)])
      assert.ok(glass.geometry === slots[3 * level + 2])
      assert.equal(glass.material.transparent, true)
      assert.equal(metal.castShadow, lamp.isLOD === true)
    }
  }
})
