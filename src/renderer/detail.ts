import { packNormals } from '../geometry/packing.ts'
import { shareBacking, staticBatches } from './staticBatches.ts'
import * as T from 'three'
import { boxOf } from '../geometry/numbers.ts'
import { shopOccluders } from './occluders.ts'
import { hasVersions } from './joined.ts'
import { cutting } from './cutting.ts'
import { cornersOf } from './later.ts'

// The main view uses the city (0), both rows (1,2) and glass (3).
// Reflection cameras see the same rows on 4 and 5.
export const reflectedRow = (row: number) => row + 3

// A mirror may trigger a pending sun shadow before the first eye pass.
// Select eye-only LODs first so the shadow and colour use the same geometry.
// Photo visits must neither inherit nor advance a live walk's hysteresis.
export function eyeDetail(scene: T.Scene, layer: number) {
  const items: { lod: T.LOD; walk: number }[] = []
  scene.traverse((object) => {
    const lod = object as T.LOD
    if (!lod.isLOD || !lod.autoUpdate || !lod.layers.isEnabled(layer)) return
    lod.autoUpdate = false
    items.push({ lod, walk: 0 })
  })
  let reset = true
  return (camera: T.PerspectiveCamera, fixed: boolean) => {
    for (const item of items) {
      const { lod } = item
      if (fixed || reset) {
        const initial = fixed ? 0 : item.walk
        for (let i = 0; i < lod.levels.length; i++) lod.levels[i].object.visible = i === initial
      }
      lod.update(camera)
      if (!fixed) item.walk = lod.getCurrentLevel()
    }
    reset = fixed
  }
}

// From the height of the map most fittings are smaller than a pixel. Take the
// finest ones out of the frame as the eye climbs, and return them on the way
// down. Planting stays, since a bed of small leaves still colours the ground.
// Courts, and whatever stands in them, come in once the eye clears the trees.
export function aerialDetail(scene: T.Scene) {
  const above: { mesh: T.Object3D; mask: number }[] = []
  scene.traverse((mesh) => {
    if (mesh.userData.fromAir) above.push({ mesh, mask: mesh.layers.mask })
  })
  let risen = true
  const items: { mesh: T.Mesh; size: number; mask: number }[] = []
  const box = new T.Vector3()
  scene.traverse((object) => {
    const mesh = object as T.Mesh
    if (!mesh.isMesh) return
    const material = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material
    if (material.alphaTest > 0 || material.alphaToCoverage || material.name.startsWith('Garden')) return
    const { geometry } = mesh
    boxOf(geometry).getSize(box)
    const field = (mesh as T.InstancedMesh).isInstancedMesh ? (mesh as T.InstancedMesh) : undefined
    const e = field ? field.instanceMatrix.array : mesh.matrixWorld.elements
    let size = 0
    for (let k = 0; k < (field ? field.count * 16 : 16); k += 16)
      size = Math.max(
        size,
        box.x * Math.hypot(e[k], e[k + 1], e[k + 2]),
        box.y * Math.hypot(e[k + 4], e[k + 5], e[k + 6]),
        box.z * Math.hypot(e[k + 8], e[k + 9], e[k + 10]),
      )
    size *= field ? mesh.matrixWorld.getMaxScaleOnAxis() : 1
    // An empty matrix belongs to a moving part that has yet to be placed.
    // Carved panels hold far more than their few pixels can show, unless drawn in pieces.
    if (size < 5 && !cutting) size *= Math.min(1, 1500 / (cornersOf(geometry) / 3))
    if (size && size < 0.8) items.push({ mesh, size, mask: 0 })
  })
  items.sort((a, b) => a.size - b.size)
  let hidden = 0
  return (height: number) => {
    if (risen !== height > 12) {
      risen = !risen
      for (const { mesh, mask } of above) mesh.layers.mask = risen ? mask : 0
    }
    const least = height < 120 ? 0 : height * 0.0012
    while (hidden < items.length && items[hidden].size < least) {
      const item = items[hidden++]
      item.mask = item.mesh.layers.mask
      item.mesh.layers.mask = 0
    }
    while (hidden && items[hidden - 1].size >= least) {
      const item = items[--hidden]
      item.mesh.layers.mask = item.mask
    }
  }
}

