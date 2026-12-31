// Leaves too small to be told apart, drawn as clumps. A clump is one triangle turned to the
// eye that stands for all leaves in one small cell: it lies where they lie, is as wide as they
// spread and as full as they are, and has their mean colour. Cells double along one axis at a
// time, so every clump is part of just one of the next step.

export type Leaves = {
  position: ArrayLike<number>
  normal: ArrayLike<number>
  colour: ArrayLike<number> // linear, three numbers a corner, or as many as the finish wants
  sky: ArrayLike<number> // how much of the sky a corner sees
  index: ArrayLike<number>
  part?: ArrayLike<number> // a number a triangle: petals and leaves never share a clump
  whole?: number // so many triangles in a row are one leaf, which goes to one clump
}
export type Clumps = {
  cell: number // width of a cell, in the unit of the shape
  error: number // how far off a clump may lie, on the scale of a triangle's
  count: number
  middle: Float32Array
  spread: Float32Array // xx, yy, zz, xy, xz, yz of the places of their corners
  leaf: Float32Array // area
  normal: Float32Array // the way most of them face, either side
  flat: Float32Array // 1 where all face that way, a third where they face anywhere
  colour: Float32Array
  sky: Float32Array
  key: Float64Array // the cell, in order
  parent: Int32Array // its clump in the next step, -1 in the last
  of?: Int32Array // in the first step: the clump of each triangle of the leaves
}
const views = 24
// The cells stand askew and like bricks. Along straight rows clumps would hide behind one
// another and leave their gaps in line, as stripes, and hedges are mostly seen straight on.
const askew = [
  [0.7549, 0.4823, 0.4445],
  [-0.6293, 0.7043, 0.3286],
  [-0.1546, -0.5278, 0.8352],
]
const least = 0.004

const dice = (key: number, k: number) => {
  let x = Math.imul((key % 4294967296) ^ Math.floor(key / 4294967296) ^ (k * 0x9e3779b9), 0x7feb352d)
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296
}

