// Pavilion of Nancy and the East by Bourgon and Le Bourgeois, in metres. A46213S,
// A46211S, A47973 and plate LVII of the official report were fitted together
// (median 1.5 to 4 px at 2000 px). The air photograph sets the size and place.
// The two long fronts are alike, and so are the two wings.
export const nancy = {
  x: 22.94,
  z: 392,
  // Front of the four pylons from the middle, their sides and head.
  front: 8.715,
  pylon: [5.08, 8.64, 6.175],
  // The portal stands back between them.
  back: 2.51,
  block: [6.27, 7.98],
  opening: [4.82, 6.27],
  floor: 0.2,
  frieze: { half: 4.72, foot: 4.459, head: 6.155, back: 3.3 },
  columns: { at: [2.08, 4.29], back: 3.55, r: 0.33 },
  octagon: { half: 5.36, cut: 3.13, head: 9.8 },
  drum: { r: 5.35, head: 10.63 },
  wing: { front: 8.566, end: 25.32, cut: 1.69, head: 4.705, attic: 5.94, inset: 1.95 },
} as const
// The carved field inside the frame of the frieze, and where its casts stand in the world.
// A portal's two casts stand back to back, 13 cm behind the face of the frame, and are open
// where A47973 shows daylight. tools/nancy_frieze.py makes them, tools/nancy_pylons.py the slabs.
const { frieze, front, columns } = nancy
export const carved = {
  half: 4.62,
  foot: frieze.foot + 0.121,
  head: frieze.foot + 0.121 + 1.473,
  wall: 0.13,
}
const portal = front - frieze.back,
  ring = front - columns.back
// The carved slabs on the pylons stand on the wall, 14 cm proud of it, down to the geraniums.
const slab = { at: 6.82, foot: 0.9 }
type Cast = { cast: string; x: number; y: number; z: number; facing: number; mirrored?: boolean }
export const nancyCasts: Cast[] = [-1, 1].flatMap((s) => [
  {
    cast: 'nancy-workers',
    x: nancy.x + s * (portal - carved.wall),
    y: carved.foot,
    z: nancy.z,
    facing: s * 90,
  },
  {
    cast: 'nancy-workers',
    x: nancy.x + s * (portal - carved.wall),
    y: carved.foot,
    z: nancy.z,
    facing: -s * 90,
    mirrored: true,
  },
  {
    cast: 'nancy-mill',
    x: nancy.x,
    y: carved.foot,
    z: nancy.z + s * (ring - 0.075),
    facing: s > 0 ? 180 : 0,
  },
])
// Seen from outside, the right one has its rosette above, the left one below (CNAM-II-57).
export const nancyPylons: Cast[] = [-1, 1].flatMap((s) =>
  (['right', 'left'] as const).map((hand) => ({
    cast: `nancy-pylon-${hand}`,
    x: nancy.x + s * (front - 0.005),
    y: slab.foot,
    z: nancy.z - s * (hand === 'right' ? slab.at : -slab.at),
    facing: s * 90,
  })),
)
