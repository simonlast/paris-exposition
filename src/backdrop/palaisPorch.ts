import { Shape } from 'three'
import {
  balusters,
  boss,
  capitalSide,
  eggs,
  face as mask,
  husks,
  laurel,
  shield,
  stamp,
} from './carved.ts'
import { Finish, type Mass } from './mass.ts'
import { lift, middle, pale, type Point, stone, sweep, underRoof } from './palaisWalls.ts'
import { far, last, near, porchBeam as beam, porchFoot as foot, row } from './palaisColumns.ts'
import { muses, place } from './sculpture.ts'

// The main entrance on the avenue. Heights and depths of the outline are from
// LiDAR. Everything below the cornice follows Guérinet's plates 49 to 51, 60
// and 69 (about 1900): the front measured on plate 49, whose scale is set by
// the height of the cornice, and the stands on plate 51.
const deck = lift(22.5),
  coping = lift(25.7),
  face = -41.4,
  stand = -37.3
// The terrace, the foot of the columns, and the underside of the beam on them.
export const terrace = 0.9
const back = -47.5,
  bay = 11.63
const bronze = 0x2c2a22,
  dim = 0x817e75,
  glass = 0x23282b

export function porch(m: Mass) {
  m.open = underRoof(-41.8, -46.5, beam, terrace, 0, 18.6)
  m.at(0, 0, middle, 0, () => {
    // In this frame z counts from the middle of the front, south positive.
    const outline = (inset: number): Point[] => {
      const half: Point[] = [
        [-53, 33.4],
        [-38.8 - inset, 33.4],
        [-38.8 - inset, 31.2],
        [stand, 31.2],
        [stand, 20],
        [-38.8 - inset, 20],
        [-38.8 - inset, 17.6],
        [face - inset, 17.6],
      ]
      return [...half, ...[...half].reverse().map(([x, z]): Point => [x, -z])]
    }
    const line = outline(0)
    const all = (i: number) => i < line.length - 1,
      closed = (i: number) => all(i) && i !== 7
    // The foot of the stands, with a heavy base and a moulded cap.
    sweep(
      m,
      line,
      [
        [0.75, -0.8],
        [0.75, terrace + 0.5],
        [0.6, terrace + 0.62],
        [0.5, terrace + 0.66],
        [0.5, terrace + 1.85],
        [0.72, terrace + 2],
        [0.76, terrace + 2.2],
        [0.55, terrace + 2.28],
        [0.5, foot - 0.12],
        [0.42, foot],
        [-2.2, foot + 0.01],
      ],
      pale,
      Finish.stone,
      closed,
    )
    // Walls stand back behind the free columns.
    sweep(
      m,
      outline(1.9),
      [
        [0.18, foot],
        [0.18, foot + 0.5],
        [0, foot + 0.7],
        [0, beam + 0.05],
      ],
      stone,
      Finish.stone,
      closed,
    )
    sweep(
      m,
      line,
      [
        [-1.5, beam + 0.5],
        [-1.5, beam],
        [0, beam],
        [0, beam + 0.24],
        [0.05, beam + 0.26],
        [0.05, beam + 0.52],
        [0.1, beam + 0.54],
        [0.1, beam + 0.72],
        [0.24, beam + 0.8],
        [0.24, beam + 0.88],
        [0, beam + 0.94],
        [0, beam + 2.12],
        [0.12, beam + 2.18],
        [0.2, beam + 2.42],
        [0.5, beam + 2.5],
        [0.5, beam + 2.86],
        [1.36, beam + 2.9],
        [1.38, beam + 3.12],
        [1.5, beam + 3.2],
        [1.6, beam + 3.38],
        [1.6, deck],
        [0.1, deck + 0.14],
      ],
      pale,
      Finish.stone,
      all,
    )
    line.forEach(([x, z], i) => {
      if (!all(i)) return
      const [u, v] = line[i + 1],
        length = Math.hypot(u - x, v - z)
      m.at((x + u) / 2, 0, (z + v) / 2, (Math.atan2(v - z, u - x) * 180) / Math.PI, () => {
        // Brackets under the cornice, each with its rolled end.
        const count = Math.max(1, Math.round(length / 1.02))
        for (let k = 0; k < count; k++) {
          const at = ((k + 0.5) / count - 0.5) * length
          m.box(at, beam + 2.55, 0.9, 0.36, 0.33, 0.86, pale)
          boss(m, at, beam + 2.62, 1.3, 0.3, 0.3, 0.12)
        }
        eggs(m, 0, beam + 2.19, 0.13, length, 0.21)
        eggs(m, 0, beam + 0.74, 0.12, length, 0.12)
      })
    })
    // The attic: a plain wall under a hand rail.
    const low = deck + 0.12,
      sill = coping - 1.75
    sweep(
      m,
      line,
      [
        [0.1, low],
        [0.1, low + 0.3],
        [-0.02, low + 0.4],
        [-0.02, sill],
        [-0.72, sill],
      ],
      stone,
      Finish.stone,
      (i) => i === 0 || i === 7 || i === 14,
    )
    sweep(
      m,
      line,
      [
        [-0.72, coping - 0.36],
        [0.04, coping - 0.36],
        [0.16, coping - 0.24],
        [0.16, coping - 0.04],
        [0.08, coping],
        [-0.72, coping],
      ],
      pale,
      Finish.stone,
      (i) => i === 0 || i === 7 || i === 14,
    )
    for (const [a, b, c, d] of [
      [-53, -38.9, -33.3, 33.3],
      [-39, stand - 0.05, 20, 31.2],
      [-39, stand - 0.05, -31.2, -20],
    ])
      m.quad(
        [a, deck + 0.1, d],
        [b, deck + 0.1, d],
        [b, deck + 0.1, c],
        [a, deck + 0.1, c],
        0xadaa9e,
        Finish.lead,
      )
    // From here on x runs along the front, north positive, and z is the depth.
    m.at(0, 0, 0, -90, () => {
      parapet(m, sill)
      portico(m)
      steps(m)
      for (const s of [-1, 1]) m.at(s * 25.6, 0, 0, 0, () => bayOfStand(m))
    })
    for (const s of [-1, 1]) stands(m, s)
    // Soot of 25 years lay on the arch and its groups, a good deal darker than the
    // front below (A47920).
    m.open = () => 0.5
    gable(m)
  })
  m.open = undefined
}

