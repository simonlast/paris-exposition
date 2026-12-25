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
  // Each mesh, and where its walls end in the lists above.
  meshes: { mesh: T.Mesh; end: number; shown: boolean }[]
  around: Around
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
  around: Around
}
// The walls that may be large enough to draw from anywhere within a step of `from`, so that
// not all of the fair is looked through for every picture.
type Around = { from: T.Vector3; list: number[]; reach: Float64Array }
const step = 4
// How far from the eye each may stand before it is too small. A wall is drawn if it covers at least the least angle from its nearest point.
const aroundOf = (wall: number[], centre: number[]): Around => ({
  from: new T.Vector3(Infinity, 0, 0),
  list: [],
  reach: Float64Array.from(wall, (w, i) => centre[4 * i + 3] + Math.sqrt(Math.abs(w) / leastAngle)),
})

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
    around: aroundOf(wall, centre),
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
    meshes,
    around: aroundOf(wall, centre),
    faces: facesOf(scene, eye),
  }
}

// Corners of each face of the unit box, in order round it, three numbers each, and its
// outward axis.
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
      ].flatMap(([a, b]) => {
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
  // The face being drawn: clip x, y and w of each corner, what of it lies before the eye, and
  // that in cells with its nearness. Kept, as hundreds are drawn a frame.
  private points = new Float64Array(12)
  private kept = new Float64Array(24)
  private cells = new Float64Array(24)
  // Those chosen for this frame, and how large each looks.
  private chosen: number[] = []
  private angles = new Float64Array(0)
  private planes = new Float64Array(24)
  private from = new Int32Array(height * rows)
  private to = new Int32Array(height * rows)
  private clip = new T.Matrix4()
  private frustum = new T.Frustum()
  private eye = new T.Vector3()
  private active = false
  private least = 0.2
  private last = new T.Matrix4().multiplyScalar(0)
  prepare(scene: T.Object3D, camera: T.PerspectiveCamera) {
    this.clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    this.found ??= solids(scene, camera.layers)
    let same = this.clip.equals(this.last)
    // A wall that is switched off hides nothing.
    for (const { meshes } of [this.found, this.found.faces])
      for (const item of meshes) {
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
    this.frustum.planes.forEach(({ normal, constant }, i) =>
      this.planes.set([normal.x, normal.y, normal.z, constant], 4 * i),
    )
    const { hollow } = this.found
    const { x, z } = this.eye
    const boxes = this.largest(
      this.found,
      most,
      (i, cx, cz) => !hollow[i] || Math.hypot(cx - x, cz - z) >= 20,
    )
    for (let k = 0; k < boxes; k++) this.box(this.chosen[k])
    const flat = this.found.faces
    const { corners, wall } = flat
    const { points } = this
    const e = this.clip.elements
    // The large triangles that are turned towards the eye.
    const triangles = this.largest(flat, mostFaces, (i) => wall[i] <= 0 || this.towards(corners, 9 * i))
    for (let k = 0; k < triangles; k++) {
      for (let c = 0, at = 9 * this.chosen[k]; c < 9; c += 3, at += 3) {
        const x = corners[at],
          y = corners[at + 1],
          z = corners[at + 2]
        points[c] = e[0] * x + e[4] * y + e[8] * z + e[12]
        points[c + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]
        points[c + 2] = e[3] * x + e[7] * y + e[11] * z + e[15]
      }
      this.fill(3)
    }
  }
  // Puts those in the picture that look largest into `chosen`, the largest first, and says
  // how many. There are many thousands, and most are too far away.
  private largest(
    { centre, wall, around, meshes }: Omit<Faces, 'corners'>,
    limit: number,
    fits: (i: number, x: number, z: number) => boolean,
  ) {
    const { chosen, planes } = this
    const { x: ex, y: ey, z: ez } = this.eye
    if (this.angles.length < wall.length) this.angles = new Float64Array(wall.length)
    const { angles } = this
    chosen.length = 0
    const { reach } = around
    if (!(around.from.distanceTo(this.eye) < step)) {
      around.from.copy(this.eye)
      around.list = []
      for (let i = 0; i < wall.length; i++) {
        const x = centre[4 * i] - ex,
          y = centre[4 * i + 1] - ey,
          z = centre[4 * i + 2] - ez,
          far = reach[i] + step
        if (x * x + y * y + z * z <= far * far) around.list.push(i)
      }
    }
    let mesh = 0
    search: for (const i of around.list) {
      while (meshes[mesh].end <= i) mesh++
      if (!meshes[mesh].shown) continue
      const x = centre[4 * i],
        y = centre[4 * i + 1],
        z = centre[4 * i + 2],
        r = centre[4 * i + 3]
      const far = (x - ex) * (x - ex) + (y - ey) * (y - ey) + (z - ez) * (z - ez)
      if (far > reach[i] * reach[i]) continue
      for (let p = 0; p < 24; p += 4)
        if (planes[p] * x + planes[p + 1] * y + planes[p + 2] * z + planes[p + 3] < -r) continue search
      if (!fits(i, x, z)) continue
      const away = Math.max(0.5, Math.sqrt(far) - r)
      angles[i] = Math.abs(wall[i]) / (away * away)
      chosen.push(i)
    }
    chosen.sort((a, b) => angles[b] - angles[a])
    return Math.min(limit, chosen.length)
  }
  // Whether the front of a triangle faces the eye.
  private towards(p: Float32Array, at: number) {
    const x = p[at],
      y = p[at + 1],
      z = p[at + 2]
    const a = p[at + 3] - x,
      b = p[at + 4] - y,
      c = p[at + 5] - z,
      d = p[at + 6] - x,
      e = p[at + 7] - y,
      f = p[at + 8] - z
    const { eye } = this
    return (
      (eye.x - x) * (b * f - c * e) + (eye.y - y) * (c * d - a * f) + (eye.z - z) * (a * e - b * d) > 0
    )
  }
  private box(i: number) {
    const m = this.found!.matrix
    const o = i * 16
    const e = this.clip.elements
    const { points } = this
    for (const { axis, side, corners } of faces) {
      // Only faces turned towards the eye.
      const ax = m[o + axis * 4],
        ay = m[o + axis * 4 + 1],
        az = m[o + axis * 4 + 2]
      const out =
        (this.eye.x - m[o + 12]) * ax + (this.eye.y - m[o + 13]) * ay + (this.eye.z - m[o + 14]) * az
      if (out * side * 2 <= 0.5 * (ax * ax + ay * ay + az * az)) continue
      for (let k = 0; k < 12; k += 3) {
        const a = corners[k],
          b = corners[k + 1],
          c = corners[k + 2]
        const x = m[o] * a + m[o + 4] * b + m[o + 8] * c + m[o + 12],
          y = m[o + 1] * a + m[o + 5] * b + m[o + 9] * c + m[o + 13],
          z = m[o + 2] * a + m[o + 6] * b + m[o + 10] * c + m[o + 14]
        points[k] = e[0] * x + e[4] * y + e[8] * z + e[12]
        points[k + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]
        points[k + 2] = e[3] * x + e[7] * y + e[11] * z + e[15]
      }
      this.fill(4)
    }
  }
  // Draw one face, whose corners lie in `points`.
  private fill(corners: number) {
    const { least, points, kept, cells: p } = this
    let n = 0
    for (let i = 0; i < corners; i++) {
      const a = 3 * i,
        b = 3 * ((i + 1) % corners)
      const w = points[a + 2],
        v = points[b + 2]
      if (w >= least) {
        kept[n++] = points[a]
        kept[n++] = points[a + 1]
        kept[n++] = w
      }
      if (w >= least !== v >= least) {
        const t = (least - w) / (v - w)
        kept[n++] = points[a] + (points[b] - points[a]) * t
        kept[n++] = points[a + 1] + (points[b + 1] - points[a + 1]) * t
        kept[n++] = least
      }
    }
    if (n < 9) return
    // Cell coordinates, with whole numbers on the borders between cells.
    let left = Infinity,
      right = -Infinity,
      low = Infinity,
      high = -Infinity,
      nearest = 0
    for (let i = 0; i < n; i += 3) {
      const over = 1 / kept[i + 2]
      const x = (p[i] = (kept[i] * over * 0.5 + 0.5) * width),
        y = (p[i + 1] = (kept[i + 1] * over * 0.5 + 0.5) * height)
      p[i + 2] = over
      if (x < left) left = x
      if (x > right) right = x
      if (y < low) low = y
      if (y > high) high = y
      if (over > nearest) nearest = over
    }
    // Beside the picture, or behind nearer walls throughout.
    if (right <= 0 || left >= width || high <= 0 || low >= height) return
    if (this.closed(left, right, low, high, nearest)) return
    // Nearness is linear across the picture. Fit its plane by Newell's method.
    let nx = 0,
      ny = 0,
      nz = 0
    for (let i = 0; i < n; i += 3) {
      const j = i + 3 < n ? i + 3 : 0
      nx += (p[i + 1] - p[j + 1]) * (p[i + 2] + p[j + 2])
      ny += (p[i + 2] - p[j + 2]) * (p[i] + p[j])
      nz += (p[i] - p[j]) * (p[i + 1] + p[j + 1])
    }
    if (Math.abs(nz) < 1e-6) return
    const dx = -nx / nz,
      dy = -ny / nz
    // The farthest point of the wall within each cell.
    const base = p[2] - p[0] * dx - p[1] * dy + Math.min(0, dx) + Math.min(0, dy)
    const { near, part, mask, from, to } = this
    // Where each row of samples begins and ends inside the face. Its outline crosses a row
    // twice, so every edge only looks at the rows that it crosses.
    const top = Math.max(0, Math.floor(low)),
      end = Math.min(height - 1, Math.floor(high))
    from.fill(width * columns, top * rows, (end + 1) * rows)
    to.fill(0, top * rows, (end + 1) * rows)
    for (let i = 0; i < n; i += 3) {
      const j = i + 3 < n ? i + 3 : 0
      const up = p[j + 1] > p[i + 1]
      const a = up ? i : j,
        b = up ? j : i
      const y = p[a + 1]
      const slope = (p[b] - p[a]) / (p[b + 1] - y)
      // Rows whose samples lie from the lower corner on, but below the upper one.
      const last = Math.min((end + 1) * rows, Math.ceil(p[b + 1] * rows - 0.5))
      for (let r = Math.max(top * rows, Math.ceil(y * rows - 0.5)); r < last; r++) {
        const x = p[a] + slope * ((r + 0.5) / rows - y)
        const f = Math.max(0, Math.ceil(x * columns - 0.5)),
          t = Math.min(width * columns, Math.floor(x * columns - 0.5) + 1)
        if (f < from[r]) from[r] = f
        if (t > to[r]) to[r] = t
      }
    }
    for (let y = top; y <= end; y++) {
      // The samples that any row in the cell has inside the face, and those that all have.
      let first = width * columns,
        last = 0,
        inner = 0,
        outer = width * columns
      for (let r = y * rows; r < (y + 1) * rows; r++) {
        const f = from[r],
          t = to[r]
        if (f > inner) inner = f
        if (t < outer) outer = t
        if (f >= t) continue
        if (f < first) first = f
        if (t > last) last = t
      }
      if (first >= last) continue
      const row = y * width,
        start = base + dy * y
      const begin = Math.floor(first / columns),
        stop = Math.floor((last - 1) / columns) + 1
      // Cells from here up to there are filled throughout.
      const whole = Math.min(stop, Math.ceil(inner / columns)),
        broken = Math.max(whole, Math.floor(outer / columns))
      for (let x = whole; x < broken; x++) {
        const n = start + dx * x
        if (n > near[row + x]) near[row + x] = n
      }
      for (let x = begin; x < stop; x++) {
        if (x === whole) {
          x = broken
          if (x >= stop) break
        }
        const k = row + x
        const n = start + dx * x
        if (n <= near[k]) continue
        let bits = 0
        for (let r = 0; r < rows; r++) {
          const a = Math.max(0, from[y * rows + r] - x * columns),
            b = Math.min(columns, to[y * rows + r] - x * columns)
          if (a < b) bits |= (((1 << (b - a)) - 1) << a) << (r * columns)
        }
        if (!bits) continue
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
      this.closed(
        (left * 0.5 + 0.5) * width,
        (right * 0.5 + 0.5) * width,
        (bottom * 0.5 + 0.5) * height,
        (top * 0.5 + 0.5) * height,
        nearest * 1.0002,
      )
    )
  }
  // Whether walls nearer than this fill every cell of a part of the picture, in cells.
  private closed(left: number, right: number, bottom: number, top: number, nearest: number) {
    const x0 = Math.max(0, Math.floor(left)),
      x1 = Math.min(width - 1, Math.floor(right)),
      y0 = Math.max(0, Math.floor(bottom)),
      y1 = Math.min(height - 1, Math.floor(top))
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
