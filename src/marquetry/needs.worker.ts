import { count, type Counted, type Question, type Table } from './needs.ts'

/** Each chooser of a page has a number, and tells its shapes before it asks about them. */
export type Ask = { of: number; tables: Table[] } | { of: number; id: number; question: Question }
export type Answer = { id: number; counted: Counted }

const known = new Map<number, Table[]>()
self.onmessage = ({ data }: MessageEvent<Ask>) => {
  let tables = known.get(data.of)
  if (!tables) known.set(data.of, (tables = []))
  if ('tables' in data) return void tables.push(...data.tables)
  const counted = count(tables, data.question)
  const answer: Answer = { id: data.id, counted }
  ;(self as unknown as Worker).postMessage(answer, [counted.needed.buffer, counted.surrounds.buffer])
}
