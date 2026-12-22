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
  checkAbutmentSightlines(full, updateLamps, plants)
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
  // Every pane on the bridge must mirror what stands opposite, so a shop with
  // clear glass of its own making fails here.
  const { shopWindows } = await mod('renderer/glass')
  const glazed = full.children.filter(
    (o) => o.isInstancedMesh && (o.material === m.secondaryGlass || o.userData.shopGlass),
  )
  const panes = glazed.reduce((sum, o) => sum + o.count, 0)
  const sheets = shopWindows(full, m.secondaryGlass, m.smudge, m.daylight)
  // The pavilions add large sheets taken out of their own shapes.
  const mirrored = sheets.reduce((sum, s) => sum + s.panes.length, 0)
  assert.ok(mirrored > panes, 'Pavilion windows without a reflection')
  const bent = Object.values(m.bent).map((b) => b.material)
  const dull = []
  full.updateMatrixWorld(true)
  full.traverse((o) => {
    const glass = o.material
    if (!o.isMesh || !glass?.transparent || glass.name === 'shop window' || bent.includes(glass)) return
    if (glass.map || glass.alphaTest || !(glass.opacity < 0.5) || glass.roughness > 0.6) return
    const box = new T.Box3().setFromObject(o),
      size = box.getSize(new T.Vector3())
    if (Math.abs(box.min.x) > 24 || Math.abs(box.min.z) > 72 || size.y < 0.6) return
    dull.push(
      [o.name || o.geometry.name || o.geometry.type, ...box.min.toArray().map((v) => v.toFixed(1))].join(
        ' ',
      ),
    )
  })
  console.log(
    `${panes} shop panes and ${mirrored - panes} pavilion faces in ${sheets.length} planes, ${bent.length} bent windows`,
  )
  assert.deepEqual(dull, [], 'Panes without a reflection')
  // A ray entering the transom from the west cannot come back to this row.
  const { reflectedRow } = await mod('renderer/detail')
  scene.updateMatrixWorld()
  const western = scene.children.filter((o) => o.isMesh && o.layers.isEnabled(reflectedRow(2)))
  assert.ok(western.length > 0)
  for (const mesh of western)
    assert.ok(new T.Box3().setFromObject(mesh).max.x < 0, 'Reflected western row crossed the axis')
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
    assembled.bytes > district.bytes && assembled.allocated <= 600_000_000,
    'District storage exceeds 600 MB or district incomplete',
  )
  assert.ok(assembled.upload <= 600_000_000, 'District attribute uploads exceed 600 MB')
  assert.ok(
    intermediates > 0 && intermediates <= 150_000_000,
    'Check geometry construction against the 150 MB intermediate budget',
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
