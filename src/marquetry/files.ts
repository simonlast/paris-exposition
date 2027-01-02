// Fetches packed files in a worker. A page has only so much memory and so many requests, so
// few files come at a time, and one that fails is asked for again.
import { spent } from './handed.ts'
import { gunzip } from './inflate.ts'

const pauses = [400, 1200, 3000]
// An answer that never ends would hold up for ever whatever waits for it, and nobody would ask
// again. After so many milliseconds without a byte it is given up like one that failed. One that only waits
// behind others looks the same from here, so as long as anything else comes it has three times as long.
const longest = 20000
// Parts that follow each other in a file and wait for their turn travel as one, up to so many bytes.
// More would hold up what is asked for next on a slow line.
const together = 400_000
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms))

/**
 * Unpacks a small part of a file. A browser can do it as well, but each time it leaves a stream, an
 * answer and a file behind, which look small to it, so it clears them away late. With a hundred
 * parts a second they come to hundreds of megabytes.
 */
export const unpackSmall = (packed: Uint8Array<ArrayBuffer>) =>
  new Promise<Uint8Array<ArrayBuffer>>((done) => done(gunzip(packed)))

export async function unpack(packed: BlobPart | ReadableStream<Uint8Array<ArrayBuffer>>) {
  const stream = packed instanceof ReadableStream ? packed : new Blob([packed]).stream()
  const plain = stream.pipeThrough(new DecompressionStream('gzip'))
  return new Uint8Array(await new Response(plain).arrayBuffer())
}

/**
 * Fetches and unpacks files, at most `most` at a time, in the order they are asked for. With
 * `span` it brings only the bytes from the first up to the second, still packed. With `past`
 * those go past the browser's own store, as whoever asks keeps them. While `rush` is on, parts that
 * were on their way wait and go on after it, and what is asked for now has the line for itself.
 *
 * An answer takes a third of a second to set out however little it brings, so many small ones leave
 * most of the line empty. So whoever's turn it is takes along those who wait for what lies next to it.
 */
