import type { Between } from './between.ts'
import type { Patient } from './patient.ts'

// Has the screen show something new at every turn, also where the card needs several for a picture. Each turn
// begins with the newest picture, moved to where the eye is by now (between.ts), so nobody waits for more than
// that. Then the card gets one part of the next one (patient.ts), or a new one is begun.

/** Calls back once the turn is on its way to the screen. The screen would wait for what follows otherwise. */
export function afterwards(): (go: () => void) => void {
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

/** Of so many pictures some come late, and then each gets more turns. */
const heard = 12,
  lates = 3
/** Of so many nearly all would have been in time with a turn less, and then they get that. */
const row = 40,
  spared = 0.05
/** The longest a picture stays, in milliseconds. A card that needs more is late at every beat. */
const slowest = 100
/** The card has to be through a little earlier, and by more before a turn is taken away. */
const spare = 1,
  sparer = 3
/** After a turn too few it is not tried again so soon, and each time twice as long. */
const caution = 10_000,
  cautious = 160_000

/**
 * Finds out how many turns of the screen each picture stays, so that the card is through with the next one by
 * then. One that comes as soon as it can stays now for one turn and now for three, and that is seen as a jerk,
 * though there are more of them.
 */
export function rhythm() {
  let turns = 0,
    gaps: number[] = [],
    last: number | undefined,
    began = -Infinity,
    took: number[] = [],
    wait = caution,
    until = -Infinity
  // Where the page is late a turn is left out, so the shorter ones tell how long they are.
  const long = () => [...gaps].sort((a, b) => a - b)[gaps.length >> 2] ?? 1000 / 60
  const fits = (ms: number, turns: number, room = spare) => ms + room <= turns * long()
  const most = () => Math.max(1, Math.floor(slowest / long()))
  const to = (next: number) => {
    turns = Math.min(most(), Math.max(1, next))
    took = []
  }
  return {
    /** How many turns each picture stays. Unknown at first, and then as many as the first one needs. */
    turns: () => turns || Math.max(1, Math.round(1000 / 60 / long())),
    /** One turn of the screen. Tells whether it is time for the next picture. */
    due(time: number) {
      if (last !== undefined && time > last && time - last < 60) gaps = [...gaps, time - last].slice(-20)
      last = time
      return time - began > (this.turns() - 0.5) * long()
    },
    begins: (time: number) => void (began = time),
    /** The card was through with a picture so long after the turn that began it. `now` is that moment. */
    took(ms: number, now: number) {
      turns = this.turns()
      took = [...took, ms].slice(-row)
      const lately = took.slice(-heard)
      if (lately.filter((ms) => !fits(ms, turns)).length >= lates) {
        // A burst while something loads is over soon, so a few long ones don't tell how many it takes.
        const usual = [...lately].sort((a, b) => a - b)[Math.floor(0.75 * lately.length)]
        if (now < until) wait = Math.min(cautious, 2 * wait)
        until = now + wait
        return to(Math.max(turns + 1, Math.ceil((usual + spare) / long())))
      }
      if (turns > 1 && now > until && took.length === row) {
        if (took.filter((ms) => !fits(ms, turns - 1, sparer)).length > spared * row) return
        until = now + wait
        to(turns - 1)
      }
    },
  }
}

/** A card that needs less for a picture shows one at nearly every turn of a usual screen, in milliseconds. */
const easy = 14.5,
  hard = 16.5

/**
 * Whether pictures need a beat. Where the card keeps up with the screen each comes at a turn by itself, and the
 * page writes the next one while the card draws. A beat would only have them wait for each other.
 */
export function strained() {
  let took: number[] = [],
    on = false
  return {
    on: () => on,
    /** How long the card was at work on a picture while one moves. */
    took(ms: number) {
      took = [...took, ms].slice(-row)
      if (took.length < heard) return
      const share = took.filter((ms) => ms > (on ? easy : hard)).length / took.length
      if (on ? took.length < row || share > spared : share < 0.25) return
      on = !on
      took = []
    },
  }
}
