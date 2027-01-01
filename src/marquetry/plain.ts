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
  /** Numbers that its copies have there instead of their own, by the name of the list and their place in it. */
  says?: Record<string, Record<number, number>>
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
  // Three sorts by it, and the page may no longer have the corners to find it.
  if (!mesh.boundingSphere) mesh.computeBoundingSphere()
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
    one.boundingSphere = mesh.boundingSphere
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
          one.geometry.attributes[name].array[itemSize * at + c] =
            levels[k].says?.[name]?.[c] ?? array[itemSize * i + c]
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
  // A level that only has fewer parts than one before it is a stretch of that one.
  const sample = (k: number) => {
    const rows = new ArrayBuffer(levels[k].vertices * grown.stride)
    write(k, Uint32Array.of(0), rows, new Uint16Array(levels[k].corners))
    return new Uint8Array(rows).join()
  }
  const samples = levels.map((_, k) => sample(k))
  const whole = new Map<number, T.BufferGeometry>()
  const plain = levels.map(({ error, corners, parts }, k): PlainLevel => {
    const like = samples.indexOf(samples[k])
    const shape = () => {
      if (!whole.has(like)) whole.set(like, levelOf(grown.stride, levels[like], like, write, about))
      return whole.get(like)!
    }
    return { error, shape, range: [0, parts * corners] }
  })
  return { shape: standIn(about, { head: grown.head, source }), plain }
}

/** All parts of one level of a shape that brings its own (grown.ts) in their order, as three.js draws them. */
export function levelOf(
  stride: number,
  { vertices, corners, parts }: Pick<Level, 'vertices' | 'corners' | 'parts'>,
  k: number,
  write: Writer,
  about: About,
) {
  // A piece has short numbers for its corners, so the parts are written a few at a time.
  const each = Math.floor(65535 / vertices)
  const rows = new Uint8Array(parts * vertices * stride),
    index = new Uint32Array(parts * corners)
  for (let at = 0; at < parts; at += each) {
    const now = Uint32Array.from({ length: Math.min(each, parts - at) }, (_, i) => at + i)
    const buffer = new ArrayBuffer(now.length * vertices * stride),
      corner = new Uint16Array(now.length * corners)
    write(k, now, buffer, corner)
    rows.set(new Uint8Array(buffer), at * vertices * stride)
    corner.forEach((v, i) => (index[at * corners + i] = v + at * vertices))
  }
  const g = standIn(about)
  const { fields } = sheetOf(g).layout
  const many = parts * vertices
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
  g.setIndex(new T.BufferAttribute(index, 1))
  // Millions of leaves need not lie in the page as well once the card has them.
  for (const list of [g.index!, ...Object.values(g.attributes)] as T.BufferAttribute[])
    list.onUpload(function (this: { array: unknown }) {
      this.array = null
    })
  return g
}
