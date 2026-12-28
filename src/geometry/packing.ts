import { BufferAttribute, StaticDrawUsage, type BufferGeometry, type Mesh, type Object3D } from 'three'

// Static unit-length normals. Pack only after the last deformation, before
// generating any reduced or reflected geometry that shares the buffer.
export function packNormals(shape: BufferGeometry) {
  const n = shape.getAttribute('normal')
  if (
    n.itemSize !== 3 ||
    !(n.array instanceof Float32Array) ||
    n.normalized ||
    !(n instanceof BufferAttribute)
  )
    throw Error('Expected tightly packed float normals')
  const src = n.array,
    packed = new Int16Array(src.length)
  for (let i = 0; i < src.length; i++) {
    const x = src[i]
    if (!(x >= -1 && x <= 1)) throw Error('Normal component outside [-1,1]')
    packed[i] = Math.round(x * 32767)
  }
  shape.setAttribute('normal', new BufferAttribute(packed, 3, true))
}

/**
 * Store the directions of every finished shape in whole numbers of two bytes, half the room of
 * fractions. The renderer rounds them the same way when it joins shapes, so the picture stays.
 * Shapes that share a list still share it. Lists that change later, or that hold something longer
 * than a direction, stay as they are.
 */
export function packScene(scene: Object3D) {
  const known = new Map<BufferAttribute, BufferAttribute | undefined>()
  scene.traverse((o) => {
    const g = (o as Mesh).geometry
    const n = g?.attributes.normal
    if (!(n instanceof BufferAttribute) || !(n.array instanceof Float32Array)) return
    if (!known.has(n)) known.set(n, packed(n))
    const short = known.get(n)
    if (short) g.setAttribute('normal', short)
  })
}
function packed({ array, itemSize, normalized, usage, count }: BufferAttribute) {
  if (itemSize !== 3 || normalized || usage !== StaticDrawUsage || !count) return
  const short = new Int16Array(array.length)
  for (let i = 0; i < array.length; i++) {
    // Rounding leaves some a hair longer than one.
    if (!(Math.abs(array[i]) < 1.0001)) return
    short[i] = Math.round(Math.max(-1, Math.min(1, array[i])) * 32767)
  }
  return new BufferAttribute(short, 3, true)
}
