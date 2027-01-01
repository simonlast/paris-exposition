import { calm as calmFair } from './calm.ts'

// How many dots the scene is drawn with. A MacBook has 6 million, and the card has no time for all
// of them sixty times a second. But whoever stands still sees every one, and then a picture may take
// longer. So the rest of them come as soon as the eye rests.

/** While one moves: so many at most, and so many to a dot of the page. */
const moving = { dots: 2.1e6, ratio: 1.5 }
/**
 * The stages: where the card falls behind, as before, and where it has time to spare. In the first the
 * scene is drawn with six tenths of those. Each holds four samples that lie apart, and
 * the picture is made of these (stretched.ts), which looks finer than half the dots do.
 */
const more = [{ ...moving, drawn: 0.6 }, moving, { dots: 3.4e6, ratio: 2 }, { dots: 4.8e6, ratio: 2 }]
/** Where it begins. */
const usual = 1
/** At rest. As many as a 4K screen has. */
const resting = { dots: 8.3e6, ratio: 3 }
/** After so many milliseconds without a change of the view it counts as resting. */
const calm = 150

/** Dots to a dot of the page, for one that is `w` by `h` on a screen of `screen` dots each. */
export function ratioFor(w: number, h: number, screen: number, rests: boolean, stage = usual) {
  const { dots, ratio } = calmFair ?? (rests ? resting : (more[stage] ?? resting))
  return Math.min(screen, ratio, Math.sqrt(dots / (w * h)))
}
/**
 * With how many dots the scene is drawn for each of the picture's while one moves, by area. The
 * picture has all dots of the screen, as at rest, so nothing gets coarser when one sets off.
 */
export function drawnAt(stage: number, w: number, h: number, screen: number) {
  if (calmFair) return 1
  const { drawn = 1 } = (more[stage] ?? {}) as { drawn?: number }
  return Math.min(1, drawn * (ratioFor(w, h, screen, false, stage) / ratioFor(w, h, screen, true)) ** 2)
}
/**
 * Follows an eye by its numbers, once a picture. Tells whether it rests, and whether it soon may.
 * Whoever `pushes` on doesn't rest, even if a wall holds them.
 */
export function restOf() {
  let last = '',
    since = 0
  return (eye: (number | string | undefined)[], now: number, pushes = false) => {
    if (calmFair) return { rests: true, soon: false }
    const text = eye.join()
    if (text !== last || pushes) since = now
    last = text
    return { rests: now - since >= calm, soon: now - since < calm }
  }
}

/** A picture that comes this many milliseconds after the one before is late, for sixty a second. */
const late = 20
/** So many pictures tell whether there is time to spare, and so few whether there is not. */
const lately = 40,
  soonest = 12
/** This long nothing is tried again after a bad try, and twice as long after each further one. */
const caution = 60_000
/**
 * To the first stage it goes only where the card is behind for long, as in a large garden: twice in a
 * row half of all `lately` pictures took more than this. A burst while something loads is not enough.
 */
const behind = 19,
  rounds = 2
/**
 * Whoever has leapt so many metres, or tries all dots again, knows nothing of the place. There the first
 * pictures of a walk decide, if so large a share of them took more than that. In a burst some are quick.
 */
const leap = 15,
  first = 20,
  nearlyAll = 0.7
/** So often a place has to be slow until one begins there with fewer. */
const sure = 2
/** All dots are tried again so many metres on, or after `caution`. Each time it fails, twice as far. */
const further = 15

/**
 * Finds out how many dots there is time for while one moves. How long the card takes for a picture
 * can't be told while the page works on the next one. So where nearly all pictures come in time it is
 * tried, but only when one sets off, as the pictures of another size cost a moment. Fewer come at once.
 */
export function stagesOf() {
  let stage = usual,
    after: number[] = [],
    bad = 0,
    careful = -Infinity,
    seen = 0,
    slow = 0,
    fell = -1,
    // Whether the first pictures at a place are still to come, and where the last one was.
    fresh = false,
    last: { x: number; z: number } | undefined,
    leapt = false,
    down: { x: number; z: number; now: number } | undefined,
    // Where it had to be fewer, and how often. Once may be from what was still loading. Whoever comes back
    // after a second time needs no slow pictures to find out again.
    known: { x: number; z: number; times: number }[] = []
  const near = (x: number, z: number) => (at: { x: number; z: number }) =>
    Math.hypot(x - at.x, z - at.z) < further
  const middle = () => [...after].sort((a, b) => a - b)[after.length >> 1]
  const share = () => after.filter((ms) => ms > late).length / after.length
  const to = (next: number) => {
    stage = next
    after = []
    seen = slow = 0
  }
  const fall = (x: number, z: number, now: number) => {
    fell = Math.min(3, fell + 1)
    to(0)
    down = { x, z, now }
    const here = known.find(near(x, z))
    if (here) here.times++
    else known.push({ x, z, times: 1 })
  }
  /** Begins to count anew after a leap. One after the other is a fast flight, and that counts on. */
  const goes = (x: number, z: number, now: number) => {
    const far = last ? Math.hypot(x - last.x, z - last.z) : 0
    last = { x, z }
    const again = leapt
    leapt = far > leap
    if (!leapt || again) return
    seen = slow = 0
    fresh = true
    if (known.find(near(x, z))?.times! >= sure) {
      fell = -1
      return fall(x, z, now)
    }
    // That the last place was slow says nothing of this one.
    if (stage) return
    to(usual)
    fell = -1
  }
  return {
    stage: () => stage,
    /** One sets off from a place, on a page of so many dots of its own and with a screen that has more. */
    setsOff(w: number, h: number, screen: number, now: number, { x, z } = { x: 0, z: 0 }) {
      goes(x, z, now)
      if (after.length < lately || stage === more.length) return
      if (!stage) {
        const { now: since, x: a, z: b } = down!
        const far = Math.hypot(x - a, z - b) > further * 2 ** fell
        if ((far || now - since > caution) && share() <= 0.1) {
          to(usual)
          fresh = true
        }
        return
      }
      if (now < careful || share() > 0.05) return
      const dots = (stage: number) => ratioFor(w, h, screen, false, stage) ** 2
      if (dots(stage + 1) > 1.01 * dots(stage)) to(stage + 1)
    },
    /** A picture drawn in motion from there came so long after the one before. */
    took(ms: number, now: number, { x, z } = { x: 0, z: 0 }) {
      goes(x, z, now)
      after.push(ms)
      if (after.length > lately) after.shift()
      if (!stage) return
      if (stage > usual) {
        if (after.length < soonest || share() <= 0.15) return
        to(stage - 1)
        careful = now + caution * 2 ** bad++
        return
      }
      seen++
      if (fresh && seen === first) {
        fresh = false
        if (after.slice(-first).filter((ms) => ms > behind).length >= nearlyAll * first)
          return fall(x, z, now)
      }
      if (seen >= lately) {
        seen = 0
        if (middle() <= behind) {
          // It held, so the next slow place is the first again.
          slow = 0
          fell = -1
          if (known.length) known = known.filter((at) => !near(x, z)(at))
          return
        }
        if (++slow < rounds) return
        fall(x, z, now)
      }
    },
  }
}

