// Leaves too small to be told apart, drawn together. A tuft is one triangle turned to the eye
// that stands for all leaves in one small cell of a hedge: it lies in their middle, is as wide
// as they spread and as full as they are, and has their mean colour and slant. It only pays for
// a whole stretch of hedge, as what lies in one cell comes from many plants.

/** Pieces of leaves: single triangles, or many that lie close together. */
export type Leaves = {
  count: number
  middle: Float32Array
  /** How far they lie from there along any one axis, squared. */
  spread: Float32Array
  area: Float32Array
  /** How many of about the same size they are. */
  many: Float32Array
  /** The way most of them face, either side, and how alike: 1 for all, a third for anywhere. */
  normal: Float32Array
  flat: Float32Array
  colour: Float32Array
  /** How much of the sky they see. */
  sky: Float32Array
}
const blank = (count: number): Leaves => ({
  count,
  middle: new Float32Array(3 * count),
  spread: new Float32Array(count),
  area: new Float32Array(count),
  many: new Float32Array(count).fill(1),
  normal: new Float32Array(3 * count),
  flat: new Float32Array(count).fill(1),
  colour: new Float32Array(3 * count),
  sky: new Float32Array(count),
})

/** The triangles of a plant. `numbers` tells the sky and then the colour of a corner. */
export function leavesOf(
  position: ArrayLike<number>,
  normal: ArrayLike<number>,
  numbers: (v: number) => number[],
  index: ArrayLike<number>,
): Leaves {
  const out = blank(index.length / 3)
  for (let t = 0; t < out.count; t++) {
    const v = [index[3 * t], index[3 * t + 1], index[3 * t + 2]]
    const at = (i: number, k: number) => position[3 * v[i] + k]
    const m = [0, 1, 2].map((k) => (at(0, k) + at(1, k) + at(2, k)) / 3)
    const [a, b] = [1, 2].map((i) => [0, 1, 2].map((k) => at(i, k) - at(0, k)))
    out.area[t] =
      Math.hypot(a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]) / 2
    // The products of all its points, not of its corners alone, are a quarter as large.
    for (let i = 0; i < 3; i++)
      for (let k = 0; k < 3; k++) out.spread[t] += (at(i, k) - m[k]) ** 2 / 9 / 4
    out.middle.set(m, 3 * t)
    const n = [0, 1, 2].map((k) => normal[3 * v[0] + k] + normal[3 * v[1] + k] + normal[3 * v[2] + k])
    const long = Math.hypot(...n) || 1
    out.normal.set(
      n.map((x) => x / long),
      3 * t,
    )
    for (const c of v) {
      const [sky, ...tone] = numbers(c)
      out.sky[t] += sky / 3
      tone.forEach((x, k) => (out.colour[3 * t + k] += x / 3))
    }
  }
  return out
}

/** All plants of a stretch: `places` holds a matrix for each, `which` its form and `dim` its shade. */
export function standing(
  forms: Leaves[],
  places: ArrayLike<number>,
  which: ArrayLike<number>,
  dim: ArrayLike<number>,
): Leaves {
  const plants = dim.length
  let count = 0
  for (let p = 0; p < plants; p++) count += forms[which[p]].count
  const out = blank(count)
  let o = 0
  for (let p = 0; p < plants; p++) {
    const f = forms[which[p]]
    const M = Array.from({ length: 16 }, (_, i) => places[16 * p + i])
    const square = [0, 4, 8].map((c) => M[c] ** 2 + M[c + 1] ** 2 + M[c + 2] ** 2)
    const wide = Math.sqrt(square[0]),
      high = Math.sqrt(square[1])
    for (let i = 0; i < f.count; i++, o++) {
      const [x, y, z] = [f.middle[3 * i], f.middle[3 * i + 1], f.middle[3 * i + 2]]
      const n = [0, 1, 2].map((k) => f.normal[3 * i + k])
      // A surface that lies flat grows with the width alone, and one that stands with both.
      const across = Math.hypot(n[0] * high, n[1] * wide, n[2] * high) * wide
      const turned = n.map((v, k) => v / square[k])
      let long = 0
      for (let k = 0; k < 3; k++) {
        out.middle[3 * o + k] = M[k] * x + M[4 + k] * y + M[8 + k] * z + M[12 + k]
        const v = M[k] * turned[0] + M[4 + k] * turned[1] + M[8 + k] * turned[2]
        out.normal[3 * o + k] = v
        long += v * v
        out.colour[3 * o + k] = f.colour[3 * i + k]
      }
      for (let k = 0; k < 3; k++) out.normal[3 * o + k] /= Math.sqrt(long) || 1
      out.area[o] = f.area[i] * across
      out.spread[o] = (f.spread[i] * (2 * square[0] + square[1])) / 3
      out.many[o] = f.many[i]
      out.flat[o] = f.flat[i]
      out.sky[o] = f.sky[i] * (1 - 0.8 * dim[p])
    }
  }
  return out
}

