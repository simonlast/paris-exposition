import { staticBatches } from './staticBatches.ts'
import * as T from 'three'
import { shopOccluders } from './occluders.ts'

// The main view uses the city (0), both rows (1,2) and glass (3).
// Reflection cameras see the same rows on 4 and 5.
export const reflectedRow = (row: number) => row + 3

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
      if (!shared) index.push(a, b, a + dx, b, b + dx, a + dx)
      for (let j = 0; j <= dy; j++)
        for (let i = 0; i <= dx; i++) {
          const u = i / dx,
            v = j / dy
          const first = u + v <= 1
          sample.fromBufferAttribute(p, first ? a : b + dx).multiplyScalar(Math.abs(1 - u - v))
          sample.addScaledVector(point.fromBufferAttribute(p, a + dx), first ? u : 1 - v)
          sample.addScaledVector(point.fromBufferAttribute(p, b), first ? v : 1 - u)
          sample.sub(point.fromBufferAttribute(p, a + i + j * (w + 1)))
          delta.x = Math.max(delta.x, Math.abs(sample.x))
          delta.y = Math.max(delta.y, Math.abs(sample.y))
          delta.z = Math.max(delta.z, Math.abs(sample.z))
        }
    }
  coarse.setIndex(shared ?? index)
  if (!shared && grid.index) grids.set(grid.index, { w, h, step, index: coarse.index! })
  return { coarse, delta }
}

const bulb = new T.OctahedronGeometry()
const levels = new WeakMap<T.BufferGeometry, ReturnType<typeof reduceGrid>>()
function lower(g: T.BufferGeometry, tiny: boolean) {
  if (tiny) return { coarse: bulb, delta: new T.Vector3(0.45, 0.45, 0.45) }
  if (
    !(g instanceof T.PlaneGeometry) ||
    g.parameters.widthSegments < 64 ||
    g.parameters.heightSegments < 60
  )
    return
  if (!levels.has(g))
    levels.set(g, reduceGrid(g, Math.max(3, Math.ceil(g.parameters.widthSegments / 50))))
  return levels.get(g)
}

type Level = {
  mesh: T.InstancedMesh
  full: T.BufferGeometry
  coarse: T.BufferGeometry
  error: number
  low: boolean
}
export function detailSet(scene: T.Scene) {
  const levels: Level[] = []
  const walls = shopOccluders()
  const bounds = staticBatches(walls)
  function register(mesh: T.InstancedMesh, row: number, tiny: boolean) {
    walls.register(mesh)
    const layer = reflectedRow(row)
    const full = mesh.geometry
    const level = lower(full, tiny)
    bounds(mesh, level?.coarse)
    if (!level) {
      mesh.layers.enable(layer)
      return
    }
    const { coarse, delta } = level
    const other = new T.InstancedMesh(coarse, mesh.material, mesh.count)
    other.instanceMatrix = mesh.instanceMatrix
    other.instanceColor = mesh.instanceColor
    other.receiveShadow = true
    other.layers.set(layer)
    bounds(other)
    scene.add(other)
    const scale = new T.Vector3(),
      matrix = new T.Matrix4()
    let error = 0
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix)
      error = Math.max(error, scale.setFromMatrixScale(matrix).multiply(delta).length())
    }
    mesh.computeBoundingSphere()
    levels.push({ mesh, full, coarse, error, low: false })
  }
  // A crop changes the effective focal length, even at constant eye distance.
  // Hysteresis avoids alternating indices at the boundary on small movements.
  function select(eye: T.PerspectiveCamera, height: number) {
    const focal = eye.projectionMatrix.elements[5] * height * 0.5
    const forward = eye.getWorldDirection(new T.Vector3())
    const origin = eye.position.dot(forward)
    for (const entry of levels) {
      const bounds = entry.mesh.boundingSphere!
      const near = forward.dot(bounds.center) - origin - bounds.radius
      const px = (focal * entry.error) / Math.max(eye.near, near)
      entry.low = px < (entry.low ? 1 : 0.8)
      entry.mesh.geometry = entry.low ? entry.coarse : entry.full
    }
  }
  return { register, select }
}
