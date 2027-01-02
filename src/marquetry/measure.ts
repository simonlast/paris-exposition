// How far off the simpler steps of a shape look, for every kind of shape. Rules by size are wrong by up to ten
// times either way: a fold in a carved panel changes the light on it and not its outline, a deep hedge hides much of
// what changes in it, and a small bed in flower hides nothing. So the steps are drawn here, small, from four sides,
// and compared with the whole shape. A step may be taken as soon as it is hardly further off than the card is by
// itself, which looks at four points in each dot.
import type { Clusters } from './cut.ts'

const window = 48 // Dots across the part that is looked at.
const fine = 4 // Points across a dot for the truth.
// A step may be so many times further off than the card is. A stricter limit against the sky gave plants four times
// the triangles, though they stand among others of their kind.
const further = 4
// The card is off at random, and a plant made of four shards is off all over. So both are compared a second and a
// third time with dots twice and four times as wide, in which what is random is gone.
const blurs = [1, 2, 4]
// One dot of error is as much as shows in pictures whose dots are 2.4 of the screen's. With that a hedge close by takes
// the triangles that it took by size, and plants far off keep their form.
const error = 1 / 1.2
// Light or colour that is off by so much all over isn't seen, and neither is one dot in all. At .05 carved stone
// takes three times the triangles.
const faint = 0.12,
  one = 1,
  // But somebody looks at a small thing by itself, such as the mark of an hour.
  mark = 0.3
// The four points that a card looks at.
const four = [
  [1, 0],
  [3, 1],
  [0, 2],
  [2, 3],
].map(([x, y]) => y * fine + x)
const every = Array.from({ length: fine * fine }, (_, i) => i)
// One from each side, or the back of a house would never be looked at.
const views = [
  [0.2, 0.28, 0.94],
  [0.9, 0.42, -0.1],
  [-0.3, 0.3, -0.9],
  [-0.92, 0.35, 0.2],
]
// What lies across, up and towards the eye in each.
const axes = views.map(([x, y, z]) => {
  const flat = Math.hypot(x, z)
  return [
    [z / flat, 0, -x / flat],
    [(-y * x) / flat, flat, (-y * z) / flat],
    [x, y, z],
  ]
})
// How many times finer or coarser than the rule by size a step may turn out to be, and how much rougher each try is
// than the one before. Dots are as much larger each time as the last one says.
const finest = 0.35,
  roughest = 6,
  rougher = 2 ** 0.25,
  closer = Math.SQRT2
// Nearer than where it is so many dots wide what the last pictures said goes on, but no laxer than this.
const closeBy = 1500,
  lax = 2

/**
 * A number of each corner that shows. `weight` is how much light or colour a change of one makes. What `slides`
 * instead, such as the place in a picture, moves so many metres for a change of one.
 */
export type Look = { at: number; weight: number; slides?: number }
/** A part that is looked at: from where, how far its middle is from that of the shape, and how many dots across. */
type Part = { view: number; x: number; y: number; wide?: number }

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

