import type { Shelf } from './shelf.ts'

// A browser keeps no file in its own store that would take more than an eighth of it, some 40 MB.
// So whole files that are asked for again on every visit go to the shelf, in parts of this size.
// Whatever part of one has come stays there, and the rest is fetched from there on.
const part = 1 << 20
type Bytes = Uint8Array<ArrayBuffer>
type Keeps = Pick<Shelf, 'has' | 'get' | 'put' | 'open'>
const nameOf = (url: string, i: number) => `${url} whole ${i}`

/** How many parts of a file lie on the shelf one behind the other, and whether that is all. */
async function partsOf(url: string, shelf: Keeps) {
  const told = await shelf.get(nameOf(url, -1), 8)
  // Only of a file that came to its end is the size known.
  const size = told && new Float64Array(told.slice().buffer)[0]
  const sizeOf = (i: number) => (size === undefined ? part : Math.min(part, size - i * part))
  let n = 0
  while (sizeOf(n) > 0 && shelf.has(nameOf(url, n), sizeOf(n))) n++
  return { n, sizeOf, all: size !== undefined && sizeOf(n) <= 0 }
}

/** A file as it comes, as much of it from the shelf as lies there. The rest goes there on its way. */
export async function wholeFile(
  url: string,
  shelf?: Keeps,
  init: RequestInit = {},
  bring: typeof fetch = fetch,
): Promise<ReadableStream<Bytes>> {
  const { n, sizeOf, all } = shelf ? await partsOf(url, shelf) : { n: 0, sizeOf: () => 0, all: false }
  const keeps = !!shelf?.open()
  // It is asked for before the first parts are read, as an answer takes a journey.
  const rest = all
    ? undefined
    : bring(url, {
        ...init,
        ...((keeps || n) && { cache: 'no-store' }),
        ...(n && { headers: { Range: `bytes=${n * part}-` } }),
      })
  rest?.catch(() => {})
  if (!n) {
    const { ok, status, body } = await rest!
    if (!ok || !body) throw Error(`${status} for ${url}`)
    return keeps ? body.pipeThrough(putting(url, shelf!, 0)) : body
  }
  let i = 0,
    reader: ReadableStreamDefaultReader<Bytes> | undefined
  return new ReadableStream<Bytes>({
    async pull(out) {
      if (i < n) {
        const bytes = await shelf!.get(nameOf(url, i), sizeOf(i))
        // The shelf forgets a spoilt part, so the next visit fetches the file from there on.
        if (!bytes) throw Error('A part of a kept file is spoilt')
        i++
        return out.enqueue(bytes)
      }
      if (!rest) return out.close()
      if (!reader) {
        const { ok, status, body } = await rest
        // It broke off right at its end.
        if (status === 416) return out.close()
        if (!ok || !body) throw Error(`${status} for ${url}`)
        // A server that knows nothing of parts sends the whole file.
        const after = status === 206 ? body : body.pipeThrough(without(n * part))
        reader = (keeps ? after.pipeThrough(putting(url, shelf!, n)) : after).getReader()
      }
      const { done, value } = await reader.read()
      if (done) out.close()
      else out.enqueue(value)
    },
    async cancel(why) {
      await (reader ?? (await rest)?.body)?.cancel(why)
    },
  })
}

/**
 * The same, but it goes on coming while nobody reads yet. A browser takes only so much of an answer that
 * waits to be read, and then the line stands still.
 */
export function atOnce(stream: ReadableStream<Bytes>): ReadableStream<Bytes> {
  const reader = stream.getReader()
  return new ReadableStream<Bytes>({
    start(out) {
      const go = async () => {
        for (;;) {
          const { done, value } = await reader.read()
          if (done) return out.close()
          out.enqueue(value)
        }
      }
      // What has come but was not read by then is lost with it, and comes step by step.
      go().catch((error) => out.error(error))
    },
    cancel: (why) => reader.cancel(why),
  })
}

/** Puts a file down from this part on as it passes. */
function putting(url: string, shelf: Keeps, i: number) {
  const held = new Uint8Array(part)
  let long = 0,
    sum = i * part
  const put = () => {
    if (long) shelf.put(nameOf(url, i++), held.slice(0, long))
    long = 0
  }
  return new TransformStream<Bytes, Bytes>({
    transform(bytes, out) {
      for (let at = 0; at < bytes.length;) {
        const some = bytes.subarray(at, at + part - long)
        held.set(some, long)
        long += some.length
        at += some.length
        if (long === part) put()
      }
      sum += bytes.length
      out.enqueue(bytes)
    },
    flush() {
      put()
      shelf.put(nameOf(url, -1), new Uint8Array(Float64Array.of(sum).buffer))
    },
  })
}
const without = (first: number) =>
  new TransformStream<Bytes, Bytes>({
    transform(bytes, out) {
      const from = Math.min(first, bytes.length)
      first -= from
      if (from < bytes.length) out.enqueue(bytes.subarray(from))
    },
  })

/**
 * An answer that breaks off goes on from where it stopped, up to so many times. Otherwise all that was
 * still to come of a large file is asked for step by step, and those who wait for it notice.
 */
