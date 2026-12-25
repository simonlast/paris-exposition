import { grid } from '../../geometry/measures.ts'
import { setSmoothNormals } from '../../geometry/mold.ts'
import * as T from 'three'
import { carving } from '../../kit/carving.ts'
import { arches, type ArchName } from './bridgeArches.ts'
// The eastern row stands farther back from its central passage. Reach
// carries the outer moulding from the springing to the neighbouring shaft.
type Opening = typeof import('./shops/portals.json').south & { reach?: number }
// A45530 and A47154 show paired concave courses around a square pier.
// Continue the arc around each corner, with a hard return and a stepped lip.
// The lower course projects by the given share of the upper one.
function capital(lower: number) {
  const positions: number[] = [],
    indices: number[] = []
  function point(x: number, y: number, z: number) {
    const index = positions.length / 3
    positions.push(x, y, z)
    return index
  }
  const n = 12
  for (let side = 0; side < 4; side++) {
    // Exterior elevation of one face, starting at the left-hand corner.
    function rim(i: number, r: number, y: number, h: number) {
      const t = (2 * i) / n - 1
      const v = t * t
      const x = t * r,
        Y = y + h * v
      return side === 0
        ? point(x, Y, r)
        : side === 1
          ? point(r, Y, -x)
          : side === 2
            ? point(-x, Y, -r)
            : point(-r, Y, x)
    }
    // radius, central elevation and rise towards the corner
    const outline = [
      [lower, -0.555, 0.19],
      [lower, -0.262, 0.218],
      [1, -0.262, 0.218],
      [1, 0, 0.24],
    ]
    for (let j = 1; j < outline.length; j++) {
      const [a, b, c] = outline[j - 1],
        [d, e, f] = outline[j]
      for (let i = 0; i <= n; i++) {
        const p = rim(i, a, b, c),
          q = rim(i, d, e, f)
        if (i) indices.push(p - 2, p, q, q, p - 1, p - 2)
      }
    }
    for (const top of [true, false]) {
      const [r, y, h] = outline[top ? outline.length - 1 : 0]
      const ctr = point(0, y, 0)
      for (let i = 0; i <= n; i++) {
        const u = rim(i, r, y, h)
        if (i) top ? indices.push(ctr, u - 1, u) : indices.push(ctr, u, u - 1)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setIndex(indices)
  setSmoothNormals(g)
  return g
}
// A45530 and A47154. Eight flat uprights interrupt a round neck.
// Carry both dipped courses around the drum under the projecting lip.
function turret() {
  const p: number[] = [],
    ids: number[] = []
  const point = (x: number, y: number, z: number) => {
    p.push(x, y, z)
    return p.length / 3 - 1
  }
  const bottom = point(0, -0.93, 0),
    top = point(0, 0.02, 0)
  function row(i: number, r: number, y: number, h: number) {
    const sector = Math.PI / 4,
      a = Math.floor(i / 7) * sector
    const t = i % 7,
      post = t === 0 || t === 1
    const f = (t - 2) / 4
    const angle = a + (post ? (2 * t - 1) * 0.146 : 0.158 + f * (sector - 0.316))
    // Each post bridges the courses. A narrow step at its sides is
    // cast into the whole profile so no vertical plates can detach.
    const radius = post ? 0.671 + 0.06 * (r - 0.638) : r
    const rise = post ? 1 : (2 * f - 1) ** 2
    return point(radius * Math.sin(angle), y + h * rise, radius * Math.cos(angle))
  }
  const layers = [
    [0.577, -0.93, 0],
    [0.577, -0.131, 0.044],
    [0.621, -0.131, 0.044],
    [0.621, -0.053, 0.047],
    [0.645, -0.053, 0.047],
    [0.645, 0.027, 0.048],
  ]
  const n = 56
  for (let i = 0; i < n; i++) {
    for (let j = 1; j < layers.length; j++) {
      const [r, y, h] = layers[j - 1],
        [s, z, k] = layers[j]
      const a = row(i, r, y, h),
        b = row((i + 1) % n, r, y, h)
      const c = row(i, s, z, k),
        d = row((i + 1) % n, s, z, k)
      ids.push(a, b, c, c, b, d)
    }
    const [r, y, h] = layers[0],
      [s, z, k] = layers[layers.length - 1]
    ids.push(bottom, row((i + 1) % n, r, y, h), row(i, r, y, h))
    ids.push(top, row(i, s, z, k), row((i + 1) % n, s, z, k))
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setIndex(ids)
  setSmoothNormals(g)
  return g
}
// On the shafts between the shops the lower course stands some 2 cm proud.
export const cap = capital(0.935),
  pierCap = capital(0.968),
  crest = turret()
// A45530 x1510–1660. Four cuts separate wide faces in the return
// beside the carved jamb. Keep each arris just inside the plinth.
function foldedReturn() {
  const section = new T.Shape()
  section.moveTo(0.161, -0.058)
  section.lineTo(0.161, 0.002)
  for (let i = 0; i < 4; i++) {
    const a = 0.267 + i * 0.66
    section.lineTo(a - 0.008, 0.089)
    section.lineTo(a + 0.008, 0.089)
    section.lineTo(a + 0.336, -0.012)
    section.lineTo(a + 0.351, 0.019)
  }
  section.lineTo(2.765, 0.075)
  section.lineTo(2.82, 0.075)
  section.lineTo(2.82, -0.058)
  section.closePath()
  return new T.ExtrudeGeometry(section, { bevelEnabled: false, depth: 1 })
    .rotateX(Math.PI / 2)
    .translate(0, 0.5, 0)
}
export const delzaReturn = foldedReturn()

// The middle span has two curved sections on each shoulder. Keep the corner
// between them sharp and use the same points for cornice, carving and lights.
// Heights refer to the middle of the upper moulding. See research/central-crown.md.
// A47154 puts the west row's moulding 26 cm lower where it meets the pier.
function centralProfile(edge: number, half: number, crown: number, foot: number, d: number) {
  const point = (x: number, y: number) => new T.Vector2(x, y + d)
  const root = point(-edge, foot),
    turn = point(1.23 - half, 8.325),
    tip = point(-crown, 10.305)
  // A quadratic's midpoint drops by half the drop of its control point.
  const profile = (a: T.Vector2, b: T.Vector2, dip: number) => {
    const middle = a.clone().lerp(b, 0.5)
    middle.y -= 2 * dip
    return new T.QuadraticBezierCurve(a, middle, b)
  }
  const outer = profile(root, turn, (turn.y - root.y) / 4) // horizontal at the pier
  const inner = profile(turn, tip, 0.43)
  const left = [...outer.getPoints(10), ...inner.getPoints(10).slice(1)]
  const centre = profile(tip, new T.Vector2(crown, tip.y), 0.64)
  return [
    ...left,
    ...centre.getPoints(16).slice(1, -1),
    ...left.reverse().map((p) => new T.Vector2(-p.x, p.y)),
  ]
}

export function arcProfile({ center, half, high, crown, reach }: Opening, d: number) {
  if (center === 0) return centralProfile(half + (reach ?? 2.67), half, crown, reach ? 6.7 : 6.375, d)
  const edge = half + 3.08
  // Rol 751 west face. Projected shoulder rises from the return, then
  // bends sharply up towards the lip above the flat part of the soffit.
  const tip = high + 1.57 + d
  const left = new T.SplineCurve([
    new T.Vector2(-edge, 5.04 + d),
    new T.Vector2(-half - 1.3, 5.17 + d),
    new T.Vector2(-half - 0.55, 5.41 + d),
    new T.Vector2(-half, 5.63 + d),
    new T.Vector2(-half + 0.8, 6.28 + d),
    new T.Vector2(-crown, tip),
  ]).getPoints(20)
  const middle = Array.from({ length: 23 }, (_, i) => {
    const u = (i - 11) / 12
    return new T.Vector2(crown * u, tip - 0.55 * (1 - u * u))
  })
  return [...left, ...middle, ...left.reverse().map((p) => new T.Vector2(-p.x, p.y))]
}
// Uniform pitch follows the developed length instead of depending on
// tessellation. Lamps continue into the curved shoulder, up to the pier.
export function* lampStations(rim: T.Vector2[]) {
  const edge = rim[rim.length - 1].x
  let advance = 0.506
  for (let i = 0; i < rim.length - 1; i++) {
    const a = rim[i],
      b = rim[i + 1],
      length = a.distanceTo(b)
    for (; advance < length; advance += 0.204) {
      const x = a.x + ((b.x - a.x) * advance) / length,
        y = a.y + ((b.y - a.y) * advance) / length
      if (x > edge - 0.44) continue
      yield { x, y }
    }
    advance -= length
  }
}

const pattern = carving('repeat')
const periodX = 0.96,
  periodY = 0.98
export const archTile = { x: periodX, y: periodY }
// A47154, left shoulder of the middle arch. The first rosette stands 0.31 m
// from the pier and 0.72 m over the ledge. In tile units its centre is at
// (0.413, 0.385) from the upper left. x + the first number and the second - y
// are metres from the corner of a tile.
export const archChart = [8.7, 5.332]
const [chartX, chartY] = archChart
const depthScale = 1.04
// Derive slopes in metres on the unclipped repeating relief before resampling
// onto the warped arch grids. Neighbours wrap over the duplicated end column.
function slopes(cast: T.PlaneGeometry) {
  const n = cast.parameters.widthSegments
  const height = (x: number, y: number) =>
    cast.attributes.position.getZ(((x + n) % n) + ((y + n) % n) * (n + 1))
  const field = new T.BufferAttribute(new Float32Array((n + 1) ** 2 * 2), 2)
  for (let y = 0; y <= n; y++)
    for (let x = 0; x <= n; x++) {
      const du = (height(x - 1, y) - height(x + 1, y)) * 0.5
      const dv = (height(x, y + 1) - height(x, y - 1)) * 0.5
      field.setXY(y * (n + 1) + x, (du * n * depthScale) / periodX, (dv * n * depthScale) / periodY)
    }
  return field
}
const castSlopes = slopes(pattern)
// Three points of the grid to each 3 cm, so the leaves are round and shade
// each other. The first reduced level is every third point.
const fine = 3

// Every row uses the same abscissas. Intersect the curved moulding once
// per column and keep the vertex order of the original indexed grid.
export function archRelief(
  { half, flat, high, spring: low, impost }: Opening,
  rim: T.Vector2[],
  j: number,
) {
  const edge = rim[rim.length - 1].x
  const cheek = j === 0 || j === 6
  const centralCheek = cheek && half > 5
  const g = grid(
      fine * (centralCheek ? 117 : cheek || half > 5 ? 80 : 64),
      fine * (centralCheek ? 96 : cheek ? 84 : 60),
    ),
    p = g.attributes.position
  g.userData.step = fine
  const shoulder = half > 5 && (j === 1 || j === 5)
  const slopes = cheek || shoulder ? new Float32Array(2 * p.count) : undefined
  const lean = new Float32Array(2 * p.count)
  const N = pattern.parameters.widthSegments
  const carving = pattern.attributes.position.array,
    leaning = castSlopes.array
  // As on the gallery panels, the fold shader and its target read color.x.
  const tint = new T.BufferAttribute(new Uint8Array(p.count), 1, true)
  g.setAttribute('color', tint)
  const stride = g.parameters.widthSegments + 1
  for (let col = 0; col < stride; col++) {
    const u0 = p.getX(col) + 0.5
    const x = cheek
      ? (j === 0 ? -1 : 1) * (half + (j === 0 ? 1 - u0 : u0) * (edge - 0.33 - half))
      : ((2 * (j - 1 + u0)) / 5 - 1) * half
    const l = rim.findIndex((v) => v.x > x),
      a = rim[l - 1],
      b = rim[l]
    const top = a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x) - 0.18
    const bottom = cheek
      ? impost + 0.1
      : high - ((high - low) * Math.max(0, Math.abs(x) - flat)) / (half - flat) + 0.115
    const u = (((x + chartX) / periodX + 20) % 1) * N
    const ix = Math.floor(u),
      h = u - ix
    for (let i = col; i < p.count; i += stride) {
      // A47154. One rigid pattern across the entire span, trimmed by
      // both mouldings. Phase is shared across independently culled grids.
      // Keep the lower repeats on a constant pitch. Only the final rows
      // stretch up to follow the curved rim. Each 2.34 m cheek covers 39/16 tiles.
      const t = p.getY(i) + 0.5
      const row = (t * g.parameters.heightSegments) / fine
      let y = centralCheek
        ? bottom +
          Math.min(row, 60) * (periodY / 36) +
          (Math.max(0, row - 60) * (top - bottom - (60 * periodY) / 36)) /
            (g.parameters.heightSegments / fine - 60)
        : bottom + (top - bottom) * t
      if (centralCheek) {
        // Both grids use 60 rows above the spring at the joint. The lower
        // 36 end on a common coarse row, so the shared edge survives the fold.
        const join = low + 0.115
        const seam =
          row <= 36
            ? y + (join - bottom - periodY) * T.MathUtils.smoothstep(row, 0, 36)
            : join + ((top - join) * (row - 36)) / 60
        y = T.MathUtils.lerp(seam, y, T.MathUtils.smoothstep(Math.abs(x) - half, 0, 0.1))
      }
      g.attributes.uv.setXY(i, x, y)
      const v = (((chartY - y) / periodY + 20) % 1) * N
      const iy = Math.floor(v),
        k = ix + iy * (N + 1),
        w = v - iy
      const under = k + N + 1
      const sample = (field: ArrayLike<number>, size: number, channel: number) =>
        (field[size * k + channel] * (1 - h) + field[size * (k + 1) + channel] * h) * (1 - w) +
        (field[size * under + channel] * (1 - h) + field[size * (under + 1) + channel] * h) * w
      // A smooth margin, about 17 cm wide, runs round the opening between the
      // arris and the carving. A45530 and A47154 both show it.
      const rise = (high - low) / (half - flat)
      const reach = Math.max(
        Math.abs(x) - half,
        (y - low - rise * (half - Math.abs(x))) / Math.hypot(1, rise),
        Math.min(y - high, half - Math.abs(x)),
      )
      const carved = T.MathUtils.smoothstep(reach, 0.17, 0.2)
      // A47154. The margin rolls over into the opening and takes half shade.
      const roll = 0.75 * T.MathUtils.smoothstep(0.17 - reach, 0, 0.09)
      const beside = Math.abs(x) - half >= reach
      const slant = beside ? 1 : rise / Math.hypot(1, rise)
      lean[2 * i] = -Math.sign(x) * roll * (reach > 0 && Math.abs(x) > flat ? slant : 0)
      lean[2 * i + 1] = -roll * (beside ? 0 : Math.abs(x) > flat ? 1 / Math.hypot(1, rise) : 1)
      const mask = Math.min(
        1,
        16 * (top - y),
        16 * (y - bottom),
        16 * Math.max(0, edge - 0.33 - Math.abs(x)),
        cheek ? 16 * Math.max(Math.abs(x) - half, y - low - 0.115) : 1,
      )
      p.setXYZ(
        i,
        x,
        y,
        0.002 + T.MathUtils.lerp(0.024, sample(carving, 3, 2), carved) * mask * depthScale,
      )
      // Where the rim truncates a leaf, keep true normals from the cut mesh.
      if (slopes && mask === 1 && carved === 1) {
        slopes[2 * i] = sample(leaning, 2, 0)
        slopes[2 * i + 1] = sample(leaning, 2, 1)
      }
      // The shader reads this as how far the carving covers the wall.
      tint.setX(i, carved * T.MathUtils.clamp(mask, 0, 1))
    }
  }
  if (shoulder && j === 1) {
    // Here both mouldings climb. Keep each diagonal on the short path
    // across the slope, preserving the same carved vertices and winding.
    const index = g.index!.array
    for (let k = 0; k < index.length; k += 6) {
      index[k + 2] = index[k + 4]
      index[k + 3] = index[k]
    }
  }
  setSmoothNormals(g)
  if (slopes) {
    const n = new T.Vector3(),
      face = new T.Vector3()
    for (let i = 0; i < p.count; i++) {
      const dx = slopes[2 * i],
        dy = slopes[2 * i + 1]
      if (dx || dy) {
        n.set(dx, dy, 1).normalize()
        if (!cheek) {
          face.fromBufferAttribute(g.attributes.normal, i)
          // Let one repeat carry the cast's local slope into the sloping
          // strip. Use geometric normals again beyond that repeat.
          const distance = half - Math.abs(p.getX(i))
          const blend = T.MathUtils.smoothstep(distance, 0, periodX)
          n.lerp(face, blend).normalize()
        }
        g.attributes.normal.setXYZ(i, n.x, n.y, n.z)
      }
    }
  }
  const { normal } = g.attributes
  for (let i = 0; i < p.count; i++) {
    const [a, b] = [lean[2 * i], lean[2 * i + 1]]
    if (!a && !b) continue
    const s = 1 / Math.hypot(1, a, b)
    normal.setXYZ(i, a * s, b * s, s)
  }
  facing(g, 1)
  facing(g, fine)
  return g
}

/** The lists of one of the seven faces over an arch, for `archFrom`. */
export function carvedArch(name: ArchName, place: number) {
  const opening = arches[name]
  const g = archRelief(opening, arcProfile(opening, archRim), place)
  const { position, normal, uv, color } = g.attributes
  const { widthSegments: wide, heightSegments: high } = g.parameters
  return {
    position: position.array as Float32Array<ArrayBuffer>,
    normal: normal.array as Float32Array<ArrayBuffer>,
    uv: uv.array as Float32Array<ArrayBuffer>,
    color: color.array as Uint8Array<ArrayBuffer>,
    index: g.index!.array as Uint16Array<ArrayBuffer> | Uint32Array<ArrayBuffer>,
    size: { wide, high },
  }
}
export function archFrom({ position, normal, uv, color, index, size }: ReturnType<typeof carvedArch>) {
  const g = new T.PlaneGeometry()
  g.setAttribute('position', new T.BufferAttribute(position, 3))
  g.setAttribute('normal', new T.BufferAttribute(normal, 3))
  g.setAttribute('uv', new T.BufferAttribute(uv, 2))
  g.setAttribute('color', new T.BufferAttribute(color, 1, true))
  g.setIndex(new T.BufferAttribute(index, 1))
  Object.assign(g.parameters, { widthSegments: size.wide, heightSegments: size.high })
  g.userData.step = fine
  return g
}
/** Where the outer moulding over the carving lies, out from the opening. */
export const archRim = -0.215

// Seen from afar only every few points of the steep carving are drawn, and a corner's
// normal can then turn away from its own triangle and go black. Bend those few back.
function facing(g: T.PlaneGeometry, step: number) {
  const { widthSegments: w, heightSegments: h } = g.parameters
  const rising = g.index!.getX(2) === w + 2
  // Both lists are plain, and three's vectors would take ten times as long.
  const p = g.attributes.position.array,
    normal = g.attributes.normal.array
  let bent = true
  const bend = (i: number, x: number, y: number, z: number) => {
    const nx = normal[3 * i],
      ny = normal[3 * i + 1],
      nz = normal[3 * i + 2]
    const off = 0.04 - (nx * x + ny * y + nz * z)
    if (off <= 0) return
    bent = true
    const by = off + 0.02
    const cx = nx + x * by,
      cy = ny + y * by,
      cz = nz + z * by
    const s = 1 / (Math.sqrt(cx * cx + cy * cy + cz * cz) || 1)
    normal[3 * i] = cx * s
    normal[3 * i + 1] = cy * s
    normal[3 * i + 2] = cz * s
  }
  const corner = (i: number, j: number, k: number) => {
    const x = p[3 * i],
      y = p[3 * i + 1],
      z = p[3 * i + 2]
    const ax = p[3 * j] - x,
      ay = p[3 * j + 1] - y,
      az = p[3 * j + 2] - z,
      bx = p[3 * k] - x,
      by = p[3 * k + 1] - y,
      bz = p[3 * k + 2] - z
    const nx = ay * bz - az * by,
      ny = az * bx - ax * bz,
      nz = ax * by - ay * bx
    const s = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1)
    bend(i, nx * s, ny * s, nz * s)
    bend(j, nx * s, ny * s, nz * s)
    bend(k, nx * s, ny * s, nz * s)
  }
  // Bending a normal towards one triangle can turn it from the next, so go round again.
  for (let round = 0; round < 4 && bent; round++) {
    bent = false
    for (let y = 0; y < h; y += step)
      for (let x = 0; x < w; x += step) {
        const i = y * (w + 1) + x,
          right = i + Math.min(step, w - x),
          under = Math.min(step, h - y) * (w + 1)
        if (rising) {
          corner(i, i + under, right + under)
          corner(i, right + under, right)
        } else {
          corner(i, i + under, right)
          corner(i + under, right + under, right)
        }
      }
  }
}

// The hood in A45530 has a curved return, a square lower lip and a
// recessed bulb. Its inner cheek is visible when walking past the pier.
// Close the mounting side of the curved shell.
function fixture() {
  const lower = 7.275,
    start = 0.41,
    reach = 0.26,
    rise = 0.36,
    y = lower + 0.117
  // Keep the measured lip and crown. Both A45530 and A47154
  // show a tall, shallow return, with the bulb just below it.
  function arc(inset: number) {
    return Array.from({ length: 13 }, (_, i) => {
      const angle = ((1 - i / 12) * Math.PI) / 2
      return new T.Vector2(
        start + (reach - inset) * Math.cos(angle),
        y + (rise - inset) * Math.sin(angle),
      )
    })
  }
  const outer = [...arc(0), new T.Vector2(start + reach, lower)]
  const inner = [...arc(0.028), new T.Vector2(start + reach - 0.028, lower)]
  const shell = new T.ExtrudeGeometry(new T.Shape([...outer, ...inner.slice().reverse()]), {
    depth: 0.215,
    bevelEnabled: false,
  })
  shell.translate(0, 0, -0.1075)
  // Close the outer cheek only. The bulb remains accessible from below.
  const cheek = new T.ExtrudeGeometry(new T.Shape([...inner, new T.Vector2(start, lower)]), {
    depth: 1,
    bevelEnabled: false,
  })
  cheek.translate(0, 0, -0.5)
  return { hood: shell, hoodCheek: cheek }
}
const { hood, hoodCheek } = fixture()

export function pierLamp(
  put: import('./street').Put,
  { stucco, bronze, stone }: import('../../kit/streetMaterials').Finishes,
  returnBlock: T.BufferGeometry,
  socket: T.BufferGeometry,
  bead: T.BufferGeometry,
  i: number,
) {
  const x = i * 0.855,
    lowered = 0.16
  // A short return under the visor catches light in both plates.
  put(returnBlock, stucco, 0xe1d9c9, x, 7.035, 0.43, 0.2, 0.19, 0.06)
  put(hood, stucco, 0xf1e7d3, x, -lowered, 0, 1, 1, 1, 0, 0, -Math.PI / 2)
  put(hoodCheek, stucco, 0xd7cfc3, i * 0.944, -lowered, 0, 1, 1, 0.02, 0, 0, -Math.PI / 2)
  put(socket, bronze, 0x282626, x, 7.312, 0.575, 0.009, 0.35, 0.009)
  put(bead, stone, 0xbab09f, x, 7.13, 0.575, 0.055, 0.055, 0.055)
}
