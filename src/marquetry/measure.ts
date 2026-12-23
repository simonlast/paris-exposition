// How far off the simpler steps of a mass of leaves look. Rules by the size of a leaf are
// wrong by up to two times either way: a deep hedge hides much of what changes in it, and
// a small bed in flower hides nothing. So the steps are drawn here, small, and compared
// with the whole shape. A step may be taken as soon as it is no further off than the card
// is by itself, which looks at four points in each dot.
import type { Clusters } from './cut.ts'

const wide = 48 // Dots across the part that is looked at, around the middle.
const fine = 8 // Points across a dot for the truth.
// Leaves against the sky are judged by themselves, as the thick of a shrub would hide what
// changes at its tips. Fewer dots than this say nothing.
const enough = 60
// They may only be this much further off than the card, as nothing behind them hides it.
const barer = 1.2
// The four of them that a card looks at.
const four = [
  [3, 1],
  [7, 3],
  [1, 5],
  [5, 7],
].map(([x, y]) => y * fine + x)
const every = Array.from({ length: fine * fine }, (_, i) => i)
const views = [
  [0.2, 0.28, 0.94],
  [0.9, 0.42, -0.1],
]
// How many times finer or coarser than the rule a step may turn out to be, and how much
// rougher each try is than the one before.
const finest = 0.35,
  roughest = 6,
  closer = 2 ** 0.25
// How far off a step may be, as a share of how far off the card is by itself. In a lit bed of
// 200 plants, at 22 and at 70 m, plants are then 21 and 23 of 255 off the truth (every
// leaf and 144 samples a dot), where every leaf drawn by the card is 17 and 20 off.
const bar = 2
// In a mass of leaves one that is a little off is hard to find, so the rule takes twice the
// error. What is this many dots wide or less is too small to be judged better by its picture.
export const lenient = 2
const small = 24

// `seen` holds the corners as each view has them: across, up and near, in metres.
type Soup = { seen: Float32Array[]; looks: Float32Array; size: number }
/** A part that is looked at: from where, and how far its middle is from that of the shape. */
type Part = { view: number; x: number; y: number }

/** Which pieces stand for the shape where an error of `most` cannot be seen. */
export function chosen({ step, steps, begin, from }: Clusters, most: number) {
  const taker = new Float32Array(step.length).fill(Infinity)
  for (let s = 0; s + 1 < begin.length; s++)
    for (let k = begin[s]; k < begin[s + 1]; k++) taker[from[k]] = steps[5 * s + 4]
  const out: number[] = []
  step.forEach((s, i) => {
    if ((s < 0 ? 0 : steps[5 * s + 4]) <= most && taker[i] > most) out.push(i)
  })
  return out
}

/** `extra` holds `size` numbers a vertex, of which those with a weight in `counts` are compared. */
export function measured(
  shape: Clusters,
  position: Float32Array,
  extra: Float32Array,
  size: number,
  counts: readonly number[],
) {
  const looks = counts.flatMap((weight, i) => (weight ? [i] : []))
  const given = position.length / 3
  const ends = [0, 1, 2].map((k) => {
    let lo = Infinity,
      hi = -Infinity
    for (let i = k; i < position.length; i += 3) {
      lo = Math.min(lo, position[i])
      hi = Math.max(hi, position[i])
    }
    return [lo, hi]
  })
  const middle = ends.map(([lo, hi]) => (lo + hi) / 2)
  const soupOf = (pieces: number[]): Soup => {
    const corners = pieces.reduce((n, i) => n + shape.count[i], 0)
    const places = new Float32Array(3 * corners),
      own = new Float32Array((looks.length * corners) / 3)
    let c = 0
    for (const i of pieces)
      for (let k = shape.first[i]; k < shape.first[i] + shape.count[i]; k++, c++) {
        const v = shape.index[k]
        for (let j = 0; j < 3; j++)
          places[3 * c + j] =
            (v < given ? position[3 * v + j] : shape.stand[3 * (v - given) + j]) - middle[j]
        const t = Math.floor(c / 3) * looks.length
        const [list, first] = v < given ? [extra, size * v] : [shape.looks, size * (v - given)]
        looks.forEach((from, j) => (own[t + j] += list[first + from] / 3))
      }
    return { seen: views.map((view) => turned(places, view)), looks: own, size: looks.length }
  }
  const bounds = views.map((view) => {
    const seen = turned(
      position.map((x, i) => x - middle[i % 3]),
      view,
    )
    const most = [-Infinity, -Infinity]
    for (let i = 0; i < seen.length; i++) if (i % 3 < 2) most[i % 3] = Math.max(most[i % 3], seen[i])
    return most
  })
  // Close by only a part of the shape is looked at: its middle, its top and one side.
  const partsOf = (dot: number) =>
    bounds.flatMap(([right, top], view): Part[] => {
      const half = (wide * dot) / 2
      return [
        { view, x: 0, y: 0 },
        ...(top > half ? [{ view, x: 0, y: top - half }] : []),
        ...(right > half ? [{ view, x: right - half, y: 0 }] : []),
      ]
    })
  const errors = [...new Set(shape.steps.filter((_, i) => i % 5 === 4))].filter((e) => e > 0)
  if (!errors.length) return
  errors.sort((a, b) => a - b)
  const last = errors[errors.length - 1]
  const soups = new Map<number, Soup>()
  const soup = (at: number) => {
    if (!soups.has(at)) soups.set(at, soupOf(chosen(shape, at)))
    return soups.get(at)!
  }
  // What may be taken where an error of `seen` just shows, which is half a dot.
  const rule: [seen: number, most: number][] = []
  let most = 0
  // Nearer than where it is some thousand dots wide the rule will do.
  const extent = Math.max(...ends.map(([lo, hi]) => hi - lo))
  const nearest = extent / 3000
  for (let seen = Math.max(nearest, errors[0]); most < last && rule.length < 60; seen *= 2 ** 0.25) {
    const dot = 2 * seen
    // What will do for dots an eighth as large stands for the whole shape.
    const truth = rule[rule.length - 12]?.[1] ?? 0
    const parts = partsOf(dot).map((part) => {
      const front = draw(soup(truth), part, dot)
      const look = looksOf(front, soup(truth), every)
      return { part, look, limit: apart(look, looksOf(front, soup(truth), four), looks.length) }
    })
    for (let next = 0; most < last; most = next) {
      // A little rougher each time, but never past what is far beyond the rule.
      const goal = Math.max(most * closer, seen * finest)
      next = errors.find((e) => e >= goal) ?? last
      if (next > seen * roughest) break
      const rough = parts.some(({ part, look, limit }) => {
        const off = apart(look, looksOf(draw(soup(next), part, dot), soup(next), every), looks.length)
        return off.some(
          ({ sum, dots }, i) => dots >= enough && sum > limit[i].sum * (i ? barer : bar) ** 2,
        )
      })
      if (rough) break
    }
    if (extent < small * dot)
      most = Math.max(
        most,
        errors.reduce((best, e) => (e <= lenient * seen ? e : best), 0),
      )
    rule.push([seen, most])
    // Those are never drawn again.
    for (const e of soups.keys()) if (e < truth) soups.delete(e)
  }
  for (let i = 4; i < shape.steps.length; i += 5) {
    const own = shape.steps[i]
    if (own)
      shape.steps[i] =
        own <= nearest ? own / lenient : (rule.find(([, most]) => most >= own)?.[0] ?? own)
  }
}

