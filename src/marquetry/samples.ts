// Light, or whatever else each copy of a shape has for itself, is kept in samples on the shape's
// surface (docs/light-on-surfaces.md). They are as far apart as that needs, however many corners
// the shape has. Every corner mixes the three samples nearest to it that look its way. Which they
// are follows from where the corner lies and nothing else, so a corner finds the same ones in every
// piece that has it, and pieces meet without a seam.

/** Samples of one density: places and directions in the shape's own space, three numbers each. */
export type Samples = {
  places: Float32Array
  ways: Float32Array
  /** How far they are apart, about, in metres. */
  space: number
}
/** Three samples for each corner and what the second and the third count, of 63 in all. */
export type Mix = { samples: Uint32Array; second: Uint8Array; third: Uint8Array }

// A sample that looks another way is as good as one so many times the usual distance away.
const turned = 1.5
// Cells round the corner's own that are looked through, at most.
const furthest = 4

const mixed = (x: number, y: number, z: number) =>
  Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)

/** `size` is how many metres one is along each axis of the shape. */
export function finder({ places, ways, space }: Samples, size: ArrayLike<number>) {
  const many = places.length / 3
  const [sx, sy, sz] = [size[0], size[1], size[2]]
  // Samples by cell, one list behind the other.
  const slots = 2 ** Math.ceil(Math.log2(Math.max(2, 2 * many)))
  const begin = new Uint32Array(slots + 1),
    order = new Uint32Array(many),
    slotOf = new Uint32Array(many)
  // Counted from a corner of the shape, so that a cell is a small whole number.
  const low = [Infinity, Infinity, Infinity]
  for (let i = 0; i < 3 * many; i++) low[i % 3] = Math.min(low[i % 3], places[i] * size[i % 3])
  const [lx, ly, lz] = low.map((v) => (v === Infinity ? 0 : v))
  const cell = (v: number, from: number) => Math.floor((v - from) / space)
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
  const all = new Float64Array(6 * many)
  for (let n = 0; n < many; n++) {
    const i = 3 * order[n]
    all[6 * n] = places[i] * sx
    all[6 * n + 1] = places[i + 1] * sy
    all[6 * n + 2] = places[i + 2] * sz
    for (let k = 0; k < 3; k++) all[6 * n + 3 + k] = ways[i + k] * bend
  }

  // The three best so far, the best first.
  let a = 0,
    b = 0,
    c = 0,
    fa = Infinity,
    fb = Infinity,
    fc = Infinity
  let x = 0,
    y = 0,
    z = 0,
    u = 0,
    v = 0,
    w = 0
  function through(from: number, to: number) {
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
      const i = order[n]
      // Equal ones go by their number, so that the answer never hangs on the way through the cells.
      if (far < fa || (far === fa && i < a)) {
        c = b
        fc = fb
        b = a
        fb = fa
        a = i
        fa = far
      } else if (far < fb || (far === fb && i < b)) {
        // Cells that share a slot are met twice.
        if (i === a) continue
        c = b
        fc = fb
        b = i
        fb = far
      } else if (i !== a && i !== b && (far < fc || i < c)) {
        c = i
        fc = far
      }
    }
  }
  /** Finds the samples of one corner, and writes them down as number `to`. */
  return (corner: ArrayLike<number>, way: ArrayLike<number>, out: Mix, to: number) => {
    a = b = c = 0
    fa = fb = fc = Infinity
    x = corner[0] * sx
    y = corner[1] * sy
    z = corner[2] * sz
    u = way[0] * bend
    v = way[1] * bend
    w = way[2] * bend
    const cx = cell(x, lx),
      cy = cell(y, ly),
      cz = cell(z, lz)
    // How far the corner is from the sides of its cell.
    const px = x - lx - cx * space,
      py = y - ly - cy * space,
      pz = z - lz - cz * space
    const off = (step: number, inside: number) =>
      step === 0 ? 0 : step > 0 ? step * space - inside : inside - (step + 1) * space
    for (let ring = 0; ring <= furthest; ring++) {
      // Whatever is in this shell is at least so far away.
      const near = (ring - 1) * space + Math.min(px, py, pz, space - px, space - py, space - pz)
      if (ring && fc <= near * near) break
      for (let i = -ring; i <= ring; i++) {
        const ox = off(i, px),
          farX = ox * ox
        if (farX > fc) continue
        for (let j = -ring; j <= ring; j++) {
          const oy = off(j, py),
            farY = farX + oy * oy
          if (farY > fc) continue
          // Only the shell of the cube, as what is inside was looked through before.
          const step = i === ring || i === -ring || j === ring || j === -ring ? 1 : 2 * ring
          for (let k = -ring; k <= ring; k += step || 1) {
            const oz = off(k, pz)
            if (farY + oz * oz > fc) continue
            const slot = mixed(cx + i, cy + j, cz + k) & (slots - 1)
            const from = begin[slot],
              end = begin[slot + 1]
            if (from < end) through(from, end)
          }
        }
      }
    }
    // Far from all samples: better any than none.
    if (fa === Infinity) through(0, many)
    if (fb === Infinity) b = a
    if (fc === Infinity) c = a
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
  }
}

