import * as T from 'three'
import { Shape } from 'three'
import { repeat, round, solid } from './bridgeStone.ts'
import { skin, type Limb } from './limbs.ts'
import { Finish, Mass } from './mass.ts'
import { pierTop, pitch, pontInvalides } from '../../world/pontInvalides.ts'
import { place } from './sculpture.ts'

// The Pont des Invalides of 1855. Collard's photograph PH2641 shows its stone from close by,
// A45420S how it stood in June 1925: the stone balustrade had given way to an iron one with a
// baluster every 25 cm, and the lions, the blocks over the piers and the carving had stayed.
const stone = 0xb5ad9f,
  white = 0xc6bfb1,
  worn = 0x99907f,
  joint = 0x4a443a
// The walls stand 8.6 m from the axis. The last arch runs in under the deck of the left bank.
const wall = 8.6,
  end = 62,
  north = -72.86,
  south = 51.46
const span = 32.7,
  crown = -2.1,
  spring = -5.6,
  radius = (span * span) / (8 * (crown - spring)) + (crown - spring) / 2
const piers = [-pitch, 0, pitch]
// Heights of the cornice, from the wall up to the foot of the balustrade.
const bed = -0.95,
  teeth = -0.84,
  slab = -0.62,
  foot = -0.1
// The blocks of the parapet, and the bays between them with a lion's head at each joint.
const block = 3.45
const bays = 8

const middles = [-1.5, -0.5, 0.5, 1.5].map((i) => i * pitch)

function vaults(m: Mass) {
  const face = new Shape()
  face.moveTo(-76.8, -9.5)
  for (const mid of middles) {
    if (mid - span / 2 > end) break
    face.lineTo(mid - span / 2, -9.5)
    for (let j = 0; j <= 28; j++) {
      const d = (j / 28 - 0.5) * span,
        x = Math.min(mid + d, end)
      face.lineTo(x, crown - radius + Math.sqrt(radius * radius - (x - mid) ** 2))
      if (x === end) break
    }
    if (mid + span / 2 > end) break
    face.lineTo(mid + span / 2, -9.5)
  }
  face.lineTo(end, -0.44)
  face.lineTo(-76.8, -0.44)
  m.slab(face, 0, 2 * wall, stone)
}

// Every arch stone is a block of its own, a little proud of the wall, with an open joint beside it.
// `turn` is −1 on the upstream face, which is drawn turned about.
function archStones(m: Mass, mid: number, turn: number) {
  const count = 61,
    half = Math.asin(span / 2 / radius),
    centre = crown - radius
  const at = (angle: number, r: number, z: number): T.Vector3Tuple => [
    mid + Math.sin(angle) * r,
    centre + Math.cos(angle) * r,
    z,
  ]
  const out = wall + 0.09,
    cut = 0.016 / radius
  for (let i = 0; i < count; i++) {
    const a = -half + (2 * half * i) / count,
      b = -half + (2 * half * (i + 1)) / count
    if (turn * (mid + Math.sin(turn > 0 ? b : a) * radius) > end) continue
    // The ring grows from 1.1 m at the crown to 1.3 m at the piers.
    const outer = radius + 1.1 + 0.2 * Math.abs((a + b) / 2 / half)
    const inner = radius - 0.02
    const shade = [stone, 0xbeb6a8, white, 0xaca393, 0xb9b0a1][(i * 7 + (i >> 2) * 3) % 5]
    const p = a + cut,
      q = b - cut
    m.quad(at(p, inner, out), at(q, inner, out), at(q, outer, out), at(p, outer, out), shade)
    m.quad(at(p, inner, wall), at(p, inner, out), at(p, outer, out), at(p, outer, wall), joint)
    m.quad(at(q, inner, out), at(q, inner, wall), at(q, outer, wall), at(q, outer, out), joint)
    m.quad(at(p, outer, out), at(q, outer, out), at(q, outer, wall), at(p, outer, wall), worn)
    m.quad(at(p, inner, wall), at(q, inner, wall), at(q, inner, out), at(p, inner, out), worn)
    m.quad(
      at(q, inner, wall + 0.012),
      at(b + cut, inner, wall + 0.012),
      at(b + cut, outer, wall + 0.012),
      at(q, outer, wall + 0.012),
      joint,
    )
  }
}

function pier(m: Mass, x: number) {
  const shaft = 1.8
  const profile: [number, number, number][] = [[shaft, -9.6, worn]]
  // Courses of half a metre with open joints, darker near the water.
  for (let y = -9.1; y < -6.6; y += 0.49) {
    const tint = y < -7.7 ? 0x7a7462 : y < -7.2 ? worn : stone
    profile.push(
      [shaft, y, tint],
      [shaft - 0.035, y, joint],
      [shaft - 0.035, y + 0.035, joint],
      [shaft, y + 0.035, joint],
    )
  }
  profile.push(
    [shaft, -6.52, stone],
    [shaft + 0.05, -6.5, white],
    [shaft + 0.05, -6.44, white],
    [shaft + 0.1, -6.38, white],
    [shaft + 0.18, -6.34, white],
    [shaft + 0.27, -6.32, worn],
    [shaft + 0.27, -5.94, white],
    [shaft + 0.22, -5.9, white],
    [shaft + 0.06, -5.88, white],
    [shaft + 0.05, -5.72, white],
    [shaft - 0.05, -5.68, white],
    [0, pierTop, worn],
  )
  round(m, x, wall + 0.62, profile)
}

