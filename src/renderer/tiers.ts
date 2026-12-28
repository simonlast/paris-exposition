// Distance tiers for the dense painted forms on the south esplanade.
// Each template is drawn once per tier for the eye, however many buildings use
// it. The sun gets the whole shape, and a reduced copy of every instance stands in for mirrors.
import { recordTiers } from '../loading/workshop/made.ts'
import * as T from 'three'
import { eyeCover } from './cover.ts'
import { staticBatches } from './staticBatches.ts'
import { viewHeight, type Part } from './joined.ts'

// Largest feature dropped by each tier, in metres.
export const cells = [0, 0.04, 0.1, 0.22, 0.5]

// Loose leaves, petals and tiles below the cell are thinned at random and the
// survivors enlarged to keep the covered area. Moulded surfaces are clustered
// on a grid. Single flat faces wider than the cell stay whole.
//
// A rod or a slat thinner than the grid would collapse to a line and leave a hole,
// and a thin shell would turn some of its faces round. Both are still visible, as
// a row of slats is far larger than one of them. So a surface that loses more than
// a sixth of its area takes a finer grid, and stays as it is when none will do.
export function simplify(g: T.BufferGeometry, cell: number, scale: T.Vector3) {
  const p = g.attributes.position.array as Float32Array,
    { normal, color } = g.attributes,
    index = g.index!.array
  const count = p.length / 3
  const parent = new Uint32Array(count).map((_, i) => i)
  const find = (i: number) => {
    while (parent[i] !== i) i = parent[i] = parent[parent[i]]
    return i
  }
  for (let i = 0; i < index.length; i += 3) {
    const a = find(index[i])
    parent[find(index[i + 1])] = a
    parent[find(index[i + 2])] = a
  }
  const s = [scale.x, scale.y, scale.z]
  // Bounds and triangle count of each island.
  const island = new Int32Array(count).fill(-1)
  const lo: number[] = [],
    hi: number[] = [],
    size: number[] = []
  let islands = 0
  for (let i = 0; i < count; i++) {
    const r = find(i)
    if (island[r] < 0) {
      island[r] = islands++
      lo.push(Infinity, Infinity, Infinity)
      hi.push(-Infinity, -Infinity, -Infinity)
      size.push(0)
    }
    const k = (island[i] = island[r]) * 3
    for (let a = 0; a < 3; a++) {
      const v = p[i * 3 + a] * s[a]
      lo[k + a] = Math.min(lo[k + a], v)
      hi[k + a] = Math.max(hi[k + a], v)
    }
  }
  for (let i = 0; i < index.length; i += 3) size[island[index[i]]]++
  const grow = new Float32Array(islands),
    step = new Float32Array(islands)
  for (let k = 0; k < islands; k++) {
    const e = [0, 1, 2].map((a) => hi[k * 3 + a] - lo[k * 3 + a]).sort((a, b) => b - a)
    if (e[0] < cell * 2.4 && size[k] <= 12) {
      const keep = Math.max(0.045, Math.min(1, (e[0] / (cell * 2.4)) ** 1.5))
      const roll = ((k * 2654435761) >>> 0) / 4294967296
      grow[k] = roll < keep ? Math.min(3.6, Math.sqrt(1 / keep)) : 0
    } else {
      grow[k] = 1
      if (size[k] > 12) step[k] = Math.min(cell, Math.max(e[1], e[0] * 0.2) / 3)
    }
  }
  // Island and grid cell in one integer. Every form is under 4096 cells across.
  // A grid with points at both ends of the island keeps two sides of a thin rod.
  const cellOf = (i: number, h: number, ends: boolean) => {
    const k = island[i]
    const at = (a: number) => {
      const from = lo[k * 3 + a],
        along = p[i * 3 + a] * s[a] - from
      if (!ends) return Math.floor(along / h)
      const wide = hi[k * 3 + a] - from
      return wide ? Math.round((along / wide) * Math.max(1, Math.round(wide / h))) : 0
    }
    return ((k * 4096 + at(0)) * 4096 + at(1)) * 4096 + at(2)
  }
  const own: number[][] = Array.from({ length: islands }, () => [])
  for (let i = 0; i < index.length; i += 3) if (step[island[index[i]]]) own[island[index[i]]].push(i)
  const across = (a: number, b: number, d: number, to: number[]) => {
    const u = [0, 1, 2].map((k) => (p[b * 3 + k] - p[a * 3 + k]) * s[k])
    const v = [0, 1, 2].map((k) => (p[d * 3 + k] - p[a * 3 + k]) * s[k])
    for (let k = 0; k < 3; k++) to[k] = u[(k + 1) % 3] * v[(k + 2) % 3] - u[(k + 2) % 3] * v[(k + 1) % 3]
    return Math.hypot(to[0], to[1], to[2])
  }
  const was = [0, 0, 0],
    is = [0, 0, 0]
  // The share of an island's area that still faces its own way on a grid of h.
  const left = (list: number[], h: number, ends: boolean) => {
    const first = new Map<number, number>()
    const stand = (i: number) => {
      const key = cellOf(i, h, ends),
        old = first.get(key)
      if (old === undefined) first.set(key, i)
      return old ?? i
    }
    let before = 0,
      after = 0
    for (const i of list) {
      const area = across(index[i], index[i + 1], index[i + 2], was)
      before += area
      const a = stand(index[i]),
        b = stand(index[i + 1]),
        d = stand(index[i + 2])
      if (!area || a === b || b === d || a === d) continue
      across(a, b, d, is)
      after += (was[0] * is[0] + was[1] * is[1] + was[2] * is[2]) / area
    }
    return before ? after / before : 1
  }
  const both = new Uint8Array(islands)
  for (let k = 0; k < islands; k++)
    for (let tries = 1; step[k] && left(own[k], step[k], !!both[k]) < 5 / 6; tries++) {
      if ((both[k] ^= 1)) continue
      step[k] = tries < 8 ? step[k] / 2 : 0
    }
  const to = new Int32Array(count).fill(-1)
  const seen = new Map<number, number>()
  const P: number[] = [],
    N: number[] = [],
    C: number[] = [],
    S: number[] = [],
    seams = g.getAttribute('seams')
  const vertex = (i: number) => {
    if (to[i] >= 0) return to[i]
    const k = island[i]
    if (step[k]) {
      const key = cellOf(i, step[k], !!both[k])
      const old = seen.get(key)
      if (old !== undefined) return (to[i] = old)
      seen.set(key, P.length / 3)
    }
    for (let a = 0; a < 3; a++) {
      const mid = (lo[k * 3 + a] + hi[k * 3 + a]) / 2 / (s[a] || 1)
      P.push(mid + (p[i * 3 + a] - mid) * grow[k])
    }
    // Read as numbers, as some shapes keep them packed and some do not.
    N.push(...[normal.getX(i), normal.getY(i), normal.getZ(i)].map((v) => Math.round(127 * v)), 0)
    C.push(...[color.getX(i), color.getY(i), color.getZ(i)].map((v) => Math.round(255 * v)), 255)
    if (seams) S.push(seams.getX(i), seams.getY(i), seams.getZ(i), seams.getW(i))
    return (to[i] = P.length / 3 - 1)
  }
  const tris: number[] = []
  for (let i = 0; i < index.length; i += 3) {
    if (!grow[island[index[i]]]) continue
    const a = vertex(index[i]),
      b = vertex(index[i + 1]),
      d = vertex(index[i + 2])
    if (a !== b && b !== d && a !== d) tris.push(a, b, d)
  }
  // Skip a tier that saves little.
  if (!tris.length || tris.length >= index.length * 0.75) return
  const out = new T.BufferGeometry()
  out.setAttribute('position', new T.Float32BufferAttribute(P, 3))
  out.setAttribute('normal', new T.BufferAttribute(new Int8Array(N), 4, true))
  out.setAttribute('color', new T.BufferAttribute(new Uint8Array(C), 4, true))
  if (seams) out.setAttribute('seams', new T.Float32BufferAttribute(S, 4))
  out.setIndex(tris)
  out.name = g.name
  return out
}

