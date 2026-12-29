// Garden by Vacherot and Riousse between Mulhouse and the Collectionneur. Layout
// and heights are in gardenSites.ts. The paved court lies half a metre below the
// esplanade, and four short flights lead down to it. A47058S and A46722S look
// north and east across it, A47055S shows one corner close up.
import * as T from 'three'
import { grow, type Seedling, type Species } from '../../plants/bedding.ts'
import {
  boxEdge,
  earth,
  heap,
  inside,
  mixedBorder,
  paleBed,
  petuniaPot,
  leafyMound,
  type RoseMass,
} from '../../plants/flowerBeds.ts'
import { dress } from '../../plants/canes.ts'
import { blades, cone, fringe, grassGround, hedge, turfed } from '../../plants/gardens.ts'
import { cloud } from './plumet.ts'
import { mouldedPot } from './potted.ts'
import { both, box, drum, group, placement, relief } from '../../kit/kit.ts'
import { court, lawnHeight } from './gardenSites.ts'
import { addJet } from '../../renderer/jets.ts'
import { stirBasins } from './fountainWater.ts'
import {
  ball,
  blend,
  clamp,
  dice,
  fuse,
  limb,
  model,
  painted,
  sheet,
  slab,
  turned,
  type Paint,
  vase,
  without,
  type V3,
} from '../../kit/southKit.ts'
import { noise } from './plumet.ts'

const timber = 0x6b3c2d,
  granite = 0xb9b2a2,
  concrete = 0xd2cfc8

