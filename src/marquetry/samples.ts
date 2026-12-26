import type { Layout } from './sheet.ts'

// Light, or whatever else each copy of a shape has for itself, is kept in samples on the shape's
// surface (docs/light-on-surfaces.md). They are as far apart as that needs, however many corners
// the shape has. Every corner mixes the three samples nearest to it that look its way. Which they
// are follows from where the corner lies and nothing else, so a corner finds the same ones in every
// piece that has it, and pieces meet without a seam.
//
// Samples come in patches of 256 neighbours. Within a patch every four in a row lie close together,
// and so do every sixteen of them, and so on. So one number stands for four at the next level, and at
// the last for the whole patch. Each patch is known as finely as it is needed where it stands.

/** How many samples a patch has. */
export const perPatch = 256
/** The levels are 0 to `coarsest`. Each has a quarter as many as the one before. */
export const coarsest = 4
/** How many a patch of a shape with so many samples has at a level. */
export const samplesIn = (many: number, patch: number, level: number) =>
  Math.ceil(Math.min(perPatch, many - patch * perPatch) / 4 ** level)
/** Where the samples of some patches lie, one patch after the other. */
export type Places = {
  level: number
  patches: ArrayLike<number>
  /** Places and directions in the shape's own space, three numbers each. */
  places: Float32Array
  ways: Float32Array
  /** How far they are apart, about, in metres. */
  space: number
}
/** Three samples for each corner and what the second and the third count, of 63 in all. */
export type Mix = { samples: Uint32Array; second: Uint8Array; third: Uint8Array }

// A sample that looks another way is as good as one so many times the usual distance away.
const turned = 1.5
// How far off a sample may lie, along each axis, in distances between samples.
const furthest = 4

const mixed = (x: number, y: number, z: number) =>
  Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)

// The corner that is looked at, in metres, and the way it looks. Then the three best so far, the best
// first. This runs a million times for a new view, and is a third slower with an object for it.
let x = 0,
  y = 0,
  z = 0,
  wx = 0,
  wy = 0,
  wz = 0
let a = 0,
  b = 0,
  c = 0,
  fa = Infinity,
  fb = Infinity,
  fc = Infinity

// Where those three lie: the numbers of their grid, from which one on, how long a way counts there, and
// how wide its cells are. The next corner is mostly their neighbour, so it begins with them.
const none = new Float32Array(6)
let ia = none,
  ib = none,
  ic = none,
  na = 0,
  nb = 0,
  nc = 0,
  ba = 0,
  bb = 0,
  bc = 0,
  sa = 0,
  sb = 0,
  sc = 0
const farFrom = (all: Float32Array, at: number, bend: number) => {
  const dx = all[at] - x,
    dy = all[at + 1] - y,
    dz = all[at + 2] - z,
    du = all[at + 3] - wx * bend,
    dv = all[at + 4] - wy * bend,
    dw = all[at + 5] - wz * bend
  return dx * dx + dy * dy + dz * dz + (du * du + dv * dv + dw * dw)
}
// Only one that the search would have come to by itself, or the answer would hang on what was asked before.
const within = (all: Float32Array, at: number, space: number) => {
  const reach = furthest * space
  return (
    space > 0 &&
    Math.abs(all[at] - x) <= reach &&
    Math.abs(all[at + 1] - y) <= reach &&
    Math.abs(all[at + 2] - z) <= reach
  )
}
/** Begins with the three of the corner before, as far as they may count for this one. */
function beginAgain() {
  fa = within(ia, na, sa) ? farFrom(ia, na, ba) : Infinity
  fb = within(ib, nb, sb) ? farFrom(ib, nb, bb) : Infinity
  fc = within(ic, nc, sc) ? farFrom(ic, nc, bc) : Infinity
  if (fb < fa || (fb === fa && b < a)) {
    ;[a, b, fa, fb, na, nb, ba, bb, sa, sb] = [b, a, fb, fa, nb, na, bb, ba, sb, sa]
    ;[ia, ib] = [ib, ia]
  }
  if (fc < fb || (fc === fb && c < b)) {
    ;[b, c, fb, fc, nb, nc, bb, bc, sb, sc] = [c, b, fc, fb, nc, nb, bc, bb, sc, sb]
    ;[ib, ic] = [ic, ib]
    if (fb < fa || (fb === fa && b < a)) {
      ;[a, b, fa, fb, na, nb, ba, bb, sa, sb] = [b, a, fb, fa, nb, na, bb, ba, sb, sa]
      ;[ia, ib] = [ib, ia]
    }
  }
}
const forgetThree = () => void (sa = sb = sc = 0)