// How often each triangle shows, seen from all round and above.
export function shown({ position: p, index }: Pick<Leaves, 'position' | 'index'>, dots = 1200) {
  const many = index.length / 3
  const out = new Float32Array(many)
  const low = [Infinity, Infinity, Infinity]
  const high = [-Infinity, -Infinity, -Infinity]
  for (let i = 0; i < index.length; i++)
    for (let k = 0; k < 3; k++) {
      const v = p[3 * index[i] + k]
      if (v < low[k]) low[k] = v
      if (v > high[k]) high[k] = v
    }
  const mid = low.map((l, k) => (l + high[k]) / 2)
  const reach = Math.hypot(...low.map((l, k) => high[k] - l)) / 2 || 1
  const dot = (2 * reach) / dots
  const front = new Float32Array(dots * dots)
  const seen = new Float32Array(3 * many)
  for (let view = 0; view < views; view++) {
    const turn = 2.4 * view
    const up = -0.1 + (1.05 * (view + 0.5)) / views
    const level = Math.sqrt(1 - up * up)
    const d = [Math.sin(turn) * level, up, Math.cos(turn) * level]
    const r = [Math.cos(turn), 0, -Math.sin(turn)]
    const u = [d[1] * r[2] - d[2] * r[1], d[2] * r[0] - d[0] * r[2], d[0] * r[1] - d[1] * r[0]]
    front.fill(-Infinity)
    for (let t = 0; t < many; t++) {
      const x = [0, 0, 0]
      const y = [0, 0, 0]
      const z = [0, 0, 0]
      for (let k = 0; k < 3; k++) {
        const at = 3 * index[3 * t + k]
        const a = p[at] - mid[0]
        const b = p[at + 1] - mid[1]
        const c = p[at + 2] - mid[2]
        x[k] = (a * r[0] + b * r[1] + c * r[2]) / dot + dots / 2
        y[k] = (a * u[0] + b * u[1] + c * u[2]) / dot + dots / 2
        z[k] = a * d[0] + b * d[1] + c * d[2]
      }
      seen[3 * t] = (x[0] + x[1] + x[2]) / 3
      seen[3 * t + 1] = (y[0] + y[1] + y[2]) / 3
      seen[3 * t + 2] = (z[0] + z[1] + z[2]) / 3
      const area = (x[1] - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (y[1] - y[0])
      if (!area) continue
      const left = Math.max(0, Math.ceil(Math.min(...x) - 0.5))
      const right = Math.min(dots - 1, Math.floor(Math.max(...x) - 0.5))
      const foot = Math.max(0, Math.ceil(Math.min(...y) - 0.5))
      const head = Math.min(dots - 1, Math.floor(Math.max(...y) - 0.5))
      for (let j = foot; j <= head; j++)
        for (let i = left; i <= right; i++) {
          const h = i + 0.5
          const v = j + 0.5
          const a = ((x[1] - h) * (y[2] - v) - (x[2] - h) * (y[1] - v)) / area
          const b = ((x[2] - h) * (y[0] - v) - (x[0] - h) * (y[2] - v)) / area
          if (a < 0 || b < 0 || a + b > 1) continue
          const far = a * z[0] + b * z[1] + (1 - a - b) * z[2]
          if (far > front[j * dots + i]) front[j * dots + i] = far
        }
    }
    for (let t = 0; t < many; t++) {
      const at = Math.floor(seen[3 * t + 1]) * dots + Math.floor(seen[3 * t])
      if (seen[3 * t + 2] > front[at] - 0.004 * reach) out[t] += 1 / views
    }
  }
  return out
}

// The steps of clumps above leaves, from cells of `finest` on, until `last` clumps are left.
export function clumps(leaves: Leaves, finest: number, last = 1, see = shown(leaves)): Clumps[] {
  const { position: p, normal: n, colour, sky, index, part, whole = 1 } = leaves
  const many = index.length / 3
  // Middle, area and the products of what every triangle says, summed up step by step.
  const vertices = p.length / 3
  const tones = colour.length / vertices
  const wide = 20 + tones
  type Sums = { key: Float64Array; at: Float64Array; count: number }
  const along = (k: number, x: number, y: number, z: number) =>
    askew[k][0] * x + askew[k][1] * y + askew[k][2] * z
  const low = [Infinity, Infinity, Infinity]
  for (let i = 0; i < index.length; i++) {
    const at = 3 * index[i]
    for (let k = 0; k < 3; k++) low[k] = Math.min(low[k], along(k, p[at], p[at + 1], p[at + 2]))
  }
  // 2 ** 16 cells a way at the most.
  const side = 65536
  const keyOf = (x: number, y: number, z: number, kind: number) => ((x * side + y) * side + z) * 4 + kind
  const first = new Float64Array(many)
  const sums = new Float64Array(many * wide)
  let cell = [0, 0, 0]
  for (let t = 0; t < many; t++) {
    const q = [0, 1, 2].map((k) => 3 * index[3 * t + k])
    const m = [0, 1, 2].map((k) => (p[q[0] + k] + p[q[1] + k] + p[q[2] + k]) / 3)
    const a = [0, 1, 2].map((k) => p[q[1] + k] - p[q[0] + k])
    const b = [0, 1, 2].map((k) => p[q[2] + k] - p[q[0] + k])
    const area =
      Math.hypot(a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]) / 2
    const face = [0, 1, 2].map((k) => n[q[0] + k] + n[q[1] + k] + n[q[2] + k])
    const long = Math.hypot(...face) || 1
    const [x, y, z] = face.map((v) => v / long)
    const often = see[t] + least
    const w = area * often
    if (t % whole === 0) {
      const at = [0, 0, 0]
      for (let c = 3 * t; c < 3 * (t + whole); c++)
        for (let k = 0; k < 3; k++) at[k] += p[3 * index[c] + k] / (3 * whole)
      cell = low.map((l, k) => Math.floor((along(k, at[0], at[1], at[2]) - l) / finest))
    }
    first[t] = keyOf(cell[0], cell[1], cell[2], part ? part[t] : 0)
    const s = wide * t
    sums[s] = area
    sums[s + 1] = w
    sums[s + 2] = w * often
    sums[s + 18] = area * area
    for (let k = 0; k < 3; k++) {
      sums[s + 3 + k] = w * m[k]
      const [i, j, l] = [p[q[k]], p[q[k] + 1], p[q[k] + 2]]
      ;[i * i, j * j, l * l, i * j, i * l, j * l].forEach((v, o) => (sums[s + 6 + o] += (w * v) / 3))
    }
    ;[x * x, y * y, z * z, x * y, x * z, y * z].forEach((v, o) => (sums[s + 12 + o] = w * v))
    for (let c = 0; c < tones; c++) {
      const at = (corner: number) => colour[(q[corner] / 3) * tones + c]
      sums[s + 20 + c] = (w * (at(0) + at(1) + at(2))) / 3
    }
    sums[s + 19] = (w * (sky[q[0] / 3] + sky[q[1] / 3] + sky[q[2] / 3])) / 3
  }
  const together = (key: Float64Array, from: Float64Array, count: number) => {
    const order = new Uint32Array(count).map((_, i) => i).sort((a, b) => key[a] - key[b])
    const to = new Int32Array(count)
    let at = -1
    for (let i = 0; i < count; i++) {
      if (!i || key[order[i]] !== key[order[i - 1]]) at++
      to[order[i]] = at
    }
    const out: Sums = {
      key: new Float64Array(at + 1),
      at: new Float64Array((at + 1) * wide),
      count: at + 1,
    }
    for (let i = 0; i < count; i++) {
      out.key[to[i]] = key[i]
      for (let k = 0; k < wide; k++) out.at[wide * to[i] + k] += from[wide * i + k]
    }
    return { out, to }
  }
  const steps: Clumps[] = []
  const { out: begun, to: of } = together(first, sums, many)
  let now = begun
  for (let step = 0; ; step++) {
    const box = [0, 1, 2].map((k) => finest * 2 ** Math.floor((step + 2 - k) / 3))
    const made = told(now, wide, Math.cbrt(box[0] * box[1] * box[2]))
    if (!step) made.of = of
    steps.push(made)
    if (now.count <= last || step > 47) break
    const way = step % 3
    const key = now.key.map((v) => {
      const kind = v % 4
      let rest = (v - kind) / 4
      const cell = [0, 0, 0]
      for (let k = 2; k >= 0; k--) {
        cell[k] = rest % side
        rest = (rest - cell[k]) / side
      }
      // Which two go together differs from row to row, as in a wall of bricks.
      const others = cell[(way + 1) % 3] * side + cell[(way + 2) % 3]
      cell[way] = Math.floor((cell[way] + (dice(others, step) < 0.5 ? 1 : 0)) / 2)
      return keyOf(cell[0], cell[1], cell[2], kind)
    })
    const next = together(key, now.at, now.count)
    made.parent = next.to
    now = next.out
  }
  return steps
}
function told(
  { key, at, count }: { key: Float64Array; at: Float64Array; count: number },
  wide: number,
  cell: number,
): Clumps {
  const out: Clumps = {
    cell,
    error: cell / 4,
    count,
    key,
    middle: new Float32Array(3 * count),
    spread: new Float32Array(6 * count),
    leaf: new Float32Array(count),
    normal: new Float32Array(3 * count),
    flat: new Float32Array(count),
    colour: new Float32Array((wide - 20) * count),
    sky: new Float32Array(count),
    parent: new Int32Array(count).fill(-1),
  }
  for (let i = 0; i < count; i++) {
    const s = at.subarray(wide * i, wide * i + wide)
    const w = s[1]
    const m = [s[3] / w, s[4] / w, s[5] / w]
    out.middle.set(m, 3 * i)
    const pairs = [
      [0, 0],
      [1, 1],
      [2, 2],
      [0, 1],
      [0, 2],
      [1, 2],
    ]
    pairs.forEach(([a, b], o) => (out.spread[6 * i + o] = s[6 + o] / w - m[a] * m[b]))
    // What lies hidden behind the others of its cell counts for less. A few leaves cover each
    // other less often than many of the same area do, and a single one never.
    const leaf = (w * w) / s[2]
    const few = (s[0] * s[0]) / s[18]
    const room =
      0.9 *
      4 *
      Math.PI *
      Math.max(1e-12, (out.spread[6 * i] + out.spread[6 * i + 1] + out.spread[6 * i + 2]) / 3)
    const each = Math.min(0.8, leaf / 2 / few / room)
    out.leaf[i] = leaf * (-Math.log(1 - each) / each)
    const M = [s[12], s[15], s[16], s[15], s[13], s[17], s[16], s[17], s[14]].map((v) => v / w)
    let y = [0.3, 0.9, 0.2]
    let long = 1
    for (let k = 0; k < 24; k++) {
      const q = [0, 1, 2].map((r) => M[3 * r] * y[0] + M[3 * r + 1] * y[1] + M[3 * r + 2] * y[2])
      long = Math.hypot(...q)
      y = q.map((v) => v / long)
    }
    out.normal.set(y, 3 * i)
    out.flat[i] = long
    for (let c = 0; c < wide - 20; c++) out.colour[(wide - 20) * i + c] = s[20 + c] / w
    out.sky[i] = s[19] / w
  }
  return out
}

