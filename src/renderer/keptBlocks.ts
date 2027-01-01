import type { Answer, Ask } from './keptBlocks.worker.ts'
import { packedAs } from '../marquetry/blocks.ts'
import { owned } from '../marquetry/handed.ts'
import { file } from '../loading/files.ts'

// Pictures packed in blocks, from one visit to the next. The card packs each picture once
// (packAway.ts), which takes minutes for all of them beside the frames, and until then they
// take four times the room. So what it made is kept by the browser, and the next visit has it
// from there: nothing is fetched, unpacked, halved or packed again.

/** The name of a picture as long as its contents are the same, or nothing if its address doesn't say. */
export function lastingName(url: string, flip: boolean, colour: boolean) {
  const at = file(url)
  // A build marks files in public/ and names all others by what is in them.
  if (at === url && !/\/assets\/.*-[\w-]{8}\.\w+$|^assets\/.*-[\w-]{8}\.\w+$/.test(url)) return
  return [packedAs, at.replace(/^\.?\//, ''), +flip, +colour].join(' ')
}

let worker: Worker | undefined,
  asked = 0
const waiting = new Map<number, (found: Answer['found']) => void>()
/** To be called where the card can show blocks. Before that nothing is kept or found. */
export function keepBlocks() {
  worker ??= new Worker(new URL('./keptBlocks.worker.ts', import.meta.url), { type: 'module' })
  worker.onmessage = ({ data: { id, found } }: MessageEvent<Answer>) => {
    waiting.get(id)?.(owned(found))
    waiting.delete(id)
  }
  // Without it, pictures come as they do on a first visit.
  worker.onerror = () => {
    worker = undefined
    for (const done of waiting.values()) done(undefined)
    waiting.clear()
  }
}
export type Which = {
  url: string
  flip: boolean
  colour: boolean
  width: number
  height: number
  /** How often what lies in the file was halved to come to this size. Each size is kept by itself. */
  cut?: number
}
function nameOf({ url, flip, colour, cut }: Which) {
  const name = worker && lastingName(url, flip, colour)
  return name && cut ? `${name} ${cut}` : name
}
function ask(which: Which, only: boolean) {
  const { width: w, height: h } = which
  const name = nameOf(which)
  if (!name) return Promise.resolve(undefined)
  const id = asked++
  worker!.postMessage({ name, w, h, id, only } satisfies Ask)
  return new Promise<Answer['found']>((done) => waiting.set(id, done))
}
/** The blocks of a picture, or 'no' if it is known to look worse that way. */
export const blocksOf = (which: Which) =>
  ask(which, false) as Promise<Uint8Array<ArrayBuffer> | 'no' | undefined>
/** Whether they are there. */
export const hasBlocks = async (which: Which) => (await ask(which, true)) === 'yes'
export function putBlocks(which: Which, keep: Uint8Array<ArrayBuffer> | 'no') {
  const { width: w, height: h } = which
  const name = nameOf(which)
  if (name) worker!.postMessage({ name, w, h, keep } satisfies Ask, keep === 'no' ? [] : [keep.buffer])
}