// Posts over the columns, each with a chain of husks. Between the posts of a
// pair the parapet is shut by a leaf band, elsewhere it is open.
function parapet(m: Mass, sill: number) {
  const z = face - 0.36,
    high = coping - 0.36 - sill
  const posts = [near, far, last]
  for (const s of [-1, 1]) {
    for (const x of posts) {
      m.box(s * x, sill, z, 1.15, high + 0.5, 0.86, pale)
      husks(m, s * x, coping - 0.55, face + 0.12, 2.3, 0.42)
    }
    m.box((s * (near + far)) / 2, sill, z, far - near - 1.15, high, 0.6, stone)
    laurel(m, (s * (near + far)) / 2, sill + 0.35, face - 0.05, far - near - 1.5, high - 0.6)
    m.box((s * (last + 17.6)) / 2 + s * 0.2, sill, z, 1, high, 0.6, stone)
    const width = last - far - 1.15,
      mid = (s * (far + last)) / 2
    m.box(mid, sill, z, 0.8, high, 0.62, pale)
    for (const e of [-1, 1])
      balusters(m, mid + (e * (width + 0.8)) / 4, sill, z, (width - 0.8) / 2, high)
    balusters(m, s * 2.6, sill, z, 2.3, high)
  }
  // The arms of the Republic on a round shield within a wreath.
  m.at(0, sill + 0.45, face, 0, () => {
    m.box(0, -0.45, -0.36, 2.8, high, 0.62, stone)
    shield(m, 0, 0, 0.05, 2, 2)
    for (let i = 0; i < 44; i++) {
      const a = (i / 44) * 2 * Math.PI
      for (const r of [1.16, 1.36])
        boss(
          m,
          Math.cos(a) * r,
          Math.sin(a) * r,
          0.2,
          0.17,
          0.34,
          0.16,
          pale,
          a + (r > 1.2 ? 0.7 : -0.6),
        )
    }
    const bar = (x: number, y: number, w: number, h: number) => m.box(x, y, 0.44, w, h, 0.08, pale)
    bar(-0.52, -0.42, 0.13, 0.84)
    bar(-0.3, 0.3, 0.42, 0.12)
    bar(-0.3, -0.06, 0.42, 0.11)
    bar(-0.1, 0.02, 0.12, 0.32)
    m.beam([-0.32, -0.02, 0.44], [-0.06, -0.42, 0.44], 0.13, pale, Finish.stone)
    bar(0.2, -0.42, 0.13, 0.84)
    bar(0.42, 0.3, 0.44, 0.12)
    bar(0.36, -0.04, 0.32, 0.11)
  })
}

