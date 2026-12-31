import { directionOf, wayOf } from '../marquetry/storedViews.ts'
import { bunch, crownGeometry, leafShape, speciesOf } from './crownNumbers.ts'
import type { Tree } from './treeMesh.ts'

// In a crown two of three bunches of leaves hide behind others, and which ones depends on where
// one stands. For 64 directions a worker looks once how much of each bunch shows. The leaves of
// one that mostly hides are drawn as one triangle each, once they are small on the screen.

const side = 8 // directions along an edge of the map
const dots = 320 // the width of a look at the crown
/** So much of a bunch shows is the most that the table tells, as a byte. */
const full = 0.5
/** Shoots of a locust and sprigs of a conifer are too open to hide anything. */
export const hides = (form: number) => speciesOf(form) < 2 || speciesOf(form) === 4

/** A row for each direction, a byte for each cluster and then for each bunch shown far off. */
export type Openness = { of: Uint8Array; many: number; low: number }

/** Looks at one direction after the other, so that whoever waits for other answers gets them between. */
export function* openness(
  form: number,
  tree: Pick<Tree, 'leaves' | 'count'>,
  order: Uint16Array,
  far: Uint16Array,
): Generator<void, Openness> {
  const { leaves, count } = tree
  const clusters = order.length / bunch
  const lists = [order, far.subarray(0, bunch * Math.floor(far.length / bunch))]
  const many = clusters + lists[1].length / bunch
  const of = new Uint8Array(side * side * many)
  const p = new Float32Array(9 * count)
  // A part at a time, as a list of corners has only 16 bits.
  const shape = leafShape('one', speciesOf(form))
  const part = 20000
  for (let a = 0; a < count; a += part) {
    const some = Math.min(part, count - a)
    const view = new DataView(leaves.buffer, leaves.byteOffset + 20 * a, 20 * some)
    p.set(
      crownGeometry({ leaves: view, count: some } as Tree, some, shape).attributes.position.array,
      9 * a,
    )
  }
  let mean = 0
  const sizeOf = (leaf: number) => leaves.getUint16(20 * leaf + 6, true)
  for (let i = 0; i < count; i++) mean += sizeOf(i) ** 2 / count
  // A large leaf stands out, so its bunch counts as more open.
  const large = lists.map((list) =>
    Float32Array.from({ length: list.length / bunch }, (_, b) => {
      let most = 0
      for (let k = 0; k < bunch; k++) most = Math.max(most, sizeOf(list[b * bunch + k]))
      return most / Math.sqrt(mean) / 1.4
    }),
  )
  const low = [Infinity, Infinity, Infinity],
    high = [-Infinity, -Infinity, -Infinity]
  for (let i = 0; i < p.length; i++) {
    low[i % 3] = Math.min(low[i % 3], p[i])
    high[i % 3] = Math.max(high[i % 3], p[i])
  }
  const middle = low.map((v, k) => (v + high[k]) / 2)
  const dot = Math.hypot(...low.map((v, k) => high[k] - v)) / dots
  const front = new Float32Array(dots * dots),
    who = new Int32Array(dots * dots)
  const shows = new Float32Array(count),
    wide = new Float32Array(count),
    px = new Float64Array(3),
    py = new Float64Array(3),
    pz = new Float64Array(3)
  for (let way = 0; way < side * side; way++) {
    yield
    const { r, u, d } = wayOf(directionOf(way % side, Math.floor(way / side), side))
    front.fill(-Infinity)
    who.fill(-1)
    shows.fill(0)
    for (let i = 0; i < count; i++) {
      for (let k = 0; k < 3; k++) {
        const o = 9 * i + 3 * k
        const a = p[o] - middle[0],
          b = p[o + 1] - middle[1],
          c = p[o + 2] - middle[2]
        px[k] = (a * r[0] + b * r[1] + c * r[2]) / dot + dots / 2
        py[k] = (a * u[0] + b * u[1] + c * u[2]) / dot + dots / 2
        pz[k] = a * d[0] + b * d[1] + c * d[2]
      }
      const x0 = px[0],
        x1 = px[1],
        x2 = px[2],
        y0 = py[0],
        y1 = py[1],
        y2 = py[2]
      const area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0)
      wide[i] = Math.abs(area) / 2
      if (!area) continue
      const left = Math.ceil(Math.min(x0, x1, x2) - 0.5),
        right = Math.floor(Math.max(x0, x1, x2) - 0.5),
        foot = Math.ceil(Math.min(y0, y1, y2) - 0.5),
        head = Math.floor(Math.max(y0, y1, y2) - 0.5)
      for (let y = Math.max(0, foot); y <= Math.min(dots - 1, head); y++)
        for (let x = Math.max(0, left); x <= Math.min(dots - 1, right); x++) {
          const h = x + 0.5,
            v = y + 0.5
          const a = ((x1 - h) * (y2 - v) - (x2 - h) * (y1 - v)) / area,
            b = ((x2 - h) * (y0 - v) - (x0 - h) * (y2 - v)) / area
          if (a < 0 || b < 0 || a + b > 1) continue
          const near = a * pz[0] + b * pz[1] + (1 - a - b) * pz[2],
            o = y * dots + x
          if (near <= front[o]) continue
          front[o] = near
          who[o] = i
        }
    }
    for (const i of who) if (i >= 0) shows[i]++
    let to = way * many
    for (const [n, list] of lists.entries())
      for (let b = 0; b < large[n].length; b++) {
        let some = 0,
          all = 0.5
        for (let k = 0; k < bunch; k++) {
          some += shows[list[b * bunch + k]]
          all += wide[list[b * bunch + k]]
        }
        of[to++] = Math.min(255, ((255 / full) * some * large[n][b]) / all)
      }
  }
  return { of, many, low: middle[1] }
}

