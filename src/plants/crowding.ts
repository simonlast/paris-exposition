import { atOnce } from '../marquetry/turns.ts'

// How trees that stand close give way to each other (neighbours.ts says why). It takes most of a second for
// all of the fair, so workers do it (crowding.worker.ts) while the page plants the gardens.

/** A crown as others see it: an ellipsoid, upright and turned about its trunk. */
type Room = {
  x: number
  z: number
  /** The height of its middle, and half of how tall it is. */
  middle: number
  half: number
  /** How far it reaches along two level directions, and the first of these. */
  along: number
  /** The longer of the two. */
  wide: number
  across: number
  cos: number
  sin: number
}
/** A tree by its form as grown and where it stands. */
export type Stand = { matrix: { elements: ArrayLike<number> }; tree: Form }
type Form = {
  radius: number
  top: number
  base: number
  leaves: DataView
  /** Square metres of leaf over each square metre of ground under it (coverOf). */
  cover: number
}

export const cells = [12, 14, 12]
export const [across, up, deep] = cells
export const long = across * up * deep
// Each block reaches past the crown, and from under its lowest boughs to over its head.
export const past = 1.15,
  low = 2.4,
  high = 13.5
/** What is stored is this many times finer than from one end of a byte to the other. */
export const span = 0.5
export const step = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
/** Always the same number from 0 to 1 for one cell of one tree. */
function lot(x: number, z: number, n: number) {
  let h = (Math.imul(Math.round(x * 100), 73856093) ^ Math.imul(Math.round(z * 100), 19349663)) + n
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d)
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39)
  return ((h ^ (h >>> 15)) >>> 0) / 2 ** 32
}

function roomOf({ matrix: { elements: m }, tree: { radius, top, base } }: Stand): Room {
  const wide = Math.hypot(m[0], m[1], m[2]),
    deep = Math.hypot(m[8], m[9], m[10]),
    tall = Math.hypot(m[4], m[5], m[6])
  return {
    x: m[12],
    z: m[14],
    middle: m[13] + 0.5 * (top + base) * tall,
    half: 0.5 * (top - base) * tall,
    along: radius * wide,
    across: radius * deep,
    wide: radius * Math.max(wide, deep),
    cos: m[0] / wide,
    sin: m[2] / wide,
  }
}
/** For each tree those near enough to touch or shade it. */
function around(rooms: Room[]) {
  const wide = 14
  const key = (x: number, z: number) => Math.floor(x / wide) * 65536 + Math.floor(z / wide)
  const squares = new Map<number, Room[]>()
  for (const room of rooms) {
    const own = key(room.x, room.z)
    if (!squares.has(own)) squares.set(own, [])
    squares.get(own)!.push(room)
  }
  return rooms.map((a) =>
    [-wide, 0, wide]
      .flatMap((dx) => [-wide, 0, wide].flatMap((dz) => squares.get(key(a.x + dx, a.z + dz)) ?? []))
      .filter((b) => b !== a && Math.hypot(a.x - b.x, a.z - b.z) < 1.15 * (a.wide + b.wide)),
  )
}
/** How far out in a crown a place is: 0 in its middle and 1 on its rim. */
function depth(r: Room, x: number, y: number, z: number) {
  const dx = x - r.x,
    dz = z - r.z,
    u = (dx * r.cos + dz * r.sin) / r.along,
    v = (dz * r.cos - dx * r.sin) / r.across,
    w = (y - r.middle) / r.half
  return Math.sqrt(u * u + v * v + w * w)
}
/** How close a line from there comes to the middle of a crown on its way out, as in `depth`. */
function passes(r: Room, x: number, y: number, z: number, out: readonly [number, number, number]) {
  const dx = x - r.x,
    dz = z - r.z,
    u = (dx * r.cos + dz * r.sin) / r.along,
    v = (dz * r.cos - dx * r.sin) / r.across,
    w = (y - r.middle) / r.half
  const a = (out[0] * r.cos + out[2] * r.sin) / r.along,
    b = (out[2] * r.cos - out[0] * r.sin) / r.across,
    c = out[1] / r.half
  const t = Math.max(0, -(u * a + v * b + w * c) / (a * a + b * b + c * c))
  return Math.sqrt((u + t * a) ** 2 + (v + t * b) ** 2 + (w + t * c) ** 2)
}
/** What lies between the eight numbers around a place in such a block. */
function between(
  of: ArrayLike<number>,
  up: number,
  deep: number,
  a: number,
  b: number,
  c: number,
  from = 0,
) {
  const i = Math.floor(a),
    j = Math.floor(b),
    k = Math.floor(c),
    at = from + (i * up + j) * deep + k
  // Written out, as it runs for every leaf of a tree.
  const u = a - i,
    v = b - j,
    w = c - k,
    next = at + up * deep
  const p = of[at] + (of[at + 1] - of[at]) * w,
    q = of[at + deep] + (of[at + deep + 1] - of[at + deep]) * w,
    r = of[next] + (of[next + 1] - of[next]) * w,
    s = of[next + deep] + (of[next + deep + 1] - of[next + deep]) * w
  return (p + (q - p) * v) * (1 - u) + (r + (s - r) * v) * u
}

