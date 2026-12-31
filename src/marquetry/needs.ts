import { doublingOf } from './line.ts'
import { notchBy, notches, notchOf, wideNotch } from './notches.ts'

// Who needs which steps of all shapes, and how much room that takes. The card tells it for each
// view apart, a number for every step there is, and to go through them takes milliseconds. So a
// worker does it (needs.worker.ts).

/** A shape: where its steps begin among all, their bytes, and which steps each one stands on. */
export type Table = { step: number; bytes: ArrayLike<number>; under: number[][] }
/** What the card told of a view, from `at` on: how many times too rough it was without each step. */
export type Heard = {
  at: number
  many: number
  around: boolean
  /** What it needs may stay as long as there is room, but nothing gets coarser for its sake. */
  yields?: boolean
}
export type Question = {
  got: Float32Array<ArrayBuffer>
  lists: Heard[]
  strain: number
  /** The same for what only stands around the views. */
  wide: number
  /** The time of this answer, see `tick`. */
  now: number
  /** Whether to tell the views apart. */
  telling: boolean
}
export type Counted = {
  /** The most by which a step is missed in view, and of those only around the eye. */
  needed: Float32Array<ArrayBuffer>
  surrounds: Float32Array<ArrayBuffer>
  /** When somebody needed each step last, or 0. */
  lately: Uint32Array<ArrayBuffer>
  /** As how many doublings it was missed then (line.ts), at the most since it came into use. */
  missed: Uint8Array<ArrayBuffer>
  /** The same for those whose needs yield alone. */
  passing: Uint32Array<ArrayBuffer>
  /** The bytes of what those needed in the last `stays`, and nobody else does now. */
  passes: number
  /** The bytes of all steps by how much they are missed, in notches. */
  above: Float64Array
  around: Float64Array
  /** Of each view: its bytes, those that nobody else needs, and by notches. */
  views: { bytes: number; alone: number; above: number[] }[]
}

/**
 * For so long, in milliseconds of `clock`, what a view needed goes after what nobody did. How often the
 * card answers depends on whether the eye moves and on what is in view, so answers are no measure of time.
 */
export const stays = 8000

/** The time of the next answer. A long pause counts as a short one: nobody looked meanwhile. */
export const tick = (clock: number, passed: number) =>
  clock + Math.max(1, Math.min(stays / 16, Math.round(passed)))

/** `before` is what the last answer gave. */
export function count(
  tables: Table[],
  { got, lists, strain, wide: far, now, telling }: Question,
  before?: Pick<Counted, 'lately' | 'passing' | 'missed'>,
): Counted {
  const last = tables.at(-1)
  const all = last ? last.step + last.bytes.length : 0
  const needed = new Float32Array(all),
    surrounds = new Float32Array(all),
    lately = new Uint32Array(all),
    passing = new Uint32Array(all),
    missed = new Uint8Array(all),
    yielding = new Float32Array(all)
  if (before) {
    lately.set(before.lately)
    passing.set(before.passing)
    missed.set(before.missed)
  }
  let passes = 0
  const above = new Float64Array(notches + 1),
    around = new Float64Array(notches + 1)
  const views = lists.map(() => ({ bytes: 0, alone: 0, above: new Array<number>(notches + 1).fill(0) }))
  for (const { at, many, around, yields } of lists) {
    const most = yields ? yielding : around ? surrounds : needed
    const end = Math.min(all, many)
    for (let s = 0; s < end; s++) if (got[at + s] > most[s]) most[s] = got[at + s]
  }
  for (const { step, bytes, under } of tables) {
    if (telling)
      for (let s = 0; s < bytes.length; s++) {
        const by = lists.flatMap(({ at, many }, i) => {
          const one = step + s < many ? got[at + step + s] : 0
          return one > 1 ? [[views[i], one] as const] : []
        })
        for (const [view, one] of by) {
          view.bytes += bytes[s]
          view.above[notchOf(one)] += bytes[s]
        }
        if (by.length === 1) by[0][0].alone += bytes[s]
      }
    // What stands on a step needs it as well, though it may be out of view. Those come after it.
    for (let s = bytes.length; s--;) {
      const by = needed[step + s],
        wide = surrounds[step + s],
        soft = yielding[step + s]
      if (!by && !wide && !soft && !passing[step + s]) continue
      for (const u of under[s]) {
        if (by > needed[step + u]) needed[step + u] = by
        if (wide > surrounds[step + u]) surrounds[step + u] = wide
        if (soft > yielding[step + u]) yielding[step + u] = soft
      }
      if (by > strain || wide > far || soft > strain) {
        const is = doublingOf(Math.max(by, wide, soft)),
          uses = lately[step + s] > Math.max(0, now - stays)
        missed[step + s] = uses ? Math.max(missed[step + s], is) : is
        lately[step + s] = now
      }
      if (soft > strain) passing[step + s] = now
      if (passing[step + s] > Math.max(0, now - stays) && by <= strain && wide <= far) passes += bytes[s]
      if (by > 1) above[notchOf(by)] += bytes[s]
      // The room for what is seen is counted already.
      if (wide > 1 && by <= strain) around[notchBy(wide, wideNotch)] += bytes[s]
    }
  }
  return { needed, surrounds, lately, missed, passing, passes, above, around, views }
}