// The three corners of a clump for an eye that looks along `d`, with `r` and `u` to the right
// and up. The card does the same.
export function corners(c: Clumps, i: number, r: number[], u: number[], d: number[]) {
  const S = c.spread.subarray(6 * i, 6 * i + 6)
  const by = (a: number[], b: number[]) =>
    a[0] * (S[0] * b[0] + S[3] * b[1] + S[4] * b[2]) +
    a[1] * (S[3] * b[0] + S[1] * b[1] + S[5] * b[2]) +
    a[2] * (S[4] * b[0] + S[5] * b[1] + S[2] * b[2])
  const [xx, xy, yy] = [by(r, r), by(r, u), by(u, u)]
  const half = (xx + yy) / 2
  const apart = Math.hypot((xx - yy) / 2, xy)
  const long = Math.sqrt(Math.max(1e-12, half + apart))
  const thin = Math.max(0.2 * long, Math.sqrt(Math.max(0, half - apart)))
  const turn = Math.atan2(2 * xy, xx - yy) / 2
  const n = c.normal.subarray(3 * i, 3 * i + 3)
  const straight = (n[0] * d[0] + n[1] * d[1] + n[2] * d[2]) ** 2
  const flat = c.flat[i]
  // Leaf as the eye sees it: its mean slant, from how alike they face.
  const slant = Math.sqrt(flat * straight + ((1 - flat) / 2) * (1 - straight)) * (0.87 + 0.13 * flat)
  const room = Math.min(1.5 * c.cell ** 2, 0.9 * 4 * Math.PI * long * thin)
  const full = room * (1 - Math.exp((-c.leaf[i] * slant) / room))
  const area = full * (1 + 0.5 * Math.min(1, full / c.cell ** 2) ** 3)
  const size = Math.sqrt((area * 4) / (3 * Math.sqrt(3)) / (long * thin))
  return [0, 1, 2].map((k) => {
    const a = size * long * Math.cos(k * 2.0944)
    const b = size * thin * Math.sin(k * 2.0944)
    const x = a * Math.cos(turn) - b * Math.sin(turn)
    const y = a * Math.sin(turn) + b * Math.cos(turn)
    return [0, 1, 2].map((j) => c.middle[3 * i + j] + x * r[j] + y * u[j])
  })
}

