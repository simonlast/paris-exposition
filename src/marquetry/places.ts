import type { Steps } from './first.ts'
import type { Stood } from './lately.ts'

// What a view needs where many will stand first, such as at the place of a photograph. Only a card
// can tell, as only it knows what hides what, and it tells picture by picture. So a machine with one
// goes round once (tools/makePlaces.mjs), and whoever opens the page there has it read meanwhile.

/**
 * A place whose list lies in a file: where it is, how one looks, and that file's address. Some have
 * another one with the steps themselves, those that are missed most first (first.ts).
 */
export type Place = [x: number, y: number, z: number, yaw: number, url: string, steps?: string]
/** The steps of each shape as runs, the first and how many, by where its head lies in the library. */
export type Runs = [where: number, runs: number[]][]

export function runsOf(steps: Iterable<number>) {
  const runs: number[] = []
  for (const s of [...new Set(steps)].sort((a, b) => a - b))
    if (runs.length && runs.at(-2)! + runs.at(-1)! === s) runs[runs.length - 1]++
    else runs.push(s, 1)
  return runs
}
export function stepsIn(runs: number[]) {
  const steps: number[] = []
  for (let i = 0; i < runs.length; i += 2) for (let k = 0; k < runs[i + 1]; k++) steps.push(runs[i] + k)
  return steps
}

// Four to a doubling, so that a letter is enough for up to 400 times.
const notch = 4,
  letters = 36
/** How much each step of a list is missed, a letter for each. */
export const toldMuch = (much: number[]) =>
  much
    .map((by) =>
      Math.min(letters - 1, Math.max(0, Math.round(notch * Math.log2(Math.max(1, by))))).toString(
        letters,
      ),
    )
    .join('')
export const muchOf = (told: string) => [...told].map((one) => 2 ** (parseInt(one, letters) / notch))

/** How many metres away a place may be that somebody is likely to go to. */
const reach = 80
/** How far apart two may stand and look so that one's list still serves the other. */
const metres = 6,
  degrees = 25
/** The place that shows nearly what is seen from there. `metre` as for `joinParts`. */
export function nearest(places: Place[], at: Stood, metre = 1) {
  let best: Place | undefined,
    least = 1
  for (const place of places) {
    const [x, y, z, yaw] = place
    const turned = Math.abs(((((yaw - at.yaw) % 360) + 540) % 360) - 180)
    const off = Math.hypot(Math.hypot(x - at.x, y - at.y, z - at.z) / (metres * metre), turned / degrees)
    if (off < least) [best, least] = [place, off]
  }
  return best
}
/**
 * The files of the places that somebody is most likely to go to from here, the likeliest first:
 * those close by, and what lies ahead rather than behind.
 */
export function likely(places: Place[], at: Stood, many = 3, metre = 1) {
  const here = nearest(places, at, metre)
  const [ax, az] = [Math.sin((at.yaw * Math.PI) / 180), -Math.cos((at.yaw * Math.PI) / 180)]
  return places
    .flatMap((place) => {
      const [dx, dy, dz] = [place[0] - at.x, place[1] - at.y, place[2] - at.z]
      const far = Math.hypot(dx, dy, dz)
      if (!place[5] || place === here || far > reach * metre) return []
      return [{ file: place[5], by: far * (1.5 - (dx * ax + dz * az) / Math.max(far, metre)) }]
    })
    .sort((a, b) => a.by - b.by)
    .slice(0, many)
    .map(({ file }) => file)
}
/** What is needed there, or nothing where no list is near or it doesn't come. */
export async function stepsAt(places: Place[], at: Stood, metre = 1): Promise<Steps | undefined> {
  const place = nearest(places, at, metre)
  if (!place) return
  const answer = await fetch(place[4])
  if (!answer.ok) return
  return new Map(((await answer.json()) as Runs).map(([where, runs]) => [where, stepsIn(runs)]))
}
