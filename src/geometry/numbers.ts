import * as T from 'three'

// Three reads one number of an attribute at a time and asks each time how it is
// stored. Loading reads hundreds of millions of them, so ask once and then walk
// the array. The results are the same to the last bit.

type Numbers = T.BufferAttribute | T.InterleavedBufferAttribute
const steps = new Map<unknown, number>([
  [Int8Array, 127],
  [Uint8Array, 255],
  [Uint8ClampedArray, 255],
  [Int16Array, 32767],
  [Uint16Array, 65535],
])
// Where the numbers are, or nothing if they need Three to unpack them.
export function plainNumbers(a: Numbers) {
  if (!(a instanceof T.BufferAttribute) || a instanceof T.Float16BufferAttribute) return
  const { array, itemSize: size } = a
  const step = a.normalized ? steps.get(array.constructor) : 1
  return step ? { array, size, step } : undefined
}

// Lists that lie between others, as lists of their own.
const lone = new WeakMap<object, T.BufferAttribute>()
/** The same shape with every list by itself, or the shape as it is. */
export function unlaced(g: T.BufferGeometry) {
  const lists = Object.entries(g.attributes)
  if (lists.every(([, a]) => a instanceof T.BufferAttribute)) return g
  const own = new T.BufferGeometry()
  own.name = g.name
  own.userData = g.userData
  own.index = g.index
  own.boundingBox = g.boundingBox
  own.boundingSphere = g.boundingSphere
  own.drawRange = { ...g.drawRange }
  for (const [name, a] of lists) {
    if (a instanceof T.BufferAttribute) {
      own.setAttribute(name, a)
      continue
    }
    const from = a as T.InterleavedBufferAttribute
    let to = lone.get(from)
    if (!to) {
      const { array, stride } = from.data
      const { itemSize: n, offset, count } = from
      const list = new (array.constructor as Float32ArrayConstructor)(n * count)
      for (let i = 0; i < count; i++)
        for (let k = 0; k < n; k++) list[n * i + k] = array[stride * i + offset + k]
      lone.set(from, (to = new T.BufferAttribute(list, n, from.normalized)))
    }
    own.setAttribute(name, to)
  }
  return own
}

// The box round the corners of a list, or round all of them.
export function boxRound(
  box: T.Box3,
  position: Numbers,
  index?: ArrayLike<number>,
  from = 0,
  to = index ? index.length : position.count,
) {
  box.makeEmpty()
  const plain = plainNumbers(position)
  if (!plain || plain.step !== 1) {
    const corner = new T.Vector3()
    for (let i = from; i < to; i++)
      box.expandByPoint(corner.fromBufferAttribute(position, index ? index[i] : i))
    return box
  }
  const { array, size } = plain
  let [x0, y0, z0, x1, y1, z1] = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]
  for (let i = from; i < to; i++) {
    const at = (index ? index[i] : i) * size
    const x = array[at],
      y = array[at + 1],
      z = array[at + 2]
    if (x < x0) x0 = x
    if (x > x1) x1 = x
    if (y < y0) y0 = y
    if (y > y1) y1 = y
    if (z < z0) z0 = z
    if (z > z1) z1 = z
  }
  box.min.set(x0, y0, z0)
  box.max.set(x1, y1, z1)
  return box
}

// The box that a geometry keeps, worked out if it has none yet.
export function boxOf(g: T.BufferGeometry) {
  if (!g.boundingBox) {
    if (Object.keys(g.morphAttributes).length || !g.attributes.position) g.computeBoundingBox()
    else g.boundingBox = boxRound(new T.Box3(), g.attributes.position)
  }
  return g.boundingBox!
}