// The same for the card: the place of corner `which` of a clump, all in the space of the shape.
// `spread` and `across` are xx, yy, zz and xy, xz, yz; `body` is leaf, flat and cell.
export const cornerText = /* glsl */ `
vec3 clumpCorner( int which, vec3 middle, vec3 spread, vec3 across, vec3 facing, vec3 body, vec3 r, vec3 u, vec3 d ) {
  mat3 S = mat3( spread.x, across.x, across.y, across.x, spread.y, across.z, across.y, across.z, spread.z );
  vec3 Sr = S * r;
  float xx = dot( r, Sr ), xy = dot( u, Sr ), yy = dot( u, S * u );
  float middling = 0.5 * ( xx + yy ), apart = length( vec2( 0.5 * ( xx - yy ), xy ) );
  float wide = sqrt( max( 1e-12, middling + apart ) );
  float thin = max( 0.2 * wide, sqrt( max( 0.0, middling - apart ) ) );
  float turn = apart > 0.0 ? 0.5 * atan( 2.0 * xy, xx - yy ) : 0.0;
  float straight = dot( facing, d ); straight *= straight;
  float slant = sqrt( body.y * straight + 0.5 * ( 1.0 - body.y ) * ( 1.0 - straight ) ) * ( 0.87 + 0.13 * body.y );
  float room = min( 1.5 * body.z * body.z, 11.3097 * wide * thin );
  float full = room * ( 1.0 - exp( - body.x * slant / room ) );
  float fill = min( 1.0, full / ( body.z * body.z ) );
  float size = sqrt( full * ( 1.0 + 0.5 * fill * fill * fill ) * 0.7698 / ( wide * thin ) );
  float a = 2.0944 * float( which );
  vec2 at = size * vec2( wide * cos( a ), thin * sin( a ) );
  float c = cos( turn ), s = sin( turn );
  return middle + ( at.x * c - at.y * s ) * r + ( at.x * s + at.y * c ) * u;
}`