/** How a direction lies between the four that were looked at around it. */
export function between(x: number, y: number, z: number) {
  const l = Math.abs(x) + Math.max(0, y) + Math.abs(z) || 1
  const [a, b] = [x + z, x - z].map((v) => ((v / l + 1) / 2) * (side - 1))
  const [i, j] = [a, b].map((v) => Math.min(side - 2, Math.floor(v)))
  const [u, v] = [a - i, b - j]
  return [
    [j * side + i, (1 - u) * (1 - v)],
    [j * side + i + 1, u * (1 - v)],
    [(j + 1) * side + i, (1 - u) * v],
    [(j + 1) * side + i + 1, u * v],
  ]
}
/**
 * What a bunch may show at most to count as hidden, as a sum of `weighed` bytes. `distance` is that
 * at which a leaf of its usual size looks as large as this one. Judged blind at 45, 55 and 70 m.
 */
export const hiddenBelow = (distance: number) =>
  (255 / full) * 0.3 * Math.min(1, Math.max(0, (distance - 30) / 45))
/** What shows of a bunch from there, on the scale of `hiddenBelow`. */
export const showing = ({ of, many }: Openness, ways: number[][], b: number) =>
  ways[0][1] * of[ways[0][0] * many + b] +
  ways[1][1] * of[ways[1][0] * many + b] +
  ways[2][1] * of[ways[2][0] * many + b] +
  ways[3][1] * of[ways[3][0] * many + b]

const cells = 14
/**
 * The bunches of a tree far off, those that show and those that hide, each in their order. Trees
 * seen from about the same side share the lists, so nothing is sorted while one walks past an avenue.
 */
export function sides(table: Openness, clusters: number) {
  const known = new Map<number, [shows: Uint16Array, hides: Uint16Array]>()
  return (x: number, y: number, z: number, distance: number) => {
    const l = Math.abs(x) + Math.max(0, y) + Math.abs(z) || 1
    const [i, j] = [x + z, x - z].map((v) => Math.min(cells - 1, Math.floor(((v / l + 1) / 2) * cells)))
    const step = Math.floor(hiddenBelow(distance) / 20)
    const key = (step * cells + j) * cells + i
    let both = known.get(key)
    if (!both) {
      const [a, b] = [i, j].map((n) => (2 * (n + 0.5)) / cells - 1)
      const [to, on] = [(a + b) / 2, (a - b) / 2]
      const ways = between(to, 1 - Math.abs(to) - Math.abs(on), on)
      const lists: [number[], number[]] = [[], []]
      for (let n = clusters; n < table.many; n++)
        lists[showing(table, ways, n) < 20 * step ? 1 : 0].push(n - clusters)
      both = [Uint16Array.from(lists[0]), Uint16Array.from(lists[1])]
      if (known.size > 400) known.clear()
      known.set(key, both)
    }
    return both
  }
}
