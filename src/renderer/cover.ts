import * as T from 'three'
import { toldOf } from '../marquetry/apart.ts'
import { probe } from './profiling.ts'

// What stands behind solid walls. Half the triangles of a street view belong to
// trees and houses that a pavilion hides. Each frame the largest plain boxes and
// flat faces of the scene are drawn on the processor into a small depth picture, and anything
// whose bounds lie wholly behind it is left out of that same frame. Nothing is
// remembered from earlier frames, so nothing appears late after a turn.
const width = 320,
  height = 200
// Samples in each cell. A gap between two walls must not close up, so a cell
// counts only once walls cover every sample in it.
const columns = 8,
  rows = 4
// Boxes and triangles worth drawing: at least this much wall, and as seen from the eye.
const leastWall = 5,
  leastFace = 1.5,
  leastAngle = 0.004,
  most = 128,
  mostFaces = 128
// Shapes with more triangles than this are carvings and plants, not walls.
const plainest = 3e5
// Aloft there is little to hide and the walls no longer stand upright in view.
const ceiling = 40

type Solids = {
  matrix: Float32Array
  centre: Float32Array
  wall: Float32Array
  // Blocks with rooms cut out of them, which hide nothing from close by.
  hollow: boolean[]
  count: number
  // Each mesh, and where its walls end in the lists above.
  meshes: { mesh: T.Mesh; end: number; shown: boolean }[]
  faces: Faces
}
// Large upright triangles of any other solid shape: three corners each, in the world, the
// middle with how far the corners lie from it, and how much wall it is. It is less than 0
// if the triangle is drawn from both sides.
type Faces = {
  corners: Float32Array
  centre: Float32Array
  wall: Float32Array
  meshes: { mesh: T.Mesh; end: number; shown: boolean }[]
}

