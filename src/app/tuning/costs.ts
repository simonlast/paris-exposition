import { passes, type Pass } from '../../renderer/finish/look.ts'

// Pictures of each kind in a row, and how many of them still belong to the kind before.
const row = 14,
  early = 4
const middle = (all: number[]) => all.sort((a, b) => a - b)[Math.floor(all.length / 2)]

/**
 * Tells what the parts of the finish cost the card: it leaves each out for some pictures and draws it again, twice
 * over, and compares the middle of both. Meanwhile the picture keeps the last one of that part.
 */
export function costs(rests: () => Set<Pass> | undefined, tell: (pass: Pass, ms?: number) => void) {
  let known = new Set<Pass>(),
    todo: Pass[] = [],
    count = 0,
    times: [drawn: number[], resting: number[]] = [[], []]
  const again = () => {
    count = 0
    times = [[], []]
  }
  return {
    /** The parts that are drawn now. */
    on(now: Pass[]) {
      const set = new Set(now)
      if (todo[0] && !set.has(todo[0])) {
        rests()?.delete(todo[0])
        again()
      }
      for (const pass of passes) if (known.has(pass) && !set.has(pass)) tell(pass)
      todo = [...todo.filter((pass) => set.has(pass)), ...now.filter((pass) => !known.has(pass))]
      known = set
      if (todo.length) dispatchEvent(new Event('picture'))
    },
    took(ms: number) {
      const pass = todo[0],
        out = rests()
      if (!pass || !out) return
      const kind = Math.floor(count / row) % 2
      if (count % row >= early) times[kind].push(ms)
      count++
      if (Math.floor(count / row) % 2) out.add(pass)
      else out.delete(pass)
      if (count === 4 * row) {
        tell(pass, Math.max(0, middle(times[0]) - middle(times[1])))
        todo.shift()
        again()
      }
      // One at rest draws hardly any by itself.
      if (todo.length) dispatchEvent(new Event('picture'))
    },
  }
}
