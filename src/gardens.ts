import * as T from 'three'
import { beam, box, closeCity, group, oval, placement, relief } from './kit.ts'
import { lampShadow } from './bridgeLights.ts'
import { atlasUV, type PlantTextures } from './plantAtlas.ts'
import { leafMaterial } from './treeMaterial.ts'
import { grow, plantBedding, tussockGLSL, tussocks, type Seedling } from './bedding.ts'

// Beds, hedges, climbers and lawns. Constructors call these while they lay out
// a garden, then plantGardens draws everything. World metres. Inside group()
// they follow the group, like the parts in kit.ts.
//
// Nothing here is neat. The plates show plants a summer past their planting:
//   A47096S  pelargoniums domed as high as their tubs and spilling to the turf
//   A45549S  shaggy box edging, mixed bedding, a tall uneven hedge behind
//   A45587S  roof borders breaking over the cornice, ragged on the sky
//   A45514, A47055S, A47102S  creeper on pillars, thin above and thick below
// Species follow the photographs where they can be read. Positions of single
// plants are invented.
type Sprout = {
  x: number
  y: number
  z: number
  w: number
  h: number
  turn: number
  tilt?: T.Vector3
  colour?: number
}
// Roof hedges, seen only from below, are sprigs on cards. Everything a visitor
// can approach is modelled leaf by leaf in bedding.ts.
const roofs: Sprout[][] = []
const leafwise = { geranium: 'pelargonium', leafy: 'foliage', daisy: 'daisy', ivy: 'ivy' } as const
const plant = (kind: keyof typeof leafwise, sprouts: Sprout[]) =>
  grow(
    leafwise[kind],
    sprouts.map(({ w, h, ...at }) => ({ ...at, size: w, height: h })),
  )

function clip(sprouts: Sprout[]) {
  const place = placement(),
    e = place.elements
  const bearing = Math.atan2(e[8], e[10])
  const p = new T.Vector3()
  for (const s of sprouts) {
    p.set(s.x, s.y, s.z).applyMatrix4(place)
    s.x = p.x
    s.y = p.y
    s.z = p.z
    s.turn += bearing
    s.tilt?.transformDirection(place)
  }
  roofs.push(sprouts)
}

// Local seeds leave the shared layout sequence in kit.ts untouched.
export function dice(x: number, z: number) {
  const p = new T.Vector3(x, 0, z).applyMatrix4(placement())
  let a =
    Math.imul(Math.round(p.x * 100) ^ 0x5bd1e995, 0x9e3779b1) ^
    Math.imul(Math.round(p.z * 100), 0x85ebca6b)
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
// Slow swells from -1 to 1. Growth is uneven by the yard, not by the leaf.
const swell = (x: number, y: number, z: number) =>
  0.5 * Math.sin(2.3 * x + 1.1 * z + 0.7 * y) +
  0.3 * Math.sin(3.7 * z - 2.9 * x + 4.1 * y) +
  0.2 * Math.sin(7.3 * x + 6.1 * z + 5.3 * y)

// Turf cut into tiles, so that blades are drawn only around the visitor.
const turfs: T.Matrix4[] = []
export function lawn(x: number, z: number, w: number, d: number, y = 0.06) {
  turfs.push(placement().multiply(new T.Matrix4().makeScale(w, 1, d).setPosition(x, y, z)))
  // Blades stand over it near the visitor. Mowers miss the edges, where the
  // grass is longer. A47096S has them clean against the curb.
  const tile = Math.min(0.6, w, d)
  const nx = Math.max(1, Math.round(w / tile)),
    nz = Math.max(1, Math.round(d / tile))
  // Broad lawns are only walked beside.
  const all = w * d < 700
  const sod: Seedling[] = []
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const rim = Math.min(i, j, nx - 1 - i, nz - 1 - j)
      if (!all && rim > 14) continue
      const px = x + ((i + 0.5) / nx - 0.5) * (w - 0.02),
        pz = z + ((j + 0.5) / nz - 0.5) * (d - 0.02)
      sod.push({
        x: px,
        y,
        z: pz,
        size: (0.97 * tile) / 0.62,
        height: (rim ? 1 : 1.2) * uneven(px, pz),
        turn: quarter(px, pz),
      })
    }
  grow('sward', sod)
}