/** Whose samples those three are, by its list. */
let last: Uint8Array | undefined

type Grid = {
  level: number
  look(): void
  all(): void
  /** Where the samples of each patch lie. */
  boxes: Box[]
  /** How far off a corner may be that takes one of them, in metres. */
  within: number
}
/** From where to where in metres, first the least along each axis. */
type Box = number[]
const everywhere: Box = [-Infinity, -Infinity, -Infinity, Infinity, Infinity, Infinity]
const nowhere = (): Box => [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]
function widen(box: Box, other: Box) {
  for (let k = 0; k < 3; k++) {
    box[k] = Math.min(box[k], other[k])
    box[3 + k] = Math.max(box[3 + k], other[3 + k])
  }
}
/** Corners that lie so near to the box may mix something else now. */
type Change = { box: Box; within: number }
/** Where the corners of a piece lie, and how far off what they mix. */
type Extent = { box: Box; reach: number }
/** Samples that came together, by where they lie. `finest` tells how finely each patch is known. */
function gridOf(
  { level, patches, places, ways, space }: Places,
  size: ArrayLike<number>,
  shape: number,
  finest: Uint8Array,
): Grid {
  const many = places.length / 3
  const [sx, sy, sz] = [size[0], size[1], size[2]]
  const names = new Uint32Array(many)
  let filled = 0
  const boxes: Box[] = []
  for (let i = 0; i < patches.length; i++) {
    const box = nowhere()
    for (let k = 0; k < samplesIn(shape, patches[i], level); k++) {
      for (let axis = 0; axis < 3; axis++) {
        const v = places[3 * filled + axis] * size[axis]
        box[axis] = Math.min(box[axis], v)
        box[3 + axis] = Math.max(box[3 + axis], v)
      }
      names[filled++] = patches[i] * perPatch + k * 4 ** level
    }
    boxes.push(box)
  }
  if (filled !== many) throw Error('Samples do not fit their patches')
  // Samples by cell, one list behind the other.
  const slots = 2 ** Math.ceil(Math.log2(Math.max(2, 2 * many)))
  const begin = new Uint32Array(slots + 1),
    order = new Uint32Array(many),
    slotOf = new Uint32Array(many)
  // Counted from a corner of them all, so that a cell is a small whole number.
  const low = [Infinity, Infinity, Infinity],
    high = [-Infinity, -Infinity, -Infinity]
  for (let i = 0; i < 3 * many; i++) {
    const v = places[i] * size[i % 3]
    low[i % 3] = Math.min(low[i % 3], v)
    high[i % 3] = Math.max(high[i % 3], v)
  }
  const [lx, ly, lz] = low.map((v) => (v === Infinity ? 0 : v))
  // Most of the space round a surface is empty, so a cell is wider than the samples are apart.
  const wide = 3 * space,
    rings = Math.ceil((furthest * space) / wide)
  const cell = (v: number, from: number) => Math.floor((v - from) / wide)
  const [ex, ey, ez] = high.map((v, k) => (v < low[k] ? -1 : cell(v, low[k])))
  for (let i = 0; i < many; i++) {
    const x = cell(places[3 * i] * sx, lx),
      y = cell(places[3 * i + 1] * sy, ly),
      z = cell(places[3 * i + 2] * sz, lz)
    begin[(slotOf[i] = mixed(x, y, z) & (slots - 1)) + 1]++
  }
  for (let s = 0; s < slots; s++) begin[s + 1] += begin[s]
  const next = begin.slice(0, slots)
  for (let i = 0; i < many; i++) order[next[slotOf[i]]++] = i
  // Six numbers for each in that order: the place in metres, and the way as long as it counts.
  const bend = turned * space
  const all = new Float32Array(6 * many)
  const name = new Uint32Array(many)
  for (let n = 0; n < many; n++) {
    const i = 3 * order[n]
    name[n] = names[order[n]]
    all[6 * n] = places[i] * sx
    all[6 * n + 1] = places[i + 1] * sy
    all[6 * n + 2] = places[i + 2] * sz
    for (let k = 0; k < 3; k++) all[6 * n + 3 + k] = ways[i + k] * bend
  }
  function through(from: number, to: number, reach: number) {
    const u = wx * bend,
      v = wy * bend,
      w = wz * bend
    for (let n = from, at = 6 * from; n < to; n++, at += 6) {
      const dx = all[at] - x,
        dy = all[at + 1] - y,
        dz = all[at + 2] - z
      let far = dx * dx + dy * dy + dz * dz
      if (far > fc) continue
      const du = all[at + 3] - u,
        dv = all[at + 4] - v,
        dw = all[at + 5] - w
      far += du * du + dv * dv + dw * dw
      if (far > fc) continue
      // Cells of far away may share a slot with those that are looked through. What counts must not
      // hang on that, nor on the corner before, and so ends at a set distance.
      if (Math.abs(dx) > reach || Math.abs(dy) > reach || Math.abs(dz) > reach) continue
      const i = name[n]
      // The patch is known more finely by now.
      if (finest[i >> 8] !== level) continue
      // Equal ones go by their number, so that the answer never hangs on the way through the cells.
      if (far < fa || (far === fa && i < a)) {
        c = b
        fc = fb
        ic = ib
        nc = nb
        bc = bb
        sc = sb
        b = a
        fb = fa
        ib = ia
        nb = na
        bb = ba
        sb = sa
        a = i
        fa = far
        ia = all
        na = at
        ba = bend
        sa = space
      } else if (far < fb || (far === fb && i < b)) {
        // Cells that share a slot are met twice.
        if (i === a) continue
        c = b
        fc = fb
        ic = ib
        nc = nb
        bc = bb
        sc = sb
        b = i
        fb = far
        ib = all
        nb = at
        bb = bend
        sb = space
      } else if (i !== a && i !== b && (far < fc || i < c)) {
        c = i
        fc = far
        ic = all
        nc = at
        bc = bend
        sc = space
      }
    }
  }
  // A place is kept a little less finely than its cell was found.
  const slack = 1e-3 * space + 1e-4
  const beside = (v: number, k: number) => Math.max(low[k] - v - slack, v - high[k] - slack, 0)
  function look() {
    const [outX, outY, outZ] = [beside(x, 0), beside(y, 1), beside(z, 2)]
    if (outX * outX + outY * outY + outZ * outZ > fc) return
    if (Math.max(outX, outY, outZ) > furthest * space) return
    const cx = cell(x, lx),
      cy = cell(y, ly),
      cz = cell(z, lz)
    // How far the corner is from the sides of its cell.
    const px = x - lx - cx * wide,
      py = y - ly - cy * wide,
      pz = z - lz - cz * wide
    const off = (step: number, inside: number) =>
      step === 0
        ? 0
        : Math.max(0, (step > 0 ? step * wide - inside : inside - (step + 1) * wide) - slack)
    const slotAt = (i: number, j: number, k: number) => {
      const slot = mixed(cx + i, cy + j, cz + k) & (slots - 1)
      const from = begin[slot],
        end = begin[slot + 1]
      if (from < end) through(from, end, furthest * space)
    }
    // With none to begin with: its own cell and those round it, until there are three.
    let ring = 0
    for (; ring <= rings && fc === Infinity; ring++)
      for (let i = -ring; i <= ring; i++)
        for (let j = -ring; j <= ring; j++) {
          // Only the shell of the cube, as what is inside was looked through before.
          const step = i === ring || i === -ring || j === ring || j === -ring ? 1 : 2 * ring
          for (let k = -ring; k <= ring; k += step || 1) slotAt(i, j, k)
        }
    if (fc === Infinity) return
    // Then all others that something closer may lie in. Beyond the samples there is none.
    const reach = Math.sqrt(fc) + slack
    const from = (p: number, c: number) => Math.max(-rings, -c, Math.floor((p - reach) / wide))
    const to = (p: number, c: number, last: number) =>
      Math.min(rings, last - c, Math.floor((p + reach) / wide))
    const [i1, j0, j1, k0, k1] = [
      to(px, cx, ex),
      from(py, cy),
      to(py, cy, ey),
      from(pz, cz),
      to(pz, cz, ez),
    ]
    for (let i = from(px, cx); i <= i1; i++) {
      const ox = off(i, px),
        farX = ox * ox
      if (farX > fc) continue
      for (let j = j0; j <= j1; j++) {
        const oy = off(j, py),
          farY = farX + oy * oy
        if (farY > fc) continue
        const inside = Math.abs(i) < ring && Math.abs(j) < ring
        for (let k = k0; k <= k1; k++) {
          if (inside && Math.abs(k) < ring) continue
          const oz = off(k, pz)
          if (farY + oz * oz <= fc) slotAt(i, j, k)
        }
      }
    }
  }
  return { level, boxes, within: furthest * space, look, all: () => through(0, many, Infinity) }
}