/** Puts the error of every step right. `extra` holds `size` numbers a vertex, of which `looks` are compared. */
export function measured(
  shape: Clusters,
  position: Float32Array,
  extra: Float32Array,
  size: number,
  looks: readonly Look[],
  loose = false,
) {
  const given = position.length / 3
  const lo = [Infinity, Infinity, Infinity],
    hi = [-Infinity, -Infinity, -Infinity]
  position.forEach((v, i) => {
    lo[i % 3] = Math.min(lo[i % 3], v)
    hi[i % 3] = Math.max(hi[i % 3], v)
  })
  const middle = lo.map((v, k) => (v + hi[k]) / 2)
  const errors = [...new Set(shape.steps.filter((_, i) => i % 5 === 4))].filter((e) => e > 0)
  if (!errors.length) return
  errors.sort((a, b) => a - b)
  const last = errors[errors.length - 1]
  const many = looks.length
  const pieces = new Map<number, number[]>()
  const at = (most: number) => {
    if (!pieces.has(most)) pieces.set(most, chosen(shape, most))
    return pieces.get(most)!
  }
  // What each corner looks like, those that steps have made behind the others.
  const own = new Float32Array(many * (given + shape.stand.length / 3))
  for (let v = 0; v < own.length / many; v++)
    looks.forEach(({ at, weight, slides }, k) => {
      const [list, i] = v < given ? [extra, v] : [shape.looks, v - given]
      own[many * v + k] = (slides ?? weight) * list[size * i + at]
    })
  const corner = new Float64Array(9)
  const along = (axis: number[], list: ArrayLike<number>, i: number) =>
    axis[0] * (list[i] - middle[0]) +
    axis[1] * (list[i + 1] - middle[1]) +
    axis[2] * (list[i + 2] - middle[2])
  // Most pieces of something large stand beside the part that is looked at.
  const within = (some: number[], { view, x, y, wide = window }: Part, dot: number) => {
    const [right, up] = axes[view]
    return some.filter((i) => {
      const reach = shape.ball[4 * i + 3] + (wide * dot) / 2
      return (
        Math.abs(along(right, shape.ball, 4 * i) - x) <= reach &&
        Math.abs(along(up, shape.ball, 4 * i) - y) <= reach
      )
    })
  }
  // What is in front at every point: how near it comes, and how it looks there.
  function draw(some: number[], { view, x, y, wide = window }: Part, dot: number) {
    const across = wide * fine
    const depth = new Float32Array(across * across).fill(-Infinity),
      facing = new Float32Array(across * across),
      front = new Uint32Array(across * across),
      shares = new Float32Array(2 * across * across),
      tones = new Float32Array(many * across * across)
    const [right, up, near] = axes[view]
    const scale = fine / dot,
      across0 = across / 2 - x * scale,
      up0 = across / 2 - y * scale
    for (const i of some)
      for (let t = shape.first[i]; t < shape.first[i] + shape.count[i]; t += 3) {
        for (let k = 0; k < 3; k++) {
          const v = shape.index[t + k],
            [list, c] = v < given ? [position, 3 * v] : [shape.stand, 3 * (v - given)]
          corner[3 * k] = along(right, list, c) * scale + across0
          corner[3 * k + 1] = along(up, list, c) * scale + up0
          corner[3 * k + 2] = along(near, list, c)
        }
        const [ax, ay, az, bx, by, bz, cx, cy, cz] = corner
        const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)),
          x1 = Math.min(across - 1, Math.floor(Math.max(ax, bx, cx) - 0.5)),
          y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)),
          y1 = Math.min(across - 1, Math.floor(Math.max(ay, by, cy) - 0.5))
        const area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay)
        if (x0 > x1 || y0 > y1 || !area) continue
        const [ux, uy, uz] = [bx - ax, by - ay, scale * (bz - az)],
          [wx, wy, wz] = [cx - ax, cy - ay, scale * (cz - az)]
        const straight = Math.abs(area) / Math.hypot(uy * wz - uz * wy, uz * wx - ux * wz, area)
        for (let j = y0; j <= y1; j++)
          for (let i = x0; i <= x1; i++) {
            const u = i + 0.5,
              v = j + 0.5
            const a = ((bx - u) * (cy - v) - (cx - u) * (by - v)) / area,
              b = ((cx - u) * (ay - v) - (ax - u) * (cy - v)) / area,
              c = 1 - a - b
            if (a < 0 || b < 0 || c < 0) continue
            const z = a * az + b * bz + c * cz,
              to = j * across + i
            if (z <= depth[to]) continue
            depth[to] = z
            facing[to] = straight
            front[to] = t
            shares[2 * to] = a
            shares[2 * to + 1] = b
          }
      }
    // How it looks matters only for what is in front at the end.
    for (let to = 0; to < depth.length; to++) {
      if (depth[to] === -Infinity) continue
      const a = shares[2 * to],
        b = shares[2 * to + 1],
        t = front[to]
      const [u, v, w] = [0, 1, 2].map((n) => many * shape.index[t + n])
      for (let k = 0; k < many; k++)
        tones[many * to + k] = a * own[u + k] + b * own[v + k] + (1 - a - b) * own[w + k]
    }
    return { depth, facing, tones, wide }
  }
  const extent = Math.max(...hi.map((v, k) => v - lo[k]))
  // Where a view has the edge of it, as a round thing shows there first that it is not.
  const edges = axes.map(([right, up]) => {
    const away = (v: number) => {
      const p = [0, 1, 2].map((k) => position[3 * v + k] - middle[k])
      return [dot3(right, p), dot3(up, p)]
    }
    let best = [0, 0]
    for (let i = 0; i < shape.index.length; i += 3) {
      const v = shape.index[i]
      if (v >= given) continue
      const [x, y] = away(v)
      if (x + y > best[0] + best[1]) best = [x, y]
    }
    return best
  })
  // All of it if it is small enough. Else its edge, and where steps of about this error stand: a wall is blank for
  // the most part.
  const partsOf = (seen: number): Part[] => {
    if (extent <= 2 * window * seen) return axes.map((_, view) => ({ view, x: 0, y: 0 }))
    const some: number[] = []
    for (let s = 0; s < shape.steps.length; s += 5)
      if (shape.steps[s + 4] >= finest * seen && shape.steps[s + 4] <= roughest * seen) some.push(s)
    const places = (some.length ? [0.12, 0.5, 0.88] : []).map((share) => {
      const s = some[Math.floor(share * some.length)]
      return middle.map((m, k) => shape.steps[s + k] - m)
    })
    return axes.flatMap(([right, up], view) => [
      { view, x: edges[view][0], y: edges[view][1] },
      ...places.map((p) => ({ view, x: dot3(right, p), y: dot3(up, p) })),
    ])
  }
  // What may be taken where an error of `seen` just shows, which is half a dot.
  const rule: [seen: number, most: number][] = []
  let most = 0
  const nearest = extent / (2 * closeBy)
  for (let seen = Math.max(nearest, errors[0]); most < last && rule.length < 60; seen *= closer) {
    const dot = 2 * seen
    // What will do for dots an eighth as large stands for the whole shape.
    const truth = rule[rule.length - 6]?.[1] ?? 0
    const parts = partsOf(seen).map((part) => {
      const pieces = within(at(truth), part, dot)
      let known: ReturnType<typeof first> | undefined
      const first = () => {
        const drawn = draw(pieces, part, dot)
        const look = looksOf(drawn, every, many)
        const card = looksOf(drawn, four, many)
        return blurs.map((blur) => {
          const truth = blurred(look, blur, many + 2)
          return {
            blur,
            truth,
            limit: apart(truth, blurred(card, blur, many + 2), looks, blur * dot).sum,
          }
        })
      }
      // Whether somebody sees other pieces there. The same ones need no second look.
      let fine = pieces
      return (most: number) => {
        const other = within(at(most), part, dot)
        if (same(other, fine)) return false
        const look = looksOf(draw(other, part, dot), every, many)
        const rough = (known ??= first()).some(({ blur, truth, limit }) => {
          const { sum, dots } = apart(truth, blurred(look, blur, many + 2), looks, blur * dot)
          return sum > limit * further ** 2 + faint ** 2 * dots + one / blur ** 4
        })
        if (!rough) fine = other
        return rough
      }
    })
    for (let next = 0; most < last; most = next) {
      // A little rougher each time, but never past what is far beyond the rule.
      const goal = Math.max(most * rougher, seen * finest)
      next = errors.find((e) => e >= goal) ?? last
      if (next > seen * roughest) break
      if (parts.some((shows) => shows(next))) break
    }
    rule.push([seen, most])
  }
  // What is there just before each step and with it, as the errors told at first.
  const before = shape.steps.slice()
  const [first, allowed] = rule[0]
  const close = Math.min(lax, Math.max(finest, allowed / first))
  for (let i = 4; i < shape.steps.length; i += 5) {
    const own = shape.steps[i]
    if (!own) continue
    const k = rule.findIndex(([, most]) => most >= own)
    if (k <= 0) shape.steps[i] = error * Math.min(first, own / close)
    else {
      // Between two sizes it goes on evenly, so that steps come one by one and not in groups.
      const [[seen, most], [next, more]] = [rule[k - 1], rule[k]]
      shape.steps[i] = error * (seen + ((next - seen) * (own - most)) / (more - most))
    }
  }
  /** Keeps a small part for as long as it is missed where it stood, and with it all that was made from it. */
  function missed(goes: number[][]) {
    const { steps, step, from, begin } = shape
    const told = { ...shape, steps: before }
    const views = new Map<number, number[]>()
    const all = (most: number) => {
      if (!views.has(most)) views.set(most, chosen(told, most))
      return views.get(most)!
    }
    goes.forEach((parts, s) => {
      const e = 5 * s + 4
      for (let k = begin[s]; k < begin[s + 1]; k++)
        if (step[from[k]] >= 0) steps[e] = Math.max(steps[e], steps[5 * step[from[k]] + 4])
      let was: number[] | undefined, now: number[]
      for (let p = 0; p < parts.length && steps[e] < parts[p + 4]; p += 5) {
        const long = parts[p + 3]
        const spot = middle.map((m, k) => parts[p + k] - m)
        if (!was) {
          now = all(before[e])
          was = [...now.filter((i) => step[i] !== s), ...from.subarray(begin[s], begin[s + 1])]
        }
        const shows = (dot: number) => {
          // Only the dots around it count.
          const wide = Math.min(window, 2 * Math.ceil(long / dot / 2) + 2)
          return axes.some(([right, up], view) => {
            const part = { view, x: dot3(right, spot), y: dot3(up, spot), wide }
            const whole = draw(within(was!, part, dot), part, dot)
            const truth = looksOf(whole, every, many)
            const limit = apart(truth, looksOf(whole, four, many), looks, dot).sum
            const less = looksOf(draw(within(now, part, dot), part, dot), every, many)
            return apart(truth, less, looks, dot).sum > limit * further ** 2 + mark
          })
        }
        while (steps[e] < parts[p + 4] && shows((2 * steps[e]) / error)) steps[e] *= closer
      }
    })
  }
  // In a mass of leaves others stand for the one that goes.
  if (shape.goes && !loose) missed(shape.goes)
  // From here on all of it is in each picture (`partsOf`).
  if (loose) plates(shape, position, (error * extent) / (2 * window))
}

