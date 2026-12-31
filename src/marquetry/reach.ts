// How far each group of copies reaches. The card alone knows how much of a group shows, and a draw of nothing
// costs it as much as any other. Most groups stand in one corner of a scene, so a box around each tells which
// of them can't lie in a picture, and those are not drawn at all.

type Reaches = { ball: ArrayLike<number>; further: number }
type Travels = Reaches & { at: number; many: number }

export function reachOf() {
  /** For each group the lowest three numbers of any of its balls, then the highest. */
  const boxes: number[][] = []
  const roams: Travels[] = []
  /** A copy whose row begins at `at` in `m`. Its shader may carry it `further`, in metres of the shape. */
  function stands(group: number, { ball, further }: Reaches, m: ArrayLike<number>, at: number) {
    const size = m[at + 12]
    // One without a size is not there.
    if (!size) return
    const box = (boxes[group] ??= [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity])
    const wide = (ball[3] + further) * Math.max(size, 1)
    for (let k = 0; k < 3; k++) {
      const row = at + 4 * k
      const middle = m[row] * ball[0] + m[row + 1] * ball[1] + m[row + 2] * ball[2] + m[row + 3]
      box[k] = Math.min(box[k], middle - wide)
      box[k + 3] = Math.max(box[k + 3], middle + wide)
    }
  }
  let last: Travels | undefined
  return {
    stands,
    /** So many copies from the one with this number on may stand elsewhere later. */
    travels: (some: Travels) => void roams.push(some),
    /** One of those does now. Where it was stays in the box, so that the others need not be gone through. */
    moved(group: number, copy: number, m: ArrayLike<number>, at: number) {
      const has = ({ at, many }: Travels) => copy >= at && copy < at + many
      if (!last || !has(last)) last = roams.find(has)
      if (!last) throw Error('A copy moves that was not said to')
      stands(group, last, m, at)
    },
    /**
     * Whether anything of a group can lie between the first four sides of a view, those at its edges, each as
     * x, y, z and constant. What is nearer or farther than the view goes counts as there.
     */
    inView: (sides: ArrayLike<number>) => (group: number) => {
      const box = boxes[group]
      if (!box) return false
      for (let i = 0; i < 16; i += 4) {
        let most = sides[i + 3]
        for (let k = 0; k < 3; k++) most += sides[i + k] * box[sides[i + k] > 0 ? k + 3 : k]
        if (most < 0) return false
      }
      return true
    },
  }
}
