import { afterwards, rhythm } from '../marquetry/beats.ts'
import type { Card } from '../marquetry/gl.ts'
import { leap } from './moved.ts'
import type { View } from '../world/model.ts'

// The walk at an even pace. A picture is begun at a turn of the screen and laid onto the page a fixed number of
// turns later, however soon the card was through with it. So what one sees lies as far behind the hand in each,
// and each stays equally long. Nothing is moved or made up in between.

/** Nobody waits longer than this for a card that never answers, in milliseconds. */
const patience = 250

const apart = (a: View, b: View) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)

export function onTheBeat(
  card: Pick<Card, 'withholds' | 'lays'>,
  /** Ends when the card has done all it was handed so far. */
  idle: () => Promise<unknown>,
  {
    then = afterwards(),
    clock = () => performance.now(),
    /** Hears how long a picture took in all, from its turn on: the next one waits for that. */
    took = undefined as ((ms: number) => void) | undefined,
  } = {},
) {
  const beat = rhythm()
  let round = 0,
    // When the picture was begun that the card still works on.
    busy: number | undefined,
    drawn: View | undefined,
    // The picture that was drawn, but not yet shown.
    unseen: View | undefined,
    waits: (() => void) | undefined
  const over = (mine: number, time: number, counts: boolean) => () => {
    if (mine !== round) return
    busy = undefined
    if (!counts) return
    beat.took(clock() - time, clock())
    took?.(clock() - time)
  }
  return {
    turns: beat.turns,
    /** Whether something is on its way to the screen. */
    owes: () => !!unseen,
    /** Whether this is no way from the last picture, but another place. */
    leaps: (v: View) => !!drawn && apart(drawn, v) > leap,
    /**
     * One turn of the screen. With `draw` a new picture is begun if it is time for one. `whole` draws and shows it
     * at once instead. `counts` if it tells how long the card needs. Gives back what was begun, and what is shown
     * from now on if that is another picture.
     */
    turn(
      v: View,
      time: number,
      {
        draw,
        whole,
        counts = true,
        handed,
      }: {
        draw?: (v: View) => void
        whole?: boolean
        counts?: boolean
        handed?: (page: number) => void
      },
    ): { drew: boolean; shown?: View } {
      const due = beat.due(time)
      card.withholds(true)
      const begin = () => {
        waits = undefined
        const from = clock()
        draw!({ ...v })
        handed?.(clock() - from)
        // The renderer hands over its last part once the page's own work is done.
        const done = over(round, time, counts && !whole)
        void Promise.resolve().then(idle).then(done, done)
      }
      const at = { ...v }
      if (whole && draw) {
        round++
        begin()
        card.lays()
        beat.begins(time)
        busy = time
        drawn = at
        unseen = undefined
        return { drew: true, shown: at }
      }
      if (!due) return { drew: false }
      // It is late. Laid down now, the page would wait for it, and for nothing else.
      if (waits || (busy !== undefined && time - busy < patience)) return { drew: false }
      const shown = unseen
      if (shown) card.lays()
      unseen = undefined
      if (!draw) return { drew: false, shown }
      round++
      beat.begins(time)
      busy = time
      drawn = unseen = at
      v = at
      waits = begin
      // The screen would wait for all that is handed over before the turn ends.
      then(() => waits?.())
      return { drew: true, shown }
    },
    stop() {
      round++
      busy = waits = unseen = drawn = undefined
      card.withholds(false)
    },
  }
}