const views = 24
/** How often each shows, seen from all round and above. */
export function shown({ count, middle, area }: Leaves, dots = 1500) {
  const low = [Infinity, Infinity, Infinity],
    high = [-Infinity, -Infinity, -Infinity]
  for (let i = 0; i < 3 * count; i++) {
    low[i % 3] = Math.min(low[i % 3], middle[i])
    high[i % 3] = Math.max(high[i % 3], middle[i])
  }
  const mid = low.map((l, k) => (l + high[k]) / 2)
  const dot = (1.02 * Math.hypot(...low.map((l, k) => high[k] - l))) / dots || 1
  const front = new Float32Array(dots * dots)
  const out = new Float32Array(count)
  const seen = new Float32Array(3 * count)
  for (let view = 0; view < views; view++) {
    const turn = 2.4 * view,
      up = -0.1 + (1.05 * (view + 0.5)) / views
    const level = Math.sqrt(1 - up * up)
    const d = [Math.sin(turn) * level, up, Math.cos(turn) * level]
    const r = [Math.cos(turn), 0, -Math.sin(turn)]
    const u = [d[1] * r[2] - d[2] * r[1], d[2] * r[0] - d[0] * r[2], d[0] * r[1] - d[1] * r[0]]
    front.fill(-Infinity)
    for (let i = 0; i < count; i++) {
      const a = middle[3 * i] - mid[0],
        b = middle[3 * i + 1] - mid[1],
        c = middle[3 * i + 2] - mid[2]
      const x = (a * r[0] + b * r[1] + c * r[2]) / dot + dots / 2,
        y = (a * u[0] + b * u[1] + c * u[2]) / dot + dots / 2,
        z = a * d[0] + b * d[1] + c * d[2]
      seen[3 * i] = x
      seen[3 * i + 1] = y
      seen[3 * i + 2] = z
      // Half of a leaf's surface is seen on average.
      const half = Math.sqrt(area[i] / 2) / dot / 2
      const right = Math.min(dots - 1, Math.floor(x + half - 0.5)),
        head = Math.min(dots - 1, Math.floor(y + half - 0.5))
      for (let v = Math.max(0, Math.ceil(y - half - 0.5)); v <= head; v++)
        for (let h = Math.max(0, Math.ceil(x - half - 0.5)); h <= right; h++)
          if (z > front[v * dots + h]) front[v * dots + h] = z
    }
    for (let i = 0; i < count; i++) {
      const at = Math.floor(seen[3 * i + 1]) * dots + Math.floor(seen[3 * i])
      if (seen[3 * i + 2] > front[at] - Math.sqrt(area[i])) out[i] += 1 / views
    }
  }
  return out
}

// The cells stand askew. Along straight rows tufts would hide behind one another and leave
// their gaps in line, as stripes, and hedges are mostly seen straight on.
const askew = [
  [0.7549, 0.4823, 0.4445],
  [-0.6293, 0.7043, 0.3286],
  [-0.1546, -0.5278, 0.8352],
]
const dice = (a: number, b: number) => {
  let x = Math.imul(Math.imul(a, 0x9e3779b1) ^ b, 0x7feb352d)
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296
}
export type Tufts = Leaves & {
  /** The most of the picture each can cover, and how many times over its leaves would. */
  room: Float32Array
  over: Float32Array
}
const wide = 21,
  // What nobody saw still counts a little, or a gap would open where somebody looks closer.
  least = 0.004,
  // What shows less often than this stands behind others, and grows to close their gaps.
  behind = 0.15,
  backing = 2

