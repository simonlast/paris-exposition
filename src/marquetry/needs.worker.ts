import { count, type Counted, type Question, type Table } from './needs.ts'

/** Each chooser of a page has a number, and tells its shapes before it asks about them. */
export type Ask = { of: number; tables: Table[] } | { of: number; id: number; question: Question }
export type Answer = { id: number; counted: Counted }

type Known = { tables: Table[]; last?: Counted; answers: number }
const none = new Float32Array(0)
const known = new Map<number, Known>()
self.onmessage = ({ data }: MessageEvent<Ask>) => {
  let one = known.get(data.of)
  if (!one) known.set(data.of, (one = { tables: [], answers: 0 }))
  if ('tables' in data) return void one.tables.push(...data.tables)
  const counted = count(one.tables, data.question, one.last, ++one.answers)
  // The page gets one of its own.
  one.last = { ...counted, needed: none, surrounds: none }
  // Megabytes that only the next answer needs stay here.
  const answer: Answer = { id: data.id, counted: { ...counted, passing: new Uint32Array(0) } }
  ;(self as unknown as Worker).postMessage(answer, [counted.needed.buffer, counted.surrounds.buffer])
}
