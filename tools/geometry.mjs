import { gunzipSync } from 'node:zlib'
import { displays } from './storefront/stock.mjs'
import { linaStock } from './linaStock.mjs'
// Count unique arrays once, including shared LOD vertices and instance buffers.
// Texture pixels and driver allocations are outside this geometry budget.
import * as T from 'three'
import { measure, trackGeometry } from './geometryMemory.mjs'
import { readFile } from 'node:fs/promises'
import { checkGardenRoots } from '../tests/gardenRoots.mjs'
import { checkStandardSeats } from '../tests/standardSeats.mjs'
import { checkTreeCapacity } from '../tests/treeCapacity.mjs'
import { checkGalleryRoof } from '../tests/galleryRoof.mjs'
import { checkCastTransitions } from '../tests/castTransitions.mjs'
import { checkBankShadows } from '../tests/bank.mjs'
import { checkPalais } from '../tests/palais.mjs'
import { checkAbutmentSightlines } from '../tests/abutmentSightlines.mjs'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
const server = await createServer({
  server: { middlewareMode: true, hmr: false },
  optimizeDeps: { noDiscovery: true },
})
const mod = (file) => server.ssrLoadModule('/src/' + file + '.ts')
T.TextureLoader.prototype.loadAsync = async () => new T.Texture()
const tracker = trackGeometry()
try {
  const { streetMaterials } = await mod('streetMaterials')
  const coats = { scans: new T.Texture(), wear: new T.Texture() }
  const m = await streetMaterials(Promise.resolve(linaStock), Promise.resolve(coats), displays)
  const { street } = await mod('street')
  const { pylon } = await mod('pylon')
  const { quay } = await mod('quay')
  const { britishLantern } = await mod('britishLantern')
  const { bridgeLights } = await mod('bridgeLights')
  const scene = new T.Scene()
  const { decodeGilding } = await mod('gilding')
  const gilding = await readFile(new URL('../src/gilding.bin', import.meta.url))
  const forms = decodeGilding(
    gilding.buffer.slice(gilding.byteOffset, gilding.byteOffset + gilding.byteLength),
  )
  globalThis.window = {}
  const { decodeForms } = await mod('architectureForms')
  const { reliefTemplate } = await mod('kit')
  const data = await readFile(new URL('../src/architecture.bin', import.meta.url))
  const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))
  for (const [key, shape] of decodeForms(await new Response(stream).arrayBuffer()))
    reliefTemplate(key, shape)
  const { decodeDisplay, displayKey } = await mod('gantDisplay')
  const goods = gunzipSync(await readFile(new URL('../src/gantDisplay.bin', import.meta.url)))
  for (const [side, shape] of decodeDisplay(
    goods.buffer.slice(goods.byteOffset, goods.byteOffset + goods.byteLength),
  ))
    reliefTemplate(displayKey(side), shape)
  const { readTrees } = await mod('treeMesh')
  const wood = gunzipSync(await readFile(new URL('../src/trees.bin', import.meta.url)))
  const { district: build } = await mod('district')
  // Drawing the beds empties the list of plants, so keep a copy for the checks.
  const { seedlings } = await mod('bedding')
  const sown = seedlings(),
    plants = []
  sown.push = (...beds) => {
    plants.push(...beds.flatMap((b) => b.plants))
    return Array.prototype.push.apply(sown, beds)
  }
  const full = new T.Scene()
  const { updateLamps, advanceTrees } = build(
    full,
    m,
    {
      atlas: new T.Texture(),
      bark: new T.Texture(),
      slopes: new T.Texture(),
      plants: new Proxy({}, { get: () => new T.Texture() }),
      trees: readTrees(wood.buffer.slice(wood.byteOffset, wood.byteOffset + wood.byteLength)),
    },
    forms,
    (await mod('bridgeIron')).castIron(),
  )
  const { shopLighting } = await mod('shopLighting')
  const visibility = await readFile(new URL('../src/delza-daylight.bin', import.meta.url))
  shopLighting(
    full,
    m,
    visibility.buffer.slice(visibility.byteOffset, visibility.byteOffset + visibility.byteLength),
  )
  const assembled = measure(full, tracker)
  // Stop before the isolated controls build further copies of district parts.
  const intermediates = tracker.stop() - assembled.allocated
  checkAbutmentSightlines(full, updateLamps)
  checkBankShadows(full, (await mod('renderer/shadow')).bankOpenings)
  checkPalais(full)
  checkStandardSeats(full)
  checkGardenRoots(full, plants)
  checkTreeCapacity(full, advanceTrees)
  pylon(scene, m.stucco, forms)
  quay(scene, m.stucco)
  britishLantern(scene)
  street(scene, m)
  checkGalleryRoof(scene)
  checkCastTransitions(scene)
  // A ray entering the transom from the west cannot come back to this row.
  const { reflectedRow } = await mod('renderer/detail')
  scene.updateMatrixWorld()
  const western = scene.children.filter((o) => o.isMesh && o.layers.isEnabled(reflectedRow(2)))
  assert.ok(western.length > 0)
  for (const mesh of western)
    assert.ok(new T.Box3().setFromObject(mesh).max.x < 0, 'Reflected western row crossed the axis')
  const eye = new T.PerspectiveCamera(55, 1.6, 0.12, 2500)
  let active
  const renderer = {
    shadowMap: { needsUpdate: false, autoUpdate: false },
    domElement: { width: 1440, height: 900 },
    setRenderTarget(target) {
      if (target) active = target
    },
    render(_, mirror) {
      assert.equal(mirror.layers.isEnabled(reflectedRow(2)), eye.position.x > 0)
    },
  }
  // Plane of the glass above the DELZA door.
  const { delzaFrame } = await mod('drapery')
  const glassZ = delzaFrame.z + delzaFrame.pane
  function transom(x, z, zoom = 1, hidden = false, y = 7) {
    eye.position.set(x, y, z)
    eye.lookAt(11.25, 4.15, glassZ)
    eye.zoom = zoom
    eye.updateProjectionMatrix()
    eye.updateMatrixWorld()
    const frustum = new T.Frustum().setFromProjectionMatrix(
      new T.Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse),
    )
    active = null
    m.glass.transom.prepare(renderer, scene, eye, frustum, 'walk')
    assert.equal(m.glass.transom.material.visible, !hidden)
    if (hidden) {
      assert.equal(active, null)
      return
    }
    assert.ok(active && active.samples === 4)
    return active
  }
  const distant = transom(-103, 10.77)
  const close = transom(-103, 10.77, 5)
  assert.equal(distant.width, 64)
  assert.equal(close.width, 512)
  assert.equal(transom(11.25, 5.75), close)
  assert.equal(transom(-88, 11.29), distant)
  // Two fluted returns and their opaque backing, isolated from any
  // nearer obstacle. Check actual triangles at both viewing limits.
  const pane = scene.children.find((mesh) => mesh.material === m.glass.transom.material)
  assert.ok(pane && pane.layers.mask === 1 << 3)
  const aperture = new T.Box3().setFromObject(pane)
  const stone = scene.children.filter((mesh) => {
    if (mesh.name !== 'DELZA' || mesh.material.transparent || !mesh.material.depthWrite) return false
    if (mesh.geometry.name === 'Boutiques · carved jamb') return true
    const box = new T.Box3().setFromObject(mesh)
    return Math.abs(box.max.y - aperture.max.y - 0.134) < 0.001
  })
  assert.equal(stone.length, 3)
  const probe = new T.Raycaster()
  probe.layers.set(1)
  for (const x of [-100, 100]) {
    const d = Math.max(aperture.max.x - x, x - aperture.min.x)
    const limit = (0.425 * d) / 3.54
    for (const z of [glassZ + 0.035, glassZ + 0.999 * limit]) {
      transom(x, z, 1, true)
      for (const u of [0, 0.1, 0.29, 0.5, 0.71, 0.9, 1])
        for (const v of [0, 0.5, 1]) {
          const q = aperture.min.clone().lerp(aperture.max, u)
          q.y = T.MathUtils.lerp(aperture.min.y, aperture.max.y, v)
          const dir = q.sub(eye.position)
          probe.far = dir.length() - 0.001
          probe.set(eye.position, dir.normalize())
          assert.ok(
            probe.intersectObjects(stone, false).length,
            `Exposed DELZA return ${x},${z} at ${u},${v}`,
          )
        }
    }
    transom(x, glassZ + 1.001 * limit)
  }
  // A high eye or a near plane clipping the return voids the proof.
  transom(-100, 1, 1, false, 12)
  eye.near = 108
  transom(-100, 1)
  eye.near = 0.12
  // Return to the same position at ~22 px. Hidden zoom changes still
  // determine which of the two hysteretic targets should be current.
  assert.equal(transom(-103, 10.77), distant)
  transom(-100, 1, 3, true)
  assert.equal(transom(-103, 10.77, 1.7), close)
  transom(-100, 1, 1, true)
  assert.equal(transom(-103, 10.77, 1.7), distant)
  // The lowered southern return must meet the crown and the far pier.
  // A test along just the two openings misses the slit behind the last rib.
  const ray = new T.Raycaster()
  ray.layers.set(2)
  for (const [jamb, direction] of [
    [45.675, -1],
    [54.075, 1],
    [-40.72, 1],
    [-49.12, -1],
  ]) {
    for (const y of [3.64, 3.74, 3.84, 4.17]) {
      for (const distance of [0.06, 1.1, 2.4, 2.91, 3.02]) {
        const z = jamb + distance * direction
        ray.set(new T.Vector3(-17, y, z), new T.Vector3(1, 0, 0))
        const face = ray.intersectObjects(scene.children, false)[0]?.point
        assert.ok(face && face.x < -14.45, 'Gap in the western return at ' + [y, z])
      }
    }
  }
  const district = measure(scene)
  const lighting = new T.Scene()
  bridgeLights(lighting)
  const lamps = measure(lighting)
  // Iron is built separately from the street, like the lamps. Count the
  // backing stores as well as the ranges uploaded for the three layers.
  const { bridgeIron } = await mod('bridgeIron')
  const castings = new T.Scene()
  bridgeIron(castings)
  const iron = measure(castings)
  console.table({ district, lamps, iron, assembled })
  console.log('Intermediate geometry buffers (bytes, cumulative)', intermediates)
  assert.ok(
    assembled.bytes > district.bytes && assembled.allocated <= 500_000_000,
    'District storage exceeds 500 MB or district incomplete',
  )
  assert.ok(assembled.upload <= 500_000_000, 'District attribute uploads exceed 500 MB')
  assert.ok(
    intermediates > 0 && intermediates <= 120_000_000,
    'Check geometry construction against the 120 MB intermediate budget',
  )
  assert.ok(iron.bytes > 0 && iron.allocated <= 7000000, 'Bridge iron exceeds 7 MB')
  assert.ok(
    district.bytes > 0 && district.bytes <= 125_000_000,
    'Check for duplicate portal grids or instance data',
  )
  assert.ok(lamps.allocated <= 10000000, 'Lamp geometry exceeds 10 MB')
} finally {
  tracker.stop()
  await server.close()
}
