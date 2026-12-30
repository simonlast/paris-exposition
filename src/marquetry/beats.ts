import type { Between } from './between.ts'
import type { Patient } from './patient.ts'

// Has the screen show something new at every turn, also where the card needs several for a picture. Each turn
// begins with the newest picture, moved to where the eye is by now (between.ts), so nobody waits for more than
// that. Then the card gets one part of the next one (patient.ts), or a new one is begun.

/** Calls back once the turn is on its way to the screen. The screen would wait for what follows otherwise. */
function afterwards(): (go: () => void) => void {
  const { port1, port2 } = new MessageChannel()
  let then: (() => void) | undefined
  port1.onmessage = () => then?.()
  return (go) => {
    then = go
    port2.postMessage(0)
  }
}

/**
 * A picture in so many parts is begun in one turn and shown for as many, from that many on. It is drawn for the
 * last of them. So what is shown lies between two pictures, and one of them has what the other lacks.
 */
export const lastOf = (every: number) => 2 * every - 1

export function beatsOn(way: Patient, between: Between, then = afterwards()) {
  // What a turn left for after it. Where the page is late the next turn comes before that.
  let due: { draws: boolean; go: () => void } | undefined
  const free = () => !way.held() && !due?.draws
  const follow = () => {
    const last = due
    due = undefined
    last?.go()
  }
  return {
    /** Whether a picture can be begun in this turn. */
    free,
    /**
     * One turn, with the eye's projection as it is now. `draw` begins a picture, if the way is free, and makes
     * of it as many parts as it takes turns. `whole` shows it at once instead, however long that takes: the
     * first one, and one of another size. `handed` hears that the card got something.
     * While it is `full` it gets nothing new, but what one sees goes on.
     */
    turn(
      projection: ArrayLike<number>,
      {
        draw,
        whole,
        full,
        handed,
      }: { draw?: () => void; whole?: boolean; full?: boolean; handed?: (drew: boolean) => void },
    ) {
      if (whole && draw) {
        due = undefined
        way.release()
        between.forget()
        draw()
        between.show(projection)
        handed?.(true)
        return
      }
      between.show(projection)
      if (full) return
      const drew = free() && !!draw
      if (!drew && free()) return
      follow()
      const go = () => {
        if (drew) {
          way.hold()
          try {
            draw!()
          } catch (e) {
            way.release()
            throw e
          }
        }
        way.release(Math.max(0, way.parts() - 1))
        handed?.(drew)
      }
      due = { draws: drew, go }
      then(follow)
    },
    /** Ends it, with all that waited on its way. */
    stop() {
      due = undefined
      way.release()
      between.forget()
    },
  }
}

/** From how many turns back a way is told. One alone jumps with an uneven hand, and many see a turn late. */
const told = 2
/** Turns whose length is told by the middle one. */
const lately = 7
/** Longer than this nobody foresees anything. */
const longest = 60

/**
 * Follows some numbers, once a turn, and tells where they will be so many turns from now. By the clock and not
 * by the count, as turns are left out where the page or the card is late.
 */
export function follows() {
  let was: { at: number[]; time: number }[] = [],
    gaps: number[] = []
  return {
    /** Begins anew, as after a leap. */
    forget: () => void (was = []),
    now(at: number[], time: number) {
      const last = was.at(-1)
      if (last && time <= last.time) was.pop()
      else if (last) gaps = [...gaps, time - last.time].slice(-lately)
      was = [...was, { at: [...at], time }].slice(-told - 1)
    },
    /** How many milliseconds so many turns take now. */
    lasts(turns: number) {
      const middle = [...gaps].sort((a, b) => a - b)[gaps.length >> 1] ?? 1000 / 60
      return turns * Math.min(longest, middle)
    },
    ahead(ms: number) {
      const last = was[was.length - 1],
        [first] = was
      const by = last.time > first.time ? ms / (last.time - first.time) : 0
      return last.at.map((v, i) => v + (v - first.at[i]) * by)
    },
  }
}

/**
 * Tells whether a turn of the screen counts. Up to 80 a second all do, and of more every second or third, so
 * that they come evenly and a part of a picture has time in between.
 */
export function evenBeats(shortest = 12) {
  let last = -Infinity
  return (time: number) => {
    if (time - last < shortest) return false
    last = time
    return true
  }
}
