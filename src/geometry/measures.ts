import * as T from 'three'

// Three reads every point of a shape through several small functions, also where the numbers
// simply lie in a list. For such plain shapes this finds the very same bounds and normals,
// to the last bit, in a fifth of the time. Everything else goes three's own way.
const shape = T.BufferGeometry.prototype
const own = {
  box: shape.computeBoundingBox,
  sphere: shape.computeBoundingSphere,
  normals: shape.computeVertexNormals,
}
function plain(a?: T.BufferAttribute | T.InterleavedBufferAttribute | null) {
  if (!(a instanceof T.BufferAttribute) || a.itemSize !== 3 || a.normalized || !a.count) return
  const { array } = a
  return array instanceof Float32Array && array.length >= 3 * a.count ? array : undefined
}
const low = new T.Vector3(),
  high = new T.Vector3()
/** Whether the bounds of a list lie in `low` and `high`: not where a number is none. */
function bounds(p: Float32Array, end: number) {
  let [x0, y0, z0, x1, y1, z1] = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]
  let sum = 0
  for (let i = 0; i < end; i += 3) {
    const x = p[i],
      y = p[i + 1],
      z = p[i + 2]
    sum += x + y + z
    if (x < x0) x0 = x
    if (x > x1) x1 = x
    if (y < y0) y0 = y
    if (y > y1) y1 = y
    if (z < z0) z0 = z
    if (z > z1) z1 = z
  }
  low.set(x0, y0, z0)
  high.set(x1, y1, z1)
  return Number.isFinite(sum)
}

shape.computeBoundingBox = function () {
  const { position } = this.attributes
  const p = this.morphAttributes.position ? undefined : plain(position)
  if (!p || !bounds(p, 3 * position.count)) return own.box.call(this)
  this.boundingBox ??= new T.Box3()
  this.boundingBox.min.copy(low)
  this.boundingBox.max.copy(high)
}

shape.computeBoundingSphere = function () {
  const { position } = this.attributes
  const p = this.morphAttributes.position ? undefined : plain(position)
  const end = p ? 3 * position.count : 0
  if (!p || !bounds(p, end)) return own.sphere.call(this)
  this.boundingSphere ??= new T.Sphere()
  const { x, y, z } = this.boundingSphere.center.addVectors(low, high).multiplyScalar(0.5)
  let most = 0
  for (let i = 0; i < end; i += 3) {
    const dx = x - p[i],
      dy = y - p[i + 1],
      dz = z - p[i + 2]
    const away = dx * dx + dy * dy + dz * dz
    if (away > most) most = away
  }
  this.boundingSphere.radius = Math.sqrt(most)
}

shape.computeVertexNormals = function () {
  const { position, normal } = this.attributes
  const p = plain(position)
  // Whoever has normals of another make keeps it.
  if (!p || (normal && normal.count === position.count && !plain(normal))) return own.normals.call(this)
  const index = this.index?.array
  if (!index && position.count % 3) return own.normals.call(this)
  let to = normal
  if (to?.count === position.count) (to.array as Float32Array).fill(0, 0, 3 * position.count)
  else {
    to = new T.BufferAttribute(new Float32Array(3 * position.count), 3)
    this.setAttribute('normal', to)
  }
  const n = to.array as Float32Array
  const end = this.index?.count ?? position.count
  for (let i = 0; i < end; i += 3) {
    const a = 3 * (index ? index[i] : i),
      b = 3 * (index ? index[i + 1] : i + 1),
      c = 3 * (index ? index[i + 2] : i + 2)
    const bx = p[b],
      by = p[b + 1],
      bz = p[b + 2]
    const ux = p[c] - bx,
      uy = p[c + 1] - by,
      uz = p[c + 2] - bz,
      vx = p[a] - bx,
      vy = p[a + 1] - by,
      vz = p[a + 2] - bz
    const x = uy * vz - uz * vy,
      y = uz * vx - ux * vz,
      z = ux * vy - uy * vx
    // All three are read before the first is written: a triangle can name a point twice.
    const [ax, ay, az] = [n[a] + x, n[a + 1] + y, n[a + 2] + z]
    const [ex, ey, ez] = [n[b] + x, n[b + 1] + y, n[b + 2] + z]
    const [cx, cy, cz] = [n[c] + x, n[c + 1] + y, n[c + 2] + z]
    n[a] = ax
    n[a + 1] = ay
    n[a + 2] = az
    n[b] = ex
    n[b + 1] = ey
    n[b + 2] = ez
    n[c] = cx
    n[c + 1] = cy
    n[c + 2] = cz
  }
  for (let i = 0; i < 3 * position.count; i += 3) {
    const x = n[i],
      y = n[i + 1],
      z = n[i + 2]
    const by = 1 / (Math.sqrt(x * x + y * y + z * z) || 1)
    n[i] = x * by
    n[i + 1] = y * by
    n[i + 2] = z * by
  }
  to.needsUpdate = true
}

/** The same shape as `new T.PlaneGeometry(1, 1, wide, high)`, which grows its lists point by point. */
export function grid(wide: number, high: number) {
  const g = new T.PlaneGeometry(1, 1, 1, 1)
  const count = (wide + 1) * (high + 1)
  const position = new Float32Array(3 * count),
    normal = new Float32Array(3 * count),
    uv = new Float32Array(2 * count)
  const index = count > 65535 ? new Uint32Array(6 * wide * high) : new Uint16Array(6 * wide * high)
  const across = 1 / wide,
    down = 1 / high
  for (let y = 0, i = 0; y <= high; y++)
    for (let x = 0; x <= wide; x++, i++) {
      position[3 * i] = x * across - 0.5
      position[3 * i + 1] = -(y * down - 0.5)
      normal[3 * i + 2] = 1
      uv[2 * i] = x / wide
      uv[2 * i + 1] = 1 - y / high
    }
  for (let y = 0, i = 0; y < high; y++)
    for (let x = 0; x < wide; x++, i += 6) {
      const a = x + (wide + 1) * y,
        b = a + wide + 1
      index[i] = a
      index[i + 1] = index[i + 3] = b
      index[i + 2] = index[i + 5] = a + 1
      index[i + 4] = b + 1
    }
  g.setAttribute('position', new T.BufferAttribute(position, 3))
  g.setAttribute('normal', new T.BufferAttribute(normal, 3))
  g.setAttribute('uv', new T.BufferAttribute(uv, 2))
  g.setIndex(new T.BufferAttribute(index, 1))
  Object.assign(g.parameters, { widthSegments: wide, heightSegments: high })
  return g
}