// Pedestal below a pair of columns (plate 60): a plain block, a moulded shelf
// on two hanging blocks, a carved band, and an oval shield under a mask.
function pedestal(m: Mass, wide: number) {
  const deep = 2.9
  const tier = (y: number, high: number, grow: number, color = pale) =>
    m.box(0, terrace + y, 0, wide + grow, high, deep + grow, color)
  tier(-0.1, 0.5, 0.36)
  tier(0.4, 0.14, 0.24)
  tier(0.54, 1.32, 0, stone)
  tier(1.86, 0.12, 0.16)
  tier(1.98, 0.2, 0.44)
  tier(2.18, 0.1, 0.2)
  tier(2.28, 0.86, -0.06, stone)
  tier(3.14, 0.1, 0.12)
  tier(3.24, 0.21, 0)
}
// Small naked children among garlands, too worn at this size to tell apart:
// rolling bodies, heads and leaves in low relief.
function children(m: Mass, x: number, z: number, wide: number) {
  const y = terrace + 2.32
  const count = Math.round(wide / 0.52)
  for (let i = 0; i < count; i++) {
    const u = x + ((i + 0.5) / count - 0.5) * wide,
      s = i % 2 ? 1 : -1
    boss(m, u + s * 0.02, y + 0.62, z, 0.17, 0.2, 0.13)
    boss(m, u - s * 0.05, y + 0.4, z, 0.22, 0.34, 0.13, pale, s * 0.6)
    boss(m, u - s * 0.17, y + 0.2, z, 0.14, 0.36, 0.11, pale, s * 1.25)
    boss(m, u + s * 0.04, y + 0.15, z, 0.12, 0.32, 0.1, pale, -s * 0.9)
    boss(m, u + s * 0.17, y + 0.48, z, 0.09, 0.3, 0.08, pale, -s * 1)
    boss(m, u + s * 0.23, y + 0.27, z, 0.15, 0.13, 0.08)
    boss(m, u + s * 0.24, y + 0.68, z, 0.13, 0.1, 0.07)
  }
}

// The little stand of a marble figure, over its shield.
function plinthOfNude(m: Mass, z: number) {
  shield(m, 0, terrace + 2.35, z, 0.92, 1.4)
  mask(m, 0, terrace + 3.2, z + 0.12, 0.5)
  for (const s of [-1, 1])
    for (let i = 0; i < 9; i++) {
      const t = i / 8
      boss(m, s * (0.36 + 0.3 * Math.sin(t * 2.6)), terrace + 3.15 - t * 1.35, z, 0.16, 0.2, 0.14)
    }
  m.box(0, terrace + 3.2, z - 0.32, 0.95, 0.34, 0.8, pale)
  m.box(0, terrace + 3.54, z - 0.32, 0.76, 0.62, 0.7, stone)
  m.box(0, terrace + 4.16, z - 0.32, 0.92, 0.12, 0.84, pale)
  for (let i = 0; i < 6; i++)
    for (const y of [3.62, 3.88]) m.box((i - 2.5) * 0.11, terrace + y, z + 0.05, 0.055, 0.2, 0.05, pale)
}

function portico(m: Mass) {
  for (const s of [-1, 1]) {
    m.at((s * (near + far)) / 2, 0, row, 0, () => {
      pedestal(m, 5.8)
      for (const e of [-1, 1]) {
        children(m, e * 1.75, 1.42, 1.9)
        m.box(e * 1.45, terrace + 1.55, 1.5, 0.62, 0.36, 0.3, pale)
        husks(m, e * 1.45, terrace + 1.55, 1.46, 0.7, 0.26)
      }
      plinthOfNude(m, 1.44)
    })
    m.at(s * 16.3, 0, row, 0, () => {
      pedestal(m, 3.2)
      children(m, -s * 0.75, 1.42, 1.5)
      m.at(s * 1.17, 0, 0, 0, () => plinthOfNude(m, 1.44))
    })
    // The inner side of the stand closes the porch.
    m.box(s * 18.1, 0, (back + face) / 2 - 0.9, 1, beam + 0.4, -(back - face) + 0.6, stone)
    m.box(s * 17.7, 0, (back + face) / 2 - 0.9, 0.5, foot, -(back - face) + 0.6, pale)
  }
  // Ceiling, with deep beams from each column to the wall behind.
  const top = beam + 0.45,
    mid = (back + face) / 2 - 0.4
  m.box(0, top, mid, 37, 0.2, -(back - face), dim)
  for (const s of [-1, 1])
    for (const x of [near, far, last]) m.box(s * x, beam, mid - 0.4, 1.4, 0.5, 5, stone)
  for (const x of [-bay, 0, bay])
    for (const k of [-1, 0, 1])
      for (const j of [-1, 1]) {
        const px = x + k * 2.3,
          pz = mid - 0.4 + j * 1.1
        for (const e of [-1, 1]) {
          m.box(px + e * 1.08, top - 0.18, pz, 0.14, 0.18, 2.1, stone)
          m.box(px, top - 0.18, pz + e * 0.98, 2.1, 0.18, 0.14, stone)
        }
      }
  m.at(0, 0, back, 0, () => {
    m.box(0, terrace - 0.1, -0.5, 37, beam - terrace + 0.6, 1, stone)
    for (const x of [-bay, 0, bay]) m.at(x, 0, 0, 0, () => stamp(m, 'door', door))
    // Flat fluted columns answer those in front, over the same foot.
    for (const s of [-1, 1])
      for (const x of [near, far, last]) {
        m.at(s * x, 0, 0, 0, () => stamp(m, 'flat', flat))
      }
    for (const s of [-1, 1]) {
      const x = (s * (near + far)) / 2
      m.box(x, foot + 1, 0.05, 0.95, 14, 0.12, pale)
      for (let y = foot + 1.5; y < 18.4; y += 0.62) {
        for (const e of [-1, 1]) boss(m, x + e * 0.17, y, 0.1, 0.2, 0.5, 0.1, stone, -e * 0.8)
        boss(m, x, y + 0.28, 0.1, 0.18, 0.24, 0.12, stone)
      }
    }
    // Beam along the head of the wall.
    m.box(0, 19.2, 0.12, 36, 0.3, 0.3, pale)
    m.box(0, 19.5, 0.08, 36, 0.8, 0.2, stone)
    m.box(0, 20.3, 0.22, 36, 0.36, 0.5, pale)
    eggs(m, 0, 20.1, 0.18, 35, 0.2)
  })
}

