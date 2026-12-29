import { Vector3 } from 'three'
import { grow, type Seedling } from '../../plants/bedding.ts'
import { climber, grassGround, hedge, ledge, poplar, soil, turfed } from '../../plants/gardens.ts'
import { group, within } from '../../kit/kit.ts'
import { colonial } from './colonialPlan.ts'
import { courtFrame } from './court.ts'
import { bed, greens, pierSpots, strays, piers, poplars, turf, type P2 } from './courtPlan.ts'

// Planting of the flower court. The round bed is A46203S and A46204S:
// geraniums with cream-edged leaves and orange heads, a skirt of dark red
// leaves that hangs over the kerb, and pink geraniums in the elephants' pots.
const dice = (i: number) => {
  const v = Math.sin(i * 91.7 + 1.3) * 43758.5453
  return v - Math.floor(v)
}
const orange = [0xc4744a, 0xcc8058, 0xb96a42, 0xd08c66]
const rose = [0xe7b3b4, 0xecc4c2, 0xe09fa4]
const lean = (x: number, z: number) => new Vector3(x, 1, z).normalize()
const inside = (line: readonly P2[], x: number, z: number) => {
  let hit = false
  line.forEach(([a, b], i) => {
    const [c, d] = line[(i + 1) % line.length]
    if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) hit = !hit
  })
  return hit
}

function roundBed() {
  const clear = (x: number, z: number, pad: number) =>
    pierSpots.every((p) => {
      const a = (p.turn * Math.PI) / 180
      const out = (x - p.x) * Math.sin(a) + (z - p.z) * Math.cos(a),
        side = (x - p.x) * Math.cos(a) - (z - p.z) * Math.sin(a)
      return Math.abs(side) > 0.2 + pad || Math.abs(out) > 0.3 + pad
    })
  const [from, to] = [bed.rim + 0.2, bed.kerb - 0.15]
  let n = 0
  const flowers: Seedling[] = [],
    leaves: Seedling[] = [],
    skirt: Seedling[] = []
  // Two uneven rows, the inner one leaning over the rim.
  for (const [row, r0] of [from + 0.02, from + 0.2].entries()) {
    const count = Math.round((2 * Math.PI * r0) / 0.2)
    for (let i = 0; i < count; i++) {
      const a = ((i + 0.5 * (row % 2) + 0.5 * (dice(++n) - 0.5)) / count) * 2 * Math.PI
      const r = r0 + 0.09 * (dice(n + 300) - 0.5)
      const [x, z] = [bed.x + r * Math.sin(a), bed.z + r * Math.cos(a)]
      if (!clear(x, z, 0.03)) continue
      // Some stretches grow taller than others.
      const swell = 0.5 + 0.5 * Math.sin(3 * a + 1.2) * Math.sin(5.3 * a)
      const plant = {
        x,
        y: 0.24 - 0.05 * row,
        z,
        size: 0.85 + 0.3 * dice(n + 60),
        height: 0.85 + 0.22 * swell + 0.22 * dice(n + 90),
        turn: 6.28 * dice(n + 120),
        tilt: lean((row - 0.6) * 0.5 * Math.sin(a), (row - 0.6) * 0.5 * Math.cos(a)),
        colour: orange[Math.floor(4 * dice(n + 150))],
      }
      ;(dice(n + 200) < 0.62 ? flowers : leaves).push(plant)
    }
  }
  for (const [row, r0] of [to - 0.17, to].entries()) {
    const count = Math.round((2 * Math.PI * r0) / 0.155)
    for (let i = 0; i < count; i++) {
      const a = ((i + 0.5 * row + 0.5 * (dice(++n) - 0.5)) / count) * 2 * Math.PI
      const r = r0 + 0.05 * (dice(n + 300) - 0.5)
      const [x, z] = [bed.x + r * Math.sin(a), bed.z + r * Math.cos(a)]
      if (!clear(x, z, 0.02)) continue
      const out = 0.12 + 0.24 * row + 0.16 * dice(n + 77)
      skirt.push({
        x,
        y: 0.11,
        z,
        size: 0.66 + 0.25 * dice(n + 60),
        height: 0.8 + 0.32 * dice(n + 90) - 0.12 * row,
        turn: 6.28 * dice(n + 120),
        tilt: lean(out * Math.sin(a), out * Math.cos(a)),
      })
    }
  }
  grow('edged', flowers)
  grow('edgedLeaf', leaves)
  grow('plumleaf', skirt)
  soil([...flowers, ...leaves], 0.12)
  // Shoots that hang over the skirt, and small green stuff on the ledge.
  grow(
    'edgedLeaf',
    [0.35, 0.62, 2.4, 3.3, 4.1, 5.5].map((a, i) => ({
      x: bed.x + to * Math.sin(a),
      y: 0.3,
      z: bed.z + to * Math.cos(a),
      size: 0.7,
      height: 0.9,
      turn: i,
      tilt: lean(1.3 * Math.sin(a), 1.3 * Math.cos(a)),
    })),
  )
  const moss: Seedling[] = []
  for (let i = 0; i < 28; i++) {
    const side = i % 4,
      t = 0.54 * (dice(i + 500) - 0.5),
      o = 0.262 + 0.022 * dice(i + 520)
    const [x, z] = [
      [t, o],
      [t, -o],
      [o, t],
      [-o, t],
    ][side]
    moss.push({
      x: bed.x + x,
      y: 0.445,
      z: bed.z + z,
      size: 0.24 + 0.14 * dice(i + 540),
      height: 0.1 + 0.12 * dice(i + 560),
      turn: i,
    })
  }
  grow('sprig', moss)
  soil(moss, 0.12)
  // Pots on the elephants' backs: a few bare stalks, pink heads, long shoots.
  const potted: Seedling[] = []
  const pots: [number, number, number, number][] = [
    ...pierSpots.map((p): [number, number, number, number] => [p.x, p.z, 0.45 + 0.57, 1]),
    ...piers
      .filter((p) => p.holds === 'elephant')
      .map((p): [number, number, number, number] => [p.x, p.z, 0.45 + 0.69, 1.15]),
    ...strays
      .slice(0, 2)
      .map((p): [number, number, number, number] => [p.x, p.z, p.y + 0.57 * p.scale, 0.75]),
  ]
  for (const [i, [x, z, y, k]] of pots.entries())
    // Those by the walk are full and spill over the rim (A45446S).
    for (let j = 0; j < (k > 1 ? 7 : 3); j++) {
      const a = j * 1.7 + i * 2.1
      const lying = k > 1 && j > 2 ? 0.75 : 0
      potted.push({
        x: x + 0.05 * Math.sin(a),
        y,
        z: z + 0.05 * Math.cos(a),
        size: 0.4 * k,
        height: (0.38 + 0.25 * dice(i * 7 + j)) * k * (k > 1 ? 0.8 : 1),
        turn: a,
        tilt: lean(
          (0.2 + lying + 0.7 * dice(i + 9 * j)) * Math.sin(a),
          (0.2 + lying + 0.7 * dice(i + 9 * j)) * Math.cos(a),
        ),
        colour: k > 1 ? [0x9c3a44, 0xb4646e][j % 2] : rose[(i + j) % 3],
      })
    }
  grow('leggy', potted)
}

