import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { lens } from '../tools/lens.mjs'
import { matches } from '../src/matches.ts'
import { walkable, groundHeight, pomoneSteps, rad } from '../src/model.ts'
import { pomoneGarden } from '../src/pomoneGarden.ts'
import { pomoneHedge, pomoneBorder, pomoneSeats } from '../src/pomoneSeats.ts'
import { airLight } from '../src/renderer/air.ts'
import { flush } from '../src/kit.ts'
import { seedlings } from '../src/bedding.ts'

test('A45587S · Pomone garden nosings and urns register with the full 2560 × 1900 plate', () => {
  const m = matches.find((m) => m.id === 'A45587S')
  const camera = new T.PerspectiveCamera(m.fov, m.aspect, 0.12, 2500)
  camera.position.set(m.x, groundHeight(m.x, m.z) + m.eye, m.z)
  camera.rotation.set(m.pitch * rad, -m.yaw * rad, 0, 'YXZ')
  camera.projectionMatrix.elements[9] = 2 * m.shift
  camera.updateMatrixWorld()
  function project(point) {
    const p = point.clone().project(camera)
    return new T.Vector2(1280 * (1 + p.x), 950 * (1 - p.y))
  }

  // Read the built instances, independent of batching and placement order.
  const { width, center, foot, tread } = pomoneSteps
  const meshes = [],
    slabs = [],
    urns = []
  pomoneGarden(new T.Scene(), new T.MeshStandardMaterial(), { map: new T.Texture(), relief: new T.Texture() })
  flush({ add: (...items) => meshes.push(...items) }, null)
  for (const mesh of meshes) {
    const g = mesh.geometry
    // The pooled painted forms are drawn by distance and hold none of these.
    if (!g) continue
    g.computeBoundingBox()
    for (let i = 0; i < mesh.count; i++) {
      const matrix = new T.Matrix4()
      mesh.getMatrixAt(i, matrix)
      const box = g.boundingBox.clone().applyMatrix4(matrix)
      const { min, max } = box
      if (g instanceof T.LatheGeometry) {
        const centre = box.getCenter(new T.Vector3())
        const pos = g.attributes.position
        const xs = Array.from(
          { length: pos.count },
          (_, j) => project(new T.Vector3().fromBufferAttribute(pos, j).applyMatrix4(matrix)).x,
        )
        const span = Math.max(...xs) - Math.min(...xs)
        urns.push({ span, ends: [project(centre.setY(min.y)), project(centre.setY(max.y))] })
      }
      if (g instanceof T.BoxGeometry && Math.abs(max.z - min.z - width) < 0.04) slabs.push(box)
    }
  }
  assert.equal(urns.length, 3)
  urns.sort((a, b) => a.ends[0].x - b.ends[0].x)
  // Widest visible part of each vessel. The railing covers part of the first.
  for (const [i, width] of [116, 156, 234].entries())
    assert.ok(Math.abs(urns[i].span / width - 1) < 0.15, 'urn width ' + urns[i].span)

  // Bright bands averaged over x = 1645…1655, bottom to top. Compare the
  // upper front edge whether a step is solid or has a separate cap.
  const rows = [1686.5, 1655, 1625.5, 1599.5, 1568]
  const opt = meshes.filter((mesh) => mesh.geometry?.hasAttribute('skyDiffuse'))
  assert.equal(opt.length, 1)
  const [flight] = opt
  const plain = meshes.find((mesh) => mesh !== flight && mesh.geometry instanceof T.BoxGeometry)
  assert.notEqual(plain.material, flight.material)
  const { skyScale, skyDiffuse, normal } = flight.geometry.attributes
  assert.ok(skyScale.isInstancedBufferAttribute)
  assert.equal(skyScale.count, rows.length + 4)
  for (let i = 0; i < normal.count; i++)
    assert.equal(skyDiffuse.getX(i), normal.getX(i) < -0.99 ? 1 : -1)
  // Exercise the real shader hook in both orders without mutating shared materials.
  for (const order of [
    [plain, flight],
    [flight, plain],
  ]) {
    const scene = new T.Scene()
    for (const mesh of order) scene.add(new T.Mesh(mesh.geometry, mesh.material.clone()))
    airLight().bind(scene, new T.Data3DTexture())
    const keys = new Set()
    for (const mesh of scene.children) {
      const source = { ...T.ShaderLib.standard, uniforms: {} }
      mesh.material.onBeforeCompile(source)
      keys.add(mesh.material.customProgramCacheKey())
      const selected = mesh.geometry === flight.geometry
      assert.equal(source.vertexShader.includes('skyDiffuse*skyScale'), selected)
      assert.equal(source.fragmentShader.includes('#define LOCAL_SKY'), selected)
      assert.ok(source.fragmentShader.includes('if(localSky>=0.) diffuseSky=localSky;'))
    }
    assert.equal(keys.size, 2)
  }
  const ray = new T.Raycaster()
  assert.equal(flight.count, skyScale.count)
  for (const [x, z, light] of [
    [foot + 0.053, center - width / 2 - 0.086, 0.57],
    [42.99, 130.5, 0.41],
    [foot + 0.053, center + width / 2 + 0.086, 0.58],
    [42.99, 140.5, 0.49],
  ]) {
    ray.set(new T.Vector3(x - 0.3, 0.11, z), new T.Vector3(1, 0, 0))
    const face = ray.intersectObject(flight)[0]
    assert.ok(face.face.normal.x < -0.999 && Math.abs(skyScale.getX(face.instanceId) - light) < 1e-6)
  }
  const edges = rows.map((row, i) => {
    const x = foot + (i + 0.5) * tread
    const stack = slabs
      .filter(({ min, max }) => Math.abs((min.x + max.x) / 2 - x) < 0.02)
      .sort((a, b) => a.max.y - b.max.y)
    const step = stack.at(-1)
    assert.ok(step && Math.abs(step.max.y - groundHeight(x, center)) < 0.001, 'missing tread ' + (i + 1))
    assert.ok(Math.abs(stack[0].min.y) < 0.001, 'missing riser ' + (i + 1))
    const { min, max } = step
    assert.ok(Math.abs(max.x - min.x - tread) < 0.04)
    // The diffuse estimate is valid only for the exposed west fronts.
    // Rays past the previous tread and onto the top must hit different normals.
    const h = pomoneSteps.terrace / pomoneSteps.count
    for (const z of [center - 2, center, center + 2]) {
      ray.set(new T.Vector3(min.x - 0.2, max.y - h / 2, z), new T.Vector3(1, 0, 0))
      const face = ray.intersectObject(flight)[0]
      assert.ok(face.face.normal.x < -0.999 && Math.abs(face.point.x - min.x) < 0.001)
      assert.ok(Math.abs(skyScale.getX(face.instanceId) - (i ? 0.63 : 0.58)) < 1e-6)
      ray.set(new T.Vector3(x, max.y + 0.1, z), new T.Vector3(0, -1, 0))
      const top = ray.intersectObject(flight)[0]
      assert.ok(top.face.normal.y > 0.999 && top.instanceId === face.instanceId)
    }
    const a = project(new T.Vector3(min.x, max.y, min.z))
    const b = project(new T.Vector3(min.x, max.y, max.z))
    assert.ok(a.x < 1650 && b.x > 1650)
    const y = a.y + ((b.y - a.y) * (1650 - a.x)) / (b.x - a.x)
    assert.ok(Math.abs(y - row) < 16, `step ${i + 1} projected to row ${y.toFixed(1)}`)
    return [a, b]
  })

  // Endpoints of the lowest and highest lips, then the centres of each
  // vessel's foot and rim. These hand picks include partially obscured ends.
  const marks = [
    [1350, 1642],
    [1824, 1718],
    [1510, 1562],
    [1982, 1606],
    [1378, 1517],
    [1378, 1363],
    [1598, 1530],
    [1598, 1347],
    [2183, 1568],
    [2183, 1310],
  ]
  const points = [...edges[0], ...edges.at(-1), ...urns.flatMap((urn) => urn.ends)]
  const errors = points.map((p, i) => p.distanceTo(new T.Vector2(...marks[i])))
  const rms = Math.sqrt(errors.reduce((s, e) => s + e * e, 0) / errors.length)
  const max = Math.max(...errors)
  console.log('A45587S garden RMS', rms.toFixed(1), 'px, max', max.toFixed(1), 'px')
  // A local fit should stay within one tread interval on average.
  // Allow 1.5% of the width for a single obscured corner.
  assert.ok(rms < 2560 * 0.01 && max < 2560 * 0.015, errors.join(', '))
})
// Plants of the garden as they were sown, in the coordinates of the site.
const planted = () => seedlings().flatMap(({ species, plants }) => plants.map((p) => ({ species, ...p })))

