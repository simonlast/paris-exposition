import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { lens } from '../tools/lens.mjs'
import { checkBloomContacts } from './gardenContacts.mjs'
import { matches } from '../src/matches.ts'
import { walkable, groundHeight, pomoneSteps, rad } from '../src/model.ts'
import { pomoneGarden } from '../src/pomoneGarden.ts'
import { pomoneHedge, pomoneBorder, pomoneSeats } from '../src/pomoneSeats.ts'
import { airLight } from '../src/renderer/air.ts'
import { flush } from '../src/kit.ts'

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
  pomoneGarden(new T.Scene(), new T.Texture(), new T.MeshStandardMaterial(), { map: new T.Texture(), relief: new T.Texture() })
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
test('Pomone flowering strips use a bounded set of instanced batches', () => {
  const scene = new T.Scene()
  pomoneGarden(scene, new T.Texture(), new T.MeshStandardMaterial(), { map: new T.Texture(), relief: new T.Texture() })
  const m = new T.Matrix4()
  const plants = scene.children.filter((mesh) => mesh.name === 'Garden')
  assert.equal(plants.length, 3)
  const detail = scene.children.filter((mesh) => mesh.name === 'Pomone · tub flowers')
  assert.equal(detail.length, 1)
  const [flowers] = detail
  assert.ok(flowers.count > 0 && flowers.count <= 16 + 75)
  checkBloomContacts(
    plants.find((m) => m.geometry instanceof T.CylinderGeometry),
    flowers,
  )
  for (const mesh of [...plants, flowers]) {
    assert.ok(mesh.receiveShadow && mesh.userData.customFinish)
    assert.ok(mesh.instanceMatrix.array.every(Number.isFinite))
  }
  const sprays = plants.find((mesh) => mesh.geometry instanceof T.PlaneGeometry)
  assert.ok(sprays.material.alphaTest > 0.3 && !sprays.material.transparent)
  const tips = [0, 0, 0]
  for (let i = 0; i < sprays.count; i++) {
    sprays.getMatrixAt(i, m)
    const { x, y, z } = new T.Vector3().setFromMatrixPosition(m)
    for (const [j, t] of [129.06, 133.23, 139.3].entries())
      if (y > 1.95 && Math.hypot(x - 44.645, z - t) < 0.54) tips[j]++
  }
  assert.ok(tips.every((n) => n >= 20))
  flush(
    {
      add: (...items) => {
        if (items.length) scene.add(...items)
      },
    },
    null,
  )
  let wires = 0,
    border = 0,
    profile = 0
  const hedge = []
  const p = new T.Vector3()
  const mWorld = new T.Matrix4()
  const seats = pomoneSeats.filter(([x]) => x < 27.2)
  assert.equal(seats.length, 2)
  scene.traverse((m) => {
    // Account for each addition independently from the established garden.
    if (!m.geometry) return
    const cost = (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3
    if (['Pomone · wire frame', 'Pomone · round seat'].includes(m.geometry.name)) wires += m.count * cost
    const box = m.geometry.type === 'BoxGeometry'
    if (box || plants.includes(m) || m === flowers) {
      for (let i = 0; i < m.count; i++) {
        m.getMatrixAt(i, mWorld)
        p.setFromMatrixPosition(mWorld)
        if (Math.hypot(p.x - pomoneHedge.x, p.z - pomoneHedge.z) < 2.65) {
          hedge.push({ mesh: m, matrix: mWorld.clone(), cost })
        }
        const d = Math.hypot(p.x - pomoneBorder.x, p.z - pomoneBorder.z)
        // Include the six low masonry and fill pieces, excluding chair legs.
        if (d < (box ? pomoneBorder.length / 2 : 1.2) && (!box || p.y < pomoneBorder.rim)) border += cost
        else if (box && seats.some(([x, z]) => Math.hypot(p.x - x, p.z - z) < 0.35)) profile += cost
      }
    }
  })
  assert.equal(profile, 2 * 18 * 12)
  assert.ok(wires > 0 && wires <= 5580, 'wire triangles ' + wires)
  // Six boxes, 90 three-sided stalks, 285 leaves, 75 cupped blooms.
  assert.ok(border > 0 && border <= 6 * 12 + 90 * 6 + 285 * 2 + 75 * 35, 'border triangles ' + border)
  checkHedge(hedge)
  const rows = hedge.reduce((sum, h) => sum + h.cost, 0)
  assert.equal(rows, 5 * 12 + 32 * 6 + 224 * 2)
})

// A47152S/53. The tall return meets the shorter stair planter. Check
// actual support, opaque leaf attachment, skyline and both walking edges.
function checkHedge(hedge) {
  const boxes = [],
    shoots = [],
    sprays = []
  const camera = lens('A47152S')
  for (const { mesh, matrix } of hedge) {
    const g = mesh.geometry
    if (g instanceof T.BoxGeometry) boxes.push(matrix)
    else if (g instanceof T.CylinderGeometry) {
      shoots.push(new T.Line3(new T.Vector3(0, -0.5, 0), new T.Vector3(0, 0.5, 0)).applyMatrix4(matrix))
    } else {
      assert.ok(g instanceof T.PlaneGeometry)
      sprays.push({ matrix, uv: g.attributes.uv })
    }
  }
  assert.deepEqual([boxes.length, shoots.length, sprays.length], [5, 32, 224])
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
  for (const stem of shoots) {
    p.copy(stem.start).applyMatrix4(inv)
    assert.ok(Math.max(Math.abs(p.x), Math.abs(p.y), Math.abs(p.z)) < 0.5)
    assert.ok(!walkable(stem.start.x, stem.start.z))
  }
  const tops = Array(8).fill(Infinity)
  const attachments = new Set()
  for (const { matrix, uv } of sprays) {
    const foot = new T.Vector3(
      (257.5 / 1024 - uv.getX(0)) / (uv.getX(1) - uv.getX(0)) - 0.5,
      (17 / 1024 - uv.getY(2)) / (uv.getY(0) - uv.getY(2)) - 0.5,
      0,
    ).applyMatrix4(matrix)
    const plant = shoots.find((s) => s.closestPointToPoint(foot, true, p).distanceTo(foot) < 0.0001)
    assert.ok(plant, 'leaf off stem')
    attachments.add(plant)
    p.set(0, 0.48, 0).applyMatrix4(matrix).project(camera)
    const k = Math.floor((1280 * (1 + p.x) - 90) / 42)
    if (k >= 0 && k < tops.length) tops[k] = Math.min(tops[k], 950 * (1 - p.y))
  }
  assert.equal(attachments.size, shoots.length)
  for (const y of tops) assert.ok(Math.abs(y - 1463) < 9, 'hedge crown ' + tops)
  for (const u of [-12, -11, -10, -9, -8]) {
    for (const r of [4.95, 7.1]) {
      const x = 41.28 - (r + u) / Math.SQRT2,
        z = 117.42 + (u - r) / Math.SQRT2
      assert.ok(walkable(x, z), 'blocked path ' + [u, r])
    }
  }
}