function turned(places: Float32Array, [x, y, z]: number[]) {
  const flat = Math.hypot(x, z)
  const out = new Float32Array(places.length)
  for (let i = 0; i < places.length; i += 3) {
    const a = places[i],
      b = places[i + 1],
      c = places[i + 2]
    out[i] = (a * z - c * x) / flat
    out[i + 1] = b * flat - (y * (a * x + c * z)) / flat
    out[i + 2] = a * x + b * y + c * z
  }
  return out
}
// Which triangle is in front at every point.
const across = wide * fine
function draw({ seen }: Soup, { view, x, y }: Part, dot: number) {
  const depth = new Float32Array(across * across).fill(-Infinity),
    front = new Int32Array(across * across).fill(-1)
  const list = seen[view]
  const scale = fine / dot,
    across0 = across / 2 - x * scale,
    up0 = across / 2 - y * scale
  const p = new Float64Array(9)
  for (let t = 0; t < list.length; t += 9) {
    for (let k = 0; k < 9; k += 3) {
      p[k] = list[t + k] * scale + across0
      p[k + 1] = list[t + k + 1] * scale + up0
      p[k + 2] = list[t + k + 2]
    }
    const left = Math.min(p[0], p[3], p[6]),
      most = Math.max(p[0], p[3], p[6]),
      low = Math.min(p[1], p[4], p[7]),
      high = Math.max(p[1], p[4], p[7])
    const x0 = Math.max(0, Math.ceil(left - 0.5)),
      x1 = Math.min(across - 1, Math.floor(most - 0.5)),
      y0 = Math.max(0, Math.ceil(low - 0.5)),
      y1 = Math.min(across - 1, Math.floor(high - 0.5))
    if (x0 > x1 || y0 > y1) continue
    const area = (p[3] - p[0]) * (p[7] - p[1]) - (p[6] - p[0]) * (p[4] - p[1])
    if (!area) continue
    for (let j = y0; j <= y1; j++)
      for (let i = x0; i <= x1; i++) {
        const u = i + 0.5,
          v = j + 0.5
        const a = ((p[3] - u) * (p[7] - v) - (p[6] - u) * (p[4] - v)) / area,
          b = ((p[6] - u) * (p[1] - v) - (p[0] - u) * (p[7] - v)) / area,
          c = 1 - a - b
        if (a < 0 || b < 0 || c < 0) continue
        const near = a * p[2] + b * p[5] + c * p[8],
          at = j * across + i
        if (near > depth[at]) {
          depth[at] = near
          front[at] = t / 9
        }
      }
  }
  return front
}
// The mean look of every dot by some of its points: how much is covered, and by what.
function looksOf(front: Int32Array, { looks, size }: Soup, points: number[]) {
  const out = new Float32Array(wide * wide * (size + 1))
  const one = 1 / points.length
  for (let j = 0, to = 0; j < wide; j++)
    for (let i = 0; i < wide; i++, to += size + 1)
      for (const at of points) {
        const t = front[(j * fine + Math.floor(at / fine)) * across + i * fine + (at % fine)]
        if (t < 0) continue
        out[to] += one
        for (let k = 0; k < size; k++) out[to + 1 + k] += one * looks[t * size + k]
      }
  return out
}
// How far two pictures are from each other: where the first is full, and where sky shows.
function apart(a: Float32Array, b: Float32Array, size: number) {
  const out = [
    { sum: 0, dots: 0 },
    { sum: 0, dots: 0 },
  ]
  for (let i = 0; i < a.length; i += size + 1) {
    const cover = a[i]
    const part = out[cover < 0.99 ? 1 : 0]
    if (cover) part.dots++
    for (let k = i; k <= i + size; k++) part.sum += (a[k] - b[k]) ** 2
  }
  return out
}