/** Square metres of leaf that a tree grown alone hangs over each of the ground, about ten. */
export function coverOf(
  { leaves, count, radius }: { leaves: DataView; count: number; radius: number },
  area: number,
) {
  let sum = 0
  for (let i = 0; i < count; i++) sum += (leaves.getUint16(20 * i + 6, true) / 10000) ** 2
  return (area * sum) / (Math.PI * radius ** 2)
}
/** What all trees of a wood have together over each square metre. */
const wood = 5
/**
 * The share of its leaves that a tree keeps. Where crowns lie over each other they share the light,
 * and all of them together have no more leaves than a wood has.
 */
function shareOf(own: Room, others: Room[], cover: number) {
  let inside = 0,
    crowns = 0
  for (let i = 0; i < 12; i++)
    for (let k = 0; k < 12; k++) {
      const x = own.x + own.along * ((2 * i + 1) / 12 - 1),
        z = own.z + own.along * ((2 * k + 1) / 12 - 1)
      if (depth(own, x, own.middle, z) > 1) continue
      inside++
      for (const o of others) crowns += Number(depth(o, x, o.middle, z) < 1)
    }
  const over = 1 + crowns / inside
  return Math.min(1, (cover + (wood - cover) * step(1, 2.2, over)) / (cover * over))
}
// What neighbours do changes slowly, so it is worked out at these many places a way and lies
// evenly between them.
const places = [7, 8, 7]
const wish = new Float32Array(places[0] * places[1] * places[2]),
  grows = new Float32Array(long),
  asked = new Float32Array(400)
