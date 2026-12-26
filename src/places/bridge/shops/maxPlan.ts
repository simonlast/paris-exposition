// Fourrures MAX, Rapport général XI pl. XXIII, in metres from the middle of
// the avenue front: x to the right, y up from the deck, z towards the avenue.
// Read from the plate through the camera in shopSurvey.ts.
export const salon = {
  half: 1.745,
  // Middles of the two posts. The door sits a little left of centre.
  posts: [-0.6, 0.55],
  sill: 0.322,
  transom: 2.662,
  top: 3.62,
  door: { head: 2.612, leaf: [-0.553, 0.508] },
  stage: 0.43,
  ground: 0.25,
  // Both glazed fronts of the row, back to back.
  depth: 5.5,
  pane: -0.03,
} as const