/**
 * Finds the samples of any corner of a shape with so many of them, from the patches it was told of.
 * `size` is how many metres one is along each axis of the shape.
 */
export function finder(many: number, size: ArrayLike<number>) {
  const finest = new Uint8Array(Math.ceil(many / perPatch)).fill(255)
  // The finest first, as they leave the least to do for the others.
  let grids: (Grid & { patches: ArrayLike<number>; name: string })[] = []
  // Where the samples of each patch ever lay. When finer ones come or go, the coarser do the opposite.
  const boxes = new Map<number, Box>()
  let within = 0
  const changesOf = (patches: ArrayLike<number>) =>
    Array.from(patches, (patch): Change => ({ box: [...boxes.get(patch)!], within }))
  return {
    /** `name` is what `forget` knows them by. Both tell where corners may find others now. */
    learn(some: Places, name = '') {
      const grid = gridOf(some, size, many, finest)
      for (let i = 0; i < some.patches.length; i++)
        finest[some.patches[i]] = Math.min(finest[some.patches[i]], some.level)
      grids.push({ ...grid, patches: some.patches, name })
      grids.sort((a, b) => a.level - b.level)
      last = undefined
      within = Math.max(within, grid.within)
      grid.boxes.forEach((box, i) => {
        const patch = some.patches[i]
        const own = boxes.get(patch)
        if (own) widen(own, box)
        else boxes.set(patch, box)
      })
      return changesOf(some.patches)
    },
    forget(name: string) {
      const gone = grids.filter((grid) => grid.name === name)
      grids = grids.filter((grid) => grid.name !== name)
      finest.fill(255)
      last = undefined
      for (const { level, patches } of grids)
        for (let i = 0; i < patches.length; i++) finest[patches[i]] = Math.min(finest[patches[i]], level)
      return gone.flatMap(({ patches }) => changesOf(patches))
    },
    knows: () => grids.length > 0,
    /**
     * Finds the samples of one corner, and writes them down as number `to`. Tells how far off the third
     * lies: infinity if there are fewer near by, and nothing if there is none at all.
     */
    find(corner: ArrayLike<number>, way: ArrayLike<number>, out: Mix, to: number) {
      x = corner[0] * size[0]
      y = corner[1] * size[1]
      z = corner[2] * size[2]
      wx = way[0]
      wy = way[1]
      wz = way[2]
      if (last !== finest) {
        forgetThree()
        last = finest
      }
      beginAgain()
      for (const { look } of grids) look()
      const far = fa === Infinity ? undefined : Math.sqrt(fc)
      // Far from all samples: better any than none.
      if (fa === Infinity) for (const { all } of grids) all()
      if (fb === Infinity) {
        b = a
        sb = 0
      }
      if (fc === Infinity) {
        c = a
        sc = 0
      }
      // The third fades out before another takes its place, so the mix has no steps.
      const reach = 1.32 * (fc === Infinity ? 4 * fb : fc) || 1
      const worth = (far: number) => (far < reach ? (1 - far / reach) ** 2 : 0)
      const first = worth(fa) || 1,
        second = fb === Infinity ? 0 : worth(fb),
        third = fc === Infinity ? 0 : worth(fc)
      const sum = first + second + third
      out.samples[3 * to] = a
      out.samples[3 * to + 1] = b
      out.samples[3 * to + 2] = c
      out.second[to] = Math.round((63 * second) / sum)
      out.third[to] = Math.round((63 * third) / sum)
      return far
    },
  }
}

