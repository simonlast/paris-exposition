import type { Line, Span, Wanted } from './queue.ts'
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
 * Brings a file in this line, part after part, which to whoever reads it is one answer. It goes on coming while
 * nobody reads yet. `by` tells how much the part that begins there is missed.
 */
export const inLine =
  (line: Line, by: (at: number) => number): typeof fetch =>
  async (input, { headers, signal, cache } = {}) => {
    const url = String(input),
      range = /(\d+)-/.exec(new Headers(headers).get('Range') ?? '')
    let next = range ? Number(range[1]) : 0
    const coming: (Wanted & { full?: boolean })[] = []
    const ask = () => {
      const span: Span = [next, (next += part)]
      const one: (typeof coming)[number] = line.ask(url, by(span[0]), {
        span,
        past: cache === 'no-store',
        open: true,
      })
      one.bytes.catch(() => {})
      coming.push(one)
      void one.long.then((long) => ((one.full = long === part), more()))
    }
    // The next is asked for before one is there, as an answer takes a journey, but not before it is known that the
    // file goes on.
    const more = () => {
      if (coming.length === 1 && coming[0].full && !signal?.aborted) ask()
    }
    const stop = () => coming.forEach((one) => one.drop())
    signal?.addEventListener('abort', stop)
    ask()
    // To whoever reads it is an answer that was given up, as `fetch` has it.
    const why = (error: unknown) => (signal?.aborted ? signal.reason : error)
    const first = await coming[0].bytes.catch((error) => Promise.reject(why(error)))
    const body = new ReadableStream<Bytes>({
      start(out) {
        const go = async () => {
          for (let bytes = first; ; bytes = await coming[0].bytes) {
            if (bytes.length) out.enqueue(bytes)
            coming.shift()
            // Only the last one is shorter.
            if (bytes.length < part) break
            if (signal?.aborted) throw signal.reason
            more()
            if (!coming.length) ask()
          }
          stop()
          out.close()
        }
        // What has come but was not read by then is lost with it, and comes step by step.
        go().catch((error) => out.error(why(error)))
      },
      cancel: stop,
    })
    return new Response(body, { status: range ? 206 : 200 })
  }

/** Fetches the next part that the shelf lacks among the first `bytes`. False if there is none. */
export async function fetchHead(url: string, shelf: Keeps, bytes: number, line: Line, by: number) {
  const { n, all } = await partsOf(url, shelf)
  if (all || n * part >= bytes || !shelf.open()) return false
  const span: Span = [n * part, (n + 1) * part]
  const got = await line.ask(url, by, { span, past: true, open: true }).bytes
  // The last one of a file is shorter, and then nothing is left to fetch in advance.
  if (got.length !== part) return false
  shelf.put(nameOf(url, n), got)
  return true
}
