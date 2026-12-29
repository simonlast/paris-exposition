import { probe } from './switches.ts'

// While it is found out what shows, each triangle has to say its number. A corner that
// several triangles share can say only one, and drawing every corner by itself makes the card
// work out each of them again and again. But a card takes such a number from the first corner
// of a triangle alone. So the corners are listed anew: each triangle begins with one that no
// other begins with, and only where there are too few of those a corner comes twice.

/**
 * The list of corners in the new order, and for each number in it which vertex it is, with the
 * triangle that begins there in the upper half. Nothing if that would save too little.
 */
export function sharedCorners(list: ArrayLike<number>, first: number, corners: number) {
  const triangles = Math.floor(corners / 3)
  if (!triangles || triangles > 65536) return
  // How many triangles a vertex is still wanted by, so that the rarest is taken first.
  const wanted = new Map<number, number>()
  for (let i = first; i < first + 3 * triangles; i++) {
    if (list[i] > 65535) return
    wanted.set(list[i], (wanted.get(list[i]) ?? 0) + 1)
  }
  const begins = new Uint8Array(triangles)
  const taken = new Set<number>()
  for (let t = 0; t < triangles; t++) {
    let best = Infinity
    begins[t] = 3
    for (let c = 0; c < 3; c++) {
      const v = list[first + 3 * t + c],
        left = wanted.get(v)!
      wanted.set(v, left - 1)
      if (left >= best || taken.has(v)) continue
      best = left
      begins[t] = c
    }
    if (begins[t] < 3) taken.add(list[first + 3 * t + begins[t]])
  }
  const order = new Uint32Array(3 * triangles),
    told: number[] = [],
    known = new Map<number, number>()
  const numberOf = (v: number) => {
    let n = known.get(v)
    if (n === undefined) known.set(v, (n = told.push(v) - 1))
    return n
  }
  for (let t = 0; t < triangles; t++) {
    const own = begins[t] < 3,
      c = own ? begins[t] : 0
    const [a, b, d] = [0, 1, 2].map((k) => list[first + 3 * t + ((c + k) % 3)])
    const begin = own ? numberOf(a) : told.push(a) - 1
    told[begin] = a + 65536 * t
    order.set([begin, numberOf(b), numberOf(d)], 3 * t)
  }
  if (told.length > 0.8 * order.length) return
  return { order, told: Uint32Array.from(told) }
}

/**
 * If a list is the same thing so many times, one after the other and each with vertices of its own:
 * how many triangles one has, and in the upper half how many vertices. Otherwise nothing.
 */
export function evenParts(list: ArrayLike<number>, first: number, corners: number, parts: number) {
  const one = corners / parts
  if (!Number.isInteger(one / 3) || !one) return
  const step = list[first + one] - list[first]
  if (!(step > 0 && step < 65536)) return
  for (let i = first; i < first + corners; i++)
    if (i < first + one ? list[i] >= step : list[i] !== list[i - one] + step) return
  return one / 3 + 65536 * step
}

/**
 * The same for whoever wants copies drawn in parts while the eye moves (`partsOf` in shows.ts). Off
 * otherwise: it won nothing on foot, and a rise over many trees seems to pay for it.
 */
export const partIn = (...what: Parameters<typeof evenParts>) =>
  probe?.parted ? evenParts(...what) : undefined
