import type { Move, Solid } from './solid.ts'
// Metres from the moved site centres below.
export const moves: Record<string, Move> = {
  '14': { h: 11 },
  '15': { x: -24, z: 390, w: 16.4, d: 50.8, h: 11 },
  '16': { x: 23.4, w: 15.6, d: 17.6, h: 9 },
  '17': { x: -23, z: 351.82, w: 8.4, d: 12.4, h: 9.7 },
}
// Vacherot's garden has no plot of its own, so its posts and basins follow 17.
const cx = -23.15,
  cz = 337.56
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
export const solids: Record<string, Solid[]> = {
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