/**
 * Flat faces of a shape. Their corners lie too far apart to say much, so each has a picture in its
 * own plane. Numbers for each face, fourteen in all: which way it looks; how far it is from
 * nought along that; then twice a direction and a number, which tell where a place of the shape
 * lies in the picture, in spots; and how many spots there are along both.
 */
export type Flats = {
  /** The number of each face in its shape. */
  ids: ArrayLike<number>
  numbers: Float32Array
  /** The corners of faces that bend. They may come in parts, each once. */
  bent?: Bent
}
export const perFlat = 14
/**
 * Faces that bend without an edge, such as a road over a crest or a flute, have pictures as well. No plane tells
 * which corners are theirs, so every corner is named. The first three numbers of such a face are nought, and
 * the fourth is 1 if it is a ring. A face that is rolled out has no first direction: there each corner says
 * how far round it lies.
 */
export type Bent = {
  /** `nameOf` for each corner, and the face it belongs to. */
  names: Uint32Array
  faces: Uint32Array
  /** Which way it looks, three numbers each. */
  ways: Float32Array
  /** How far round it lies, from 0 to `roundest`. */
  rounds: Uint16Array
}
export const roundest = 2 ** 14 - 1
const mostFaces = 2 ** 18

// Places are told in steps of two millimetres. A piece keeps them to an eighth of one.
const grid = 0.002,
  off = 0.0003