/** A picture gets so many turns of the screen at least and at most where the last ones are moved in between. */
const few = 2,
  many = 3
/** One turn of the screen, in milliseconds. */
const beat = 1000 / 60
/**
 * Three turns are tried where so large a share of the turns showed nothing new, in so many of them. These are what
 * one feels. That a picture takes longer than its turns is no harm as long as the last ones go on.
 */
const lost = 0.05,
  tried = 60,
  // A single long stop of the page counts as no more than this.
  worst = 4
/** They stay where less than so much of that is still lost. Otherwise the page is late, and not the card. */
const helped = 0.6
/** After so long two are tried again, and the other way round. Each time it was for nothing, twice as long. */
const patience = 10_000,
  longest = 160_000

/**
 * In how many turns of the screen a picture is drawn, and with how many dots. Where `can` says that the last
 * ones can be moved in between (marquetry/beats.ts), two turns leave time for more dots than one, and what one
 * sees changes evenly. Where the screen still misses turns three may help, as each part of a picture has to fit
 * into one. But then fewer are drawn, so they stay only where that brings more. Fewer dots come last.
 */
export function paceOf(can: () => boolean) {
  const stages = stagesOf()
  let turns = few,
    // For each of the last turns, how many were missed with it.
    missed: number[] = [],
    // The same for the picture that is drawn now, and whether the last ones took longer than their turns.
    own = { turns: 0, missed: 0 },
    long: boolean[] = [],
    last: number | undefined,
    // What was lost with the other number of turns, while this one has yet to prove itself.
    before: number | undefined,
    wait = patience,
    until = -Infinity
  const share = () => {
    const sum = missed.reduce((a, b) => a + b, 0)
    return sum / (missed.length + sum || 1)
  }
  const to = (next: number, now: number, was?: number) => {
    turns = next
    missed = []
    long = []
    before = was
    until = now + wait
  }
  const judge = (now: number) => {
    const gone = share()
    if (before !== undefined) {
      // Three have to be clearly better than two were, and two good enough by themselves.
      if (turns === many ? gone >= helped * before : gone > lost) {
        wait = Math.min(longest, 2 * wait)
        return to(turns === many ? few : many, now)
      }
      before = undefined
      wait = patience
      until = now + wait
    } else if (now > until) {
      if (turns === many) return to(few, now, gone)
      if (gone > lost) return to(many, now, gone)
    }
  }
  return {
    /** How many turns each picture gets. */
    every: () => (can() ? turns : 1),
    stage: stages.stage,
    setsOff(...all: Parameters<typeof stages.setsOff>) {
      // There is no time for more dots than usual where pictures take longer than two turns.
      const none = turns === many || long.filter(Boolean).length > 0.05 * long.length
      if (!can() || !none || !stages.stage()) stages.setsOff(...all)
    },
    /**
     * One turn of the screen while one moves. `full` if the card was behind by more than a turn, so that what the
     * last one showed came too late. Without a time the row ends, as when one stops.
     */
    turned(now?: number, full = false) {
      if (now === undefined) return void (last = undefined)
      if (last !== undefined) {
        const gone = Math.min(worst, Math.max(0, Math.round((now - last) / beat) - 1) + (full ? 1 : 0))
        missed = [...missed, gone].slice(-tried)
        own.turns++
        own.missed += gone
      }
      last = now
      // More dots than usual go first.
      if (missed.length >= tried && stages.stage() <= usual) judge(now)
    },
    /** A picture came so long after the one before, and they were given so many turns each. */
    took(ms: number, given: number, now: number, at?: { x: number; z: number }) {
      if (!can()) return stages.took(ms / given, now, at)
      const { turns: seen, missed: gone } = own
      own = { turns: 0, missed: 0 }
      long = [...long, ms > given * beat + 4].slice(-lately)
      if (stages.stage() > usual) return stages.took(ms / given, now, at)
      // It is not yet known whether fewer dots are needed as long as three turns were not tried.
      const open = turns === few && (before !== undefined || now > until)
      stages.took(open ? beat : beat * (1 + gone / Math.max(1, seen)), now, at)
    },
  }
}
