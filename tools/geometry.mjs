// Count unique arrays once, including shared LOD vertices and instance buffers.
// Texture pixels and driver allocations are outside this geometry budget.
import * as T from 'three'
import { assemble } from './assemble.mjs'
import { measure, trackGeometry } from './geometryMemory.mjs'
import { readFile, writeFile } from 'node:fs/promises'
import { bakeLawns, lawnsApart } from './lawnMap.mjs'
import { bakeSolids } from './solidMap.mjs'
import { gunzipSync } from 'node:zlib'
import { checkGardenRoots } from '../tests/gardenRoots.mjs'
import { checkStandardSeats } from '../tests/standardSeats.mjs'
import { checkTreeCapacity } from '../tests/treeCapacity.mjs'
import { checkSight, checkTreesClear } from '../tests/treesClear.mjs'
import { checkGalleryRoof } from '../tests/galleryRoof.mjs'
import { checkBankShadows } from '../tests/bank.mjs'
import { checkPalais } from '../tests/palais.mjs'
import { checkAbutmentSightlines } from '../tests/abutmentSightlines.mjs'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
const server = await createServer({
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
})
const mod = (file) => server.ssrLoadModule('/src/' + file + '.ts')
const tracker = trackGeometry()
try {
  const {
    scene: full,
    finishes: m,
    forms,
    beds,
    plants,
    updateLamps,
    advanceTrees,
  } = await assemble(mod)
  const { street } = await mod('places/bridge/street')
  const { pylon } = await mod('places/bridge/pylon')
  const { quay } = await mod('places/quays/quay')
  const { britishLantern } = await mod('places/britain/lantern')
  const { bridgeLights } = await mod('places/bridge/bridgeLights')
  const scene = new T.Scene()
  const { shopLighting } = await mod('places/bridge/shops/shopLighting')
  const visibility = await readFile(new URL('../src/light/delza-daylight.bin', import.meta.url))
  shopLighting(
    full,
    m,
    visibility.buffer.slice(visibility.byteOffset, visibility.byteOffset + visibility.byteLength),
  )
  const assembled = measure(full, tracker)
  // Stop before the isolated controls build further copies of district parts.
  const intermediates = tracker.stop() - assembled.allocated
  // Where visitors walk on grass. With --write the map is made again,
  // at the very end: Vite would load the changed parts of the scene afresh.
  const lawns = new URL('../src/baked/lawns.json', import.meta.url)
  const solid = await bakeSolids(full, beds, mod)
  const { text } = await bakeLawns(full, beds, mod, solid.map)
  const write = process.argv.includes('--write')
  const apart = write ? 0 : lawnsApart(text, await readFile(lawns, 'utf8'))
  assert.ok(apart < 10, `${apart.toFixed()} m² of lawn changed. Run node tools/lawns.mjs`)
  // The same for solid things off the grass.
  const solids = new URL('../src/baked/solids.json', import.meta.url)
  const known = write ? solid.text : await readFile(solids, 'utf8')
  const moved = lawnsApart(solid.text, known) + lawnsApart(solid.text, known, 1)
  assert.ok(moved < 10, `${moved.toFixed()} m² beside solid things changed. Run node tools/lawns.mjs`)
  checkAbutmentSightlines(full, updateLamps, plants)
  checkBankShadows(full, (await mod('renderer/shadow')).bankOpenings)
  checkPalais(full)
  checkStandardSeats(full)
  checkGardenRoots(full, plants)
  const { readTrees } = await mod('plants/treeMesh')
  const packed = gunzipSync(await readFile(new URL('../src/plants/trees.bin', import.meta.url)))
  const { standing } = await mod('plants/foliage')
  const crowns = readTrees(packed.buffer.slice(packed.byteOffset, packed.byteOffset + packed.byteLength))
  checkSight(
    JSON.parse(await readFile(new URL('../docs/critique/clear.json', import.meta.url), 'utf8')),
    (await mod('archive/matches')).findMatch,
    standing,
    crowns,
  )
  checkTreesClear(
    full,
    standing,
    crowns,
    JSON.parse(await readFile(new URL('../src/baked/treeTrim.json', import.meta.url), 'utf8')),
  )
  checkTreeCapacity(full, advanceTrees)
  pylon(scene, m.stucco, forms)
  quay(scene, m.stucco)
  britishLantern(scene)
  ;(await mod('marquetry/turns')).atOnce(street(scene, m))
  checkGalleryRoof(scene)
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
  const { bridgeIron } = await mod('places/bridge/bridgeIron')
  const castings = new T.Scene()
  bridgeIron(castings)
  const iron = measure(castings)
  console.table({ district, lamps, iron, assembled })
  console.log('Intermediate geometry buffers (bytes, cumulative)', intermediates)
  // All shapes at their finest, which no visitor ever holds: the page fetches only the pieces that a view
  // needs. So this is a tripwire for the build and for the files of a release, not for a visitor's memory.
  assert.ok(
    assembled.bytes > district.bytes && assembled.allocated <= 3_500_000_000,
    'District storage exceeds 3500 MB or district incomplete',
  )
  assert.ok(assembled.upload <= 3_500_000_000, 'District attribute uploads exceed 3500 MB')
  // What is made and dropped again while the scene is put together. It grows with the scene:
  // 377 MB beside 2,280 MB kept in release 35, 496 beside 2,378 in 36, in thousands of
  // small pieces with no single large waste among them. With one shape for each thing 686 beside 2,870:
  // no more is made than before (3,555 MB in all, 3,562 before), but 118 MB of simpler steps are no longer
  // kept. They only lead to the rough shape in the mirrors, and go with it.
  assert.ok(
    intermediates > 0 && intermediates <= 700_000_000,
    'Check geometry construction against the 700 MB intermediate budget',
  )
  assert.ok(iron.bytes > 0 && iron.allocated <= 10_000_000, 'Bridge iron exceeds 10 MB')
  // The street, gate and grounds of the places in their own build. 180.2 MB in release 37, whose
  // new gardens and round balusters are drawn once each.
  assert.ok(
    // By buffer: panels that are cut to some of their rows share one grid.
    district.bytes > 0 && district.allocated <= 200_000_000,
    'Check for duplicate portal grids or instance data',
  )
  assert.ok(lamps.allocated <= 10000000, 'Lamp geometry exceeds 10 MB')
  if (write) {
    await writeFile(lawns, text)
    await writeFile(solids, solid.text)
  }
} finally {
  tracker.stop()
  await server.close()
}
