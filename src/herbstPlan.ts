// René Herbst, plot 27, in metres from the middle of its opening: x to the south
// (right in the print), y up from the floor of the porch, z towards the avenue
// with 0 at the face of the fascia. Read from the report plate XXX and Herbst's
// own plate 37, solved together. See research/storefronts.md.
export const decorator = {
  // The river side stays on its own centre, 460 mm farther north.
  z: 21.06,
  // The porch floor lies this far above the level that deck() gives.
  lift: 0.225,
  half: 1.364,
  outer: 1.645,
  head: 2.61,
  top: 3.3,
  // Depth of the porch, to the glass.
  porch: 1.343,
  sill: 0.126,
  posts: [-0.802, 0.767],
  floor: 0.1,
  room: 1.62,
  rail: 2.46,
  ceiling: 2.86,
  back: 5.3,
  // Pendant under the porch ceiling: half width, foot, near and far face.
  lamp: { half: 0.575, foot: 2.36, near: 0.55, far: 0.77 },
} as const