// A lawn that follows its own ground. The shape is in the coordinates of the
// surrounding group(), and gardens that name the same key share it.
const swards = new Map<string, { shape: T.BufferGeometry; at: T.Matrix4[] }>()
export function sward(key: string, make: () => T.BufferGeometry) {
  let lot = swards.get(key)
  if (!lot) swards.set(key, (lot = { shape: make(), at: [] }))
  lot.at.push(placement())
}
// Tiles of blades, 57 cm square, for a lawn of any outline.
export function blades(
  at: [x: number, z: number][],
  height: (x: number, z: number) => number,
  wild = false,
  size = 0.96,
) {
  grow(
    wild ? 'rough' : 'sward',
    at.map(([x, z]) => ({
      x,
      y: height(x, z),
      z,
      size,
      height: uneven(x, z),
      turn: quarter(x, z),
      // Lie along the slope, or half of a tile would sink into it.
      tilt: new T.Vector3(
        height(x - 0.2, z) - height(x + 0.2, z),
        0.4,
        height(x, z - 0.2) - height(x, z + 0.2),
      ).normalize(),
    })),
  )
}
// Blades inside any closed outline, over ground drawn by its owner.
export function turfed(
  line: readonly (readonly [x: number, z: number])[],
  height: (x: number, z: number) => number,
  { wild = false, tile = 0.52, trim = false } = {},
) {
  const inside = (x: number, z: number) => {
    let odd = false
    line.forEach(([a, b], i) => {
      const [c, d] = line[(i + 1) % line.length]
      if (b > z !== d > z && x < a + ((c - a) * (z - b)) / (d - b)) odd = !odd
    })
    return odd
  }
  const xs = line.map((p) => p[0]),
    zs = line.map((p) => p[1])
  const r = 0.2 * tile
  const at: [number, number][] = []
  // Trimmed: whole tiles in the middle and quarter tiles along the edge, so that
  // the blades end where the outline does.
  if (trim) {
    const fine: [number, number][] = []
    const clear = (x: number, z: number, r: number) =>
      [-r, 0, r].every((a) => [-r, 0, r].every((b) => inside(x + a, z + b)))
    const half = tile / 2,
      quarter = tile / 4
    for (let x = Math.min(...xs) + half; x < Math.max(...xs) + half; x += tile)
      for (let z = Math.min(...zs) + half; z < Math.max(...zs) + half; z += tile)
        if (clear(x, z, 0.58 * tile)) at.push([x, z])
        else
          for (const a of [-quarter, quarter])
            for (const b of [-quarter, quarter]) {
              const small: [number, number] = [x + a, z + b]
              if (clear(...small, 0.17 * tile)) fine.push(small)
            }
    blades(fine, height, wild, 0.96 * 0.5 * (tile / 0.52))
    return blades(at, height, wild)
  }
  for (let x = Math.min(...xs) + tile / 2; x < Math.max(...xs); x += tile)
    for (let z = Math.min(...zs) + tile / 2; z < Math.max(...zs); z += tile)
      if ([-r, r].every((a) => [-r, r].every((b) => inside(x + a, z + b)))) at.push([x, z])
  blades(at, height, wild)
  fringe(line, height, 0.02, wild)
}
type Ring = readonly (readonly [x: number, z: number])[]
// Triangles over an outline, cut until none is longer than `size`. Edges are
// halved by their length alone, so neighbours always meet.
export function sheet(line: Ring, height: (x: number, z: number) => number, size: number) {
  const flat = line.map(([x, z]) => new T.Vector2(x, z))
  let triangles = T.ShapeUtils.triangulateShape(flat, []).map((t) => t.map((i) => line[i]))
  for (let cut = true; cut;) {
    cut = false
    triangles = triangles.flatMap((t) => {
      const sides = [0, 1, 2].map((i) => {
        const [a, b] = [t[i], t[(i + 1) % 3]]
        return Math.hypot(a[0] - b[0], a[1] - b[1])
      })
      const i = sides.indexOf(Math.max(...sides))
      if (sides[i] < size) return [t]
      cut = true
      const [a, b, c] = [t[i], t[(i + 1) % 3], t[(i + 2) % 3]]
      const m: readonly [number, number] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
      return [
        [a, m, c],
        [m, b, c],
      ]
    })
  }
  const known = new Map<string, number>(),
    xyz: number[] = [],
    index: number[] = []
  for (const t of triangles) {
    const [a, b, c] = t
    const up = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0
    for (const [x, z] of up ? t : [a, c, b]) {
      const key = x.toFixed(4) + ' ' + z.toFixed(4)
      if (!known.has(key)) {
        known.set(key, xyz.length / 3)
        xyz.push(x, height(x, z), z)
      }
      index.push(known.get(key)!)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

// A whole lawn inside an outline: the ground and the blades that stand on it.
// Lawns that give the same key must have the same outline.
export function grassPlot(
  key: string,
  line: Ring,
  height: (x: number, z: number) => number,
  options: { wild?: boolean; tile?: number } = {},
) {
  grassGround(key, line, height)
  turfed(line, height, options)
}
export const grassGround = (key: string, line: Ring, height: (x: number, z: number) => number) =>
  sward(key, () => sheet(line, height, 0.8))
// Grass that the scythe has not seen for weeks: a hand high, in swells, with
// seed heads. It hangs over the sides named in `spill`. A45691.
export function roughGrass(
  [x0, x1, z0, z1]: readonly [number, number, number, number],
  y: number,
  spill: { west?: boolean; east?: boolean; north?: boolean; south?: boolean } = {},
) {
  const nx = Math.max(1, Math.round((x1 - x0) / 0.5)),
    nz = Math.max(1, Math.round((z1 - z0) / 0.5))
  const sod: Seedling[] = []
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const x = x0 + ((i + 0.5) / nx) * (x1 - x0),
        z = z0 + ((j + 0.5) / nz) * (z1 - z0)
      // The outer tiles lean out, some farther than others.
      const over = 0.4 + 0.2 * Math.sin(3.1 * (x + z)) + 0.14 * Math.sin(7.7 * (z - x))
      const out = [
        (spill.east && i === nx - 1 ? over : 0) - (spill.west && !i ? over : 0),
        (spill.south && j === nz - 1 ? over : 0) - (spill.north && !j ? over : 0),
      ]
      const swell =
        Math.sin(x * 1.1 + 0.7 * z) + Math.sin(2.3 * z - 1.7 * x) + 0.6 * Math.sin(5.1 * x + 3.3 * z)
      sod.push({
        x: x + 0.24 * out[0],
        y,
        z: z + 0.24 * out[1],
        size: 0.94,
        height: 1.12 + 0.24 * swell,
        turn: quarter(x, z),
        tilt: new T.Vector3(out[0], 1, out[1]).normalize(),
      })
    }
  grow('rough', sod)
}
// The mower leaves some yards longer than others.
const uneven = (x: number, z: number) =>
  1 + 0.2 * Math.sin(x * 1.7 + z) + 0.14 * Math.sin(3.1 * z - 2.3 * x + 1)
const quarter = (x: number, z: number) => Math.floor(x * 7.3 + z * 3.1) * (Math.PI / 2)
// Longer grass that the mower leaves along a kerb, inside a closed outline.
// It follows the line, stands `inset` metres back and leans out over it.
export function fringe(
  line: readonly (readonly [x: number, z: number])[],
  height: (x: number, z: number) => number,
  inset = 0.02,
  wild = false,
) {
  const next = (i: number) => line[(i + 1) % line.length]
  const turned = Math.sign(line.reduce((sum, [x, z], i) => sum + x * next(i)[1] - next(i)[0] * z, 0))
  const step = 0.5
  const sod: Seedling[] = []
  let along = step / 2
  line.forEach(([ax, az], i) => {
    const [bx, bz] = next(i)
    const length = Math.hypot(bx - ax, bz - az)
    for (; along < length; along += step) {
      const ux = (bx - ax) / length,
        uz = (bz - az) / length
      // Out of the lawn, across the edge.
      const ox = uz * turned,
        oz = -ux * turned
      const x = ax + ux * along - ox * (inset + 0.27),
        z = az + uz * along - oz * (inset + 0.27)
      // Leave out a tile that would reach across the next edge at a corner.
      const crosses = [-0.24, 0.24].some((s) => {
        const px = x + ox * 0.24 + ux * s,
          pz = z + oz * 0.24 + uz * s
        return line.some(([cx, cz], k) => {
          const [dx, dz] = next(k)
          const l2 = (dx - cx) ** 2 + (dz - cz) ** 2 || 1
          const t = Math.min(1, Math.max(0, ((px - cx) * (dx - cx) + (pz - cz) * (dz - cz)) / l2))
          return Math.hypot(px - cx - t * (dx - cx), pz - cz - t * (dz - cz)) < inset - 0.02
        })
      })
      if (crosses) continue
      const over = 0.05 + 0.03 * Math.sin(3.1 * (x + z))
      sod.push({
        x,
        y: height(x, z),
        z,
        size: 0.9,
        height: (wild ? 1 : 1.3) * uneven(x, z),
        turn: Math.atan2(-uz, ux),
        tilt: new T.Vector3(over * ox, 1, over * oz).normalize(),
      })
    }
    along -= length
  })
  grow(wild ? 'rough' : 'sward', sod)
}

// A dark woody core under a skin of small shoots. Clipped in spring and
// grown out since, so faces swell and the top breaks up.
export function hedge(x: number, z: number, w: number, d: number, h: number, y = 0, high = false) {
  if (!high) return boxwood(x, z, w, d, h, y)
  // Roof hedges are only seen from below, and cards cover them.
  const density = 62,
    scale = 1.35
  const r = dice(x, z)
  const inset = 0.07
  box(x, y, z, w - 2 * inset, h - 0.1, d - 2 * inset, 0x141a0c)
  const sprouts: Sprout[] = []
  const play = Math.min(0.1, 0.16 * h)
  const face = (
    area: number,
    place: (u: number, v: number) => [number, number, number],
    normal: T.Vector3,
  ) => {
    for (let i = 0; i < area * density; i++) {
      const [px, py, pz] = place(r() - 0.5, r())
      const stray = r() < 0.09
      const tilt = normal
        .clone()
        .multiplyScalar(0.55 + 0.5 * r())
        .add(new T.Vector3(r() - 0.5, (stray ? 0.9 : 0.35) + 0.5 * r(), r() - 0.5))
        .normalize()
      const s = scale * (0.72 + 0.45 * r()) * (stray ? 1.4 : 1)
      const out = play * swell(px, py, pz)
      // Seat the shoot so that its tips reach the clipped plane.
      sprouts.push({
        x: px + normal.x * out,
        y: py + normal.y * out,
        z: pz + normal.z * out,
        w: s,
        h: s,
        turn: r() * 6.3,
        tilt,
      })
    }
  }
  const cut = 0.12
  for (const s of [-1, 1]) {
    face(
      d * h,
      (u, v) => [x + s * (w / 2 - cut), y + v * (h - 0.06), z + u * (d - 0.1)],
      new T.Vector3(s, 0, 0),
    )
    face(
      w * h,
      (u, v) => [x + u * (w - 0.1), y + v * (h - 0.06), z + s * (d / 2 - cut)],
      new T.Vector3(0, 0, s),
    )
  }
  face(
    w * d,
    (u, v) => [x + u * (w - 0.1), y + h - cut, z + (v - 0.5) * (d - 0.1)],
    new T.Vector3(0, 1, 0),
  )
  clip(sprouts)
}

// Low edging a visitor can bend over: tiles of small leaves on a dark core.
function boxwood(x: number, z: number, w: number, d: number, h: number, y: number) {
  const r = dice(x, z)
  box(x, y, z, w - 0.1, h - 0.05, d - 0.1, 0x141a0c)
  const tiles: Seedling[] = []
  const face = (
    long: number,
    wide: number,
    place: (u: number, v: number) => [number, number, number],
    normal: T.Vector3,
  ) => {
    const nu = Math.max(1, Math.round(long / 0.27)),
      nv = Math.max(1, Math.round(wide / 0.23))
    for (let i = 0; i < nu; i++)
      for (let j = 0; j < nv; j++) {
        const [px, py, pz] = place(
          (i + 0.5 + 0.5 * (r() - 0.5)) / nu - 0.5,
          (j + 0.5 + 0.3 * (r() - 0.5)) / nv,
        )
        const out = 0.035 * swell(px, py, pz) - 0.055
        tiles.push({
          x: px + normal.x * out,
          y: py + normal.y * out,
          z: pz + normal.z * out,
          size: 0.95 + 0.25 * r(),
          height: 0.85 + 0.5 * r(),
          turn: r() * 6.3,
          tilt: normal
            .clone()
            .add(new T.Vector3(0.5 * (r() - 0.5), 0.25 * r(), 0.5 * (r() - 0.5)))
            .normalize(),
          shade: normal.y ? 0 : 0.25 * (1 - (py - y) / h),
        })
      }
  }
  for (const s of [-1, 1]) {
    face(d, h, (u, v) => [x + (s * w) / 2, y + v * h, z + u * d], new T.Vector3(s, 0, 0))
    face(w, h, (u, v) => [x + u * w, y + v * h, z + (s * d) / 2], new T.Vector3(0, 0, s))
  }
  face(w, d, (u, v) => [x + u * w, y + h, z + (v - 0.5) * d], new T.Vector3(0, 1, 0))
  grow('box', tiles)
}

// Clipped cones of yew beside the doors and along the avenue.
export function cone(x: number, z: number, radius: number, h: number, y = 0) {
  const r = dice(x, z)
  relief(
    'yew-heart',
    () => new T.ConeGeometry(1, 1, 12).translate(0, 0.5, 0),
    x,
    y + 0.05,
    z,
    radius * 0.72,
    h * 0.86,
    radius * 0.72,
    0x10150a,
  )
  const n = Math.round(radius * h * 62)
  grow(
    'yew',
    Array.from({ length: n }, (_, i) => {
      const t = 1 - Math.sqrt(1 - (i + 0.5) / n)
      const a = i * 2.39996 + 0.3 * r()
      const lump = 1 + 0.16 * swell(x + 2 * Math.cos(a), 3 * t, z + 2 * Math.sin(a))
      const reach = radius * Math.pow(1 - t, 0.86) * (0.8 + 0.12 * r()) * lump
      return {
        x: x + Math.cos(a) * reach,
        y: y + t * (h - 0.16) + 0.06,
        z: z + Math.sin(a) * reach,
        size: (1.05 - 0.45 * t) * (0.9 + 0.3 * r()),
        height: 0.95 + 0.6 * r(),
        turn: r() * 6.3,
        tilt: new T.Vector3(Math.cos(a), 0.5 + 0.7 * t + 0.4 * r(), Math.sin(a)).normalize(),
        shade: 0.2 * (1 - t),
      }
    }),
  )
}

// A young spruce or thuja left to grow: open whorls of unequal reach, some
// bare gaps and a thin leader. A47095 shows five beside La Maîtrise.
export function conifer(x: number, z: number, radius: number, h: number, y = 0) {
  grow('cypress', [{ x, y, z, size: radius / 0.5, height: h / 2, turn: 7 * x + z }])
}

// A young cedar in postcard 696. Level tiers of foliage around one trunk,
// wider than the tree is high, with daylight between them.
export function cedar(x: number, z: number, radius: number, h: number) {
  const r = dice(x, z)
  const bark = 0x4a4034
  const sprays: Seedling[] = []
  beam(x, 0, z, x + 0.12, h * 0.96, z - 0.08, 0.3, 0.3, bark)
  const tiers = 7
  for (let k = 0; k < tiers; k++) {
    const t = k / (tiers - 1)
    const y = h * (0.2 + 0.77 * t)
    const reach = radius * Math.pow(1 - 0.9 * t, 0.85)
    const limbs = Math.max(3, Math.round(7 - 3 * t))
    for (let i = 0; i < limbs; i++) {
      const a = i * (6.283 / limbs) + k * 2.4 + 0.7 * r()
      const long = reach * (0.5 + 0.62 * r())
      const level = y + 0.75 * (r() - 0.5)
      const c = Math.cos(a),
        s = Math.sin(a)
      // Limbs rise from the trunk and level out at their tips.
      const height = (u: number) => level - 0.05 * long + 0.1 * long * Math.sin(1.9 * u)
      beam(
        x,
        height(0) - 0.16,
        z,
        x + c * long * 0.8,
        height(0.8) - 0.05,
        z + s * long * 0.8,
        0.075,
        0.075,
        bark,
      )
      const n = Math.round(9 * long + 3)
      for (let j = 0; j < n; j++) {
        const u = 0.16 + 0.84 * Math.sqrt((j + r()) / n)
        const half = long * 0.3 * Math.sin(Math.PI * Math.min(0.97, 0.16 + 0.75 * u))
        const v = half * (2 * r() - 1)
        const size = 1.35 + 0.6 * r()
        sprays.push({
          x: x + c * long * u - s * v,
          y: height(u) + 0.16 * (r() - 0.5) - 0.12 * Math.abs(v),
          z: z + s * long * u + c * v,
          size,
          height: size * 0.9,
          turn: r() * 6.3,
          // Sprays lie nearly flat and point outwards.
          tilt: new T.Vector3(c * 1.5 - s * v, 0.35 + 0.7 * r(), s * 1.5 + c * v).normalize(),
        })
      }
    }
  }
  grow('yew', sprays)
}

// Clipped box around the rim of a terrace, `t` wide, breaking over the edge.
export function parapet(x: number, y: number, z: number, w: number, d: number, h: number, t = 0.42) {
  for (const s of [-1, 1]) {
    hedge(x, z + s * (d / 2 - t / 2), w, t, h, y, true)
    hedge(x + s * (w / 2 - t / 2), z, t, d - 2 * t, h, y, true)
  }
}

// The clipped head of a standard bay: a short upright skirt below a dome.
// Coordinates follow the envelope measured for Britain and Pomone.
export function globe(x: number, z: number, w: number, h: number, y: number) {
  const r = dice(x, z)
  const skirt = 0.365
  oval(x, y + h * 0.1, z, w * 0.76, h * 0.76, w * 0.76, 0x10150a)
  const n = Math.round(w * h * 74)
  grow(
    'box',
    Array.from({ length: n }, (_, i) => {
      const t = (i + 0.5) / n
      const a = i * 2.39996
      const level = 0.045 + 0.955 * t
      const dome = Math.max(0, (level - skirt) / (1 - skirt))
      const round = Math.sqrt(Math.max(0, 1 - dome * dome))
      const lump = 1 + 0.055 * swell(x + 3 * Math.cos(a) * round, 4 * level, z + 3 * Math.sin(a) * round)
      const reach = 0.5 * w * round * lump - 0.055
      // Shoots at the hem hang.
      const lift = level < 0.14 ? -0.5 : 0.2 * r()
      return {
        x: x + Math.cos(a) * reach,
        y: y + level * h * (1 + 0.5 * (lump - 1)) - 0.05 * dome,
        z: z + Math.sin(a) * reach,
        size: 0.85 + 0.25 * r(),
        height: 1 + 0.6 * r(),
        turn: r() * 6.3,
        tilt: new T.Vector3(
          Math.cos(a) * round + 0.4 * (r() - 0.5),
          dome + lift,
          Math.sin(a) * round + 0.4 * (r() - 0.5),
        ).normalize(),
        shade: 0.3 * (1 - level),
      }
    }),
  )
}

// A loose shrub of several leaders, no two the same height. A47096S.
export function bush(x: number, z: number, radius: number, h: number, y = 0) {
  const r = dice(x, z)
  // No two neighbours are of a kind.
  const [kind, tall, wide] = (
    [
      ['privet', 0.98, 0.56],
      ['laurel', 2.35, 0.95],
      ['privet', 0.98, 0.56],
      ['olive', 3.7, 1.35],
    ] as const
  )[Math.floor(4 * r())]
  const stems = Math.max(1, Math.round(radius * 3.2))
  grow(
    kind,
    Array.from({ length: stems }, (_, i) => {
      const a = i * 2.39996 + 6 * r(),
        off = i ? radius * 0.45 * r() : 0
      const height = (h / tall) * (i ? 0.6 + 0.35 * r() : 1)
      return {
        x: x + Math.cos(a) * off,
        y,
        z: z + Math.sin(a) * off,
        size: Math.max(0.8 * (radius / wide), 0.9 * height),
        height,
        turn: r() * 6.3,
        tilt: new T.Vector3(0.2 * (r() - 0.5), 1, 0.2 * (r() - 0.5)).normalize(),
      }
    }),
  )
}

// Single plants placed by a garden's own survey.
export function sow(
  kind: 'geranium' | 'daisy',
  at: [x: number, y: number, z: number, size: number, colour?: number][],
) {
  plant(
    kind,
    at.map(([x, y, z, s, colour], i) => ({ x, y, z, w: s, h: s, turn: i * 2.4 + x, colour })),
  )
}

export const petals = {
  scarlet: [0xa83426, 0x96271f, 0xb8492f, 0x8f2420],
  mixed: [0xb8372a, 0xe9e2da, 0xc0564a, 0x4c55a0, 0xe0d6d2, 0xa82c2a],
  salmon: [0xd07a58, 0xb9523c, 0xe0a080],
  pale: [0xe9cfe0, 0xf1e6ee, 0xdcb6d0, 0xf4eef0],
}
type Flowers = keyof typeof petals
const pick = (r: () => number, flowers: Flowers) =>
  petals[flowers][Math.floor(r() * petals[flowers].length)]

// Pelargoniums heaped in a tub or an urn. `y` is the soil and `rim` the
// height of the lip they spill over. They hang lowest where they grew best.
export function mound(
  x: number,
  z: number,
  radius: number,
  {
    y,
    rim = y,
    rise = 0.45 * radius,
    drop = 0.3,
    flowers = 'pale',
  }: { y: number; rim?: number; rise?: number; drop?: number; flowers?: Flowers },
) {
  const r = dice(x, z)
  const sprouts: Sprout[] = []
  const n = Math.max(5, Math.round(radius * radius * 48))
  const size = Math.min(1, 0.45 + radius)
  // The soil heaps up beneath, where dark gaps show between the stems.
  const heap = (t: number) => Math.max(y, rim - 0.28 + rise * (1 - 0.8 * t * t))
  relief(
    ['heap', radius, y, rim, rise].map((v) => (typeof v === 'number' ? v.toFixed(3) : v)).join('-'),
    () =>
      new T.LatheGeometry(
        [1, 0.8, 0.6, 0.4, 0.2, 0].map((t) => new T.Vector2(0.93 * radius * t, heap(t) - 0.004)),
        14,
      ),
    x,
    0,
    z,
    1,
    1,
    1,
    0x3a2f20,
  )
  for (let i = 0; i < n; i++) {
    const t = Math.sqrt((i + 0.5) / n),
      a = i * 2.39996 + 0.5 * r()
    const lump = swell(x + 3 * t * Math.cos(a), 0, z + 3 * t * Math.sin(a))
    const lean = 0.85 * t * t
    const s = size * (0.9 + 0.3 * r())
    sprouts.push({
      x: x + Math.cos(a) * radius * 0.93 * t,
      y: heap(t) + 0.035 + 0.035 * lump,
      z: z + Math.sin(a) * radius * 0.93 * t,
      w: s,
      h: s,
      turn: r() * 6.3,
      tilt: new T.Vector3(
        Math.cos(a) * lean + 0.25 * (r() - 0.5),
        1,
        Math.sin(a) * lean + 0.25 * (r() - 0.5),
      ).normalize(),
      colour: pick(r, flowers),
    })
  }
  const skirt = Math.round(2 * Math.PI * radius * 8)
  for (let i = 0; i < skirt; i++) {
    const a = ((i + r()) / skirt) * 2 * Math.PI
    const hang = T.MathUtils.clamp(
      0.22 + 0.8 * swell(x + 1.4 * Math.cos(a), 1, z + 1.4 * Math.sin(a)),
      0,
      1,
    )
    const fall = hang * r()
    const s = size * (0.72 + 0.32 * r())
    const out = radius * (0.93 + 0.1 * r())
    sprouts.push({
      x: x + Math.cos(a) * out,
      y: rim + 0.05 - drop * fall,
      z: z + Math.sin(a) * out,
      w: s,
      h: s,
      turn: r() * 6.3,
      tilt: new T.Vector3(Math.cos(a), 0.55 - 1.25 * fall, Math.sin(a)).normalize(),
      colour: pick(r, flowers),
    })
  }
  // A47102S shows far more leaf than flower.
  scatter(sprouts, r, flowers === 'pale' ? 0.3 : 0.55)
}
// Some plants are always between flushes of flower.
function scatter(sprouts: Sprout[], r: () => number, share: number) {
  const open: Sprout[] = [],
    rest: Sprout[] = []
  for (const s of sprouts) (r() < share ? open : rest).push(s)
  plant('geranium', open)
  plant('leafy', rest)
}

// A planted ledge along x, centred on x and z, breaking over the edge at
// +z. `y` is the top of the ledge. Turn it with group().
export function ledge(
  x: number,
  y: number,
  z: number,
  length: number,
  {
    depth = 0.35,
    rise = 0.5,
    drop = 0.25,
    flowers = 'scarlet' as Flowers | undefined,
    bloom = 0.5,
    both = false,
  } = {},
) {
  const r = dice(x + y, z)
  const leaves: Sprout[] = [],
    blooms: Sprout[] = [],
    creeper: Sprout[] = []
  const vigour = (px: number) => 0.5 + 0.5 * swell(px * 0.8 + x, y, z)
  const n = Math.ceil(length * 7)
  for (let i = 0; i < n; i++) {
    const px = x + ((i + r()) / n - 0.5) * length
    const pz = z + (r() - 0.5) * depth
    const s = (rise / 0.62) * (0.8 + 0.5 * vigour(px) + 0.3 * r())
    leaves.push({
      x: px,
      y: y - 0.05,
      z: pz,
      w: 0.75 + 0.25 * s,
      h: 1.25 * s,
      turn: r() * 6.3,
      tilt: new T.Vector3(
        0.7 * (r() - 0.5),
        1,
        0.5 * ((pz - z) / depth) + 0.4 * (r() - 0.5),
      ).normalize(),
    })
  }
  for (const side of both ? [1, -1] : [1]) {
    const m = Math.ceil(length * 4.5)
    for (let i = 0; i < m; i++) {
      const px = x + ((i + r()) / m - 0.5) * length
      const strong = vigour(px + 3 * side)
      const fall = strong * r()
      const s = 0.72 + 0.4 * r()
      const sprout = {
        x: px,
        y: y + 0.04 - 0.5 * drop * fall,
        z: z + side * (depth / 2 + 0.05 * r()),
        w: s,
        h: s,
        turn: r() * 6.3,
        tilt: new T.Vector3(0.6 * (r() - 0.5), 0.75 - 1.1 * fall, side * 0.85).normalize(),
      }
      if (flowers && r() < 0.6 * bloom) blooms.push({ ...sprout, colour: pick(r, flowers) })
      else leaves.push({ ...sprout, w: 0.8 * s, h: 0.8 * s })
      if (strong > 0.62 && r() < 0.7) {
        const l = Math.min(1.1, (drop / 0.6) * (0.7 + 0.9 * strong * r()))
        creeper.push({
          x: px,
          y: y + 0.08 - 0.6 * l,
          z: z + side * (depth / 2 + 0.07),
          w: 0.5 + 0.3 * r(),
          h: l,
          turn: side > 0 ? 0 : Math.PI,
        })
      }
    }
  }
  plant('leafy', leaves)
  plant('geranium', blooms)
  plant('ivy', creeper)
}

// Creeper on a wall or a pillar that faces +z at the given place, `w` wide
// and up to `h` high. Turn it with group(). Thick at the foot, then a few
// leaders find their own way.
export function climber(x: number, y: number, z: number, w: number, h: number, cover = 0.7) {
  const r = dice(x + y, z + w)
  const sprouts: Sprout[] = []
  const n = Math.ceil(w * h * 11) + 2
  for (let i = 0; i < n * 2; i++) {
    const u = r() - 0.5,
      v = Math.pow(r(), 1.25)
    const strand = 0.5 + 0.5 * swell(2.2 * u * w + x, 0.35 * v * h, z)
    if (strand < v * (1.15 - 0.6 * cover) + 0.25 * (r() - 0.5)) continue
    const s = 0.6 + 0.5 * r()
    sprouts.push({
      x: x + u * Math.max(0.05, w - 0.25),
      y: y + v * Math.max(0.1, h - 0.5),
      z: z + 0.015 + 0.06 * r(),
      w: s,
      h: s,
      turn: 0.5 * (r() - 0.5),
      tilt: new T.Vector3(0.9 * (r() - 0.5), 1, 0.12 * r()).normalize(),
    })
  }
  plant('ivy', sprouts)
}

// Creeper round a square pier of side `w`, as in A45514 and A47055S.
export function pier(x: number, y: number, z: number, w: number, h: number, cover = 0.85) {
  for (const turn of [0, 90, 180, 270])
    group(x, 0, z, turn, () =>
      climber(0, y, w / 2, w, h * (0.85 + 0.15 * Math.sin(x + z + turn)), cover),
    )
}

// Turf margin, clipped edging, then bedding plants in loose drifts.
export function flowerBed(
  x: number,
  z: number,
  w: number,
  d: number,
  { flowers = 'scarlet' }: { flowers?: 'scarlet' | 'mixed' | 'daisies' } = {},
) {
  const r = dice(x, z)
  const verge = Math.min(0.55, w * 0.16)
  // A dressed stone curb keeps the soil off the gravel.
  for (const s of [-1, 1]) {
    box(x + s * (w / 2 - 0.05), -0.05, z, 0.1, 0.13, d, 0xb9ad98)
    box(x, -0.05, z + s * (d / 2 - 0.05), w - 0.2, 0.13, 0.1, 0xb9ad98)
  }
  box(x, -0.05, z, w - 0.2, 0.11, d - 0.2, 0x453a26)
  const iw = w - 2 * verge,
    id = d - 2 * verge
  for (const s of [-1, 1]) {
    lawn(x + s * (w / 2 - 0.1 - (verge - 0.1) / 2), z, verge - 0.1, d - 0.2, 0.075)
    lawn(x, z + s * (d / 2 - 0.1 - (verge - 0.1) / 2), iw, verge - 0.1, 0.075)
    hedge(x + s * (iw / 2 - 0.13), z, 0.26, id, 0.27, 0.05)
    hedge(x, z + s * (id / 2 - 0.13), iw - 0.52, 0.26, 0.27, 0.05)
  }
  const W = iw - 0.5,
    D = id - 0.5
  box(x, 0, z, W + 0.1, 0.1, D + 0.1, 0x33291c)
  const sprouts: Sprout[] = [],
    white: Sprout[] = []
  const pitch = 0.29
  const nx = Math.ceil(W / pitch),
    nz = Math.ceil(D / pitch)
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const px = x - W / 2 + ((i + 0.5 + 0.9 * (r() - 0.5)) * W) / nx,
        pz = z - D / 2 + ((j + 0.5 + 0.9 * (r() - 0.5)) * D) / nz
      // Fill the outer rows with marguerites in places. Drifts, not stripes.
      const drift = Math.sin(px * 1.7 + x) + Math.sin(pz * 1.1 + z) + (r() - 0.5)
      const daisy = flowers === 'daisies' || (flowers === 'mixed' && drift > 0.95)
      const ex = (px - x) / (W / 2),
        ez = (pz - z) / (D / 2)
      // Mounded towards the middle. The outer plants flop on the edging.
      const rise = 1 - Math.pow(Math.min(1, Math.abs(ex)), 3)
      const s = (0.86 + 0.42 * r()) * (1 + 0.14 * swell(px, 0, pz))
      const flop = (e: number, size: number) =>
        0.8 * Math.sign(e) * Math.max(0, 1 - ((1 - Math.abs(e)) * size) / 0.35)
      const sprout = {
        x: px,
        y: 0.085,
        z: pz,
        w: s * 1.12,
        h: s * (0.86 + 0.36 * rise),
        turn: r() * 6.3,
        tilt: new T.Vector3(
          flop(ex, W / 2) + 0.35 * (r() - 0.5),
          1,
          flop(ez, D / 2) + 0.35 * (r() - 0.5),
        ).normalize(),
        colour: pick(r, flowers === 'scarlet' ? 'scarlet' : 'mixed'),
      }
      ;(daisy ? white : sprouts).push(sprout)
    }
  scatter(sprouts, r, flowers === 'scarlet' ? 0.75 : 0.5)
  plant('daisy', white)
}

// One sprig on a bent card.
function sprigGeometry() {
  const size = 0.27,
    lean = 0.1,
    droop = 0.35,
    light = 0.72
  const position: number[] = [],
    normal: number[] = [],
    uv: number[] = [],
    leaf: number[] = []
  for (const v of [0, 1])
    for (const u of [-1, 1]) {
      position.push(
        (u * size) / 2,
        size * v * Math.cos(lean),
        0.5 * droop * size * v * v + size * v * Math.sin(lean),
      )
      const n = new T.Vector3(0, 0.4 + droop * v + lean, 1).normalize()
      normal.push(n.x, n.y, n.z)
      uv.push(...atlasUV('box', u, v))
      // Little sky reaches the stems.
      leaf.push(Math.min(255, 255 * light * (0.45 + 0.85 * (0.35 + 0.65 * v))), 40, 0, 128)
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setAttribute('pivot', new T.Float32BufferAttribute(new Float32Array(12), 3))
  g.setAttribute('leaf', new T.BufferAttribute(Uint8Array.from(leaf), 4, true))
  g.setIndex([0, 1, 2, 2, 1, 3])
  g.name = 'Garden · box'
  return g
}

export function plantGardens(scene: T.Scene, textures: PlantTextures, clock: { value: number }) {
  const look = { clock, round: 0.35, extinction: 0.4, crown: new T.Vector4(0.14, 0.34, 0.34, 0) }
  const clipped = leafMaterial({
    ...look,
    map: textures.trees,
    slope: textures.treeSlopes,
    extinction: 0,
    round: 0.55,
  })
  const sprig = sprigGeometry()
  const far: { mesh: T.InstancedMesh; reach: number }[] = []
  const matrix = new T.Matrix4(),
    turn = new T.Quaternion(),
    lean = new T.Quaternion(),
    up = new T.Vector3(0, 1, 0),
    at = new T.Vector3(),
    size = new T.Vector3()
  // Neighbours share a draw.
  const plots = new Map<string, Sprout[]>()
  for (const s of roofs.flat()) {
    const key = Math.floor(s.x / 30) + ',' + Math.floor(s.z / 30)
    const plot = plots.get(key)
    if (plot) plot.push(s)
    else plots.set(key, [s])
  }
  for (const sprouts of plots.values()) {
    const mesh = new T.InstancedMesh(sprig, clipped, sprouts.length)
    sprouts.forEach((s, i) => {
      turn.setFromAxisAngle(up, s.turn)
      if (s.tilt) turn.premultiply(lean.setFromUnitVectors(up, s.tilt))
      mesh.setMatrixAt(i, matrix.compose(at.set(s.x, s.y, s.z), turn, size.set(s.w, s.h, s.w)))
    })
    mesh.computeBoundingSphere()
    mesh.boundingSphere!.radius += 0.05
    mesh.name = sprig.name
    mesh.layers.set(closeCity)
    mesh.layers.enable(lampShadow)
    mesh.castShadow = mesh.receiveShadow = true
    mesh.renderOrder = 1
    mesh.userData.customFinish = true
    scene.add(mesh)
    far.push({ mesh, reach: 170 + mesh.boundingSphere!.radius })
  }
  const flat = { shape: new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), at: turfs }
  const material = turfMaterial(textures.turf)
  for (const { shape, at } of [flat, ...swards.values()]) {
    if (!at.length) continue
    const mesh = new T.InstancedMesh(shape, material, at.length)
    at.forEach((m, i) => mesh.setMatrixAt(i, m))
    mesh.receiveShadow = true
    mesh.userData.customFinish = true
    mesh.name = 'Garden · turf'
    mesh.computeBoundingSphere()
    scene.add(mesh)
  }
  roofs.length = turfs.length = 0
  swards.clear()
  const showBedding = plantBedding(scene, clock)
  return (eye: T.Vector3) => {
    showBedding(eye)
    for (const { mesh, reach } of far) mesh.visible = eye.distanceTo(mesh.boundingSphere!.center) < reach
  }
}

function turfMaterial(map: T.Texture) {
  const material = new T.MeshStandardMaterial({ map, roughness: 0.95 })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.tussocks = { value: tussocks() }
    shader.vertexShader =
      'varying vec2 vTurf;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n vTurf=(instanceMatrix*vec4(position,1.)).xz;',
      )
    shader.fragmentShader =
      'varying vec2 vTurf;\n' +
      '#define TUFT_LOD(s) max(0.,log2(length(fwidth(vTurf))*256./(s)))\n' +
      tussockGLSL +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
        float away=length(vViewPosition);
        // From above the gaps are too fine to see much sooner.
        float steep=smoothstep(.25,.8,abs(dot(normalize(vNormal),normalize(vViewPosition))));
        vec4 tuft=tussock(vTurf);
        // Seen between the blades: shorter shoots, dead stalks and moss.
        vec3 scan=texture2D(map,vTurf/.62).rgb/textureLod(map,vTurf,9.).rgb;
        float litter=dot(scan,vec3(.3,.5,.2));
        vec3 thatch=mix(vec3(.092,.113,.043),vec3(.112,.142,.052),tuft.x)*grassTone(tuft,.8)*shoots(vTurf)*mix(1.,litter,.25);
        // Where no blades stand, the same grass from afar, in the same light.
        vec3 crown=vec3(.147,.158,.07)*mix(.86,1.12,tuft.x)*mix(1.,litter,.5*(1.-smoothstep(30.,70.,away)));
        crown*=grassTone(tuft,1.);
        // It lightens with distance as the blades do.
        float turfAway=smoothstep(3.,mix(17.,24.,steep),away);
        diffuseColor.rgb=muted(mix(thatch,crown,turfAway));`,
        )
        .replace(
          '#include <lights_fragment_end>',
          `#include <lights_fragment_end>
        // Blades stand in each other's sun, and hide the sky from what is below.
        reflectedLight.directDiffuse*=.44;
        reflectedLight.indirectDiffuse*=vec3(1.36,1.2,.96);`,
        )
        // After the bounced light, which replaces the ambient light above.
        .replace(
          '#include <aomap_fragment>',
          '#include <aomap_fragment>\n reflectedLight.indirectDiffuse*=mix(.78,1.,turfAway);',
        )
  }
  return material
}
