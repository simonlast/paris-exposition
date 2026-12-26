import { Vector3 } from 'three'
import { Form, type XYZ } from '../cours/form.ts'
import { grow, type Seedling, type Species } from '../../plants/bedding.ts'
import { dice, grassGround, trodden, turfed } from '../../plants/gardens.ts'
import {
  darkBed,
  earth,
  gladiolusRow,
  heap,
  inset,
  inside,
  shieldBush,
} from '../../plants/flowerBeds.ts'
import { group } from '../../kit/kit.ts'
import { slabs } from './moser.ts'
import {
  arbour,
  arbours,
  arches,
  basket,
  baskets,
  bench,
  borders,
  bushes,
  cells,
  corners,
  flags,
  hoops,
  lawns,
  shrubs,
  slab,
  strips,
  turf,
  urns,
  waist,
  wells,
  type Point,
} from './ploquinPlan.ts'

// The garden by the architect Ploquin before the terrace of the architects' club, with Beaucantin
// and Le Morvan, lattice by the firm Pour les jardins: plate L of the report's volume XI. The plate is black
// and white. A45406S shows the southern arbour in colour, against the light: a dull blue-green.
// How pale it was comes from the plate, beside the white urns.
const lattice = 0x949e99
const white = 0xe0dbcf

export function ploquin() {
  const f = new Form(97)
  for (const line of [...lawns, ...cells, ...corners, ...borders, ...waist]) cutEdge(f, line)
  for (const { x, z, side } of arbours)
    f.at(x, 0, z, side < 0 ? 180 : 0, () => {
      bower(f)
      f.at(0, 0, bench.z - Math.abs(z), 0, () => seat(f))
    })
  for (const [i, [x, z]] of urns.entries()) f.at(x, 0, z, 90 * i, () => urn(f))
  for (const [x, z] of baskets) f.at(x, turf, z, 0, () => pickets(f))
  for (const { x, z, r, high } of arches) {
    f.use('metal', 0x8f8c80)
    const rise = high - r
    const line: XYZ[] = [
      [x - r, 0, z],
      [x - r, rise, z],
    ]
    for (let k = 1; k < 16; k++)
      line.push([x - r * Math.cos((k / 16) * Math.PI), rise + r * Math.sin((k / 16) * Math.PI), z])
    line.push([x + r, rise, z], [x + r, 0, z])
    f.tube(line, 0.009, 6)
  }
  for (const [x, z] of hoops) {
    f.use('metal', 0x2a2926)
    f.tube(
      Array.from({ length: 15 }, (_, k): XYZ => [
        x + 0.02 * Math.sin(k),
        0.15 * Math.sin((k / 14) * Math.PI) - 0.01,
        z - 0.19 * Math.cos((k / 14) * Math.PI),
      ]),
      0.005,
      5,
    )
  }
  f.use('stone', 0xd9d4c6)
  f.box(slab.x, turf - 0.01, slab.z, slab.w, 0.045, slab.d, 0.006)
  // Irregular flags north of the garden, open round the places that the plan keeps free.
  const free = (x: number, z: number) => wells.every(([a, b, r]) => Math.hypot(x - a, z - b) > r)
  slabs(f, { line: flags, deep: 0.95, long: 1.05, joint: 0.05, free }, 0.005, 0.03)
  return f
}

// Dark soil shows where the spade cut the turf along a path.
function cutEdge(f: Form, line: readonly Point[]) {
  const ring = trodden(line)
  f.use('mud', 0x6a583e)
  ring.forEach(([a, b], i) => {
    const [c, d] = ring[(i + 1) % ring.length]
    const turned = Math.sign(
      ring.reduce(
        (sum, [x, z], k) =>
          sum + x * ring[(k + 1) % ring.length][1] - ring[(k + 1) % ring.length][0] * z,
        0,
      ),
    )
    const [p, q]: [XYZ, XYZ] =
      turned > 0
        ? [
            [c, -0.03, d],
            [a, -0.03, b],
          ]
        : [
            [a, -0.03, b],
            [c, -0.03, d],
          ]
    f.quad(p, q, [q[0], turf + 0.002, q[2]], [p[0], turf + 0.002, p[2]])
  })
}

