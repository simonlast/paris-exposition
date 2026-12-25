import { setLine } from './block.ts'
import type { Sign } from './relief.ts'

// Small plates that name the bays of the British gallery, A to E (A47908).
// White capitals on the plate at the door, dark ones on the piers.
export const bayLetter = (letter: string) => (): Sign => ({
  forms: setLine(letter, -0.026, 0.026, -0.035, 0.07, { s: 0.012 }),
  depth: 0.004,
})
