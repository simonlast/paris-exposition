import * as T from 'three'

// Trees that stand close share their room. Every form was grown alone, and two of them side by
// side would have their boughs in each other: four times the leaves of a real grove hung over the
// ground, and no sky showed through. So a crown gives way where a neighbour has the better claim,
// and grows thin in its shade, a spray here and a gap there. The top and the outside stay as they
// are, and so does all of a tree that stands alone.
//
// A block of numbers for each tree says how well it grows where, in the space of the tree before
// it bends. The page, its worker and the card read the same blocks, so that near and far, in a
// mirror and in the light of a lamp the same leaves are missing.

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
export type Stand = { matrix: T.Matrix4; tree: Form }
type Form = {
  radius: number
  top: number
  base: number
  leaves: DataView
  /** Square metres of leaf over each square metre of ground under it (coverOf). */
  cover: number
}

const cells = [12, 14, 12]
const [across, up, deep] = cells
const long = across * up * deep
const abreast = 64
// Each block reaches past the crown, and from under its lowest boughs to over its head.
const past = 1.15,
  low = 2.4,
  high = 13.5
/** What is stored is this many times finer than from one end of a byte to the other. */
const span = 0.5
/**
 * From where to where leaves grow from half to their full size, and the twigs that hold them. Below
 * that there are none, as anything smaller would be a hair that flickers.
 */
const leafy = [-0.02, 0.04],
  woody = [-0.09, -0.03],
  /** Boughs from this radius on stay, with nothing on them. */
  bough = [0.016, 0.034]

const step = (a: number, b: number, v: number) => {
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
export function* growth(stands: Stand[]): Generator<undefined, Growth> {
  const rooms = stands.map(roomOf),
    near = around(rooms)
  const of = new Uint16Array(stands.length),
    share = new Float32Array(stands.length).fill(1)
  let many = 0
  near.forEach((others, i) => (of[i] = others.length ? ++many : 0))
  const blocks = new Uint8Array(many * long)
  for (const [i, stand] of stands.entries()) {
    if (of[i]) {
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

/** Both numbers in one, as the card has them: the block, and behind the point the share. */
export const blockWithShare = (of: number, share: number) => of && of + Math.min(0.99, share)

const cell = (v: number, many: number) => Math.min(many - 1.001, Math.max(0, v * many - 0.5))
/** What a block holds for a place in the crown. */
function told(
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
const growthAt = (
  blocks: ArrayLike<number>,
  block: number,
  radius: number,
  x: number,
  y: number,
  z: number,
) => (told(blocks, block, radius, x, y, z) / 255 - 0.5) * span
/**
 * How large a leaf there grows, from 0 to 1. The card works it out again (growthGLSL), a little less
 * exactly. What it may still show is not 0 here.
 */
export function leafGrowth(
  blocks: ArrayLike<number>,
  block: number,
  radius: number,
  x: number,
  y: number,
  z: number,
) {
  if (!block) return 1
  const grows = growthAt(blocks, block, radius, x, y, z)
  return grows < leafy[0] - 0.003 ? 0 : 0.5 + 0.5 * step(leafy[0], leafy[1], grows)
}
/** The same for wood of this radius. */
export function woodGrowth(radius: number, ...at: Parameters<typeof told>) {
  if (!at[1] || radius > bough[1]) return 1
  const grows = growthAt(...at),
    left = grows < woody[0] ? 0 : 0.5 + 0.5 * step(woody[0], woody[1], grows)
  return Math.max(left, step(bough[0], bough[1], radius))
}

/** The blocks as the card has them, side by side. */
export const crownGrowth = { value: new T.Data3DTexture(new Uint8Array([255]), 1, 1, 1) }
crownGrowth.value.format = T.RedFormat
crownGrowth.value.needsUpdate = true
export function showGrowth({ blocks }: Growth) {
  const many = blocks.length / long
  if (!many) return
  const size = [abreast * deep, Math.ceil(many / abreast) * up, across]
  const all = new Uint8Array(size[0] * size[1] * size[2])
  for (let n = 0, from = 0; n < many; n++)
    for (let i = 0; i < across; i++)
      for (let j = 0; j < up; j++, from += deep)
        all.set(
          blocks.subarray(from, from + deep),
          (i * size[1] + Math.floor(n / abreast) * up + j) * size[0] + (n % abreast) * deep,
        )
  const map = new T.Data3DTexture(all, size[0], size[1], size[2])
  map.format = T.RedFormat
  map.magFilter = map.minFilter = T.LinearFilter
  map.unpackAlignment = 1
  map.needsUpdate = true
  // As worked out, for the tracer (tools/exportFair.js).
  map.userData.blocks = blocks
  crownGrowth.value.dispose()
  crownGrowth.value = map
}
const float = (v: number) => v.toFixed(4)
/** For the vertices of a tree whose form as grown is `radius` wide. `p` is a place before it bends. */
export const growthGLSL = `
uniform highp sampler3D crownGrowth;
float growthAt(vec3 p,float block,float radius){
  vec3 cells=vec3(${across}.,${up}.,${deep}.);
  vec3 at=vec3(p.x/(${float(2 * past)}*radius)+.5,(p.y-${float(low)})/${float(high - low)},p.z/(${float(2 * past)}*radius)+.5);
  at=clamp(at*cells,vec3(.5),cells-.5);
  float i=floor(block)-1.;
  at.yz+=vec2(floor(i/${abreast}.)*${up}.,mod(i,${abreast}.)*${deep}.);
  return (textureLod(crownGrowth,at.zyx/vec3(textureSize(crownGrowth,0)),0.).r-.5)*${float(span)};
}
// Light that got past some leaves of a whole crown gets past fewer of them now. Most of a leaf's
// shade comes from its own spray, which stays whole, so it is the root of the share that counts.
float letThrough(float light,float block){ return block<1.?light:pow(max(light,1e-4),sqrt(fract(block))); }
float leafGrowth(vec3 p,float block,float radius){
  if(block<1.) return 1.;
  float grows=growthAt(p,block,radius);
  return grows<${float(leafy[0])}?0.:.5+.5*smoothstep(${leafy.map(float)},grows);
}
float woodGrowth(float thick,vec3 p,float block,float radius){
  if(block<1.||thick>${float(bough[1])}) return 1.;
  float grows=growthAt(p,block,radius);
  return max(grows<${float(woody[0])}?0.:.5+.5*smoothstep(${woody.map(float)},grows),smoothstep(${bough.map(float)},thick));
}
`
