// One budget in each picture for all that could come a picture later as well: shapes on their way to
// the card, a strip of a mirror, a patch of a shadow. If each had one of its own, they would all come
// in the same picture now and then, and that one would be late.

/** What one kind of work is asked of. */
export type Allowance = {
  /**
   * Whether it may be done in this picture. Whoever is told no asks again with the next one. It may
   * have to wait as many pictures as there are kinds that wait, and no longer.
   */
  may(): boolean
  /** Does it and takes the time, also of what could not wait: the others get less then. */
  run<T>(work: () => T): T
}
/** For whoever has no picture to be in time for. */
export const freely: Allowance = { may: () => true, run: (work) => work() }
type Kind = {
  /** How many milliseconds it takes, rather too many than too few. At first nobody knows, and it goes alone. */
  cost: number
  draws: boolean
  /** Whether one sees how old it is, as of a mirror. Then it is done as often on a slow card. */
  seen: boolean
  /** Since how many pictures it has been told no. */
  waits: number
  asked: boolean
  allowance: Allowance
}

// In so many pictures one after the other what could not wait may keep all others waiting.
const patience = 6

export function allowanceOf(clock = () => performance.now()) {
  const kinds = new Map<string, Kind>()
  let room = Infinity,
    spent = 0,
    // Whether something was drawn for later. The card takes long over that, which nobody here can see.
    drew = false,
    // Since how many pictures nothing was drawn for later.
    since = Infinity,
    pauses = false,
    thin = 1,
    /** Whether anybody was told yes. */
    went = false,
    /** Who has waited longest. It goes before the others. */
    first: Kind | undefined
  function may(kind: Kind) {
    const before = first !== kind ? first : undefined
    const waits = pauses && !kind.seen
    const free = spent < room && !(kind.draws && (drew || waits))
    // Something always goes on, even if there is less room than it takes.
    const next = !went && !before && (free || kind.waits >= patience * (kind.seen ? 1 : thin))
    const fits =
      spent + kind.cost + (before?.cost ?? 0) <= room &&
      !(kind.draws && (drew || waits || before?.draws))
    kind.asked = true
    kind.waits = next || fits ? 0 : kind.waits + 1
    went ||= next || fits
    return next || fits
  }
  function run<T>(kind: Kind, work: () => T) {
    const from = clock()
    try {
      return work()
    } finally {
      const took = clock() - from
      spent += took
      drew ||= kind.draws
      if (kind === first) first = undefined
      // What once took long may do so again, so it is forgotten slowly.
      const { cost } = kind
      kind.cost = cost < Infinity ? Math.max(took, cost + 0.1 * (took - cost)) : took
    }
  }
  return {
    /**
     * A picture begins. All of it together may take so many milliseconds. What draws for later comes in one of
     * `seldom` pictures (floor.ts).
     */
    begin(long: number, seldom = 1) {
      room = long
      spent = 0
      since = drew ? 1 : since + 1
      drew = went = false
      thin = seldom
      pauses = since < thin
      first = undefined
      for (const kind of kinds.values()) {
        // Who no longer asks doesn't hold up the others.
        if (!kind.asked) kind.waits = 0
        kind.asked = false
        if (kind.waits > (first?.waits ?? 0)) first = kind
      }
    },
    /** `draws` is for what draws a part of the scene once more: only one of those goes into a picture. */
    of(name: string, draws = false, seen = false): Allowance {
      let kind = kinds.get(name)
      if (!kind) {
        const mine: Kind = {
          ...{ cost: Infinity, draws, seen, waits: 0, asked: false },
          allowance: { may: () => may(mine), run: (work) => run(mine, work) },
        }
        kinds.set(name, (kind = mine))
      }
      return kind.allowance
    },
    /** How many milliseconds are left, at least `least`: for what can stop at any moment. */
    left: (least: number) => Math.max(least, room - spent),
  }
}
