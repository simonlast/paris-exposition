import { spent } from './handed.ts'
import { unpack } from './files.ts'

// One line for all that a page fetches: pieces of shapes, pictures, squares of shade. Each says how much it is missed,
// in the same measure, and what is missed most goes first. Nothing else decides. If something is missed much more than
// what is on its way, the least of that breaks off, keeps what has come, and goes on when its turn is there again.
//
// How much may be on its way is bound by bytes. More would keep a browser busy with what was asked for a moment ago,
// whatever is missed now; less leaves the line idle, as an answer takes a while to set out.

/** A part of a file, or all of it. */
export type Span = [from: number, to: number]
export type How = {
  span?: Span
  past?: boolean
  /** The file may end before the span does, and then it brings what there is. */
  open?: boolean
}
export type Wanted = {
  bytes: Promise<Uint8Array<ArrayBuffer>>
  /** How many bytes it will have, as soon as its answer tells, and none if it doesn't come. */
  long: Promise<number>
  /** How much it is missed by now. */
  rank: (by: number) => void
  /** Nobody wants it any more. */
  drop: () => void
}
export type Line = {
  told?(): unknown
  /** With `span` it brings those bytes only, and with `past` they go past the browser's own store, as whoever asks keeps them. */
  ask: (url: string, by: number, how?: How) => Wanted
  /** All that was asked for up to now is missed this much less: somebody has gone elsewhere. */
  behind: (share: number) => void
  /** What is missed less than this waits until it is told otherwise. */
  floor: (by: number) => void
}

type Item = {
  url: string
  span?: Span
  past: boolean
  open: boolean
  by: number
  /** When it was asked for, for those that are missed alike. */
  at: number
  /** Whether nobody wants it any more. */
  gone?: boolean
  told: (long: number) => void
  done: (bytes: Uint8Array<ArrayBuffer>) => void
  failed: (error: unknown) => void
}
/** One request: a few items that lie next to each other. */
type Trip = {
  items: Item[]
  url: string
  from: number
  /** How long it is, once that is known, and a guess before. */
  long: number
  known: boolean
  came: Uint8Array<ArrayBuffer>[]
  count: number
  stop?: AbortController
  tries: number
}

const pauses = [400, 1200, 3000]
// Without a byte for so many milliseconds an answer is given up like one that failed. One that only waits behind others
// looks the same from here, so as long as anything else comes it has three times as long.
const patience = 20000
// Parts that follow each other travel as one, up to so many bytes: a third of a second goes by before an answer sets out,
// however little it brings.
const together = 400_000
// What is missed so many times as much goes ahead of the rest also on the line.
const sooner = 8
const guess = 300_000
/** Nothing is wrong then, so it goes by the name of a fetch that was called off. */
export class Dropped extends Error {
  name = 'AbortError'
}

