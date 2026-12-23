// How far off the simpler steps of a mass of leaves look. Rules by the size of a leaf are
// wrong by up to two times either way: a deep hedge hides much of what changes in it, and
// a small bed in flower hides nothing. So the steps are drawn here, small, and compared
// with the whole shape. A step may be taken as soon as it is no further off than the card
// is by itself, which looks at four points in each dot.
import type { Clusters } from './cut.ts'

const wide = 48 // Dots across the part that is looked at, around the middle.
const fine = 8 // Points across a dot for the truth.
const views = [
  [0.2, 0.28, 0.94],
  [0.9, 0.42, -0.1],
]
// How many times finer or coarser than the rule a step may turn out to be.
const tries = [0.35, 0.5, 0.7, 1, 1.4, 2, 2.8, 4]

// `seen` holds the corners as each view has them: across, up and near, in metres.
type Soup = { seen: Float32Array[]; looks: Float32Array; size: number }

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
  const middle = [0, 1, 2].map((k) => {
    let lo = Infinity,
      hi = -Infinity
    for (let i = k; i < position.length; i += 3) {
      lo = Math.min(lo, position[i])
      hi = Math.max(hi, position[i])
    }
    return (lo + hi) / 2
  })
  const soupOf = (pieces: number[]): Soup => {
    const corners = pieces.reduce((n, i) => n + shape.count[i], 0)
    const places = new Float32Array(3 * corners),
      own = new Float32Array((looks.length * corners) / 3)
    let c = 0
    for (const i of pieces)
      for (let k = shape.first[i]; k < shape.first[i] + shape.count[i]; k++, c++) {
        const v = shape.index[k]
        const like = v < given ? v : shape.like[v - given]
        for (let j = 0; j < 3; j++)
          places[3 * c + j] =
            (v < given ? position[3 * v + j] : shape.stand[3 * (v - given) + j]) - middle[j]
        const t = Math.floor(c / 3) * looks.length
        looks.forEach((from, j) => (own[t + j] += extra[size * like + from] / 3))
      }
    return { seen: views.map((view) => turned(places, view)), looks: own, size: looks.length }
  }
  const whole = soupOf([...shape.step.keys()].filter((i) => shape.step[i] < 0))
  const errors = [...new Set(shape.steps.filter((_, i) => i % 5 === 4))].filter((e) => e > 0)
  if (!errors.length) return
  errors.sort((a, b) => a - b)
  const last = errors[errors.length - 1]
  const soups = new Map<number, Soup>()
  // What may be taken where an error of `seen` just shows, which is half a dot.
  const rule: [seen: number, most: number][] = []
  let most = 0
  for (let seen = errors[0]; most < last && rule.length < 40; seen *= Math.SQRT2) {
    const dot = 2 * seen
    const truths = views.map((_, i) => draw(whole, i, dot, fine))
    const limit = truths.reduce((sum, truth, i) => sum + apart(truth, draw(whole, i, dot, 2)), 0)
    for (const by of tries) {
      const at = errors.reduce((best, e) => (e <= seen * by ? e : best), 0)
      if (at <= most) continue
      if (!soups.has(at)) soups.set(at, soupOf(chosen(shape, at)))
      const off = truths.reduce(
        (sum, truth, i) => sum + apart(truth, draw(soups.get(at)!, i, dot, fine)),
        0,
      )
      if (off > limit) break
      most = at
    }
    rule.push([seen, most])
    // Those are never drawn again.
    for (const e of soups.keys()) if (e < most) soups.delete(e)
  }
  for (let i = 4; i < shape.steps.length; i += 5) {
    const own = shape.steps[i]
    if (own) shape.steps[i] = rule.find(([, most]) => most >= own)?.[0] ?? own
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
// The mean look of every dot: how much of it is covered, and by what.
function draw({ seen, looks, size }: Soup, view: number, dot: number, points: number) {
  const across = wide * points
  const depth = new Float32Array(across * across).fill(-Infinity),
    front = new Int32Array(across * across).fill(-1)
  const list = seen[view]
  const scale = points / dot
  const p = new Float64Array(9)
  for (let t = 0; t < list.length; t += 9) {
    for (let k = 0; k < 9; k += 3) {
      p[k] = list[t + k] * scale + across / 2
      p[k + 1] = list[t + k + 1] * scale + across / 2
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
  const out = new Float32Array(wide * wide * (size + 1))
  const one = 1 / points ** 2
  for (let j = 0; j < across; j++)
    for (let i = 0; i < across; i++) {
      const t = front[j * across + i]
      if (t < 0) continue
      const to = (Math.floor(j / points) * wide + Math.floor(i / points)) * (size + 1)
      out[to] += one
      for (let k = 0; k < size; k++) out[to + 1 + k] += one * looks[t * size + k]
    }
  return out
}
function apart(a: Float32Array, b: Float32Array) {
  let sum = 0
  for (let i = 0; i < a.length; i++) sum += (a[i] - b[i]) ** 2
  return sum
}
