import { unzip } from '../loading/arrive.ts'
import { crownNumbers, type Crown } from './crownNumbers.ts'
import { readTrees, type Tree } from './treeMesh.ts'

// Fetches the grown trees and reads them, then works out their crowns one after the other.
export type Answer = { trees: Tree[] } | { form: number; crown: Crown } | 'missing'
const post = (answer: Answer, move: ArrayBufferLike[] = []) =>
  (self as unknown as Worker).postMessage(answer, [...new Set(move)] as ArrayBuffer[])

self.onmessage = async ({ data: url }: MessageEvent<string>) => {
  let trees: Tree[]
  try {
    trees = readTrees((await unzip(url)).buffer)
  } catch {
    return post('missing')
  }
  // The page gets a copy, as the crowns are made from the same numbers.
  post({ trees })
  for (const [form, tree] of trees.entries()) {
    const crown = crownNumbers(tree, form)
    const { head, level, from, parts, begin } = crown.grown
    post(
      { form, crown },
      [crown.texels, head, level, from, parts, begin].map(({ buffer }) => buffer),
    )
  }
  close()
}
