import { coarse, soft } from './chooser.ts'
import type { Steps } from './first.ts'
import type { Shape } from './store.ts'
import type { Turns } from './turns.ts'

// What the view needs in which somebody stood last. Whoever comes back there, by the address in
// the browser or by loading the page anew, has it read while the scene is built, as the first view
// of all is by a list that comes with the page (drawn.ts). The card tells what it lacks
// picture by picture, so without a list that takes seconds.

type Told = { shape: Shape; steps: number[] }
type Without = (shape: Shape, step: number) => { seen: number; around: number }

/**
 * Of what is there, what a view would be rougher without than anyone may see, or what stands around
 * it far rougher, with all that those steps stand on. By where a shape's head lies in the library.
 */
export function* needed(present: Told[], without: Without): Turns<Steps> {
  const all: Steps = new Map()
  for (const { shape, steps } of present) {
    yield
    const where = shape.source.where?.[0]
    if (where === undefined) continue
    const some = new Set<number>()
    const take = (s: number) => {
      if (some.has(s)) return
      some.add(s)
      for (const under of shape.under[s]) take(under)
    }
    for (const s of steps) {
      const { seen, around } = without(shape, s)
      if (seen > soft || around > coarse) take(s)
    }
    if (some.size)
      all.set(
        where,
        [...some].sort((a, b) => a - b),
      )
  }
  return all
}

/** Where somebody stands in the scene, and by how many degrees they look to the side. */
export type Stood = { x: number; y: number; z: number; yaw: number }
type Kept = Stood & { library: string; steps: [number, number[]][] }
const box = 'last view',
  name = '/last-view'
/** `library` names the files, as steps lie elsewhere in others. */
export async function remember(library: string, { x, y, z, yaw }: Stood, steps: Steps) {
  const kept: Kept = { library, x, y, z, yaw, steps: [...steps] }
  await (await caches.open(box)).put(name, new Response(JSON.stringify(kept)))
}
/** The steps if somebody stood about there and looked that way, or nothing. `metre` as for `joinParts`. */
export async function recall(library: string, at: Stood, metre = 1): Promise<Steps | undefined> {
  // Only pages from a safe address have such a store.
  if (typeof caches === 'undefined') return
  const answer = await (await caches.open(box)).match(name)
  if (!answer) return
  const kept: Kept = await answer.json()
  if (kept.library !== library) return
  const turned = Math.abs(((((kept.yaw - at.yaw) % 360) + 540) % 360) - 180)
  if (Math.hypot(kept.x - at.x, kept.y - at.y, kept.z - at.z) > 3 * metre || turned > 20) return
  return new Map(kept.steps)
}