// The carved panels already share full-grid indices. Their reduced
// topology is identical too, but their individual errors can differ.
const grids = new WeakMap<
  T.BufferAttribute,
  { w: number; h: number; step: number; index: T.BufferAttribute }
>()

// Reuse the exact vertices, normals and edge coordinates. Measure the
// deviation at omitted vertices from the triangles that replace them.
export function reduceGrid(grid: T.PlaneGeometry, step: number) {
  const { widthSegments: w, heightSegments: h } = grid.parameters
  const coarse = new T.BufferGeometry()
  for (const [name, attr] of Object.entries(grid.attributes)) coarse.setAttribute(name, attr)
  const { collapse: shift, target, normal: n, color: c } = grid.attributes
  // A rising rim uses the top-left to bottom-right diagonal. Mirror
  // barycentric u and the corners together so both levels use that cut.
  const rising = grid.index?.getX(2) === w + 2
  const previous = grid.index && grids.get(grid.index)
  const shared =
    previous && previous.w === w && previous.h === h && previous.step === step ? previous.index : null
  const index: number[] = [],
    p = grid.attributes.position
  const delta = new T.Vector3(),
    sample = new T.Vector3(),
    point = new T.Vector3()
  for (let y = 0; y < h; y += step)
    for (let x = 0; x < w; x += step) {
      const a = y * (w + 1) + x,
        dx = Math.min(step, w - x),
        dy = Math.min(step, h - y),
        b = a + dy * (w + 1)
      if (!shared) {
        if (rising) index.push(a, b, b + dx, a, b + dx, a + dx)
        else index.push(a, b, a + dx, b, b + dx, a + dx)
      }

      // Adjacent cells interpolate their common edge identically. Visit
      // each omitted vertex once. Leave all shared vertices untouched.
      for (let j = y ? 1 : 0; j <= dy; j++)
        for (let i = x ? 1 : 0; i <= dx; i++) {
          if ((i === 0 || i === dx) && (j === 0 || j === dy)) continue
          const u = (rising ? dx - i : i) / dx,
            v = j / dy,
            first = u + v <= 1
          const o = first ? (rising ? a + dx : a) : rising ? b : b + dx,
            l = rising ? a : a + dx,
            bottom = rising ? b + dx : b,
            k = a + i + j * (w + 1)
          const q = Math.abs(1 - u - v),
            r = first ? u : 1 - v,
            s = first ? v : 1 - u
          sample.fromBufferAttribute(p, o).multiplyScalar(q)
          sample.addScaledVector(point.fromBufferAttribute(p, l), r)
          sample.addScaledVector(point.fromBufferAttribute(p, bottom), s)
          sample.sub(point.fromBufferAttribute(p, k))
          if (shift) {
            shift.setXY(k, sample.y, sample.z)
            target.setXYZW(
              k,
              q * n.getX(o) + r * n.getX(l) + s * n.getX(bottom),
              q * n.getY(o) + r * n.getY(l) + s * n.getY(bottom),
              q * n.getZ(o) + r * n.getZ(l) + s * n.getZ(bottom),
              q * c.getX(o) + r * c.getX(l) + s * c.getX(bottom),
            )
          }
          delta.x = Math.max(delta.x, Math.abs(sample.x))
          delta.y = Math.max(delta.y, Math.abs(sample.y))
          delta.z = Math.max(delta.z, Math.abs(sample.z))
        }
    }
  coarse.setIndex(shared ?? index)
  if (!shared && grid.index) grids.set(grid.index, { w, h, step, index: coarse.index! })
  return { coarse, delta, step }
}

