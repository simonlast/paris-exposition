// The front of Fers émaillés, read in metres on the plate after straightening
// it at the plane of the glass. Shared by the shell, the bake and the tests.
export const front = {
  half: 1.784,
  top: 3.7,
  // Joints between the white sheets.
  seams: [-1.198, -0.584, 0, 0.577, 1.147],
  lintel: [2.606, 2.686],
  sill: [0.496, 0.592],
  stile: [-0.621, -0.547],
  board: { x0: -1.424, x1: 1.386, y0: 3.046, y1: 3.452 },
  // Floor of the display, and the head of the glass.
  stage: 0.596,
  head: 2.606,
  // The plate shows curtain right up to the frame, so the room is higher.
  ceiling: 3.06,
  shelves: [0.833, 1.147, 1.427],
  glass: -0.02,
}