/** Where a number of a vertex lies, as in the layout of a sheet (sheet.ts). */
export type Told = { word: number; type: string; one: number }
/** All samples of a shape: near ones, and rough ones for copies far away. */
export type Shape = {
  near: Samples
  rough: Samples
  /** How many metres one is along each axis. */
  size: ArrayLike<number>
  position: Told
  normal: Told
}
const reads: Record<string, [bytes: number, read: (from: DataView, at: number) => number]> = {
  float: [4, (from, at) => from.getFloat32(at, true)],
  short: [2, (from, at) => from.getInt16(at, true)],
  byte: [1, (from, at) => from.getInt8(at)],
}
/** How many near and rough samples a shape can have at most. */
export const mostNear = 2 ** 20,
  mostRough = 2 ** 14

/**
 * Finds the samples for the vertices of any piece of a shape. Four words for each:
 *   near 0 | second << 20 | third << 26
 *   near 1 | the same of the rough ones
 *   near 2 | the lower 12 bits of rough 2 << 20
 *   rough 0 | rough 1 << 14 | the rest of rough 2 << 28
 */
export function mixer({ near, rough, size, position, normal }: Shape) {
  if (near.places.length > 3 * mostNear || rough.places.length > 3 * mostRough)
    throw Error('A shape has too many samples')
  const find = finder(near, size)
  const mix = { samples: new Uint32Array(3), second: new Uint8Array(1), third: new Uint8Array(1) }
  // Rough ones are so far apart that a corner may take those of the near sample beside it.
  const many = near.places.length / 3
  const roughly = {
    samples: new Uint32Array(3 * many),
    second: new Uint8Array(many),
    third: new Uint8Array(many),
  }
  const findRough = finder(rough, size)
  for (let i = 0; i < 3 * many; i += 3)
    findRough(near.places.subarray(i, i + 3), near.ways.subarray(i, i + 3), roughly, i / 3)
  const corner = [0, 0, 0],
    way = [0, 0, 0]
  const read = (view: DataView, at: number, { word, type, one }: Told, to: number[]) => {
    const [bytes, get] = reads[type]
    for (let k = 0; k < 3; k++) to[k] = get(view, at + 4 * word + k * bytes) / one
  }
  return (rows: Uint8Array, stride: number) => {
    const view = new DataView(rows.buffer, rows.byteOffset, rows.length)
    const many = rows.length / stride
    const out = new Uint32Array(4 * many)
    for (let v = 0; v < many; v++) {
      read(view, v * stride, position, corner)
      read(view, v * stride, normal, way)
      const long = Math.hypot(way[0], way[1], way[2]) || 1
      for (let k = 0; k < 3; k++) way[k] /= long
      const to = 4 * v
      find(corner, way, mix, 0)
      const i = mix.samples[0]
      out[to] = i | (mix.second[0] << 20) | (mix.third[0] << 26)
      out[to + 1] = mix.samples[1] | (roughly.second[i] << 20) | (roughly.third[i] << 26)
      const c = roughly.samples[3 * i + 2]
      out[to + 2] = mix.samples[2] | ((c & 4095) << 20)
      out[to + 3] = roughly.samples[3 * i] | (roughly.samples[3 * i + 1] << 14) | ((c >>> 12) << 28)
    }
    return out
  }
}
/** The same words read again in a shader: which samples, and how much of each. */
export const mixGLSL = `
  void mixOf(uvec4 words,bool near,out ivec3 samples,out vec3 share){
    uint shares;
    if(near){ samples=ivec3(words.xyz&1048575u);shares=words.x>>20; }
    else{ samples=ivec3(words.w&16383u,(words.w>>14)&16383u,(words.z>>20)|((words.w>>28)<<12));shares=words.y>>20; }
    share.yz=vec2(shares&63u,shares>>6)/63.;
    share.x=1.-share.y-share.z;
  }
`