const bulb = new T.OctahedronGeometry()
// A carved grid without what it needs to fold into a simpler one, and the rows of it
// that are drawn.
const flats = new WeakMap<T.BufferGeometry, T.BufferGeometry>()
function unfolded(full: T.PlaneGeometry, rows?: readonly [number, number]) {
  let flat = flats.get(full)
  if (!flat) {
    flat = new T.BufferGeometry()
    flat.index = full.index
    const { collapse: _by, target: _to, handoff: _when, ...rest } = full.attributes
    flat.attributes = rest
    flat.boundingBox = full.boundingBox
    flat.boundingSphere = full.boundingSphere
    flats.set(full, flat)
  }
  if (!rows) return flat
  const cut = new T.BufferGeometry()
  cut.index = flat.index
  cut.boundingBox = flat.boundingBox
  cut.boundingSphere = flat.boundingSphere
  cut.attributes = flat.attributes
  const { widthSegments: w } = full.parameters
  cut.setDrawRange(6 * w * rows[0], 6 * w * (rows[1] - rows[0]))
  return cut
}
const levels = new WeakMap<T.BufferGeometry, ReturnType<typeof reduceGrid>>()
function lower(g: T.BufferGeometry, tiny: boolean) {
  if (tiny) return { coarse: bulb, delta: new T.Vector3(0.45, 0.45, 0.45), step: 1 }
  // A casting that brings its own simpler shape.
  const own = g.userData.coarse as { shape: T.BufferGeometry; off: number } | undefined
  if (own) return { coarse: own.shape, delta: new T.Vector3(0, own.off, 0), step: 1 }
  if (
    !(g instanceof T.PlaneGeometry) ||
    g.parameters.widthSegments < 64 ||
    g.parameters.heightSegments < 60
  )
    return
  if (!levels.has(g)) {
    // Broad carved grids have millimetre ridges. Skip only alternate
    // vertices there so an oblique view can retain both sides of a lip.
    const width = g.parameters.widthSegments
    const step =
      g.userData.step ??
      (g.hasAttribute('collapse') ? (width >= 256 ? 2 : 3) : Math.max(3, Math.ceil(width / 50)))
    levels.set(g, reduceGrid(g, step))
  }
  return levels.get(g)
}

