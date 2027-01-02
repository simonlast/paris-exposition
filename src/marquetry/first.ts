import type { Drawn } from './drawn.ts'

/** The steps that are needed of each shape, by where its head lies in the library. */
export type Steps = Map<number, number[]>
/** What a view is known to need. */
export type Known = {
  steps: Steps
  /** Instead of whole steps the file of a place has only what is drawn there (drawn.ts). */
  drawn?: Drawn
  /** Which such file that is. */
  of?: number
}

/** What a file hands out while it still comes. */
export type Coming = {
  /** Ends once the last part is there, or the file broke off. */
  whole: Promise<void>
  /** A packed part, once it is there, or nothing if the file broke off before it. */
  part(i: number): Promise<Uint8Array<ArrayBuffer> | undefined> | undefined
  /** How many bytes of the file there are up to the end of a part. */
  ends(i: number): number
}
type Line = ReadableStream<Uint8Array<ArrayBuffer>>

/**
 * Any file that tells first which parts it has, and then has them one behind the other. Gives up on
 * a line that is silent for `patience` milliseconds.
 */
export async function readParts<Told extends { parts: number[] }>(
  stream: Line,
  patience = 20_000,
  /** What it tells may be packed. */
  unpack: (bytes: Uint8Array<ArrayBuffer>) => Uint8Array | Promise<Uint8Array> = (bytes) => bytes,
) {
  const reader = stream.getReader()
  let rest = new Uint8Array(0)
  async function more() {
    let timer: ReturnType<typeof setTimeout> | undefined
    const silent = new Promise<never>((_, fail) => {
      timer = setTimeout(() => fail(Error('The line is silent')), patience)
    })
    try {
      const { done, value } = await Promise.race([reader.read(), silent])
      if (done) throw Error('The file ended early')
      return value
    } finally {
      clearTimeout(timer)
    }
  }
  /** The next so many bytes, in an array of their own. */
  async function next(size: number) {
    const out = new Uint8Array(size)
    for (let at = 0; ;) {
      const some = rest.subarray(0, size - at)
      out.set(some, at)
      rest = rest.subarray(some.length)
      at += some.length
      if (at === size) return out
      rest = await more()
    }
  }
  const [long] = new Uint32Array((await next(4)).buffer)
  const told: Told = JSON.parse(new TextDecoder().decode(await unpack(await next(long))))
  const { parts } = told
  const order = parts.map((size) => {
    let done = (_?: Uint8Array<ArrayBuffer>) => {}
    const bytes = new Promise<Uint8Array<ArrayBuffer> | undefined>((give) => (done = give))
    return { size, bytes, done }
  })
  const whole = (async () => {
    let broken = false
    for (const { size, done } of order)
      done(
        broken
          ? undefined
          : await next(size).catch((error) => {
              broken = true
              // Whoever goes elsewhere lets go of it, and nothing is wrong then.
              if (error?.name !== 'AbortError')
                console.warn(`The first view comes block by block: ${error}`)
              reader.cancel().catch(() => {})
              return undefined
            }),
      )
  })()
  const ends = (i: number) => parts.slice(0, i + 1).reduce((a, b) => a + b, 4 + long)
  return { told, whole, part: (i: number) => order[i]?.bytes, ends }
}
