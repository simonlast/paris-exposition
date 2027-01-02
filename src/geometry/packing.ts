import {
  BufferAttribute,
  InterleavedBuffer,
  InterleavedBufferAttribute,
  type BufferGeometry,
  type PlaneGeometry,
} from 'three'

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
 * A carved grid with short normals. Where its uv are exactly position.xy in metres (`flat`), both are read
 * from one list.
 */
export function packedGrid(grid: PlaneGeometry, flat = false) {
  packNormals(grid)
  if (flat) {
    const surface = new InterleavedBuffer(grid.attributes.position.array, 3)
    grid.setAttribute('position', new InterleavedBufferAttribute(surface, 3, 0))
    grid.setAttribute('uv', new InterleavedBufferAttribute(surface, 2, 0))
  }
  return grid
}