export function lineOf({
  flight = 4_000_000,
  /** What keeps the line full by itself. Beside what is missed much more no more than that is on its way. */
  fills = flight / 4,
  most = 96,
  pause = (ms) => new Promise((done) => setTimeout(done, ms)),
  waits = patience,
}: {
  flight?: number
  fills?: number
  most?: number
  pause?: (ms: number) => Promise<unknown>
  waits?: number
} = {}): Line {
  let waiting: (Item | Trip)[] = []
  const going = new Set<Trip>()
  let asked = 0,
    planned = false,
    heard = 0,
    floor = 0
  const isTrip = (one: Item | Trip): one is Trip => 'items' in one
  const byOf = (one: Item | Trip) =>
    isTrip(one) ? Math.max(0, ...one.items.map(({ by }) => by)) : one.by
  const atOf = (one: Item | Trip) => (isTrip(one) ? one.items[0].at : one.at)
  const left = ({ long, count }: Trip) => Math.max(0, long - count)
  /** How much may be on its way while this goes as well. */
  const roomFor = (by: number) =>
    [...going].some((other) => byOf(other) > sooner * by) ? fills : flight
  /** What is on its way, but for what is missed much less than this. */
  const ahead = (by: number) => {
    const some = [...going].filter((other) => sooner * byOf(other) >= by)
    return { bytes: some.reduce((sum, trip) => sum + left(trip), 0), count: some.length }
  }

  /** All that comes in one moment is put in order before the first of it sets out. */
  function plan() {
    if (planned) return
    planned = true
    queueMicrotask(() => {
      planned = false
      go()
    })
  }
  function go() {
    // The one that is missed most stands last.
    waiting.sort((a, b) => byOf(a) - byOf(b) || atOf(b) - atOf(a))
    while (waiting.length) {
      const next = waiting.at(-1)!,
        by = byOf(next)
      if (by < floor) break
      const { bytes, count } = ahead(by)
      if (count >= most || bytes >= roomFor(by)) break
      waiting.pop()
      const trip = isTrip(next) ? next : tripOf(next)
      going.add(trip)
      void run(trip)
    }
    // What is missed much less than others breaks off, as long as the line stays full without it.
    for (;;) {
      if (going.size < 2) return
      const least = [...going].reduce((a, b) => (byOf(b) < byOf(a) ? b : a))
      const room = roomFor(byOf(least))
      const rest = [...going].reduce((sum, trip) => sum + (trip === least ? 0 : left(trip)), 0)
      if (going.size <= most && (room === flight || rest < room)) return
      putBack(least)
    }
  }
  function putBack(trip: Trip) {
    going.delete(trip)
    trip.stop?.abort()
    trip.stop = undefined
    // It stands where it belongs at once.
    waiting.unshift(trip)
    waiting.sort((a, b) => byOf(a) - byOf(b) || atOf(b) - atOf(a))
  }
  /** Takes along those that lie next to it and are missed about as much. */
  function tripOf(item: Item): Trip {
    const trip = { url: item.url, came: [], count: 0, tries: 0 }
    if (!item.span) return { ...trip, items: [item], from: 0, long: guess, known: false }
    let [from, to] = item.span
    const items = [item]
    const begins = new Map<number, Item>(),
      ends = new Map<number, Item>()
    for (const one of waiting)
      if (!isTrip(one) && one.span && !one.open && one.url === item.url && one.past === item.past)
        if (!item.open && one.by * sooner >= item.by) {
          begins.set(one.span[0], one)
          ends.set(one.span[1], one)
        }
    for (;;) {
      const next = begins.get(to) ?? ends.get(from)
      if (!next || next.span![1] - next.span![0] + to - from > together) break
      from = Math.min(from, next.span![0])
      to = Math.max(to, next.span![1])
      items.push(next)
    }
    if (items.length > 1) {
      const gone = new Set<Item | Trip>(items)
      waiting = waiting.filter((one) => !gone.has(one))
    }
    return { ...trip, items, from, long: to - from, known: true }
  }
  async function run(trip: Trip) {
    const stop = (trip.stop = new AbortController())
    const mine = () => trip.stop === stop
    try {
      await bring(trip, stop)
      if (!mine()) return
      going.delete(trip)
      hand(trip)
    } catch (error) {
      if (!mine()) return
      const ms = pauses[trip.tries++]
      if (ms === undefined) {
        going.delete(trip)
        for (const { failed } of trip.items) failed(error)
      } else {
        console.warn(`Asking again for ${trip.url}: ${error}`)
        await pause(ms)
        // It may have been dropped or put back meanwhile.
        if (mine()) return run(trip)
        return
      }
    }
    plan()
  }
  async function bring(trip: Trip, stop: AbortController) {
    const { url, items, from } = trip
    const part = !!items[0].span,
      open = items[0].open
    const begin = from + trip.count
    // All had come when it was put back, and a server may answer an empty part with the whole file.
    if (trip.known && trip.count === trip.long) return
    // What is known of a whole file that broke off is where it goes on.
    const headers: Record<string, string> =
      part || trip.count ? { Range: `bytes=${begin}-${trip.known ? from + trip.long - 1 : ''}` } : {}
    const given = new AbortController()
    let own = performance.now()
    const hear = () => (own = heard = performance.now())
    const watch = setInterval(() => {
      const now = performance.now()
      if (now - Math.max(own, heard) > waits || now - own > 3 * waits)
        given.abort(new DOMException('Nothing came any more', 'TimeoutError'))
    }, waits / 4)
    try {
      const answer = await fetch(url, {
        headers,
        signal: AbortSignal.any([given.signal, stop.signal]),
        // The browser's own store hands out parts of a file one after the other (shelf.ts).
        cache: part && items[0].past ? 'no-store' : 'default',
        priority: byOf(trip) >= 1 ? 'high' : 'auto',
      })
      hear()
      // Right at its end there is nothing more.
      if (open && answer.status === 416) return void (trip.long = trip.count)
      if (!answer.ok || !answer.body) throw Error(`${answer.status} for ${url}`)
      // A server that knows nothing of parts sends the whole file.
      let skip = answer.status === 206 || !headers.Range ? 0 : begin
      if (!part && !trip.known) {
        const told = Number(answer.headers.get('Content-Length'))
        if (told > 0) ((trip.long = told), (trip.known = true))
      }
      if (open) {
        const told = Number(answer.headers.get('Content-Length'))
        const end = answer.status === 206 ? begin + told : told
        if (told > 0) items[0].told((trip.long = Math.max(0, Math.min(trip.long, end - from))))
      }
      const reader = (answer.body as ReadableStream<Uint8Array<ArrayBuffer>>).getReader()
      for (;;) {
        const { done, value } = await reader.read()
        if (stop.signal.aborted) return
        if (done) break
        hear()
        const some = value.subarray(skip, part ? skip + trip.long - trip.count : undefined)
        skip = Math.max(0, skip - value.length)
        if (!some.length) continue
        trip.came.push(some)
        trip.count += some.length
      }
      // The browser may have unpacked it on the way, so only a part has to be as long as was said.
      if (part && trip.count !== trip.long) throw Error(`${trip.count} of ${trip.long} bytes of ${url}`)
    } finally {
      clearInterval(watch)
    }
  }
  function hand({ items, came, count, from }: Trip) {
    let all: Uint8Array<ArrayBuffer>
    if (came.length === 1 && came[0].length === came[0].buffer.byteLength) all = came[0]
    else {
      all = new Uint8Array(count)
      let at = 0
      for (const some of came) {
        all.set(some, at)
        at += some.length
      }
    }
    for (const { span, told } of items) told(span && items.length > 1 ? span[1] - span[0] : all.length)
    if (items.length === 1) return items[0].done(all)
    for (const { span, done } of items)
      done(span ? all.slice(span[0] - from, span[1] - from) : all.slice())
    spent(all.buffer)
  }
  function drop(item: Item) {
    const isIt = (one: Item | Trip) => one === item || (isTrip(one) && one.items.includes(item))
    const one = waiting.find(isIt) ?? [...going].find(isIt)
    if (!one) return
    item.gone = true
    item.by = 0
    // What others wait for as well goes on.
    if (isTrip(one) && one.items.some(({ gone }) => !gone)) return
    if (isTrip(one) && going.delete(one)) {
      const stop = one.stop
      one.stop = undefined
      stop?.abort()
    } else waiting = waiting.filter((other) => other !== one)
    for (const { failed } of isTrip(one) ? one.items : [one])
      failed(new Dropped('Nobody wants it any more'))
    plan()
  }
  return {
    ask(url, by, { span, past = false, open = false } = {}) {
      let item!: Item
      let told = (_: number) => {}
      const long = new Promise<number>((done) => (told = done))
      const bytes = new Promise<Uint8Array<ArrayBuffer>>((done, failed) => {
        item = { url, span, past, open, by, at: asked++, told, done, failed }
      })
      bytes.catch(() => told(0))
      // Two that want the same whole file get it in one go.
      const same = (one: Item | Trip) =>
        one.url === url && !span && !(isTrip(one) ? one.items[0] : one).span
      const other = [...going].find(same) ?? waiting.find(same)
      if (!other) waiting.push(item)
      else if (isTrip(other)) other.items.push(item)
      else
        waiting = [...waiting.filter((one) => one !== other), { ...tripOf(other), items: [other, item] }]
      plan()
      return {
        bytes,
        long,
        rank(by) {
          if (by === item.by) return
          item.by = by
          plan()
        },
        drop: () => drop(item),
      }
    },
    behind(share) {
      for (const one of [...waiting, ...going])
        for (const item of isTrip(one) ? one.items : [one]) item.by *= share
      plan()
    },
    floor(by) {
      floor = by
      plan()
    },
    told: () => {
      const one = (x: Item | Trip) =>
        isTrip(x)
          ? {
              by: byOf(x),
              url: x.url.slice(-30),
              from: x.from,
              long: x.long,
              count: x.count,
              tries: x.tries,
              items: x.items.length,
              gone: x.items.filter(({ gone }) => gone).length,
              runs: !!x.stop,
            }
          : { by: x.by, url: x.url.slice(-30), span: x.span, open: x.open, gone: x.gone }
      return {
        now: performance.now(),
        floor,
        planned,
        waiting: waiting.map(one),
        going: [...going].map(one),
      }
    },
  }
}
/** The same for a whole file, unpacked. */
export const unpacked = async ({ bytes }: Wanted) => unpack(await bytes)

