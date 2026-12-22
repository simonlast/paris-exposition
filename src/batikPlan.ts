// Le Batik Français, plot 36, in metres from the middle of its front: x to the
// right, y up from the pavement, z towards the passage with 0 at the face of the
// ironwork. Read from the photograph EALP 0 223, whose scale is set by the
// 3.18 m between the stone jambs. See research/storefronts.md.
export const atelier = {
  // The jambs stand forward of the shop, as at Fourrures Weil.
  setback: 0.13,
  // The pavement lies this far above the level that deck() gives.
  lift: 0.172,
  half: 1.59,
  // Top of the plinth. The photograph is measured from here.
  plinth: 0.33,
  floor: 0.3,
  top: 3.095,
  pane: -0.034,
  depth: 1.52,
  // Middles of the six ribbed uprights and of the three rails.
  uprights: [-1.443, -0.643, -0.521, 0.518, 0.641, 1.443],
  rails: [2.088, 2.206, 2.625],
} as const