function facesOf(scene: T.Object3D, eye: T.Layers): Faces {
  const corners: number[] = [],
    centre: number[] = [],
    wall: number[] = []
  const meshes: Faces['meshes'] = []
  const m = new T.Matrix4()
  const p = [0, 0, 0, 0, 0, 0, 0, 0, 0]
  const known = new Map<T.BufferGeometry, Float32Array>()
  // The triangles of a shape that are this large before it is put in its place.
  const largeOf = (g: T.BufferGeometry, scale: number) => {
    const kept = known.get(g)
    if (kept) return kept
    const { position } = g.attributes,
      { index } = g
    // The build has looked already where the numbers stayed behind.
    const told = toldOf(position, index, position)
    if (told) {
      const list = Float32Array.from(told)
      known.set(g, list)
      return list
    }
    const search = () => {
      const n = (index ?? position).count
      const found: number[] = []
      g.boundingSphere ?? g.computeBoundingSphere()
      const least = leastFace / (scale * scale)
      // In a ball no triangle is larger than 1.3 times its radius squared.
      if (n <= 3 * plainest && 1.3 * g.boundingSphere!.radius ** 2 >= least) {
        // Millions of triangles come by here while the page opens. So their numbers are read
        // straight from the list, and nothing is made for one that is small.
        const own =
          position instanceof T.BufferAttribute && !(position instanceof T.Float16BufferAttribute)
        const at = own ? position.array : new Float32Array(3 * position.count)
        const step = own ? position.itemSize : 3
        if (!own)
          for (let v = 0; v < position.count; v++) {
            at[3 * v] = position.getX(v)
            at[3 * v + 1] = position.getY(v)
            at[3 * v + 2] = position.getZ(v)
          }
        // Whole numbers may stand for fractions.
        const one = own && position.normalized ? T.MathUtils.denormalize(1, at as Int16Array) : 1
        const enough = least / (one * one)
        const of = index?.array
        for (let i = 0; i + 2 < n; i += 3) {
          const u = of ? of[i] : i,
            v = of ? of[i + 1] : i + 1,
            w = of ? of[i + 2] : i + 2
          const a = step * u,
            b = step * v,
            c = step * w
          const x = at[a],
            y = at[a + 1],
            z = at[a + 2]
          if (
            area(at[b] - x, at[b + 1] - y, at[b + 2] - z, at[c] - x, at[c + 1] - y, at[c + 2] - z) >=
            enough
          )
            for (const k of [u, v, w]) found.push(position.getX(k), position.getY(k), position.getZ(k))
        }
      }
      return new Float32Array(found)
    }
    const list = probe?.aside ? probe.aside(search) : search()
    if (position instanceof T.BufferAttribute) probe?.walls?.(position, index, list)
    known.set(g, list)
    return list
  }
  scene.traverse((o) => {
    if (!(o instanceof T.Mesh) || o instanceof T.SkinnedMesh || o.parent instanceof T.LOD) return
    const material = o.material as T.Material
    if (Array.isArray(material) || !o.geometry.attributes.position) return
    if (material.transparent || material.alphaTest || !material.depthWrite || !material.visible) return
    if (material.side === T.BackSide || o.geometry.userData.massed || o.morphTargetInfluences) return
    // What throws the shadow of its plain shape is not moved by its finish.
    if (!o.castShadow || o.customDepthMaterial || !o.layers.test(eye)) return
    const many = o instanceof T.InstancedMesh ? o : undefined
    if (many?.instanceMatrix.usage === T.DynamicDrawUsage) return
    if (many && o.geometry instanceof T.BoxGeometry) return
    // Rooms are cut out of it, or its cloth has a fringe.
    if (o.userData.hollow || material.alphaToCoverage) return
    // Part of a shape is drawn, or another part each time.
    if (o.geometry.drawRange.start || o.geometry.drawRange.count !== Infinity) return
    const copies = many?.count ?? 1
    let scale = 0
    for (let i = 0; i < copies; i++) {
      if (many) many.getMatrixAt(i, m).premultiply(o.matrixWorld)
      else m.copy(o.matrixWorld)
      scale = Math.max(scale, m.getMaxScaleOnAxis())
    }
    const list = largeOf(o.geometry, scale)
    if (!list.length) return
    const both = material.side === T.DoubleSide
    for (let i = 0; i < copies; i++) {
      if (many) many.getMatrixAt(i, m).premultiply(o.matrixWorld)
      else m.copy(o.matrixWorld)
      const e = m.elements
      // Turned inside out it faces the other way.
      const flip = m.determinant() < 0
      for (let t = 0; t < list.length; t += 9) {
        for (let k = 0; k < 3; k++) {
          const from = t + 3 * (flip ? (3 - k) % 3 : k)
          const x = list[from],
            y = list[from + 1],
            z = list[from + 2]
          for (let a = 0; a < 3; a++) p[3 * k + a] = e[a] * x + e[4 + a] * y + e[8 + a] * z + e[12 + a]
        }
        const large = area(p[3] - p[0], p[4] - p[1], p[5] - p[2], p[6] - p[0], p[7] - p[1], p[8] - p[2])
        const flat = Math.abs((p[5] - p[2]) * (p[6] - p[0]) - (p[3] - p[0]) * (p[8] - p[2]))
        // Floors and roofs hide little from the ground.
        if (!(large >= leastFace) || flat > large) continue
        const mid = [0, 1, 2].map((a) => (p[a] + p[3 + a] + p[6 + a]) / 3)
        corners.push(...p)
        centre.push(
          ...mid,
          Math.max(...[0, 3, 6].map((k) => Math.hypot(...mid.map((v, a) => p[k + a] - v)))),
        )
        wall.push(both ? -large : large)
      }
    }
    if (wall.length > (meshes[meshes.length - 1]?.end ?? 0))
      meshes.push({ mesh: o, end: wall.length, shown: false })
  })
  return {
    corners: new Float32Array(corners),
    centre: new Float32Array(centre),
    wall: new Float32Array(wall),
    meshes,
  }
}
// Of a triangle, from its first corner to the two others.
function area(a: number, b: number, c: number, d: number, e: number, f: number) {
  const x = b * f - c * e,
    y = c * d - a * f,
    z = a * e - b * d
  return 0.5 * Math.sqrt(x * x + y * y + z * z)
}

function solids(scene: T.Object3D, eye: T.Layers): Solids {
  const matrix: number[] = [],
    centre: number[] = [],
    wall: number[] = [],
    hollow: boolean[] = []
  const meshes: Solids['meshes'] = []
  const m = new T.Matrix4()
  scene.traverse((o) => {
    if (!(o instanceof T.InstancedMesh) || !(o.geometry instanceof T.BoxGeometry)) return
    const { width: w, height: h, depth: d } = o.geometry.parameters
    const material = o.material as T.Material
    if (w !== 1 || h !== 1 || d !== 1 || Array.isArray(material)) return
    if (material.transparent || material.alphaTest || !material.depthWrite || !material.visible) return
    // Reflected copies, stand-ins for the sun and levels of detail may be
    // missing from the eye's frame.
    if (!o.layers.test(eye) || o.instanceMatrix.usage === T.DynamicDrawUsage) return
    if (o.parent instanceof T.LOD) return
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, m)
      const e = m.premultiply(o.matrixWorld).elements
      const x = Math.hypot(e[0], e[1], e[2]),
        y = Math.hypot(e[4], e[5], e[6]),
        z = Math.hypot(e[8], e[9], e[10])
      const area = y * Math.max(x, z)
      if (area < leastWall || y < 1.5) continue
      matrix.push(...e)
      centre.push(e[12], e[13], e[14], Math.hypot(x, y, z) / 2)
      wall.push(area)
      hollow.push(!!o.userData.hollow?.[i])
    }
    if (wall.length > (meshes[meshes.length - 1]?.end ?? 0))
      meshes.push({ mesh: o, end: wall.length, shown: false })
  })
  return {
    matrix: new Float32Array(matrix),
    centre: new Float32Array(centre),
    wall: new Float32Array(wall),
    hollow,
    count: wall.length,
    meshes,
    faces: facesOf(scene, eye),
  }
}

