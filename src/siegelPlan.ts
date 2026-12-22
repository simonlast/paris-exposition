import { galleryAt } from './model.ts'

// Siegel, plot 26 on the avenue. Metres in the frame of the bay: x to the
// right as seen from the avenue, squeezed by `scale` when the bay is placed,
// y up from the deck and z out towards the road. The two photographs are the
// Herbst album, plate 32, and Maciet 309-20-39, from nearly the same spot.
const { piers } = galleryAt(1, -8.5)
export const recess = {
  scale: (piers[1] - piers[0]) / 2 / 5.75,
  offset: 0.266,
  // Each cheek folds inwards in eleven boards: distance from the middle, depth.
  folds: [
    [2.07, 0.025],
    [1.93, 0.113],
    [1.941, 0.26],
    [1.793, 0.306],
    [1.796, 0.47],
    [1.512, 0.752],
    [1.564, 0.888],
    [1.311, 0.982],
    [1.335, 1.097],
    [1.164, 1.189],
    [1.19, 1.39],
    [0.996, 1.46],
  ],
  boards: [0.2685, 3.7455],
  // The wall cases: middle, depth, turn and size of the glazed front.
  cases: { x: 1.391, z: -0.629, turn: 0.978, y: 1.885, w: 0.47, h: 0.925 },
  pane: { x: -0.031, y: 2.08, z: -1.45, w: 2.089, h: 3.108 },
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
