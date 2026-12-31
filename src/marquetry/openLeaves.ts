// Leaves near enough to be told apart. In a crown most leaves hide behind others, but which
// ones depends on where one stands. So each leaf keeps, for directions all round and above, how
// much of itself it shows. Where most of it shows it is drawn whole, where little shows as one
// triangle of its own size, slant and stretch, and where nothing shows not at all.
import type { Leaves } from './clumps.ts'
import { directionOf, wayOf } from './storedViews.ts'

export type OpenLeaves = {
  side: number // directions along one edge of the map
  leaves: number
  first: Uint32Array // where each leaf's triangles begin in `order`, and the end
  order: Uint32Array // triangles, leaf by leaf
  position: Float32Array // the triangle that stands for each leaf, nine numbers
  normal: Float32Array // and what it wears, three, three and one
  colour: Float32Array
  sky: Float32Array
  how: Uint8Array // by direction, then leaf, two bits each: 0 not at all, 1 a triangle, 2 whole
}
const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a: number[], b: number[]) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]

// Triangles that share corners are one leaf.
function apart(index: ArrayLike<number>, corners: number) {
  const up = Uint32Array.from({ length: corners }, (_, i) => i)
  const top = (i: number) => {
    while (up[i] !== i) i = up[i] = up[up[i]]
    return i
  }
  for (let t = 0; t < index.length; t += 3) for (const k of [1, 2]) up[top(index[t + k])] = top(index[t])
  const names = new Map<number, number>()
  return Uint32Array.from({ length: index.length / 3 }, (_, t) => {
    const name = top(index[3 * t])
    if (!names.has(name)) names.set(name, names.size)
    return names.get(name)!
  })
}

