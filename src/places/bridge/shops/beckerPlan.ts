import { galleryAt } from '../../../world/model.ts'

// Becker fils, plot 24, avenue side. Metres from the middle of the bay: x to
// the right as seen from the avenue, y up from the deck and d into the shop.
// A47154 fixes the first pane and the opening. The Collas print, taken from the
// same side at about 45 degrees, fixes everything behind it: both panes stand
// aslant and parallel, with the entrance beside them.
const { piers } = galleryAt(1, -1)
export const becker = {
  // The bay is drawn 5.75 wide and squeezed when it is placed.
  scale: (piers[1] - piers[0]) / 2 / 5.75,
  opening: { left: -2.49, right: 0.622, top: 3.62 },
  floor: 0.27,
  // Ground of the entrance, a step below the display floor.
  ground: 0.192,
  head: 3.5,
  // First pane, from the left jamb to the pale post.
  near: [-2.2, 0.15] as const,
  post: [-1.217, 1.067] as const,
  // Second pane, set back 0.7 m, then the door in the same line.
  turn: [-1.63, 1.6] as const,
  jamb: [-0.72, 2.48] as const,
  end: [-0.06, 3.12] as const,
  back: 3.35,
}