// The cornice, `out` metres before the wall, over a stretch of it.
function cornice(m: Mass, a: number, b: number, s: number, out: number) {
  const x = (a + b) / 2,
    long = b - a,
    z = (d: number) => s * (wall + out + d / 2)
  const strip = (y: number, high: number, deep: number, tint: number) =>
    solid(m, x, y, z(deep - 0.4), long + (out ? 2 * deep : 0), high, deep + 0.4, tint)
  strip(bed, teeth - bed, 0.07, white)
  strip(teeth, slab - teeth, 0.1, worn)
  strip(slab, 0.3, 0.42, white)
  strip(slab + 0.3, 0.05, 0.47, white)
  // Blocks and balustrade stand on the last course from end to end. Over a pier it also meets
  // the course on either side, which runs on until it is under the block.
  const top = slab + 0.35,
    across = [s * (wall - 0.03), s * (wall + (out ? 0.52 : 0.27))].sort((p, q) => p - q)
  solid(m, x, top, z(0.12), long + (out ? 1.04 : 0.08), foot - top, 0.92, white, Finish.stone, [
    -Infinity,
    Infinity,
    across[0],
    across[1],
  ])
  const count = Math.round(long / 0.262)
  for (let i = 0; i < count; i++)
    solid(
      m,
      a + ((i + 0.5) * long) / count,
      teeth + 0.02,
      s * (wall + out + 0.17),
      0.155,
      slab - teeth - 0.02,
      0.17,
      white,
    )
  if (out)
    for (const e of [a, b])
      solid(m, e, teeth + 0.02, s * (wall + 0.2), 0.3, slab - teeth - 0.02, 0.5, white)
}

// A lion's head on the edge of the cornice, 40 cm across: two rings of mane, brow, muzzle and
// an open mouth. PH2641 shows no more than that.
function lionHead() {
  const limbs: Limb[] = [[[0, 0.02, 0], [0, 0.02, 0.05], 0.13, 0.11]]
  for (const [count, r, z, size, off] of [
    [15, 0.16, 0.02, 0.045, 0],
    [12, 0.115, 0.07, 0.04, 0.5],
  ])
    for (let i = 0; i < count; i++) {
      const a = ((i + off) / count) * 2 * Math.PI,
        x = Math.cos(a),
        y = Math.sin(a)
      const droop = i % 2 ? 0.012 : 0
      limbs.push([
        [x * r * 0.75, y * r * 0.8 + 0.03, z + 0.02],
        [x * (r + 0.03), y * (r + 0.05) - droop, z - 0.01],
        size * 0.75,
        size * 0.35,
      ])
    }
  for (const e of [-1, 1])
    limbs.push(
      [[e * 0.025, 0.1, 0.14], [e * 0.085, 0.085, 0.115], 0.024, 0.018],
      [[e * 0.07, 0.0, 0.1], [e * 0.05, -0.02, 0.13], 0.04, 0.03],
      [[e * 0.03, -0.035, 0.185], [e * 0.055, -0.065, 0.15], 0.032, 0.024],
      [[e * 0.115, 0.13, 0.08], [e * 0.12, 0.165, 0.08], 0.024, 0.014],
    )
  limbs.push(
    [[0, 0.09, 0.14], [0, 0.0, 0.2], 0.026, 0.026],
    [[-0.02, -0.005, 0.212], [0.02, -0.005, 0.212], 0.016, 0.016],
    [[-0.03, -0.125, 0.13], [0.03, -0.125, 0.13], 0.026, 0.026],
  )
  for (const limb of limbs)
    for (let k = 0; k < 4; k++) {
      const part = limb[k]
      if (typeof part === 'number') limb[k] = part * 1.25
      else limb[k] = part.map((v) => v * 1.25) as T.Vector3Tuple
    }
  return skin(limbs, 0.026, 0.025)
}
function parapetBlock(m: Mass, x: number, s: number, out: number) {
  const z = s * (wall + out / 2 + 0.05),
    deep = 0.72 + out
  solid(m, x, foot, z, block + 0.12, 0.16, deep + 0.12, white)
  const under = (wide: number, d: number): [number, number, number, number] => [
    x - wide / 2,
    x + wide / 2,
    z - d / 2,
    z + d / 2,
  ]
  const cap = under(block - 0.1, deep - 0.1),
    crest = under(block - 0.36, deep - 0.3)
  solid(m, x, foot + 0.16, z, block, 0.98, deep, white, Finish.stone, cap)
  // Two joints run across it, and its top is worn round.
  for (const y of [foot + 0.48, foot + 0.82])
    solid(m, x, y, z, block + 0.006, 0.014, deep + 0.006, joint)
  solid(m, x, foot + 1.14, z, block - 0.1, 0.05, deep - 0.1, white, Finish.stone, crest)
  solid(m, x, foot + 1.19, z, block - 0.36, 0.045, deep - 0.3, white)
}

