import { banks } from '../model.ts'
import { lcg } from './haze.ts'

// Provisional street plan outside the grounds. Block sizes, heights and
// orientation follow the general grain of the 7th and 8th arrondissements.
// Individual houses are not records of particular addresses.
export type House = {
  x: number
  z: number
  angle: number
  w: number
  d: number
  eaves: number
  streets: number
  seed: number
}
export type Pad = { x: number; z: number; angle: number; w: number; d: number; park?: boolean }
export type Clear = { x: number; z: number; w: number; d: number }
const shore = (x: number, z: number) => (z - banks(x)) / Math.sqrt(1.01)

// Open ground, parks and the monuments drawn on their own.
export const clearings: Clear[] = [
  { x: 0, z: 350, w: 332, d: 640 }, // Esplanade
  { x: 0, z: 835, w: 330, d: 470 }, // Hôtel des Invalides and its moat
  { x: 0, z: 1240, w: 60, d: 420 }, // Avenue de Breteuil
  { x: 206, z: -235, w: 877, d: 440 }, // Champs-Élysées gardens
  { x: 590, z: -190, w: 380, d: 470 }, // Place de la Concorde
  { x: 1130, z: -150, w: 780, d: 400 }, // Tuileries
  { x: 646, z: -445, w: 260, d: 90 }, // The two palaces on the square
  { x: 645, z: -640, w: 46, d: 320 }, // Rue Royale
  { x: 383, z: 224, w: 190, d: 130 }, // Palais Bourbon
  { x: 270, z: 212, w: 130, d: 95 }, // Foreign ministry
  { x: 464, z: 545, w: 110, d: 130 }, // Sainte-Clotilde
  { x: -1351, z: 683, w: 260, d: 260 }, // Eiffel Tower
  { x: -1250, z: 850, w: 330, d: 330 }, // Champ de Mars
]
export function clear(x: number, z: number, pad = 0) {
  const s = shore(x, z)
  // The river, its quays and the double row of trees above them.
  if (Math.abs(s) < (x > 400 ? 190 : 152) - pad && x > -1080) return true
  if (x <= -1080 && s < 152 && s > -152 - (-1080 - x) * 0.2) return true
  return clearings.some((c) => Math.abs(x - c.x) < c.w / 2 + pad && Math.abs(z - c.z) < c.d / 2 + pad)
}

type District = {
  angle: number
  block: [number, number]
  street: number
  inside: (x: number, z: number) => boolean
}
const south = (x: number, z: number) => shore(x, z) > 0
const quay = 5.71
const districts: District[] = [
  // The two long fronts facing the esplanade.
  {
    angle: 0,
    block: [58, 104],
    street: 12,
    inside: (x, z) => south(x, z) && Math.abs(x) > 164 && Math.abs(x) < 240 && z < 640,
  },
  { angle: quay, block: [92, 66], street: 13, inside: (x, z) => south(x, z) && x < -240 && z < 560 },
  {
    angle: quay + 32,
    block: [104, 72],
    street: 13,
    inside: (x, z) => south(x, z) && x < -190 && z >= 560,
  },
  { angle: quay, block: [104, 74], street: 12, inside: (x, z) => south(x, z) && x > 240 && z < 640 },
  { angle: -21, block: [112, 82], street: 12, inside: (x, z) => south(x, z) && x > 190 && z >= 640 },
  { angle: 0, block: [96, 78], street: 14, inside: (x, z) => south(x, z) && Math.abs(x) <= 190 },
  { angle: quay, block: [98, 62], street: 14, inside: (x, z) => !south(x, z) && x < -585 },
  { angle: quay, block: [98, 62], street: 14, inside: (x, z) => !south(x, z) && x >= -585 && z > -455 },
  {
    angle: 0,
    block: [102, 64],
    street: 13,
    inside: (x, z) => !south(x, z) && x >= -585 && z <= -455 && z > -760,
  },
  { angle: 27, block: [108, 76], street: 14, inside: (x, z) => !south(x, z) && x >= -585 && z <= -760 },
]
export const cityRadius = 1480

