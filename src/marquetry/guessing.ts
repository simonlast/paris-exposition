import { stays } from './needs.ts'
import type { Shape, storeOf } from './store.ts'

/**
 * Fetches what somebody may need who turns round or goes on, of all that they would miss there. No view
 * needs it yet, so it stays only as long as nothing else wants its room. No more comes than there is room
 * for beside the rest, and nothing that had to go a moment ago: that would only push out something else
 * that was guessed, and so on round and round. What a view misses comes all the same, as it asks itself.
 *
 * `heard` counts how often it was known what the views need.
 */
export function guessing(
  store: Pick<ReturnType<typeof storeOf>, 'spare' | 'justWent' | 'ask'>,
  heard: () => number,
) {
  // What was asked for, by the answers after which it was.
  let fetched: { heard: number; bytes: number }[] = []
  /** `many` steps are missed, each so many times too rough without it (`by`). */
  return (
    many: number,
    by: (i: number) => number,
    at: (i: number) => { shape: Shape; step: number },
  ) => {
    const now = heard()
    fetched = fetched.filter((one) => one.heard > now - stays)
    let room = store.spare() - fetched.reduce((sum, { bytes }) => sum + bytes, 0)
    const order = Array.from({ length: many }, (_, i) => i).sort((a, b) => by(b) - by(a))
    let bytes = 0
    for (const i of order) {
      if (room <= 0) break
      const { shape, step } = at(i)
      if (shape.state[step] || store.justWent(shape, step)) continue
      room -= shape.bytes[step]
      bytes += shape.bytes[step]
      store.ask(shape, step, by(i), 'ahead')
    }
    if (bytes) fetched.push({ heard: now, bytes })
  }
}