const speck = (seed: number, tone = granite) => {
  const roll = dice(seed)
  const base = new T.Color(tone),
    c = new T.Color()
  return () =>
    c
      .copy(base)
      .multiplyScalar(0.88 + 0.24 * roll())
      .getHex()
}
// Mosaic post, 2.6 m tall including the three-row chequer cap.
function post() {
  const parts: T.BufferGeometry[] = []
  const grain = speck(3)
  // Rain has run down from the cap, damp climbs from the ground, and each sweep
  // of the float dried a shade of its own.
  const tone = (x: number, y: number, z: number) => {
    const a = Math.atan2(x, z)
    const run =
      Math.max(
        0,
        Math.sin(5 * a + 2) * Math.sin(17 * a + 0.5 * Math.sin(3 * y)) * Math.sin(3 * a + 0.8 * y) -
          0.22,
      ) * Math.max(0, Math.min(1, (y - 0.7 - 0.6 * Math.sin(7 * a)) / 1.4))
    const foot = 0.3 + 0.1 * Math.sin(5 * a) + 0.05 * Math.sin(17 * a),
      damp = Math.max(0, Math.min(1, (foot - y) / 0.26 + 0.12))
    const sweep = Math.sin(9 * a + 5 * y + 2 * Math.sin(4 * y - 3 * a)) * Math.sin(6.5 * y - 4 * a)
    return new T.Color(grain())
      .lerp(new T.Color(0x6f695c), Math.min(0.62, 0.95 * run))
      .lerp(new T.Color(0x77705a), 0.62 * damp)
      .multiplyScalar(1 + 0.075 * sweep)
      .getHex()
  }
  const half = (y: number) => 0.262 - 0.045 * (y / 2.6)
  // One skin round all four sides, so the arrises close. The render is nearly
  // true: one long shaft, with a single joint near its foot and chipped arrises.
  const rough = (a: number, y: number) =>
    0.0009 * Math.sin(23 * a + 9 * Math.sin(5 * y)) * Math.sin(11 * y + 6 * Math.sin(7 * a)) +
    0.0009 * Math.sin(61 * y + 13 * a) * Math.sin(47 * a - 19 * y)
  const joints = [0.6]
  const joint = (y: number) => (joints.some((q) => Math.abs(q - y) < 0.003) ? 1 : 0)
  // 0 in the middle of a face, 1 on the arris.
  const arris = (a: number) => Math.pow(Math.abs(Math.sin(2 * a)), 14)
  const chip = (a: number, y: number) => {
    const corner = Math.floor((2 * a) / Math.PI)
    const bite = cloud(y * 6.5 + 17 * corner, 3 + corner) + 0.35 * cloud(y * 23, 9 * corner)
    return arris(a) * clamp((bite - 0.97) * 7)
  }
  const worn = (x: number, y: number, z: number) => {
    const a = (Math.atan2(x, z) + 2 * Math.PI) % (2 * Math.PI)
    const c = new T.Color(tone(x, y, z)).lerp(new T.Color(0xcdc4ae), 0.75 * chip(a, y))
    // Dirt sits in the joints and runs a little way below them.
    const under = joints.reduce((s, q) => Math.max(s, y < q + 0.004 ? clamp(1 - (q - y) / 0.13) : 0), 0)
    return c
      .lerp(new T.Color(0x5f594c), Math.max(0.6 * joint(y), 0.34 * under * cloud(9 * a, 2 * y)))
      .getHex()
  }
  const grit = dice(5)
  const around = 80
  const rows = [
    ...Array.from({ length: 117 }, (_, i) => (i * 2.32) / 116).filter((y) =>
      joints.every((q) => Math.abs(q - y) > 0.011),
    ),
    ...joints.flatMap((q) => [q - 0.007, q, q + 0.007]),
  ].sort((p, q) => p - q)
  const pits = Array.from({ length: around * rows.length }, () => 0.0035 * Math.pow(grit(), 3))
  parts.push(
    sheet(
      around,
      rows.length - 1,
      (u, v) => {
        // Closer together toward the arrises, where the chips are.
        const a = 2 * Math.PI * u + 0.13 * Math.sin(8 * Math.PI * u),
          c = Math.cos(a),
          s = Math.sin(a),
          row = Math.round(v * (rows.length - 1)),
          y = rows[row],
          pit = pits[(Math.round(u * around) % around) + around * row]
        const r = half(y) / Math.pow(Math.pow(Math.abs(c), 22) + Math.pow(Math.abs(s), 22), 1 / 22)
        const q =
          r +
          rough(a, y) * Math.min(1, 4 * y) -
          pit -
          0.006 * joint(y) -
          0.017 * chip(a % (2 * Math.PI), y)
        return [s * q, y, c * q]
      },
      worn,
    ),
  )
  for (let k = 0; k < 4; k++) {
    const turn = (g: T.BufferGeometry) => {
      const p = g.attributes.position,
        c = Math.cos((k * Math.PI) / 2),
        s = Math.sin((k * Math.PI) / 2)
      for (let i = 0; i < p.count; i++)
        p.setXYZ(i, p.getX(i) * c + p.getZ(i) * s, p.getY(i), p.getZ(i) * c - p.getX(i) * s)
      g.deleteAttribute('normal')
      g.computeVertexNormals()
      parts.push(painted(g))
    }
    // Hand-set tesserae, slightly irregular in tone.
    const r = dice(k + 9)
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 2; j++) {
        const w = 0.44 / 4,
          x = -0.22 + (i + 0.5) * w
        const dark = (i + j) % 2
        const c = new T.Color(dark ? 0x2c3338 : 0xe7e5de).multiplyScalar(0.85 + 0.3 * r()).getHex()
        turn(slab(x, 2.32 + j * 0.114, 0.214, w - 0.007, 0.107, 0.022, c))
      }
  }
  parts.push(slab(0, 2.3, 0, 0.43, 0.26, 0.43, 0xa49f92), slab(0, 2.55, 0, 0.46, 0.05, 0.46, 0xc4bdad))
  return fuse(...parts)
}
// Sawn timber left to the weather: grain along its length, checks that open at
// the ends, arrises worn round. Runs along z, y from its underside.
function plank(long: number, w: number, h: number, seed: number, foot = (_z: number) => 0) {
  const roll = dice(seed),
    n = Math.max(4, Math.round(long / 0.07)),
    ease = 0.007
  // Once round, clockwise from the middle of the top: strips of grain on each
  // face, with the arrises rubbed round.
  const strips = [-0.36, -0.22, -0.08, 0.08, 0.22, 0.36]
  const loop: [number, number][] = []
  for (const [ax, ay, bx, by] of [
    [-1, 1, 1, 1],
    [1, 1, 1, -1],
    [1, -1, -1, -1],
    [-1, -1, -1, 1],
  ]) {
    const flat = ax !== bx,
      half = flat ? w / 2 : h / 2
    const go = (t: number, dent: number) => {
      const x = ax + ((bx - ax) * (t + half)) / (2 * half),
        y = ay + ((by - ay) * (t + half)) / (2 * half)
      loop.push(
        flat
          ? [(x * w) / 2, (y * h) / 2 - Math.sign(y) * dent]
          : [(x * w) / 2 - Math.sign(x) * dent, (y * h) / 2],
      )
    }
    go(-half + ease, 0)
    for (const q of strips) go(2 * half * (q + 0.05 * (roll() - 0.5)), 0.0022 * roll())
    go(half - ease, 0)
  }
  loop.push(loop[0])
  const around = loop.length - 1
  const grain = Array.from({ length: around }, () => 0.62 + 0.55 * roll()),
    check = Array.from({ length: around }, () => (roll() < 0.3 ? 0.12 + 0.6 * roll() : 0)),
    tint = 0.92 + 0.2 * roll()
  const base = new T.Color(timber),
    grey = new T.Color(0x8d857a),
    c = new T.Color()
  const at = (u: number, v: number): V3 => {
    const [x, y] = loop[Math.round(u * around)]
    const z = (v - 0.5) * long,
      low = foot(z)
    return [
      x + 0.002 * Math.sin(5 * z + seed),
      low + (h - low) * (0.5 + y / h) + 0.002 * Math.sin(9 * z + 2 * seed),
      z,
    ]
  }
  const side = sheet(
    around,
    n,
    at,
    (_x, y, z) => {
      const i = Math.floor(roll() * around)
      return c
        .copy(base)
        .lerp(grey, 0.2 + 0.45 * (y / h) * roll())
        .multiplyScalar(tint * (0.88 + 0.2 * roll()) * (1 + 0.05 * Math.sin(3 * z + i)))
        .getHex()
    },
    true,
  )
  // Streaks follow the grain, so they are laid on by position round the timber.
  const p = side.attributes.position,
    q = side.attributes.color
  if (q)
    for (let i = 0; i < p.count; i++) {
      const j = (i % (around + 1)) % around,
        end = Math.max(0, 1 - (long / 2 - Math.abs(p.getZ(i))) / Math.max(0.05, check[j]))
      const f = grain[j] * (check[j] ? 1 - 0.6 * end : 1)
      q.setXYZ(i, q.getX(i) * f, q.getY(i) * f, q.getZ(i) * f)
    }
  const caps = both.map((s) => {
    const g = new T.BufferGeometry(),
      pos: number[] = [0, h / 2 + foot((s * long) / 2) / 2, (s * long) / 2],
      index: number[] = []
    for (let i = 0; i < around; i++) pos.push(...at(i / around, s > 0 ? 1 : 0))
    for (let i = 0; i < around; i++) {
      const a = 1 + i,
        b = 1 + ((i + 1) % around)
      index.push(0, ...(s > 0 ? [b, a] : [a, b]))
    }
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setIndex(index)
    g.computeVertexNormals()
    return painted(g, () =>
      c
        .setHex(0x7a6350)
        .multiplyScalar(0.7 + 0.45 * roll())
        .getHex(),
    )
  })
  return fuse(side, ...caps)
}
// Nine cross timbers with a stepped joint at each tip rest on two long beams.
// Middle of each of the nine rafters along the beams.
const rafter = (i: number) => -1.94 + (i * 4.24) / 8 - 0.18
function frame() {
  const parts: T.BufferGeometry[] = []
  const wood = (r: number) =>
    new T.Color(timber).multiplyScalar(0.86 + 0.28 * ((((r * 0.618) % 1) + 1) % 1)).getHex()
  for (const x of [-0.57, 0.57]) {
    for (const z of [-1.7, 1.7]) {
      parts.push(slab(x, 2.63, z, 0.37, 0.1, 0.37, wood(x)), slab(x, 2.73, z, 0.33, 0.06, 0.33, wood(z)))
      parts.push(plank(0.26, 0.26, 0.19, 7 + x + z).translate(x, 2.79, z))
    }
    // Long beam with splayed undersides at the ends.
    const splay = (z: number) => 0.18 * clamp((Math.abs(z) - 2.18) / 0.24, 0, 1)
    parts.push(plank(4.84, 0.22, 0.32, 40 + x, splay).translate(x, 2.93, 0))
  }
  for (let i = 0; i < 9; i++) {
    const z = rafter(i)
    const lay = (g: T.BufferGeometry, x: number) =>
      parts.push(g.rotateY(Math.PI / 2).translate(x, 3.23, z + 0.006 * Math.sin(i * 4)))
    lay(plank(1.62, 0.155, 0.17, 60 + i), 0)
    for (const s of both) {
      // The tip is a separate block, hooked over the end.
      lay(plank(0.185, 0.155, 0.245, 80 + i + 9 * s), s * 0.87)
      for (const q of both) {
        parts.push(slab(s * 0.775, 3.35, z + q * 0.078, 0.008, 0.05, 0.005, 0x1f1512))
        parts.push(slab(s * 0.83, 3.35, z + q * 0.078, 0.1, 0.008, 0.005, 0x1f1512))
        parts.push(slab(s * 0.88, 3.25, z + q * 0.078, 0.008, 0.1, 0.005, 0x1f1512))
      }
    }
  }
  return fuse(...parts)
}
// Kerb with dark and white tiles let into the side that faces the path. The grey concrete is
// clearly darker than the white tiles (A47055S). `mitre` moves the back edge along the kerb at
// either end, so that two lengths close at a corner and the tiles run right up to it (A46722S).
function chequer(
  parts: T.BufferGeometry[],
  a: readonly [number, number],
  b: readonly [number, number],
  y: number,
  h: number,
  mitre: readonly [number, number] = [0, 0],
) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    turn = Math.atan2(b[0] - a[0], b[1] - a[1])
  const place = (g: T.BufferGeometry) => {
    g.deleteAttribute('normal')
    g.rotateY(turn).translate(a[0], y, a[1])
    g.computeVertexNormals()
    parts.push(painted(g))
  }
  const stone = slab(kerbDeep / 2, 0, l / 2, kerbDeep, h, l, speck(Math.round(97 * l), 0xbbb6ab))
  const p = stone.attributes.position
  for (let i = 0; i < p.count; i++)
    if (p.getX(i) > kerbDeep / 2) p.setZ(i, p.getZ(i) + mitre[p.getZ(i) > l / 2 ? 1 : 0])
  place(stone)
  const n = Math.max(1, Math.round((l - 0.02) / 0.165)),
    pitch = (l - 0.02) / n
  // A white tile stands at either end.
  for (let i = 0; i <= n; i++) {
    const half = i === 0 || i === n ? 0.19 : 0.38
    const z = 0.01 + (i + (i === 0 ? 0.095 : i === n ? -0.095 : 0)) * pitch
    place(slab(-0.001, h - 0.092, z, 0.012, 0.058, half * pitch, 0xf0eee8))
    if (i < n)
      place(slab(-0.001, h - 0.092, 0.01 + (i + 0.5) * pitch, 0.012, 0.058, 0.6 * pitch, 0x3b444d))
  }
}
const kerbDeep = 0.15
// How far the back of the kerb moves along `a` to `b` where it meets the next length at `b`.
function mitred(a: readonly number[], b: readonly number[], c: readonly number[]) {
  const from = Math.atan2(b[0] - a[0], b[1] - a[1]),
    to = Math.atan2(c[0] - b[0], c[1] - b[1])
  return -kerbDeep * Math.tan(Math.atan2(Math.sin(to - from), Math.cos(to - from)) / 2)
}
// One flight, its plinths and the low walls behind them. Runs out along +z. The arm towards
// Mulhouse is `shut`: past one step a low wall closes it, with a bench before it (A45500).
function flight(open: boolean, gate: boolean, shut = false) {
  const parts: T.BufferGeometry[] = []
  const stone = speck(21, 0xcfc8b8)
  const { plinth, aisle, floor, half, wall } = court
  const steps = shut ? court.steps.slice(0, 1) : court.steps
  if (shut) {
    const earth = (half + 0.55 + wall.at) / 2,
      deep = half + 0.35 - wall.at
    parts.push(slab(0, floor - 0.1, earth, 3.7, 0.1 - floor, deep, 0x5b4d3b))
    // The chequer looks to the middle of the garden.
    const face: T.BufferGeometry[] = []
    chequer(face, [aisle, wall.at], [-aisle, wall.at], floor, wall.top - floor)
    parts.push(...face)
    const seat = steps[0][1] + 0.31,
      z = wall.at - 0.42
    for (const d of [-0.12, 0.12])
      parts.push(slab(0, seat - 0.045, z + d, 2.14, 0.045, 0.21, speck(38 + 9 * d, 0x5a3f33)))
    for (const x of [-0.57, 0.57])
      parts.push(slab(x, steps[0][1], z, 0.1, 0.265, 0.36, speck(41 + x, 0x4e382e)))
  }
  steps.forEach(([at, top], i) => {
    const to = steps[i + 1]?.[0] ?? (shut ? wall.at + 0.02 : half + 0.25)
    const from = i ? steps[i - 1][1] : floor
    const wide = 2 * (i ? aisle : aisle + 0.12)
    parts.push(
      slab(0, floor - 0.1, (at + to) / 2, wide, from - floor + 0.1, to - at, stone),
      slab(0, from, (at + to) / 2 - 0.012, wide + 0.02, top - from, to - at + 0.03, stone),
    )
  })
  const { inner, outer, from, to, top } = plinth
  for (const s of both) {
    parts.push(
      slab(
        (s * (inner + outer)) / 2,
        floor,
        (from + to) / 2,
        outer - inner,
        top - floor,
        to - from,
        speck(33 + s, concrete),
      ),
      slab(
        s * (inner + 0.15),
        floor,
        (to + 7.05) / 2,
        0.3,
        top - floor - 0.004,
        7.05 - to,
        speck(31 + s, concrete),
      ),
    )
    if (open) {
      parts.push(
        slab(s * 1.7, floor, court.pergola.at, 0.24, 0.32 - floor, 1.4, speck(35 + s, concrete)),
      )
      for (let i = 0; i < 9; i++)
        parts.push(
          slab(
            s * 1.576,
            0.17,
            7.4 + i * 0.1,
            0.012,
            0.075,
            i % 2 ? 0.035 : 0.06,
            i % 2 ? 0xe8e6e0 : 0x31383c,
          ),
        )
    }
    // Thin iron posts of the gate that closed at night. A45514 shows none on
    // the avenue side.
    for (const [x, z] of !gate || shut
      ? []
      : [
          [1.4, 6.52],
          [1.32, 6.6],
        ])
      parts.push(slab(s * x, -0.34, z, 0.018, 1.12, 0.018, 0x5d6260))
  }
  return fuse(...parts)
}
// Small paving bricks laid in pairs, each pair square to the next, and the whole turned by 45
// degrees to the garden. A46722S, straightened onto the floor, shows every brick, and A45500 the
// same pattern on the other side. A pale concrete margin follows the kerb and rings the centre
// bed.
function paving() {
  const p: number[] = [],
    tones: number[] = [],
    index: number[] = [],
    roll = dice(404),
    tone = new T.Color()
  // The pale margin covers the cut ends, so bricks may run a little under it.
  const inside = (x: number, z: number) => {
    const a = Math.max(Math.abs(x), Math.abs(z)),
      b = Math.min(Math.abs(x), Math.abs(z))
    if (a > 5.3) return false
    if (Math.max(a, (a + b) * Math.SQRT1_2) < 2.1) return false
    return b < 1.45 || a + b < 5.75
  }
  // The joints show as fine dark lines in A45500 and A46722S.
  const l = 0.222,
    y = court.floor + 0.013
  // u and v run along the two directions of the bricks.
  const world = (u: number, v: number) => [(u - v) * Math.SQRT1_2, (u + v) * Math.SQRT1_2] as const
  const brick = (u: number, v: number, W: number, D: number) => {
    const middle = world(u + W / 2, v + D / 2)
    if (!inside(...middle)) return
    const k = p.length / 3
    // The plate has open joints of a finger's width beside others that are nearly shut.
    const gap = 0.0035 + 0.004 * roll() ** 2
    const dy = 0.0018 * (roll() - 0.5),
      tilt = 0.002 * (roll() - 0.5)
    for (const [du, dv, up] of [
      [gap, gap, 0],
      [gap, D - gap, tilt],
      [W - gap, D - gap, 0],
      [W - gap, gap, -tilt],
    ]) {
      const [x, z] = world(u + du, v + dv)
      p.push(x, y + dy + up, z)
    }
    tone
      .setHex([0x827c71, 0x7b766b, 0x898376, 0x74706a, 0x807868][Math.floor(roll() * 5)])
      .multiplyScalar((0.9 + 0.18 * roll()) * (0.84 + 0.3 * noise(middle[0] * 0.9, middle[1] * 0.9)))
    for (let i = 0; i < 4; i++) tones.push(tone.r * 255, tone.g * 255, tone.b * 255, 255)
    index.push(k, k + 1, k + 2, k, k + 2, k + 3)
  }
  for (let i = -34; i < 34; i++)
    for (let j = -34; j < 34; j++) {
      const u = i * l - 0.027,
        v = j * l + 0.093
      for (const s of [0, l / 2])
        if ((i + j) % 2) brick(u, v + s, l, l / 2)
        else brick(u + s, v, l / 2, l)
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('color', new T.BufferAttribute(Uint8Array.from(tones), 4, true))
  g.setIndex(index)
  g.computeVertexNormals()
  const parts = [painted(g)]
  const flat = (shape: T.Shape, y: number, tone = 0xd2cfc8) => {
    const m = new T.ShapeGeometry(shape).rotateX(-Math.PI / 2).translate(0, y, 0)
    m.deleteAttribute('uv')
    parts.push(painted(m, speck(61, tone)))
  }
  // Black earth in the joints, a little below the bricks.
  const bed = new T.Shape(
    [
      [-5.3, -1.45],
      [-4.3, -1.45],
      [-1.45, -4.3],
      [-1.45, -5.3],
      [1.45, -5.3],
      [1.45, -4.3],
      [4.3, -1.45],
      [5.3, -1.45],
      [5.3, 1.45],
      [4.3, 1.45],
      [1.45, 4.3],
      [1.45, 5.3],
      [-1.45, 5.3],
      [-1.45, 4.3],
      [-4.3, 1.45],
      [-5.3, 1.45],
    ].map(([x, z]) => new T.Vector2(x, z)),
  )
  bed.holes.push(new T.Path().absarc(0, 0, 2.05, 0, 2 * Math.PI, true))
  flat(bed, y - 0.009, 0x3d382e)
  // Eight sides round the grass, one square to each arm of the garden (A46722S).
  const octagon = new T.Shape(
    Array.from({ length: 8 }, (_, i) => {
      const a = ((i + 0.5) * Math.PI) / 4
      return new T.Vector2(2.49 * Math.sin(a), 2.49 * Math.cos(a))
    }),
  )
  octagon.holes.push(new T.Path().absarc(0, 0, 1.97, 0, 2 * Math.PI, true))
  flat(octagon, y + 0.009)
  // The margin keeps an even width along the kerb and across the steps.
  const { kerb, steps } = court,
    wide = 0.3
  for (let k = 0; k < 4; k++) {
    const c = [1, 0, -1, 0][k],
      n = [0, 1, 0, -1][k]
    const turned = (x: number, z: number) => new T.Vector2(x * c - z * n, x * n + z * c)
    const inner = kerb.map(([x, z], i): [number, number] => {
      const a = kerb[Math.max(0, i - 1)],
        b = kerb[Math.min(kerb.length - 1, i + 1)]
      const side = (p: readonly number[], q: readonly number[]) => {
        const l = Math.hypot(q[0] - p[0], q[1] - p[1])
        return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]
      }
      const u = i ? side(a, [x, z]) : side([x, z], b),
        v = i < kerb.length - 1 ? side([x, z], b) : u
      const m = Math.max(0.45, 1 + u[0] * v[0] + u[1] * v[1])
      return [x + (wide * (u[0] + v[0])) / m, z + (wide * (u[1] + v[1])) / m]
    })
    flat(
      new T.Shape([
        ...kerb.map(([x, z]) => turned(x, z)),
        ...inner.reverse().map(([x, z]) => turned(x, z)),
      ]),
      y + 0.009,
    )
    const at = steps[0][0]
    flat(
      new T.Shape([
        turned(-1.6, at - 0.17),
        turned(1.6, at - 0.17),
        turned(1.6, at + 0.05),
        turned(-1.6, at + 0.05),
      ]),
      y + 0.011,
    )
  }
  return fuse(...parts)
}
// Glazed bowl with crossing ribbons and small flowers painted on it, and a wavy
// garland round the rim. A47055S shows it from two metres away.
// Painted pots of the pergolas, from A47055S.
function potShape() {
  const body: [number, number][] = [
    [0, 0],
    [0.168, 0],
    [0.172, 0.036],
    [0.176, 0.042],
    [0.215, 0.1],
    [0.25, 0.175],
    [0.27, 0.26],
    [0.279, 0.345],
    [0.281, 0.372],
    [0.292, 0.378],
    [0.299, 0.384],
    [0.302, 0.44],
    [0.297, 0.452],
    [0.272, 0.452],
    [0.262, 0.4],
  ]
  const fine: [number, number][] = body.flatMap(([r, y], i): [number, number][] => {
    const next = body[i + 1]
    if (!next) return [[r, y]]
    const n = Math.max(1, Math.round(Math.hypot(next[0] - r, next[1] - y) / 0.011))
    return Array.from({ length: n }, (_, k): [number, number] => [
      r + ((next[0] - r) * k) / n,
      y + ((next[1] - y) * k) / n,
    ])
  })
  const clay = speck(91, 0xcdb394)
  const ink = (x: number, y: number, z: number) => {
    if (Math.hypot(x, z) < 0.27 && y > 0.39) return 0x8f7b66
    const a = (Math.atan2(x, z) / (2 * Math.PI) + 1) * 14
    const flower = (u: number, v: number, r: number) => {
      const q = Math.hypot(u, v),
        petals = r * (0.75 + 0.25 * Math.cos(5 * Math.atan2(v, u)))
      return q < 0.25 * r ? 0xc7a869 : q < petals ? 0x6c6f74 : 0
    }
    if (y > 0.384) {
      const wave = 0.418 + 0.013 * Math.sin(a * Math.PI)
      const spot = flower(((((a * 1 + 0.5) % 1) + 1) % 1) * 0.13 - 0.065, y - wave + 0.008, 0.017)
      return spot || (Math.abs(y - wave) < 0.0065 ? 0xb08a6c : clay())
    }
    if (y > 0.05) {
      // Ribbons leave the rim as points, widen, cross and end at the foot.
      const t = (0.35 - y) / 0.28
      if (t > 0) {
        const swing = 0.95 * t * t,
          width = 0.075 * Math.sin(Math.PI * Math.min(1, 0.12 + 0.88 * t)) + 0.01
        for (const s of both) {
          const q = (((a + s * swing) % 1) + 1) % 1
          if (Math.min(q, 1 - q) < width) return 0xbd9d80
        }
      }
      for (const [level, shift] of [
        [0.235, 0.5],
        [0.135, 0],
      ]) {
        const q = (((a + shift) % 1) + 1) % 1
        const c = flower((q - 0.5) * 0.115, y - level, 0.021)
        if (c) return c
      }
    }
    return clay()
  }
  return fuse(
    vase(fine, 224, ink),
    painted(new T.CircleGeometry(0.265, 24).rotateX(-Math.PI / 2).translate(0, 0.405, 0), 0x3a2d21),
  )
}
// Edge of the half bowl of a wall fountain, and where its three lips pour.
const lip = (i: number): [number, number] => {
  const a = (i / 6 - 0.5) * Math.PI
  return [0.52 * Math.sin(a), 0.08 + 0.4 * Math.pow(Math.max(0, Math.cos(a)), 0.7)]
}
const lips = [1.45, 3, 4.55]
// Wall fountain, y from its water and front +z. Thick rounded cheeks hold a
// hollow wall, with a tiled flower trough on top, a laughing mask that pours from
// a tiled tablet, and a half bowl with three lips. All from A47055S.
function fountain() {
  const parts: T.BufferGeometry[] = []
  const tone = speck(51, 0xcfc7b6)
  const stand = (g: T.BufferGeometry, turn: number, x: number, z: number) => {
    g.deleteAttribute('normal')
    g.rotateY(turn).translate(x, 0, z)
    g.computeVertexNormals()
    parts.push(painted(g))
  }
  // Hollow wall between the cheeks, wetter and darker towards the water.
  const wall: Paint = (x, y) => {
    const edge = 0.58 - 1.5 * x * x + 0.03 * Math.sin(17 * x) + 0.015 * Math.sin(41 * x)
    const damp = Math.max(0, Math.min(1, (edge - y) / 0.16))
    return new T.Color(tone()).lerp(new T.Color(0x877e6a), 0.85 * damp).getHex()
  }
  parts.push(
    sheet(
      26,
      40,
      (u, v) => [1.08 * (u - 0.5), -0.3 + 1.86 * v, 0.03 + 0.19 * Math.pow(Math.abs(2 * u - 1), 3)],
      wall,
    ),
    slab(0, -0.3, -0.13, 1.3, 1.86, 0.26, tone),
  )
  for (const s of both) {
    // A cheek is a rounded slab: section swept up, with the top eased over.
    const cheek = (u: number, v: number): [number, number, number] => {
      const a = u * 2 * Math.PI,
        q = (t: number) => Math.sign(t) * Math.pow(Math.abs(t), 0.42)
      const top = Math.max(0, (v - 0.9) / 0.1),
        ease = 1 - 0.32 * top * top
      return [
        s * 0.61 + 0.09 * q(Math.sin(a)) * ease * s,
        -0.3 + 1.85 * Math.min(1, v / 0.93) - 0.03 * top * top + 0.03 * top,
        0.02 + 0.215 * q(Math.cos(a)) * (1 - 0.1 * top * top),
      ]
    }
    parts.push(sheet(36, 34, (u, v) => cheek(s > 0 ? u : 1 - u, v), tone))
    parts.push(slab(s * 0.61, 1.42, 0.02, 0.12, 0.128, 0.36, tone))
    // Low shoulder outside each cheek.
    parts.push(
      slab(s * 0.77, -0.3, -0.02, 0.2, 0.84, 0.3, tone),
      slab(s * 0.77, 0.54, -0.02, 0.17, 0.02, 0.27, tone),
    )
  }
  // Trough in seven faces. Upper and lower rows of tiles alternate.
  const faces = 7,
    edge = (i: number) => {
      const a = (i / faces - 0.5) * Math.PI
      return [0.53 * Math.sin(a), 0.1 + 0.3 * Math.pow(Math.cos(a), 0.8)]
    }
  const roll = dice(77)
  for (let i = 0; i < faces; i++) {
    const [x0, z0] = edge(i),
      [x1, z1] = edge(i + 1),
      l = Math.hypot(x1 - x0, z1 - z0),
      turn = Math.atan2(-(z1 - z0), x1 - x0),
      x = (x0 + x1) / 2,
      z = (z0 + z1) / 2
    const put = (g: T.BufferGeometry) => stand(g, turn, x, z)
    put(slab(0, 1.27, -0.03, l + 0.012, 0.25, 0.06, tone))
    put(slab(0, 1.405, 0.006, l + 0.014, 0.115, 0.02, tone))
    const n = 1
    for (let j = 0; j < 2 * n; j++) {
      const w = l / (2 * n),
        u = -l / 2 + (j + 0.5) * w,
        gold = j % 2 === 0
      // Gold mosaic: small tesserae set in a square.
      const y = gold ? 1.44 : 1.325
      for (let p = 0; p < 4; p++)
        for (let q = 0; q < 4; q++)
          put(
            slab(
              u + (p - 1.5) * w * 0.21,
              y + (q - 1.5) * 0.0165 - 0.007,
              gold ? 0.016 : 0.001,
              w * 0.17,
              0.0135,
              0.004,
              [0xb99b45, 0xc9ad58, 0xa3883a, 0xd6c79a][Math.floor(4 * roll())],
            ),
          )
      if (gold) {
        // Sunk square under it, with a zigzag in relief.
        put(slab(u, 1.285, 0.001, w * 0.86, 0.1, 0.002, 0x8f8878))
        for (let q = 0; q < 3; q++)
          for (const e of both) {
            const bar = slab(0, -0.004, 0.005, w * 0.42, 0.009, 0.008, 0xd5d2cb)
            bar.rotateZ(e * 0.6).translate(u + e * w * 0.18, 1.31 + q * 0.026, 0)
            put(bar)
          }
      } else put(slab(u, 1.4, 0.018, w * 0.96, 0.012, 0.022, tone))
    }
  }
  // Its underside falls in flat faces to the top of the mask.
  for (let i = 0; i < faces; i++) {
    const a = edge(i),
      b = edge(i + 1)
    parts.push(
      sheet(
        2,
        4,
        (u, v) => {
          const k = 0.24 + 0.76 * v
          return [
            (a[0] + (b[0] - a[0]) * u) * k,
            1.1 + 0.172 * Math.pow(v, 1.25),
            0.05 + (a[1] - 0.05 + (b[1] - a[1]) * u) * k,
          ]
        },
        tone,
      ),
    )
  }
  parts.push(slab(0, 1.4, 0.1, 0.94, 0.09, 0.3, 0x32281d))
  // Tablet of round studs, with the longer spout down its middle.
  parts.push(slab(0, 0.72, 0.07, 0.34, 0.33, 0.12, tone))
  parts.push(
    slab(0, 0.665, 0.1, 0.1, 0.32, 0.13, 0xd4d1cb),
    slab(0, 0.665, 0.17, 0.05, 0.05, 0.05, 0x6b6555),
  )
  for (const s of both)
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 7; j++)
        parts.push(
          painted(
            new T.SphereGeometry(0.0155, 10, 6)
              .scale(1, 1, 0.5)
              .translate(s * (0.073 + 0.035 * i), 0.745 + 0.036 * j, 0.131),
            0xdbd8d2,
          ),
        )
  const curl = (s: number) =>
    Array.from({ length: 13 }, (_, i) => {
      const at = (k: number): V3 => {
        const a = 0.5 * k,
          r = 0.052 - 0.0034 * k
        return [s * (0.098 + r * Math.sin(a)), 0.965 - r * Math.cos(a), 0.19 - 0.003 * k]
      }
      return limb(at(i), at(i + 1), 0.0125, 0.0115)
    })
  const mask = without(
    blend(
      0.012,
      ball([0, 1.05, 0.12], 0.115, [0.88, 1.08, 0.85]),
      // Brows, cheeks, nose and chin.
      limb([-0.075, 1.112, 0.185], [-0.018, 1.095, 0.213], 0.012, 0.014),
      limb([0.075, 1.112, 0.185], [0.018, 1.095, 0.213], 0.012, 0.014),
      limb([0, 1.1, 0.205], [0, 1.045, 0.236], 0.013, 0.02),
      ball([-0.05, 1.035, 0.195], 0.031),
      ball([0.05, 1.035, 0.195], 0.031),
      ball([0, 0.963, 0.2], 0.03, [1.1, 0.9, 0.9]),
      // Moustache running out into the curls.
      limb([-0.008, 1.02, 0.222], [-0.07, 0.998, 0.208], 0.014, 0.016),
      limb([0.008, 1.02, 0.222], [0.07, 0.998, 0.208], 0.014, 0.016),
      limb([-0.07, 0.998, 0.208], [-0.1, 1.01, 0.19], 0.014, 0.012),
      limb([0.07, 0.998, 0.208], [0.1, 1.01, 0.19], 0.014, 0.012),
      ...curl(-1),
      ...curl(1),
    ),
    blend(
      0.004,
      limb([-0.062, 1.077, 0.214], [-0.024, 1.073, 0.227], 0.0075),
      limb([0.062, 1.077, 0.214], [0.024, 1.073, 0.227], 0.0075),
      limb([-0.026, 0.993, 0.226], [0.026, 0.993, 0.226], 0.011),
    ),
  )
  parts.push(model(mask, [-0.17, 0.9, 0.02], [0.17, 1.19, 0.27], 92, 0xcfccc5))
  // Half bowl in flat faces, with three pouring lips.
  for (let i = 0; i < 6; i++) {
    const a = lip(i),
      b = lip(i + 1)
    for (const back of [false, true])
      parts.push(
        sheet(
          6,
          10,
          (u, v) => {
            const k = (0.1 + 0.9 * Math.sin((v * Math.PI) / 2)) * (back ? 0.9 : 1)
            return [
              (a[0] + (b[0] - a[0]) * u) * k,
              0.42 - 0.335 * Math.pow(Math.cos((v * Math.PI) / 2), 0.8) + (back ? 0.012 * (1 - v) : 0),
              0.08 + (a[1] - 0.08 + (b[1] - a[1]) * u) * k,
            ]
          },
          (x, y, z) =>
            back ? 0x5d6055 : y < 0.3 && Math.sin(9 * x + 2 * z) > 0.5 ? 0x857c69 : 0xb7ae9c,
          back,
        ),
      )
    const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
      l = Math.hypot(b[0] - a[0], b[1] - a[1])
    stand(
      slab(0, 0.412, -0.02, l + 0.02, 0.022, 0.05, 0xcac2b1),
      Math.atan2(-(b[1] - a[1]), b[0] - a[0]),
      m[0],
      m[1],
    )
  }
  for (const i of lips) {
    const p = lip(i)
    stand(slab(0, 0.39, 0, 0.075, 0.052, 0.09, 0xd2cfc8), ((i - 3) * Math.PI) / 7, p[0], p[1])
    stand(slab(0, 0.443, 0, 0.034, 0.002, 0.092, 0x5a574b), ((i - 3) * Math.PI) / 7, p[0], p[1])
  }
  return fuse(...parts)
}
// Outline of the water in front of the fountain: basin, channel, then a pool that
// narrows to a point. Half the width at each distance from the wall.
const channel = 0.15,
  neck = 0.95,
  mouth = 2.66,
  tip = 3.78,
  // The pool lies this far below the channel, its kerb level with the grass.
  drop = 0.09
