import type { Move, Solid } from './solid.ts'
import { nancy } from './nancySites.ts'
import { roubaix } from './roubaixSites.ts'
// Metres from the moved site centres below.
export const moves: Record<string, Move> = {
  '14': { x: nancy.x, z: nancy.z, w: 17.4, d: 50.6, h: 11.4 },
  '15': { x: -24, z: 390, w: 16.4, d: 50.8, h: 11 },
  '16': { x: roubaix.x, z: roubaix.z, w: 16.4, d: 16.4, h: 9 },
  '17': { x: -23, z: 351.82, w: 8.4, d: 12.4, h: 9.7 },
}
// Vacherot's garden was solved in a frame of its own, about (cx, cz). Its size
// and place come from A45489 and A45517S, which show it with the gallery, and
// from the vertical air photograph: its axis is that of the gallery's court.
export const vacherot = { cx: -23.15, cz: 337.56, x: -24.8, z: 336.4, scale: 1.07 } as const
// It has no plot of its own, so its posts and basins follow 17.
const { cx, cz } = vacherot
const garden: Solid[] = [{ x: cx, z: cz, r: 1.1 }]
for (const side of [-1, 1])
  for (const s of [-1, 1]) {
    const at = (x: number) => cx + side * (x - cx)
    for (const x of [-15.67, -16.81]) garden.push({ x: at(x), z: cz + s * 1.69, w: 0.52, d: 0.52 })
    garden.push({ x: at(-17.6), z: cz + s * 1.74, w: 1.8, d: 0.5 })
    garden.push({ x: at(-17.4), z: cz + s * 6.15, r: 0.85 })
    garden.push({ x: at(-19.5), z: cz + s * 4.73, r: 0.65 })
    garden.push({ x: at(-14.75), z: cz + s * 5.2, w: 0.9, d: 6.2 })
  }
for (const s of [-1, 1]) {
  garden.push({ x: -11.95, z: cz + s * 7.1, w: 3.9, d: 9.4 })
  garden.push({ x: -34.6, z: cz + s * 7.15, w: 3.2, d: 8.6 })
}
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
    ...garden.map((q) => {
      const k = vacherot.scale,
        x = vacherot.x + k * (q.x - cx) + 23,
        z = vacherot.z + k * (q.z - cz) - 351.82
      return 'r' in q ? { x, z, r: q.r * k } : { x, z, w: q.w * k, d: q.d * k }
    }),
  ],
  '15': [
    { x: 0, z: 0, w: 16.4, d: 45 },
    { x: -1.4, z: 0, w: 13.4, d: 50.8 },
    { x: 1.4, z: 11.6, w: 13.4, d: 27.6 },
  ],
}