/** So many bytes of the leaves of a form are read for that. */
export const read = 20 * 13 * asked.length
/** How well leaves grow at a place of the world, from 0 to 1. */
function wished(own: Room, others: Room[], tight: number, x: number, y: number, z: number) {
  const mine = depth(own, x, y, z)
  // Whether it is the outside of the group, which one sees: no other crown stands before it.
  const wide = Math.hypot(x - own.x, z - own.z) || 1,
    out = [(x - own.x) / wide, 0.35, (z - own.z) / wide] as const
  let shade = 0,
    claim = 1,
    skin = tight && step(0.2, 0.5, mine)
  for (const o of others) {
    const theirs = depth(o, x, y, z)
    claim = Math.min(claim, (theirs - mine) / 0.6 + 0.6 + 4 * Math.max(0, theirs - 1))
    if (skin) skin *= step(0.7, 1, passes(o, x, y, z, out))
    // A neighbour takes the sky on its side, more of it the closer and the taller it stands.
    const away = Math.sqrt((x - o.x) ** 2 + (z - o.z) ** 2) / o.wide
    if (away < 2.2) shade += (1 - step(0.5, 2.2, away)) * step(0, 1.4, (o.middle + o.half - y) / o.half)
  }
  // The rim finds light that the inside does not.
  const light = 1 / (1 + 1.5 * shade)
  return Math.max(1.25 * tight * skin, Math.min(claim, light + (1 - light) * 0.5 * step(0.55, 1, mine)))
}
// From how many sides one looks at a group of trees, and how far a glance falls with each metre, as
// it goes up into crowns.
const sides = Array.from({ length: 12 }, (_, i) => {
  const a = (i / 12) * 2 * Math.PI
  return [Math.cos(a), -0.2, Math.sin(a)] as const
})
/** How many metres of a crown lie before a place, for somebody who looks at it from that side. */
function before(r: Room, x: number, y: number, z: number, out: readonly [number, number, number]) {
  const dx = x - r.x,
    dz = z - r.z,
    u = (dx * r.cos + dz * r.sin) / r.along,
    v = (dz * r.cos - dx * r.sin) / r.across,
    w = (y - r.middle) / r.half
  const a = (out[0] * r.cos + out[2] * r.sin) / r.along,
    b = (out[2] * r.cos - out[0] * r.sin) / r.across,
    c = out[1] / r.half
  const p = a * a + b * b + c * c,
    q = u * a + v * b + w * c,
    root = q * q - p * (u * u + v * v + w * w - 1)
  if (root <= 0) return 0
  const s = Math.sqrt(root)
  return Math.max(0, (s - q) / p) - Math.max(0, (-s - q) / p)
}
/** The sides from which one sees this tree with no other whole crown before it. */
const openSides = (own: Room, others: Room[]) =>
  sides.flatMap((out) => {
    const near = others.filter((o) => (o.x - own.x) * out[0] + (o.z - own.z) * out[2] > -o.wide)
    // The middle of its face on that side.
    const [x, z] = [own.x + 0.6 * own.wide * out[0], own.z + 0.6 * own.wide * out[2]]
    let least = 9
    for (const aside of [-0.7, 0, 0.7]) {
      let through = 0
      for (const o of near)
        through += before(
          o,
          x - aside * own.wide * out[2],
          own.middle,
          z + aside * own.wide * out[0],
          out,
        )
      least = Math.min(least, through)
    }
    return least < 1.5 ? [{ out, near }] : []
  })
/** How much a place belongs to the face of the group that one sees from outside, from 0 to 1. */
function faced(
  own: Room,
  others: Room[],
  open: ReturnType<typeof openSides>,
  x: number,
  y: number,
  z: number,
) {
  let least = 9
  for (const { out, near } of open) {
    let through = before(own, x, y, z, out)
    for (const o of near) {
      if (through >= least) break
      through += before(o, x, y, z, out)
    }
    least = Math.min(least, through)
  }
  const part = 1 - step(face[0], face[1], least)
  if (!part) return 0
  // Where two crowns meet, the one whose middle is nearer has the leaves.
  const mine = depth(own, x, y, z)
  let claim = 1
  for (const o of others) claim = Math.min(claim, step(-0.2, 0.15, depth(o, x, y, z) - mine))
  return part * claim
}
/** How deep that face is, in metres: whole up to the first, and gone at the second. */
const face = [6, 9]
/** No tree gives way so far that its outside, where it stands in the open, shows bare boughs. */
const outside = 0.35
/**
 * How well the leaves of a tree grow in each cell of its block: they do where it is above 0. Gives
 * back the share of them that is left.
 */