const poolEdge: [number, number][] = Array.from({ length: 17 }, (_, i) => {
  const a = (i / 16) * (Math.PI / 2)
  return [
    0.5 * Math.pow(Math.cos(a), 0.85),
    mouth + 0.06 + (tip - mouth - 0.06) * Math.pow(Math.sin(a), 0.92),
  ]
})
// Drawn 1.4 m wide, built a little larger to agree with four photographs.
const wider = 1.07
const front: [number, number][] = [
  [1.0, 0.3],
  [0.92, 0.6],
  [0.6, 0.8],
  [channel + 0.06, neck],
]
// Kerbs of the basin, the falling channel and the pool. y from the water.
function basin() {
  const parts: T.BufferGeometry[] = []
  const pale = speck(53, 0xd2cfc8)
  const put = (g: T.BufferGeometry, turn: number, x: number, y: number, z: number) => {
    g.deleteAttribute('normal')
    g.rotateY(turn).translate(x, y, z)
    g.computeVertexNormals()
    parts.push(painted(g))
  }
  // A kerb with an eased top along a line, heights given at each point.
  const kerb = (line: V3[], w: number, foot = -0.32) => {
    const n = line.length - 1
    const side = line.map((_, i) => {
      const a = line[Math.max(0, i - 1)],
        b = line[Math.min(n, i + 1)],
        l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1
      return [(b[2] - a[2]) / l, -(b[0] - a[0]) / l]
    })
    const section: [number, number][] = [
      [-0.5, 0],
      [-0.5, 0.9],
      [-0.36, 1],
      [0.36, 1],
      [0.5, 0.9],
      [0.5, 0],
    ]
    const p: number[] = [],
      index: number[] = []
    for (let i = 0; i < n; i++)
      for (let j = 0; j < 5; j++) {
        const k = p.length / 3
        for (const [a, b] of [
          [i, j],
          [i, j + 1],
          [i + 1, j + 1],
          [i + 1, j],
        ]) {
          const [x, y, z] = line[a],
            [o, h] = section[b]
          p.push(x + side[a][0] * o * w, h ? y - (1 - h) * 0.1 : foot, z + side[a][1] * o * w)
        }
        index.push(k, k + 2, k + 1, k, k + 3, k + 2)
      }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    g.setIndex(index)
    g.computeVertexNormals()
    parts.push(painted(g, pale))
  }
  for (const s of both) {
    const way = (line: V3[]) =>
      (s > 0 ? line : [...line].reverse()).map(([x, y, z]): V3 => [s * x, y, z])
    kerb(way(front.map(([x, z]): V3 => [x, 0.095, z])), 0.1)
    // Tiles on the side that faces the lawn.
    for (let i = 1; i < 3; i++) {
      const [ax, az] = front[i],
        [bx, bz] = front[i + 1],
        l = Math.hypot(bx - ax, bz - az),
        n = Math.round(l / 0.066)
      const out = [(bz - az) / l, (ax - bx) / l]
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n
        put(
          slab(0, 0, 0, k % 2 ? 0.036 : 0.056, 0.048, 0.008, k % 2 ? 0xeceae5 : 0x2f363c),
          Math.atan2(s * out[0], out[1]),
          s * (ax + (bx - ax) * t + out[0] * 0.051),
          0.02,
          az + (bz - az) * t + out[1] * 0.051,
        )
      }
    }
    // Channel walls start as a scroll at the basin and sink to the grass.
    kerb(
      way(
        Array.from({ length: 13 }, (_, i): V3 => {
          const t = i / 12
          return [
            channel + 0.05,
            0.1 - 0.1 * Math.min(1, t * 2.4) ** 1.5 - 0.04 * t,
            neck - 0.02 + (mouth - neck) * t,
          ]
        }),
      ),
      0.09,
    )
    // Shoulder at the head of the pool, highest beside the spill.
    kerb(
      way(
        // One low wave: it swells beside the spill and sinks into the kerb.
        Array.from({ length: 19 }, (_, i): V3 => {
          const t = i / 18
          const swell = Math.sin(Math.PI * Math.min(1, 0.22 + 0.78 * t)) ** 1.6
          return [
            channel + 0.03 + (0.47 - channel) * t,
            -drop + 0.105 * swell,
            mouth - 0.03 * Math.sin(Math.PI * t) + 0.06 * t * t,
          ]
        }),
      ),
      0.125,
    )
    kerb(way(poolEdge.map(([x, z]): V3 => [x, -drop, z])), 0.085)
  }
  // Rounded sills: one where the basin spills, one where the channel does.
  for (const [z, top, r] of [
    [neck, 0.0, 0.1],
    [mouth + 0.02, -0.085, 0.12],
  ])
    parts.push(
      sheet(
        6,
        10,
        (u, v) => {
          const a = (v * Math.PI) / 2
          return [
            2 * channel * (u - 0.5),
            top - r * (1 - Math.cos(a)) * 1.6,
            z - r + r * Math.sin(a) * 1.3,
          ]
        },
        0x8d8674,
      ),
    )
  return fuse(...parts)
}
const pondTone = 0x20291f
const water = (kind: string, shape: () => T.BufferGeometry, scale = 1) =>
  relief(
    'vacherot-water-' + kind,
    () => {
      // Shallow, so that its pale floor shows: strongly in A46722S, less in A47058S.
      const g = painted(shape(), kind === 'centre' ? 0x3a2c22 : pondTone)
      g.name = 'glazed-water-' + kind
      return g
    },
    0,
    0,
    0,
    scale,
    1,
    scale,
    0xffffff,
  )