function flat(m: Mass) {
  m.box(0, terrace, 0.24, 1.9, foot - terrace, 0.55, pale)
  m.box(0, foot, 0.2, 1.72, 0.5, 0.42, pale)
  const top = 17.9
  m.box(0, foot + 0.5, 0.1, 1.42, top - foot - 0.5, 0.22, stone)
  for (let i = 0; i < 7; i++) m.box((i - 3) * 0.2, foot + 0.8, 0.24, 0.085, top - foot - 1.1, 0.09, pale)
  m.at(0, top - 0.1, 0, 0, () => capitalSide(m, 0.12, 6), 0.78)
  m.box(0, top + 0.96, 0.16, 2.1, 0.24, 0.5, pale)
}

// One of the three doors: bronze leaves in a stone frame set with rosettes, a
// crest between children, a ledge with a small balustrade, and the arched
// light filled with bronze scrolls (plates 49, 51 and 60).
function door(m: Mass) {
  const y = terrace,
    wide = 3.65,
    high = 6.7
  // Frame in three steps.
  const ring = (w: number, h: number, t: number, out: number, color = pale) => {
    for (const s of [-1, 1]) m.box((s * (w + t)) / 2, y, out / 2, t, h + t, out, color)
    m.box(0, y + h, out / 2, w, t, out, color)
  }
  ring(wide, high, 0.24, 0.5)
  ring(wide + 0.48, high + 0.24, 0.42, 0.34, stone)
  ring(wide + 1.32, high + 0.66, 0.14, 0.44)
  for (let k = 0; k < 13; k++)
    for (const s of [-1, 1]) {
      const at = y + 0.3 + k * 0.54
      boss(m, s * (wide / 2 + 0.45), at, 0.34, 0.27, 0.27, 0.1)
      boss(m, s * (wide / 2 + 0.45), at + 0.27, 0.34, 0.1, 0.16, 0.05)
    }
  for (let k = -4; k <= 4; k++) boss(m, k * 0.46, y + high + 0.45, 0.34, 0.27, 0.27, 0.1)
  // The leaves, in six panels each, with a fixed grille over them.
  m.box(0, y, 0.02, wide, high, 0.06, bronze, Finish.lead)
  for (const s of [-1, 1]) {
    for (const [at, tall] of [
      [0.15, 1.15],
      [1.45, 2.3],
      [3.9, 0.9],
    ]) {
      const x = s * 0.9
      for (const e of [-1, 1]) {
        m.box(x + e * 0.72, y + at, 0.1, 0.09, tall, 0.12, 0x423d30, Finish.lead)
        m.box(x, y + at + (e > 0 ? tall - 0.09 : 0), 0.1, 1.5, 0.09, 0.12, 0x423d30, Finish.lead)
      }
      boss(m, x, y + at + tall / 2, 0.05, 0.6, tall * 0.55, 0.12, 0x4a4434)
      for (const e of [-1, 1])
        for (const f of [-1, 1])
          boss(
            m,
            x + e * 0.45,
            y + at + tall / 2 + f * tall * 0.3,
            0.05,
            0.2,
            0.3,
            0.07,
            0x4a4434,
            e * f * 0.8,
          )
    }
  }
  m.box(0, y, 0.12, 0.16, 4.95, 0.14, 0x4a4434, Finish.lead)
  m.box(0, y + 4.95, 0.12, wide, 0.22, 0.2, 0x4a4434, Finish.lead)
  for (let i = 0; i < 11; i++)
    m.box((i - 5) * 0.32, y + 5.17, 0.08, 0.05, 1.5, 0.05, 0x4a4434, Finish.lead)
  // Crest: a shield between two children, and leaves running out.
  const crest = y + high + 0.85
  shield(m, 0, crest + 0.62, 0.14, 0.85, 1.05)
  mask(m, 0, crest + 1.2, 0.2, 0.34)
  for (const s of [-1, 1]) {
    boss(m, s * 0.86, crest + 0.86, 0.1, 0.25, 0.3, 0.2)
    boss(m, s * 0.98, crest + 0.52, 0.1, 0.36, 0.55, 0.2, pale, s * 0.5)
    boss(m, s * 1.3, crest + 0.26, 0.1, 0.24, 0.62, 0.18, pale, s * 1.35)
    boss(m, s * 0.74, crest + 0.55, 0.1, 0.12, 0.42, 0.14, pale, s * 1.1)
    for (let k = 0; k < 4; k++)
      boss(
        m,
        s * (1.55 + k * 0.19),
        crest + 0.55 - 0.1 * (k % 2),
        0.08,
        0.24,
        0.3,
        0.13,
        pale,
        s * (k % 2 ? 1 : -0.6),
      )
    // Scrolled brackets carry the ledge.
    m.box(s * 2.5, crest + 0.1, 0.32, 0.42, 1.1, 0.6, pale)
    boss(m, s * 2.5, crest + 0.95, 0.6, 0.42, 0.5, 0.16)
    husks(m, s * 2.5, crest + 0.65, 0.62, 0.7, 0.22)
  }
  const ledge = y + 8.7
  m.box(0, ledge, 0.45, 5.9, 0.16, 0.9, pale)
  m.box(0, ledge + 0.16, 0.52, 6.2, 0.3, 1.04, pale)
  eggs(m, 0, ledge - 0.14, 0.35, 5.4, 0.16)
  const rail = ledge + 0.46
  for (const s of [-1, 1]) {
    m.box(s * 2.42, rail, 0.62, 0.86, 1.02, 0.7, pale)
    mask(m, s * 2.42, rail + 0.55, 0.97, 0.4)
  }
  m.box(0, rail, 0.62, 4, 0.14, 0.4, pale)
  balusters(m, 0, rail + 0.14, 0.62, 3.9, 0.66)
  m.box(0, rail + 0.8, 0.62, 4, 0.18, 0.46, pale)
  // The light.
  const half = 2.76,
    spring = 11.75
  const arch = (r: number, low = rail) => {
    const s = new Shape()
    s.moveTo(-r, low)
    s.lineTo(r, low)
    s.lineTo(r, spring)
    s.absarc(0, spring, r, 0, Math.PI, false)
    s.closePath()
    return s
  }
  const band = (a: number, b: number, z: number, d: number, color: number, f = Finish.stone) => {
    const s = arch(a)
    s.holes.push(arch(b, rail + 0.001))
    m.slab(s, z, d, color, f, 20)
  }
  m.slab(arch(half), 0.02, 0.04, glass, Finish.lead, 20)
  band(half + 0.42, half + 0.16, 0.16, 0.34, pale)
  band(half + 0.17, half, 0.1, 0.22, stone)
  const metal = 0x3a362b
  band(1.62, 1.5, 0.1, 0.1, metal, Finish.lead)
  band(half, half - 0.1, 0.1, 0.1, metal, Finish.lead)
  band(0.85, 0.78, 0.1, 0.08, metal, Finish.lead)
  for (let i = 0; i <= 10; i++) {
    const a = (i / 10) * Math.PI,
      c = Math.cos(a),
      s = Math.sin(a)
    m.beam(
      [c * 0.85, spring + s * 0.85, 0.1],
      [c * 1.5, spring + s * 1.5, 0.1],
      0.05,
      metal,
      Finish.lead,
    )
    if (i === 10) break
    // Running scrolls and leaves between the two rings.
    const b = a + Math.PI / 20
    for (const [r, w, h, t] of [
      [2.14, 0.5, 0.5, 0],
      [2.45, 0.16, 0.42, 1],
      [1.86, 0.16, 0.42, -1],
    ])
      boss(m, Math.cos(b) * r, spring + Math.sin(b) * r, 0.06, w, h, 0.09, 0x4d4736, b - Math.PI / 2 + t)
  }
  m.box(0, spring + half - 0.1, 0.3, 0.62, 0.72, 0.5, pale)
  boss(m, 0, spring + half + 0.28, 0.55, 0.46, 0.6, 0.14)
  // A sunk field round the arch, and a frieze of scrolls over it.
  m.box(0, 15.1, 0.12, 6.6, 0.16, 0.26, pale)
  m.box(0, 16.2, 0.12, 6.6, 0.16, 0.26, pale)
  for (const s of [-1, 1]) m.box(s * 3.36, rail, 0.08, 0.14, 15.1 - rail, 0.18, pale)
  for (let i = 0; i < 9; i++) {
    const x = (i - 4) * 0.72
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * 2 * Math.PI
      boss(m, x + Math.cos(a) * 0.2, 15.73 + Math.sin(a) * 0.2, 0.02, 0.12, 0.2, 0.09, pale, a)
    }
    boss(m, x, 15.73, 0.02, 0.17, 0.17, 0.12)
    boss(m, x + 0.36, 15.73, 0.02, 0.1, 0.52, 0.09, pale, i % 2 ? 0.5 : -0.5)
  }
}

