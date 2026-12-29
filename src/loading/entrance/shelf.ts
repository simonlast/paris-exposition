/**
 * The files of a ready-made entrance are far too many for a first visit. So they come once somebody is
 * inside, one after the other, and stay in the browser for the next time. Each is named by what is in
 * it, and one that a new release has left alone stays.
 */
const box = 'ready-made entrance'
const shelf = async () => (typeof caches === 'undefined' ? undefined : await caches.open(box))

/** A file from there, or else from the line. */
export async function found(url: string, ask?: RequestInit) {
  const kept = await shelf()
    .then((s) => s?.match(url))
    .catch(() => undefined)
  return kept ?? fetch(url, ask)
}

/** Whether all files of the entrance with this list are there. The list comes last. */
export const stands = async (list: string) =>
  !!(await shelf()
    .then((s) => s?.match(list))
    .catch(() => undefined))

/** The names that a list tells of. */
export const namesIn = (told: {
  numbers?: string
  files: string[]
  groups: [number, number, string?][]
}) => [
  ...new Set([told.numbers, ...told.files, ...told.groups.map(([, , name]) => name)].filter((n) => !!n)),
]

/** Fetches what is missing. Waits for a `quiet` moment before each file, as others need the line more. */
export async function fetchFor(list: string, quiet: () => Promise<unknown>) {
  const kept = await shelf()
  if (!kept || (await stands(list))) return
  const { quota = 0, usage = 0 } = await navigator.storage.estimate()
  if (quota - usage < 2e9) return
  const get = async (url: string) => {
    const answer = await fetch(url, { priority: 'low', cache: 'no-store' })
    if (!answer.ok) throw Error(`${answer.status} for ${url}`)
    return answer
  }
  await quiet()
  const last = await get(list)
  const text = last.clone().body!.pipeThrough(new DecompressionStream('gzip'))
  const all = namesIn(await new Response(text).json()).map((name) => new URL(name!, list).href)
  const there = new Set((await kept.keys()).map(({ url }) => url))
  for (const url of all) {
    if (there.has(url)) continue
    await quiet()
    await kept.put(url, await get(url))
  }
  await kept.put(list, last)
  const wanted = new Set([list, ...all])
  await Promise.all([...there].filter((url) => !wanted.has(url)).map((url) => kept.delete(url)))
}