// Fountain of balance. Four shafts carry three spaced discs, a globe and
// Blondat's child. Sizes and heights from A47058S and A46722S.
function centrepiece() {
  const parts: T.BufferGeometry[] = []
  const tone = speck(71, 0xdddad4),
    wet = 0x3a3d38
  // Four shafts, nearly round, stand close together, dark in the joints between
  // them. A46722S and, much closer, the large scan of A45500, which shows two of them in front
  // with a hand of dark between, not one before the other.
  const side = 0.0655,
    soft = 0.05
  const plan = new T.Shape()
  plan.moveTo(-side + soft, -side)
  for (const [x, y, from] of [
    [1, -1, -0.5],
    [1, 1, 0],
    [-1, 1, 0.5],
    [-1, -1, 1],
  ])
    plan.absarc(
      x * (side - soft),
      y * (side - soft),
      soft,
      from * Math.PI,
      (from + 0.5) * Math.PI,
      false,
    )
  const shaft = new T.ExtrudeGeometry(plan, {
    depth: 1.44,
    steps: 48,
    curveSegments: 5,
    bevelEnabled: false,
  })
    .rotateX(-Math.PI / 2)
    .translate(0, -0.43, 0)
  shaft.deleteAttribute('uv')
  const stone = speck(74, 0xdfdcd6)
  for (let k = 0; k < 4; k++) {
    const a = -0.47 + (k * Math.PI) / 2
    parts.push(
      painted(
        shaft
          .clone()
          .rotateY(a)
          .translate(Math.sin(a) * 0.147, 0, Math.cos(a) * 0.147),
        (x, y, z) => {
          // Lime and rust climb the foot of each shaft.
          const damp =
            0.075 + 0.045 * Math.sin(38 * x + 11) * Math.cos(31 * z) + 0.02 * Math.sin(90 * (x - z))
          if (y < -0.3 + damp) return y < -0.3 + damp * 0.55 ? 0xc0b8a6 : 0xd0cabd
          return stone()
        },
      ),
    )
  }
  // Shallow trays: a broad rim round a hollow of dark water.
  const tray = (r: number, y: number, Y: number) => {
    parts.push(
      turned(
        [
          [0, y],
          [r - 0.012, y],
          [r - 0.003, y + 0.005],
          [r, y + 0.014],
          [r, Y - 0.012],
          [r - 0.004, Y - 0.003],
          [r - 0.012, Y],
          [r - 0.066, Y],
          [r - 0.076, Y - 0.004],
          [r - 0.082, Y - 0.018],
        ],
        72,
        tone,
      ),
      turned(
        [
          [r - 0.08, Y - 0.013],
          [0, Y - 0.013],
        ],
        72,
        wet,
      ),
    )
  }
  const neck = (r: number, y: number, Y: number) =>
    parts.push(
      turned(
        [
          [r, y],
          [r, Y],
        ],
        48,
        0x33312c,
      ),
    )
  // The lowest rests on a swelling moulding over the shafts.
  parts.push(
    turned(
      [
        [0, 1.0],
        [0.245, 1.0],
        [0.255, 1.006],
        [0.262, 1.022],
        [0.285, 1.032],
        [0.318, 1.048],
        [0.346, 1.07],
        [0.36, 1.086],
        [0.39, 1.09],
        [0.4, 1.103],
      ],
      72,
      tone,
    ),
  )
  tray(0.75, 1.1, 1.168)
  neck(0.52, 1.15, 1.19)
  tray(0.62, 1.19, 1.25)
  neck(0.37, 1.235, 1.268)
  tray(0.495, 1.268, 1.33)
  parts.push(
    turned(
      [
        [0.034, 1.31],
        [0.026, 1.34],
        [0.03, 1.39],
      ],
      12,
      0x4e4636,
    ),
  )
  parts.push(painted(new T.SphereGeometry(0.157, 40, 28).translate(0, 1.524, 0), speck(72, 0xe3e0da)))
  return fuse(...parts)
}
// A plump standing child, one hand before him and one at his side. Proportions
// from the front (A47058S) and from his left (A46722S).
function child() {
  const eye = (x: number) => ball([x, 0.706, 0.092], 0.012, [1.7, 0.8, 1])
  const body = blend(
    0.022,
    ball([0, 0.725, -0.005], 0.078, [0.94, 1.08, 1.17]),
    ball([0, 0.668, 0.028], 0.055, [1.08, 0.88, 1]),
    ball([0, 0.634, 0.05], 0.026),
    ball([-0.034, 0.662, 0.052], 0.026),
    ball([0.034, 0.662, 0.052], 0.026),
    ball([0, 0.682, 0.087], 0.0095),
    limb([0, 0.62, -0.005], [0, 0.585, -0.005], 0.042, 0.05),
    limb([-0.055, 0.558, -0.01], [0.055, 0.558, -0.01], 0.04),
    ball([0, 0.51, 0.002], 0.075, [1.05, 1.05, 0.82]),
    ball([0, 0.415, 0.018], 0.083, [1.02, 1, 0.92]),
    ball([0, 0.345, -0.008], 0.076, [1.12, 0.9, 0.95]),
    ball([-0.036, 0.322, -0.04], 0.046),
    ball([0.036, 0.322, -0.04], 0.046),
    limb([-0.047, 0.3, 0], [-0.054, 0.18, 0.016], 0.049, 0.037),
    limb([-0.054, 0.18, 0.012], [-0.064, 0.105, -0.004], 0.036, 0.035),
    limb([-0.064, 0.105, -0.004], [-0.068, 0.035, 0], 0.035, 0.023),
    limb([0.049, 0.3, 0], [0.056, 0.18, 0.02], 0.049, 0.037),
    limb([0.056, 0.18, 0.016], [0.067, 0.105, 0], 0.036, 0.035),
    limb([0.067, 0.105, 0], [0.075, 0.035, 0.004], 0.035, 0.023),
    limb([-0.068, 0.02, 0], [-0.08, 0.012, 0.058], 0.024, 0.019),
    limb([0.075, 0.02, 0], [0.092, 0.012, 0.058], 0.024, 0.019),
    ball([0, 0.283, 0.052], 0.014),
  )
  const ears = blend(
    0.008,
    ball([-0.077, 0.693, -0.01], 0.017, [0.5, 1.2, 0.8]),
    ball([0.077, 0.693, -0.01], 0.017, [0.5, 1.2, 0.8]),
  )
  const arms = blend(
    0.012,
    limb([-0.093, 0.553, -0.006], [-0.116, 0.44, -0.004], 0.032, 0.028),
    limb([-0.116, 0.44, -0.004], [-0.055, 0.362, 0.088], 0.028, 0.019),
    limb([-0.055, 0.36, 0.09], [-0.018, 0.334, 0.106], 0.019, 0.013),
    limb([0.093, 0.553, -0.006], [0.112, 0.44, 0], 0.032, 0.028),
    limb([0.112, 0.44, 0], [0.108, 0.352, 0.062], 0.028, 0.019),
    limb([0.108, 0.35, 0.064], [0.106, 0.312, 0.088], 0.019, 0.012),
  )
  const fingers = blend(
    0.004,
    ...[0, 1, 2, 3].map((i) =>
      limb(
        [-0.03 + 0.004 * i, 0.352 - 0.011 * i, 0.103],
        [0.008 - 0.002 * i, 0.336 - 0.012 * i, 0.102],
        0.0065,
      ),
    ),
    ...[0, 1, 2].map((i) =>
      limb([0.1 + 0.009 * i, 0.318, 0.086], [0.098 + 0.01 * i, 0.288, 0.096], 0.0065),
    ),
  )
  const whole = blend(0.008, blend(0.014, body, arms), ears, fingers)
  const cut = without(
    without(whole, blend(0.004, eye(-0.03), eye(0.03))),
    ball([0, 0.655, 0.09], 0.009, [1.7, 0.35, 1.2]),
  )
  const seen = blend(
    0.003,
    cut,
    ball([-0.03, 0.705, 0.0745], 0.0105),
    ball([0.03, 0.705, 0.0745], 0.0105),
  )
  return model(seen, [-0.17, -0.012, -0.13], [0.17, 0.83, 0.14], 118, 0xe3e0db)
}