// Between its two flat columns the stand has a tall framed window, a small
// door under a curved gable, and the ledge of a stone group (plate 51).
function bayOfStand(m: Mass) {
  m.at(0, 0, stand, 0, () => {
    for (const s of [-1, 1]) {
      const x = s * 3.95
      m.box(x, foot, 0.22, 1.95, 0.24, 0.44, pale)
      m.box(x, foot + 0.24, 0.17, 1.8, 0.5, 0.34, pale)
      m.box(x, foot + 0.74, 0.1, 1.6, beam - foot - 2, 0.24, pale)
      m.at(x, beam - 1.4, 0.05, 0, () => {
        m.at(0, 0, 0, 0, () => capitalSide(m, 0.14, 6), 0.84)
        m.box(0, 1.14, 0.14, 2.4, 0.26, 0.5, pale)
      })
    }
    // Window.
    const sill = 9.2,
      head = 15.2
    m.box(0, sill, 0, 2.1, head - sill, 0.05, glass, Finish.window)
    const frame = (w: number, low: number, up: number, t: number, out: number, color = pale) => {
      for (const s of [-1, 1]) m.box((s * (w + t)) / 2, low, out / 2, t, up - low + t, out, color)
      m.box(0, up, out / 2, w, t, out, color)
    }
    frame(2.1, sill, head, 0.16, 0.34)
    frame(2.42, sill, head + 0.16, 0.3, 0.2, stone)
    frame(3.02, sill, head + 0.46, 0.12, 0.3)
    for (const s of [-1, 1]) {
      m.box(s * 1.98, foot + 2.4, 0.06, 0.62, 11.2, 0.12, pale)
      for (let y = foot + 2.8; y < 15.9; y += 0.5) {
        boss(m, s * 1.98, y, 0.12, 0.3, 0.3, 0.1)
        boss(m, s * 1.98, y + 0.25, 0.12, 0.12, 0.2, 0.07)
      }
      m.box(s * 1.35, head + 0.85, 0.24, 0.42, 1.15, 0.46, pale)
      husks(m, s * 1.35, head + 1.75, 0.46, 0.9, 0.26)
    }
    m.box(0, head + 0.62, 0.1, 4.2, 0.16, 0.3, pale)
    m.box(0, 17.2, 0.28, 4.5, 0.14, 0.56, pale)
    m.box(0, 17.34, 0.34, 4.8, 0.2, 0.7, pale)
    // The shield above it, among straps and leaves.
    m.at(0, 19.05, 0, 0, () => {
      shield(m, 0, 0, 0.04, 1.15, 1.75)
      mask(m, 0, 1.12, 0.16, 0.5)
      for (const s of [-1, 1]) {
        for (const [x, y, w, h, a] of [
          [0.92, 0.72, 0.34, 0.6, 0.6],
          [1.02, 0.25, 0.26, 0.6, 0],
          [0.94, -0.3, 0.3, 0.62, -0.4],
          [0.6, -0.86, 0.3, 0.62, -1],
          [0.5, 0.98, 0.3, 0.5, 1.1],
        ])
          boss(m, s * x, y, 0.04, w, h, 0.2, pale, s * a)
        husks(m, s * 1.32, 0.95, 0.05, 1.6, 0.26)
      }
      husks(m, 0, -1.02, 0.12, 0.6, 0.26)
    })
    // The small door.
    const y = terrace
    m.box(0, y, 0.52, 1.65, 2.45, 0.06, 0x33302a, Finish.lead)
    for (const s of [-1, 1]) {
      for (const h of [0.2, 1.3]) boss(m, s * 0.4, y + h + 0.45, 0.54, 0.5, 0.8, 0.05, 0x48443a)
      m.box(s * 0.97, y - 0.1, 0.66, 0.3, 2.7, 0.4, pale)
      m.box(s * 1.5, y - 0.1, 0.72, 0.7, 2.5, 0.52, pale)
      husks(m, s * 1.5, y + 2.2, 0.98, 1.1, 0.26)
      m.box(s * 1.5, y + 2.4, 0.8, 0.9, 0.44, 0.7, pale)
      laurel(m, s * 2.95, y + 2.5, 0.52, 1.7, 0.4)
    }
    m.box(0, y + 2.45, 0.7, 1.95, 0.3, 0.5, pale)
    m.box(0, y + 2.84, 0.85, 4, 0.22, 0.95, pale)
    const bow = new Shape()
    bow.absarc(0, y + 2.1, 1.95, 0.42, Math.PI - 0.42, false)
    bow.absarc(0, y + 2.1, 1.62, Math.PI - 0.5, 0.5, true)
    bow.closePath()
    m.slab(bow, 0.85, 0.75, pale, Finish.stone, 16)
    const field = new Shape()
    field.absarc(0, y + 2.1, 1.7, 0.45, Math.PI - 0.45, false)
    field.closePath()
    m.slab(field, 0.55, 0.5, stone, Finish.stone, 16)
    m.box(0, y + 2.4, 1.05, 0.62, 1.75, 0.5, pale)
    boss(m, 0, y + 2.75, 1.3, 0.5, 0.7, 0.14)
    // The ledge the group sits on.
    m.box(0, foot + 0.2, 0.75, 4.3, 0.5, 1.5, stone)
    m.box(0, foot + 0.7, 0.8, 4.6, 0.22, 1.7, pale)
    for (const s of [-1, 1]) m.box(s * 1.95, foot + 0.92, 0.85, 0.7, 0.62, 1.4, pale)
    m.box(0, foot + 0.92, 0.75, 3.2, 0.42, 1.4, stone)
  })
}

