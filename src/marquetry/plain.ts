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
// What others draw is put together by squares of so many metres, so that a mirror leaves out what it doesn't
// see, and the sun what it doesn't light.
const square = 40
/** Half a dot from so far (slopeFor in joined.ts), for the lens of a walk, which is as much as anybody can see. */
export const plainOff = (away: number) => (0.5 / 1249) * away
/** How far a shape may be off that is seen from so far. */
export type Off = (distance: number) => number

/**
 * Draws the copies of `mesh` one level each instead of the mesh itself, from the first time that it is told
 * where the eye is. `scene` gets a mesh for each level that somebody needs.
 */
export function plainly(scene: T.Object3D, mesh: T.InstancedMesh, levels: PlainLevel[]) {
  // What the eye sees, and what all others do: mirrors, the sun and the sky. Those have one a good deal
  // plainer, or each of them would draw every leaf beside the visitor.
  const made = new Map<string, T.InstancedMesh>()
  const from = new T.Vector3(),
    at = new T.Vector3()
  // Nobody else draws it, and before the eye is known neither does this, or a map of the sun that comes
  // first has every leaf there is. Who writes the scene to a file wants it all the same.
  movesAlone(mesh)
  mesh.visible = false
  mesh.userData.standsForAll = true
  const instanced = Object.entries(mesh.geometry.attributes).filter(
    ([, a]) => a instanceof T.InstancedBufferAttribute,
  ) as [string, T.InstancedBufferAttribute][]
  const matrix = new T.Matrix4(),
    ball = new T.Sphere(),
    colour = new T.Color()
  const balls = Array.from({ length: mesh.count }, (_, i) => {
    mesh.getMatrixAt(i, matrix)
    const { center, radius } = ball.copy(mesh.geometry.boundingSphere!).applyMatrix4(matrix)
    return { center: center.clone(), radius, scale: matrix.getMaxScaleOnAxis() }
  })
  // Three sorts by it, and the page may no longer have the corners to find it.
  if (!mesh.boundingSphere) mesh.computeBoundingSphere()
  const squares = new Map<string, T.Sphere & { many: number }>()
  const squareOf = balls.map(({ center, radius }) => {
    const key = [center.x, center.z].map((v) => Math.floor(v / square)).join()
    const own = squares.get(key)
    if (own) own.union(ball.set(center, radius)).many++
    else squares.set(key, Object.assign(new T.Sphere(center.clone(), radius), { many: 1 }))
    return key
  })
  /** `where` is the square whose copies it has for others. Without it, it has the eye's. */
  const meshOf = (k: number, where = '') => {
    const known = made.get(k + ' ' + where)
    if (known) return known
    const others = !!where,
      most = squares.get(where)?.many ?? balls.length
    const whole = levels[k].shape(),
      g = new T.BufferGeometry()
    for (const [name, list] of Object.entries(whole.attributes))
      if (!(list instanceof T.InstancedBufferAttribute)) g.setAttribute(name, list)
    for (const [name, { array, itemSize, normalized }] of instanced)
      g.setAttribute(
        name,
        new T.InstancedBufferAttribute(array.slice(0, most * itemSize), itemSize, normalized).setUsage(
          T.DynamicDrawUsage,
        ),
      )
    g.setIndex(whole.index)
    g.setDrawRange(...(levels[k].range ?? [0, Infinity]))
    const one = new T.InstancedMesh(g, mesh.material, most)
    one.instanceMatrix.setUsage(T.DynamicDrawUsage)
    if (mesh.instanceColor)
      one.instanceColor = new T.InstancedBufferAttribute(new Float32Array(3 * most), 3).setUsage(
        T.DynamicDrawUsage,
      )
    one.customDepthMaterial = mesh.customDepthMaterial
    one.castShadow = mesh.castShadow && others
    one.receiveShadow = mesh.receiveShadow
    one.frustumCulled = others
    one.boundingSphere = squares.get(where) ?? mesh.boundingSphere
    Object.assign(one.userData, mesh.userData, { copies: 0, standsForAll: false })
    one.name = `${mesh.name} · plain ${k}${others ? ' for others' : ''}`
    one.count = 0
    // A picture of others has none of the eye's copies, and the other way round.
    one.onBeforeRender = (_renderer, _scene, camera) => {
      const isEye = at.setFromMatrixPosition(camera.matrixWorld).distanceToSquared(from) < 1e-6
      one.count = isEye === !others ? one.userData.copies : 0
    }
    if (others) one.onBeforeShadow = () => void (one.count = one.userData.copies)
    scene.add(one)
    made.set(k + ' ' + where, one)
    return one
  }
  const levelFor = (most: number, scale: number) => {
    let k = levels.length - 1
    while (k && levels[k].error * scale > most) k--
    return k
  }
  let before = ''
  return (eye: T.Vector3, view: T.Frustum, off: Off) => {
    from.copy(eye)
    const taken = balls.map(({ center, radius, scale }) => {
      const away = center.distanceTo(eye)
      return [
        view.intersectsSphere(ball.set(center, radius))
          ? levelFor(off(Math.max(0, away - radius)), scale)
          : -1,
        levelFor(off(6 * away), scale),
      ]
    })
    const now = taken.join()
    if (now === before) return
    before = now
    for (const one of made.values()) one.userData.copies = 0
    taken.forEach((own, i) => {
      mesh.getMatrixAt(i, matrix)
      own.forEach((k, others) => {
        if (k < 0) return
        const one = meshOf(k, others ? squareOf[i] : ''),
          to = one.userData.copies++
        one.setMatrixAt(to, matrix)
        if (mesh.instanceColor) mesh.getColorAt(i, colour)
        if (one.instanceColor) one.setColorAt(to, colour)
        for (const [name, { array, itemSize }] of instanced)
          for (let c = 0; c < itemSize; c++)
            one.geometry.attributes[name].array[itemSize * to + c] =
              levels[k].says?.[name]?.[c] ?? array[itemSize * i + c]
      })
    })
    for (const one of made.values()) {
      one.count = one.userData.copies
      one.visible = one.count > 0
      one.instanceMatrix.needsUpdate = true
      if (one.instanceColor) one.instanceColor.needsUpdate = true
      for (const [name] of instanced) one.geometry.attributes[name].needsUpdate = true
    }
  }
}

/** The geometry of a shape that brings its own levels (grown.ts), and what a page without WebGPU draws of it. */
export function grownShape(grown: Grown, levels: Level[], write: Writer, about: About) {
  const source = Object.assign(() => new Uint8Array(0), {
    // At once, so that a picture counts the time it takes and nobody waits for the line with it.
    written: true,
    steps: (step: number) => piecesOf(grown, step, write),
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