// Lawn, kerb and planting of one quarter, x and z out from the centre.
function quarter() {
  const parts: T.BufferGeometry[] = []
  const { kerb, floor, half } = court
  const line = [...kerb].reverse()
  for (let i = 1; i < line.length; i++) {
    const [before, a, b, after] = [line[i - 2], line[i - 1], line[i], line[i + 1]]
    chequer(parts, a, b, floor, 0.155, [
      before ? -mitred(b, a, before) : 0,
      after ? mitred(a, b, after) : 0,
    ])
  }
  // Earth face between the lawn and the hedge.
  for (const [x, z, w, d] of [
    [half + 0.05, (half + 1.6) / 2, 0.12, half - 1.4],
    [(half + 1.6) / 2, half + 0.05, half - 1.4, 0.12],
  ])
    parts.push(slab(x, -0.5, z, w, 0.52, d, 0x4b3d2c))
  return fuse(...parts)
}
// One half of a gap in the lawn, and its mirror image, from the fountain's own
// axes (across, and out towards the centre) to those of the quarter.
function hollow(half: [number, number][]) {
  const at = ([u, v]: [number, number]): [number, number] => [
    court.fountain + (u - v) * Math.SQRT1_2 * wider,
    court.fountain - (u + v) * Math.SQRT1_2 * wider,
  ]
  const mirror = half.map(([u, v]): [number, number] => [-u, v]).reverse()
  return [...half.map(at), ...mirror.slice(1).map(at)]
}
const quarterLine: [number, number][] = [
  ...court.kerb.map(([x, z]): [number, number] => [x + 0.06, z + 0.06]),
  [5.9, 1.62],
  [8.2, 1.62],
  [8.2, 8.14],
  // Round the wall fountain, its channel and its pool.
  ...hollow([
    [0.05, -0.3],
    [0.88, -0.2],
    [1.05, 0.3],
    [0.97, 0.63],
    [0.63, 0.85],
    [0.27, 1.0],
    [0.245, mouth - 0.06],
    [0.4, mouth - 0.06],
    [0.58, mouth + 0.04],
    ...poolEdge
      .slice(1)
      .map(([x, z]): [number, number] => [
        x + 0.045 * (1 - (z - mouth) / 1.4),
        z + 0.04 * ((z - mouth) / 1.2),
      ]),
  ]),
  [8.14, 8.2],
  [1.62, 8.2],
  [1.62, 5.9],
]
const turf = lawnHeight
// The two summer borders of a quarter. Beside the house its terrace, 2.5 m from
// the middle, comes forward over the corner where they would begin.
const banks = (n: number): [number, number][][] => [
  n === 2
    ? [
        [2.05, 6.28],
        [4.75, 6.28],
        [5.5, 7.3],
        [5.6, 8.05],
        [2.95, 8.05],
        [2.47, 7.8],
        [2.47, 6.97],
        [2.05, 6.97],
      ]
    : [
        [2.05, 6.28],
        [4.75, 6.28],
        [5.5, 7.3],
        [5.6, 8.05],
        [2.95, 8.05],
        [2.05, 7.5],
      ],
  n === 3
    ? [
        [6.28, 2.05],
        [6.97, 2.05],
        [6.97, 2.47],
        [7.8, 2.47],
        [8.05, 2.95],
        [8.05, 5.6],
        [7.3, 5.5],
        [6.28, 4.75],
      ]
    : [
        [6.28, 2.05],
        [7.5, 2.05],
        [8.05, 2.95],
        [8.05, 5.6],
        [7.3, 5.5],
        [6.28, 4.75],
      ],
]
// The two western quarters by late summer, after plate LXXI of the report's volume on gardens and
// A47055S: a low wall with dark tiles, big nasturtiums heaped over it from the raised ground
// behind, and a narrow border between the wall and the lawn. Measured on both pictures.
const low = { at: 6.95, thick: 0.15, from: 1.88, to: 5.78, top: 0.27 }
// The large scan of A45500 shows the same wall and border on the avenue side of the bench too.
const walled = (n: number) => n !== 3
// The two quarters before Mulhouse stand as A45500 has them in June.
const june = (n: number) => n < 2
type Line = [number, number][]
const swap = (line: Line): Line => line.map(([x, z]): [number, number] => [z, x]).reverse()
const borderLine: Line = [
  [6.93, 1.95],
  [6.93, 4.85],
  [6.7, 4.7],
  [6.42, 4.25],
  [6.22, 3.4],
  [6.22, 1.95],
]
const raised: Line = [
  [7.09, 1.9],
  [8.2, 1.9],
  [8.2, 6.2],
  [7.86, 6.2],
  [7.5, 5.76],
  [7.09, 5.76],
]
// All that has no grass on it.
const planned: Line[] = [
  borderLine,
  raised,
  [
    [6.93, 1.88],
    [7.1, 1.88],
    [7.1, 5.8],
    [6.93, 5.8],
  ],
]
const bareWest = [...planned, ...planned.map(swap)]
function lowWall() {
  const parts: T.BufferGeometry[] = []
  const { at, thick, from, to, top } = low
  const long = to - from,
    base = -0.42
  for (const turned of [false, true]) {
    const tone = speck(turned ? 57 : 58, concrete)
    const piece = (
      a: number,
      y: number,
      b: number,
      w: number,
      h: number,
      d: number,
      c: Parameters<typeof slab>[6],
    ) => parts.push(turned ? slab(b, y, a, d, h, w, c) : slab(a, y, b, w, h, d, c))
    piece(at + thick / 2, base, (from + to) / 2, thick, top - base, long, tone)
    const n = Math.floor((long - 0.1) / 0.172)
    for (let i = 0; i < n; i++)
      piece(
        at - 0.001,
        0.14,
        from + 0.13 + 0.172 * i,
        0.006,
        0.08,
        0.078,
        [0x23282c, 0x2b3136, 0x1f2529][i % 3],
      )
  }
  return fuse(...parts)
}
// Nasturtiums with leaves as wide as a hand, laid over the wall like slates. `full` hides the
// wall down to the border (A47055S). Otherwise they hang over it here and there (plate LXXI).
function shields(n: number, full: boolean) {
  const r = dice(740 + n)
  const plants: Parameters<typeof grow>[1] = []
  const wave = (t: number) => Math.sin(1.9 * t + n) + 0.6 * Math.sin(4.3 * t + 2 * n)
  const gold = [0xd9722c, 0xe2a24a, 0xd4602a, 0xe8cf8a]
  for (const turned of [false, true]) {
    const s = turned ? 1 : 0
    // Toward the lawn, in the frame of the quarter.
    const face = turned ? Math.PI : -Math.PI / 2
    const put = (t: number, off: number, y: number, size: number, back: number) => {
      const [x, z] = turned ? [t, low.at + off] : [low.at + off, t]
      const b = back + 0.25 * (r() - 0.5),
        side = 0.35 * (r() - 0.5)
      plants.push({
        x,
        y,
        z,
        // Leaves a hand wide, measured against the tiles of the kerb in A47055S.
        size: 1.06 * size,
        height: size * (1 + 0.2 * r()),
        turn: face + 0.5 * (r() - 0.5),
        tilt: (turned ? new T.Vector3(side, 1, b) : new T.Vector3(b, 1, side)).normalize(),
        colour: gold[Math.floor(4 * r())],
        // Full green leaves in A47055S, darker than the lawn.
        shade: 0.4,
      })
    }
    // In June they have only started: one young heap on each side of the wall fountain.
    if (june(n)) {
      for (let t = 4.25; t < 5.1; t += 0.12) {
        const high = 0.44 * (0.75 + 0.35 * Math.sin((Math.PI * (t - 4.05)) / 1.5) + 0.15 * wave(5 * t))
        const ground = turf(low.at, t)
        put(t, -0.16, ground - 0.01, high, 0.3)
        put(t + 0.04, -0.05, ground + 0.2, high, 0.25)
        put(t, 0.08, 0.14, high, 0.3)
        if (r() < 0.6) put(t, 0.27, 0.13, 0.9 * high, 0.5)
      }
      continue
    }
    for (let t = n === 2 && turned ? 2.65 : 2.1; t < 5.5; t += 0.165) {
      // They sink towards the fountain and leave its bowl free.
      const high = (1 + 0.14 * wave(t + 3 * s)) * (1 - 0.35 * Math.max(0, Math.min(1, (t - 4.7) / 0.7)))
      const at = () => t + 0.12 * (r() - 0.5)
      const ground = turf(low.at, t)
      // Near the fountain they fall to the grass on both pictures.
      const falls = t > 4.95
      if (full || falls) {
        put(at(), -0.2, ground - 0.02, 0.72 * high, 0.22)
        put(at(), -0.08, ground + 0.22, 0.8 * high, 0.2)
      } else if (wave(1.7 * t + 5 * s) > 0.35) put(at(), -0.03, ground + 0.16, 0.62 * high, 0.1)
      put(at(), 0.1, 0.14, 0.78 * high, 0.35)
      put(at(), 0.3, 0.14, 0.95 * high, 0.42)
      put(at(), 0.56, 0.12, 0.95 * high, 0.6)
      put(at(), 0.85, 0.1, 0.9 * high, 0.8)
    }
  }
  grow('capucine', plants)
}
// A narrow young yew that has never been cut: upright sprays round a stem, widest at a third of
// its height. A47055S and A45514.
function narrowYew(x: number, y: number, z: number, wide: number, high: number) {
  const r = dice(Math.round(100 * x + 7 * z))
  const lean = [0.05 * (r() - 0.5), 0.05 * (r() - 0.5)]
  const reach = (t: number) =>
    wide * Math.min(1, 0.62 + 1.5 * t) * (1 - Math.max(0, t - 0.3) ** 1.6 * 1.55)
  relief(
    'narrow-yew-heart',
    () => new T.CylinderGeometry(0.25, 1, 1, 8).translate(0, 0.5, 0),
    x,
    y,
    z,
    0.42 * wide,
    0.82 * high,
    0.42 * wide,
    0x0c120a,
  )
  const n = Math.round(760 * wide * high)
  grow(
    'yew',
    Array.from({ length: n }, (_, i) => {
      const t = ((i + 0.5) / n) ** 1.12,
        a = i * 2.39996 + 0.4 * r()
      const bump = 1 + 0.2 * Math.sin(3 * a + 9 * t + x) * Math.sin(14 * t + z)
      const q = Math.max(0.01, 0.62 * reach(t) * bump)
      const size = 0.29 + 0.09 * r()
      return {
        x: x + q * Math.cos(a) + lean[0] * t * high,
        y: y + 0.03 + t * (high - 0.14),
        z: z + q * Math.sin(a) + lean[1] * t * high,
        size,
        height: size * (1.15 + 0.5 * r()),
        turn: 6.3 * r(),
        tilt: new T.Vector3(
          0.5 * Math.cos(a) * (1 - 0.8 * t),
          1,
          0.5 * Math.sin(a) * (1 - 0.8 * t),
        ).normalize(),
        shade: 0.26 + 0.2 * r(),
      }
    }),
  )
}
// The border before the wall. The southern quarter has the planting of June (A45500): spires of white,
// pink and lilac snapdragons at the back, orange and yellow heads among them on dark leaves. By September
// they were all white (plate LXXI). The northern one is that of September, a cushion of small pink heads
// (A47055S). Golden leaves run along the lawn in both.
function lateBorder(n: number) {
  const r = dice(760 + n)
  const lots: Record<
    'snapdragon' | 'marigold' | 'dahlia' | 'ageratum' | 'goldleaf' | 'lowLeaves',
    Parameters<typeof grow>[1]
  > = { snapdragon: [], marigold: [], dahlia: [], ageratum: [], goldleaf: [], lowLeaves: [] }
  const from = (set: number[]) => set[Math.floor(set.length * r())]
  const spires = [
    [0xf1ece2, 0xf4f0e8, 0xe9e0d8],
    [0xdba9b4, 0xe4bcc2, 0xd195a6],
    [0xc3abcd, 0xb79cc6, 0xd2bfd8],
  ]
  for (const line of [borderLine, swap(borderLine)]) {
    const turned = line !== borderLine
    earth(line, turf(6.5, 3.4) + 0.01)
    for (let t = n === 2 && turned ? 2.6 : 2.05; t < 4.8; t += 0.115) {
      // The lawn side of the border at this place.
      const edge =
        t < 3.4 ? 6.22 : t < 4.25 ? 6.22 + ((t - 3.4) / 0.85) * 0.2 : 6.42 + ((t - 4.25) / 0.6) * 0.5
      const at = (off: number, size: number, tall: number, lean = 0) => {
        const [a, b] = [edge + off + 0.05 * (r() - 0.5), t + 0.09 * (r() - 0.5)]
        const [x, z] = turned ? [b, a] : [a, b]
        return {
          x,
          y: turf(x, z),
          z,
          size: size * (0.85 + 0.3 * r()),
          height: tall * (0.85 + 0.3 * r()),
          turn: 6.3 * r(),
          tilt: new T.Vector3(
            (turned ? 0 : -lean) + 0.2 * (r() - 0.5),
            1,
            (turned ? -lean : 0) + 0.2 * (r() - 0.5),
          ).normalize(),
        }
      }
      if (june(n)) {
        // Barely a line of gold yet. Behind the wall stand low dark leaves with orange heads.
        if (r() < 0.7) lots.goldleaf.push({ ...at(0.05, 0.5, 0.4, 0.3), shade: 0.2 })
        for (const off of [7.2, 7.4, 7.62]) {
          const plant = at(off - edge, 1.15, 1.5)
          lots.lowLeaves.push({ ...plant, y: 0.13, shade: 0.3 })
          if (t < 4.1 && r() < 0.32)
            lots.marigold.push({
              ...at(off - edge, 0.95, 1.05),
              y: 0.13,
              colour: from([0xd9832a, 0xe0a03a, 0xc9702c]),
            })
        }
      } else lots.goldleaf.push({ ...at(0.05, 0.75, 0.62, 0.3), shade: 0 }, at(0.14, 0.8, 0.75))
      for (let off = june(n) ? 0.16 : 0.26; edge + off < 6.88; off += 0.15) {
        if (!june(n)) {
          // Small pink heads scattered over dark leaves.
          lots.lowLeaves.push(at(off, 1, 1), at(off, 1.25, 1.9))
          if (r() < 0.55)
            lots.ageratum.push({
              ...at(off, 0.95, 1.25),
              colour: from([0xdcb3a8, 0xe0bfb2, 0xd2a095]),
            })
          continue
        }
        const back = (off - 0.26) / 0.4
        // Dark leaves stand up between the flowers to two thirds of their height.
        lots.lowLeaves.push(
          { ...at(off, 1.1, 1 + 0.9 * back), shade: 0.15 },
          { ...at(off + 0.06, 1.2, 1.7 + 1.3 * back), shade: 0.3 },
        )
        // Each colour of the spires stands in a drift some four plants long.
        const drift = Math.sin(3.7 * t + 1.9 * n + (turned ? 2 : 0)) + 0.7 * (r() - 0.5)
        if (r() < 0.42 + 0.22 * back)
          lots.snapdragon.push({
            ...at(off, 0.95, 1.05 + 0.75 * back),
            colour: from(spires[drift > 0.35 ? 0 : drift > -0.4 ? 1 : 2]),
          })
        else if (r() < 0.5)
          lots.marigold.push({
            ...at(off, 1, 1.15 + 0.6 * back),
            colour: from([0xd9832a, 0xe6ad3c, 0xd0702c, 0xe9bd58]),
          })
        else if (r() < 0.3)
          lots.dahlia.push({
            ...at(off, 0.8, 0.8 + 0.35 * back),
            colour: from([0xc9653c, 0xd98a4c, 0xe3b04a, 0xe0c08a]),
          })
      }
    }
  }
  for (const [kind, lot] of Object.entries(lots)) grow(kind as Species, lot)
}
function planted(n: number) {
  const roll = dice(700 + n)
  const beds = (
    kind: Species,
    list: [number, number, number, number?][],
    colours: number[] = [0xffffff],
    y = 0,
  ) =>
    grow(
      kind,
      list.map(([x, z, size, height]) => ({
        x,
        y: turf(x, z) + y,
        z,
        size: size * (0.88 + 0.24 * roll()),
        height: (height ?? size) * (0.85 + 0.3 * roll()),
        turn: 6.28 * roll(),
        colour: colours[Math.floor(roll() * colours.length)],
      })),
    )
  const run = (
    from: number,
    to: number,
    step: number,
    z: number,
    wobble: number,
    size: number,
    tall?: number,
  ) => {
    const list: [number, number, number, number?][] = []
    for (let x = from; x < to; x += step)
      list.push([x + wobble * (roll() - 0.5), z + wobble * (roll() - 0.5), size, tall])
    return list
  }
  // In the western quarters they stand where plate LXXI and A47055S have them.
  // Before Mulhouse their feet were set back onto the lawn from A45500, with their heights.
  for (const [x, z] of n === 1
    ? [
        [2.55, 4.94],
        [4.42, 2.52],
      ]
    : n === 2
      ? [
          [2.52, 4.8],
          [4.8, 2.52],
        ]
      : [
          [n ? 2.45 : 2.51, n ? 5.1 : 4.5],
          [5.1, 2.45],
        ])
    narrowYew(
      x,
      turf(x, z) - 0.02,
      z,
      ...((june(n) ? [0.18, 1.42] : n === 2 ? [0.17, 1.6] : [0.24, 1.72]) as [number, number]),
    )
  // Thin twiggy shrubs lean over both shoulders of the pool. A45514.
  for (const u of [-0.72, 0.72]) {
    const v = mouth - 0.12,
      x = court.fountain + (u - v) * Math.SQRT1_2 * wider,
      z = court.fountain - (u + v) * Math.SQRT1_2 * wider
    grow(
      'spray',
      [0, 1, 2, 3].map((i) => ({
        x: x + 0.1 * (roll() - 0.5),
        y: turf(x, z) - 0.02,
        z: z + 0.1 * (roll() - 0.5),
        size: 0.3 + 0.14 * roll(),
        height: 0.36 + 0.14 * roll(),
        turn: 1.6 * i + roll(),
        tilt: new T.Vector3(0.9 * (roll() - 0.5), 1, 0.9 * (roll() - 0.5)).normalize(),
        colour: 0xd3cec7,
      })),
    )
  }
  // A45514 looks across this bank: buff and orange heads over white and mauve.
  const bank = {
    y: turf(3.4, 7.1) - 0.01,
    front: (x: number, z: number) => (Math.max(x, z) - 6.25) / 1.7,
  }
  if (walled(n)) {
    relief('vacherot-low-wall', lowWall, 0, 0, 0, 1, 1, 1, 0xffffff)
    for (const line of [raised, swap(raised)]) earth(line, 0.13)
    shields(n, n === 2)
    lateBorder(n)
  } else
    for (const line of banks(n)) {
      mixedBorder(line, { ...bank, walled: n > 1 })
      // The large scan shows no edging here: the lawn ends in a lip of long grass.
      fringe(line, turf, -0.3, true)
    }
  // Pale-leaved bushes near the point of the pool on the avenue side, low roses
  // on the other.
  const avenue = n === 3
  if (avenue)
    for (const [x, z, k] of [
      [2.98, 4.06, 0.75],
      [3.28, 3.72, 1],
      [3.6, 3.42, 0.9],
      [3.98, 3.02, 0.7],
    ])
      // One loose drift of pointed leaves along the kerb, at the tip of the lawn
      // between the two yews. A45514.
      leafyMound('bigleaf', [x, turf(x, z) - 0.03, z], [0.42 * k, 0.24 * k, 0.42 * k], 5 * x + n, {
        step: 0.13,
        long: 0.21,
        ground: (x, z) => turf(x, z) - 0.03,
      })
  // One clump of rose bushes stands at the tip of the lawn, before the point of the pool.
  else
    grow(
      'caneRose',
      Array.from({ length: 38 }, (_, i) => {
        // Wiry canes with small dark leaves lean out on all sides, hardly a flower open. A45500.
        const a = i * 2.39996,
          q = Math.sqrt((i + 0.4) / 38)
        const [u, v] = [0.62 * q * Math.cos(a) + 0.08, 0.3 * q * Math.sin(a)]
        const [x, z] = [3.52 + (u + v) * Math.SQRT1_2, 3.58 + (v - u) * Math.SQRT1_2]
        const size = 0.47 * (0.8 + 0.4 * roll())
        const lean = 0.5 * (roll() - 0.5)
        return {
          x,
          y: turf(x, z) - 0.02,
          z,
          size: 1.25 * size,
          height: size * (1.05 - 0.3 * q),
          turn: 6.28 * roll(),
          tilt: new T.Vector3(lean + 0.6 * (u + v), 1, 0.5 * (roll() - 0.5) + 0.6 * (v - u)).normalize(),
          colour: [0xd8b4ad, 0xc98f8b, 0xe3cfc8][i % 3],
          shade: 0.28 + 0.2 * roll(),
        }
      }),
    )
  // A46722S has low roses with labels here in June. By late summer, in A45514,
  // they had gone out of flower between the pale bushes.
  if (avenue)
    for (const [x, z] of [
      [2.35, 4.0],
      [4.0, 2.35],
    ])
      heap('caneRose', x, z, 0.5, 0.46, {
        y: turf(x, z) - 0.01,
        tall: 0.5,
        size: 1,
        step: 0.2,
        power: 2.5,
        colours: [0xd8b4ad, 0xc98f8b, 0xe3cfc8],
      })
  if (walled(n)) return
  // A bank of big leaves closes the border against the hedge. A46722S.
  const leafy = [
    ...run(2.7, 7.7, 0.27, 7.72, 0.2, 1.12, 1.2),
    ...run(2.9, 7.4, 0.28, 7.4, 0.2, 0.95, 0.95),
  ]
  beds('broadleaf', leafy)
  beds(
    'broadleaf',
    leafy.map(([x, z, size, tall]) => [z, x, size, tall]),
  )
  grow(
    'plume',
    [
      [2.5, 8],
      [8, 2.5],
    ].map(([x, z]) => ({ x, y: turf(x, z) - 0.05, z, size: 0.27, height: 0.24, turn: x + n })),
  )
}
const roses = (u: number, v: number): [number, number, RoseMass[]][] => [
  [
    u,
    -v,
    [
      { toward: -42, half: 60, from: 0.45, to: 2.6, thick: 0.3, thin: -0.05 },
      { toward: 150, half: 35, from: 2.0, to: 2.8, thick: 0.1, thin: 0.15 },
    ],
  ],
  [
    -u,
    -v,
    [
      { toward: -58, half: 34, from: 0.9, to: 2.2, thick: 0.08, thin: 0.25 },
      { toward: 166, half: 34, from: 1.0, to: 2.0, thick: 0.13, thin: 0 },
    ],
  ],
  [
    u,
    v,
    [
      { toward: -110, half: 70, from: 1.0, to: 2.7, thick: 0.13, thin: 0.06 },
      { toward: 165, half: 40, from: 1.6, to: 2.6, thick: 0.14, thin: 0.08 },
    ],
  ],
  [
    -u,
    v,
    [
      { toward: -58, half: 38, from: 0.5, to: 2.6, thick: 0.08, thin: 0.12 },
      { toward: 165, half: 30, from: 1.9, to: 2.5, thick: 0.1, thin: 0.1 },
    ],
  ],
]
// The two piers towards Mulhouse that look on the court, read in the large scan of A45500: the left
// one is clothed from the ground to below its checks, the right one along both edges, with only a
// few canes over its face.
const facing = (v: number): RoseMass[] =>
  v < 0
    ? [
        { toward: 180, half: 46, from: 0.3, to: 2.05, thick: 0.03, thin: 1.1 },
        { toward: -128, half: 22, from: 0.3, to: 1.9, thick: 0.05, thin: 0.6 },
        { toward: 128, half: 22, from: 0.3, to: 2.2, thick: 0.05, thin: 0.5 },
        { toward: 176, half: 30, from: 1.7, to: 2.6, thick: 0.02, thin: -0.4 },
      ]
    : [
        { toward: -118, half: 14, from: 0.4, to: 2.6, thick: 0.06, thin: 1 },
        { toward: 118, half: 16, from: 0.4, to: 2.9, thick: 0.08, thin: 1 },
        { toward: 180, half: 30, from: 0.6, to: 1.7, thick: 0.04, thin: -0.3 },
      ]