/** A number for a place, in metres. */
export const nameOf = (p: ArrayLike<number>) => named([0, 1, 2].map((k) => Math.floor(p[k] / grid)))
function named(cells: ArrayLike<number>) {
  let h = 0x9e3779b9
  for (let k = 0; k < 3; k++) {
    h = Math.imul(h ^ cells[k], 0x85ebca6b)
    h ^= h >>> 13
  }
  return h >>> 0
}
/** Tells the bent faces of a corner, and with each how far round it lies as one number. The first is the likeliest. */
function bentFinder(size: ArrayLike<number>) {
  // A road has hundreds of thousands of corners, and they come in parts. `heads` tells the last of those
  // whose names end alike, and `before` the one that came before each.
  let many = 0
  let heads = new Int32Array(1024).fill(-1)
  let names = new Uint32Array(1024),
    faces = new Uint32Array(1024),
    before = new Int32Array(1024),
    ways = new Int8Array(3 * 1024)
  const link = (i: number) => {
    const end = names[i] & (heads.length - 1)
    before[i] = heads[end]
    heads[end] = i
  }
  function grow(to: number) {
    const long = 2 ** Math.ceil(Math.log2(to))
    const longer = <A extends { set(from: A): void }>(from: A, next: A) => (next.set(from), next)
    names = longer(names, new Uint32Array(long))
    faces = longer(faces, new Uint32Array(long))
    ways = longer(ways, new Int8Array(3 * long))
    before = new Int32Array(long)
    heads = new Int32Array(long).fill(-1)
    for (let i = 0; i < many; i++) link(i)
  }
  return {
    learn(bent: Bent) {
      if (many + bent.names.length > names.length) grow(many + bent.names.length)
      for (let i = 0; i < bent.names.length; i++, many++) {
        names[many] = bent.names[i]
        faces[many] = bent.faces[i] + bent.rounds[i] * mostFaces
        for (let k = 0; k < 3; k++) ways[3 * many + k] = Math.round(127 * bent.ways[3 * i + k])
        link(many)
      }
    },
    find(p: ArrayLike<number>, way: ArrayLike<number>, found: number[]) {
      found.length = 0
      if (!many) return
      let most = 0.9
      // Close to the side of a cell it can be in either.
      const low = [0, 1, 2].map((k) => Math.floor((p[k] * size[k] - off) / grid))
      const high = [0, 1, 2].map((k) => Math.floor((p[k] * size[k] + off) / grid))
      for (let x = low[0]; x <= high[0]; x++)
        for (let y = low[1]; y <= high[1]; y++)
          for (let z = low[2]; z <= high[2]; z++) {
            const name = named([x, y, z])
            for (let i = heads[name & (heads.length - 1)]; i >= 0; i = before[i]) {
              if (names[i] !== name) continue
              const like =
                (ways[3 * i] * way[0] + ways[3 * i + 1] * way[1] + ways[3 * i + 2] * way[2]) / 127
              // Where two faces meet it is on both.
              const same = Math.abs(like - most) < 1e-6 && found.length > 0
              if (!same) {
                if (like <= most) continue
                most = like
                found.length = 0
              }
              if (!found.some((one) => one % mostFaces === faces[i] % mostFaces)) found.push(faces[i])
            }
          }
      if (found.length > 1) found.sort((a, b) => (a % mostFaces) - (b % mostFaces))
    },
  }
}

