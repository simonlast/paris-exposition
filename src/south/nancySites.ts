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