export const lasting =
  (bring: typeof fetch = fetch, pauses = [200, 1000, 3000]): typeof fetch =>
  async (url, init = {}) => {
    const [, first = 0, last = ''] =
      /(\d+)-(\d*)/.exec(new Headers(init.headers).get('Range') ?? '') ?? []
    const answer = await bring(url, init)
    if (!answer.ok || !answer.body) return answer
    const { status, headers } = answer
    let at = status === 206 ? Number(first) : 0,
      reader = answer.body.getReader() as ReadableStreamDefaultReader<Bytes>
    const left = [...pauses]
    const body = new ReadableStream<Bytes>({
      async pull(out) {
        for (;;)
          try {
            const { done, value } = await reader.read()
            if (done) return out.close()
            at += value.length
            return out.enqueue(value)
          } catch (error) {
            const pause = left.shift()
            // Whoever stops it wants no more.
            if (init.signal?.aborted || pause === undefined) throw error
            console.warn(`Going on at ${at} of ${url}: ${error}`)
            await new Promise((done) => setTimeout(done, pause))
            const from = at
            // Where the line is still gone, the next try comes after the next pause.
            const more = await bring(url, {
              ...init,
              headers: { Range: `bytes=${from}-${last}` },
            }).catch(() => undefined)
            // It broke off right at its end.
            if (more?.status === 416) return out.close()
            if (!more?.ok || !more.body) continue
            reader = (more.status === 206 ? more.body : more.body.pipeThrough(without(from))).getReader()
          }
      },
      cancel: (why) => reader.cancel(why),
    })
    return new Response(body, { status, headers })
  }

/**
 * Asks for the first `bytes` of a file at once, and for the rest only `until` something has come that
 * is needed sooner. To whoever reads it that is one answer.
 */
export const inTwo =
  (bytes: number, until: Promise<unknown>, bring: typeof fetch = fetch): typeof fetch =>
  async (url, init = {}) => {
    const from = Number(/\d+/.exec(new Headers(init.headers).get('Range') ?? '')?.[0] ?? 0)
    const ask = (Range: string, more?: RequestInit) =>
      bring(url, { ...init, ...more, headers: { Range } })
    const head = from < bytes ? await ask(`bytes=${from}-${bytes - 1}`) : undefined
    // A server that knows nothing of parts sends all of it, and one that fails says so.
    if (head && head.status !== 206) return head
    let reader = head?.body?.getReader(),
      free = false,
      last = false
    until.then(
      () => (free = true),
      () => (free = true),
    )
    const body = new ReadableStream<Bytes>({
      async pull(out) {
        while (true) {
          const { done, value } = (await reader?.read()) ?? { done: true }
          if (!done) return out.enqueue(value!)
          if (last) return out.close()
          if (!free) {
            await Promise.race([until.catch(() => {}), new Promise((done) => setTimeout(done, 5000))])
            // Nothing is wrong with the line, so nobody should give it up as silent.
            if (!free) return out.enqueue(new Uint8Array(0))
          }
          last = true
          const rest = await ask(`bytes=${Math.max(from, bytes)}-`, { priority: 'low' })
          // The first part was all of it.
          if (rest.status === 416) return out.close()
          if (!rest.ok || !rest.body) throw Error(`${rest.status} for ${url}`)
          reader = (
            rest.status === 206 ? rest.body : rest.body.pipeThrough(without(Math.max(from, bytes)))
          ).getReader()
        }
      },
      cancel: (why) => reader?.cancel(why),
    })
    return new Response(body, { status: 206 })
  }

/** For the rest of a file in two: has its end wait once more, from `bytes` on. */
export const thenInTwo =
  (bytes: number, until: Promise<unknown>, bring: typeof fetch = fetch): typeof fetch =>
  (url, init = {}) => {
    const open = new Headers(init.headers).get('Range')?.endsWith('-')
    return (open ? inTwo(bytes, until, bring) : bring)(url, init)
  }

/**
 * What begins at `bytes` or later goes in front of all else, and only a few others are on the line beside it:
 * `atATime` says how many may be. With all of them the end of a file of outlines took 18 s where alone it takes
 * half a second. That lasts until it is through, and for so many milliseconds at the most: a slow line has to
 * serve those who walk.
 */
export function inFront(
  bytes: number,
  atATime: (many: number) => void,
  bring: typeof fetch = fetch,
  { few = 6, briefly = 3000 } = {},
): typeof fetch {
  let latest = 0
  return async (url, init = {}) => {
    const from = Number(/\d+/.exec(new Headers(init.headers).get('Range') ?? '')?.[0] ?? 0)
    if (from < bytes) return bring(url, init)
    const mine = ++latest
    // One that ends late must not let all go while the next is on the line.
    const over = () => mine === latest && atATime(Infinity)
    atATime(few)
    setTimeout(over, briefly)
    try {
      const { body, status, headers } = await bring(url, { ...init, priority: 'high' })
      if (!body) over()
      const through = new TransformStream<Bytes, Bytes>({ flush: () => void over() })
      return new Response(body && (body as ReadableStream<Bytes>).pipeThrough(through), {
        status,
        headers,
      })
    } catch (error) {
      over()
      throw error
    }
  }
}

/** Fetches the next part that the shelf lacks among the first `bytes`. False if there is none. */
export async function fetchHead(
  url: string,
  shelf: Keeps,
  bytes: number,
  init: RequestInit = {},
  bring: typeof fetch = fetch,
) {
  const { n, all } = await partsOf(url, shelf)
  if (all || n * part >= bytes || !shelf.open()) return false
  const headers = { Range: `bytes=${n * part}-${(n + 1) * part - 1}` }
  const answer = await bring(url, { ...init, cache: 'no-store', headers })
  if (answer.status !== 206) return false
  const got = new Uint8Array(await answer.arrayBuffer())
  // The last one of a file is shorter, and then nothing is left to fetch in advance.
  if (got.length !== part) return false
  shelf.put(nameOf(url, n), got)
  return true
}
