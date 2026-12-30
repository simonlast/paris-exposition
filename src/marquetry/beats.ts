import type { Between } from './between.ts'
import type { Patient } from './patient.ts'

// Has the screen show something new at every turn, also where the card needs several for a picture. Each turn
// begins with the newest picture, moved to where the eye is by now (between.ts), so nobody waits for more than
// that. Then the card gets one part of the next one (patient.ts), or a new one is begun.

/** What follows the turn once it is on its way to the screen. The screen would wait for it otherwise. */
function afterwards() {
  const { port1, port2 } = new MessageChannel()
  let then: (() => void) | undefined
  const now = () => {
    const go = then
    then = undefined
    go?.()
  }
  port1.onmessage = now
  return (go: () => void) => {
    // Another turn may come before the last one is done with.
    now()
    then = go
    port2.postMessage(0)
  }
}

/** A picture in so many parts is begun in one turn and shown for as many, from that many on. */
export const middleOf = (every: number) => 1.5 * every - 0.5

export function beatsOn(way: Patient, between: Between, then = afterwards()) {
  return {
    /** Whether a picture can be begun in this turn. */
    free: () => !way.held(),
    /**
     * One turn, with the eye's projection as it is now. `draw` begins a picture, if the way is free, and makes
     * of it as many parts as it takes turns. `whole` shows it at once instead, however long that takes: the
     * first one, and one of another size. `handed` hears that the card got something.
     */
    turn(
      projection: ArrayLike<number>,
      { draw, whole, handed }: { draw?: () => void; whole?: boolean; handed?: (drew: boolean) => void },
    ) {
      if (whole && draw) {
        way.release()
        between.forget()
        draw()
        between.show(projection)
        handed?.(true)
        return
      }
      between.show(projection)
      const drew = !way.held() && !!draw
      if (!drew && !way.held()) return
      then(() => {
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
      })
    },
    /** Ends it, with all that waited on its way. */
    stop() {
      way.release()
      between.forget()
    },
  }
}

/** From how many turns back a way is told. One alone jumps with an uneven hand, and many see a turn late. */
export const told = 2
/** Where a number goes that was the last of these so many turns ago each, `by` turns from now. */
export function foreseen(was: number[], by: number) {
  const now = was[was.length - 1]
  return was.length < 2 ? now : now + ((now - was[0]) / (was.length - 1)) * by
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
