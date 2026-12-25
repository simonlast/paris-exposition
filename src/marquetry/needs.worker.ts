import { count, type Counted, type Question, type Table } from './needs.ts'

/** Each chooser of a page has a number, and tells its shapes before it asks about them. */
export type Ask = { of: number; tables: Table[] } | { of: number; id: number; question: Question }
export type Answer = { id: number; counted: Counted }

type Known = { tables: Table[]; lately?: Uint32Array<ArrayBuffer>; answers: number }
const known = new Map<number, Known>()
self.onmessage = ({ data }: MessageEvent<Ask>) => {
  let one = known.get(data.of)
  if (!one) known.set(data.of, (one = { tables: [], answers: 0 }))
  if ('tables' in data) return void one.tables.push(...data.tables)
  const counted = count(one.tables, data.question, one.lately, ++one.answers)
  // The page gets one of its own.
  one.lately = counted.lately
  const answer: Answer = { id: data.id, counted }
  ;(self as unknown as Worker).postMessage(answer, [counted.needed.buffer, counted.surrounds.buffer])
}
