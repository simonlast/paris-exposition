import * as T from 'three'
import { box, group, oval, placement, relief, finish } from '../kit/kit.ts'
import { noise } from '../places/south/plumet.ts'
import type { Planting } from './foliage.ts'
import type { PlantTextures } from './plantAtlas.ts'
import {
  ballRadius,
  grow,
  bedding,
  tuftLOD,
  tussockGLSL,
  tussocks,
  turfGLSL,
  type Seedling,
} from './bedding.ts'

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
// Every plant a visitor can approach is modelled leaf by leaf in bedding.ts.
const leafwise = { geranium: 'pelargonium', leafy: 'foliage', daisy: 'daisy', ivy: 'ivy' } as const
const plant = (kind: keyof typeof leafwise, sprouts: Sprout[]) =>
  grow(
    leafwise[kind],
    sprouts.map(({ w, h, ...at }) => ({ ...at, size: w, height: h })),
  )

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
  // Loose ends along the rim, or the tiles stop short of a knife-straight edge.
  // A narrow strip has no room for them.
  const [a, b] = [Math.abs(w) / 2, Math.abs(d) / 2]
  if (Math.min(a, b) < 0.6) return
  fringe(
    [
      [x - a, z - b],
      [x + a, z - b],
      [x + a, z + b],
      [x - a, z + b],
    ],
    () => y,
    0.04,
  )
}

// A lawn that follows its own ground. The shape is in the coordinates of the
// surrounding group(), and gardens that name the same key share it.
const swards = new Map<
  string,
  { shape: T.BufferGeometry; at: T.Matrix4[]; wild?: boolean; tint?: number }