// Climbing roses on the piers. A45514 and A45517S show single canes that cross the faces, with
// loose bunches of leaves and bare stone between them. Each pier in A45514 has its own share of
// them, as listed above. The other pergolas are inferred.
type P3 = [number, number, number]
function pierRoses(arm: number) {
  const { deep, span } = court.pergola
  const canes: { line: P3[]; about: [number, number]; loose: boolean }[] = []
  const r = dice(720 + arm)
  // Where a ray from the middle of a pier leaves its faces.
  const wall = (a: number) => Math.min(0.205 / Math.abs(Math.cos(a)), 0.176 / Math.abs(Math.sin(a)))
  // The piers by the western gallery stand clear in A45489: a few leaves low down and thin stems.
  const share = (masses: RoseMass[]) =>
    arm === 1
      ? masses.slice(0, 1).map((m) => ({ ...m, half: 0.7 * m.half, from: 0.25, to: 1.3, thick: 0.06 }))
      : masses
  for (const [u, v, masses] of roses(deep, span))
    for (const { toward, half, from, to, thick, thin = 0 } of !arm && u < 0
      ? facing(v)
      : share(masses)) {
      const n = Math.max(2, Math.round((half * (1 + thin)) / 13))
      for (let k = 0; k < n; k++) {
        const start = toward + half * (1.6 * r() - 0.8),
          end = toward + half * (2.2 * r() - 1.1)
        // The first one goes all the way, the others stop where they like.
        const top = k ? from + (to - from) * (0.35 + 0.65 * r()) : to
        const sway = 6.3 * r(),
          stand = 0.3 + 0.7 * r()
        const line = Array.from({ length: 13 }, (_, j): P3 => {
          const t = j / 12
          const a = (start + (end - start) * t) / 57.3 + 0.16 * Math.sin(sway + 6 * t)
          const off =
            wall(a) + 0.015 + 0.35 * thick * stand * Math.sin(3.1 * t) ** 2 + 0.05 * (1 - t) ** 6
          return [u + off * Math.cos(a), 0.06 + (top - 0.06) * t, v + off * Math.sin(a)]
        })
        canes.push({ line, about: [u, v], loose: false })
        // Side shoots stand off the pier and nod.
        for (let q = 0; q < 4; q++) {
          const [x, y, z] = line[4 + Math.floor(9 * r())]
          if (y < from || r() < 0.2) continue
          const a = Math.atan2(z - v, x - u) + 1.5 * (r() - 0.5),
            long = (0.14 + 0.26 * r()) * (0.7 + 2 * thick)
          canes.push({
            line: Array.from({ length: 5 }, (_, m): P3 => {
              const t = m / 4
              const out = 0.8 * long * t
              return [x + out * Math.cos(a), y + long * (0.9 * t - 0.75 * t * t), z + out * Math.sin(a)]
            }),
            about: [u, v],
            loose: true,
          })
        }
      }
    }
  const wood = () =>
    fuse(
      ...canes.map(({ line, loose }) => {
        const curve = new T.CatmullRomCurve3(line.map((p) => new T.Vector3(...p)))
        return new T.TubeGeometry(curve, loose ? 4 : 16, loose ? 0.0024 : 0.0055, 4)
      }),
    )
  relief('vacherot-canes-' + arm, wood, 0, 0, 0, 1, 1, 1, 0x6a5b41)
  const leaves: Parameters<typeof grow>[1] = []
  for (const { line, about, loose } of canes)
    dress(leaves, r, line, {
      round: about,
      foot: !loose,
      from: 0.4,
      // A45500 has the front piers clothed to their heads, stone showing only in gaps.
      step: loose ? 0.034 : 0.044,
      size: loose ? 1.1 : 1.3,
    })
  // They stand dark against the stone in every plate.
  grow(
    'roseTwig',
    leaves.map((leaf) => ({ ...leaf, shade: 0.18 + (leaf.shade ?? 0) })),
  )
}
// Nasturtiums heap on the beams between the rafters and hang over the sides, orange above and
// yellow lower down. A45500 shows a bunch in each of the eight gaps on the side of the court, and
// A45517S as many on the side that looks out.
function garlands() {
  const r = dice(45500)
  const warm = [0xe58f2c, 0xeba23a, 0xf0b84a, 0xe07f26, 0xecc45c]
  // How full each bunch is, from the left on the plate.
  const full = [1, 0.7, 1, 1.05, 0.65, 0.75, 0.7, 0.8]
  const lot: Seedling[] = []
  for (const s of both)
    full.forEach((k, i) => {
      const mid = (rafter(i) + rafter(i + 1)) / 2,
        many = Math.round(17 * k)
      for (let j = 0; j < many; j++) {
        const top = j % 2 === 1
        const out = (s * Math.PI) / 2 + 0.9 * (r() - 0.5)
        const size = (top ? 0.5 : 0.55 + 0.35 * r()) * (0.75 + 0.3 * k)
        lot.push({
          x: s * (top ? 0.5 + 0.12 * r() : 0.67),
          y: 3.39 + (top ? 0.12 * r() : 0.05 * r()),
          z: mid + 0.4 * (r() - 0.5) * k,
          size,
          height: size * (top ? 0.7 : 0.85),
          turn: out,
          // The upper ones stand up from the beam, the others hang.
          tilt: top
            ? new T.Vector3(-0.9 * s, 1, 0.8 * (r() - 0.5)).normalize()
            : new T.Vector3(0.1 * (r() - 0.5), 1, 0.35 * (r() - 0.5)).normalize(),
          colour: warm[Math.floor(warm.length * r())],
        })
      }
    })
  grow('flowerTrail', lot)
}
function pergola(arm: number) {
  const { at, deep, span } = court.pergola
  // The shapes below were drawn for a floor 0.1 m above their zero.
  group(0, -0.1, at, 90, () => {
    pierRoses(arm)
    const whole = () =>
      fuse(
        frame().translate(0, 0.17, 0),
        // A45514 and A45517S together make the piers 0.41 by 0.35 m at the top.
        ...[-deep, deep].flatMap((u) =>
          [-span, span].map((v) => post().scale(0.945, 1, 0.806).translate(u, 0.26, v)),
        ),
      )
    relief('vacherot-frame', whole, 0, 0, 0, 1, 1, 1, 0xffffff)
    // A45500 shows each gap on the side to the court.
    if (arm === 0) garlands()
    else nasturtiums(arm)
  })
}
// Nasturtiums have climbed over the pergolas. Their round leaves fill the gaps between the
// rafters, and trails full of orange and yellow flowers hang over the long beams. For the side to
// the avenue A45517S gives each gap: how full it is, how much of it flowers, and where trails hang
// and how far. The other sides are inferred from it, each in its own order. A45578S, A45549S.
const orange = [0xe58a26, 0xdf7420, 0xe9a53a],
  yellow = [0xe6c65a, 0xdfb648, 0xead58a]