// Six steps along the whole porch, ended by two long blocks. In front of each
// stand a carriage way climbs from the forecourt to the terrace.
function steps(m: Mass) {
  const edge = -32.5,
    paving = 0xb1ada2
  m.box(0, -0.6, (edge + back) / 2, 40, terrace + 0.6, edge - back, paving)
  for (let i = 1; i < 6; i++)
    m.box(0, -0.6, edge + 0.3 + (i - 1) * 0.58, 34.4, terrace + 0.6 - i * 0.15, 0.6, paving)
  for (const s of [-1, 1]) {
    m.box(s * 18.6, -0.6, -31.4, 2.8, 2.05, 4.6, stone)
    m.box(s * 18.6, 1.45, -31.4, 3.05, 0.26, 4.85, pale)
    // The way up, and its sloping kerb wall.
    const a = s * 20,
      b = s * 37,
      p = s > 0 ? ([a, b] as const) : ([b, a] as const)
    const up = (x: number) => (x === a ? terrace : 0.02)
    m.quad(
      [p[0], up(p[0]), edge],
      [p[1], up(p[1]), edge],
      [p[1], up(p[1]), stand - 0.8],
      [p[0], up(p[0]), stand - 0.8],
      0xadaa9e,
    )
    for (const [z, grow] of [
      [edge + 0.24, 1],
      [edge - 0.24, -1],
    ]) {
      const q = grow > 0 ? p : ([p[1], p[0]] as const)
      m.quad(
        [q[0], -0.6, z],
        [q[1], -0.6, z],
        [q[1], up(q[1]) + 0.28, z],
        [q[0], up(q[0]) + 0.28, z],
        stone,
      )
    }
    m.quad(
      [p[0], up(p[0]) + 0.28, edge + 0.24],
      [p[1], up(p[1]) + 0.28, edge + 0.24],
      [p[1], up(p[1]) + 0.28, edge - 0.24],
      [p[0], up(p[0]) + 0.28, edge - 0.24],
      pale,
    )
  }
}