>()
export function sward(key: string, make: () => T.BufferGeometry, wild = false, tint = 0xffffff) {
  let lot = swards.get(key)
  if (!lot) swards.set(key, (lot = { shape: make(), at: [], wild, tint }))
  lot.at.push(placement())
}
// Tiles of blades, 57 cm square, for a lawn of any outline.
export function blades(
  at: [x: number, z: number][],
  height: (x: number, z: number) => number,
  wild = false,
  size = 0.96,
  mown = 1,
  tint = 0xffffff,
) {
  grow(
    wild ? 'rough' : 'sward',
    at.map(([x, z]) => ({
      x,
      y: height(x, z),
      z,
      size,
      height: mown * uneven(x, z),
      turn: quarter(x, z),
      colour: tint,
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
  // No grass grows inside the outlines in `bare`.
  {
    wild = false,
    tile = 0.52,
    trim = false,
    mown = 1,
    bare = [] as readonly Ring[],
    tint = 0xffffff,
  } = {},
) {
  // Asked nine times for every tile, so the corners lie in plain lists.
  const within = (line: Ring) => {
    const p = Float64Array.from([...line, line[0]].flatMap(([x, z]) => [x, z]))
    return (x: number, z: number) => {
      let odd = false
      for (let i = 0; i < p.length - 2; i += 2) {
        const b = p[i + 1],
          d = p[i + 3]
        if (b > z !== d > z && x < p[i] + ((p[i + 2] - p[i]) * (z - b)) / (d - b)) odd = !odd
      }
      return odd
    }
  }
  const lawn = within(line),
    beds = bare.map(within)
  const inside = (x: number, z: number) => lawn(x, z) && !beds.some((bed) => bed(x, z))
  const xs = line.map((p) => p[0]),
    zs = line.map((p) => p[1])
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
    blades(fine, height, wild, 0.96 * 0.5 * (tile / 0.52), mown, tint)
    return blades(at, height, wild, 0.96, mown, tint)
  }
  // A tile is 58 cm wide however close the next one lies, and no blade may stand on the path. So one that
  // would cross the edge moves in by a hand or two. Left out, it bared a dark line where two lawns
  // meet, in Moser's garden. Strips too narrow for that take what they can.
  const fits = (x: number, z: number, r: number) =>
    [-r, r].every((a) => [-r, r].every((b) => inside(x + a, z + b)))
  const moves = [0, 0.07, 0.14].flatMap((far) =>
    far
      ? Array.from({ length: 8 }, (_, i) => [
          far * Math.cos((i * Math.PI) / 4),
          far * Math.sin((i * Math.PI) / 4),
        ])
      : [[0, 0]],
  )
  const narrow: [number, number][] = []
  for (let x = Math.min(...xs) + tile / 2; x < Math.max(...xs); x += tile)
    for (let z = Math.min(...zs) + tile / 2; z < Math.max(...zs); z += tile) {
      if (!fits(x, z, 0.2 * tile)) continue
      narrow.push([x, z])
      const move = moves.find(([a, b]) => fits(x + a, z + b, 0.24))
      if (move) at.push([x + move[0], z + move[1]])
    }
  if (!at.length) at.push(...narrow)
  blades(at, height, wild, 0.96, mown, tint)
  fringe(line, height, 0.02, wild, undefined, tint)
}
type Ring = readonly (readonly [x: number, z: number])[]
// Triangles over an outline, cut until none is longer than `size`. Edges are
// halved by their length alone, so neighbours always meet.
export function sheet(line: Ring, height: (x: number, z: number) => number, size: number) {
  const flat = line.map(([x, z]) => new T.Vector2(x, z))
  const long = (a: Ring[0], b: Ring[0]) => Math.hypot(a[0] - b[0], a[1] - b[1])
  const triangles: Ring[] = []
  const halve = (t: Ring) => {
    const sides = [long(t[0], t[1]), long(t[1], t[2]), long(t[2], t[0])]
    const i = sides[0] >= sides[1] && sides[0] >= sides[2] ? 0 : sides[1] >= sides[2] ? 1 : 2
    if (sides[i] < size) return void triangles.push(t)
    const [a, b, c] = [t[i], t[(i + 1) % 3], t[(i + 2) % 3]]
    const m: Ring[0] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
    halve([a, m, c])
    halve([m, b, c])
  }
  for (const t of T.ShapeUtils.triangulateShape(flat, [])) halve(t.map((i) => line[i]))
  // Corners within a tenth of a millimetre are one.
  const known = new Map<number, number>(),
    xyz: number[] = [],
    index: number[] = []
  for (const t of triangles) {
    const [a, b, c] = t
    const up = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0
    for (const [x, z] of up ? t : [a, c, b]) {
      const key = Math.round(x * 1e4) * 2 ** 26 + Math.round(z * 1e4)
      let at = known.get(key)
      if (at === undefined) {
        known.set(key, (at = xyz.length / 3))
        xyz.push(x, height(x, z), z)
      }
      index.push(at)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

// The edge of a lawn as feet and the spade left it: up to 3 cm in from the line,
// and round at the corners (A45582, A45551). Only straight sides of a metre or
// more change, so drawn curves stay.
export function trodden(line: Ring): Ring {
  const next = (i: number) => line[(i + 1) % line.length]
  const turned = Math.sign(line.reduce((sum, [x, z], i) => sum + x * next(i)[1] - next(i)[0] * z, 0))
  const long = (i: number) => {
    const [[a, b], [c, d]] = [line.at(i)!, next((i + line.length) % line.length)]
    return Math.hypot(c - a, d - b)
  }
  return line.flatMap(([ax, az], i) => {
    const [bx, bz] = next(i)
    const length = long(i)
    if (length < 1) return long(i - 1) < 1 ? [[ax, az] as const] : []
    const [ux, uz] = [(bx - ax) / length, (bz - az) / length]
    const n = Math.ceil(length / 0.4)
    return Array.from({ length: n + 1 }, (_, j) => {
      const t = Math.min(length - 0.13, Math.max(0.13, (j / n) * length))
      const [x, z] = [ax + ux * t, az + uz * t]
      const bite = 0.5 + 0.28 * Math.sin(2.1 * x - 3.7 * z) + 0.22 * Math.sin(7.3 * x + 5.9 * z + 1)
      const deep = 0.03 * bite * bite
      return [x - turned * uz * deep, z + turned * ux * deep] as const
    })
  })
}

// A whole lawn inside an outline: the ground and the blades that stand on it.
// Lawns that give the same key must have the same outline.
export function grassPlot(
  key: string,
  line: Ring,
  height: (x: number, z: number) => number,
  // `fine` is the longest side of a triangle of the ground, for a rounded bank.
  // `tint` is for a lawn that the photographs show deeper than others.
  // `mown` is how high its blades stand, 1 for most.
  options: {
    wild?: boolean
    tile?: number
    fine?: number
    bare?: readonly Ring[]
    tint?: number
    mown?: number
  } = {},
) {
  // Banks end at a foot or a kerb of their own.
  if (!options.wild && !options.fine) line = trodden(line)
  grassGround(key, line, height, options.wild, options.fine, options.tint)
  turfed(line, height, options)
  if (options.fine) bankFoot(line, height, options.wild)
}
export const grassGround = (
  key: string,
  line: Ring,
  height: (x: number, z: number) => number,
  wild = false,
  fine = 0.8,
  tint = 0xffffff,
) => sward(key, () => sheet(line, height, fine), wild, tint)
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
// The same on ground of its own.
export function shaggy(...[area, y, spill]: Parameters<typeof roughGrass>) {
  const [x0, x1, z0, z1] = area
  const line = [
    [x0, z0],
    [x1, z0],
    [x1, z1],
    [x0, z1],
  ] as const
  grassGround('shaggy ' + area.map((v) => v.toFixed(2)), line, () => y, true)
  roughGrass(area, y, spill)
}
// The mower leaves some yards longer than others, in no order. Regular waves
// showed as dark bands across Lambert's lawn.
const uneven = (x: number, z: number) =>
  0.78 + 0.28 * noise(1.1 * x + 7, 1.1 * z) + 0.16 * noise(3.1 * z, 3.1 * x + 3)
const quarter = (x: number, z: number) => Math.floor(x * 7.3 + z * 3.1) * (Math.PI / 2)
// Longer grass that the mower leaves along a kerb, inside a closed outline.
// It follows the line, stands `inset` metres back and leans out over it.
export function fringe(
  line: readonly (readonly [x: number, z: number])[],
  height: (x: number, z: number) => number,
  inset = 0.02,
  wild = false,
  // No tuft stands where this says no.
  free: (x: number, z: number) => boolean = () => true,
  tint = 0xffffff,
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
      if (crosses || !free(x, z)) continue
      const over = 0.05 + 0.03 * Math.sin(3.1 * (x + z))
      sod.push({
        x,
        y: height(x, z),
        z,
        size: 0.9,
        height: (wild ? 1 : 1.3) * uneven(x, z),
        colour: tint,
        turn: Math.atan2(-uz, ux),
        // Lie along a bank as well, or half of the tile would sink into it.
        tilt: new T.Vector3(
          over * ox + (height(x - 0.2, z) - height(x + 0.2, z)) / 0.4,
          1,
          over * oz + (height(x, z - 0.2) - height(x, z + 0.2)) / 0.4,
        ).normalize(),
      })
    }
    along -= length
  })
  grow(wild ? 'rough' : 'sward', sod)
}

// Small tufts on the foot of a bank, which curves too tightly for whole tiles.
// Two loose rows, uneven in size and height. Some hang over the gravel.
export function bankFoot(line: Ring, height: (x: number, z: number) => number, wild = false) {
  const sod: Seedling[] = []
  const next = (i: number) => line[(i + 1) % line.length]
  const turned = Math.sign(line.reduce((sum, [x, z], i) => sum + x * next(i)[1] - next(i)[0] * z, 0))
  const r = dice(line[0][0], line[0][1])
  for (const [row, step] of [
    [0.09, 0.17],
    [0.25, 0.21],
  ]) {
    let along = step * r()
    line.forEach(([ax, az], i) => {
      const [bx, bz] = next(i)
      const length = Math.hypot(bx - ax, bz - az)
      for (; along < length; along += step * (0.7 + 0.6 * r())) {
        const ux = (bx - ax) / length,
          uz = (bz - az) / length
        const ox = uz * turned,
          oz = -ux * turned
        const back = row + 0.09 * (r() - 0.5)
        const x = ax + ux * along - ox * back,
          z = az + uz * along - oz * back
        const lean = 0.12 + 0.2 * r()
        sod.push({
          x,
          y: height(x, z),
          z,
          size: 0.34 + 0.16 * r(),
          height: 0.75 + 0.7 * r() * r(),
          turn: 6.28 * r(),
          tilt: new T.Vector3(
            lean * ox + (height(x - 0.08, z) - height(x + 0.08, z)) / 0.16,
            1,
            lean * oz + (height(x, z - 0.08) - height(x, z + 0.08)) / 0.16,
          ).normalize(),
        })
      }
      along -= length
    })
  }
  grow(wild ? 'rough' : 'sward', sod)
}

// Clipped box: tiles of small leaves on a dark core. A visitor can bend over it.
// `old` from 0 to 1 is how many years of shears it has had: closer, flatter, sharper and
// darker, like the hedge of the main gate in A46137S, a sixth as bright as the wall behind.
export function hedge(
  x: number,
  z: number,
  w: number,
  d: number,
  h: number,
  y = 0,
  old = 0,
  kind: 'box' | 'dwarfBox' = 'box',
  /** How much darker than box in full growth, from 0 to 1. */
  dark = 0,
) {
  const r = dice(x, z)
  // The shears round every arris, so the core stays well behind it.
  const loose = 0.5 - 0.2 * old
  const inset = Math.min(0.1, 0.2 * Math.min(w, d))
  finish('leaves', () =>
    box(x, y, z, w - 2 * inset, h - inset, d - 2 * inset, dark ? 0x1d2219 : 0x2c331f),
  )
  const tiles: Seedling[] = []
  const face = (
    long: number,
    wide: number,
    place: (u: number, v: number) => [number, number, number],
    normal: T.Vector3,
  ) => {
    const nu = Math.max(1, Math.round(long / (0.27 - 0.08 * old))),
      nv = Math.max(1, Math.round(wide / (0.23 - 0.07 * old)))
    for (let i = 0; i < nu; i++)
      for (let j = 0; j < nv; j++) {
        const [px, py, pz] = place(
          (i + 0.5 + 0.5 * (r() - 0.5)) / nu - 0.5,
          (j + 0.5 + 0.3 * (r() - 0.5)) / nv,
        )
        // How near this tile lies to the edges of the hedge, 1 at an arris.
        const edge = (gap: number) => Math.max(0, 1 - gap / 0.16)
        const east = Math.sign(px - x) * edge(w / 2 - Math.abs(px - x)) * (normal.x ? 0 : 1),
          top = edge(y + h - py) * (normal.y ? 0 : 1),
          south = Math.sign(pz - z) * edge(d / 2 - Math.abs(pz - z)) * (normal.z ? 0 : 1)
        const round = Math.min(1, Math.hypot(east, top, south))
        const out = (0.035 - 0.02 * old) * swell(px, py, pz) - 0.055 - (0.035 - 0.015 * old) * round
        tiles.push({
          x: px + normal.x * out,
          y: py + normal.y * out,
          z: pz + normal.z * out,
          size: 0.95 + 0.25 * r() - 0.2 * old,
          height: 0.85 + (0.5 - 0.3 * old) * r(),
          turn: r() * 6.3,
          tilt: normal
            .clone()
            .add(
              new T.Vector3(
                loose * (r() - 0.5) + 0.7 * east,
                0.25 * r() + 0.7 * top,
                loose * (r() - 0.5) + 0.7 * south,
              ),
            )
            .normalize(),
          shade: Math.min(
            0.9,
            dark + old * (0.35 + 0.15 * r()) + (normal.y ? 0 : 0.25 * (1 - (py - y) / h)),
          ),
        })
      }
  }
  for (const s of [-1, 1]) {
    face(d, h, (u, v) => [x + (s * w) / 2, y + v * h, z + u * d], new T.Vector3(s, 0, 0))
    face(w, h, (u, v) => [x + u * w, y + v * h, z + (s * d) / 2], new T.Vector3(0, 0, s))
  }
  face(w, d, (u, v) => [x + u * w, y + h, z + (v - 0.5) * d], new T.Vector3(0, 1, 0))
  grow(kind, tiles)
}

// A hedge nobody has clipped since spring: a dense heart, then whips of uneven
// height that lean out over a strip of long grass on its eastern side.
export function looseHedge(x: number, from: number, to: number, w: number, h: number) {
  const r = dice(x, from)
  hedge(x, (from + to) / 2, w * 0.72, to - from - 0.2, h * 0.72)
  const whips: Seedling[] = []
  const n = Math.round((to - from) / 0.21)
  for (const side of [-1, 0, 1])
    for (let i = 0; i < n; i++) {
      const z = from + ((i + 0.5 + 0.6 * (r() - 0.5)) / n) * (to - from)
      whips.push({
        x: x + side * 0.27 * w + 0.12 * (r() - 0.5),
        y: 0,
        z,
        size: 1 + 0.3 * r(),
        // Growth comes in swells, not whip by whip.
        height: (h / 1.2) * (0.9 + 0.12 * swell(x, 0, z) + 0.2 * r()) * (side ? 0.94 : 1),
        turn: Math.PI / 2 + (r() > 0.5 ? Math.PI : 0) + 0.7 * (r() - 0.5),
        tilt: new T.Vector3(0.16 * side + 0.14 * (r() - 0.5), 1, 0.16 * (r() - 0.5)).normalize(),
      })
    }
  grow('quickset', whips)
  roughGrass([x + w / 2 - 0.12, x + w / 2 + 0.5, from - 0.2, to + 0.3], 0.01, { east: true })
}

// Dug soil at the foot of plants that would otherwise rise from gravel.
export const dug: { x: number; z: number; r: number }[] = []
export function soil(plants: { x: number; z: number }[], r: number) {
  for (const { x, z } of plants) {
    const p = new T.Vector3(x, 0, z).applyMatrix4(placement())
    dug.push({ x: p.x, z: p.z, r })
  }
}

// Clipped cones of yew beside the doors and along the avenue.
export const topiary: Planting[] = []
function planted(x: number, z: number, h: number, y: number): Planting {
  const p = new T.Vector3(x, y, z).applyMatrix4(placement())
  return { x: p.x, z: p.z, lift: p.y, height: (h * 14.5) / 12.9, width: 1, angle: 7 * p.x + p.z }
}
export function cone(x: number, z: number, radius: number, h: number, y = 0) {
  // The grown cone is 12.9 m high and 2.3 m in radius. No two along a walk are cut
  // to one height, or stand quite straight.
  const r = dice(x, z)
  const tall = h * (0.93 + 0.12 * r())
  topiary.push({
    ...planted(x, z, tall, y),
    width: ((radius / h) * 12.9 * (0.9 + 0.2 * r())) / 2.3,
    lean: 0.05 * (r() - 0.5),
    clipped: true,
  })
}

// A young spruce or thuja left to grow: open whorls of unequal reach, some
// bare gaps and a thin leader. A47095 shows five beside La Maîtrise.
export function conifer(x: number, z: number, radius: number, h: number, y = 0) {
  topiary.push({ ...planted(x, z, h, y), width: ((radius / h) * 12.9) / 2.6, fir: true })
}
// A young loose tree of small leaves. The width is a share of the grown form's.
export function sapling(x: number, z: number, h: number, width = 1, y = 0) {
  topiary.push({ ...planted(x, z, h, y), height: h, width, elm: true })
}
export function poplar(x: number, z: number, h: number, width = 1, y = 0) {
  topiary.push({ ...planted(x, z, h, y), height: h, width, poplar: true })
}

// Clipped box around the rim of a terrace, `t` wide, breaking over the edge.
export function parapet(x: number, y: number, z: number, w: number, d: number, h: number, t = 0.42) {
  for (const s of [-1, 1]) {
    hedge(x, z + s * (d / 2 - t / 2), w, t, h, y)
    hedge(x + s * (w / 2 - t / 2), z, t, d - 2 * t, h, y)
  }
}

// The clipped head of a standard bay: a short upright skirt below a dome.
// Coordinates follow the envelope measured for Britain and Pomone.
export function globe(x: number, z: number, w: number, h: number, y: number, shade = 0) {
  const r = dice(x, z)
  const skirt = 0.365
  finish('leaves', () => oval(x, y + h * 0.1, z, w * 0.76, h * 0.76, w * 0.76, 0x232919))
  // Small heads are clipped closer and carry smaller tufts.
  const fine = Math.min(1, 0.35 + 0.72 * w)
  const n = Math.round((w * h * 74) / (fine * fine))
  grow(
    'box',
    Array.from({ length: n }, (_, i) => {
      const t = (i + 0.5) / n
      const a = i * 2.39996
      const level = 0.045 + 0.955 * t
      const dome = Math.max(0, (level - skirt) / (1 - skirt))
      const round = Math.sqrt(Math.max(0, 1 - dome * dome))
      const lump = 1 + 0.055 * swell(x + 3 * Math.cos(a) * round, 4 * level, z + 3 * Math.sin(a) * round)
      const reach = 0.5 * w * round * lump - 0.055 * fine
      // Shoots at the hem hang.
      const lift = level < 0.14 ? -0.5 : 0.2 * r()
      return {
        x: x + Math.cos(a) * reach,
        y: y + level * h * (1 + 0.5 * (lump - 1)) - 0.05 * dome,
        z: z + Math.sin(a) * reach,
        size: fine * (0.85 + 0.25 * r()),
        height: fine * (1 + 0.6 * r()),
        turn: r() * 6.3,
        tilt: new T.Vector3(
          Math.cos(a) * round + 0.4 * (r() - 0.5),
          dome + lift,
          Math.sin(a) * round + 0.4 * (r() - 0.5),
        ).normalize(),
        shade: shade + 0.3 * (1 - level),
      }
    }),
  )
}

const up = new T.Vector3(0, 1, 0)
// Box or yew cut to a turned shape, seen from close by. `profile` gives [radius,
// height] from the foot up, in metres. The tufts are half the size of a hedge's,
// so that leaves keep their true size on a small shape. A45505. With `laurel` it
// is cherry laurel, cut loosely (A45582), or a bay on a stem (A45563S, A47895S).
// `close` is the size of the tufts, smaller where the shape has thin parts.
export function shorn(
  x: number,
  y: number,
  z: number,
  profile: [number, number][],
  shade = 0.12,
  laurel: boolean | 'baySprig' = false,
  close = 0.5,
) {
  const r = dice(x, z)
  const fine = laurel ? 2 * close : close,
    // Bunches of laurel reach further out than tufts of box.
    under = laurel ? 0.2 * close : 0.06 * close
  const runs = profile.slice(1).map(([b, k], i) => {
    const [a, h] = profile[i]
    return {
      a,
      b,
      h,
      k,
      slant: Math.hypot(b - a, k - h),
      area: Math.PI * (a + b) * Math.hypot(b - a, k - h),
    }
  })
  finish('leaves', () =>
    relief(
      'shorn ' + profile.join(),
      () =>
        new T.LatheGeometry(
          profile.map(([q, h]) => new T.Vector2(Math.max(0, q - under - 0.02), h - (q ? 0 : 0.05))),
          16,
        ),
      x,
      y,
      z,
      1,
      1,
      1,
      // Shaded box is half as bright as the lawn beside it, not black (A47891).
      0x232919,
    ),
  )
  const top = profile.at(-1)![1],
    tufts: Seedling[] = []
  let i = 0
  for (const { a, b, h, k, slant, area } of runs) {
    const n = Math.ceil(area / (laurel ? 0.066 * close ** 2 : 0.108 * close ** 3))
    for (let j = 0; j < n; j++, i++) {
      // Even over the cone between the two rings.
      const w = (j + r()) / n,
        t = Math.abs(a - b) < 1e-3 ? w : (a - Math.sqrt(a * a + (b * b - a * a) * w)) / (a - b)
      const turn = i * 2.39996 + 0.5 * r(),
        [cx, cz] = [Math.cos(turn), Math.sin(turn)]
      const level = h + (k - h) * t,
        round = a + (b - a) * t
      const out = round + 0.03 * swell(x + 3 * cx, 5 * level, z + 3 * cz) - under
      tufts.push({
        x: x + cx * Math.max(0, out),
        y: y + level,
        z: z + cz * Math.max(0, out),
        size: fine * (0.85 + 0.35 * r()),
        height: fine * (0.8 + 0.6 * r() + (r() < 0.05 ? 0.5 : 0)),
        turn: r() * 6.3,
        tilt: new T.Vector3(
          (cx * (k - h)) / slant + 0.5 * (r() - 0.5),
          (a - b) / slant + 0.25 * r(),
          (cz * (k - h)) / slant + 0.5 * (r() - 0.5),
        )
          .normalize()
          .addScaledVector(up, laurel ? 0.75 : 0)
          .normalize(),
        shade: Math.min(0.75, shade + 0.25 * (1 - level / top) + 0.25 * r() * r()),
      })
    }
  }
  grow(laurel === true ? 'laurelSprig' : laurel || 'box', tufts)
}

// A small ball of box on a pot. y is the underside. A45420S.
export function ball(x: number, z: number, y: number, size = 1) {
  const turn = 6.3 * dice(x, z)()
  grow('ball', [{ x, y: y + ballRadius * size, z, size, height: size, turn, shade: 0.15 }])
}

// A loose shrub of several leaders, no two the same height. A47096S. `broad` is how wide its twigs
// spread for their height: less keeps one that stands by a wall out of the room behind.
export function bush(x: number, z: number, radius: number, h: number, y = 0, fine = false, broad = 0.9) {
  const r = dice(x, z)
  // No two neighbours are of a kind. A `fine` thicket has small leaves only.
  const mix = fine
    ? ([
        ['screen', 2.4, 0.9],
        ['privet', 0.98, 0.56],
      ] as const)
    : ([
        ['privet', 0.98, 0.56],
        ['laurel', 2.35, 0.95],
        ['privet', 0.98, 0.56],
        ['olive', 3.7, 1.35],
      ] as const)
  // A knee-high species drawn out to three metres would have leaves four times their size.
  const grown = mix.filter(([, tall]) => h < 1.5 * tall)
  const fit = grown.length ? grown : mix.filter(([, tall]) => tall > 2)
  const [kind, tall, wide] = fit[Math.floor(fit.length * r())]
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
        size: Math.max(0.8 * (radius / wide), broad * height),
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
  white: [0xf4f3ea, 0xe9ecdc, 0xf7f5ef, 0xdfe6cf],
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
  scatter(sprouts, r, flowers === 'pale' || flowers === 'white' ? 0.3 : 0.55)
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

export function* plantGardens(scene: T.Scene, textures: PlantTextures, clock: { value: number }) {
  const flat = {
    shape: new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    at: turfs,
    wild: false,
    tint: 0xffffff,
  }
  // Rectangles get a worn edge in the shader. Lawns of their own shape have it already.
  flat.shape.setAttribute('squared', new T.Float32BufferAttribute([1, 1, 1, 1], 1))
  // Below uncut grass the turf lies in deep shade.
  const deep = new T.Color(0.3, 0.29, 0.25),
    own = new T.Color()
  const material = turfMaterial(textures.turf)
  const plain = 0xffffff
  for (const { shape, at, wild, tint = plain } of [flat, ...swards.values()]) {
    if (!at.length) continue
    const mesh = new T.InstancedMesh(shape, material, at.length)
    at.forEach((m, i) => {
      mesh.setMatrixAt(i, m)
      if (wild) mesh.setColorAt(i, deep)
      else if (tint !== plain) mesh.setColorAt(i, own.setHex(tint))
    })
    mesh.receiveShadow = true
    mesh.userData.customFinish = true
    mesh.name = 'Garden · turf'
    mesh.computeBoundingSphere()
    scene.add(mesh)
  }
  turfs.length = 0
  swards.clear()
  yield
  return yield* bedding(scene, clock)
}

function turfMaterial(map: T.Texture) {
  const material = new T.MeshStandardMaterial({ roughness: 0.95 })
  // The shader sets the colour. The light bake reads this mean of mown grass.
  material.userData.albedo = [0.06, 0.085, 0.03]
  material.onBeforeCompile = (shader) => {
    shader.uniforms.tussocks = { value: tussocks() }
    shader.uniforms.turfMap = { value: map }
    shader.vertexShader =
      'attribute float squared; varying vec2 vTurf; varying vec4 vRim;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vTurf=(instanceMatrix*vec4(position,1.)).xz;
        vec2 span=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[2].xyz));
        vRim=squared>.5?vec4(position.xz*span,.5*span):vec4(0.,0.,9.,9.);`,
      )
    shader.fragmentShader =
      'varying vec2 vTurf; varying vec4 vRim;\n' +
      tuftLOD('length(fwidth(vTurf))') +
      tussockGLSL +
      turfGLSL +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
        // Up to 3 cm worn off the sides, and the corners round, as in trodden().
        vec2 left=vRim.zw-abs(vRim.xy);
        float bite=.5+.28*sin(2.1*vTurf.x-3.7*vTurf.y)+.22*sin(7.3*vTurf.x+5.9*vTurf.y+1.);
        float worn=.03*bite*bite*min(1.,2.*min(vRim.z,vRim.w))+.012*sin(41.*vTurf.x+3.*bite)*sin(37.*vTurf.y);
        if(min(left.x,left.y)<worn||left.x+left.y<worn+.12) discard;
        float away=length(vViewPosition);
        // From above the gaps are too fine to see much sooner.
        float steep=smoothstep(.25,.8,abs(dot(normalize(vNormal),normalize(vViewPosition))));
        vec4 tuft=tussock(vTurf);
        vec2 mown=mownTurf(vTurf,dFdx(vTurf),dFdy(vTurf),tuft.x);
        // Single blades run together a few metres away.
        mown.x=mix(mown.x,1.,.6*smoothstep(2.5,7.,away));
        // Between the standing blades the turf is a little darker.
        vec3 thatch=mix(vec3(.116,.156,.055),vec3(.134,.18,.064),tuft.x)*grassTone(tuft,.8);
        // Where no blades stand, the same grass from afar, in the same light.
        vec3 crown=vec3(.134,.159,.066)*mix(.86,1.12,tuft.x)*grassTone(tuft,1.);
        // It lightens with distance as the blades do.
        float turfAway=smoothstep(1.5,mix(11.,17.,steep),away);
        diffuseColor.rgb=muted(dried(mix(thatch,crown,turfAway),mown))*mown.x;`,
        )
        .replace(
          '#include <lights_fragment_end>',
          `#include <lights_fragment_end>
        // Blades stand in each other's sun, and hide the sky from what is below.
        reflectedLight.directDiffuse*=.95*mix(.75,1.,turfAway);
        // Cut blades glint one by one and never as a sheet, not even towards the sun.
        reflectedLight.directSpecular*=.25;
        #ifdef SOFT_READ
          // Blades pass on some of the sun, greener than they send it back.
          reflectedLight.directDiffuse*=mix(vec3(1.),vec3(1.16,1.3,.86),softKnown);
        #endif`,
        )
        // After the bounced light, which replaces the ambient light above.
        .replace(
          '#include <aomap_fragment>',
          `#include <aomap_fragment>
        vec3 turfSky=vec3(1.6,1.5,1.2);
        #ifdef SOFT_READ
          // Light that was traced ahead needs less. Its cells know the ground and not the blades on it,
          // which hand on light to each other, and that light is green.
          turfSky=mix(turfSky,vec3(1.35,1.45,1.1),softKnown);
        #endif
        // On the plates bright blades stand over dark gaps, in the shade too (A45638S). With the two
        // alike a lawn looked like felt.
        reflectedLight.indirectDiffuse*=turfSky*mix(.51,.93,turfAway);
        #ifdef SOFT_READ
          vec3 above=mix(vec3(1.),fromAbove(abs(dot(normalize(vNormal),vViewPosition))),softKnown);
          reflectedLight.directDiffuse*=above;
          reflectedLight.indirectDiffuse*=above;
        #endif`,
        )
  }
  return material
}
