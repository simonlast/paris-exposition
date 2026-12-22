import type { Move, Solid } from './solid.ts'
import { court } from './gardenSites.ts'
import { nancy } from './nancySites.ts'
import { roubaix } from './roubaixSites.ts'
// Metres from the moved site centres below.
export const moves: Record<string, Move> = {
  '14': { x: nancy.x, z: nancy.z, w: 17.4, d: 50.6, h: 11.4 },
  '15': { x: -24, z: 390, w: 16.4, d: 50.8, h: 11 },
  '16': { x: roubaix.x, z: roubaix.z, w: 16.4, d: 16.4, h: 9 },
  '17': { x: -23, z: 351.82, w: 8.4, d: 12.4, h: 9.7 },
}
// Vacherot's garden has no plot of its own, so its posts and basins follow 17.
const garden: Solid[] = [{ x: court.x, z: court.z, r: 2.0 }]
for (let k = 0; k < 4; k++) {
  // Out along one arm, and across it.
  const at = (out: number, side: number, w: number, d: number): Solid =>
    k % 2
      ? { x: court.x + (k > 1 ? 1 : -1) * out, z: court.z + side, w: d, d: w }
      : { x: court.x + side, z: court.z + (k > 1 ? -1 : 1) * out, w, d }
  const { pergola, plinth, half, fountain } = court
  for (const s of [-1, 1]) {
    garden.push(at((plinth.from + 7.05) / 2, s * 1.79, 0.45, 7.05 - plinth.from))
    garden.push(at(half + 0.34, s * 5.35, 6.8, 0.6))
    if (k !== 2)
      for (const u of [-1, 1]) garden.push(at(pergola.at + u * pergola.deep, s * pergola.span, 0.5, 0.5))
  }
  garden.push({
    x: court.x + (k % 2 ? 1 : -1) * fountain,
    z: court.z + (k > 1 ? 1 : -1) * fountain,
    r: 0.9,
  })
}
garden.push({ x: -13.7, z: 327.7, w: 3.9, d: 10.2 }, { x: -13.7, z: 344.2, w: 3.9, d: 13.4 })
garden.push({ x: -17.1, z: 327.9, w: 1.9, d: 9.4 })
// The round hall of Nancy is open from front to back, between its columns.
const hall: Solid[] = [{ x: 0, z: 0, r: 1.7 }]
for (const s of [-1, 1]) {
  hall.push({ x: 0, z: s * 15.65, w: 17.2, d: 19.3 })
  for (const t of [-1, 1]) {
    hall.push({ x: t * 6.95, z: s * 5.55, w: 3.5, d: 0.95 })
    hall.push({ x: t * 5.17, z: s * 2.08, r: 0.38 }, { x: t * 5.17, z: s * 4.29, r: 0.38 })
  }
}
const cut = 2 * (roubaix.half - roubaix.cut),
  full = 2 * roubaix.half
export const solids: Record<string, Solid[]> = {
  '14': hall,
  '16': [
    { x: 0, z: 0, w: cut, d: full },
    { x: 0, z: 0, w: full, d: cut },
    { x: 0, z: 0, w: 13.4, d: 13.4 },
  ],
  '17': [
    { x: 0, z: 0, w: 8.2, d: 7.2 },
    { x: -0.2, z: 0, w: 4.8, d: 12.4 },
    { x: 4.25, z: 0, w: 0.6, d: 1.9 },
    ...garden.map((q) => ({ ...q, x: q.x + 23, z: q.z - 351.82 })),
  ],
  '15': [
    { x: 0, z: 0, w: 16.4, d: 45 },
    { x: -1.4, z: 0, w: 13.4, d: 50.8 },
    { x: 1.4, z: 11.6, w: 13.4, d: 27.6 },
  ],
}
