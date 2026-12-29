import type { Listed } from './commons.ts'
import type { Piece } from './file.ts'
import type { Known, Steps } from './first.ts'
import type { Reads } from './library.ts'
import type { Parcel } from './packed.ts'
import type { Answer, Ask } from './library.worker.ts'
import type { Begin } from './steps.worker.ts'
import { probe } from './switches.ts'

/** How many read at a time. The page, the browser and the card's own process need theirs too. */
export const readersFor = (cores: number) => Math.max(1, Math.min(4, Math.floor(cores / 2) - 1))

/**
 * Has a worker fetch the files of a library, and a few others read them. `first` is its first
 * file, once it is there.
 */
export function readingApart(
  files: string[],
  first: Promise<Uint8Array<ArrayBuffer>>,
  /** Whether the card lays packed pieces out by itself. */
  packs = false,
  /** What many places show, each piece once for all (commons.ts): what is in it, and its files. */
  commons?: [index: string, files: string[], rest?: string],
) {
  const worker = new Worker(new URL('./library.worker.ts', import.meta.url), { type: 'module' })
  const post = (ask: Ask, move: Transferable[] = []) => worker.postMessage(ask, move)
  const many = probe?.readers ?? readersFor(navigator.hardwareConcurrency || 4)
  const ports: MessagePort[] = []
  const readers = Array.from({ length: many }, () => {
    const reader = new Worker(new URL('./steps.worker.ts', import.meta.url), { type: 'module' })
    const { port1, port2 } = new MessageChannel()
    reader.postMessage({ port: port1, packs, keep: 128e6 / many } satisfies Begin, [port1])
    ports.push(port2)
    return reader
  })
  const whole = (file: string) => new URL(file, document.baseURI).href
  post({ files: files.map(whole), readers: ports }, ports)
  if (commons)
    post({
      commons: whole(commons[0]),
      its: commons[1].map(whole),
      rest: commons[2] ? whole(commons[2]) : undefined,
      stepwise: probe?.stepwise,
    })
  first.then(
    (first) => post({ first }),
    () => [worker, ...readers].forEach((one) => one.terminate()),
  )
  type Opened = { all: Uint8Array<ArrayBuffer>; late: number[]; room: number }
  let hand = (_: Opened | Promise<Opened>) => {}
  const opened = new Promise<Opened>((done) => (hand = done))
  const asItIs = () => first.then((all) => ({ all, late: [], room: 0 }))
  first.catch(() => hand(asItIs()))
  let fill = (_: Uint8Array<ArrayBuffer>) => {},
    noFill = (_: Error) => {}
  const filled = new Promise<Uint8Array<ArrayBuffer>>((done, failed) => {
    fill = done
    noFill = failed
  })
  filled.catch(() => {})
  let tell = (_: Known) => {}
  const known = new Promise<Known>((done) => (tell = done))
  // Who waits for the file of a place, by its number.
  const goals = new Map<number, (known: Known) => void>()
  let places = 0
  // Who points at a photograph and then opens it asks twice for the same file.
  let last: { file: string; known: Promise<Known> } | undefined
  let laidIn = () => {}
  const stocked = new Promise<void>((done) => (laidIn = done))
  let way = Promise.resolve(),
    arrived = () => {},
    seen = way,
    complete = arrived
  const waiting = new Map<number, [(pieces: Piece[] | Parcel) => void, (error: Error) => void]>()
  const take = ({ data }: MessageEvent<Answer>) => {
    if ('steps' in data) {
      goals.get(data.of!)?.(data)
      return void goals.delete(data.of!)
    }
    if ('complete' in data) return void (data.complete === places && complete())
    if ('there' in data) return void (data.there === places && (complete(), arrived()))
    if ('opened' in data) return hand({ all: data.opened, late: data.late, room: data.room })
    if ('filled' in data) return fill(data.filled)
    if ('stocked' in data) return laidIn()
    const { id, pieces, dropped } = data
    const [done, failed] = waiting.get(id)!
    waiting.delete(id)
    if (pieces) done(pieces)
    else if (dropped) failed(new DOMException('Nobody wants it any more', 'AbortError'))
    else failed(Error('A step could not be read'))
  }
  // It asks again after a while, which is all that can be done here.
  const stopped = () => {
    complete()
    arrived()
    hand(asItIs())
    noFill(Error('The reader stopped'))
    for (const [, failed] of waiting.values()) failed(Error('The reader stopped'))
    waiting.clear()
  }
  for (const one of [worker, ...readers]) {
    one.onmessage = take
    one.onerror = stopped
  }
  let shapes = 0,
    asks = 0
  const reads: Reads = (where) => {
    const shape = shapes++
    let told = false
    const coming = new Map<number, { id: number; by: number; pieces: Promise<Piece[] | Parcel> }>()
    const read: ReturnType<Reads> = (step, by = 1) => {
      const found = coming.get(step)
      if (found) {
        if (found.by !== by) post({ id: found.id, by })
        found.by = by
        return found.pieces
      }
      const id = asks++
      const pieces = new Promise<Piece[] | Parcel>((done, failed) => {
        waiting.set(id, [done, failed])
        // Where it lies is only said once.
        post({ id, shape, step, by, where: told ? undefined : where })
        told = true
      }).finally(() => coming.delete(step))
      coming.set(step, { id, by, pieces })
      return pieces
    }
    read.cut = (cut, by = 1) => {
      const id = asks++
      return new Promise((done, failed) => {
        waiting.set(id, [done, failed])
        post({ id, shape, cut, by, where: told ? undefined : where })
        told = true
      })
    }
    return read
  }
  return {
    reads,
    /** The first file with its heads unpacked, which the worker needs as well. */
    opened,
    /** Takes the other half of it, and gives the first file without gaps. */
    fill(half: Uint8Array<ArrayBuffer>) {
      post({ half }, [half.buffer])
      return filled
    },
    /** What the first view needs of each shape, once `expect` was told. */
    known,
    /** What the first view needs, where the page knows it from an earlier visit (lately.ts). */
    expect(steps: Steps) {
      post({ known: steps })
      tell({ steps })
    },
    /**
     * Fetches the file of a place somebody goes to, and tells what it has as soon as that is known.
     * Another one takes its place, and what is still asked of the one before fails. The same one
     * goes on coming. With `later` no more than its first complete picture comes before `rest`. With
     * `listed` it has no file: that is what it needs, for the store of what places share.
     */
    goTo(file: string, later = false, listed?: Listed) {
      if (last?.file === file) return last.known
      const known = new Promise<Known>((done) => {
        goals.set(++places, done)
        complete()
        arrived()
        seen = new Promise((done) => (complete = done))
        way = new Promise((done) => (arrived = done))
        post({ place: listed ? file : whole(file), of: places, later, listed })
      })
      const mine = (last = { file, known })
      // One that didn't come is asked for again.
      void known.then(({ drawn }) => void (!drawn && last === mine && (last = undefined)))
      return known
    },
    /** Fetches what gives all shapes their outline, beside the file of any place. */
    outlines: (file: string) =>
      new Promise<Known>((done) => {
        goals.set(0, done)
        post({ outlines: whole(file) })
      }),
    /** At first only what is furthest off without. This has the rest of it come. */
    allOutlines: () => post({ outlines: true }),
    /** And then what else that file brings, for whoever has begun to walk. */
    looks: () => post({ looks: true }),
    rest: () => post({ rest: true }),
    /** Has what is asked for next come before all that is on the line. */
    rush: () => post({ rush: true }),
    /**
     * Lets go of the file of a place that is still on its way, for whoever goes where it has nothing
     * to show. What it would have brought is asked for step by step again.
     */
    leave() {
      last = undefined
      complete()
      arrived()
      post({ leave: true })
    },
    /** Ends once a first complete picture of a place is there, if its file is on its way. */
    complete: () => seen,
    /** Ends once all of the file is there. */
    free: () => way,
    /** Puts the first pictures of these places on the shelf while nothing else is asked for. */
    near: (files: string[]) => post({ near: files.map(whole) }),
    /** Ends once what most places need is there. */
    stocked,
    /**
     * Fetch so many bytes while nothing else is asked for: first those that most places need, where
     * there is a store of that, then the roughest steps.
     */
    ahead: (bytes: number) => post({ ahead: bytes }),
  }
}
