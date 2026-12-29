import { probe } from '../renderer/profiling.ts'
import { fetchFor, stands } from '../loading/entrance/shelf.ts'

declare const __ENTRANCE__: string
/** The list of its files, if this release has an entrance made ready (tools/entrance/made.mjs). */
const list =
  probe?.entranceList ?? (typeof __ENTRANCE__ === 'undefined' ? undefined : __ENTRANCE__ || undefined)
const address = () => list && new URL(list, document.baseURI).href

/** Where the ready-made entrance lies, once an earlier visit has left all of it in the browser. */
export async function entranceKept() {
  if (probe?.entrance) return probe.entrance
  const at = address()
  return at && (await stands(at)) ? at : undefined
}

/** Fetches it for the next visit. */
export function keepEntrance(quiet: () => boolean) {
  const at = address()
  const saves = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData
  if (!at || saves) return
  const pause = (ms: number) => new Promise((done) => setTimeout(done, ms))
  // Whoever never stands still gets it too, only slower.
  const wait = async () => {
    for (let k = 0; k < 20 && !quiet(); k++) await pause(500)
  }
  void pause(10_000)
    .then(() => fetchFor(at, wait))
    .catch((error: unknown) => console.warn('No entrance for the next visit', error))
}