// Each stand steps up twice to a group cut in stone. Small urns flank it.
function stands(m: Mass, s: number) {
  const z = s * 25.35,
    y = lift(24.8)
  m.box(-40.4, deck, z, 6, y - deck, 10.6, stone)
  m.box(-40.4, y, z, 6.2, 0.35, 8.3, pale)
  m.box(-40.3, y + 0.35, z, 5.8, lift(28.4) - y - 0.35, 6.8, stone)
  m.box(-40.3, lift(28.4), z, 6.9, 0.45, 7.5, pale)
  m.at(-40.3, lift(28.4) + 0.45, z, -90, () => place(m, muses(), 0x7d7a70, Finish.stone))
  // An oval shield on the front, its cornice bowed over it, and leaf bands on
  // the slopes at either side (plate 51).
  m.at(-37.3, 0, z, -90, () => {
    const bow = new Shape()
    bow.absarc(0, y + 1.95, 2, 0, Math.PI, false)
    bow.absarc(0, y + 1.95, 1.68, Math.PI, 0, true)
    bow.closePath()
    m.slab(bow, 0, 0.7, pale, Finish.stone, 18)
    shield(m, 0, y + 1.45, 0.02, 2.2, 3.4, true)
    mask(m, 0, y + 3.35, 0.2, 0.8)
    for (const s of [-1, 1]) {
      for (let k = 0; k < 9; k++) {
        const a = 1.3 - k * 0.34
        boss(
          m,
          s * Math.cos(a) * 1.5,
          y + 1.5 + Math.sin(a) * 2,
          0.02,
          0.3,
          0.5,
          0.2,
          pale,
          s * (a - 0.4),
        )
      }
      m.box(s * 2.5, y - 0.3, 0.05, 0.6, 0.8, 0.6, pale)
      boss(m, s * 2.2, y + 0.2, 0.3, 0.5, 0.6, 0.2)
      husks(m, s * 2.5, y + 0.1, 0.36, 1.2, 0.32)
      laurel(m, s * 4, deck + 0.75, 0, 1.6, 0.42)
    }
    husks(m, 0, y - 0.35, 0.15, 0.9, 0.36)
  })
  // Single figures stand at either side on square blocks.
  for (const e of [-1, 1]) {
    m.box(-39.2, deck, z + e * 5.9, 2.1, 1.9, 2.1, stone)
    m.box(-39.2, deck + 1.9, z + e * 5.9, 2.4, 0.42, 2.4, pale)
    m.at(-39.2, deck + 2.32, z + e * 5.9, -90, () => m.figure(e, 0, 0, 4.6, 0xadaa9e))
  }
  // The low zinc roofs that run back from the stand to the glass.
  m.box(-47.4, deck, z, 7.6, 1.2, 5.6, stone)
  m.roof(-47.4, deck + 1.2, z, 8.2, 1.4, 6.2, 0, 0x6b6c66, Finish.lead)
  // The back of the block, over the roofs behind it.
  m.box(-52.85, 18, s * 27.6, 0.3, deck + 0.35 - 18, 11.9, stone)
  m.box(-52.85, 22.4, s * 34, 0.42, coping + 0.12 - 22.4, 2.3, stone)
}

