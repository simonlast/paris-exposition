// Count unique arrays once, including shared LOD vertices and instance buffers.
// Texture pixels and driver allocations are outside this geometry budget.
import * as T from 'three'
import { readFile } from 'node:fs/promises'
import { checkGalleryRoof } from '../tests/galleryRoof.mjs'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
const server = await createServer({
  server: { middlewareMode: true, hmr: false },
  optimizeDeps: { noDiscovery: true },
})
const mod = (file) => server.ssrLoadModule('/src/' + file + '.ts')
T.TextureLoader.prototype.loadAsync = async () => new T.Texture()
const point = new T.Vector3()
function measure(scene) {
  const arrays = new Set(),
    buffers = new Set(),
    geometries = new Set()
  let bytes = 0,
    allocated = 0,
    objects = 0
  scene.traverse((o) => {
    const g = o.geometry
    if (!g) return
    objects++
    for (const a of [...Object.values(g.attributes), g.index, o.instanceMatrix, o.instanceColor]) {
      if (!a || arrays.has(a.array)) continue
      arrays.add(a.array)
      bytes += a.array.byteLength
      if (!buffers.has(a.array.buffer)) {
        buffers.add(a.array.buffer)
        allocated += a.array.buffer.byteLength
      }
    }
    if (geometries.has(g)) return
    geometries.add(g)
    const pos = g.attributes.position
    if (!g.boundingSphere) g.computeBoundingSphere()
    for (let i = 0; i < pos.count; i++) {
      point.fromBufferAttribute(pos, i)
      if (
        !(g.boundingSphere.distanceToPoint(point) <= 1e-5) ||
        (g.boundingBox && !(g.boundingBox.distanceToPoint(point) <= 1e-5))
      )
        throw Error('Invalid bounds on ' + (o.name || g.type) + ' at vertex ' + i)
    }
  })
  return { objects, shapes: geometries.size, bytes, allocated }
}
try {
  const { streetMaterials } = await mod('streetMaterials')
  const m = await streetMaterials()
  const { street } = await mod('street')
  const { pylon } = await mod('pylon')
  const { quay } = await mod('quay')
  const { britishLantern } = await mod('britishLantern')
  const { bridgeLights } = await mod('bridgeLights')
  const scene = new T.Scene()
  const { decodeGilding } = await mod('gilding')
  const gilding = await readFile(new URL('../src/gilding.bin', import.meta.url))
  pylon(
    scene,
    m.stucco,
    decodeGilding(gilding.buffer.slice(gilding.byteOffset, gilding.byteOffset + gilding.byteLength)),
  )
  quay(scene, m.stucco)
  britishLantern(scene)
  street(scene, m)
  checkGalleryRoof(scene)
  // The lowered southern return must meet the crown and the far pier.
  // A test along just the two openings misses the slit behind the last rib.
  const ray = new T.Raycaster()
  ray.layers.set(2)
  for (const [jamb, direction] of [
    [45.675, -1],
    [54.075, 1],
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
  console.table({ district, lamps })
  assert.ok(
    district.bytes > 0 && district.bytes <= 40000000,
    'Check for duplicate portal grids or instance data',
  )
  assert.ok(lamps.allocated <= 10000000, 'Lamp geometry exceeds 10 MB')
} finally {
  await server.close()
}