// One sheet of turf up to the slanting borders. Laid in strips, the ground showed in every joint.
function turfs() {
  greens.forEach((line, i) => {
    grassGround('court-green-' + i, line, () => turf)
    turfed(line, () => turf)
  })
}
// The oval beds behind the jars: dark red leaves, a few yellow heads, a white hem. A45449 shows the
// one in the north-east, A46141S the one in the north-west with open lawn round it. The two in the
// south mirror them. Each is a middle and the way its long axis runs from north to south.
const ovals: [x: number, z: number, way: number][] = [
  [12.92, -7.6, 1],
  [-1.85, -7.1, -1],
  [-1.85, 6.7, 1],
  [12.92, 6.9, -1],
]
function patches() {
  const red: Seedling[] = [],
    yellow: Seedling[] = [],
    white: Seedling[] = []
  for (const [n, [x, z, way]] of ovals.entries()) {
    const roll = (i: number) => dice(i + 57 * n)
    const oval = (r: number, a: number) => {
      const [p, q] = [1.13 * r * Math.sin(a), 0.62 * r * Math.cos(a)]
      return { x: x + way * (0.77 * p - 0.64 * q), y: turf, z: z + 0.64 * p + 0.77 * q }
    }
    for (let i = 0; i < 64; i++)
      red.push({
        ...oval(0.86 * Math.sqrt((i + 0.4) / 64), i * 2.39996),
        size: 0.72 + 0.25 * roll(i + 300),
        height: 0.62 + 0.3 * roll(i + 340),
        turn: 6.28 * roll(i + 380),
      })
    for (let i = 0; i < 9; i++)
      yellow.push({
        ...oval(0.75 * roll(i + 410), i * 2.4),
        size: 0.6,
        height: 0.95 + 0.2 * roll(i + 420),
        turn: i,
        colour: 0xd9b84a,
      })
    for (let i = 0; i < 44; i++)
      white.push({
        ...oval(0.99 + 0.05 * roll(i + 430), (i * Math.PI) / 22),
        size: 0.9 + 0.2 * roll(i + 440),
        height: 0.8,
        turn: i,
        colour: 0xe9e8df,
      })
  }
  grow('lobelia', white)
  grow('bloodleaf', red)
  grow('edged', yellow)
  soil([...red, ...yellow], 0.32)
}
export function courtPlants() {
  within(courtFrame(), () => {
    roundBed()
    turfs()
    patches()
    // Young shoots in a loose row before the north wing (A45446S).
    grow(
      'sprig',
      Array.from({ length: 110 }, (_, i) => ({
        x: -12.7 - 1.5 * dice(i + 900),
        y: 0.05,
        z: -13.6 - 0.05 * i,
        size: 0.7 + 0.35 * dice(i + 950),
        height: 1.6 + 0.7 * dice(i + 970),
        turn: 7 * dice(i + 990),
      })),
    )
    // Clipped hedge before the road, and the poplars behind it.
    hedge(-3.4, 9.75, 10.2, 0.6, 0.85, 0.05)
    hedge(17, 9.85, 17.4, 0.6, 0.85, 0.05)
    for (const [i, [x, z]] of poplars.entries())
      // The two before Colonial Art are measured on A48004S, the others follow them.
      poplar(
        x,
        z,
        [12, 12.9][i] ?? 11.4 + 1.2 * dice(i + 3),
        [0.98, 1.42][i] ?? 1.02 + 0.14 * dice(i + 30),
      )
    // Colonial Art: plants along the galleries by the entrance, and at the foot
    // of the walls (A46139S, A46140S).
    for (const s of [-1, 1]) {
      const from = colonial.middle + s * (colonial.half + 0.35)
      group(from + s * 1.5, 0, colonial.wing - 0.16, 180, () => {
        ledge(0, 5.68, 0, 2.7, { depth: 0.24, rise: 0.36, drop: 1.1, flowers: undefined })
      })
      group(colonial.middle + s * (colonial.half + 5.4), 0, colonial.wing - 0.05, 180, () =>
        climber(0, 0, 0, 3.4, 1.7, 0.6),
      )
    }
  })
}
