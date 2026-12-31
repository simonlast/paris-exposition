import type * as T from 'three'
import { chained } from '../marquetry/chained.ts'
import type { Piece } from '../marquetry/file.ts'
import { owned } from '../marquetry/handed.ts'
import type { Answer, Ask } from './crownChain.worker.ts'
import type { Tree } from './treeMesh.ts'

/** The crowns that are drawn as one chain of steps, by form (crownChain.ts). */
export const chains = new Map<number, T.BufferGeometry>()

/** Has the crowns of all forms worked out beside the page, by as many `hands`. Their leaves follow on demand. */
export async function growChains(trees: readonly Tree[], hands = 3) {
  const waiting = new Map<string, (pieces: Piece[]) => void>()
  await Promise.all(
    Array.from({ length: hands }, (_, hand) => {
      const worker = new Worker(new URL('./crownChain.worker.ts', import.meta.url), { type: 'module' })
      const ask = (what: Ask) => worker.postMessage(what)
      const mine = trees.flatMap((tree, form) => (form % hands === hand ? [{ tree, form }] : []))
      return new Promise<void>((done, fail) => {
        worker.onmessage = ({ data }: MessageEvent<Answer>) => {
          const { form } = data
          if ('pieces' in data) {
            const name = `${form} ${data.step}`
            waiting.get(name)!(owned(data.pieces))
            return void waiting.delete(name)
          }
          const crown = chained(data.chain, (step) => {
            ask({ form, step })
            return new Promise<Piece[]>((come) => waiting.set(`${form} ${step}`, come))
          })
          crown.name = `Crown ${form}`
          chains.set(form, crown)
          if (mine.every(({ form }) => chains.has(form))) done()
        }
        worker.onerror = ({ message }) => fail(Error(message))
        for (const one of mine) ask(one)
      })
    }),
  )
}
