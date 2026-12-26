// Chaussures Cécil, Rapport général XI pl. XXI, in metres from the middle of the
// bay: x to the right, y up from the deck, z towards the avenue. The front is
// one folded wall. Both halves are read off the plate laid flat on them. Each
// window is a parallelogram that dips towards the fold.
export const shoes = {
  // The fold, and how fast each half falls back from it.
  fold: 0.14,
  face: -0.058,
  slope: { left: 0.205 / 1.926, right: 0.54 / 1.646 },
  end: 1.786,
  base: 0.56,
  top: 3.72,
  // Corners of the glass and of the outer edge of its frame: top left, top
  // right, bottom right, bottom left.
  left: {
    glass: [
      [-1.737, 3.429],
      [-0.36, 3.291],
      [-0.359, 2.487],
      [-1.73, 2.617],
    ],
    frame: [
      [-1.783, 3.482],
      [-0.314, 3.352],
      [-0.316, 2.438],
      [-1.78, 2.575],
    ],
  },
  right: {
    glass: [
      [0.636, 3.268],
      [1.676, 3.374],
      [1.68, 2.608],
      [0.606, 2.472],
    ],
    frame: [
      [0.588, 3.318],
      [1.728, 3.431],
      [1.732, 2.577],
      [0.586, 2.432],
    ],
  },
  // How far the pane lies behind the wall.
  recess: 0.075,
  box: { left: -0.25, right: 0.566, bottom: 1.262, top: 2.224, lip: 0.028, back: -0.64, pane: -0.2 },
} as const
export type Side = 'left' | 'right'
export const depthAt = (side: Side, x: number) =>
  shoes.face - shoes.slope[side] * Math.abs(x - shoes.fold)
