// Lines drop. What did not arrive is asked for again, a little later each time, so that
// one lost file does not end the visit.
const pauses = [400, 1200, 3000]
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** Do what may fail for want of a good line, up to four times. */
export async function again<R>(get: () => Promise<R>, waits = pauses): Promise<R> {
  for (const wait of waits)
    try {
      return await get()
    } catch (error) {
      console.warn('Asking again', error)
      await pause(wait)
    }
  return get()
}

// The browser refuses what is asked for once too much waits, however large the machine is
// (ERR_INSUFFICIENT_RESOURCES). The opening wants about a hundred files at one moment, and
// the development server adds a file for each module.
const atOnce = few(32)

/** A file, all of it. One that the host does not have comes back as such, not as a failure. */
export const arrive = (url: string | URL, waits?: number[], ask?: HeadersInit) =>
  again(
    () =>
      atOnce(async () => {
        const response = await fetch(url, { headers: ask })
        if (response.status >= 500 || response.status === 429)
          throw Error(`${response.status} for ${url}`)
        // A line can also drop half way, so the file counts only once it is whole.
        const { status, headers } = response
        return new Response(response.ok ? await response.blob() : null, { status, headers })
      }),
    waits,
  )

/** A packed file, unpacked. */
export async function unzip(url: string | URL) {
  const response = await arrive(url)
  if (!response.ok) throw Error('Cannot load ' + url)
  // Some servers say so and the browser unpacks it.
  if (response.headers.get('content-encoding') === 'gzip')
    return new Uint8Array(await response.arrayBuffer())
  const file = await response.blob()
  // There can be too little memory for a moment, while much else comes.
  return again(async () => {
    const plain = file.stream().pipeThrough(new DecompressionStream('gzip'))
    return new Uint8Array(await new Response(plain).arrayBuffer())
  })
}

/** Lets only so many pieces of work run at a time. The others wait in the order they came. */
export function few(most: number) {
  const line: (() => void)[] = []
  let busy = 0
  return async <R>(work: () => Promise<R>): Promise<R> => {
    if (busy < most) busy++
    else await new Promise<void>((resolve) => line.push(resolve))
    try {
      return await work()
    } finally {
      const next = line.shift()
      if (next) next()
      else busy--
    }
  }
}
