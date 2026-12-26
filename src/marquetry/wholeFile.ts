import type { Shelf } from './shelf.ts'

// A browser keeps no file in its own store that would take more than an eighth of it, some 40 MB.
// So whole files that are asked for again on every visit go to the shelf, in parts of this size.
const part = 1 << 20
type Bytes = Uint8Array<ArrayBuffer>
const nameOf = (url: string, i: number) => `${url} whole ${i}`

/** A file as it comes, from the shelf if all of it lies there. Otherwise it goes there on its way. */
export async function wholeFile(
  url: string,
  shelf?: Pick<Shelf, 'has' | 'get' | 'put' | 'open'>,
  init: RequestInit = {},
  bring: typeof fetch = fetch,
): Promise<ReadableStream<Bytes>> {
  const told = await shelf?.get(nameOf(url, -1), 8)
  const size = told ? new Float64Array(told.slice().buffer)[0] : 0
  const parts = Math.ceil(size / part)
  const sizeOf = (i: number) => Math.min(part, size - i * part)
  const all = Array.from({ length: parts }, (_, i) => shelf!.has(nameOf(url, i), sizeOf(i)))
  if (parts && all.every(Boolean)) {
    let i = 0
    return new ReadableStream({
      async pull(out) {
        if (i === parts) return out.close()
        const bytes = await shelf!.get(nameOf(url, i), sizeOf(i))
        // The shelf forgets a spoilt part, so the next visit fetches the file again.
        if (!bytes) return out.error(Error('A part of a kept file is spoilt'))
        i++
        out.enqueue(bytes)
      },
    })
  }
  const keeps = !!shelf?.open()
  const { ok, status, body } = await bring(url, { ...init, ...(keeps && { cache: 'no-store' }) })
  if (!ok || !body) throw Error(`${status} for ${url}`)
  if (!keeps) return body
  const held = new Uint8Array(part)
  let long = 0,
    i = 0,
    sum = 0
  const put = () => {
    if (long) shelf!.put(nameOf(url, i++), held.slice(0, long))
    long = 0
  }
  return body.pipeThrough(
    new TransformStream<Bytes, Bytes>({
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
      // Only a file that came to its end is known to be there.
      flush() {
        put()
        shelf!.put(nameOf(url, -1), new Uint8Array(Float64Array.of(sum).buffer))
      },
    }),
  )
}