// A large leaf that stands for many may fit their outline well, and still it is a plate. It has grown by no more than
// this many dots from where it is drawn. With twice as many a geranium six metres away is made of shards.
// Where all of the plant was held against its picture a little more will do: far off that saves a sixth of all leaves.
const plate = 6,
  small = 8
function plates(
  { index, first, count, step, steps, from, begin, stand, like }: Clusters,
  position: Float32Array,
  whole: number,
) {
  const given = position.length / 3
  const long = (list: Float32Array, a: number, b: number) =>
    Math.hypot(...[0, 1, 2].map((c) => list[3 * a + c] - list[3 * b + c]))
  const all = new Float32Array(position.length + stand.length)
  all.set(position)
  all.set(stand, position.length)
  const own = (v: number) => (v < given ? v : like[v - given])
  const widest = new Float32Array(steps.length / 5)
  step.forEach((s, i) => {
    if (s < 0) return
    for (let t = first[i]; t < first[i] + count[i]; t += 3)
      for (let k = 0; k < 3; k++) {
        const [a, b] = [index[t + k], index[t + ((k + 1) % 3)]]
        if (a >= given || b >= given)
          widest[s] = Math.max(widest[s], long(all, a, b) - long(position, own(a), own(b)))
      }
  })
  widest.forEach((wide, s) => {
    // Nor does it come before what it was made from.
    const made = Array.from(from.subarray(begin[s], begin[s + 1]), (i) =>
      step[i] < 0 ? 0 : steps[5 * step[i] + 4],
    )
    const fits = Math.min(wide / plate, Math.max(wide / small, whole))
    steps[5 * s + 4] = Math.max(steps[5 * s + 4], fits, ...made)
  })
}

