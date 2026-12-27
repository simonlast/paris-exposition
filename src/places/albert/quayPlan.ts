import { levels } from './quayLevels.ts'
import { houseHeight, houseHit } from './insulatedPlan.ts'
import { toPlate, toSite, type Plate } from './plan.ts'
import { lowerQuay } from './quay.ts'

// The bank below the Cours Albert Ier on plates IX and XI: a parapet, a planted
// strip a flight of stairs lower, its wall, and the low quay. Plain data in
// metres of each plate, x east, z south.
//
// The plan draws 8 treads to the strip. A postcard of the barge Maréchal Joffre puts the
// quay 1 to 2 m over the river, so the flights beyond the strip are longer than the
// 10 to 14 treads drawn there, which may leave some out.
type Line = readonly (readonly [x: number, z: number])[]
type Bank = {
  plate: Plate
  parapet: Line
  strip: Line
  lip: Line
  gaps: readonly (readonly [number, number])[]
}
export const lipWidth = 1.7
export const bank: readonly Bank[] = [
  {
    plate: 'IX',
    parapet: [
      [-135, 26.4],
      [-62, 26.3],
      [-20, 25.6],
      [40, 24.4],
      [44, 26.1],
      // A45698S was taken 0.4 m outside the plan's line, so the wall stood further out here.
      [58, 27.2],
      [84, 27.2],
      [100, 26.1],
      [150, 25.3],
    ],
    strip: [
      [-135, 28.7],
      [-40, 28.6],
      [0, 28.1],
      [54, 28.1],
      [56, 34.4],
      [150, 34],
    ],
    lip: [
      [-135, 44.9],
      [-20, 44.3],
      [20, 43.6],
      [60, 43.4],
      [150, 42.6],
    ],
    // Stairs and the buildings that stand against the wall. The plan leaves the whole
    // length before the restaurant open; its flight of stairs is inferred.
    gaps: [
      [-68.1, -65],
      [-52.1, -47.9], // the transformer tower
      [-38.12, -36.08],
      [-9.33, 4.2], // the terrace of the school
      [10, 14],
      [25.3, 27.8],
      [43.6, 46.8],
      [87.4, 95.6],
    ],
  },
  {
    plate: 'XI',
    parapet: [
      [-215, 11.4],
      [-100, 10.8],
      [-32, 10.4],
      [105, 10.4],
      [124.5, 11.3],
    ],
    strip: [
      [-215, 13.6],
      [-100, 13.1],
      [105, 13],
      [124.5, 13.5],
    ],
    lip: [
      [-215, 28.9],
      [-100, 28.7],
      [124.5, 29.75],
    ],
    gaps: [
      [-31.6, -8.6],
      [1.7, 8.2],
      [22, 39.6],
      [52.4, 55.2],
      [69.6, 105.7],
    ],
  },
]
// No strip here: the court of the souks stands on a deck, see souksPlan.ts.
export const deck = [69.6, 105.7] as const

// Flights of stairs. `from` and `to` run along the way down, `at` is the middle
// across it. Those along x lie against the wall of the strip.
export type Flight = {
  plate: Plate
  along: 'x' | 'z'
  at: number
  wide: number
  from: number
  to: number
  top: number
  foot: number
  cased?: boolean // drawn by quayParapet.ts, through the strip
}
const { strip, quay, house } = levels
const { stair } = lowerQuay
export const flights: readonly Flight[] = [
  {
    plate: 'IX',
    along: 'z',
    at: (stair.l + stair.r) / 2,
    wide: stair.r - stair.l,
    from: stair.head,
    to: stair.foot,
    top: 0,
    foot: house,
    cased: true,
  },
  { plate: 'IX', along: 'z', at: -66.55, wide: 3.1, from: 26.4, to: 28.9, top: 0, foot: strip },
  { plate: 'IX', along: 'x', at: 30.4, wide: 2, from: -68.1, to: -75.7, top: strip, foot: quay },
  { plate: 'IX', along: 'x', at: 30.4, wide: 2, from: -65, to: -57.4, top: strip, foot: quay },
  { plate: 'IX', along: 'z', at: 45.2, wide: 3.1, from: 25.3, to: 27.6, top: 0, foot: strip },
  { plate: 'IX', along: 'x', at: 27.1, wide: 1.5, from: 90.1, to: 87.5, top: 0, foot: strip },
  { plate: 'IX', along: 'x', at: 27.1, wide: 1.5, from: 93, to: 95.6, top: 0, foot: strip },
  { plate: 'IX', along: 'x', at: 35.3, wide: 1.6, from: 71.4, to: 79, top: strip, foot: quay },
  { plate: 'IX', along: 'x', at: 39.4, wide: 1.8, from: -28.9, to: -23.9, top: house, foot: quay },
  { plate: 'IX', along: 'x', at: 39.4, wide: 1.8, from: -45.2, to: -50.2, top: house, foot: quay },
  { plate: 'XI', along: 'z', at: 53.75, wide: 2.8, from: 10.4, to: 13, top: 0, foot: strip },
  { plate: 'XI', along: 'x', at: 14.2, wide: 1.9, from: 52, to: 44.4, top: strip, foot: quay },
  { plate: 'XI', along: 'x', at: 14.2, wide: 1.9, from: 55.4, to: 63, top: strip, foot: quay },
]
// Level places between flights: from x, to x, from z, to z.
export type Landing = { plate: Plate; box: readonly [number, number, number, number]; y: number }
export const landings: readonly Landing[] = [
  { plate: 'IX', box: [-68.1, -65, 28.7, 31.4], y: strip },
  { plate: 'IX', box: [90.1, 93, 26.1, 27.85], y: 0 },
  { plate: 'IX', box: [70, 71.4, 34, 36.1], y: strip },
  { plate: 'XI', box: [52, 55.4, 12.9, 15.15], y: strip },
  // Terrace of the house beside the transformer tower. Its two flights are inferred.
  { plate: 'IX', box: [-45.2, -28.9, 28.4, 40.3], y: house },
]
export function lineAt(line: Line, x: number) {
  let i = 0
  while (i < line.length - 2 && x > line[i + 1][0]) i++
  const [[a, p], [b, q]] = [line[i], line[i + 1]]
  return p + ((q - p) * (x - a)) / (b - a)
}
// Both plates meet here, in site metres.
export const joint = toSite('XI', 123, 20)[0]
export const reach = { west: -850, east: -252 }

