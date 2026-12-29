import { oratory } from '../../world/oratory.ts'
import { Vector3 } from 'three'
import { Form, type XYZ } from '../cours/form.ts'
import { stillSheet } from '../cours/pool.ts'
import { bush, conifer, dice, turfed } from '../../plants/gardens.ts'
import { grow } from '../../plants/bedding.ts'
import { leafyMound } from '../../plants/flowerBeds.ts'
import {
  cascade,
  earth,
  flight,
  inside,
  lower,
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
  // The gravel of the fair, as the shader of the ground round the garden shows it.
  gravel = [0.5, 0.445, 0.365],
  soil = [0.085, 0.07, 0.045],
  turf = [0.075, 0.095, 0.035],
  mud = [0.05, 0.05, 0.035]
const mix = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t)
const clamp = (t: number) => Math.max(0, Math.min(1, t))
const noise = (x: number, z: number) =>
  0.5 +
  0.25 * Math.sin(1.9 * x + 1.3 * Math.sin(1.1 * z)) +
  0.25 * Math.sin(2.3 * z - 1.7 * Math.sin(0.9 * x))
// How far the gravel of the fair comes in from the edges of the garden: round the chapel, as far as
// the head of its stairs, where A47139 has one gravel from the path to the steps, and at the way in
// from the gate. It frays out where the shrubs begin.
function gravelled(x: number, z: number) {
  const { head } = stairs[1]
  const [[p, q], [s, t]] = wall
  const over = (z - q) * (s - p) - (t - q) * (x - p)
  const by = Math.max(
    -226.2 - x,
    x + 203,
    Math.min(1.1 - Math.abs(z - head[1]), head[0] - x),
    Math.min(-over / Math.hypot(s - p, t - q), t + 1.2 - z),
  )
  return clamp(0.5 + by / 0.7 + 1.1 * (noise(2.3 * x, 2.3 * z) - 0.5))
}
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
  const worn = 0.93 + 0.14 * noise(1.4 * x + 3, 1.4 * z)
  return mix(
    mix(own, bank, clamp(0.5 + fray / 0.3)),
    gravel.map((v) => v * worn),
    inside(walk, x, z) ? 0 : gravelled(x, z),
  )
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
    // Where a cell would cross the end wall, its corners move into the wall. Else the ground beyond
    // slants down through it and stands before it in spikes.
    const [[p, q], [s, t]] = wall
    const long = Math.hypot(s - p, t - q),
      over = ((z - q) * (s - p) - (t - q) * (x - p)) / long
    const y = bump(x, z)
    if (Math.abs(over) > 1.42 * size || x < p - size || x > s + size) return [x, y, z]
    return [x + (over * (t - q)) / long, y, z - (over * (s - p)) / long]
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
// Between the bush at the gangway and the walk A45450 shows only grass, no stones.
const lawnside = (x: number, z: number) => x > -214.4 && x < -211.6 && z > -160.4 && z < -157.6
// A stone of the rockery: a ball cut by a dozen planes, with worn edges and a rough skin, wider than
// it is tall.
function rock(f: Form, x: number, y: number, z: number, size: number, flat = 1, hex?: number) {
  const tall = flat * size * (0.55 + 0.35 * f.random()),
    turn = 6.3 * f.random(),
    seed = 40 * f.random()
  const cuts = Array.from({ length: 13 }, (_, i) => {
    const up = i < 2 ? 0.9 : 1.7 * f.random() - 0.75,
      a = 2.4 * i + f.random()
    const level = Math.sqrt(Math.max(0, 1 - up * up))
    return [level * Math.cos(a), up, level * Math.sin(a), 0.68 + 0.3 * f.random()]
  })
  const [n, m] = size > 0.32 ? [22, 11] : [14, 7]
  const reach = (p: number, q: number): XYZ => {
    const d = [Math.sin(q) * Math.cos(p), Math.cos(q), Math.sin(q) * Math.sin(p)]
    let near = 0
    for (const [a, b, c, r] of cuts) near += Math.max(0, (a * d[0] + b * d[1] + c * d[2]) / r) ** 14
    const rough =
      0.03 * Math.sin(5 * d[0] + 7 * d[1] + seed) * Math.sin(6 * d[2] - 4 * d[1] + seed) +
      0.012 * Math.sin(17 * d[0] + seed) * Math.sin(15 * d[2] + 13 * d[1])
    // No plane looks this way at times. The stone then ends at a third more than its size.
    const r = Math.max(near, 0.02) ** (-1 / 14) + rough
    const [u, w] = [size * r * d[0], 0.72 * size * r * d[2]]
    return [
      x + Math.cos(turn) * u - Math.sin(turn) * w,
      y + tall * (0.3 + 0.75 * r * d[1]),
      z + Math.sin(turn) * u + Math.cos(turn) * w,
    ]
  }
  // The lower quarter stays in the ground.
  const at = (i: number, j: number): [number, number] => [
    (2 * Math.PI * (i % n)) / n,
    0.02 + (2.15 * j) / m,
  ]
  const spots: XYZ[][] = [],
    out: Vector3[][] = []
  for (let j = 0; j <= m; j++) {
    spots.push(Array.from({ length: n + 1 }, (_, i) => reach(...at(i, j))))
    out.push(
      Array.from({ length: n + 1 }, (_, i) => {
        const [p, q] = at(i, j)
        const e = 0.05
        const [a, b, c, d] = [reach(p + e, q), reach(p - e, q), reach(p, q + e), reach(p, q - e)]
        const side = new Vector3(a[0] - b[0], a[1] - b[1], a[2] - b[2])
        const down = new Vector3(c[0] - d[0], c[1] - d[1], c[2] - d[2])
        return side.cross(down).normalize()
      }),
    )
  }
  f.use(
    'stone',
    hex ?? [0x6d6858, 0x787262, 0x5f5a4d, 0x807968][Math.floor(4 * f.random())],
    f.vary(0.12),
  )
  if (lawnside(x, z)) return
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++)
      for (const t of [
        [
          [i, j],
          [i + 1, j],
          [i + 1, j + 1],
        ],
        [
          [i, j],
          [i + 1, j + 1],
          [i, j + 1],
        ],
      ])
        f.tri(
          spots[t[0][1]][t[0][0]],
          spots[t[1][1]][t[1][0]],
          spots[t[2][1]][t[2][0]],
          t.map(([a, b]) => out[b][a]),
        )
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
// The bed along the walk, from the gangway up (A45450), and how far a point lies from it.
const bedLine = [
  [-211.05, -162.3],
  [-207.35, -168.9],
] as const
function toBed(x: number, z: number) {
  const [[a, b], [c, d]] = bedLine
  const t = Math.min(
    1,
    Math.max(0, ((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2)),
  )
  return Math.hypot(x - a - (c - a) * t, z - b - (d - b) * t)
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
        const size = 0.2 + 0.36 * f.random() ** 2
        // Under the flowers of the walk they stay small and low, for A45450 shows none there.
        if (toBed(x, z) < 1.3) rock(f, x, level - 0.24, z, Math.min(size, 0.24))
        else rock(f, x, level - 0.16, z, size)
      }
    })
  // The upper pond runs over a low dam of stones into the next one. East of the fall they lie in
  // the bank under the plants.
  for (let i = 0; i < 60; i++) {
    const t = f.random(),
      down = f.random()
    const [x, z] = [-215.1 + 3.7 * t, -160.9 - 0.5 * t + 1.2 * down]
    rock(f, x, upper.level - 0.2 - 0.62 * down * down, z, 0.24 + 0.3 * f.random())
  }
  // The ledges of the fall, dark where the water runs over them.
  const { west, east, top, foot, steps: ledges } = cascade
  for (let k = 0; k <= ledges; k++)
    for (let x = west - 0.3; x < east + 0.3; x += 0.3 + 0.22 * f.random()) {
      const z = top - 0.1 + ((foot - top + 0.15) * k) / ledges + 0.12 * (f.random() - 0.5)
      const y = upper.level - 0.02 + ((lower.level - upper.level) * k) / ledges
      rock(f, x, y - 0.13, z, 0.3 + 0.16 * f.random(), 0.42, [0x4b4538, 0x575040, 0x3f3b31][k % 3])
    }
  // Those that stand out in A45450, dry and pale: the pile under the bamboo, and a block by itself.
  for (const [x, y, z, size, flat, hex] of [
    [-216.15, -1.86, -160.2, 0.58, 0.5, 0x6f6a5a],
    [-216.95, -1.72, -160.35, 0.27, 0.9, 0x6f6a5a],
    [-215.85, -1.66, -160.5, 0.3, 0.9, 0x605b4e],
    [-216.4, -1.72, -160.55, 0.4, 0.7, 0x605b4e],
    [-217.1, -1.57, -161.2, 0.22, 0.5, 0x8b8471],
    [-216.65, -2.14, -159.65, 0.36, 0.5, 0x6f6a5a],
    [-215.95, -2.22, -159.2, 0.25, 1.2, 0xc4bca6],
    [-215.35, -2.24, -159.15, 0.2, 0.7, 0x8b8471],
  ] as const)
    rock(f, x, y, z, size, flat, hex)
  // Larger ones up the banks, more on the west side, where the plan draws a wall of them.
  for (let i = 0; i < 230; i++) {
    const [x, z] = [
      valley.west + (valley.east - valley.west) * f.random(),
      valley.north + (valley.south - valley.north) * f.random(),
    ]
    const y = earth(x, z)
    if (y > -0.35 || !free(x, z, 0.5) || inside(walk, x, z) || off(walk, x, z) < 0.55) continue
    if (waters.some(({ line }) => inside(line, x, z)) || (x > -214 && f.random() < 0.6)) continue
    // The fall has its own.
    if (x > west - 0.7 && x < east + 1 && z > top - 0.5 && z < foot + 1) continue
    const size = 0.35 + 0.45 * f.random()
    // None in the flower bed along the walk: A45450 shows only leaves there.
    if (toBed(x, z) < 1.4) continue
    rock(f, x, y - 0.08, z, size)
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
  const east = (x: number, z: number) => x > -211.5 && z < -161
  const shrub = (x: number, z: number, w: number, h: number) =>
    // Small leaves only on the east bank, which A45450 sees dark and close, no higher than the knee or hip,
    // before conifers.
    bush(x, z, w, east(x, z) ? 0.5 * h : h, earth(x, z) - 0.05, r() < 0.3 || east(x, z))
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
      const size = [0.55 + 0.35 * r(), 0.75 + 0.9 * up * (0.5 + r()) + 0.3 * r()] as const
      // The oratory has the shrubs of its own photograph.
      if (Math.hypot(a - oratory.x, b - oratory.z) > 7.6) shrub(a, b, ...size)
    }
  // Conifers on the left of the pond, whose boughs hang over the terrace and hide the left third of
  // the front in A45450, and dark ones behind the bed on its right.
  for (const [x, z, w, h] of [
    [-217.8, -158.9, 2.3, 9.5],
    [-220.6, -161.6, 1.9, 8.6],
    [-222.4, -164.4, 1.6, 6.4],
    [-219.6, -157, 1.5, 4.6],
    [-208.9, -176.2, 1.5, 6.6],
    [-206.9, -176.6, 1.6, 7.4],
    [-210, -175.2, 1, 3.4],
    [-208.1, -175.2, 1.1, 4.2],
    [-206, -174.9, 1.1, 4],
    [-204.7, -175.4, 1.2, 4.8],
  ])
    conifer(x, z, w, h, earth(x, z))
  const low = (x: number, z: number) => earth(x, z) - 0.02
  // A broad low clump of bamboo on the rocks of the fall.
  grow('lowBamboo', [{ x: -216.2, y: -1.62, z: -160.35, size: 1.08, turn: 0.4 }])
  // Arching tufts by the bow of the boat and at the foot of the gangway, a few irises among them.
  grow(
    'archedSwords',
    [
      [-214.7, -160.75, 1],
      [-214.2, -160.6, 1.05],
      [-213.8, -160.8, 0.95],
      [-212.4, -160.5, 1],
      [-212.0, -160.7, 0.9],
      [-212.7, -160.9, 0.85],
    ].map(([x, z, size]) => ({ x, y: low(x, z), z, size, turn: 6.3 * r() })),
  )
  grow(
    'waterSwords',
    [-214.45, -214, -213.6].map((x) => ({
      x,
      y: low(x, -160.9),
      z: -160.9,
      size: 0.85,
      turn: 6.3 * r(),
    })),
  )
  // The laurel with pale spotted leaves at the water, and a dark dense shrub between it and the gangway.
  grow(
    'spottedLaurel',
    [
      [-214.72, -159.2, 0.95],
      [-214.28, -159.15, 1.02],
      [-213.86, -159.3, 0.92],
    ].map(([x, z, size]) => ({
      x,
      y: lower.level + 0.02,
      z,
      size,
      height: 0.95 * size,
      turn: 6.3 * r(),
    })),
  )
  for (const [x, z, wide, tall] of [
    [-213.5, -159.95, 0.85, 0.36],
    [-213.1, -160.15, 0.95, 0.42],
    [-212.7, -160.3, 0.85, 0.38],
    [-213.15, -159.65, 0.75, 0.3],
  ])
    // Grey-green, every leaf in sight: anything darker is a black hole before the sunlit house.
    leafyMound('bigleaf', [x, low(x, z), z], [wide, tall, wide], 9 * x + z, {
      step: 0.09,
      long: 0.16,
      shade: 0.2,
      ground: low,
    })
  // Behind the bed at the corner of the house an airy dark shrub of small leaves, 2.4 m high, whose
  // twigs spread before the wall. Farther along the walk the thicket closes down to the ground.
  grow(
    'screen',
    [
      [-210.45, -164.75, 1],
      [-210.05, -165.0, 0.86],
      [-210.75, -164.45, 0.72],
      [-209.7, -165.4, 0.74],
      [-210.2, -164.45, 0.6],
      [-211.2, -164.0, 0.66],
      [-211.0, -163.75, 0.5],
    ].map(([x, z, size], i) => ({
      x,
      y: low(x, z),
      z,
      size: 0.95 * size,
      height: size,
      turn: 1.9 * i,
      shade: 0.6,
    })),
  )
  // A45450 shows the rest of the walk in deep shade, a fifth as bright as the gravel: tall evergreens
  // with long leaves, open enough to look into, and only a few paler clumps before them.
  const evergreen = (kind: 'laurel' | 'bronze', x: number, z: number, wide: number, tall: number) =>
    // One tall and three low ones about it, or the wall behind would show between the bare stems.
    grow(
      kind,
      [0, 1, 2, 3].map((i) => {
        const w = 5 * x + 2.1 * i
        const [px, pz] = i ? [x + 0.42 * wide * Math.cos(w), z + 0.42 * wide * Math.sin(w)] : [x, z]
        const rise = i ? 0.5 + 0.1 * i : 1
        return {
          x: px,
          y: low(px, pz) - (i ? 0.22 : 0.08) * tall,
          z: pz,
          size: ((i ? 0.8 : 1) * wide) / (kind === 'laurel' ? 2.1 : 3),
          height: ((rise + (i ? 0.22 : 0.08)) * tall) / (kind === 'laurel' ? 2.3 : 3.9),
          turn: w + z,
          shade: i ? 0.6 : 0.8,
        }
      }),
    )
  for (const [x, z, wide, tall, kind] of [
    [-209.0, -167.6, 1.5, 0.95, 'laurel'],
    [-208.6, -170.6, 1.8, 1.35, 'laurel'],
    [-207.6, -171.4, 1.9, 1.6, 'laurel'],
    [-206.5, -172.1, 1.9, 1.9, 'laurel'],
    [-205.4, -172.3, 1.8, 1.7, 'laurel'],
  ] as const)
    if (!inside(walk, x, z)) evergreen(kind, x, z, wide, tall)
  // The dark thicket before the wall of the street, which A45450 sees as one deep shade down to the ground.
  for (const [t, out, wide, tall] of [
    [0.02, 0.9, 0.95, 2.6],
    [0.13, 0.65, 0.75, 2.1],
    [0.24, 0.7, 0.8, 2.5],
    [0.36, 0.6, 0.7, 1.9],
    [0.47, 0.65, 0.75, 2.3],
    [0.58, 0.6, 0.65, 1.8],
    [0.7, 0.6, 0.7, 2.2],
    [0.82, 0.55, 0.65, 1.7],
  ]) {
    const [[a, b], [c, d]] = wall
    const x = a + (c - a) * t - 0.907 * out
    const z = b + (d - b) * t + 0.42 * out
    evergreen('laurel', x, z, 2 * wide, 1.15 * tall)
    if (tall > 2) evergreen('laurel', x - 0.5, z + 0.35, 1.5 * wide, 0.8 * tall)
  }
  // It is close at its foot, so that the low yellow block behind it stands in leaves.
  for (const [x, z, wide, tall] of [
    [-211.1, -164.0, 1.35, 1.8],
    [-210.75, -164.35, 1.5, 2.3],
    [-210.3, -164.7, 1.6, 2.4],
    [-209.8, -165.15, 1.5, 1.7],
  ])
    evergreen('laurel', x, z, wide, tall)
  // A low bed along the walk: dull pink heads by the gangway, then leaves with few flowers, knee
  // high and loose, out over the strip of grass.
  const bed = (t: number, back: number): Spot => {
    const [from, to] = bedLine
    return [from[0] + (to[0] - from[0]) * t - 0.87 * back, from[1] + (to[1] - from[1]) * t - 0.49 * back]
  }
  const along = (n: number, from: number, to: number, deep: number) =>
    Array.from({ length: n }, (_, i) => bed(from + ((to - from) * (i + r())) / n, deep * r()))
  // The pink heads stand knee high and apart, most of them by the gangway, over a fringe of low leaves.
  grow(
    'pinkHeads',
    [...along(22, 0.02, 0.42, 0.55), ...along(5, 0.45, 0.8, 0.6)].map(([x, z], i) => {
      const [X, Z] = [x - 0.87 * 0.12, z - 0.49 * 0.12]
      return { x: X, y: low(X, Z), z: Z, size: (i < 22 ? 1.12 : 0.9) + 0.3 * r(), turn: 6.3 * r() }
    }),
  )
  for (const [x, z] of [...along(18, 0, 1, 0.12), ...along(14, 0.35, 1, 0.9)])
    leafyMound('darkSprig', [x, low(x, z), z], [0.5, 0.08 + 0.12 * r(), 0.5], 9 * x + z, {
      step: 0.1,
      long: 0.13,
      shade: 0.85,
      ground: low,
    })
}
