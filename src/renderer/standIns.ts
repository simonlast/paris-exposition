import type * as T from 'three'

/**
 * What stands in several forms, one for each distance, goes from one to the next as somebody comes closer.
 * The next one is asked for only once it is drawn, so a trunk was gone until it had come. Whoever has such
 * forms asks here what can be drawn of each, and shows another one until then.
 */
export const forms = {
  /**
   * How many times rougher than one can see a set is when it is drawn now, from a metre away. From ten
   * it is a tenth of that. Nothing where all shapes are whole from the start. It is the same for all
   * copies, so ask once a picture and not for each.
   */
  off: (_set: T.InstancedMesh) => 0,
  /** Asks for what it lacks from so many metres away, `share` as much as if it were in the picture. */
  wish: (_set: T.InstancedMesh, _away: number, _share: number) => {},
}
/** So many times rougher than one can see is still a good picture of it. */
export const good = 3
// What is shown already may be a little worse, or two forms would take turns.
const bearable = 8

/** Which of `many` forms to show, the finest first, if `want` is due and `had` was shown last (or -1). */
export function formFor(want: number, had: number, many: number, off: (form: number) => number) {
  let best = want,
    least = off(want)
  if (least <= (had === want ? bearable : good)) return want
  for (let d = 1; d < many; d++)
    for (const form of [want + d, want - d]) {
      if (form < 0 || form >= many) continue
      const by = off(form)
      if (by <= good) return form
      if (by < least) [best, least] = [form, by]
    }
  // None is good. No change then, unless it helps.
  return had >= 0 && off(had) <= 2 * least ? had : best
}
