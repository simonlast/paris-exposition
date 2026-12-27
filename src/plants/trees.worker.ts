import { unzip } from '../loading/arrive.ts'
import { crownNumbers, packCrown, type PackedCrown } from './crownNumbers.ts'
import { readTrees, type Tree } from './treeMesh.ts'

// Fetches the grown trees and reads them, then works out their crowns one after the other.
export type Answer = { trees: Tree[] } | { form: number; crown: PackedCrown } | 'missing'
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
    const crown = packCrown(crownNumbers(tree, form))
    const lists = [
      crown.order,
      crown.balls,
      crown.texels,
      ...Object.values(crown.mirrored),
      ...Object.values(crown.flecks),
    ]
    post(
      { form, crown },
      lists.map(({ buffer }) => buffer),
    )
  }
  close()
}
