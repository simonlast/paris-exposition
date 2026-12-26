import type { Bent, Places } from '../marquetry/samples.ts'
import {
  readBent,
  readCell,
  readNear,
  readShared,
  type Come,
  type Near,
  type Span,
  type Told,
} from './cells.ts'

// Fetches cells of light and unpacks them beside the page.

export type Ask =
  | { shapes: Told[]; copyShapes: Uint32Array; files: string[] }
  | { cell: number; span: Span }
  | { shape: number; span: Span }
  | { bent: string; first: number; span: Span }
  | { near: number; span: Span }
export type Answer =
  | { cell: number; come?: Come }
  | { shape: number; levels?: Places[][] }
  | { bent: string; corners?: Bent }
  | { near: number; those?: Near }

let known: Extract<Ask, { files: string[] }>
// A place asks for hundreds of parts, more than a browser takes at once. So they stand in line.
const atOnce = 12,
  tries = 4
let open = 0
const line: (() => void)[] = []
async function inLine<R>(does: () => Promise<R>) {
  if (open >= atOnce) await new Promise<void>((next) => line.push(next))
  else open++
  try {
    return await does()
  } finally {
    // Whoever is next takes this place.
    const next = line.shift()
    if (next) next()
    else open--
  }
}
async function part([file, from, to]: Span) {
  for (let n = 1; ; n++)
    try {
      const answer = await fetch(known.files[file], { headers: { range: `bytes=${from}-${to - 1}` } })
      if (!answer.ok) throw Error(`${answer.status} for ${known.files[file]}`)
      return { whole: answer.status === 200, bytes: await answer.arrayBuffer() }
    } catch (error) {
      if (n >= tries) throw error
      await new Promise((done) => setTimeout(done, 300 * 3 ** (n - 1)))
    }
}
async function bring(span: Span) {
  const [, from, to] = span
  const { whole, bytes } = await inLine(() => part(span))
  let packed = bytes
  // A server that knows no parts sends the whole.
  if (whole) packed = packed.slice(from, to)
  const stream = new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'))
  return new Uint8Array(await new Response(stream).arrayBuffer())
}
const post = (answer: Answer, move: Transferable[] = []) =>
  (self as unknown as Worker).postMessage(answer, move)

self.onmessage = async ({ data }: MessageEvent<Ask>) => {
  if ('files' in data) return void (known = data)
  try {
    if ('cell' in data) {
      const file = await bring(data.span)
      const manyOf = (copy: number) => known.shapes[known.copyShapes[copy]].many
      const come = readCell(file, known.shapes, manyOf)
      post({ cell: data.cell, come }, [
        ...come.worn.map(({ words }) => words.buffer),
        ...come.pages.flatMap(({ one, two }) => [one.buffer, two.buffer]),
        ...come.masks.map(({ buffer }) => buffer),
      ])
    } else if ('near' in data) {
      const those = readNear(await bring(data.span), known.shapes)
      post({ near: data.near, those }, [those.copies.buffer, those.known.buffer, those.words.buffer])
    } else if ('bent' in data) {
      post({ bent: data.bent, corners: readBent(await bring(data.span), data.first) })
    } else {
      const { shape, span } = data
      post({ shape, levels: readShared(await bring(span), known.shapes[shape]) })
    }
  } catch (error) {
    console.warn('Light of a place is missing', error)
    if ('bent' in data) post({ bent: data.bent })
    else if ('near' in data) post({ near: data.near })
    else post('cell' in data ? { cell: data.cell } : { shape: data.shape })
  }
}