export function cityPlan() {
  const random = lcg(1889)
  const houses: House[] = [],
    pads: Pad[] = []
  for (const { angle, block, street, inside } of districts) {
    const t = (-angle * Math.PI) / 180
    const c = Math.cos(t),
      s = Math.sin(t)
    const [bw, bd] = block
    // Rows start flush with the front that faces the grounds.
    const pw = bw + street,
      pd = bd + street
    const n = Math.ceil((cityRadius * 1.3) / Math.min(pw, pd))
    for (let j = -n; j <= n; j++)
      for (let i = -n; i <= n; i++) {
        // Stagger alternate rows so few streets run straight to the horizon.
        const lx = (i + (j % 2 ? 0.31 : 0)) * pw,
          lz = (j + 0.5) * pd + (angle === quay ? 20 : 0)
        const cx = lx * c + lz * s,
          cz = -lx * s + lz * c
        if (Math.hypot(cx, cz) > cityRadius) continue
        const at = (u: number, v: number) => [cx + u * c + v * s, cz - u * s + v * c] as const
        const open = (u: number, v: number) => {
          const [x, z] = at(u, v)
          return inside(x, z) && !clear(x, z, 2)
        }
        // Trim a block that meets a boundary rather than leave a ragged gap.
        const span = (axis: 0 | 1, size: number) => {
          let lo = size / 2,
            hi = -size / 2
          const other = axis ? bw : bd
          for (let k = -size / 2; k <= size / 2; k += 4) {
            const good = [-0.5, -0.25, 0, 0.25, 0.5].filter((f) =>
              axis ? open(f * other, k) : open(k, f * other),
            )
            if (good.length > 2) {
              lo = Math.min(lo, k)
              hi = Math.max(hi, k)
            }
          }
          return [lo, hi]
        }
        let [x0, x1] = span(0, bw),
          [z0, z1] = span(1, bd)
        if (x1 - x0 < 22 || z1 - z0 < 13) continue
        if (
          ![
            [x0, z0],
            [x1, z0],
            [x0, z1],
            [x1, z1],
          ].every(([u, v]) => open(u * 0.98, v * 0.98))
        ) {
          // Pull the corners in along the shorter side once before giving up.
          z0 *= 0.72
          z1 *= 0.72
          x0 *= 0.86
          x1 *= 0.86
          if (
            ![
              [x0, z0],
              [x1, z0],
              [x0, z1],
              [x1, z1],
            ].every(([u, v]) => open(u, v))
          )
            continue
        }
        const w = x1 - x0,
          d = z1 - z0
        const mid = at((x0 + x1) / 2, (z0 + z1) / 2)
        pads.push({ x: mid[0], z: mid[1], angle: t, w: w + street, d: d + street })
        const base = 17.6 + 3.4 * random()
        const row = (
          u: number,
          v: number,
          turn: number,
          length: number,
          depth: number,
          ends: boolean,
          both: boolean,
        ) => {
          let a = -length / 2
          while (a < length / 2 - 1) {
            let bays = 4 + Math.floor(random() * 4)
            const bay = 2.75 + 0.5 * random()
            let width = bays * bay
            const left = length / 2 - a
            if (left - width < 11) {
              width = left
              bays = Math.max(2, Math.min(8, Math.round(left / 3)))
            }
            const along = a + width / 2
            const px = u + along * Math.cos(turn),
              pz = v - along * Math.sin(turn)
            const [x, z] = at(px, pz)
            const first = a <= -length / 2 + 0.01,
              last = a + width >= length / 2 - 0.01
            houses.push({
              x,
              z,
              angle: t + turn,
              w: width,
              d: depth,
              eaves: random() < 0.09 ? base - 5 : base + (random() - 0.4) * 2.6,
              streets: (ends && first ? 1 : 0) + (ends && last ? 2 : 0) + (both ? 4 : 0),
              seed: random(),
            })
            a += width
          }
        }
        const um = (x0 + x1) / 2,
          vm = (z0 + z1) / 2
        const depth = Math.min(13.5, d)
        if (d < 33) row(um, vm, 0, w, Math.min(d, 17), true, true)
        else {
          row(um, z1 - depth / 2, 0, w, depth, true, false)
          row(um, z0 + depth / 2, Math.PI, w, depth, true, false)
          const inner = d - 2 * depth
          if (inner > 9) {
            row(x1 - depth / 2, vm, Math.PI / 2, inner, depth, false, false)
            row(x0 + depth / 2, vm, -Math.PI / 2, inner, depth, false, false)
            // A wing across deeper courts.
            if (w > 80) row(um, vm, Math.PI / 2, inner, 10, false, false)
          }
        }
      }
  }
  // Avenues and gardens in the gaps the walk never enters.
  const road = (x: number, z: number, angle: number, w: number, d: number, park = false) =>
    pads.push({ x, z, angle: (-angle * Math.PI) / 180, w, d, park })
  const bank = (a: number, b: number, off: number, d: number, park = false) =>
    road((a + b) / 2, banks((a + b) / 2) + off, quay, (b - a) * 1.005, d, park)
  bank(-1080, -166, 149.5, 24)
  bank(166, 1500, 149.5, 24)
  bank(-1500, -640, -110, 60)
  bank(380, 1500, 118, 34)
  bank(470, 1500, -112, 34)
  for (const s of [-1, 1]) {
    road(s * 155.5, 410, 0, 18, 500)
    road(s * 166, 840, 0, 44, 400)
    road(s * 110, 1085, s * -64, 150, 26)
  }
  road(0, 1255, 0, 58, 370, true)
  road(0, 941, 0, 180, 60, true)
  road(100, -447, 0, 1090, 62, true)
  // The gardens stop short of the Porte de la Concorde, which opens onto the
  // square (A47212S).
  road(420, -304, 0, 96, 206, true)
  road(1105, -205, 0, 690, 250, true)
  road(590, -262, 0, 236, 270)
  road(645, -640, 0, 44, 310)
  road(646, -412, 0, 250, 26)
  road(-1210, 800, 45, 760, 190, true)
  return { houses, pads }
}
