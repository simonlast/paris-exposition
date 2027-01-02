/** One turn of the screen, in milliseconds. */
const beat = 1000 / 60
/** So many of them pass between two pictures at least and at most: 20 pictures a second to 10. */
const least = 3,
  most = 6
/**
 * So large a share of its time the card may work while one stands. Above the first there are fewer pictures, and
 * more only if they stay below the second, as a pace that changes is seen more easily than a slow one.
 */
const busy = 0.8,
  idle = 0.7
/** The middle one of so many pictures tells what one takes. */
const lately = 9

/**
 * How often leaves, jets and clouds go on for whoever stands still. A picture at rest has all dots of the screen
 * and takes the card longer than one in motion, so it goes by what that is at this place and on this card. All
 * steps are as long as each other.
 */
export function calmPace() {
  let turns = least,
    work = 0,
    all: number[] = []
  return {
    /** The card worked so long on something. A picture may come in several parts. */
    took: (ms: number) => void (work += ms),
    /** A picture was begun. Only what was done since the last one counts, and only if one stood `still`. */
    drew(still: boolean) {
      if (still) all = [...all, work].slice(-lately)
      else all = []
      work = 0
      if (all.length < lately) return
      const middle = [...all].sort((a, b) => a - b)[lately >> 1]
      const share = (turns: number) => middle / (turns * beat)
      const next =
        share(turns) > busy ? turns + 1 : turns > least && share(turns - 1) < idle ? turns - 1 : turns
      if (next < least || next > most || next === turns) return
      turns = next
      all = []
    },
    /** Whether the next one is due so many milliseconds after the last. The clock of a turn is a little uneven. */
    due: (ms: number) => ms > (turns - 0.5) * beat,
  }
}
