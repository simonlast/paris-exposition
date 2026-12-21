import { BufferAttribute, type BufferGeometry } from 'three'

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