// A light arbour: panels of lattice at the four corners, rafters that bend twice, and slats from
// front to back. It opens to the garden, at -z.
function bower(f: Form) {
  const { wide, deep, eave, top, flat, panel } = arbour
  const half = wide / 2
  const wood = (tone = 0.06) => f.use('wood', lattice, f.vary(tone))
  // One upright panel from a to b along x or z.
  const screen = (length: number) => {
    const post = 0.045
    for (const x of [0, length]) {
      wood()
      f.box(x, 0, 0, post, eave, post, 0.004)
    }
    const n = Math.max(2, Math.round((length - post) / 0.078))
    for (let i = 1; i < n; i++) {
      wood()
      f.box((length * i) / n, 0.16, 0.006, 0.022, eave - 0.2, 0.011, 0.002)
    }
    const rows = Math.round((eave - 0.2) / 0.172)
    for (let j = 0; j <= rows; j++) {
      wood()
      f.box(length / 2, 0.15 + ((eave - 0.22) * j) / rows, -0.006, length, 0.024, 0.011, 0.002)
    }
  }
  for (const e of [-1, 1]) {
    for (const z of [0, deep]) f.at(e * half - (e > 0 ? panel : 0), 0, z, 0, () => screen(panel))
    f.at(e * half, 0, 0.02, 90, () => screen(deep - 0.04))
    wood()
    f.box(e * half, eave, deep / 2, 0.07, 0.06, deep + 0.16, 0.006)
  }
  const bend: Point[] = [
    [-half - 0.07, eave - 0.03],
    [-flat / 2, top],
    [flat / 2, top],
    [half + 0.07, eave - 0.03],
  ]
  for (const z of [0, deep])
    for (let i = 0; i < 3; i++) {
      wood()
      f.bar([bend[i][0], bend[i][1], z], [bend[i + 1][0], bend[i + 1][1], z], 0.055, 0.085)
    }
  // Slats lie over the rafters, closer on the slopes than the lattice.
  for (let i = 0; i < 3; i++) {
    const [[a, b], [c, d]] = [bend[i], bend[i + 1]]
    const l = Math.hypot(c - a, d - b)
    const n = Math.round(l / 0.15)
    for (let k = i ? 0 : 1; k < n; k++) {
      const t = (k + 0.2) / n
      const lift = 0.052
      const [x, y] = [a + (c - a) * t - ((d - b) / l) * lift, b + (d - b) * t + ((c - a) / l) * lift]
      wood(0.1)
      f.at(x, y, deep / 2, 0, () =>
        f.bar([0, 0, -deep / 2 - 0.13], [0, 0, deep / 2 + 0.13], 0.045, 0.02),
      )
    }
  }
}

// Slats for the seat and an open lattice for the back.
function seat(f: Form) {
  const { long, seat: high, back } = bench
  const half = long / 2
  const wood = () => f.use('wood', lattice, 1.06 * f.vary(0.06))
  for (const x of [-half + 0.05, 0, half - 0.05]) {
    wood()
    f.box(x, 0, -0.2, 0.07, high - 0.03, 0.07, 0.005)
    f.bar([x, 0, 0.2], [x, back, 0.27], 0.07, 0.06)
    f.box(x, high - 0.1, 0, 0.05, 0.07, 0.42, 0.004)
  }
  for (let i = 0; i < 5; i++) {
    wood()
    f.box(0, high - 0.03, -0.21 + 0.095 * i, long, 0.026, 0.078, 0.005)
  }
  const at = (y: number) => 0.2 + (0.07 * y) / back
  for (const y of [high + 0.07, back - 0.035]) {
    wood()
    f.box(0, y, at(y) - 0.02, long, 0.05, 0.035, 0.005)
  }
  for (const k of [1, 2]) {
    const y = high + 0.1 + (k * (back - high - 0.12)) / 3
    wood()
    f.box(0, y, at(y) - 0.018, long, 0.022, 0.014, 0.002)
  }
  const n = Math.round(long / 0.125)
  for (let i = 1; i < n; i++) {
    const x = -half + (long * i) / n
    wood()
    f.bar([x, high + 0.08, at(high) - 0.028], [x, back - 0.01, at(back) - 0.028], 0.022, 0.012)
  }
}

// A plain tapering urn on a round foot and a square block.
function urn(f: Form) {
  f.use('stone', white, f.vary(0.04))
  f.box(0, -0.03, 0, 0.52, 0.32, 0.52, 0.012)
  f.at(0, 0.29, 0, 0, () => {
    f.lathe(
      0,
      0,
      [
        [0, 0.135],
        [0.035, 0.135],
        [0.05, 0.115],
        [0.07, 0.1],
        [0.09, 0.105],
        [0.12, 0.135],
        [0.3, 0.195],
        [0.5, 0.25],
        [0.515, 0.275],
        [0.55, 0.28],
        [0.56, 0.27],
        [0.56, 0.235],
        [0.47, 0.215],
      ],
      36,
    )
    f.use('mud', 0x33291f)
    f.lathe(
      0,
      0,
      [
        [0.49, 0.225],
        [0.52, 0],
      ],
      20,
    )
  })
}

