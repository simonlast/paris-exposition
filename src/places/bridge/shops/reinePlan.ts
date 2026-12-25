import { galleryAt } from '../../../world/model.ts'

// À la Reine d'Angleterre, plot 7, and Florina, plot 9, behind one double gable.
// Metres from the middle of the pair: x to the right as seen from the avenue,
// y up from the deck and z out towards the road. Maciet 309-19-15 fixes
// every number, through the camera in tools/studies.mjs.
const { piers } = galleryAt(-1, 1)
export const pair = {
  // The bay is drawn 10.04 wide between its shafts and squeezed when it is placed.
  scale: (piers[3] - piers[2] - 1.46) / 10.04,
  // Middle of each opening, left and right of the common pier.
  shops: [-2.2, 2.2] as const,
  opening: 1.835,
  // Round moulding on the edge of each pier.
  bead: { x: 1.9, r: 0.073 },
  lintel: [3.84, 4.148] as const,
  reine: { glass: -0.075, left: [-1.44, 0.68], door: [0.757, 1.505], sill: 0.628, step: 0.563 },
  transom: [2.611, 2.656] as const,
  // The raised floor of the furrier, and the entrance a step below it.
  floor: 0.55,
  entry: 0.38,
  back: 5.4,
  // The furrier's river front stands back from the balustrade. Its letters, its rail and the
  // line where the floor ends all fall here in the plate, at the size of the avenue front.
  // Same window and rail, raised by `lift` and turned round to face the river.
  river: { z: -3.93, left: [-1.528, 0.592], door: [0.669, 1.49], sill: 0.71, lift: 0.083 },
  florina: { glass: -0.31, side: [0.549, 1.364], door: 0.391, sill: 1.03, top: 3.019 },
} as const
