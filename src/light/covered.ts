import covered from '../baked/covered.json' with { type: 'json' }
import fair from '../baked/softLight.json' with { type: 'json' }

// All the stops that one byte of brightness spans, as `stops` in hues.ts. That file is shader text, and to touch it
// would ask for new shader lists.
export const brightStops = 12

/**
 * By how many stops the coarsest cells of the soft light are too bright at a place, near the ground. They hold the
 * day outside a room as well. From tools/light/air/covered.mjs, and nothing once the light was traced anew
 * without it.
 */
export function tooBright(x: number, z: number) {
  const { air, from, step, rows } = covered
  if (air !== fair.air) return 0
  let left = Math.floor((x - from[0]) / step)
  if (left < 0) return 0
  for (const [, run, letter] of (rows[Math.floor((z - from[1]) / step)] ?? '').matchAll(/(\d+)(\D)/g)) {
    left -= +run
    if (left < 0) return (letter.charCodeAt(0) - 97) / 2
  }
  return 0
}