function grown(
  own: Room,
  others: Room[],
  { matrix: { elements: m }, tree }: Stand,
  share: number,
  to: Uint8Array,
) {
  // Where many crowns stand in each other, sharing alone would leave a few leaves at the top.
  const tight = 1 - step(0.3, 0.36, share)
  const open = openSides(own, others)
  const wide = past * tree.radius,
    [pa, pb, pc] = places
  for (let i = 0, n = 0; i < pa; i++)
    for (let j = 0; j < pb; j++)
      for (let k = 0; k < pc; k++, n++) {
        const a = ((2 * i) / (pa - 1) - 1) * wide,
          b = low + (j / (pb - 1)) * (high - low),
          c = ((2 * k) / (pc - 1) - 1) * wide
        const x = m[0] * a + m[4] * b + m[8] * c + m[12],
          y = m[1] * a + m[5] * b + m[9] * c + m[13],
          z = m[2] * a + m[6] * b + m[10] * c + m[14]
        wish[n] = wished(own, others, tight, x, y, z)
        // One sees the face of a group whole, so what it has too much goes from inside.
        if (open.length) wish[n] = Math.max(wish[n], 1.3 * faced(own, others, open, x, y, z))
      }
  for (let i = 0, n = 0; i < across; i++)
    for (let j = 0; j < up; j++)
      for (let k = 0; k < deep; k++, n++) {
        const a = ((i + 0.5) / across) * (pa - 1),
          b = ((j + 0.5) / up) * (pb - 1),
          c = ((k + 0.5) / deep) * (pc - 1)
        grows[n] = between(wish, pb, pc, a, b, c) - 0.9 * lot(own.x, own.z, n)
      }
  // All give way alike, until as many leaves are left as there is light for. The first leaves of a
  // form are spread over all of its crown, but the very first few hundred not evenly enough.
  for (let i = 0; i < asked.length; i++) {
    const [a, b, c] = [0, 2, 4].map((o) => tree.leaves.getInt16(20 * 13 * i + o, true) / 2000)
    asked[i] = told(grows, 1, tree.radius, a, b, c)
  }
  asked.sort()
  // What the outside of a tight group has more, its inside has less.
  const inside = share * (1 - 0.15 * tight)
  const least = Math.min(outside + 1 - tight, asked[Math.floor((1 - inside) * asked.length)])
  for (let n = 0; n < long; n++)
    to[n] = Math.round(255 * Math.min(1, Math.max(0, (grows[n] - least) / span + 0.5)))
  return asked.reduce((left, v) => left + Number(v > least), 0) / asked.length
}

/** The blocks of all trees, one after the other. Trees that stand alone have none. */
export type Growth = {
  blocks: Uint8Array<ArrayBuffer>
  /** For each tree the number of its block, from 1, or 0. */
  of: Uint16Array<ArrayBuffer>
  /** The share of its leaves that each tree keeps. */
  share: Float32Array<ArrayBuffer>
}
/** With `parts` it works out one tree in so many, those of number `part`. The blocks of others stay empty. */
export function* growth(stands: Stand[], part = 0, parts = 1): Generator<undefined, Growth> {
  const rooms = stands.map(roomOf),
    near = around(rooms)
  const of = new Uint16Array(stands.length),
    share = new Float32Array(stands.length).fill(1)
  let many = 0
  near.forEach((others, i) => (of[i] = others.length ? ++many : 0))
  const blocks = new Uint8Array(many * long)
  for (const [i, stand] of stands.entries()) {
    if (of[i] && of[i] % parts === part) {
      const light = shareOf(rooms[i], near[i], stand.tree.cover)
      share[i] = grown(
        rooms[i],
        near[i],
        stand,
        light,
        blocks.subarray((of[i] - 1) * long, of[i] * long),
      )
    }
    if (i % 200 === 199) yield
  }
  return { blocks, of, share }
}

/** What a worker is asked: for each tree the 16 numbers of its place and that of its form. */
export type CrowdingAsk = { forms: Stand['tree'][]; places: Float64Array; part: number; parts: number }
export const each = 17
export const crowded = ({ forms, places, part, parts }: CrowdingAsk) =>
  atOnce(
    growth(
      Array.from({ length: places.length / each }, (_, i) => ({
        matrix: { elements: places.subarray(each * i, each * i + 16) },
        tree: forms[places[each * i + 16]],
      })),
      part,
      parts,
    ),
  )

const cell = (v: number, many: number) => Math.min(many - 1.001, Math.max(0, v * many - 0.5))
/** What a block holds for a place in the crown. */
export function told(
  blocks: ArrayLike<number>,
  block: number,
  radius: number,
  x: number,
  y: number,
  z: number,
) {
  const wide = 2 * past * radius
  const a = cell(x / wide + 0.5, across),
    b = cell((y - low) / (high - low), up),
    c = cell(z / wide + 0.5, deep)
  return between(blocks, up, deep, a, b, c, (block - 1) * long)
}
