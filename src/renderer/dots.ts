import { quality } from './quality.ts'

/** Dots to a dot of the page, for one that is `w` by `h` on a screen of `screen` dots each. Never by whether one moves. */
export function ratioFor(w: number, h: number, screen: number) {
  return Math.min(screen, quality.ratio, Math.sqrt(quality.dots / (w * h)))
}