// An oval basket: turned pickets under a rope of cement, with soil inside.
function pickets(f: Form) {
  const [a, b] = [basket.long / 2, basket.wide / 2]
  const on = (t: number, k: number, y: number): XYZ => [(a - k) * Math.cos(t), y, (b - k) * Math.sin(t)]
  // Equal steps along the oval.
  const fine = Array.from({ length: 721 }, (_, i) => (i / 720) * 2 * Math.PI)
  const run = [0]
  for (let i = 1; i < fine.length; i++) {
    const [p, q] = [on(fine[i - 1], 0, 0), on(fine[i], 0, 0)]
    run.push(run[i - 1] + Math.hypot(p[0] - q[0], p[2] - q[2]))
  }
  const n = Math.round(run[720] / 0.085)
  const spots = Array.from({ length: n }, (_, k) => fine[run.findIndex((l) => l >= (k / n) * run[720])])
  for (const t of spots) {
    const [x, , z] = on(t, 0.05, 0)
    f.use('stone', white, f.vary(0.07))
    f.lathe(
      x,
      z,
      [
        [0, 0.022],
        [0.05, 0.024],
        [0.07, 0.017],
        [0.2, 0.026],
        [0.31, 0.017],
        [0.33, 0.023],
        [0.37, 0.023],
      ],
      8,
    )
  }
  f.use('stone', white)
  const ring = (k: number, y: number, r: number) =>
    f.tube(
      Array.from({ length: 49 }, (_, i) => on((i / 48) * 2 * Math.PI, k, y)),
      r,
      8,
    )
  ring(0.045, 0.385, 0.036)
  ring(0.05, 0.02, 0.026)
  f.use('mud', 0x2f261d)
  const [m, w] = [48, 0.09]
  for (let i = 0; i < m; i++) {
    const [s, t] = [(i / m) * 2 * Math.PI, ((i + 1) / m) * 2 * Math.PI]
    f.quad(on(t, w, 0), on(s, w, 0), on(s, w, 0.35), on(t, w, 0.35))
    f.tri([0, 0.38, 0], on(t, w, 0.35), on(s, w, 0.35))
  }
}

// Turf with the soil of a bed cut out of its middle.
function plot(key: string, line: readonly Point[], rim?: number) {
  const height = () => turf
  const edge = trodden(line)
  grassGround('ploquin-' + key, edge, height)
  const soil = rim ? inset(line, rim) : undefined
  turfed(edge, height, { bare: soil ? [soil] : [] })
  if (!soil) return
  earth(soil, turf + 0.015)
  if (rim === 0.4) return darkBed(soil, turf + 0.01, 0.36, 7 + line[0][0])
  sown(soil, turf + 0.01, 0.12, (r, depth) =>
    depth < 0.13
      ? ['cinerariaLeaf', 0.75 + 0.3 * r(), 0.7 + 0.2 * r()]
      : [
          r() < 0.8 ? 'foliage' : 'bloodleaf',
          0.62 + 0.25 * r(),
          0.55 + 0.3 * r() + 0.5 * Math.min(0.5, depth - 0.13),
        ],
  )
}
// Plants over a bed inside an outline: the kind, size and height for a depth behind its edge.
function sown(
  line: readonly Point[],
  y: number,
  step: number,
  kind: (r: () => number, depth: number) => [Species, number, number, number?],
) {
  const [xs, zs] = [line.map((p) => p[0]), line.map((p) => p[1])]
  const r = dice(xs[0], zs[0])
  const plants: Partial<Record<Species, Seedling[]>> = {}
  for (let a = Math.min(...xs); a < Math.max(...xs); a += step)
    for (let b = Math.min(...zs); b < Math.max(...zs); b += step) {
      const [x, z] = [a + step * r(), b + step * r()]
      const depth = inside(line, x, z)
      if (depth < 0.03) continue
      const [name, size, height, colour] = kind(r, depth)
      ;(plants[name] ??= []).push({
        x,
        y,
        z,
        size,
        height,
        turn: 6.3 * r(),
        shade: 0.2 * r(),
        ...(colour ? { colour } : {}),
      })
    }
  for (const [name, list] of Object.entries(plants)) grow(name as Species, list)
}
const pinks = [0xe6b3b0, 0xf0d6d0, 0xdb8f92, 0xf3e6df]

