// Triangles of a piece, two by two. While it is found out what shows, each triangle brings its
// number, and a card takes that from the first corner of a triangle alone. So corners can only be
// shared in one order that is the same for every piece: the first of two triangles is a b c, the
// second goes on from its last corner, c d a. That is four corners to work out instead of six.
// (What a corner costs there, and how many triangles find another one: see
// log/2026-12-25-two-by-two.md)

/** So many corners two triangles take in a list. */
export const pairOf = 6
/** Which of those six are drawn. The second triangle begins where no other does. */
export const pairOrder = [0, 1, 2, 2, 4, 0]
/**
 * The same for lists of loose triangles (`userData.loose` of a shape), where hardly any two share an edge. Each
 * triangle has its own corners there and follows right behind the one before. Two by two, every second
 * one would be empty. Lists laid two by two are right in this order too, but work out six corners for two.
 */
export const looseOrder = [0, 1, 2, 3, 4, 5]

/**
 * The corners of a piece with triangles that share an edge next to each other. One that finds no
 * other is followed by one without any size, so the list may grow a little.
 */
export function twoByTwo(corner: Uint16Array): Uint16Array<ArrayBuffer> {
  const many = corner.length / 3
  const edges = new Map<number, number[]>()
  for (let t = 0; t < many; t++)
    for (let k = 0; k < 3; k++) {
      const edge = corner[3 * t + k] * 65536 + corner[3 * t + ((k + 1) % 3)]
      const some = edges.get(edge)
      if (some) some.push(t)
      else edges.set(edge, [t])
    }
  const beside = Array.from({ length: many }, (_, t) => {
    const all = new Set<number>()
    for (let k = 0; k < 3; k++)
      for (const o of edges.get(corner[3 * t + ((k + 1) % 3)] * 65536 + corner[3 * t + k]) ?? [])
        if (o !== t) all.add(o)
    return [...all]
  })
  // Those with the fewest others to choose from choose first.
  const free = beside.map((all) => all.length)
  const waiting: number[][] = [[], [], [], []]
  free.forEach((n, t) => n && waiting[Math.min(n, 3)].push(t))
  const other = new Int32Array(many).fill(-1)
  for (;;) {
    const some = waiting.find((list) => list.length)
    if (!some) break
    const t = some.pop()!
    if (other[t] >= 0) continue
    const best = beside[t]
      .filter((o) => other[o] < 0)
      .reduce((a, b) => (a < 0 || free[b] < free[a] ? b : a), -1)
    if (best < 0) continue
    other[t] = best
    other[best] = t
    for (const one of [t, best])
      for (const o of beside[one])
        if (other[o] < 0 && --free[o] > 0) waiting[Math.min(free[o], 3)].push(o)
  }
  const out: number[] = []
  for (let t = 0; t < many; t++) {
    const o = other[t]
    if (o >= 0 && o < t) continue
    out.push(...corner.subarray(3 * t, 3 * t + 3))
    if (o >= 0) out.push(...corner.subarray(3 * o, 3 * o + 3))
    else out.push(corner[3 * t + 2], corner[3 * t + 2], corner[3 * t])
  }
  return inOrder(Uint16Array.from(out))
}

/**
 * Turns every two triangles so that they are a b c and c d a. They stay the same ones, seen from
 * the same side. A packed list keeps its triangles, but not with which corner each begins.
 */
export function inOrder<L extends Uint16Array>(corner: L): L {
  for (let at = 0; at + pairOf <= corner.length; at += pairOf) {
    if (corner[at + 2] === corner[at + 3] && corner[at] === corner[at + 5]) continue
    search: for (let i = 0; i < 3; i++) {
      const c = corner[at + i],
        a = corner[at + ((i + 1) % 3)]
      for (let k = 0; k < 3; k++) {
        if (corner[at + 3 + k] !== a || corner[at + 3 + ((k + 1) % 3)] !== c) continue
        const b = corner[at + ((i + 2) % 3)],
          d = corner[at + 3 + ((k + 2) % 3)]
        corner[at] = a
        corner[at + 1] = b
        corner[at + 2] = c
        corner[at + 3] = c
        corner[at + 4] = d
        corner[at + 5] = a
        break search
      }
    }
  }
  return corner
}
