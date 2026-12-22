import { checkGalleryContacts } from './galleryContacts.mjs'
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
  const panels = [],
    meshes = [],
    slabs = [],
    urns = []
  pomoneGarden(new T.Scene(), new T.Texture(), new T.MeshStandardMaterial(), new T.Texture())
  flush({ add: (...items) => meshes.push(...items) }, null)
  for (const mesh of meshes) {
    const g = mesh.geometry
    g.computeBoundingBox()
    for (let i = 0; i < mesh.count; i++) {
      const matrix = new T.Matrix4()
      mesh.getMatrixAt(i, matrix)
      const box = g.boundingBox.clone().applyMatrix4(matrix)
      const { min, max } = box
      if (g instanceof T.BoxGeometry && Math.abs(max.y - min.y - 1.645 * 1.3) < 0.001 && min.x > 54)
        panels.push(box)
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
  // The two light side frames least obscured by the first two piers.
  // Check the built edge positions against native June pixels.
  panels.sort((a, b) => a.min.z - b.min.z)
  assert.equal(panels.filter((b) => b.min.z < 150).length, 20)
  assert.equal(panels.filter((b) => b.min.z > 190).length, 24)
  const corners = [
    [2026, 1281],
    [2026, 1418],
    [2086, 1275],
    [2086, 1418],
    [2291, 1256],
    [2291, 1412],
    [2369, 1250],
    [2369, 1412],
  ]
  const observed = [2, 3, 6, 7].flatMap((i) => {
    const { min, max } = panels[i]
    const point = min.clone().lerp(max, 0.5)
    return [project(point.setY(max.y)), project(point.setY(min.y))]
  })
  const residuals = observed.map((p, i) => p.distanceTo(new T.Vector2(...corners[i])))
  const panelRMS = Math.sqrt(residuals.reduce((v, r) => v + r * r, 0) / residuals.length)
  console.log(
    'A45587S frame RMS',
    panelRMS.toFixed(1),
    'px, max',
    Math.max(...residuals).toFixed(1),
    'px',
  )
  assert.ok(panelRMS < 10 && Math.max(...residuals) < 15, residuals.join(', '))
  assert.equal(urns.length, 3)
  urns.sort((a, b) => a.ends[0].x - b.ends[0].x)
  // Widest visible part of each vessel. The railing covers part of the first.
  for (const [i, width] of [116, 156, 234].entries())
    assert.ok(Math.abs(urns[i].span / width - 1) < 0.15, 'urn width ' + urns[i].span)

  // Bright bands averaged over x = 1645…1655, bottom to top. Compare the
  // upper front edge whether a step is solid or has a separate cap.
  const rows = [1686.5, 1655, 1625.5, 1599.5, 1568]
  const opt = meshes.filter((mesh) => mesh.geometry.hasAttribute('skyDiffuse'))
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
test('Pomone pierced gallery and flowering strips use a bounded set of instanced batches', () => {
  const scene = new T.Scene()
  pomoneGarden(scene, new T.Texture(), new T.MeshStandardMaterial(), new T.Texture())
  const arcade = scene.getObjectByName('Gallery')
  const [rings, windows] = arcade.children
  assert.equal(rings.count, 6)
  assert.equal(windows.count, 20)
  scene.updateMatrixWorld()
  const first = new T.Vector3(0, 4.94, 0.36).applyMatrix4(rings.matrixWorld)
  assert.ok(Math.abs(first.x - 57.532) < 0.001 && Math.abs(first.z - 109.63) < 0.001)
  const m = new T.Matrix4()
  windows.getMatrixAt(2, m)
  const p = new T.Vector3().setFromMatrixPosition(m).applyMatrix4(windows.matrixWorld)
  assert.ok(Math.abs(p.x - 61.445) < 0.003)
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
  let southern = 0
  const second = scene.getObjectByName('Gallery · south')
  assert.equal(second.children[0].geometry, rings.geometry)
  assert.equal(second.children[2].geometry, arcade.children[2].geometry)
  let triangles = 0,
    wires = 0,
    border = 0,
    profile = 0
  const hedge = []
  const mWorld = new T.Matrix4()
  const seats = pomoneSeats.filter(([x]) => x < 26)
  assert.equal(seats.length, 2)
  scene.traverse((m) => {
    // Account for each addition independently from the established garden.
    if (!m.geometry) return
    const cost = (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3
    // The kit batches both ends of plot 50 into the same buffers.
    // Measure each end separately and retain the original Pomone limit.
    for (let i = 0; i < m.count; i++) {
      m.getMatrixAt(i, mWorld)
      if (m.parent === second || mWorld.elements[14] > 190) southern += cost
      else triangles += cost
    }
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
  // M77 included 7 × 1,048 triangles for the capitals in 52k. Give
  // their replacement its own cap while retaining the rest of the limit.
  const carving = arcade.getObjectByName('Gallery · carved capitals')
  assert.equal(arcade.children.length, 3)
  assert.ok(carving.isInstancedMesh && carving.geometry.index)
  assert.equal(carving.count, 7)
  const perPier = carving.geometry.index.count / 3
  const storage = [carving.geometry.index, ...Object.values(carving.geometry.attributes)].reduce(
    (n, a) => n + a.array.byteLength,
    0,
  )
  const caps = checkGalleryContacts(carving.geometry)
  const studs = checkGalleryContacts(rings.geometry)
  // M83 used four faces per bead. The pier retains all 70 stations.
  assert.equal(caps, 70)
  assert.ok(perPier - 2 * caps <= 2400 && storage <= 96 * 1024, 'capital cost ' + [perPier, storage])
  checkHedge(hedge)
  const rows = hedge.reduce((sum, h) => sum + h.cost, 0)
  assert.equal(rows, 5 * 12 + 32 * 6 + 224 * 2)
  // M83 counted 17 horizontal strips per bay. Separate only the
  // full-height uprights and full-bay horizontals, never the relief.
  const grid = rings.geometry,
    pos = grid.attributes.position
  let long = 0,
    tall = 0
  for (let i = 0; i < grid.index.count; i += 3) {
    const ids = [0, 1, 2].map((k) => grid.index.getX(i + k))
    const span = (f) => Math.max(...ids.map(f)) - Math.min(...ids.map(f))
    const w = span((j) => pos.getX(j)),
      h = span((j) => pos.getY(j))
    if (w > 4.53 && h < 0.012) long++
    if (h > 1.52 && w < 0.012) tall++
  }
  assert.deepEqual([long, tall], [2 * 25, 2 * 77])
  const added = (long + tall - 2 * 17) * rings.count
  assert.equal(added, 1020)
  // Additional June stations plus rounded profiles. Preserve the full
  // M83 allowance for everything outside the two revised templates.
  const perBay = grid.index.count / 3
  assert.ok(studs >= 288 && studs <= 296, 'paired beads after culling ' + studs)
  assert.ok(perBay <= 3072 && perBay - 6 * studs <= 1320, 'gallery bay ' + perBay)
  const previous =
    triangles - rows - profile - border - wires - carving.count * perPier - (perBay - 2039) * rings.count
  assert.ok(southern > 0 && southern <= 43500, 'South arcade triangles ' + southern)
  assert.ok(previous < 52000 - 7 * 1048, 'other garden triangles ' + previous)
  console.log('Garden without capitals, triangles per capital, shared bytes', previous, perPier, storage)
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
      const x = 40.08 - (r + u) / Math.SQRT2,
        z = 117.42 + (u - r) / Math.SQRT2
      assert.ok(walkable(x, z), 'blocked path ' + [u, r])
    }
  }
}

test('Pomone · the dark tie weaves through the scrolls and the fan clears its pendant', () => {
  const scene = new T.Scene()
  pomoneGarden(scene, new T.Texture(), new T.MeshStandardMaterial(), new T.Texture())
  flush(scene, new T.MeshStandardMaterial())
  scene.updateMatrixWorld()
  const [rings, , fan] = scene.getObjectByName('Gallery').children
  assert.equal(fan.count, 7)
  const ray = new T.Raycaster(new T.Vector3(), new T.Vector3(1, 0, 0), 0, 2)
  function probe(dz, y) {
    ray.ray.origin.set(56.2, y * 1.3 - 0.45, 121.434 + 1.3 * dz)
    return ray.intersectObjects(scene.children, true)[0]
  }
  // Two open spaces in the scroll. In local section coordinates
  // the sloped uprights seat in the slab at .336, their high arris
  // touches the horizontal at .341. All six bays use this section.
  for (const j of [3, 47, 48, 67]) {
    const u = ((j + 0.5) * 4.54) / 77
    function depth(x, y) {
      const hit = probe(x, y)
      return (58 - hit.point.x) / 1.3
    }
    assert.ok(Math.abs(depth(u + 0.02, 5.64) - 0.336) < 0.0001)
    assert.ok(Math.abs(depth(u, 5.64) - 0.338) < 0.0001)
    assert.ok(Math.abs(depth(u - 0.00495, 5.64) - 0.341) < 0.0001)
    assert.ok(Math.abs(depth(u, 5.668) - 0.3432) < 0.0001)
  }
  // A47099, A45587S and A45588S. The right edge of the wreath
  // ducks behind the ribbon. A narrow beaded return emerges just in
  // front of it. Sample both the intervening spaces and the strokes.
  const tie = probe(2.48, 4.88)
  assert.ok(tie && tie.object !== rings)
  for (let y = 4.76; y <= 4.98; y += 0.01) {
    const left = 2.18 - Math.sqrt(0.57 ** 2 - (y - 5.074) ** 2)
    for (const u of [0.407, left, 2.76]) {
      const hit = probe(u, y)
      assert.ok(
        hit?.object === rings && hit.point.x < tie.point.x - 0.005,
        'severed crossing at ' + [u, y],
      )
    }
    // Follow the inner edge of the hidden right leaf. Its outer edge
    // shares the projection of the forward beaded stroke at mid-height.
    const inner = 2.18 + Math.sqrt(0.494 ** 2 - (y - 5.074) ** 2)
    for (const u of [0.2, 0.615, 1.05, 2.15, 2.48, inner, 2.945, 3.5]) {
      const hit = probe(u, y)
      assert.ok(hit && Math.abs(hit.point.x - tie.point.x) < 0.002, 'blocked tie at ' + [u, y])
    }
  }
  // A47099 and both June plates. The grid shows through the middle above
  // the short inward scallops. The upper beaded stroke crosses the spine.
  function crown(i, radius) {
    const a = (i * Math.PI) / 26
    const p = probe(2.18 + radius * Math.cos(a), 5.074 + radius * Math.sin(a))
    return (56.8 - p.point.x) / 1.3
  }
  for (let i = 8; i <= 18; i++) {
    for (const radius of [0.315, 0.366, 0.412]) assert.ok(crown(i, radius) < 0.346)
    for (const radius of [0.475, 0.655]) {
      assert.ok(crown(i, radius) > 0.352)
      assert.ok(crown(i + 0.5, radius) < 0.346)
    }
    assert.ok(crown(i, 0.57) > 0.36)
  }
  assert.ok(crown(22, 0.57) > 0.38)
  // The scallops hang below the last row of beads but above the
  // arch roll. Check the three lower ends and bare field between them.
  const fringe = (u, v) => probe((u * 4.54) / 790, 5.9 - (v * 1.65) / 287)
  // The fine rib between the June bead tracks continues through the
  // gaps in both rows. Test the actual first-hit relief along the arch.
  for (const [u, v] of [
    [125, 56],
    [143, 48],
    [161, 44],
    [179, 43],
    [197, 44],
    [215, 47],
    [227, 51],
  ]) {
    const centre = fringe(u, v)
    assert.ok(centre?.object === rings)
    for (const dv of [-3, 3]) {
      const side = fringe(u, v + dv)
      assert.ok(side?.object === rings)
      const relief = side.point.x - centre.point.x
      assert.ok(relief > 0.011 && relief < 0.032, 'bead rib at ' + [u, v, relief])
    }
  }
  for (const u of [0, 135, 167, 583, 611]) {
    const surface = u === 0 ? fan : rings
    assert.ok(fringe(u, 265)?.object === surface, 'short fringe at ' + u)
    assert.ok(fringe(u, 275)?.object !== surface, 'fringe below fascia at ' + u)
  }
  for (const u of [90, 234, 514]) {
    const hit = fringe(u, 265)
    assert.ok(hit && hit.object !== rings && hit.object !== fan, 'closed gap at ' + u)
  }
  for (const [u, y] of [
    [-0.27, 3.22],
    [0, 3.5],
    [0.27, 3.22],
    [0, 2.9],
  ])
    assert.ok(probe(u, y)?.object === fan, 'missing blade at ' + [u, y])
  assert.ok(probe(0, 3.12)?.object !== fan, 'filled the central gap')
})

test('A45587S · twin beaded scrolls turn into the adjacent lower field', () => {
  const scene = new T.Scene()
  pomoneGarden(scene, new T.Texture(), new T.MeshStandardMaterial(), new T.Texture())
  const g = scene.getObjectByName('Gallery').children[0].geometry
  const pos = g.attributes.position
  // Use the rectified June chart in the plane of the metalwork. These
  // lower diagonal contacts are missed by three separate circular hoops.
  for (const [x, y] of [
    [160, 127],
    [600, 129],
    [178, 42],
    [285, 89],
    [347, 206],
    [392, 241],
    [457, 197],
    [581, 44],
    [475, 91],
    [413, 208],
    [368, 243],
    [303, 199],
  ]) {
    let d = Infinity
    for (let j = 0; j < pos.count; j++) {
      if (pos.getZ(j) < 0.372) continue
      d = Math.min(d, Math.hypot((pos.getX(j) * 790) / 4.54 - x, ((5.9 - pos.getY(j)) * 287) / 1.65 - y))
    }
    assert.ok(d < 14, [x, y, d].join(', '))
  }
})

test('Gallery · the same first three bays register on June and the October return', () => {
  const scene = new T.Scene()
  pomoneGarden(scene, new T.Texture(), new T.MeshStandardMaterial(), new T.Texture())
  flush(scene, null)
  scene.updateMatrixWorld()
  const [, , caps] = scene.getObjectByName('Gallery').children
  const mat = new T.Matrix4()
  // Sept is an estimated lens, calibrated to the hall, urns and gallery.
  // Use it as a check on the bay sequence, not as another registered match.
  const sept = {
    x: 14.031,
    z: 162.077,
    eye: 1.494,
    yaw: 29.208,
    pitch: 0.086,
    fov: 41.163,
    shift: 0.056,
    aspect: 2560 / 1900,
  }
  for (const [id, refs] of [
    [
      'A45587S',
      [
        [1, 1882, 994, 1204],
        [2, 2135, 924, 1164],
        [3, 2480, 834, 1115],
      ],
    ],
    [
      'A47096S',
      [
        [1, 1899, 813, 942],
        [2, 2089, 791, 927],
        [3, 2303, 766, 913],
      ],
    ],
    [
      'A47152S',
      [
        [0, 288, 1062, 1257],
        [6, 177, 1076, 1266],
      ],
    ],
  ]) {
    const m = id === 'A47096S' ? sept : matches.find((m) => m.id === id)
    const camera = new T.PerspectiveCamera(m.fov, m.aspect, 0.12, 2500)
    camera.position.set(m.x, m.eye, m.z)
    camera.rotation.set(m.pitch * rad, -m.yaw * rad, 0, 'YXZ')
    camera.projectionMatrix.elements[9] = m.shift * 2
    camera.updateMatrixWorld()
    const errors = []
    for (const [i, u, roof, fan] of refs) {
      caps.getMatrixAt(i, mat)
      mat.premultiply(caps.matrixWorld)
      for (const [y, z, v] of [
        [6.01, 0.365, roof],
        [3.737, 0.307, fan],
      ]) {
        const p = new T.Vector3(0, y, z).applyMatrix4(mat).project(camera)
        errors.push(Math.hypot(1280 * (1 + p.x) - u, 950 * (1 - p.y) - v))
      }
      // Verify that the axis still carries a visible hanging tip at each pier.
      const dir = new T.Vector3(0, 3.56, 0.5).applyMatrix4(mat).sub(camera.position).normalize()
      const hit = new T.Raycaster(camera.position, dir).intersectObject(scene, true)[0]
      assert.ok(hit?.object === caps && hit.instanceId === i, id + ' occluded capital ' + i)
    }
    const rms = Math.sqrt(errors.reduce((v, r) => v + r * r, 0) / errors.length)
    console.log(id, 'pier axes RMS', rms.toFixed(1), 'worst', Math.max(...errors).toFixed(1))
    assert.ok(rms < 20 && Math.max(...errors) < 26)
  }
})

test('Gallery · the returned frontage bears on the terrace through to the end block', () => {
  const scene = new T.Scene()
  pomoneGarden(scene, new T.Texture(), new T.MeshStandardMaterial(), new T.Texture())
  flush(scene, null)
  scene.updateMatrixWorld()
  // Looking toward the entrance from the river. Sample each side
  // of the former x60.47 seam and the outer masonry at the far end.
  const ray = new T.Raycaster(new T.Vector3(), new T.Vector3(0, 0, 1), 0, 2)
  for (const x of [59.6, 61.65, 61.69, 62.55, 64.9, 65.6, 68.1])
    for (const y of [0.02, 0.62]) {
      ray.ray.origin.set(x, y, 107.5)
      const hit = ray.intersectObject(scene, true)[0]
      assert.ok(hit && hit.point.z < 108.58, 'open return undercut at ' + [x, y])
    }
  ray.ray.direction.z = -1
  for (const x of [58.38, 59.6, 60.9, 61.65])
    for (const y of [5.35, 6.17, 7.14]) {
      ray.ray.origin.set(x, y, 140.5)
      const hit = ray.intersectObject(scene, true)[0]
      assert.ok(hit && hit.point.z > 139.4, 'open south header at ' + [x, y])
    }
})

test('Gallery · both beaded hooks stay above the tie across the main run and short return', () => {
  const scene = new T.Scene()
  pomoneGarden(scene, new T.Texture(), new T.MeshStandardMaterial(), new T.Texture())
  flush(scene, new T.MeshStandardMaterial())
  scene.updateMatrixWorld()
  const [, , capitals] = scene.getObjectByName('Gallery').children
  const ray = new T.Raycaster()
  const mat = new T.Matrix4()
  for (let i = 0; i < capitals.count; i++) {
    capitals.getMatrixAt(i, mat)
    mat.premultiply(capitals.matrixWorld)
    ray.ray.direction.set(0, 0, -1).transformDirection(mat)
    // A47099 and A47152S resolve two bead tracks separated by visible ribbon.
    for (const y of [4.76, 4.86, 4.98]) {
      for (const x of [-0.39, -0.23, -0.08]) {
        ray.ray.origin.set(x, y, 0.7).applyMatrix4(mat)
        const hit = ray.intersectObject(scene, true)[0]
        assert.ok(hit && (hit.object === capitals) === (x !== -0.23), 'hook at ' + [i, x, y])
      }
    }
  }
})
test('Gallery · four by five light grille between clustered ends', () => {
  const scene = new T.Scene()
  pomoneGarden(scene, new T.Texture(), new T.MeshStandardMaterial(), new T.Texture())
  flush(scene, null)
  scene.updateMatrixWorld()
  const [, , relief] = scene.getObjectByName('Gallery').children
  const matrix = new T.Matrix4()
  for (const [id, z, rowPitch, shaftPitch] of [
    ['A45587S', 127.336, 19, 7.4],
    ['A47152S', 109.63, 13, 7],
  ]) {
    const m = matches.find((match) => match.id === id)
    const camera = new T.PerspectiveCamera(m.fov, m.aspect, 0.12, 2500)
    camera.position.set(m.x, m.eye, m.z)
    camera.rotation.set(m.pitch * rad, -m.yaw * rad, 0, 'YXZ')
    camera.projectionMatrix.elements[9] = 2 * m.shift
    camera.updateMatrixWorld()
    const rows = [],
      shafts = []
    scene.traverse((mesh) => {
      if (!mesh.isInstancedMesh || mesh.geometry.type !== 'BoxGeometry') return
      mesh.geometry.computeBoundingBox()
      for (let i = 0; i < mesh.count; ++i) {
        mesh.getMatrixAt(i, matrix)
        const b = mesh.geometry.boundingBox.clone().applyMatrix4(matrix.premultiply(mesh.matrixWorld))
        const p = b.getCenter(new T.Vector3())
        if (Math.abs(p.z - z) > 0.22 || Math.abs(p.x - 57.54) > 0.08 || p.y < 1.62 || p.y > 3.35)
          continue
        const d = b.getSize(new T.Vector3())
        if (d.y < 0.06 && d.z > 0.25) rows.push(b)
        if (d.z < 0.05 && d.y > 0.75) shafts.push(b)
      }
    })
    assert.equal(rows.length, 6)
    assert.equal(shafts.length, 5)
    for (const row of rows) for (const shaft of shafts) assert.ok(row.intersectsBox(shaft))
    for (const [bars, k, scale, expected] of [
      [rows, 'y', 950, rowPitch],
      [shafts, 'x', 1280, shaftPitch],
    ]) {
      const u = bars
        .map((b) => scale * b.getCenter(new T.Vector3()).project(camera)[k])
        .sort((a, b) => a - b)
      for (let j = 1; j < u.length; ++j)
        assert.ok(
          Math.abs(u[j] - u[j - 1] - expected) < 1.5,
          id + ' ' + k + ' pitch ' + (u[j] - u[j - 1]),
        )
    }
    // Physical first hit, beneath the fan and just above the plinth.
    const ray = new T.Raycaster(new T.Vector3(), new T.Vector3(1, 0, 0), 0, 2)
    for (const y of [1.86, 3.32]) {
      ray.ray.origin.set(56.2, y, z)
      const hit = ray.intersectObject(scene, true)[0]
      assert.equal(hit?.object === relief, true, 'missing clustered end ' + [z, y])
    }
  }
  // The oblique A47099 crops the fourth channel. Check the full opening
  // sequence seen in A47096S (x2298, 2302, 2306, 2310) and both October plates.
  const ray = new T.Raycaster(new T.Vector3(), new T.Vector3(), 0, 1)
  const inv = new T.Matrix4()
  const probe = (u, y) => {
    ray.ray.origin.set(u, y, 0.85).applyMatrix4(matrix)
    const hit = ray.intersectObject(scene, true)[0]
    assert.ok(hit, 'open back in gallery light')
    return hit.point.applyMatrix4(inv).z
  }
  assert.equal(relief.count, 7)
  for (let i = 0; i < relief.count; i++) {
    relief.getMatrixAt(i, matrix)
    inv.copy(matrix.premultiply(relief.matrixWorld)).invert()
    ray.ray.direction.set(0, 0, -1).transformDirection(matrix)
    for (let row = 0; row < 5; row++) {
      const y = 2.117 + 0.147 * row
      for (let col = 0; col < 4; col++) {
        const x = 0.079 * (col - 1.5)
        const z = probe(x, y)
        assert.ok(z > 0.35 && z < 0.357, 'occluded or unbacked light')
        for (const s of [-1, 1]) {
          assert.ok(probe(x + s * 0.0395, y) > z + 0.014, 'missing upright')
          assert.ok(probe(x, y + s * 0.0735) > z + 0.02, 'missing crossbar')
        }
      }
    }
    // A47099 and the October pair. A deep box remains visible between
    // the inner drops, which end higher than the two outer tips.
    const box = probe(0, 3.19)
    assert.ok(box > 0.59 && box < 0.65, 'upper casing absent or buried')
    for (const s of [-1, 1]) {
      assert.ok(probe(s * 0.105, 3.19) > box + 0.05, 'missing inner drop')
      assert.ok(Math.abs(probe(s * 0.105, 3.105) - box) < 0.01, 'inner drop too long')
      assert.ok(probe(s * 0.22, 3.15) < 0.35 && probe(s * 0.29, 3.105) > 0.55, 'outer tip lost')
      assert.ok(probe(s * 0.19, 2.4) > 0.38, 'missing folded margin')
      for (const y of [1.89, 1.94, 1.99]) {
        assert.ok(probe(s * 0.02, y) > 0.364, 'empty centre below the grille')
      }
      assert.ok(probe(s * 0.036, 2.043) > 0.378, 'bottom rail hidden')
      const hub = probe(s * 0.108, 2.868)
      assert.ok(hub > 0.355 && probe(s * 0.17, 2.868) > hub + 0.04, 'missing hollow centre')
    }
  }
})
test('Gallery · ribbed rolled head and five projecting collars on each engaged side', () => {
  const scene = new T.Scene()
  pomoneGarden(scene, new T.Texture(), new T.MeshStandardMaterial(), new T.Texture())
  flush(scene, new T.MeshStandardMaterial())
  scene.updateMatrixWorld()
  const [head, , sides] = scene.getObjectByName('Gallery').children
  const ray = new T.Raycaster()
  const matrix = new T.Matrix4()
  function probe(mesh, i, from, direction) {
    mesh.getMatrixAt(i, matrix)
    matrix.premultiply(mesh.matrixWorld)
    ray.ray.origin.set(...from).applyMatrix4(matrix)
    ray.ray.direction.set(...direction).transformDirection(matrix)
    const hit = ray.intersectObject(scene, true)[0]
    assert.ok(hit?.object === mesh, 'missed profile ' + [i, from])
    return hit.point.applyMatrix4(matrix.invert())
  }
  for (let i = 0; i < sides.count; ++i) {
    for (const s of [-1, 1]) {
      const flank = (y, z) => s * probe(sides, i, [s * 0.73, y, z], [-s, 0, 0]).x
      // A47099 near pier x1920. The further one at x1212 has the same
      // five narrow bands at a reduced pitch. Stay inside the plinth.
      for (let j = 0; j < 5; j++) {
        const y = 3.273 + j * 0.196
        const band = flank(y, 0.111)
        const inner = flank(y - 0.08, 0.111)
        assert.ok(band < 0.65 && inner > 0.62 && band > inner + 0.003)
        assert.ok(inner > flank(y - 0.08, 0.219) + 0.015)
      }
    }
  }
  for (let i = 0; i < head.count; ++i) {
    const soffit = (x, z) => probe(head, i, [x, 3.9, z], [0, 1, 0]).y
    assert.ok(soffit(2.27, 0.157) + 0.05 < soffit(2.27, 0.29))
    for (let j = 0; j < 14; ++j) {
      const x = 0.64 + (3.26 * (j + 0.5)) / 14
      assert.ok(soffit(x, 0.2) + 0.002 < soffit(x + 0.05, 0.2))
    }
  }
})

test('Gallery · June light through the return and October roof at the north end', () => {
  const scene = new T.Scene()
  pomoneGarden(scene, new T.Texture(), new T.MeshStandardMaterial(), new T.Texture())
  flush(scene, null)
  scene.updateMatrixWorld()
  const ray = new T.Raycaster()
  function hit(camera, u, v) {
    ray.setFromCamera(new T.Vector2(u / 1280 - 1, 1 - v / 950), camera)
    return ray.intersectObject(scene, true)[0]
  }
  const june = lens('A45587S')
  // Light in the side bay, with an opaque surround. Native photos include
  // distant structures not present in this isolated garden.
  for (const v of [1278, 1330, 1380]) {
    for (const u of [1805, 1830, 1850]) assert.ok(!hit(june, u, v), 'closed return at ' + [u, v])
    for (const u of [1790, 1890]) assert.ok(hit(june, u, v), 'missing jamb at ' + [u, v])
  }
  for (const v of [1220, 1415]) assert.ok(hit(june, 1845, v), 'missing head or sill')
  // The October hip does not rise above the long coping in the June plate.
  for (const [camera, edge] of [
    [
      june,
      [
        [1850, 1001],
        [1910, 985],
        [1950, 975],
        [2010, 959],
        [2050, 948],
      ],
    ],
    [
      lens('A47152S'),
      [
        [202, 1041],
        [228, 1033],
        [264, 1035],
        [300, 1039],
        [330, 1048],
      ],
    ],
  ]) {
    for (const [u, v] of edge)
      assert.ok(!hit(camera, u, v - 6) && hit(camera, u, v + 6), 'roof edge at ' + [u, v])
  }
})

test('Sauvage · the ceiling rolls down to the shops and carries recessed red courses', () => {
  const scene = new T.Scene()
  pomoneGarden(scene, new T.Texture(), new T.MeshStandardMaterial(), new T.Texture())
  flush(scene, null)
  scene.updateMatrixWorld()
  const ray = new T.Raycaster(new T.Vector3(), new T.Vector3(0, 1, 0), 0, 3)
  for (const z of [112.58, 118.48, 124.38, 130.28, 136.19]) {
    function ceiling(x) {
      ray.ray.origin.set(x, 2.5, z)
      const hit = ray.intersectObject(scene, true)[0]
      assert.ok(hit && hit.point.y > 4.3, 'open or blocked soffit at ' + [x, z])
      return hit.point.y
    }
    for (const x of [58.845, 60.015]) {
      const y = ceiling(x)
      assert.ok(y > ceiling(x - 0.12) + 0.01 && y > ceiling(x + 0.12) + 0.01)
    }
    let y = ceiling(60.7)
    for (let x = 60.71; x <= 61.43; x += 0.01) {
      const next = ceiling(x)
      assert.ok(next < y + 0.008 && next > y - 0.07, 'gap in rear cove at ' + [x, z])
      y = next
    }
    assert.ok(y < 4.62)
  }
})