const within = (v: number, a: number, b: number) => v > Math.min(a, b) && v < Math.max(a, b)
// Level of the paving below the parapet, undefined on the avenue and the river.
export function bankHeight(x: number, z: number) {
  if (x > reach.east || x < reach.west || z > 40 || z < -110) return
  const part = bank[x < joint ? 1 : 0]
  const [u, v] = toPlate(part.plate, x, z)
  if (part.plate === 'XI' && within(u, ...deck) && v < 26.4) return
  const terrace = part.plate === 'XI' ? houseHeight(u, v) : undefined
  if (terrace) return terrace
  for (const f of flights) {
    if (f.plate !== part.plate) continue
    const [s, t] = f.along === 'x' ? [u, v] : [v, u]
    // Level paving up to the first step.
    if (f.cased && s <= f.from && s > f.from - 1 && Math.abs(t - f.at) < f.wide / 2) return
    if (within(s, f.from, f.to) && Math.abs(t - f.at) < f.wide / 2)
      return f.top + ((f.foot - f.top) * (s - f.from)) / (f.to - f.from)
  }
  for (const l of landings) {
    const [a, b, c, d] = l.box
    if (l.plate === part.plate && within(u, a, b) && within(v, c, d)) return l.y || undefined
  }
  if (v < lineAt(part.parapet, u) || v > lineAt(part.lip, u) + lipWidth) return
  return v < lineAt(part.strip, u) ? strip : quay
}
// Where the strip is cut for the steps behind the French village.
export const notch = [stair.l - 0.3, stair.r + 0.3] as const
// The water's edge, the parapet and the walls of the insulated house.
export function bankHit(x: number, z: number, pad: number) {
  if (x > reach.east || x < reach.west || z > 60 || z < -110) return false
  const part = bank[x < joint ? 1 : 0]
  const [u, v] = toPlate(part.plate, x, z)
  if (v > lineAt(part.lip, u) + lipWidth - pad) return true
  if (part.plate === 'XI' && houseHit(u, v, pad)) return true
  // The walls beside the steps behind the French village.
  if (part.plate === 'IX' && v > 25 - pad && v < lineAt(part.strip, u))
    for (const x of notch) if (Math.abs(u - x) < 0.02 + pad) return true
  const open = part.gaps.some(([a, b]) => u > a + pad && u < b - pad)
  return !open && Math.abs(v - lineAt(part.parapet, u)) < 0.27 + pad
}
// Anywhere on the river side of the parapet.
export function belowAvenue(x: number, z: number) {
  if (x > reach.east || x < reach.west || z > 60 || z < -110) return false
  const part = bank[x < joint ? 1 : 0]
  const [u, v] = toPlate(part.plate, x, z)
  return v > lineAt(part.parapet, u) - 0.6
}
// Convex pieces, in site metres, that together hold all that lies between the
// parapet and the river west of the joint, where the surveyed city begins.
export function cutting(): (readonly [x: number, z: number])[][] {
  const { plate, parapet } = bank[1]
  const start = toPlate(plate, reach.west, 0)[0]
  const line = [[start, lineAt(parapet, start)] as const, ...parapet.filter(([u]) => u > start)]
  return line.slice(1).map(([b, q], i) => {
    const [a, p] = line[i]
    return (
      [
        [a, p],
        [b, q],
        [b, 80],
        [a, 80],
      ] as const
    ).map(([u, v]) => toSite(plate, u, v))
  })
}