// Every tier of a template, finest first. A tier that saves little repeats the
// one before it. The largest size it is drawn at decides what can be dropped.
const kept = new WeakMap<T.BufferGeometry, { size: T.Vector3; shapes: T.BufferGeometry[] }>()
// Those of large shapes that come from a file of their own, such as the forms of the pavilions. Only
// the build saw them beside their tiers, so they are known by what is in them.
const ready = new Map<string, (T.BufferGeometry | undefined)[]>()
/** What a shape and its size are known by, if it is so large that its tiers take a while. */
export function formName({ name, index, attributes }: T.BufferGeometry, size: T.Vector3) {
  if (!index || index.count < 15_000) return
  const { array, count } = attributes.position
  let sum = 0
  for (let i = 0; i < array.length; i += 97) sum += array[i] * ((i % 11) - 5)
  return [name, count, index.count, sum.toFixed(3), ...size.toArray().map((v) => v.toFixed(3))].join()
}
/** Hands over such tiers, with nothing where a tier is the shape itself. */
export const tiersReady = (name: string, tiers: (T.BufferGeometry | undefined)[]) =>
  void ready.set(name, tiers)
export function tierShapes(shape: T.BufferGeometry, size: T.Vector3) {
  const known = kept.get(shape)
  // A turned instance can measure a hair off its size.
  if (known && known.size.distanceTo(size) < 1e-4) {
    recordTiers(shape, size, known.shapes, true)
    return known.shapes
  }
  const name = ready.size ? formName(shape, size) : undefined
  const brought = name && ready.get(name)
  if (brought) return brought.map((g) => g ?? shape)
  // The workshop measures the same copy a hair differently, and a hair can move a
  // corner to the next cell. Round it off, so both make the same tiers.
  const even = size.clone().multiplyScalar(1e4).round().divideScalar(1e4)
  const shapes = [shape]
  for (const cell of cells.slice(1)) {
    const last = shapes[shapes.length - 1]
    shapes.push(simplify(last, cell, even) ?? last)
  }
  recordTiers(shape, size, shapes)
  return shapes
}
// Tiers made in advance, by the workshop or by a template that knows better
// than simplify() what to leave out, for templates drawn at this size.
export function keepTiers(shape: T.BufferGeometry, size: T.Vector3, shapes: T.BufferGeometry[]) {
  kept.set(shape, { size, shapes })
}