// A corner belongs to a face if it looks nearly the same way and lies this close to it, in metres.
// Paving rises and falls by millimetres and is one face all the same.
const aligned = 0.995,
  close = 0.03

// Faces by where they are and the way they look, wherever a corner that belongs to one may ask. The cells
// are so many metres wide, and twice that as often as it takes for a large face to lie in few of them.
const apart = 8,
  across = 16
/** Tells which faces a corner lies on. That hangs on nothing but the corner and the faces it knows. */
function flatFinder(size: ArrayLike<number>) {
  const cells = 8,
    reach = Math.sqrt(2 - 2 * aligned)
  // Two that share a name are both looked at, which does no harm.
  const name = (at: number, x: number, y: number, z: number) =>
    Math.imul(at, 31) + (x + 16) * 1024 + (y + 16) * 32 + z + 16
  const cellOf = (v: number, k: number, wide: number) => Math.floor((v * size[k]) / wide)
  const widths: number[] = []
  type Face = { id: number; numbers: Float32Array; long: number }
  const known = new Set<number>()
  const like = new Map<number, Face[]>()
  const edge = 0.02
  return {
    /** Tells where the new ones lie. */
    learn({ ids, numbers }: Flats) {
      const changes: Change[] = []
      for (let i = 0; i < ids.length; i++) {
        if (known.has(ids[i])) continue
        known.add(ids[i])
        const own = numbers.slice(perFlat * i, perFlat * (i + 1))
        // Bent faces are found by their corners.
        if (!own[0] && !own[1] && !own[2]) continue
        const [x, y, z, d, ux, uy, uz, u0, vx, vy, vz, v0, wide, high] = own
        // How long one is along the way it looks, in metres.
        const long = 1 / Math.hypot(x / size[0], y / size[1], z / size[2])
        const face = { id: ids[i], numbers: own, long }
        // Its four ends, from what tells where a place lies in its picture.
        const [uu, vv] = [ux * ux + uy * uy + uz * uz, vx * vx + vy * vy + vz * vz]
        const ends = [0, 1, 2].map((k) => {
          const a = own[4 + k] / uu,
            b = own[8 + k] / vv
          const four = [0, wide].flatMap((u) =>
            [0, high].map((v) => own[k] * d + (u - u0) * a + (v - v0) * b),
          )
          const off = (2 * close) / size[k]
          return [Math.min(...four) - off, Math.max(...four) + off]
        })
        changes.push({
          box: [0, 1].flatMap((to) => ends.map((both, k) => both[to] * size[k])),
          within: 0,
        })
        const longest = Math.max(...ends.map(([from, to], k) => (to - from) * size[k]))
        let width = apart
        while (longest > across * width) width *= 2
        if (!widths.includes(width)) widths.push(width)
        const at = ends.map((both, k) => both.map((v) => cellOf(v, k, width)))
        const way = [x, y, z].map((v) => [-reach, reach].map((off) => Math.floor((v + off) * cells)))
        const names = new Set<number>()
        for (let a = at[0][0]; a <= at[0][1]; a++)
          for (let b = at[1][0]; b <= at[1][1]; b++)
            for (let c = at[2][0]; c <= at[2][1]; c++)
              for (let p = way[0][0]; p <= way[0][1]; p++)
                for (let q = way[1][0]; q <= way[1][1]; q++)
                  for (let r = way[2][0]; r <= way[2][1]; r++)
                    names.add(name(mixed(a, b, c) + width, p, q, r))
        for (const key of names) {
          const list = like.get(key)
          if (list) list.push(face)
          else like.set(key, [face])
        }
      }
      return changes
    },
    find(p: ArrayLike<number>, way: ArrayLike<number>, found: number[]) {
      found.length = 0
      for (const width of widths) {
        const list = like.get(
          name(
            mixed(cellOf(p[0], 0, width), cellOf(p[1], 1, width), cellOf(p[2], 2, width)) + width,
            Math.floor(way[0] * cells),
            Math.floor(way[1] * cells),
            Math.floor(way[2] * cells),
          ),
        )
        if (!list) continue
        for (const { id, numbers: n, long } of list) {
          if (way[0] * n[0] + way[1] * n[1] + way[2] * n[2] < aligned) continue
          if (Math.abs(p[0] * n[0] + p[1] * n[1] + p[2] * n[2] - n[3]) * long > close) continue
          const u = p[0] * n[4] + p[1] * n[5] + p[2] * n[6] + n[7]
          if (u < -edge || u > n[12] + edge) continue
          const v = p[0] * n[8] + p[1] * n[9] + p[2] * n[10] + n[11]
          if (v < -edge || v > n[13] + edge) continue
          if (!found.includes(id)) found.push(id)
        }
      }
      // In the order of their numbers, whichever was learnt first.
      if (found.length > 1) found.sort((a, b) => a - b)
    },
  }
}