// `whole`: from this share of a leaf on it is drawn whole. `dots`: width of the pictures that
// tell what shows. `least` is what a leaf must show not to be left out: any more leaves holes.
export function openLeaves(
  { position: p, normal, colour, sky, index }: Leaves,
  { side = 8, whole = 0.35, least = 0.005, dots = 1400 } = {},
): OpenLeaves {
  const many = index.length / 3
  const leaf = apart(index, p.length / 3)
  let leaves = 0
  for (const l of leaf) leaves = Math.max(leaves, l + 1)
  const first = new Uint32Array(leaves + 1)
  for (const l of leaf) first[l + 1]++
  for (let i = 0; i < leaves; i++) first[i + 1] += first[i]
  const order = new Uint32Array(many)
  const next = first.slice()
  leaf.forEach((l, t) => (order[next[l]++] = t))

  // Each triangle's face, as long as it is large.
  const face = new Float32Array(3 * many)
  const at = (t: number, k: number) => {
    const i = 3 * index[3 * t + k]
    return [p[i], p[i + 1], p[i + 2]]
  }
  const out: OpenLeaves = {
    side,
    leaves,
    first,
    order,
    position: new Float32Array(9 * leaves),
    normal: new Float32Array(3 * leaves),
    colour: new Float32Array(3 * leaves),
    sky: new Float32Array(leaves),
    how: new Uint8Array(side * side * Math.ceil(leaves / 4)),
  }
  for (let l = 0; l < leaves; l++) {
    let area = 0
    const c = [0, 0, 0]
    const n = [0, 0, 0]
    const wears = [0, 0, 0, 0]
    for (let o = first[l]; o < first[l + 1]; o++) {
      const t = order[o]
      const q = [at(t, 0), at(t, 1), at(t, 2)]
      const g = cross(
        q[1].map((v, k) => v - q[0][k]),
        q[2].map((v, k) => v - q[0][k]),
      ).map((v) => v / 2)
      face.set(g, 3 * t)
      const a = Math.hypot(...g)
      area += a
      for (let k = 0; k < 3; k++) {
        const i = index[3 * t + k]
        for (let j = 0; j < 3; j++) {
          c[j] += (a * q[k][j]) / 3
          n[j] += (a * normal[3 * i + j]) / 3
          wears[j] += (a * colour[3 * i + j]) / 3
        }
        wears[3] += (a * sky[i]) / 3
      }
    }
    if (!area) continue
    for (let j = 0; j < 3; j++) c[j] /= area
    const size = Math.hypot(...n) || 1
    for (let j = 0; j < 3; j++) n[j] /= size
    // How far the leaf reaches along itself and across.
    const u = Math.abs(n[1]) < 0.9 ? cross([0, 1, 0], n) : cross([1, 0, 0], n)
    const lu = Math.hypot(...u)
    for (let j = 0; j < 3; j++) u[j] /= lu
    const v = cross(n, u)
    let [uu, uv, vv] = [0, 0, 0]
    for (let o = first[l]; o < first[l + 1]; o++) {
      const t = order[o]
      const a = Math.hypot(face[3 * t], face[3 * t + 1], face[3 * t + 2]) / area / 12
      const q = [0, 1, 2].map((k) => at(t, k).map((x, j) => x - c[j]))
      for (const w of [...q, q[0].map((x, j) => x + q[1][j] + q[2][j])]) {
        const [x, y] = [dot(w, u), dot(w, v)]
        uu += a * x * x
        uv += a * x * y
        vv += a * y * y
      }
    }
    const turn = 0.5 * Math.atan2(2 * uv, uu - vv)
    const [co, si] = [Math.cos(turn), Math.sin(turn)]
    const long = Math.sqrt(uu * co * co + 2 * uv * co * si + vv * si * si)
    const across = Math.sqrt(Math.max(1e-12, uu * si * si - 2 * uv * co * si + vv * co * co))
    const wide = Math.sqrt((4 * area) / (3 * Math.sqrt(3)))
    const stretch = Math.sqrt(long / across)
    for (let k = 0; k < 3; k++) {
      const a = wide * stretch * Math.cos((k * 2 * Math.PI) / 3)
      const b = (wide / stretch) * Math.sin((k * 2 * Math.PI) / 3)
      for (let j = 0; j < 3; j++)
        out.position[9 * l + 3 * k + j] =
          c[j] + a * (co * u[j] + si * v[j]) + b * (co * v[j] - si * u[j])
    }
    for (let j = 0; j < 3; j++) {
      out.normal[3 * l + j] = n[j]
      out.colour[3 * l + j] = wears[j] / area
    }
    out.sky[l] = wears[3] / area
  }

  const low = [Infinity, Infinity, Infinity]
  const high = [-Infinity, -Infinity, -Infinity]
  for (let i = 0; i < p.length; i++) {
    low[i % 3] = Math.min(low[i % 3], p[i])
    high[i % 3] = Math.max(high[i % 3], p[i])
  }
  const middle = low.map((x, k) => (x + high[k]) / 2)
  const size = Math.hypot(...low.map((x, k) => high[k] - x)) / dots
  const front = new Float32Array(dots * dots)
  const who = new Int32Array(dots * dots)
  const row = Math.ceil(leaves / 4)
  const [x, y, z] = [new Float64Array(3), new Float64Array(3), new Float64Array(3)]
  for (let way = 0; way < side * side; way++) {
    const { r, u, d } = wayOf(directionOf(way % side, Math.floor(way / side), side))
    front.fill(-Infinity)
    who.fill(-1)
    const full = new Float32Array(leaves)
    for (let t = 0; t < many; t++) {
      for (let k = 0; k < 3; k++) {
        const i = 3 * index[3 * t + k]
        const [a, b, c] = [p[i] - middle[0], p[i + 1] - middle[1], p[i + 2] - middle[2]]
        x[k] = (a * r[0] + b * r[1] + c * r[2]) / size + dots / 2
        y[k] = (a * u[0] + b * u[1] + c * u[2]) / size + dots / 2
        z[k] = a * d[0] + b * d[1] + c * d[2]
      }
      const area = (x[1] - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (y[1] - y[0])
      full[leaf[t]] += Math.abs(area) / 2
      if (!area) continue
      const right = Math.min(dots - 1, Math.floor(Math.max(x[0], x[1], x[2]) - 0.5))
      const head = Math.min(dots - 1, Math.floor(Math.max(y[0], y[1], y[2]) - 0.5))
      const left = Math.max(0, Math.ceil(Math.min(x[0], x[1], x[2]) - 0.5))
      for (let j = Math.max(0, Math.ceil(Math.min(y[0], y[1], y[2]) - 0.5)); j <= head; j++)
        for (let i = left; i <= right; i++) {
          const a = ((x[1] - i - 0.5) * (y[2] - j - 0.5) - (x[2] - i - 0.5) * (y[1] - j - 0.5)) / area
          const b = ((x[2] - i - 0.5) * (y[0] - j - 0.5) - (x[0] - i - 0.5) * (y[2] - j - 0.5)) / area
          if (a < 0 || b < 0 || a + b > 1) continue
          const near = a * z[0] + b * z[1] + (1 - a - b) * z[2]
          if (near <= front[j * dots + i]) continue
          front[j * dots + i] = near
          who[j * dots + i] = leaf[t]
        }
    }
    const shows = new Float32Array(leaves)
    for (const l of who) if (l >= 0) shows[l]++
    for (let l = 0; l < leaves; l++) {
      const share = shows[l] / (full[l] + 0.5)
      const how = share >= whole ? 2 : share >= least ? 1 : 0
      out.how[way * row + (l >> 2)] |= how << (2 * (l & 3))
    }
  }
  return out
}

// The four stored directions round the one towards the eye.
export function around(towards: number[], side: number) {
  const [x, y, z] = towards
  const l = Math.abs(x) + Math.max(0, y) + Math.abs(z) || 1
  const edge = (v: number) => Math.max(0, Math.min(side - 2, Math.floor(((v + 1) / 2) * (side - 1))))
  const i = edge((x + z) / l)
  const j = edge((x - z) / l)
  return [j * side + i, j * side + i + 1, (j + 1) * side + i, (j + 1) * side + i + 1]
}
// How a leaf is drawn from there: as the one of the four that shows most of it.
export function howFrom({ how, leaves }: OpenLeaves, ways: number[], leaf: number) {
  const row = Math.ceil(leaves / 4)
  let most = 0
  for (const way of ways) most = Math.max(most, (how[way * row + (leaf >> 2)] >> (2 * (leaf & 3))) & 3)
  return most
}
