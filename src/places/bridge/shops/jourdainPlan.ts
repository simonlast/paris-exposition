// Francis Jourdain, Rapport général XI pl. XXXI, in metres from the middle of
// the bay: x to the right as seen from the quay, y up from the deck, z outwards.
// Read off the plate laid flat on the glass with the fitted camera.
export const potter = {
  half: 1.785,
  // Under edge of the lintel, the two iron rails, the sill and the foot.
  head: 3.5,
  rails: [3.074, 2.637],
  sill: 0.835,
  foot: 0.247,
  // The post between window and door, and the clear glass of the door.
  post: { x: 0.957, width: 0.054 },
  door: { left: 0.99, right: 1.665, bottom: 0.835, top: 2.412 },
  // White shelves: how far behind the glass, uprights and levels.
  shelf: { front: 0.3, back: 0.62, uprights: [-1.483, -1.098, -0.714, -0.331, 0.05, 0.433, 0.817], levels: [1.204, 1.575, 1.946, 2.318] }, // prettier-ignore
  back: 1.53,
} as const