type Told = Layout['fields'][number]
/** What there is to know of a shape with samples but for where they lie. */
export type Sampled = {
  /** How many samples it has at the finest level. */
  many: number
  /** How many metres one is along each axis. */
  size: ArrayLike<number>
  /** How many flat faces with pictures it has. */
  faces?: number
}
const reads: Record<string, [bytes: number, read: (from: DataView, at: number) => number]> = {
  float: [4, (from, at) => from.getFloat32(at, true)],
  short: [2, (from, at) => from.getInt16(at, true)],
  byte: [1, (from, at) => from.getInt8(at)],
}
/** How many samples a shape can have at most. */
export const most = 2 ** 24

/**
 * Finds the samples for the vertices of any piece of a shape. Four words for each:
 *   sample 0 | second << 24 | kind << 30
 *   sample 1 | third << 24
 *   sample 2
 *   the face with a picture that it lies on | how far round it lies << 18
 * Its kind is 1, or 2 on a flat face. Nought stands for no mix.
 */
export function mixer({ many, size }: Sampled, { fields }: Pick<Layout, 'fields'>) {
  const [position, normal] = ['position', 'normal'].map((name) => fields.find((f) => f.name === name)!)
  if (!position || !normal) throw Error('Only a shape with normals can have samples')
  if (many > most) throw Error('A shape has too many samples')
  const faces = flatFinder(size)
  const rounds = bentFinder(size)
  const { learn, forget, knows, find } = finder(many, size)
  // Where corners may mix something else since, one box after the other. So whoever has mixed a piece need
  // not do so again for what comes elsewhere on the shape.
  const changes: Change[] = []
  let extent: Extent = { box: nowhere(), reach: Infinity }
  const mix = { samples: new Uint32Array(3), second: new Uint8Array(1), third: new Uint8Array(1) }
  const corner = [0, 0, 0],
    way = [0, 0, 0],
    found: number[] = []
  const read = (view: DataView, at: number, { word, type, one }: Told, to: number[]) => {
    const [bytes, get] = reads[type]
    for (let k = 0; k < 3; k++) to[k] = get(view, at + 4 * word + k * bytes) / one
  }
  return {
    learn: (some: Places, name?: string) => void changes.push(...learn(some, name)),
    forget: (name: string) => void changes.push(...forget(name)),
    face(flats: Flats) {
      if (flats.bent) {
        rounds.learn(flats.bent)
        // Its corners are known by name only.
        changes.push({ box: everywhere, within: 0 })
      }
      changes.push(...faces.learn(flats))
    },
    /** How much has changed up to now. */
    changed: () => changes.length,
    /** Where the corners lie that were mixed last. */
    extent: () => extent,
    /** Whether any of these may mix something else since. */
    touched(those: readonly Extent[], since: number) {
      for (let i = since; i < changes.length; i++) {
        const { box, within } = changes[i]
        for (const { box: own, reach } of those) {
          const room = Math.min(within, reach) + 0.01
          if (
            box[0] - room <= own[3] &&
            box[3] + room >= own[0] &&
            box[1] - room <= own[4] &&
            box[4] + room >= own[1] &&
            box[2] - room <= own[5] &&
            box[5] + room >= own[2]
          )
            return true
        }
      }
      return false
    },
    /**
     * The words for these vertices, all nought while it knows no samples. The boards of a fence touch, so a
     * corner between two lies on both. `corners`, three for each triangle, then tell which one is meant: a triangle has a
     * picture only if all three name the same.
     */
    mix(rows: Uint8Array, stride: number, corners?: ArrayLike<number>) {
      const vertices = rows.length / stride
      const view = new DataView(rows.buffer, rows.byteOffset, rows.length)
      const out = new Uint32Array(4 * vertices)
      extent = { box: everywhere, reach: Infinity }
      if (!knows()) return out
      const box = nowhere()
      let reach = 0,
        lost = false
      const several = new Map<number, number[]>()
      for (let v = 0; v < vertices; v++) {
        read(view, v * stride, position, corner)
        read(view, v * stride, normal, way)
        const long = Math.hypot(way[0], way[1], way[2]) || 1
        for (let k = 0; k < 3; k++) way[k] /= long
        rounds.find(corner, way, found)
        if (!found.length) faces.find(corner, way, found)
        if (found.length > 1) several.set(v, [...found])
        const flat = found.length ? found[0] : -1
        const third = find(corner, way, mix, 0)
        if (third === undefined) lost = true
        else reach = Math.max(reach, third)
        for (let k = 0; k < 3; k++) {
          box[k] = Math.min(box[k], corner[k] * size[k])
          box[3 + k] = Math.max(box[3 + k], corner[k] * size[k])
        }
        const to = 4 * v
        out[to] = mix.samples[0] | (mix.second[0] << 24) | ((flat < 0 ? 1 : 2) << 30)
        out[to + 1] = mix.samples[1] | (mix.third[0] << 24)
        out[to + 2] = mix.samples[2]
        out[to + 3] = Math.max(0, flat)
      }
      // One that is far from all samples takes any, wherever they come.
      if (!lost) extent = { box, reach }
      if (!several.size || !corners) return out
      const of = (v: number) => several.get(v) ?? (out[4 * v] >>> 30 === 2 ? [out[4 * v + 3]] : [])
      const settled = new Set<number>()
      for (let c = 0; c < corners.length; c += 3) {
        const three = [corners[c], corners[c + 1], corners[c + 2]]
        if (!three.some((v) => several.has(v))) continue
        const [a, b, d] = three.map(of)
        const names = (one: number) => (other: number) => other % mostFaces === one % mostFaces
        const face = a.find((one) => b.some(names(one)) && d.some(names(one)))
        if (face === undefined) continue
        for (const v of three) {
          if (!several.has(v) || settled.has(v)) continue
          settled.add(v)
          out[4 * v + 3] = several.get(v)!.find(names(face))!
        }
      }
      return out
    },
  }
}
export type Mixer = ReturnType<typeof mixer>