export function fetcher(most: number, pause = wait, patience = longest) {
  type Part = {
    url: string
    span: [from: number, to: number]
    past: boolean
    done: (bytes: Uint8Array<ArrayBuffer>) => void
    failed: (error: unknown) => void
  }
  type Come = { bytes: Uint8Array<ArrayBuffer>; count: number }
  /** Who waits for a turn, and with a part also for somebody in a hurry who needs it. */
  type Waits = { turn: () => void; part?: Part; paused?: Paused }
  type Paused = { url: string; span: [from: number, to: number]; go: () => void }
  let line: Waits[] = []
  let busy = 0,
    room = most
  // While all else waits: whoever does, and how many parts are on the line.
  let rush: { over: Promise<void>; end: () => void } | undefined
  let rushing = 0
  // Where parts begin that it needs, also of those that are only about to wait.
  let called: [url: string, at: number][] = []
  const paused = new Set<Paused>()
  // Whether only what is asked for from now on goes, and the parts from before that, which wait for it.
  let alone = false
  const live = new Map<[from: number, to: number], string>(),
    late = new Set<[from: number, to: number]>()
  const putOff = Symbol('put off')
  let stops = new Set<AbortController>()
  // When the last byte of any file came.
  let heard = 0
  async function once(
    url: string,
    span?: [from: number, to: number],
    past = false,
    come?: Come,
  ): Promise<Uint8Array<ArrayBuffer>> {
    const headers = span && { Range: `bytes=${span[0] + come!.count}-${span[1] - 1}` }
    const stop = new AbortController(),
      given = new AbortController()
    const signal = AbortSignal.any([given.signal, stop.signal])
    let own = performance.now()
    const hear = () => (own = heard = performance.now())
    const watch = setInterval(() => {
      const now = performance.now()
      if (now - Math.max(own, heard) > patience || now - own > 3 * patience)
        given.abort(new DOMException('Nothing came any more', 'TimeoutError'))
    }, patience / 4)
    const priority = rush && span ? 'high' : 'auto'
    if (span && !rush) stops.add(stop)
    // The browser's own store hands out parts of a file one after the other (shelf.ts).
    const cache = span && past ? 'no-store' : 'default'
    try {
      const answer = await fetch(url, { headers, signal, cache, priority })
      hear()
      return await read(answer, hear, url, span, come)
    } catch (error) {
      if (!stop.signal.aborted || !span) throw error
      if (!rush && late.has(span)) throw putOff
      const early = !!rush && (await turn(url, span))
      if (!early && late.has(span)) throw putOff
      if (early) rushing++
      return await once(url, span, past, come).finally(() => early && rushing--)
    } finally {
      clearInterval(watch)
      stops.delete(stop)
    }
  }
  /** Waits for the end of the rush, or until somebody in a hurry needs this part, and tells which. */
  async function turn(url: string, span: [from: number, to: number]) {
    if (called.some(([other, at]) => other === url && span[0] <= at && at < span[1])) return true
    let go = () => {}
    const woken = new Promise<boolean>((done) => (go = () => done(true)))
    const one = { url, span, go }
    paused.add(one)
    const early = await Promise.race([rush!.over.then(() => false), woken])
    paused.delete(one)
    return early
  }
  async function read(
    answer: Response,
    hear: () => void,
    url: string,
    span?: [from: number, to: number],
    come?: Come,
  ) {
    if (!answer.ok || !answer.body) throw Error(`${answer.status} for ${url}`)
    const body = answer.body as ReadableStream<Uint8Array<ArrayBuffer>>
    if (!span) {
      const heeded = new TransformStream<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>>({
        transform(bytes, on) {
          hear()
          on.enqueue(bytes)
        },
      })
      return unpack(body.pipeThrough(heeded))
    }
    // A server that knows nothing of parts sends the whole file.
    let skip = answer.status === 206 ? 0 : span[0] + come!.count
    const { bytes } = come!
    const reader = body.getReader()
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      hear()
      const some = value.subarray(skip, skip + bytes.length - come!.count)
      skip = Math.max(0, skip - value.length)
      bytes.set(some, come!.count)
      come!.count += some.length
    }
    if (come!.count !== bytes.length) throw Error(`${come!.count} of ${bytes.length} bytes of ${url}`)
    return bytes
  }
  async function fetched(
    url: string,
    span?: [from: number, to: number],
    past = false,
    waits = false,
  ): Promise<Uint8Array<ArrayBuffer>> {
    if (rush && span) {
      rushing++
      return again(url, span, past).finally(() => rushing--)
    }
    if (busy < room && !waits) busy++
    else {
      const what = await queued(url, span, past)
      if (what === 'hurry') {
        rushing++
        return again(url, span, past).finally(() => rushing--)
      }
      // It came along with another.
      if (what !== 'turn') return what
    }
    const [whole, along] = span ? company(url, span, past) : [span, []]
    const come = whole && { bytes: new Uint8Array(whole[1] - whole[0]), count: 0 }
    let waitsAgain = false
    const own = ([from, to]: [number, number]) => come!.bytes.slice(from - whole![0], to - whole![0])
    if (whole) {
      live.set(whole, url)
      // It was put off already, and goes now as nobody else needs the line.
      if (alone && late.has(span!)) late.add(whole)
    }
    try {
      if (rush && whole) await turn(url, whole)
      const bytes = await again(url, whole, past, come)
      if (!along.length) return bytes
      for (const { part } of along) part!.done(own(part!.span))
      const mine = own(span!)
      spent(bytes.buffer)
      return mine
    } catch (error) {
      if (error !== putOff) {
        for (const { part } of along) part!.failed(error)
        throw error
      }
      // What has come whole of several that go together is not fetched again.
      const there = ([, to]: [number, number]) => whole![0] + come!.count >= to
      for (const one of along)
        if (there(one.part!.span)) one.part!.done(own(one.part!.span))
        else {
          if (late.has(whole!)) late.add(one.part!.span)
          line.push(one)
          paused.add(one.paused!)
        }
      if (there(span!)) return own(span!)
      if (late.has(whole!)) late.add(span!)
      waitsAgain = true
      // It goes to the end of the line, and another gets its place.
      return fetched(url, span, past, true)
    } finally {
      if (whole) {
        live.delete(whole)
        if (whole !== span || !waitsAgain) late.delete(whole)
      }
      busy--
      fill()
    }
  }
  /** Takes those out of the line whose parts lie next to this one, and tells how far all reach. */
  function company(
    url: string,
    span: [from: number, to: number],
    past: boolean,
  ): [whole: [from: number, to: number], along: Waits[]] {
    let [from, to] = span
    const along: Waits[] = []
    // While few may be on the line at all, they are to stay small.
    if (room < most) return [span, along]
    const begins = new Map<number, Waits>(),
      ends = new Map<number, Waits>()
    for (const one of line) {
      const { part } = one
      if (part?.url === url && part.past === past && late.has(part.span) === late.has(span)) {
        begins.set(part.span[0], one)
        ends.set(part.span[1], one)
      }
    }
    for (;;) {
      const next = begins.get(to) ?? ends.get(from)
      if (!next || next.part!.span[1] - next.part!.span[0] + to - from > together) break
      from = Math.min(from, next.part!.span[0])
      to = Math.max(to, next.part!.span[1])
      along.push(next)
    }
    if (along.length) {
      const gone = new Set(along)
      line = line.filter((one) => !gone.has(one))
      for (const one of along) paused.delete(one.paused!)
    }
    return [[from, to], along]
  }
  function fill() {
    while (busy < room && line.length) {
      const i = late.size ? line.findIndex(({ part }) => !part || !late.has(part.span)) : 0
      if (i < 0 && alone) return
      busy++
      line.splice(Math.max(0, i), 1)[0].turn()
    }
  }
  /**
   * Waits for its turn, or until somebody in a hurry needs this part, and tells which. If another
   * brings it along, that is the answer.
   */
  function queued(url: string, span: [from: number, to: number] | undefined, past: boolean) {
    return new Promise<'turn' | 'hurry' | Uint8Array<ArrayBuffer>>((done, failed) => {
      const mine: (typeof line)[number] = {
        turn: () => {
          if (one) paused.delete(one)
          done('turn')
        },
        ...(span && { part: { url, span, past, done, failed } }),
      }
      const go = () => {
        line = line.filter((other) => other !== mine)
        paused.delete(one!)
        late.delete(span!)
        done('hurry')
      }
      const one = span && { url, span, go }
      if (one) paused.add(one)
      mine.paused = one
      line.push(mine)
      fill()
    })
  }
  async function again(
    url: string,
    span?: [from: number, to: number],
    past = false,
    // What came of a part before it broke off stays, and only the rest is asked for.
    come = span && { bytes: new Uint8Array(span[1] - span[0]), count: 0 },
  ) {
    for (const ms of pauses)
      try {
        return await once(url, span, past, come)
      } catch (error) {
        if (error === putOff) throw error
        console.warn(`Asking again for ${url}: ${error}`)
        await pause(ms)
      }
    return once(url, span, past, come)
  }
  return Object.assign(fetched, {
    rush(on: boolean) {
      if (on === !!rush) return
      if (!on) {
        rush!.end()
        rush = undefined
        called = []
        return
      }
      let end = () => {}
      const over = new Promise<void>((done) => (end = done))
      rush = { over, end }
      const some = stops
      stops = new Set()
      for (const stop of some) stop.abort()
    },
    /** How many files may come at a time from now on, never more than at first. */
    atATime(files: number) {
      room = Math.min(most, files)
      fill()
    },
    /**
     * With `true` what is asked for from now on has the line for itself. Parts that were on it break off, and
     * they wait with all that waited already until it is over. `wake` lets one of them go with the others.
     */
    alone(on: boolean) {
      if (!on && !alone) return
      alone = on
      if (!on) {
        late.clear()
        return fill()
      }
      for (const { part } of line) if (part) late.add(part.span)
      for (const span of live.keys()) late.add(span)
      const some = stops
      stops = new Set()
      for (const stop of some) stop.abort()
    },
    /** Whether parts wait for the end of that. */
    waits: () => late.size > 0,
    /** Lets a part go on that waits, by where it or anything in it begins. */
    wake(url: string, at: number) {
      const isIt = (of: string, [from, to]: [number, number]) => of === url && from <= at && at < to
      if (late.size) {
        for (const [span, of] of live) if (isIt(of, span)) late.delete(span)
        const i = line.findIndex(({ part }) => part && isIt(part.url, part.span))
        if (i >= 0 && late.delete(line[i].part!.span)) {
          line.unshift(...line.splice(i, 1))
          fill()
        }
      }
      if (!rush) return
      called.push([url, at])
      for (const { url: other, span, go } of [...paused])
        if (other === url && span[0] <= at && at < span[1]) go()
    },
    /** How many parts that were asked for since then are on the line. */
    rushing: () => rushing,
  })
}
