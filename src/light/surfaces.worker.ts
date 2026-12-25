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
async function bring([file, from, to]: Span) {
  const answer = await fetch(known.files[file], { headers: { range: `bytes=${from}-${to - 1}` } })
  if (!answer.ok) throw Error(`${answer.status} for ${known.files[file]}`)
  let packed: Blob | ArrayBuffer = await answer.arrayBuffer()
  // A server that knows no parts sends the whole.
  if (answer.status === 200) packed = packed.slice(from, to)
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