// Corners of each face of the unit box, in order round it, and its outward axis.
const faces = [0, 1, 2].flatMap((axis) =>
  [-0.5, 0.5].map((side) => {
    const [u, v] = [(axis + 1) % 3, (axis + 2) % 3]
    return {
      axis,
      side,
      corners: [
        [-0.5, -0.5],
        [0.5, -0.5],
        [0.5, 0.5],
        [-0.5, 0.5],
      ].map(([a, b]) => {
        const p = [0, 0, 0]
        p[axis] = side
        p[u] = a
        p[v] = b
        return p
      }),
    }
  }),
)

export class Cover {
  private found?: Solids
  // Nearness, 1 / distance along the view, of the nearest wall in each cell.
  private near = new Float32Array(width * height)
  // Cells that walls fill only in part: which samples, and the farthest wall.
  private mask = new Int32Array(width * height)
  private part = new Float32Array(width * height)
  private from = new Int32Array(rows)
  private to = new Int32Array(rows)
  private clip = new T.Matrix4()
  private frustum = new T.Frustum()
  private eye = new T.Vector3()
  private sphere = new T.Sphere()
  private active = false
  private least = 0.2
  private last = new T.Matrix4().multiplyScalar(0)
  prepare(scene: T.Object3D, camera: T.PerspectiveCamera) {
    this.clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    this.found ??= solids(scene, camera.layers)
    let same = this.clip.equals(this.last)
    // A wall that is switched off hides nothing.
    for (const item of [...this.found.meshes, ...this.found.faces.meshes]) {
      const shown = item.mesh.visible && item.mesh.layers.test(camera.layers)
      if (shown !== item.shown) same = false
      item.shown = shown
    }
    if (same) return
    this.last.copy(this.clip)
    this.eye.setFromMatrixPosition(camera.matrixWorld)
    // A wall in front of the near plane is not drawn and hides nothing.
    this.least = Math.max(0.2, camera.near * 1.05)
    this.active = this.eye.y < ceiling
    if (!this.active) return
    this.near.fill(0)
    this.mask.fill(0)
    this.frustum.setFromProjectionMatrix(this.clip, camera.coordinateSystem, camera.reversedDepth)
    const { centre, wall, hollow, count, meshes } = this.found
    const chosen: [number, number][] = []
    for (let i = 0, k = 0; i < count; i++) {
      while (meshes[k].end <= i) k++
      if (!meshes[k].shown) continue
      const [x, y, z, r] = centre.subarray(i * 4, i * 4 + 4)
      if (hollow[i] && Math.hypot(x - this.eye.x, z - this.eye.z) < 20) continue
      const away = Math.max(0.5, Math.hypot(x - this.eye.x, y - this.eye.y, z - this.eye.z) - r)
      const angle = wall[i] / (away * away)
      if (angle < leastAngle) continue
      this.sphere.center.set(x, y, z)
      this.sphere.radius = r
      if (this.frustum.intersectsSphere(this.sphere)) chosen.push([angle, i])
    }
    chosen.sort((a, b) => b[0] - a[0])
    for (const [, i] of chosen.slice(0, most)) this.box(i)
    this.flat()
  }
  // The large triangles that are turned towards the eye.
  private flat() {
    const { corners, centre, wall, meshes } = this.found!.faces
    const { x: ex, y: ey, z: ez } = this.eye
    const chosen: [number, number][] = []
    let i = 0
    for (const { end, shown } of meshes) {
      if (!shown) i = end
      for (; i < end; i++) {
        const x = centre[4 * i],
          y = centre[4 * i + 1],
          z = centre[4 * i + 2],
          r = centre[4 * i + 3]
        const away = Math.max(0.5, Math.sqrt((x - ex) ** 2 + (y - ey) ** 2 + (z - ez) ** 2) - r)
        const angle = Math.abs(wall[i]) / (away * away)
        if (angle < leastAngle) continue
        const p = corners.subarray(9 * i, 9 * i + 9)
        const [a, b, c, d, e, f] = [
          p[3] - p[0],
          p[4] - p[1],
          p[5] - p[2],
          p[6] - p[0],
          p[7] - p[1],
          p[8] - p[2],
        ]
        const front =
          (ex - p[0]) * (b * f - c * e) + (ey - p[1]) * (c * d - a * f) + (ez - p[2]) * (a * e - b * d)
        if (wall[i] > 0 && front <= 0) continue
        this.sphere.center.set(x, y, z)
        this.sphere.radius = r
        if (this.frustum.intersectsSphere(this.sphere)) chosen.push([angle, i])
      }
    }
    chosen.sort((a, b) => b[0] - a[0])
    const e = this.clip.elements
    for (const [, i] of chosen.slice(0, mostFaces)) {
      const points = [0, 3, 6].map((k) => {
        const x = corners[9 * i + k],
          y = corners[9 * i + k + 1],
          z = corners[9 * i + k + 2]
        return [
          e[0] * x + e[4] * y + e[8] * z + e[12],
          e[1] * x + e[5] * y + e[9] * z + e[13],
          e[3] * x + e[7] * y + e[11] * z + e[15],
        ]
      })
      if (!this.behind(points)) this.fill(points)
    }
  }
  // Whether nearer walls fill every cell round these points already.
  private behind(points: number[][]) {
    let left = Infinity,
      right = -Infinity,
      low = Infinity,
      high = -Infinity,
      nearest = 0
    for (const [x, y, w] of points) {
      if (w < this.least) return false
      left = Math.min(left, x / w)
      right = Math.max(right, x / w)
      low = Math.min(low, y / w)
      high = Math.max(high, y / w)
      nearest = Math.max(nearest, 1 / w)
    }
    return this.closed(left, right, low, high, nearest)
  }
  private box(i: number) {
    const m = this.found!.matrix.subarray(i * 16, i * 16 + 16)
    const e = this.clip.elements
    for (const { axis, side, corners } of faces) {
      // Only faces turned towards the eye.
      const ax = m[axis * 4],
        ay = m[axis * 4 + 1],
        az = m[axis * 4 + 2]
      const out = (this.eye.x - m[12]) * ax + (this.eye.y - m[13]) * ay + (this.eye.z - m[14]) * az
      if (out * side * 2 <= 0.5 * (ax * ax + ay * ay + az * az)) continue
      const points = corners.map(([a, b, c]) => {
        const x = m[0] * a + m[4] * b + m[8] * c + m[12],
          y = m[1] * a + m[5] * b + m[9] * c + m[13],
          z = m[2] * a + m[6] * b + m[10] * c + m[14]
        return [
          e[0] * x + e[4] * y + e[8] * z + e[12],
          e[1] * x + e[5] * y + e[9] * z + e[13],
          e[3] * x + e[7] * y + e[11] * z + e[15],
        ]
      })
      this.fill(points)
    }
  }
  // Draw one face. Points are clip x, y and w.
  private fill(points: number[][]) {
    const { least } = this
    const kept: number[][] = []
    points.forEach((p, i) => {
      const q = points[(i + 1) % points.length]
      if (p[2] >= least) kept.push(p)
      if (p[2] >= least !== q[2] >= least) {
        const t = (least - p[2]) / (q[2] - p[2])
        kept.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, least])
      }
    })
    if (kept.length < 3) return
    // Cell coordinates, with whole numbers on the borders between cells.
    const p = kept.map(([x, y, w]) => [
      ((x / w) * 0.5 + 0.5) * width,
      ((y / w) * 0.5 + 0.5) * height,
      1 / w,
    ])
    // Nearness is linear across the picture. Fit its plane by Newell's method.
    let nx = 0,
      ny = 0,
      nz = 0
    for (let i = 0; i < p.length; i++) {
      const a = p[i],
        b = p[(i + 1) % p.length]
      nx += (a[1] - b[1]) * (a[2] + b[2])
      ny += (a[2] - b[2]) * (a[0] + b[0])
      nz += (a[0] - b[0]) * (a[1] + b[1])
    }
    if (Math.abs(nz) < 1e-6) return
    const dx = -nx / nz,
      dy = -ny / nz
    // The farthest point of the wall within each cell.
    const base = p[0][2] - p[0][0] * dx - p[0][1] * dy + Math.min(0, dx) + Math.min(0, dy)
    let low = Infinity,
      high = -Infinity
    for (const a of p) {
      low = Math.min(low, a[1])
      high = Math.max(high, a[1])
    }
    const { near, part, mask, from, to } = this
    const end = Math.min(height - 1, Math.floor(high))
    for (let y = Math.max(0, Math.floor(low)); y <= end; y++) {
      // The span of samples inside the face on each row of samples in the cell.
      let first = Infinity,
        last = -Infinity
      for (let r = 0; r < rows; r++) {
        const at = y + (r + 0.5) / rows
        let left = Infinity,
          right = -Infinity
        for (let i = 0; i < p.length; i++) {
          const a = p[i],
            b = p[(i + 1) % p.length]
          if (a[1] > at === b[1] > at) continue
          const x = a[0] + ((b[0] - a[0]) * (at - a[1])) / (b[1] - a[1])
          left = Math.min(left, x)
          right = Math.max(right, x)
        }
        from[r] = Math.max(0, Math.ceil(left * columns - 0.5))
        to[r] = Math.min(width * columns, Math.floor(right * columns - 0.5) + 1)
        if (from[r] >= to[r]) continue
        first = Math.min(first, from[r])
        last = Math.max(last, to[r])
      }
      if (first >= last) continue
      const stop = Math.floor((last - 1) / columns)
      for (let x = Math.floor(first / columns), k = y * width + x; x <= stop; x++, k++) {
        const n = base + dx * x + dy * y
        if (n <= near[k]) continue
        let bits = 0
        for (let r = 0; r < rows; r++) {
          const a = Math.max(0, from[r] - x * columns),
            b = Math.min(columns, to[r] - x * columns)
          if (a < b) bits |= (((1 << (b - a)) - 1) << a) << (r * columns)
        }
        if (bits === -1) near[k] = n
        else if (bits) {
          // Several walls may close a cell between them.
          part[k] = mask[k] ? Math.min(part[k], n) : n
          mask[k] |= bits
          if (mask[k] === -1) {
            near[k] = Math.max(near[k], part[k])
            mask[k] = 0
          }
        }
      }
    }
  }
  hidden({ min, max }: T.Box3) {
    if (!this.active) return false
    const e = this.clip.elements
    let left = Infinity,
      right = -Infinity,
      bottom = Infinity,
      top = -Infinity,
      nearest = 0
    // This runs for thousands of boxes a frame. What two corners share is
    // worked out once.
    for (let k = 0; k < 2; k++) {
      const z = k ? max.z : min.z
      const zu = e[8] * z + e[12],
        zv = e[9] * z + e[13],
        zw = e[11] * z + e[15]
      for (let j = 0; j < 2; j++) {
        const y = j ? max.y : min.y
        const yu = e[4] * y + zu,
          yv = e[5] * y + zv,
          yw = e[7] * y + zw
        for (let i = 0; i < 2; i++) {
          const x = i ? max.x : min.x
          const w = e[3] * x + yw
          if (w < 0.3) return false
          const over = 1 / w
          const u = (e[0] * x + yu) * over,
            v = (e[1] * x + yv) * over
          if (u < left) left = u
          if (u > right) right = u
          if (v < bottom) bottom = v
          if (v > top) top = v
          if (over > nearest) nearest = over
        }
      }
    }
    return (
      left < 1 &&
      right > -1 &&
      bottom < 1 &&
      top > -1 &&
      this.closed(left, right, bottom, top, nearest * 1.0002)
    )
  }
  // Whether walls nearer than this fill every cell of a part of the picture.
  private closed(left: number, right: number, bottom: number, top: number, nearest: number) {
    const x0 = Math.max(0, Math.floor((left * 0.5 + 0.5) * width)),
      x1 = Math.min(width - 1, Math.floor((right * 0.5 + 0.5) * width)),
      y0 = Math.max(0, Math.floor((bottom * 0.5 + 0.5) * height)),
      y1 = Math.min(height - 1, Math.floor((top * 0.5 + 0.5) * height))
    if (x0 > x1 || y0 > y1) return false
    const { near } = this
    // From the top, where something hidden most often shows.
    for (let y = y1; y >= y0; y--)
      for (let k = y * width + x0, end = y * width + x1; k <= end; k++)
        if (near[k] <= nearest) return false
    return true
  }
}

const covers = new WeakMap<T.Object3D, Cover>()
// The cover for this camera's frame. Only the visitor's own eye, never a mirror.
export function eyeCover(scene: T.Object3D, camera: T.PerspectiveCamera) {
  let cover = covers.get(scene)
  if (!cover) covers.set(scene, (cover = new Cover()))
  cover.prepare(scene, camera)
  return cover
}
