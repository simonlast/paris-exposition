// The floor under the pace. While one moves, a picture must not take the card longer than there is for thirty a
// second. Where it would, the next ones do less of what nobody misses: less is loaded with each, and work for later
// pictures comes in fewer of them. Shapes stay as fine as ever, as leaves that change when one stops are seen. The
// scene may have fewer dots as well, but only where a trial asks for it, as stopping is then seen too. It goes by how
// long the last pictures took, and by nothing in the scene. It is a net and no goal: above thirty it does nothing.

/** The longest a picture may take, and how much sooner it has to be done, in milliseconds. */
const longest = 1000 / 30,
  spare = 2.5
/** So many pictures tell, by the second longest of them. A single long one says nothing. */
const lately = 8,
  soonest = 4
/** Most that one picture adds, of one for each step, and what one takes back once all are well below the limit. */
const presses = 0.08,
  eases = 0.012,
  well = 0.88
/** Work for later comes in one of so many pictures at the least. Whoever waits long goes anyway (allowance.ts). */
const seldom = 4
/** So large a share of the dots is always drawn, and it changes by such steps, as each is another picture. */
const least = 0.5,
  notch = 0.1

const part = (v: number) => Math.min(1, Math.max(0, v))

export type Eases = {
  /** Work that a later picture could do as well is drawn in one of so many. */
  seldom: number
  /** How many of the dots are drawn, as a share of those there would be. */
  dots: number
}
export const atEase: Eases = { seldom: 1, dots: 1 }

const sharesOf = (press: number) => 1 - (1 - least) * part(press - 1)

/** `fewer` lets it leave out dots too. */
export function floorOf(fewer = false) {
  const most = fewer ? 2 : 1
  let press = 0,
    took: number[] = [],
    dots = 1
  return {
    /** How hard it presses, from 0 to 1, and to 2 with fewer dots. */
    press: () => press,
    /** A picture drawn in motion took so long, from its turn to its end if the next one waits for that. */
    took(ms: number) {
      took = [...took, ms].slice(-lately)
      if (took.length < soonest) return
      const usual = [...took].sort((a, b) => a - b)[Math.max(0, took.length - 2)]
      const over = usual / (longest - spare) - 1
      if (over > 0) press = Math.min(most, press + Math.min(presses, over / 4))
      else if (usual < well * (longest - spare)) press = Math.max(0, press - eases)
      // Fewer dots come by steps, and go only when it is clear that they can.
      const wished = sharesOf(press)
      if (Math.abs(wished - dots) >= notch || wished === 1 || wished === least)
        dots = Math.round(wished / notch) * notch
    },
    /** What gives way now, or where it is pressed so `hard`. Whoever stands still sees everything. */
    eases: (rests: boolean, hard = press): Eases =>
      rests || !hard
        ? atEase
        : {
            seldom: 1 + Math.round((seldom - 1) * part(hard)),
            dots: hard === press ? dots : sharesOf(hard),
          },
  }
}