// Roses on an arbour, in its own frame: hanks that hang from the front shoulders, and climbers up
// the back posts. The lattice in front stays bare, as on the plate.
function arbourRoses(seed: number) {
  const r = dice(seed, 97)
  const half = arbour.wide / 2
  const hanks: Seedling[] = []
  for (const e of [-1, 1]) {
    const n = 7 + Math.floor(4 * r())
    for (let i = 0; i < n; i++)
      hanks.push({
        x: e * (half - 0.1 - 0.16 * r()),
        y: arbour.eave - 0.08 + 0.3 * r(),
        z: 0.02 + 0.3 * r() ** 2,
        size: 0.42 + 0.2 * r(),
        height: 0.4 + 0.28 * r(),
        turn: 6.3 * r(),
        tilt: new Vector3(e * (0.75 * r() - 0.1), 0.5 * (r() - 0.7), -0.5 * r() - 0.1).normalize(),
        colour: [0xf7e9e2, 0xf1d3cb, 0xfaf3e6][Math.floor(3 * r())],
      })
    group(e * (half - 0.05), 0, arbour.deep, 0, () =>
      grow('pillarRose', [
        { x: 0, y: 0, z: 0.04, size: 1.05, height: 1.1 + 0.12 * r(), colour: 0xf1d3cb },
      ]),
    )
  }
  grow('wallRose', hanks)
}

// Everything that grows, in the same frame. The plate gives the shapes of the plants, not their
// colours: round bushes with palm-sized leaves, baskets heaped with small flowers, dark beds with
// a pale edging, white gladioli in the strips and roses on the arbours.
export function ploquinGarden() {
  lawns.forEach((l, i) => plot('lawn' + i, l))
  cells.forEach((l, i) => plot('cell' + i, l))
  corners.forEach((l, i) => plot('corner' + i, l, 0.4))
  borders.forEach((l, i) => plot('border' + i, l, 0.16))
  waist.forEach((l, i) => plot('waist' + i, l, 0.4))
  strips.forEach((l, i) => {
    earth(l, 0.02)
    const [[a, p], [b], [, q]] = l
    gladiolusRow([a, b], (p + q) / 2, q - p, p < 0 ? 1 : -1, 31 + i)
  })
  for (const [i, [x, z]] of bushes.entries()) shieldBush(x, z, turf, 0.76, 0.8, 5 + i)
  for (const [i, [x, z]] of shrubs.entries()) shieldBush(x, z, turf, 0.74, 0.66, 11 + i)
  for (const [x, z] of baskets) {
    const [w, d] = [basket.long - 0.3, basket.wide - 0.24]
    heap('pelargonium', x, z, w, d, {
      y: turf + 0.33,
      tall: 1.05,
      size: 0.8,
      step: 0.2,
      power: 2,
      dome: 0.3,
      lean: 0.8,
      colours: pinks,
    })
    heap('foliage', x, z, w - 0.12, d - 0.12, {
      y: turf + 0.33,
      tall: 0.95,
      size: 0.8,
      step: 0.17,
      power: 2,
      dome: 0.35,
      lean: 0.7,
    })
    heap('ageratum', x, z, w, d, {
      y: turf + 0.34,
      tall: 1.25,
      size: 0.9,
      step: 0.27,
      power: 2,
      dome: 0.4,
      lean: 0.9,
      colours: [0xf2efe6, 0xc9c6dc],
    })
  }
  for (const [x, z] of urns) {
    heap('pelargonium', x, z, 0.5, 0.5, {
      y: 0.77,
      tall: 0.95,
      size: 0.85,
      step: 0.15,
      power: 2,
      dome: 0.35,
      lean: 1.3,
      colours: pinks,
    })
    heap('petunia', x, z, 0.52, 0.52, {
      y: 0.78,
      tall: 0.7,
      size: 0.9,
      step: 0.2,
      power: 2,
      dome: 0.4,
      lean: 1.8,
      colours: [0xf6f0ea, 0xf0dbe0],
    })
  }
  for (const [i, { x, z, side }] of arbours.entries())
    group(x, 0, z, side < 0 ? 180 : 0, () => arbourRoses(i + 3))
}
