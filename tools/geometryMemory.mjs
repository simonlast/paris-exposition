// Geometry-only construction counter. Observe first attachment to any
// BufferGeometry, including shapes later merged or discarded. Weak membership
// lets the factory release a temporary backing store as soon as it is done.
import * as T from 'three'
export function trackGeometry() {
  const seen = new WeakSet()
  let bytes = 0
  function observe(buffer) {
    if (!buffer || seen.has(buffer)) return
    seen.add(buffer)
    bytes += buffer.byteLength
  }
  const p = T.BufferGeometry.prototype
  const { setAttribute, setIndex } = p
  p.setAttribute = function (key, attr) {
    observe(attr.array?.buffer)
    return setAttribute.call(this, key, attr)
  }
  p.setIndex = function (index) {
    const result = setIndex.call(this, index)
    observe(this.index?.array?.buffer)
    return result
  }
  // Three creates per-instance storage before our factories can bind
  // shared matrices to the different eye, mirror and shadow batches.
  const instanced = T.InstancedMesh.prototype
  const { setMatrixAt } = instanced
  instanced.setMatrixAt = function (index, matrix) {
    if (index === 0) observe(this.instanceMatrix.array.buffer)
    return setMatrixAt.call(this, index, matrix)
  }
  return {
    observe,
    stop() {
      p.setAttribute = setAttribute
      p.setIndex = setIndex
      instanced.setMatrixAt = setMatrixAt
      return bytes
    },
  }
}

// Count instance capacity, including invisible LODs and reflected duplicates.
// Separate typed-array identity, backing store capacity, and Three's upload key.
const point = new T.Vector3()
export function measure(scene, tracker) {
  const arrays = new Set(),
    buffers = new Set(),
    geometries = new Set()
  const uploads = new Set()
  let upload = 0,
    bytes = 0,
    allocated = 0,
    objects = 0
  scene.traverse((o) => {
    const g = o.geometry
    if (!g) return
    objects++
    for (const a of [...Object.values(g.attributes), g.index, o.instanceMatrix, o.instanceColor]) {
      if (!a) continue
      const key = a.isInterleavedBufferAttribute ? a.data : a
      if (!uploads.has(key)) {
        uploads.add(key)
        upload += key.array.byteLength
      }
      if (arrays.has(a.array)) continue
      arrays.add(a.array)
      bytes += a.array.byteLength
      if (!buffers.has(a.array.buffer)) {
        buffers.add(a.array.buffer)
        tracker?.observe(a.array.buffer)
        allocated += a.array.buffer.byteLength
      }
    }
    if (geometries.has(g)) return
    geometries.add(g)
    const pos = g.attributes.position
    if (!g.boundingSphere) g.computeBoundingSphere()
    for (let i = 0; i < pos.count; i++) {
      point.fromBufferAttribute(pos, i)
      if (
        !(g.boundingSphere.distanceToPoint(point) <= 1e-5) ||
        (g.boundingBox && !(g.boundingBox.distanceToPoint(point) <= 1e-5))
      )
        throw Error('Invalid bounds on ' + (o.name || g.type) + ' at vertex ' + i)
    }
  })
  return { objects, shapes: geometries.size, bytes, allocated, upload }
}