const gaps: { full: number; flowers: number; colours: number[] }[] = [
  { full: 0.5, flowers: 0.1, colours: yellow },
  { full: 0.8, flowers: 0.35, colours: yellow },
  { full: 1.2, flowers: 0.35, colours: yellow },
  { full: 1.3, flowers: 0.8, colours: orange },
  { full: 0.8, flowers: 0.2, colours: yellow },
  { full: 1.5, flowers: 0.9, colours: orange },
  { full: 1, flowers: 0.25, colours: yellow },
  { full: 1, flowers: 0.8, colours: orange },
]
const trails: { v: number; long: number; colours: number[] }[] = [
  { v: 1.4, long: 0.4, colours: yellow },
  { v: 1.18, long: 0.75, colours: yellow },
  { v: 0.82, long: 0.65, colours: yellow },
  { v: 0.35, long: 0.6, colours: yellow },
  { v: 0.17, long: 0.85, colours: orange },
  { v: -0.68, long: 0.6, colours: orange },
  { v: -0.92, long: 0.95, colours: orange },
  { v: -1.02, long: 0.6, colours: orange },
  { v: -1.72, long: 1.05, colours: orange },
  { v: -1.84, long: 0.8, colours: orange },
]
function nasturtiums(arm: number) {
  const leaves: Parameters<typeof grow>[1] = [],
    hanging: Parameters<typeof grow>[1] = []
  for (const s of both) {
    const avenue = arm === 3 && s > 0
    const r = dice(880 + 7 * arm + s)
    // Elsewhere the same plants stand in another order.
    const flip = avenue || r() < 0.5 ? 1 : -1,
      shift = avenue ? 0 : 1 + Math.floor(6 * r())
    for (let i = 0; i < gaps.length; i++) {
      const { full, flowers, colours } = gaps[(i + shift) % gaps.length]
      // The first gap is the southern one, where a rafter stands every 0.53 m.
      const v = flip * (1.9 - 0.53 * i)
      const n = Math.max(1, Math.round(2.6 * full))
      for (let k = 0; k < n; k++)
        leaves.push({
          x: s * (0.6 + 0.16 * (r() - 0.6)),
          y: 3.4,
          z: v + 0.34 * (r() - 0.5),
          size: 0.62 + 0.24 * r(),
          height: (0.75 + 0.55 * r()) * Math.min(1.2, 0.6 + 0.5 * full),
          turn: 6.3 * r(),
          tilt: new T.Vector3(s * 0.35 * r(), 1, 0.5 * (r() - 0.5)).normalize(),
          colour: r() < flowers + 0.2 ? colours[Math.floor(3 * r())] : 0x9aa35c,
        })
      if (flowers > 0.5)
        hanging.push({
          x: s * 0.7,
          y: 3.5,
          z: v + 0.2 * (r() - 0.5),
          size: 0.75 + 0.2 * r(),
          height: 0.45 + 0.2 * r(),
          turn: (s * Math.PI) / 2 + 0.5 * (r() - 0.5),
          colour: colours[Math.floor(3 * r())],
        })
    }
    for (const { v, long, colours } of trails) {
      if (!avenue && r() < 0.35) continue
      hanging.push({
        x: s * 0.695,
        y: 3.43,
        z: flip * v + (avenue ? 0 : 0.3 * (r() - 0.5)),
        size: 0.7 + 0.35 * r(),
        height: long * (0.9 + 0.2 * r()),
        turn: (s * Math.PI) / 2 + 0.4 * (r() - 0.5),
        colour: colours[Math.floor(3 * r())],
      })
    }
  }
  grow('nasturtium', leaves)
  grow('flowerTrail', hanging)
}
// A45514 sees the carving of the near pot through a gap in the leaves. This is
// the direction of its camera from a place in the current frame.
function toView(x: number, z: number) {
  const eye = new T.Vector3(-25.79, 0, 327.48).applyMatrix4(placement().invert())
  return Math.atan2(eye.z - z, eye.x - x)
}
function pot(x: number, y: number, z: number, arm: number) {
  const turn = x * 90 + z * 37
  // A45514 looks over a wide moulded pot on the Collectionneur side. A47055S has
  // painted pots by the galleries.
  if (arm === 2) {
    const u = x - 0.1 * Math.sign(x)
    relief('vacherot-moulded', mouldedPot, u, y, z, 1, 1, 1, 0xffffff, turn)
    petuniaPot(u, z, 0.25, { y: y + 0.435, rim: y + 0.5, soil: 0.263, lush: 0.95, bare: toView(u, z) })
    return
  }
  relief('vacherot-pot', potShape, x, y, z, 1, 1, 1, 0xffffff, turn)
  // White flowers stand well above a clear rim. A45514.
  petuniaPot(x, z, 0.28, {
    y: y + 0.42,
    rim: y + 0.49,
    soil: 0.264,
    lush: 1.1,
    colours: [0xeeeae6, 0xe4dde4, 0xefedea, 0xd4cad8],
    trail: false,
  })
}
// Wall fountain in one corner, facing the centre, with its channel and pool.
function corner() {
  const at = court.fountain
  group(at, court.pool, at, 135, () => {
    // One shape and one sheet of water for each corner, to save draw calls.
    const whole = () => fuse(fountain().scale(1, 1.12, 1), basin())
    relief('vacherot-fountain', whole, 0, 0, 0, wider, 1, wider, 0xffffff)
    const pond = (line: [number, number][]) => {
      const all = [...line, ...line.map(([x, z]): [number, number] => [-x, z]).reverse()]
      return new T.ShapeGeometry(new T.Shape(all.map(([x, z]) => new T.Vector2(x, -z)))).rotateX(
        -Math.PI / 2,
      )
    }
    const bowl = () =>
      new T.CircleGeometry(0.34, 24, Math.PI, Math.PI)
        .scale(1.3, 1, 1)
        .rotateX(-Math.PI / 2)
        .translate(0, 0.395 * 1.12, 0.09)
    const rill = () =>
      pond([
        [channel + 0.02, neck],
        [channel + 0.02, mouth],
      ]).translate(0, -0.075, 0)
    water(
      'corner',
      () =>
        fuse(
          ...[
            pond([[1.0, 0.02], ...front]),
            bowl(),
            rill(),
            pond(poolEdge).translate(0, -0.1 - drop, 0),
          ].map((g) => painted(g, pondTone)),
        ),
      wider,
    )
    // A47055S: a thread falls from the lip on the left. The others are taken to run too.
    for (const i of lips) {
      const [x, z] = lip(i),
        out = 1 + 0.05 / Math.hypot(x, z)
      thread(x * out * wider, 0.435 * 1.12, z * out * wider, 0, 0.0026)
    }
    // Short blades close the turf against the kerb of the pool.
    grow(
      'sward',
      both.flatMap((s) =>
        poolEdge.slice(0, -1).flatMap(([x, z], i) =>
          [0.5].map((t) => {
            const [a, b] = poolEdge[i + 1],
              l = Math.hypot(a - x, b - z)
            const u = s * wider * (x + (a - x) * t + ((b - z) / l) * 0.13),
              v = wider * (z + (b - z) * t - ((a - x) / l) * 0.13)
            // The ground rises along the diagonal, away from the centre.
            return {
              x: u,
              y: turf(at, at) - court.pool - 0.0333 * Math.SQRT2 * v,
              z: v,
              size: 0.26,
              height: 0.5,
              turn: i * 40 + t,
            }
          }),
        ),
      ),
    )
    // Lily pads, and a tuft of fern on each shoulder.
    for (let i = 0; i < 15; i++) {
      const r = 0.105 * Math.sqrt(i + 0.3),
        a = i * 2.4
      drum(
        r * Math.sin(a) * 0.85,
        -0.099 - drop,
        3.05 + r * Math.cos(a) * 1.3,
        0.024 + 0.013 * ((i * 5) % 4),
        0.003,
        i % 3 ? 0x7d8a63 : 0x94996f,
        14,
      )
    }
    // Yellow and orange heads heaped in the bowl, with leaves over its lip.
    heap('marigold', 0, 0.18, 0.95, 0.34, {
      y: 1.55,
      tall: 0.85,
      size: 1,
      step: 0.08,
      power: 3,
      lean: 1.1,
      colours: [0xe3b53c, 0xd98a3a, 0xe8c24a, 0xdca032],
    })
    heap('potTrail', 0, 0.3, 0.9, 0.12, { y: 1.62, tall: 0.8, step: 0.12, power: 8, lean: 1.4 })
    // Young thujas on both sides and a drooping one behind. Those of the two
    // corners by the avenue stand further back, see `cedars`.
    if (placement().elements[12] > court.x) return
    const grown = (u: number, v: number, r: number, h: number) =>
      grow('plume', [
        {
          x: u,
          y: turf(at, at) - court.pool - 0.05,
          z: v,
          size: r / 1.75,
          height: h / 6,
          turn: 7 * u + v,
        },
      ])
    grown(-1.12, -0.4, 0.6, 2.75)
    grown(1.14, -0.45, 0.62, 2.7)
    grown(0.1, -0.85, 0.5, 2.5)
  })
}
export function vacherot() {
  group(court.x, 0, court.z, 0, garden)
  cedars()
  avenueBeds()
}
// Weeping cedars behind the two fountains by the avenue, taller than the
// pergola. Each was found where the sight lines of A47222, A45549S and A45578S cross.
function cedars() {
  const at = [
    [-18.2, 346, 3.1],
    [-19, 344.7, 3.7],
    [-20, 345.1, 2.1],
    [-17, 329, 3.55],
    [-18, 328.4, 3.55],
    [-19, 327.4, 3.15],
  ]
  grow(
    'spruce',
    at.map(([x, z, h]) => ({ x, y: -0.03, z, size: h / 7.4, height: h / 6, turn: 5 * x + z })),
  )
}
// Water that falls with hardly a push, from `(x,y,z)` of the frame at hand down to `floor`.
function thread(x: number, y: number, z: number, floor: number, bore: number) {
  const frame = placement(),
    from = new T.Vector3(x, y, z).applyMatrix4(frame)
  addJet({
    from,
    push: new T.Vector3(x, 0, z).transformDirection(frame).multiplyScalar(0.07),
    floor: new T.Vector3(x, floor, z).applyMatrix4(frame).y,
    bore,
    basin: stirBasins,
  })
}
// A46722S and A46721S: water runs over the rim of the lowest disc all round and falls into the
// basin as a curtain of fine threads, clearest where one looks along it.
function curtain() {
  const roll = dice(29),
    many = 88
  for (let k = 0; k < many; k++) {
    const a = ((k + 0.7 * roll()) * 2 * Math.PI) / many
    thread(0.752 * Math.sin(a), 1.1, 0.752 * Math.cos(a), -0.33, 0.0009 + 0.0011 * roll() ** 2)
  }
}
function garden() {
  const { floor, half } = court
  // Earth under the court. The esplanade is cut away here, see landscape.ts.
  box(0, floor - 0.35, 0, 2 * half + 0.3, 0.347, 2 * half + 0.3, 0x4a453b)
  const middle = () => fuse(paving(), centrepiece(), child().translate(0, 1.67, 0), ring())
  relief('vacherot-paving', middle, 0, 0, 0, 1, 1, 1, 0xffffff)
  for (let k = 0; k < 4; k++)
    group(0, 0, 0, 90 * k, () => {
      relief('vacherot-quarter', quarter, 0, 0, 0, 1, 1, 1, 0xffffff)
      grassGround('vacherot-turf', quarterLine, turf)
      turfed(
        quarterLine.map(([x, z]) => [x, z] as const),
        turf,
        { tile: 0.36, trim: true, mown: 0.62, bare: walled(k) ? bareWest : banks(k) },
      )
      planted(k)
      corner()
      // Arms run out along +z: south, west, north to the house, and east.
      const house = k === 2
      const gate = k < 2
      relief(
        'vacherot-flight' + house + gate + !k,
        () => flight(!house, gate, !k),
        0,
        0,
        0,
        1,
        1,
        1,
        0xffffff,
      )
      if (!house) pergola(k)
      // Behind the low wall the hedge runs on below its neighbours (A45500).
      if (!k) hedge(0, half + 0.22, 3.9, 0.7, 0.74, 0, 0, 'box', 0.4)
      if (k === 1)
        grow('plume', [
          // On its line in A45489, before the last pier: its boughs reach across the pergola.
          { x: 3.43, y: -0.05, z: 7.61, size: 0.66, height: 0.72, turn: 2.2 },
          { x: 6.1, y: -0.05, z: 7.6, size: 0.5, height: 0.55, turn: 2.2 },
          { x: 6.9, y: -0.05, z: 8.0, size: 0.5, height: 0.4, turn: 4.4 },
          { x: 4.7, y: -0.05, z: 7.9, size: 0.34, height: 0.24, turn: 0.9 },
        ])
      for (const s of both) {
        pot(s * 1.765, court.plinth.top, 5.96, k)
        // One feathery conifer by the gallery walk is taller than the pergola. A45489.
        // Its foot hides the cut edge of the ground round the sunken garden.
        // Plate LXXI and A47055S have the hedge there in September. Before Mulhouse it leaves room
        // for a dark cone on either side and shows the white wing to its foot (A45500).
        if (k === 0)
          hedge(s < 0 ? -6.38 : 6.23, half + 0.32, s < 0 ? 4.74 : 5.04, 0.78, 1.36, -0.24, 0, 'box', 0.4)
        else hedge(s * 5.35, half + 0.32, 6.8, 0.78, 1.36, -0.24, 0, 'box', 0.4)
      }
    })
  curtain()
  group(0, -0.338, 0, 0, () =>
    water('centre', () => new T.CircleGeometry(1.06, 64).rotateX(-Math.PI / 2)),
  )
  const outer: [number, number][] = Array.from({ length: 40 }, (_, i) => [
    2.05 * Math.sin((i * Math.PI) / 20),
    2.05 * Math.cos((i * Math.PI) / 20),
  ])
  const tiles = Array.from({ length: 26 }, (_, i) => {
    const a = (i * Math.PI) / 13,
      r = i % 2 ? 1.72 : 1.5
    return [r * Math.sin(a), r * Math.cos(a)] as [number, number]
  })
  turfed(outer, (x, z) => (Math.hypot(x, z) > 1.25 ? floor + 0.05 : floor - 0.2), {
    tile: 0.42,
    trim: true,
  })
  grow(
    'rough',
    tiles.map(([x, z], i) => ({ x, y: floor + 0.045, z, size: 0.5, height: 0.42, turn: i * 1.9 })),
  )
  // Short tufts close the turf against its edging.
  grow(
    'rough',
    Array.from({ length: 58 }, (_, i) => {
      const a = (i * Math.PI) / 29,
        r = 1.86 + 0.03 * Math.sin(i * 2.7)
      return {
        x: r * Math.sin(a),
        y: floor + 0.03,
        z: r * Math.cos(a),
        size: 0.28,
        height: 0.3,
        turn: i * 2.3,
      }
    }),
  )
  // Eight low round bushes with dark red leaves.
  grow(
    'claret',
    Array.from({ length: 32 }, (_, i) => {
      // Four plants close together, no wider than two hands (A45500, A46722S).
      const a = (Math.floor(i / 4) * Math.PI) / 4 + 0.05 * [-1, 1, 0, 0][i % 4],
        r = 1.64 + 0.075 * [0, 0, 1, -1][i % 4]
      return {
        x: r * Math.sin(a),
        y: floor + 0.05,
        z: r * Math.cos(a),
        size: 0.64 + 0.06 * (i % 4),
        height: 0.68 + 0.07 * (i % 5),
        turn: i * 2.4,
      }
    }),
  )
}
// Low basin of a broad rim over three rolls, inside a ring of grass. A46722S.
const ring = () => {
  const { floor } = court,
    top = -0.292,
    pale = speck(81, 0xdcd9d3)
  const roll = (r: number, y: number, half: number): [number, number][] =>
    Array.from({ length: 7 }, (_, i) => {
      const a = -1.45 + (2.9 * i) / 6
      return [r + 0.02 * Math.cos(a), y + half * Math.sin(a)]
    })
  const round: [number, number][] = [
    [1.262, floor],
    ...roll(1.25, floor + 0.062, 0.017),
    ...roll(1.232, floor + 0.097, 0.017),
    ...roll(1.212, top - 0.022, 0.021),
    [1.19, top],
    [1.05, top],
    [1.034, top - 0.006],
    [1.026, top - 0.022],
    [1.026, floor + 0.02],
  ]
  return fuse(
    turned(round, 96, pale),
    turned(
      [
        // A thin dark edging, then turf right up to it.
        [2.0, floor],
        [2.0, floor + 0.042],
        [1.985, floor + 0.042],
        [1.984, floor + 0.034],
        [1.2, floor + 0.055],
      ],
      72,
      (x, _y, z) => (Math.hypot(x, z) > 1.984 ? 0x4c463a : 0x5d6a39),
    ),
  )
}
function verge(x0: number, x1: number, z0: number, z1: number, y: number) {
  const line = [
    [x0, z0],
    [x1, z0],
    [x1, z1],
    [x0, z1],
  ] as const
  grassGround('verge ' + [x0, z0], line, () => y)
  const nx = Math.ceil((x1 - x0) / 0.4),
    nz = Math.ceil((z1 - z0) / 0.4)
  const tiles = Array.from({ length: nx * nz }, (_, i): [number, number] => [
    x0 + ((0.5 + (i % nx)) / nx) * (x1 - x0),
    z0 + ((0.5 + Math.floor(i / nx)) / nz) * (z1 - z0),
  ])
  blades(tiles, () => y, false, 0.8, 1.65)
  fringe(
    line,
    () => y,
    -0.03,
    false,
    (x) => x > x1 - 0.4,
  )
}
function avenueBeds() {
  // A clipped yew just north of the lamp. A45578S and A45549S.
  // The laurel hides it in A45582, so it stands close beside the lamp.
  cone(-13.1, 346.6, 0.5, 3.15, 0.03)
  // Avenue border, measured in A45549S: a strip of grass along the kerb, box
  // edging, pale geraniums with lobelia between, and behind them a clipped
  // hedge that shows its bare stems. Their ends are read from the aerial of 24 May.
  for (const [from, to] of [
    [322.9, 334.2],
    // Grass rounds off its south end (A45582, A47222).
    [338.3, 348.9],
  ]) {
    const middle = (from + to) / 2,
      long = to - from
    // Dug right up to the grass, under the box edging too.
    const soil: [number, number][] = [
      [-16.4, from - 0.07],
      [-11.9, from - 0.07],
      [-11.9, to + 0.07],
      [-16.4, to + 0.07],
    ]
    earth(soil, 0.045, 0, 0, undefined, 0.08)
    grow(
      'quickset',
      // Both end with their beds: A45517S looks past them into the pergola.
      Array.from({ length: Math.round(long * 4) }, (_, i) => {
        const r = (n: number) => (Math.sin((i + middle) * n) * 9137.31) % 1
        return {
          x: -16 + 0.05 * r(3.1),
          y: 0,
          z: from + 0.07 + 0.25 * i,
          size: 1,
          height: 1.17 + 0.045 * r(5.7),
          // Along the avenue, either way round.
          turn: Math.PI / 2 + (r(7.9) > 0 ? Math.PI : 0) + 0.12 * r(9.3),
        }
      }),
    )
    // The leafy heart of it. A47222 cannot be seen through at any height.
    hedge(-16.02, middle, 0.4, long - 0.2, 1.18)
    // Bare soil under the hedge and the shrubs behind it.
    box(-16.8, 0, court.z + (middle < court.z ? -5.4 : 5.4), 1.1, 0.045, 6, 0x3d3325)
    boxEdge([-12.1, from], [-12.1, to], 0, undefined, 0.98)
    for (const end of [from + 0.07, to - 0.07]) boxEdge([-12.3, end], [-15.43, end], 0, undefined, 0.98)
    // Tufted grass, a finger long, runs up to the kerbstones and lops over them.
    const north = middle < court.z
    verge(-12.03, -11.14, middle - 0.9 - (long + 3.5) / 2, middle - 0.9 + (long + 3.5) / 2, 0.14)
    if (!north) verge(-16, -11.6, to, to + 2, 0.06)
    verge(-16, -11.6, from - (north ? 2.55 : 0.95), from - (north ? 0.05 : 0.05), 0.06)
    // The bed before Mulhouse is far redder than its neighbour. A45578S.
    paleBed([-15.53, -12.38], [from + 0.3, to - 0.3], middle > court.z)
  }
  // Broad and small leaves mixed, heaped above the clipped hedge.
  const mixed = both
    .flatMap((s) => [3.8, 4.8, 5.7, 6.6, 7.4, 8.3].map((v) => s * v))
    .map((v, i) => ({
      x: -16.85 + 0.12 * Math.sin(i * 5.1),
      y: 0,
      z: court.z + v + 0.2 * Math.cos(i * 3.7),
      turn: i * 2.4,
      broad: i % 2,
      tall: 1.85 + 0.25 * Math.sin(i * 4.3),
    }))
  // Pale broad leaves stand clear of the hedge here and there. A45549S.
  grow(
    'broadleaf',
    mixed.filter((p) => p.broad).map((p) => ({ ...p, y: 0.75, size: 1.7, height: 1.2 * p.tall })),
  )
  grow(
    'laurel',
    mixed.filter((p) => p.broad).map((p) => ({ ...p, size: 0.6, height: (0.85 * p.tall) / 2.3 })),
  )
  grow(
    'privet',
    mixed.filter((p) => !p.broad).map((p) => ({ ...p, size: 1.15, height: p.tall / 0.98 })),
  )
}