/** One tuft for each cell of a width that holds leaves. */
export function tufts(leaves: Leaves, see: ArrayLike<number> | undefined, cell: number): Tufts {
  const { count, middle, normal, colour } = leaves
  const which = new Uint32Array(count)
  const found = new Map<number, number>()
  const low = [Infinity, Infinity, Infinity]
  const along = (i: number, k: number) =>
    askew[k][0] * middle[3 * i] + askew[k][1] * middle[3 * i + 1] + askew[k][2] * middle[3 * i + 2]
  for (let i = 0; i < count; i++) for (let k = 0; k < 3; k++) low[k] = Math.min(low[k], along(i, k))
  let last = -1,
    lastAt = 0
  for (let i = 0; i < count; i++) {
    const y = Math.floor((along(i, 1) - low[1]) / cell),
      z = Math.floor((along(i, 2) - low[2]) / cell)
    // As in a wall of bricks each row begins elsewhere.
    const x = Math.floor((along(i, 0) - low[0]) / cell + dice(y, z))
    const key = (x * 8192 + y) * 8192 + z
    if (key !== last) {
      let at = found.get(key)
      if (at === undefined) found.set(key, (at = found.size))
      last = key
      lastAt = at
    }
    which[i] = lastAt
  }
  const n = found.size
  found.clear()
  const sums = new Float64Array(n * wide)
  for (let i = 0; i < count; i++) {
    const s = wide * which[i],
      often = (see ? see[i] : 1) + least,
      a = leaves.area[i],
      w = a * often
    const x = middle[3 * i],
      y = middle[3 * i + 1],
      z = middle[3 * i + 2]
    sums[s] += a
    sums[s + 1] += w
    sums[s + 2] += w * often
    sums[s + 3] += (a * a) / leaves.many[i]
    sums[s + 4] += w * x
    sums[s + 5] += w * y
    sums[s + 6] += w * z
    sums[s + 7] += w * (x * x + y * y + z * z + 3 * leaves.spread[i])
    const p = normal[3 * i],
      q = normal[3 * i + 1],
      r = normal[3 * i + 2],
      rest = (1 - leaves.flat[i]) / 2,
      f = w * (leaves.flat[i] - rest)
    sums[s + 8] += f * p * p + w * rest
    sums[s + 9] += f * q * q + w * rest
    sums[s + 10] += f * r * r + w * rest
    sums[s + 11] += f * p * q
    sums[s + 12] += f * p * r
    sums[s + 13] += f * q * r
    // Light rises with its square at first, so a few open leaves among closed ones count for more.
    // and its colour is that of the leaves that are lit, mostly fresh ones.
    const lit = w * (leaves.sky[i] ** 2 + 1e-4)
    sums[s + 17] += lit
    for (let k = 0; k < 3; k++) sums[s + 14 + k] += lit * colour[3 * i + k]
  }
  const out: Tufts = { ...blank(n), room: new Float32Array(n), over: new Float32Array(n) }
  for (let i = 0; i < n; i++) {
    const s = sums.subarray(wide * i, wide * i + wide),
      w = s[1]
    const m = [s[4] / w, s[5] / w, s[6] / w]
    out.middle.set(m, 3 * i)
    out.spread[i] = Math.max(1e-12, (s[7] / w - m[0] ** 2 - m[1] ** 2 - m[2] ** 2) / 3)
    out.area[i] = s[0]
    out.many[i] = (s[0] * s[0]) / s[3]
    const [xx, yy, zz, xy, xz, yz] = Array.from(s.subarray(8, 14), (v) => v / w)
    let [x, y, z] = [0.3, 0.9, 0.2],
      long = 1
    for (let k = 0; k < 16; k++) {
      const a = xx * x + xy * y + xz * z,
        b = xy * x + yy * y + yz * z,
        c = xz * x + yz * y + zz * z
      long = Math.hypot(a, b, c) || 1
      x = a / long
      y = b / long
      z = c / long
    }
    out.normal.set([x, y, z], 3 * i)
    out.flat[i] = Math.min(1, Math.max(1 / 3, long))
    out.colour.set([s[14] / s[17], s[15] / s[17], s[16] / s[17]], 3 * i)
    out.sky[i] = Math.sqrt(Math.max(0, s[17] / w - 1e-4))
    // What lies hidden behind the others of its cell counts for less. A few leaves cover each
    // other less often than many of the same area do, and a single one never.
    const leaf = (w * w) / s[2],
      ball = 0.9 * 4 * Math.PI * out.spread[i]
    const each = Math.min(0.8, leaf / 2 / out.many[i] / ball)
    const often = s[2] / w - least
    const full = leaf * (-Math.log(1 - each) / each) * (1 + backing * Math.max(0, 1 - often / behind))
    const room = Math.min(1.5 * cell ** 2, ball)
    // A triangle reaches out of its cell and lies over its neighbours.
    const filled = Math.min(1, (room * (1 - Math.exp((-0.55 * full) / room))) / cell ** 2)
    const more = 1 + 0.5 * filled ** 3
    out.room[i] = room * more
    out.over[i] = full / room
  }
  return out
}

