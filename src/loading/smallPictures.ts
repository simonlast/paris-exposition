import { openSmall } from '../renderer/pictures.ts'

/** Two files of small pictures, and where each of them lies in both (tools/smallPictures.mjs). */
type Files = { url: string; rest: string; places: Record<string, number[]> }

/** What anybody asked for on the way to the door, by name. Builds learn from it what belongs there. */
export const askedSmall = new Set<string>()

const entries = Object.entries
/** The first file: only what is asked for before the door opens, and tiny where that is enough there. */
export const atTheGate = (places: Files['places']) =>
  Object.fromEntries(
    entries(places)
      .filter(([, [at]]) => at >= 0)
      // One that is no smaller there has nothing more to fetch.
      .map(([name, place]) => [name, place[2] > place[8] ? place : place.slice(0, 6)]),
  )
/** The second file: all of them, in their usual size. Of what came tiny it is known that more is there. */
export const everywhere = (places: Files['places']) =>
  Object.fromEntries(
    entries(places).map(([name, [at, , level, width, height, colour, ...usual]]) => [
      name,
      [...usual, width, height, colour, ...(at >= 0 && level > usual[2] ? usual : [])],
    ]),
  )

/**
 * From here on pictures arrive small. Whoever begins at the gate gets what the page builds from there. The
 * way to open the second file comes back: most pictures of statues that stand far off are first asked for behind the
 * door, and no visitor should wait for them. Whoever begins elsewhere has other things close by and gets
 * the second file at once.
 */
export function openSmallPictures({ url, rest, places }: Files, gate: boolean) {
  let opened = false
  const openRest = () => {
    if (opened) return
    opened = true
    openSmall(rest, everywhere(places), rest, false)
  }
  if (!url) return () => {}
  if (!gate) openRest()
  else {
    const here = atTheGate(places)
    const told = new Proxy(here, {
      get: (all, name: string) => (askedSmall.add(name), all[name]),
    })
    openSmall(url, told, rest)
  }
  return openRest
}
