import { galleryAt } from '../../../world/model.ts'

// Pleyel, plot 28, avenue side, read off Maciet 309-20-39 with the fitted
// camera. Metres from the middle of the opening: x to the right as seen from
// the avenue, y up from the deck, d into the shop from the face of the sign.
const { piers } = galleryAt(1, -1)
export const piano = {
  // The opening is built in the units of the bay, which is a little wider.
  scale: (piers[2] - piers[1]) / 2 / 5.75,
  // The whole front stands back between the piers.
  recess: 0.2,
  half: 1.598,
  sign: { bottom: 2.437, top: 3.52 },
  lintel: 3.345,
  sill: 0.402,
  base: 0.283,
  floor: 0.34,
  window: { left: -1.536, right: 0.806, bottom: 0.402, top: 2.412 },
  post: { left: 0.813, right: 0.851 },
  door: { left: 0.888, right: 1.574, bottom: 0.386, top: 2.3 },
  room: { left: -2.2, right: 1.62, back: 2.95, top: 2.85 },
  // Near corner of the piano at the keyboard. It is turned 9 degrees.
  corner: [-0.533, 0.655] as const,
  turn: (9 * Math.PI) / 180,
  wide: 1.41,
}