// A great arched gable ends the short glass vault towards the avenue.
function gable(m: Mass) {
  const rise = (k: number, r: number): [number, number] => {
    const t = (k / 20) * Math.PI,
      bulge = Math.abs(Math.cos(t)) ** 0.86
    return [Math.sign(Math.cos(t)) * r * bulge, lift(23.5) + (r - 7.1) * Math.sin(t) ** 0.94]
  }
  // A bow of stone between two arcs, open below.
  const bow = (out: number, within: number) => {
    const s = new Shape()
    for (let k = 0; k <= 20; k++) {
      const [x, y] = rise(k, out)
      if (k) s.lineTo(x, y)
      else s.moveTo(x, y)
    }
    for (let k = 20; k >= 0; k--) {
      const [x, y] = rise(k, within)
      s.lineTo(x, y)
    }
    s.closePath()
    return s
  }
  m.at(-52.4, 0, 0, -90, () => {
    m.slab(bow(22.3, 20.2), -0.4, 2.2, stone)
    m.slab(bow(20.3, 18.3), -0.7, 1.4, pale)
    // Ribs tie the two arches together over an open lattice, and the screen
    // below is divided by tall bars (plate 49).
    for (let k = 1; k < 30; k++) {
      const t = (k / 30) * 20,
        [x, y] = rise(t, 18.9),
        [u, v] = rise(t, 20.6)
      m.beam([x, y, 0.35], [u, v, 0.35], 0.34, pale, Finish.stone)
      boss(m, x, y + 0.1, 0.6, 0.4, 0.4, 0.2)
    }
    m.slab(bow(18.4, 17.7), -0.3, 1, stone)
    for (let x = -16; x <= 16; x += 1) {
      const y = lift(23.5) + 10.7 * Math.sqrt(Math.max(0, 1 - (x / 17.9) ** 2)),
        main = x % 4 === 0
      if (y > deck + 0.4)
        m.box(x, deck, main ? -0.1 : -0.3, main ? 0.5 : 0.1, y - deck, main ? 0.5 : 0.12, stone)
    }
    m.box(0, lift(26.6), -0.15, 34, 0.4, 0.45, stone)
    // Shield, garlands and lion's head on the crown of the arch. The two
    // seated figures beside it are still to be carved.
    const crown = rise(10, 22.3)[1]
    m.at(0, crown, 1, 0, () => {
      m.box(0, -1.6, -0.8, 7.6, 1.9, 1.6, stone)
      m.box(0, 0.2, -0.7, 2.6, 5.2, 1.2, stone)
      shield(m, 0, 2.5, -0.1, 2.7, 4.2)
      mask(m, 0, -0.9, 0.3, 1.9)
      m.box(0, 5.3, -0.5, 3.3, 0.5, 1.5, pale)
      mask(m, 0, 5.9, -0.2, 1.7)
      for (const e of [-1, 1]) {
        husks(m, e * 1.75, 4.9, 0.1, 4.6, 0.9)
        boss(m, e * 1.5, 5.2, 0, 1, 1.3, 0.5, pale, e * -0.6)
      }
    })
  })
}
