import { ink, type Outlines } from './signInk.ts'
import { jetDots } from './jetDots.ts'

/** The water of jets, or the letters of all signs. */
export type Paints = 'jets' | Outlines
export const paint = (what: Paints) => (what === 'jets' ? jetDots() : ink(what))