type Form = {
  meshes: T.InstancedMesh[]
  matrix: Float32Array
  color: Float32Array
  sphere: Float32Array
  unique: Set<T.InstancedMesh>
}
const sphere = new T.Sphere(),
  centre = new T.Vector3(),
  clip = new T.Matrix4(),
  box = new T.Box3()

// Presented as a LOD so the eye's own selection updates it once a frame,
// before any shadow, mirror or colour pass.
export class Tiers extends T.LOD {
  forms: Form[] = []
  last = new T.Matrix4().multiplyScalar(0)
  view = new T.Frustum()
  bounds = staticBatches()
  eyeLayer: number
  constructor(eyeLayer: number) {
    super()
    this.eyeLayer = eyeLayer
    this.layers.enable(eyeLayer)
  }
  pool(
    scene: T.Object3D,
    shape: T.BufferGeometry,
    material: T.Material,
    matrix: T.Matrix4[],
    colors: T.Color[],
    sunLayer: number,
    mirrorLayer: number,
  ) {
    // Neighbours stay together, so the sun can drop the far end of a run.
    const order = matrix.map((_, i) => i).sort((a, b) => matrix[a].elements[14] - matrix[b].elements[14])
    const size = new T.Vector3(),
      one = new T.Vector3()
    for (const m of matrix) size.max(one.setFromMatrixScale(m))
    const shapes = tierShapes(shape, size)
    if (!shape.boundingSphere) shape.computeBoundingSphere()
    const n = matrix.length
    const form: Form = {
      meshes: [],
      matrix: new Float32Array(n * 16),
      color: new Float32Array(n * 3),
      sphere: new Float32Array(n * 4),
      unique: new Set(),
    }
    order.forEach((i, k) => {
      form.matrix.set(matrix[i].elements, k * 16)
      form.color.set([colors[i].r, colors[i].g, colors[i].b], k * 3)
      sphere.copy(shape.boundingSphere!).applyMatrix4(matrix[i])
      form.sphere.set([sphere.center.x, sphere.center.y, sphere.center.z, sphere.radius], k * 4)
    })
    const make = (g: T.BufferGeometry, all: boolean) => {
      const mesh = new T.InstancedMesh(g, material, n)
      mesh.instanceMatrix.array.set(form.matrix)
      mesh.instanceColor = new T.InstancedBufferAttribute(form.color.slice(), 3)
      mesh.receiveShadow = true
      mesh.userData.customFinish = shape.name.startsWith('glazed') && !shape.name.endsWith('floor')
      // Drawn curtains let the day into the room behind them.
      if (shape.name.endsWith(' sheer')) mesh.userData.sheer = true
      if (all) return mesh
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      mesh.instanceColor.setUsage(T.DynamicDrawUsage)
      mesh.frustumCulled = false
      mesh.layers.set(this.eyeLayer)
      mesh.count = 0
      return mesh
    }
    let previous: T.InstancedMesh | undefined
    for (const g of shapes) {
      if (previous?.geometry !== g) this.add((previous = make(g, false)))
      form.meshes.push(previous!)
      form.unique.add(previous!)
    }
    const stand = (g: T.BufferGeometry, layer: number, cast: boolean) => {
      const mesh = make(g, true)
      mesh.castShadow = cast
      mesh.layers.set(layer)
      // The light is traced from the copy that casts the shadows. A second one, coarser,
      // closed the windows of the round salon again.
      mesh.userData.mirrorOnly = !cast
      this.bounds(mesh)
      scene.add(mesh)
      return mesh
    }
    // A shape thinner than the sun's map can hold casts none, or it leaves loose squares.
    // It gets the whole one: a reduced copy has torn faces, through which light fell into the
    // shadow of the lamp posts on the southern avenue.
    if (!shape.name.endsWith(' fine')) {
      const cast = stand(shape, sunLayer, true)
      // Light that is thrown back needs no more than the masses (tools/exportBounce.js).
      if (shapes[2] !== shape) cast.userData.masses = shapes[2]
    }
    // River and window mirrors only need the masses.
    if (shape.boundingSphere!.radius * Math.max(size.x, size.y, size.z) > 1.2)
      stand(shapes[4], mirrorLayer, false)
    this.forms.push(form)
  }
  // Joined drawing takes the parts over and chooses their tiers itself.
  takeParts(): Part[] {
    const parts = this.forms.map(({ meshes, matrix, color, sphere }) => ({
      mesh: meshes[0],
      copied: true,
      vanishes: true,
      shapes: meshes.map((m) => m.geometry),
      cells,
      matrix,
      colour: color,
      count: sphere.length / 4,
    }))
    this.forms = []
    // Nothing is left to choose for the eye.
    this.autoUpdate = false
    this.clear()
    return parts
  }
  update(camera: T.Camera) {
    clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    if (clip.equals(this.last)) return
    this.last.copy(clip)
    this.view.setFromProjectionMatrix(clip, camera.coordinateSystem, camera.reversedDepth)
    const cover =
      this.parent && camera instanceof T.PerspectiveCamera ? eyeCover(this.parent, camera) : undefined
    const focal = (camera.projectionMatrix.elements[5] * viewHeight) / 2
    const eye = camera.matrixWorld.elements
    // A dropped feature may span nine tenths of a pixel.
    const reach = cells.map((c) => (c * 0.5 * focal) / 0.9)
    for (const f of this.forms) {
      for (const m of f.meshes) m.count = 0
      const s = f.sphere
      for (let i = 0, k = 0; k < s.length; i++, k += 4) {
        sphere.set(centre.set(s[k], s[k + 1], s[k + 2]), s[k + 3])
        if (!this.view.intersectsSphere(sphere)) continue
        const d = Math.hypot(s[k] - eye[12], s[k + 1] - eye[13], s[k + 2] - eye[14]) - s[k + 3]
        // A whole pot or bulb under a pixel and a half across has nothing left to show.
        if (s[k + 3] * focal < 0.75 * d) continue
        if (cover?.hidden(sphere.getBoundingBox(box))) continue
        let t = 4
        while (t && d <= reach[t]) t--
        const m = f.meshes[t]
        const j = m.count++
        const a = m.instanceMatrix.array,
          b = m.instanceColor!.array
        for (let q = 0; q < 16; q++) a[j * 16 + q] = f.matrix[i * 16 + q]
        for (let q = 0; q < 3; q++) b[j * 3 + q] = f.color[i * 3 + q]
      }
      for (const m of f.unique) {
        m.visible = m.count > 0
        if (!m.count) continue
        for (const [attr, w] of [
          [m.instanceMatrix, 16],
          [m.instanceColor!, 3],
        ] as const) {
          attr.clearUpdateRanges()
          attr.addUpdateRange(0, m.count * w)
          attr.needsUpdate = true
        }
      }
    }
  }
}