test('Pomone · jars, banks and the stone troughs are planted', () => {
  const before = planted().length
  const scene = new T.Scene()
  pomoneGarden(scene, new T.MeshStandardMaterial(), { map: new T.Texture(), relief: new T.Texture() })
  const plants = planted().slice(before)
  for (const p of plants) for (const v of [p.x, p.y, p.z, p.size, p.height]) assert.ok(Number.isFinite(v))
  // Every jar holds a full spray, rooted below its rim.
  for (const z of [129.06, 133.23, 139.3]) {
    const jar = plants.filter((p) => p.species === 'spray' && Math.hypot(p.x - 44.645, p.z - z) < 0.27)
    assert.equal(jar.length, 6)
    assert.ok(jar.every((p) => p.y > 1.7 && p.y < 1.9))
  }
  // Mauve below, dark red above, on both banks beside the stair. A45587S.
  for (const side of [-1, 1]) {
    const band = (kind) =>
      plants.filter((p) => p.species === kind && side * (p.z - pomoneSteps.center) > pomoneSteps.width / 2)
    const mauve = band('ageratum'),
      red = band('bloodleaf')
    assert.ok(mauve.length > 8 && red.length > 15)
    assert.ok(Math.max(...mauve.map((p) => p.x)) < Math.min(...red.map((p) => p.x)) + 0.05)
  }
  flush(
    {
      add: (...items) => {
        if (items.length) scene.add(...items)
      },
    },
    null,
  )
  let wires = 0,
    profile = 0
  const stones = []
  const p = new T.Vector3()
  const mWorld = new T.Matrix4()
  const seats = pomoneSeats.filter(([x]) => x < 27.2)
  assert.equal(seats.length, 2)
  scene.traverse((m) => {
    if (!m.geometry) return
    const cost = (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3
    if (['Pomone · wire frame', 'Pomone · round seat'].includes(m.geometry.name)) wires += m.count * cost
    if (m.geometry.type !== 'BoxGeometry') return
    for (let i = 0; i < m.count; i++) {
      m.getMatrixAt(i, mWorld)
      p.setFromMatrixPosition(mWorld)
      if (Math.hypot(p.x - pomoneHedge.x, p.z - pomoneHedge.z) < 2.65) stones.push(mWorld.clone())
      const low =
        Math.hypot(p.x - pomoneBorder.x, p.z - pomoneBorder.z) < pomoneBorder.length / 2 &&
        p.y < pomoneBorder.rim
      if (!low && seats.some(([x, z]) => Math.hypot(p.x - x, p.z - z) < 0.35)) profile += cost
    }
  })
  assert.equal(profile, 2 * 18 * 12)
  assert.ok(wires > 0 && wires <= 5580, 'wire triangles ' + wires)
  checkHedge(
    stones,
    plants.filter((p) => p.species === 'bay' && Math.hypot(p.x - pomoneHedge.x, p.z - pomoneHedge.z) < 2.4),
  )
})

// A47152S/53. The tall return meets the shorter stair planter. Check the
// trough against the plate, the roots, the skyline and both walking edges.
function checkHedge(boxes, shrubs) {
  const camera = lens('A47152S')
  assert.equal(boxes.length, 5)
  const soil = boxes.find((m) => Math.abs(m.elements[5] - 0.401) < 0.001)
  const rails = boxes.filter((m) => Math.abs(m.elements[5] - 0.42) < 0.001)
  assert.equal(rails.length, 2)
  const front = rails.find((m) => m.elements[12] < soil.elements[12])
  assert.ok(front)
  for (const k of [-0.425, -0.25, 0]) {
    const rim = new T.Vector3(k, 0.5, 0.5).applyMatrix4(front)
    assert.ok(!walkable(rim.x, rim.z))
    assert.ok(Math.abs(950 * (1 - rim.project(camera).y) - 1586) < 5)
    const foot = new T.Vector3(k, -0.5, 0.5).applyMatrix4(front)
    assert.ok(Math.abs(foot.y - groundHeight(foot.x, foot.z)) < 0.001)
    assert.ok(Math.abs(950 * (1 - foot.project(camera).y) - 1629) < 5)
  }
  const inv = soil.clone().invert()
  const p = new T.Vector3()
  assert.ok(shrubs.length >= 24)
  for (const plant of shrubs) {
    // The roots stand in the soil and not on the path.
    p.set(plant.x, plant.y, plant.z).applyMatrix4(inv)
    assert.ok(Math.max(Math.abs(p.x), Math.abs(p.y), Math.abs(p.z)) < 0.5)
    assert.ok(!walkable(plant.x, plant.z))
  }
  // The plate shows a level crown about 1.15 m above the path.
  const crown = shrubs.reduce((sum, q) => sum + q.y + q.height, 0) / shrubs.length
  assert.ok(Math.abs(crown - 1.15) < 0.06, 'hedge crown ' + crown)
  for (const u of [-12, -11, -10, -9, -8]) {
    for (const r of [4.95, 7.1]) {
      const x = 41.28 - (r + u) / Math.SQRT2,
        z = 117.42 + (u - r) / Math.SQRT2
      assert.ok(walkable(x, z), 'blocked path ' + [u, r])
    }
  }
}