/** How many times over leaves cover what they stand before, `straight` being how directly the eye looks at them, squared. */
export const slantOf = (flat: number, straight: number) =>
  Math.sqrt(flat * straight + ((1 - flat) / 2) * (1 - straight)) * (0.87 + 0.13 * flat)
/** How wide the triangle of a tuft is, from its middle to a corner. */
export const reachOf = ({ room, over, flat }: Tufts, i: number, straight: number) =>
  Math.sqrt(0.7698 * room[i] * (1 - Math.exp(-over[i] * slantOf(flat[i], straight))))

/** Tufts as the card takes them: three corners each, alike but for their number. */
export type Packed = {
  /** The place in the box from `low` on, then how wide and how full it is, in one number. */
  place: Uint16Array
  /** The way it faces, and how alike its leaves do. */
  face: Int8Array
  /** Its colour as a square root, and how much sky it sees. */
  tone: Uint8Array
  low: number[]
  wide: number
  /** The largest width, and the most times over. */
  most: number[]
}
export function packed(t: Tufts): Packed {
  const low = [Infinity, Infinity, Infinity]
  let wide = 0,
    most = [1e-6, 1e-6]
  for (let i = 0; i < 3 * t.count; i++) low[i % 3] = Math.min(low[i % 3], t.middle[i])
  for (let i = 0; i < 3 * t.count; i++) wide = Math.max(wide, t.middle[i] - low[i % 3])
  for (let i = 0; i < t.count; i++)
    most = [Math.max(most[0], Math.sqrt(t.room[i])), Math.max(most[1], Math.min(6, t.over[i]))]
  const place = new Uint16Array(12 * t.count),
    face = new Int8Array(12 * t.count),
    tone = new Uint8Array(12 * t.count)
  const byte = (x: number) => Math.round(255 * Math.min(1, Math.max(0, x)))
  for (let i = 0; i < t.count; i++)
    for (let c = 0; c < 3; c++) {
      const at = 12 * i + 4 * c
      for (let k = 0; k < 3; k++) {
        place[at + k] = Math.round((65535 * (t.middle[3 * i + k] - low[k])) / wide)
        face[at + k] = Math.round(127 * t.normal[3 * i + k])
        tone[at + k] = byte(Math.sqrt(Math.max(0, t.colour[3 * i + k])))
      }
      place[at + 3] = 256 * byte(Math.sqrt(t.room[i]) / most[0]) + byte(t.over[i] / most[1])
      face[at + 3] = Math.round(127 * t.flat[i])
      tone[at + 3] = byte(t.sky[i])
    }
  return { place, face, tone, low, wide, most }
}

/** The same rule for the card. `a` stands for the place of a corner, `n` faces the eye. */
export const tuftGLSL = /* glsl */ `
  attribute vec4 lies, face; attribute vec2 band;
  uniform vec4 tuftBox, tuftEye; uniform vec2 tuftMost; uniform float tuftFrom;
  // Its middle, and in w how far its corners lie from there.
  vec4 tuftAt(vec4 place,vec4 face,vec3 eye) {
    float two=floor(place.w/256.);
    vec3 middle=tuftBox.xyz+place.xyz*(tuftBox.w/65535.);
    float room=two/255.*tuftMost.x, over=(place.w-256.*two)/255.*tuftMost.y;
    float straight=dot(normalize(face.xyz),normalize(eye-middle)); straight*=straight;
    float slant=sqrt(face.w*straight+.5*(1.-face.w)*(1.-straight))*(.87+.13*face.w);
    return vec4(middle,sqrt(.7698*(1.-exp(-over*slant)))*room);
  }
`
