import type { Bench, Ways } from '../marquetry/ahead.ts'
import { reader, type Kept } from '../marquetry/kept.ts'

/**
 * How many ways of drawing the card's driver translates side by side while the scene loads. On a Mac that has
 * never seen them it takes a core for each, and with 16 at once nine to eleven of 14 cores were busy for five
 * seconds in the middle of the first visit, while loading fell to half its pace. Half of the cores leave the rest
 * to the page and its workers, and are still done before the last of the shapes have come.
 */
export const atOnce = (cores = 8) => Math.min(16, Math.max(3, Math.floor(cores / 2)))

/**
 * The ways that the door waits for with the longest texts first, as those take longest and would
 * otherwise be what everybody waits for at the end. Those behind the door stay as they are.
 */
export function longestFirst({ ahead, parts, shaders }: Kept): Ways {
  const { ways, door = ways.length } = ahead!
  // In lines. To put the texts themselves together takes far longer.
  const long = (name = '') => (shaders[name] ?? []).reduce((sum, part) => sum + parts[part].length, 0)
  const all = ways
    .slice(0, door)
    .map((way) => ({ way, by: long(way.vertex.module) + long(way.fragment?.module) }))
  return {
    ...ahead!,
    ways: [...all.sort((a, b) => b.by - a.by).map(({ way }) => way), ...ways.slice(door)],
  }
}

/** Timing the ways to do it side by side: how many at once, and whether the longest go first. */
export type HowMade = { most?: number; sorted?: boolean }
/** Asks for all that a file knows, and ends when the door needn't wait for any more of them. */
export async function makeAhead(
  makes: Bench,
  kept: Kept | undefined,
  { most = atOnce(globalThis.navigator?.hardwareConcurrency), sorted = true }: HowMade = {},
) {
  if (!kept?.ahead) return
  await makes.ahead(sorted ? longestFirst(kept) : kept.ahead, reader(kept), most)
}