// Whoever else fetches, in a worker of their own or on the page, stands in the same line by a port.
type Say =
  | ({ ask: number; url: string; by: number } & How)
  | { rank: number; by: number }
  | { drop: number }
  | { behind: number }
  | { floor: number }
type Hear = { id: number; bytes?: Uint8Array<ArrayBuffer>; failed?: string; dropped?: boolean }

/** Lets whoever has the other end of this port ask in this line. */
export function letIn(line: Line, port: MessagePort) {
  const theirs = new Map<number, Wanted>()
  port.onmessage = ({ data }: MessageEvent<Say>) => {
    if ('behind' in data) return line.behind(data.behind)
    if ('floor' in data) return line.floor(data.floor)
    if ('rank' in data) return theirs.get(data.rank)?.rank(data.by)
    if ('drop' in data) return theirs.get(data.drop)?.drop()
    const { ask: id, url, by, ...how } = data
    const one = line.ask(url, by, how)
    theirs.set(id, one)
    const say = (hear: Hear, move: Transferable[] = []) => {
      theirs.delete(id)
      port.postMessage(hear, move)
    }
    one.bytes.then(
      (bytes) => {
        // A part of something larger would take all of that along.
        const own = bytes.length === bytes.buffer.byteLength ? bytes : bytes.slice()
        say({ id, bytes: own }, [own.buffer])
      },
      (error) => say({ id, failed: String(error), dropped: error instanceof Dropped }),
    )
  }
}
/** The line at the other end of a port. */
export function lineAt(port: MessagePort): Line {
  const mine = new Map<number, [(bytes: Uint8Array<ArrayBuffer>) => void, (error: Error) => void]>()
  let asked = 0
  const say = (say: Say) => port.postMessage(say)
  port.onmessage = ({ data: { id, bytes, failed, dropped } }: MessageEvent<Hear>) => {
    const [done, fail] = mine.get(id)!
    mine.delete(id)
    if (bytes) done(bytes)
    else fail(dropped ? new Dropped(failed) : Error(failed))
  }
  return {
    ask(url, by, how) {
      const id = asked++
      const bytes = new Promise<Uint8Array<ArrayBuffer>>(
        (done, failed) => void mine.set(id, [done, failed]),
      )
      say({ ask: id, url, by, ...how })
      return {
        bytes,
        long: bytes.then(
          ({ length }) => length,
          () => 0,
        ),
        rank: (by) => say({ rank: id, by }),
        drop: () => say({ drop: id }),
      }
    },
    behind: (share) => say({ behind: share }),
    floor: (by) => say({ floor: by }),
  }
}

/**
 * For a page, which opens its line in a worker only once it knows what to fetch: `join` gives an end for whoever
 * fetches, at any time, and what is asked there waits until `open` has told where the other ends go.
 */
export function gathering() {
  const early: MessagePort[] = []
  let take = (port: MessagePort): void => {
    early.push(port)
  }
  return {
    join() {
      const { port1, port2 } = new MessageChannel()
      take(port1)
      return port2
    },
    open(to: (port: MessagePort) => void) {
      take = to
      early.splice(0).forEach(to)
    },
  }
}
