import { galleryAt } from '../../../world/model.ts'

// Siegel, plot 26 on the avenue. Metres in the frame of the bay: x to the
// right as seen from the avenue, squeezed by `scale` when the bay is placed,
// y up from the deck and z out towards the road. The two photographs are the
// Herbst album, plate 32, and Maciet 309-20-39, from nearly the same spot.
const { piers } = galleryAt(1, -8.5)
export const recess = {
  scale: (piers[1] - piers[0]) / 2 / 5.75,
  offset: 0.266,
  // Each cheek folds inwards in nine boards: distance from the middle and depth,
  // in metres as built. Both sides are alike, so the same edge read left and right
  // in Maciet 309-20-39 gives the two numbers.
  axis: -0.0155,
  folds: [
    [1.738, 0.32],
    [1.659, 0.432],
    [1.639, 0.588],
    [1.506, 0.508],
    [1.388, 0.57],
    [1.312, 0.666],
    [1.209, 0.812],
    [1.133, 0.906],
    [1.05, 1.48],
    [0.983, 1.458],
  ],
  // The boards run up past the dark beam that carries the letters.
  boards: [0.262, 3.93],
  // The wall cases: middle, depth, turn and size of the glazed front.
  cases: { x: 1.377, z: -0.655, turn: 0.866, y: 1.888, w: 0.425, h: 0.925 },
  pane: { x: -0.018, y: 2.099, z: -1.45, w: 2.18, h: 3.126 },
  // Floor of the display and the wall behind it.
  floor: 0.552,
  back: -2.24,
  // Camera of Maciet 309-20-39, 1511 x 2515, in metres from the middle of the
  // opening. tools/storefront/siegel.mjs reads the display through it.
  lens: {
    x: -1.1691,
    y: 1.3482,
    z: 9.7918,
    yaw: 0.1056,
    pitch: 0.0645,
    roll: 0.0286,
    f: 3321.33,
    cy: 1560.46,
  },
} as const
