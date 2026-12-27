import { Vector3 } from 'three'
import { Form, type XYZ } from '../cours/form.ts'
import { stillSheet } from '../cours/pool.ts'
import { bush, conifer, dice, turfed } from '../../plants/gardens.ts'
import { grow } from '../../plants/bedding.ts'
import {
  earth,
  flight,
  inside,
  off,
  onGangway,
  stairs,
  toHome,
  upper,
  valley,
  valleyHeight,
  walk,
  walkLevel,
  wall,
  waters,
  type Spot,
} from '../../world/sunkenGarden.ts'

// The sunken garden round the Home du Jour: earth, rocks, water, steps and planting. The outlines
// are those of plan VII. What grows by the upper pond is read from A45450: bamboo and irises among
// the rocks, a spotted laurel in front, conifers on the left, pink flowers along the walk. The
// shrubs of the banks stand where the plan draws them, and their kinds are inferred.
// The stairs down from the south-east and the crypt under the Cours, G 84, are left out.
const sand = [0.47, 0.41, 0.31],
  soil = [0.085, 0.07, 0.045],
  turf = [0.075, 0.095, 0.035],
  mud = [0.05, 0.05, 0.035]
const mix = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t)
const clamp = (t: number) => Math.max(0, Math.min(1, t))
const noise = (x: number, z: number) =>
  0.5 +
  0.25 * Math.sin(1.9 * x + 1.3 * Math.sin(1.1 * z)) +
  0.25 * Math.sin(2.3 * z - 1.7 * Math.sin(0.9 * x))
