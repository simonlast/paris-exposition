import type { Solid } from './solid.ts'

// The stand's place comes from A45560S and A47963, good to about 0.5 m. The
// masts are on their lines of sight in A47963. Their distance is inferred.
export const kiosk = {
  x: -49.5,
  z: 247.5,
  half: 1.7,
  post: 1.25,
  eave: 2.75,
  peak: 4.15,
  masts: [
    [-53.9, 222.5],
    [-56.6, 199],
  ] as [number, number][],
}
export const kioskSolids = (ox: number, oz: number): Solid[] => [
  { x: kiosk.x - ox, z: kiosk.z - oz, w: 2.9, d: 2.9 },
  ...kiosk.masts.map(([x, z]) => ({ x: x - ox, z: z - oz, r: 0.6 })),
]