const same = (a: number[], b: number[]) => a.length === b.length && a.every((v, i) => v === b[i])
const dot3 = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
type Drawn = { depth: Float32Array; facing: Float32Array; tones: Float32Array; wide: number }
// The mean look of every dot by some of its points: how much is covered, how straight that faces the eye, and its looks.
function looksOf({ depth, facing, tones, wide }: Drawn, points: number[], size: number) {
  const across = wide * fine
  const out = new Float32Array(wide * wide * (size + 2))
  const share = 1 / points.length
  for (let j = 0, to = 0; j < wide; j++)
    for (let i = 0; i < wide; i++, to += size + 2)
      for (const point of points) {
        const at = (j * fine + Math.floor(point / fine)) * across + i * fine + (point % fine)
        if (depth[at] === -Infinity) continue
        out[to] += share
        out[to + 1] += share * facing[at]
        for (let k = 0; k < size; k++) out[to + 2 + k] += share * tones[at * size + k]
      }
  return out
}
// The same picture with so many dots each way made one.
function blurred(look: Float32Array, blur: number, size: number) {
  if (blur === 1) return look
  const wide = Math.sqrt(look.length / size)
  const less = wide / blur
  const out = new Float32Array(less * less * size)
  for (let j = 0, at = 0; j < wide; j++)
    for (let i = 0; i < wide; i++) {
      const to = (Math.floor(j / blur) * less + Math.floor(i / blur)) * size
      for (let k = 0; k < size; k++) out[to + k] += look[at++] / blur ** 2
    }
  return out
}
// How far two pictures are from each other.
function apart(a: Float32Array, b: Float32Array, looks: readonly Look[], dot: number) {
  const all = { sum: 0, dots: 0 }
  const size = looks.length + 2
  for (let i = 0; i < a.length; i += size) {
    if (!a[i] && !b[i]) continue
    all.dots++
    let sum = (a[i] - b[i]) ** 2
    for (let k = 2; k < size; k++) {
      const { slides, weight } = looks[k - 2]
      if (!slides) sum += (a[i + k] - b[i + k]) ** 2
      else if (a[i] && b[i]) {
        // By how many dots a pattern has moved there, seen on what both cover. On what is seen from the side it looks
        // that much less.
        const far = (Math.abs(a[i + k] / a[i] - b[i + k] / b[i]) * a[i + 1]) / a[i]
        sum += (weight * Math.min(1, far / dot)) ** 2
      }
    }
    all.sum += Math.min(1, sum)
  }
  return all
}
