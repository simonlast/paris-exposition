import type { Ways } from './ahead.ts'
import { answersOf, reader, type Kept } from './kept.ts'

/** A file of shaders to read, and those that the page has. */
export type Ask = { url: string; has: string[] }
export type Answer =
  | { answers: [name: string, answer: string[]][] }
  | { name: string; text: string }
  | { ahead?: Ways }
  | { failed: string }

const post = (answer: Answer) => (self as unknown as Worker).postMessage(answer)
// The page takes in one at a time and draws in between.
const pause = () => new Promise((done) => setTimeout(done, 8))
async function read({ url, has }: Ask) {
  const response = await fetch(url, { priority: 'low' })
  if (!response.ok) throw Error(`${response.status} for ${url}`)
  const kept = (await response.json()) as Kept
  const text = reader(kept),
    known = new Set(has)
  for (const name of Object.keys(kept.shaders)) {
    if (known.has(name)) continue
    await pause()
    post({ name, text: text(name)! })
  }
  // Whoever has an answer looks for the texts that it names.
  post({ answers: answersOf(kept) })
  post({ ahead: kept.ahead })
}
self.onmessage = ({ data }: MessageEvent<Ask>) =>
  void read(data).catch((error) => post({ failed: String(error) }))
