import type { Counted, Question, Table } from './needs.ts'
import type { Answer, Ask } from './needs.worker.ts'

// One worker for all choosers of a page.
let worker: Worker | undefined
let choosers = 0,
  asks = 0
const waiting = new Map<number, (counted: Counted) => void>()
/**
 * Starts the worker, if it isn't there yet. Its script may stand in line behind every file that is
 * fetched by then, so whoever will count starts it before there is anything to count.
 */
function counter() {
  if (worker) return worker
  worker = new Worker(new URL('./needs.worker.ts', import.meta.url), { type: 'module' })
  worker.onmessage = ({ data }: MessageEvent<Answer>) => {
    waiting.get(data.id)?.(data.counted)
    waiting.delete(data.id)
  }
  return worker
}
const post = (ask: Ask, move: Transferable[] = []) => counter().postMessage(ask, move)

/** Has a worker count who needs which steps. */
export function countingApart() {
  counter()
  const of = ++choosers
  let fresh: Table[] = []
  return {
    /** Tells of a shape, in the order of their steps. */
    add: (table: Table) => void fresh.push(table),
    /** The list goes over to the worker. */
    count(question: Question) {
      if (fresh.length) post({ of, tables: fresh })
      fresh = []
      const id = ++asks
      return new Promise<Counted>((done) => {
        waiting.set(id, done)
        post({ of, id, question }, [question.got.buffer])
      })
    },
  }
}