// The strip of grass between the walk and the ponds, and the banks under the shrubs.
function tone(x: number, z: number) {
  for (const { line } of waters) if (inside(line, x, z)) return mud
  const from = inside(walk, x, z) ? -off(walk, x, z) : off(walk, x, z)
  const fray = from + 0.3 * (noise(3 * x, 3 * z) - 0.5)
  const own = mix(
    sand,
    sand.map((v) => v * 0.86),
    noise(x, z),
  )
  const bank = mix(soil, turf, clamp(1.6 - 0.9 * Math.abs(from - 0.5) + 0.8 * (noise(x + 7, z) - 0.5)))
  return mix(own, bank, clamp(0.5 + fray / 0.3))
}
const size = 0.32
function ground(f: Form) {
  f.use('mud', 0xffffff)
  const bump = (x: number, z: number) => {
    const y = earth(x, z),
      step = flight(x, z)
    if (step !== undefined) return Math.min(y, step - 0.12)
    return y > -0.01 ? 0 : y + (inside(walk, x, z) ? 0.012 : 0.05) * (noise(2.1 * x, 2.1 * z) - 0.5)
  }
  const [nx, nz] = [
    Math.round((valley.east - valley.west) / size),
    Math.round((valley.south - valley.north) / size),
  ]
  const at = (i: number, j: number): XYZ => {
    const [x, z] = [
      valley.west + ((valley.east - valley.west) * i) / nx,
      valley.north + ((valley.south - valley.north) * j) / nz,
    ]
    return [x, bump(x, z), z]
  }
  const normal = ([x, , z]: XYZ) =>
    new Vector3(
      bump(x - 0.2, z) - bump(x + 0.2, z),
      0.4,
      bump(x, z - 0.2) - bump(x, z + 0.2),
    ).normalize()
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const [a, b, c, d] = [at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j)]
      for (const t of [
        [a, b, c],
        [a, c, d],
      ])
        f.tri(
          t[0],
          t[1],
          t[2],
          t.map(normal),
          t.flatMap(([x, , z]) => [x, z]),
          t.map(([x, , z]) => tone(x, z) as unknown as XYZ),
        )
    }
}
// A stone of the rockery: a block with its corners knocked off, wider than it is tall.
function rock(f: Form, x: number, y: number, z: number, size: number) {
  const n = 9,
    turn = 6.3 * f.random()
  const tall = size * (0.5 + 0.35 * f.random()),
    lean = 0.25 * (f.random() - 0.5)
  const edge = Array.from({ length: n }, () => 0.72 + 0.45 * f.random())
  const rows = [
    [-0.5, 0.95],
    [0.25, 1.04],
    [0.72, 0.86],
    [1, 0.52],
  ]
  const spot = (k: number, j: number): XYZ => {
    const [h, r] = rows[j]
    const a = (2 * Math.PI * (k % n)) / n + 0.25 * j
    const out = size * r * edge[(k + (j > 2 ? 1 : 0)) % n]
    return [
      x + Math.cos(turn) * out * Math.cos(a) - Math.sin(turn) * 0.7 * out * Math.sin(a),
      y + tall * (h + (h > 0 ? lean * Math.cos(a) : 0)),
      z + Math.sin(turn) * out * Math.cos(a) + Math.cos(turn) * 0.7 * out * Math.sin(a),
    ]
  }
  f.use('stone', [0x8d8674, 0x9c9583, 0x7b7565, 0xa59c86][Math.floor(4 * f.random())], f.vary(0.12))
  for (let j = 1; j < rows.length; j++)
    for (let k = 0; k < n; k++) f.quad(spot(k + 1, j - 1), spot(k, j - 1), spot(k, j), spot(k + 1, j))
  const top: XYZ = [x, y + tall * 1.03, z]
  for (let k = 0; k < n; k++) f.tri(top, spot(k + 1, 3), spot(k, 3))
}
const free = (x: number, z: number, room = 0) => {
  const [u, v] = toHome(x, z)
  if (v < 0.4 + room && v > -9 && Math.abs(u) < 4.9 + room) return false
  if (v >= 0 && Math.hypot(u, v) < 3.6 + room) return false
  // The boat, the gangway and what one sees of them from the walk.
  if (v > 0 && v < 5.8 && u > -1.8 - room && u < 2.2 + room) return false
  if (onGangway(u, v) !== undefined || (u > 1 && u < 4 + room && v > 2.8 && v < 6.6)) return false
  return !stairs.some(({ head, foot, wide }) => {
    const [dx, dz] = [foot[0] - head[0], foot[1] - head[1]]
    const long = Math.hypot(dx, dz)
    const t = ((x - head[0]) * dx + (z - head[1]) * dz) / long
    return (
      t > -1.5 &&
      t < long + 0.6 &&
      Math.abs((x - head[0]) * dz - (z - head[1]) * dx) / long < wide / 2 + room
    )
  })
}
function rocks(f: Form) {
  for (const { line, level } of waters)
    line.forEach((a, i) => {
      const b = line[(i + 1) % line.length]
      const long = Math.hypot(b[0] - a[0], b[1] - a[1])
      for (let t = 0.2; t < long; t += 0.42 + 0.5 * f.random()) {
        const [x, z] = [
          a[0] + ((b[0] - a[0]) * t) / long + 0.5 * (f.random() - 0.5),
          a[1] + ((b[1] - a[1]) * t) / long + 0.5 * (f.random() - 0.5),
        ]
        if (!free(x, z)) continue
        rock(f, x, level - 0.16, z, 0.2 + 0.36 * f.random() ** 2)
      }
    })
  // The upper pond runs over a low dam of stones into the next one.
  for (let i = 0; i < 62; i++) {
    const t = f.random(),
      down = f.random()
    const [x, z] = [-219.2 + 7.6 * t, -160.9 - 0.5 * t + 1.1 * down]
    rock(f, x, upper.level - 0.2 - 0.62 * down * down, z, 0.24 + 0.3 * f.random())
  }
  // Larger ones up the banks, more on the west side, where the plan draws a wall of them.
  for (let i = 0; i < 230; i++) {
    const [x, z] = [
      valley.west + (valley.east - valley.west) * f.random(),
      valley.north + (valley.south - valley.north) * f.random(),
    ]
    const y = earth(x, z)
    if (y > -0.35 || !free(x, z, 0.5) || inside(walk, x, z) || off(walk, x, z) < 0.55) continue
    if (waters.some(({ line }) => inside(line, x, z)) || (x > -214 && f.random() < 0.6)) continue
    rock(f, x, y - 0.08, z, 0.35 + 0.45 * f.random())
  }
}
function steps(f: Form) {
  for (const { head, foot, wide, steps: n } of stairs) {
    const low = walkLevel(foot[1])
    const long = Math.hypot(foot[0] - head[0], foot[1] - head[1])
    const bearing = (Math.atan2(foot[0] - head[0], foot[1] - head[1]) * 180) / Math.PI
    f.at(head[0], 0, head[1], -bearing, () => {
      const deep = long / n
      for (let k = 0; k < n; k++) {
        const top = (low * (k + 1)) / (n + 1)
        f.use('stone', 0xa79e8b, f.vary(0.08))
        f.box(
          0.03 * (f.random() - 0.5),
          top - 0.6,
          deep * (k + 0.5) + 0.02,
          wide,
          0.6,
          deep + 0.04,
          0.02,
        )
      }
      for (const e of [-1, 1])
        for (let t = 0.2; t < long; t += 0.5 + 0.25 * f.random())
          rock(f, e * (wide / 2 + 0.22), (low * t) / long - 0.1, t, 0.3 + 0.16 * f.random())
    })
  }
}
function walls(f: Form) {
  f.use('stone', 0x9b927f)
  // Under the way in from the gate.
  const [[a, b], [c, d]] = wall
  f.bar([a, -1.1, b], [c, -1.1, d], 0.35, 2.2)
  // Where the valley ends under the Cours. Plan VII gives the line of the wall, no picture its look.
  const w = valley.east - valley.west
  f.box((valley.west + valley.east) / 2, -3.2, valley.south + 0.15, w, 3.2, 0.3)
  f.use('stone', 0xb3aa96)
  f.box((valley.west + valley.east) / 2, 0, valley.south + 0.15, 17, 0.75, 0.32, 0.02)
}
export function valleyForm() {
  const f = new Form(84)
  ground(f)
  rocks(f)
  steps(f)
  walls(f)
  return f
}
export const valleyWater = () =>
  waters.map(({ line, level }) => ({ level, sheet: stillSheet(line as (readonly [number, number])[]) }))