type Level = {
  mesh: T.InstancedMesh
  full: T.BufferGeometry
  coarse: T.BufferGeometry
  error: number
  low: boolean
  transfer?: T.InstancedBufferAttribute
}
export function detailSet(scene: T.Scene) {
  const levels: Level[] = []
  const walls = shopOccluders()
  const bounds = staticBatches(walls, scene)
  function register(
    mesh: T.InstancedMesh,
    row: number,
    tiny: boolean,
    rows?: readonly [number, number],
  ) {
    walls.register(mesh)
    const layer = reflectedRow(row)
    let full = mesh.geometry
    if (cutting && !tiny) {
      if (full.attributes.collapse) mesh.geometry = unfolded(full as T.PlaneGeometry, rows)
      bounds(mesh)
      mesh.layers.enable(layer)
      return
    }
    const level = lower(full, tiny)
    bounds(mesh, level?.coarse)
    if (!level) {
      mesh.layers.enable(layer)
      return
    }
    const { delta, step } = level
    let coarse = level.coarse
    // Batch spheres can span several shop bays. Use the same nearest
    // depth for the transition and the index choice. Keep the vertex
    // arrays shared. Only the scalar weight belongs to this batch.
    let transfer: T.InstancedBufferAttribute | undefined
    if (full.attributes.collapse) {
      const still = coarse.attributes.handoff
      if (still instanceof T.InstancedBufferAttribute)
        still.meshPerAttribute = Math.max(still.meshPerAttribute, mesh.count)
      const view = new T.BufferGeometry()
      view.index = full.index
      view.attributes = { ...full.attributes }
      view.boundingBox = full.boundingBox
      if (!full.boundingSphere) full.computeBoundingSphere()
      view.boundingSphere = full.boundingSphere
      transfer = new T.InstancedBufferAttribute(new Float32Array(1), 1, false, mesh.count)
      view.setAttribute('handoff', transfer)
      if (rows) {
        // Draw contiguous rows of a shared relief. The full and reduced
        // cuts must land on precisely the same horizontal grid lines.
        const { widthSegments: w, heightSegments: h } = (full as T.PlaneGeometry).parameters
        const [a, b] = rows
        if (a < 0 || b > h || a >= b || a % step || b % step) throw Error('Misaligned grid cut')
        const reduced = new T.BufferGeometry()
        reduced.index = coarse.index
        reduced.attributes = coarse.attributes
        const pitch = 6 * Math.ceil(w / step)
        reduced.setDrawRange((a / step) * pitch, ((b - a) / step) * pitch)
        view.setDrawRange(6 * w * a, 6 * w * (b - a))
        coarse = reduced
      }
      mesh.geometry = view
      full = view
    }
    const other = new T.InstancedMesh(coarse, mesh.material, mesh.count)
    other.instanceMatrix = mesh.instanceMatrix
    other.instanceColor = mesh.instanceColor
    other.receiveShadow = true
    other.layers.set(layer)
    bounds(other)
    shareBacking(mesh, other)
    scene.add(other)
    const scale = new T.Vector3(),
      matrix = new T.Matrix4()
    let error = 0
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix)
      error = Math.max(error, scale.setFromMatrixScale(matrix).multiply(delta).length())
    }
    mesh.computeBoundingSphere()
    // The same change, at 0.8 of a pixel, for each copy by itself.
    if (!transfer) hasVersions(mesh, { shapes: [full, coarse], cells: [0, (error * 2 * 0.9) / 0.8] })
    levels.push({ mesh, full, coarse, error, low: false, transfer })
  }
  // A crop changes the effective focal length, even at constant eye distance.
  // Hysteresis avoids alternating indices at the boundary on small movements.
  function select(eye: T.PerspectiveCamera, height: number, fixed = false) {
    const focal = eye.projectionMatrix.elements[5] * height * 0.5
    const forward = eye.getWorldDirection(new T.Vector3())
    const origin = eye.position.dot(forward)
    for (const entry of levels) {
      const bounds = entry.mesh.boundingSphere!
      const near = forward.dot(bounds.center) - origin - bounds.radius
      const px = (focal * entry.error) / Math.max(eye.near, near)
      // The vertical casts arrive at the reduced surface at 0.86px.
      // Keep a deadband before swapping indices to avoid tiny jitters.
      const restore = entry.transfer ? 0.86 : 1
      if (entry.transfer) {
        const weight = Math.fround(1 - T.MathUtils.smoothstep(px, restore, 1.025))
        if (entry.transfer.getX(0) !== weight) {
          entry.transfer.setX(0, weight)
          entry.transfer.needsUpdate = true
        }
      }
      // Reproduce a fresh view on a registered plate, without changing
      // which way a live walk entered the transition band.
      const low = px < (!fixed && entry.low ? restore : 0.8)
      if (!fixed) entry.low = low
      entry.mesh.geometry = low ? entry.coarse : entry.full
    }
  }
  return { register, select }
}

// On the vertical casts X is already linear. Fold only omitted vertices'
// Y and Z, ambient and normals toward the triangles replacing them.
// The reduced and full topologies retain the same vertex buffers.
export function folding(grid: T.PlaneGeometry, chart: 'uv' | 'xy' = 'uv') {
  packNormals(grid)
  const count = grid.attributes.position.count
  // Arch UVs are exactly position.xy, in metres. Share one immutable
  // vertex stream and reuse the freed Float32 pairs for the fold data.
  const bytes = chart === 'xy' ? grid.attributes.uv.array.buffer : new ArrayBuffer(8 * count)
  if (chart === 'xy') {
    const surface = new T.InterleavedBuffer(grid.attributes.position.array, 3)
    grid.setAttribute('position', new T.InterleavedBufferAttribute(surface, 3, 0))
    grid.setAttribute('uv', new T.InterleavedBufferAttribute(surface, 2, 0))
    new Uint8Array(bytes).fill(0)
  }
  grid.setAttribute('collapse', new T.BufferAttribute(new Int16Array(bytes, 0, 2 * count), 2, true))
  grid.setAttribute('target', new T.BufferAttribute(new Int8Array(bytes, 4 * count, 4 * count), 4, true))
  grid.setAttribute('handoff', new T.InstancedBufferAttribute(new Float32Array(1), 1))
  return grid
}
