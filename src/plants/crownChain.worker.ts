import { crownChain } from './crownChain.ts'
import type { Chain } from '../marquetry/chained.ts'
import type { Piece } from '../marquetry/file.ts'
import type { Tree } from './treeMesh.ts'

// Works out crowns as chains of steps, and makes the leaves of a step whenever the page needs them.
export type Ask = { form: number; tree: Tree } | { form: number; step: number }
export type Answer = { form: number; chain: Chain } | { form: number; step: number; pieces: Piece[] }

const crowns = new Map<number, ReturnType<typeof crownChain>>()
const post = (answer: Answer, move: ArrayBufferLike[]) =>
  (self as unknown as Worker).postMessage(answer, [...new Set(move)] as ArrayBuffer[])

self.onmessage = ({ data }: MessageEvent<Ask>) => {
  const { form } = data
  if ('tree' in data) {
    const crown = crownChain(data.tree, form)
    crowns.set(form, crown)
    return post({ form, chain: { about: crown.about, head: crown.head } }, [])
  }
  const pieces = crowns.get(form)!.step(data.step)
  post(
    { form, step: data.step, pieces },
    pieces.map(({ rows }) => rows.buffer),
  )
}