export function valleyPlants() {
  const r = dice(78, 84)
  // Grass along both sides of the walk.
  for (const lawn of [
    [
      [-207.4, -168.8],
      [-206.6, -168.7],
      [-208.6, -166.3],
      [-209.8, -163.5],
      [-211.5, -159.4],
      [-212.9, -154],
      [-213.8, -149.4],
      [-213.9, -151.4],
      [-213.3, -155],
      [-212.3, -159.7],
      [-211.4, -161.4],
      [-210.2, -163.4],
      [-209.1, -165.8],
    ],
  ] as Spot[][])
    turfed(lawn, valleyHeight, { tile: 0.3 })
  const shrub = (x: number, z: number, w: number, h: number) =>
    bush(x, z, w, h, earth(x, z) - 0.05, r() < 0.3)
  // The banks: close shrubs, higher towards the street.
  for (let x = valley.west + 1; x < valley.east - 0.6; x += 1.15)
    for (let z = valley.north + 0.8; z < valley.south - 0.6; z += 1.15) {
      const [a, b] = [x + 0.7 * (r() - 0.5), z + 0.7 * (r() - 0.5)]
      const y = earth(a, b)
      if (!free(a, b, 0.7) || inside(walk, a, b)) continue
      const from = off(walk, a, b)
      const pond = Math.min(...waters.map(({ line }) => (inside(line, a, b) ? 0 : off(line, a, b))))
      if (pond < 0.75 || from < 0.9) continue
      // The way from the gate and the street round the chapel stay open.
      const [[p, q], [s, t]] = wall
      if ((s - p) * (b - q) - (t - q) * (a - p) < 0 && b < t + 1.5) continue
      if (y > -0.02 && (a < -226.5 || a > -203)) continue
      const up = clamp((y + 1.9) / 1.9)
      shrub(a, b, 0.55 + 0.35 * r(), 0.75 + 0.9 * up * (0.5 + r()) + 0.3 * r())
    }
  // Conifers on the left of the pond, whose boughs hang over the terrace in A45450.
  for (const [x, z, w, h] of [
    [-218.3, -160.2, 1.5, 5.6],
    [-220.6, -161.6, 1.6, 7.2],
    [-222.4, -164.4, 1.6, 6.4],
    [-219.2, -157.6, 1.3, 3.6],
  ])
    conifer(x, z, w, h, earth(x, z))
  const low = (x: number, z: number) => earth(x, z) - 0.02
  // Bamboo on the rocks between the ponds, irises along the edge, and the spotted laurel.
  grow(
    'bamboo',
    [
      [-216.3, -160.3],
      [-215.7, -160.1],
      [-216.0, -159.9],
      [-216.7, -160.1],
    ].map(([x, z]) => ({
      x,
      y: low(x, z),
      z,
      size: 0.55 + 0.15 * r(),
      height: 0.5 + 0.15 * r(),
      turn: 6.3 * r(),
    })),
  )
  grow(
    'waterSwords',
    Array.from({ length: 22 }, (_, i) => {
      const t = i / 21
      const [x, z] = [-214.6 + 3.7 * t + 0.4 * (r() - 0.5), -160.5 - 0.9 * t + 0.5 * (r() - 0.5)]
      return { x, y: low(x, z), z, size: 0.75 + 0.35 * r(), height: 0.8 + 0.4 * r(), turn: 6.3 * r() }
    }),
  )
  for (const [x, z, w, h] of [
    [-213.7, -158.5, 0.55, 0.75],
    [-212.6, -160.4, 0.6, 0.7],
    [-211.9, -161, 0.55, 0.65],
    [-213.4, -159.9, 0.5, 0.6],
  ])
    shrub(x, z, w, h)
  // Pink heads in the bed on the right of the gangway.
  grow(
    'rhododendron',
    Array.from({ length: 12 }, (_, i) => {
      const [x, z] = [-209.2 + 2.6 * (i / 11) + 0.3 * r(), -166.8 - 3.3 * (i / 11) + 0.3 * r()]
      return {
        x,
        y: low(x, z),
        z,
        size: 0.6 + 0.2 * r(),
        turn: 6.3 * r(),
        colour: [0xc793a6, 0xd3a9b6, 0xb57d94][i % 3],
      }
    }),
  )
}
