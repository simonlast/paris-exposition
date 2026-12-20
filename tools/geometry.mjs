// Count unique arrays once, including shared LOD vertices and instance buffers.
// Texture pixels and driver allocations are outside this geometry budget.
import * as T from 'three'
import { readFile } from 'node:fs/promises'
import { checkGalleryRoof } from '../tests/galleryRoof.mjs'
import { checkBankShadows } from '../tests/bank.mjs'
import { checkAbutmentSightlines } from '../tests/abutmentSightlines.mjs'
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
  const forms = decodeGilding(
    gilding.buffer.slice(gilding.byteOffset, gilding.byteOffset + gilding.byteLength),
  )
  // The CPU build needs sign planes but does not rasterize the canvas labels.
  globalThis.window = {}
  globalThis.document = {
    createElement: () => ({ getContext: () => ({ fillText() {}, fillRect() {}, strokeRect() {} }) }),
  }
  const { district: build } = await mod('district')
  const full = new T.Scene()
  const { updateLamps } = build(full, m, new T.Texture(), forms)
  checkAbutmentSightlines(full, updateLamps)
  checkBankShadows(full, (await mod('renderer/shadow')).bankOpenings)
  pylon(scene, m.stucco, forms)
  quay(scene, m.stucco)
  britishLantern(scene)
  street(scene, m)
  checkGalleryRoof(scene)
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
    domElement: { width: 1440, height: 900 },
    setRenderTarget(target) {
      if (target) active = target
    },
    render(_, mirror) {
      assert.equal(mirror.layers.isEnabled(reflectedRow(2)), eye.position.x > 0)
    },
  }
  function transom(x, z, zoom = 1) {
    eye.position.set(x, 7, z)
    eye.lookAt(11.25, 4.15, -7.095)
    eye.zoom = zoom
    eye.updateProjectionMatrix()
    eye.updateMatrixWorld()
    const frustum = new T.Frustum().setFromProjectionMatrix(
      new T.Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse),
    )
    active = null
    m.glass.transom.prepare(renderer, scene, eye, frustum, 'walk')
    assert.ok(active && active.samples === 4)
    return active
  }
  const distant = transom(-103, 10.77)
  const close = transom(-103, 10.77, 5)
  assert.equal(distant.width, 64)
  assert.equal(close.width, 512)
  assert.equal(transom(11.25, 5.75), close)
  assert.equal(transom(-88, 11.29), distant)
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
  // Iron is built separately from the street, like the lamps. Count the
  // backing stores as well as the ranges uploaded for the three layers.
  const { bridgeIron } = await mod('bridgeIron')
  const castings = new T.Scene()
  bridgeIron(castings)
  const iron = measure(castings)
  console.table({ district, lamps, iron })
  assert.ok(iron.bytes > 0 && iron.allocated <= 7000000, 'Bridge iron exceeds 7 MB')
  assert.ok(
    district.bytes > 0 && district.bytes <= 40000000,
    'Check for duplicate portal grids or instance data',
  )
  assert.ok(lamps.allocated <= 10000000, 'Lamp geometry exceeds 10 MB')
} finally {
  await server.close()
}
