import * as T from 'three'
import { piecesOf, type Grown, type Level, type Writer } from './grown.ts'
import { movesAlone } from './joined.ts'
import { standIn, type About } from './ready.ts'
import { sheetOf } from './sheet.ts'

// A page without WebGPU has nobody to choose pieces. What has few copies it draws whole. Of trees by the
// thousand that would be a billion triangles, so there each copy takes one of the levels that the shape
// brings along, by its distance. No visitor gets such a page.

export type PlainLevel = {
  error: number
  shape: () => T.BufferGeometry
  /** Which corners of it, if not all. */
  range?: [from: number, count: number]
}
/** How far a shape may be off that is seen from so far. */
export type Off = (distance: number) => number

/**
 * Draws the copies of `mesh` one level each instead of the mesh itself, from the first time that it is told
 * where the eye is. `scene` gets a mesh for each level that somebody needs.
 */
export function plainly(scene: T.Object3D, mesh: T.InstancedMesh, levels: PlainLevel[]) {
  const made: (T.InstancedMesh | undefined)[] = []
  // Nobody else draws it.
  movesAlone(mesh)
  const own = Object.entries(mesh.geometry.attributes).filter(
    ([, a]) => a instanceof T.InstancedBufferAttribute,
  ) as [string, T.InstancedBufferAttribute][]
  const matrix = new T.Matrix4(),
    ball = new T.Sphere()
  const balls = Array.from({ length: mesh.count }, (_, i) => {
    mesh.getMatrixAt(i, matrix)
    const { center, radius } = ball.copy(mesh.geometry.boundingSphere!).applyMatrix4(matrix)
    return { center: center.clone(), radius, scale: matrix.getMaxScaleOnAxis() }
  })
  const meshOf = (k: number) => {
    if (made[k]) return made[k]
    const from = levels[k].shape(),
      g = new T.BufferGeometry()
    for (const [name, list] of Object.entries(from.attributes))
      if (!(list instanceof T.InstancedBufferAttribute)) g.setAttribute(name, list)
    for (const [name, { array, itemSize }] of own)
      g.setAttribute(
        name,
        new T.InstancedBufferAttribute(array.slice(), itemSize).setUsage(T.DynamicDrawUsage),
      )
    g.setIndex(from.index)
    g.setDrawRange(...(levels[k].range ?? [0, Infinity]))
    const one = new T.InstancedMesh(g, mesh.material, balls.length)
    one.instanceMatrix.setUsage(T.DynamicDrawUsage)
    one.customDepthMaterial = mesh.customDepthMaterial
    one.castShadow = mesh.castShadow
    one.receiveShadow = mesh.receiveShadow
    one.frustumCulled = false
    Object.assign(one.userData, mesh.userData)
    one.name = `${mesh.name} · plain ${k}`
    one.count = 0
    scene.add(one)
    return (made[k] = one)
  }
  let before = ''
  /** What is out of `view` only throws shadows and is seen in mirrors, so it is drawn as from much further off. */
  return (eye: T.Vector3, view: T.Frustum, off: Off) => {
    mesh.visible = false
    const taken = balls.map(({ center, radius, scale }) => {
      const seen = view.intersectsSphere(ball.set(center, radius))
      const most = off((seen ? 1 : 6) * Math.max(0, center.distanceTo(eye) - radius))
      let k = levels.length - 1
      while (k && levels[k].error * scale > most) k--
      return k
    })
    const now = taken.join()
    if (now === before) return
    before = now
    for (const one of made) if (one) one.count = 0
    taken.forEach((k, i) => {
      const one = meshOf(k),
        at = one.count
      mesh.getMatrixAt(i, matrix)
      one.setMatrixAt(at, matrix)
      for (const [name, { array, itemSize }] of own)
        for (let c = 0; c < itemSize; c++)
          one.geometry.attributes[name].array[itemSize * at + c] = array[itemSize * i + c]
      one.count = at + 1
    })
    for (const one of made) {
      if (!one) continue
      one.visible = one.count > 0
      one.instanceMatrix.needsUpdate = true
      for (const [name] of own) one.geometry.attributes[name].needsUpdate = true
    }
  }
}

/** The geometry of a shape that brings its own levels (grown.ts), and what a page without WebGPU draws of it. */
export function grownShape(grown: Grown, levels: Level[], write: Writer, about: About) {
  const source = Object.assign(() => new Uint8Array(0), {
    steps: async (step: number) => piecesOf(grown, step, write),
    top: () => piecesOf(grown, -1, write),
  })
  const plain = levels.map((one, k): PlainLevel => ({
    error: one.error,
    shape: () => levelOf(grown, one, k, write, about),
  }))
  return { shape: standIn(about, { head: grown.head, source }), plain }
}

/** All parts of one level of a shape that brings its own (grown.ts), as three.js draws them. */
export function levelOf(
  { level, from, parts, stride }: Grown,
  sizes: { vertices: number; corners: number },
  k: number,
  write: Writer,
  about: About,
) {
  const some: number[] = []
  level.forEach((own, c) => own === k && some.push(...parts.subarray(from[c], from[c + 1])))
  // A piece has short numbers for its corners, so the parts are written a few at a time.
  const each = Math.floor(65535 / sizes.vertices)
  const rows = new Uint8Array(some.length * sizes.vertices * stride),
    index = new Uint32Array(some.length * sizes.corners)
  for (let at = 0; at < some.length; at += each) {
    const now = Uint32Array.from(some.slice(at, at + each))
    const buffer = new ArrayBuffer(now.length * sizes.vertices * stride),
      corner = new Uint16Array(now.length * sizes.corners)
    write(k, now, buffer, corner)
    rows.set(new Uint8Array(buffer), at * sizes.vertices * stride)
    corner.forEach((v, i) => (index[at * sizes.corners + i] = v + at * sizes.vertices))
  }
  const g = standIn(about)
  const { fields } = sheetOf(g).layout
  const many = some.length * sizes.vertices
  for (const [name, list] of Object.entries(g.attributes) as [string, T.BufferAttribute][]) {
    const { word } = fields.find((f) => f.name === name)!
    const Kind = list.array.constructor as Uint8ArrayConstructor
    const bytes = list.itemSize * Kind.BYTES_PER_ELEMENT
    const flat = new Uint8Array(many * bytes)
    for (let i = 0; i < many; i++)
      for (let b = 0; b < bytes; b++) flat[bytes * i + b] = rows[stride * i + 4 * word + b]
    const array = new Kind(flat.buffer)
    g.setAttribute(
      name,
      list instanceof T.Float16BufferAttribute
        ? new T.Float16BufferAttribute(array as unknown as Uint16Array<ArrayBuffer>, list.itemSize)
        : new T.BufferAttribute(array, list.itemSize, list.normalized),
    )
  }
  return g.setIndex(new T.BufferAttribute(index, 1))
}
