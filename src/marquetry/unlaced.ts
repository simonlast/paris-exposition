import * as T from 'three'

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