// Where the iron balustrade runs, between the blocks.
const runs = [
  [-pitch * 2 + 2.95, -pitch - block / 2],
  [-pitch + block / 2, -block / 2],
  [block / 2, pitch - block / 2],
  [pitch + block / 2, south],
]
const paint = 0x8f9088

export function pontDesInvalides(m: Mass) {
  m.at(pontInvalides.x, 0, pontInvalides.z, pontInvalides.bearing, () => {
    vaults(m)
    // Its road with two tram tracks (A-144_0024) is ground, see landscape.ts.
    const long = south - north,
      middle = (south + north) / 2
    for (const s of [-1, 1]) {
      solid(m, middle, -0.24, s * 6.9525, long, 0.28, 3.235, 0x8f8a81)
      m.at(0, 0, 0, s > 0 ? 0 : 180, () => {
        for (const mid of middles) archStones(m, mid, s)
      })
      let from = north
      for (const x of piers) {
        const half = block / 2 + 0.1
        cornice(m, from, x - half, s, 0)
        cornice(m, x - half, x + half, s, 0.4)
        from = x + half
        // The flat pier the carving stands against.
        solid(m, x, pierTop - 0.2, s * (wall + 0.2), 3.3, bed - pierTop + 0.2, 0.5, stone)
        parapetBlock(m, x, s, 0.4)
      }
      cornice(m, from, south, s, 0)
      parapetBlock(m, -pitch * 2 + 1.3, s, 0)
      for (const [a, b] of runs) {
        const x = (a + b) / 2,
          z = s * (wall + 0.12)
        solid(m, x, foot, z, b - a, 0.07, 0.3, white)
        solid(m, x, foot + 0.07, z, b - a, 0.05, 0.13, paint, Finish.iron)
        const rail = (d: number): [number, number, number, number] => [a, b, z - d / 2, z + d / 2]
        solid(m, x, foot + 0.94, z, b - a, 0.045, 0.12, paint, Finish.iron, rail(0.12))
        solid(m, x, foot + 0.985, z, b - a, 0.05, 0.19, paint, Finish.iron, rail(0.13))
        solid(m, x, foot + 1.035, z, b - a, 0.025, 0.13, paint, Finish.iron)
      }
    }
    for (const x of piers) pier(m, x)
    // The Victories sit on two rounded steps of their own.
    round(m, 0, wall + 0.62, [
      [1.68, pierTop - 0.1, white],
      [1.68, pierTop + 0.2, white],
      [1.52, pierTop + 0.22, white],
      [1.46, pierTop + 0.38, white],
      [1.4, pierTop + 0.42, white],
      [0, pierTop + 0.42, white],
    ])
    // Stand-ins for Diebolt's and Vilain's Victories, seen from far off only, until both are
    // carved (bridgeCarvings). The plate shows seated figures; these are the plain ones of before.
    m.figure(0, pierTop + 0.42, wall + 0.7, 4.2, white)
  })
}

// One cast-iron baluster. Only its slimness and its distance from the next are known (A45420S);
// the swelling and the ring are the usual casting.
const profile: [number, number][] = [
  [0.036, 0.12],
  [0.02, 0.18],
  [0.024, 0.23],
  [0.036, 0.33],
  [0.02, 0.52],
  [0.031, 0.58],
  [0.018, 0.63],
  [0.028, 0.8],
  [0.022, 0.87],
  [0.035, 0.9],
  [0.035, 0.94],
]
export function repeated(material: T.Material) {
  const baluster = new Mass(),
    lion = new Mass()
  baluster.turned(0, 0, profile, 7, paint, Finish.iron)
  place(lion, lionHead(), 0x8f8778, Finish.stone)
  const bars: T.Vector3Tuple[] = [],
    heads: T.Vector3Tuple[] = []
  for (const s of [-1, 1]) {
    for (const [a, b] of runs) {
      const count = Math.round((b - a) / 0.25)
      for (let i = 0; i < count; i++)
        bars.push([a + ((i + 0.5) * (b - a)) / count, foot, s * (wall + 0.12)])
    }
    for (const mid of middles)
      for (let i = 1; i < bays; i++) {
        const x = mid + (i / bays - 0.5) * (pitch - block)
        if (x > north + 1 && x < south) heads.push([x, slab + 0.19, s * (wall + 0.42)])
      }
  }
  return [
    repeat('Balusters of the Pont des Invalides', baluster, material, bars, pontInvalides),
    repeat('Lions of the Pont des Invalides', lion, material, heads, pontInvalides),
  ]
}
