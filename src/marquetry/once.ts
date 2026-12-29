import { MeshoptDecoder } from 'meshoptimizer/decoder'
import { readAlone, type Piece, type Pieces } from './file.ts'
import { inOrder } from './pairs.ts'

// Pieces of one shape that lie together in the file of a place, a third smaller than `alone` (file.ts)
// writes them. Where faces meet at an edge a point has a vertex for each of them, so more than half of
// all points stand there twice or more, and so do directions, colours and places in a picture. Here each
// kind of number lies by itself. What an earlier vertex of the piece had is told by how far back that one
// is, and only the rest is written, as how much more it is than the last. The numbers of all pieces lie
// together, a byte at a time, as the packing that follows looks for what is alike close by.

type Shape = Pick<Pieces, 'count' | 'vertices' | 'stride' | 'grains'>
/** Numbers that belong together: from which byte of a vertex on, how many, and of how many bytes each. */
type Kind = { at: number; many: number; wide: 1 | 2 | 4 }

/** `alone` begins with the length of a list, which is never so long. */
const sign = 0xffffffff

// How the numbers of a kind are told: each as it comes, or by how many different ones or how many
// vertices ago it was there.
const plain = 0,
  different = 1,
  ago = 2
/** Added where they are taken as single bytes and not as pairs. */
const single = 4

function kindsOf({ stride, grains }: Shape) {
  const kinds: Kind[] = []
  for (let at = 0; at < stride;) {
    const grain = grains.find((one) => one.at === at)
    const next = Math.min(stride, ...grains.map((one) => one.at).filter((one) => one > at))
    // Where nothing is told, a point is three numbers of two bytes and a fourth beside them.
    const wide = grain?.real ? 4 : 2
    const bytes = grain ? grain.size * wide : Math.min(at ? 4 : 8, next - at)
    kinds.push({ at, many: bytes / wide, wide })
    at += bytes
  }
  return kinds
}
const singles = ({ at, many, wide }: Kind): Kind => ({ at, many: many * wide, wide: 1 })
const listOf = (rows: Uint8Array, { wide }: Kind) =>
  wide === 4
    ? new Int32Array(rows.buffer, rows.byteOffset, rows.length >> 2)
    : wide === 2
      ? new Int16Array(rows.buffer, rows.byteOffset, rows.length >> 1)
      : new Int8Array(rows.buffer, rows.byteOffset, rows.length)

const sum = (list: ArrayLike<number>) => {
  let all = 0
  for (let i = 0; i < list.length; i++) all += list[i]
  return all
}

/** How many vertices ago, or how many different ones ago, a vertex of `rows` had the same. 0 if none did. */
function backOf(rows: Uint8Array, stride: number, { at, many, wide }: Kind) {
  const n = rows.length / stride,
    bytes = many * wide
  // Which vertex was the first of all that are the same, by a table that is filled in turn.
  let size = 16
  while (size < 2 * n) size *= 2
  const table = new Int32Array(size).fill(-1)
  const nth = new Int32Array(n),
    latest = new Int32Array(n)
  const back = { [different]: new Uint16Array(n), [ago]: new Uint16Array(n) }
  let count = 0
  for (let v = 0; v < n; v++) {
    const from = v * stride + at
    let slot = 0
    for (let b = 0; b < bytes; b++) slot = Math.imul(slot ^ rows[from + b], 16777619)
    slot = (slot ^ (slot >>> 15)) & (size - 1)
    for (; table[slot] >= 0; slot = (slot + 1) & (size - 1)) {
      const other = table[slot] * stride + at
      let b = 0
      while (b < bytes && rows[other + b] === rows[from + b]) b++
      if (b === bytes) break
    }
    const first = table[slot]
    if (first < 0) {
      table[slot] = v
      nth[v] = count++
      latest[v] = v
      continue
    }
    back[different][v] = count - nth[first]
    back[ago][v] = v - latest[first]
    latest[first] = v
  }
  return back
}

/** The numbers of one kind in all pieces, told one way: how far back, and then what is new. */
function tell(pieces: Uint8Array[], stride: number, kind: Kind, back?: Uint16Array[]) {
  const { at, many, wide } = kind
  const all = sum(pieces.map(({ length }) => length)) / stride
  let fresh = all
  if (back) for (const list of back) for (const by of list) if (by) fresh--
  const out = new Uint8Array((back ? 2 * all : 0) + fresh * many * wide)
  let to = 0
  if (back) {
    for (const list of back)
      for (const by of list) {
        out[to] = by
        out[all + to++] = by >> 8
      }
    to += all
  }
  const step = stride / wide,
    begin = at / wide,
    free = 32 - 8 * wide
  for (let m = 0; m < many; m++, to += (wide - 1) * fresh)
    pieces.forEach((rows, i) => {
      const list = listOf(rows, kind),
        by = back?.[i]
      let last = 0
      for (let k = begin + m, v = 0; k < list.length; k += step, v++) {
        if (by?.[v]) continue
        // The least bits that tell it, with the sign last.
        const more = ((list[k] - last) << free) >> free
        const bits = (more << 1) ^ (more >> 31)
        for (let b = 0; b < wide; b++) out[to + b * fresh] = bits >>> (8 * b)
        to++
        last = list[k]
      }
    })
  return out
}
function joined(parts: Uint8Array[]) {
  const all = new Uint8Array(sum(parts.map(({ length }) => length)))
  let at = 0
  for (const part of parts) {
    all.set(part, at)
    at += part.length
  }
  return all
}

/**
 * Writes pieces that lie one behind the other from byte `from` of `body` on, as `alone` wrote them, so that
 * `readTogether` reads the very same. `pack` tells which way is the shortest once packed.
 */
export function together(
  shape: Shape,
  which: ArrayLike<number>,
  body: Uint8Array,
  from: number,
  pack: (bytes: Uint8Array) => Uint8Array,
) {
  const { stride, vertices } = shape
  const view = new DataView(body.buffer, body.byteOffset, body.length)
  const corners: Uint8Array[] = [],
    pieces: Uint8Array[] = []
  const begin = from
  for (let i = 0; i < which.length; i++) {
    const long = [view.getUint32(from, true), view.getUint32(from + 4, true)]
    from += 8
    corners.push(body.subarray(from, (from += long[0])))
    const rows = new Uint8Array(vertices[which[i]] * stride)
    MeshoptDecoder.decodeVertexBuffer(
      rows,
      vertices[which[i]],
      stride,
      body.subarray(from, (from += long[1])),
    )
    pieces.push(rows)
  }
  const ways: number[] = []
  const told = kindsOf(shape).map((kind) => {
    let best: Uint8Array | undefined,
      least = Infinity,
      by = 0
    const back = pieces.map((rows) => backOf(rows, stride, kind))
    for (const wide of kind.wide === 2 ? [0, single] : [0])
      for (const way of [plain, different, ago] as const) {
        const bytes = tell(
          pieces,
          stride,
          wide ? singles(kind) : kind,
          way === plain ? undefined : back.map((one) => one[way]),
        )
        const long = pack(bytes).length
        if (long < least) [best, least, by] = [bytes, long, way + wide]
      }
    ways.push(by)
    return best!
  })
  const head = new Uint8Array(4)
  new DataView(head.buffer).setUint32(0, sign, true)
  const longs = corners.map(({ length }) => length)
  const lengths = [0, 8, 16].map((b) => Uint8Array.from(longs, (x) => x >>> b))
  const out = joined([head, Uint8Array.from(ways), ...lengths, ...corners, ...told])
  // Both as they are read, or it stays as it was.
  const old = readAlone(shape, which, body, begin),
    now = readTogether(shape, which, out, 0)
  const alike = (a: Uint8Array, b: Uint8Array) => a.length === b.length && a.every((x, i) => x === b[i])
  const bytes = (list: Uint16Array) => new Uint8Array(list.buffer, list.byteOffset, list.byteLength)
  const same = old.every(
    ({ rows, corner }, i) => alike(rows, now[i].rows) && alike(bytes(corner), bytes(now[i].corner)),
  )
  return same ? out : body.slice(begin, from)
}

type Fill = (
  rows: Uint8Array,
  at: number,
  stride: number,
  which: Uint32Array | undefined,
  many: number,
  body: Uint8Array,
  from: number,
  apart: number,
) => void
// Writes one number of so many vertices, all or those of `which`. One function for each length, as the
// browser makes quick code only for what always sees the same kind of list. What runs over does so as it
// was written, because only as many bits are kept as the number has.
const fill: Record<1 | 2 | 4, Fill> = {
  1(rows, at, stride, which, many, body, from) {
    let last = 0
    for (let k = 0; k < many; k++) {
      const bits = body[from + k]
      last += (bits >>> 1) ^ -(bits & 1)
      rows[(which ? which[k] : k) * stride + at] = last
    }
  },
  2(rows, at, stride, which, many, body, from, apart) {
    const list = new Int16Array(rows.buffer, 0, rows.length >> 1),
      each = stride / 2,
      begin = at / 2
    let last = 0
    for (let k = 0; k < many; k++) {
      const bits = body[from + k] | (body[from + k + apart] << 8)
      last += (bits >>> 1) ^ -(bits & 1)
      list[(which ? which[k] : k) * each + begin] = last
    }
  },
  4(rows, at, stride, which, many, body, from, apart) {
    const list = new Int32Array(rows.buffer, 0, rows.length >> 2),
      each = stride / 4,
      begin = at / 4
    let last = 0
    for (let k = 0; k < many; k++) {
      const next = from + k
      const bits =
        body[next] |
        (body[next + apart] << 8) |
        (body[next + 2 * apart] << 16) |
        (body[next + 3 * apart] << 24)
      last = (last + ((bits >>> 1) ^ -(bits & 1))) | 0
      list[(which ? which[k] : k) * each + begin] = last
    }
  },
}

/** Reads pieces that lie one behind the other from byte `from` on, whichever way they were written. */
export function readTogether(
  shape: Shape,
  which: ArrayLike<number>,
  body: Uint8Array,
  from = 0,
): Piece[] {
  if (new DataView(body.buffer, body.byteOffset).getUint32(from, true) !== sign)
    return readAlone(shape, which, body, from)
  const { count, vertices, stride, grains } = shape
  const pieces = which.length
  const kinds = kindsOf(shape)
  const ways = body.subarray(from + 4, (from += 4 + kinds.length))
  const lengths = body.subarray(from, (from += 3 * pieces))
  let all = 0,
    most = 0
  const read = Array.from({ length: pieces }, (_, i): Piece => {
    const n = vertices[which[i]],
      corners = count[which[i]]
    all += n
    most = Math.max(most, n)
    const buffer = new ArrayBuffer(16 * Math.ceil((n * stride + 2 * corners) / 16))
    const long = lengths[i] | (lengths[pieces + i] << 8) | (lengths[2 * pieces + i] << 16)
    MeshoptDecoder.decodeIndexBuffer(
      new Uint8Array(buffer, n * stride, 2 * corners),
      corners,
      2,
      body.subarray(from, (from += long)),
    )
    return {
      corner: inOrder(new Uint16Array(buffer, n * stride, corners)),
      rows: new Uint8Array(buffer, 0, n * stride),
    }
  })
  // Where in its piece each different one was first.
  const firsts = new Uint32Array(most),
    back = new Uint16Array(all)
  for (const [k, told] of kinds.entries()) {
    const kind = ways[k] & single ? singles(told) : told
    const { at, many, wide } = kind
    const way = ways[k] & ~single
    let fresh = all,
      done = 0
    if (way !== plain) {
      fresh = 0
      for (let v = 0; v < all; v++)
        if (!(back[v] = body[from + v] | (body[from + all + v] << 8))) fresh++
      from += 2 * all
    }
    let v = 0
    for (const { rows } of read) {
      const n = rows.length / stride
      // What is new first, by the vertices that bring it, and then all that was there before.
      let seen = 0
      if (way !== plain) for (let k = 0; k < n; k++) if (!back[v + k]) firsts[seen++] = k
      const news = way === plain ? n : seen
      for (let m = 0; m < many; m++)
        fill[wide](
          rows,
          at + m * wide,
          stride,
          way === plain ? undefined : firsts,
          news,
          body,
          from + done + m * wide * fresh,
          fresh,
        )
      done += news
      if (way !== plain) {
        seen = 0
        // Four bytes at a time where they lie so.
        const whole = (at | (many * wide)) % 4 === 0
        const list = whole ? new Int32Array(rows.buffer, 0, rows.length >> 2) : rows
        const each = whole ? stride / 4 : stride,
          begin = whole ? at / 4 : at,
          long = whole ? (many * wide) / 4 : many * wide
        for (let k = 0; k < n; k++) {
          const by = back[v + k]
          if (!by) {
            seen++
            continue
          }
          const to = k * each + begin,
            was = (way === ago ? k - by : firsts[seen - by]) * each + begin
          for (let m = 0; m < long; m++) list[to + m] = list[was + m]
        }
      }
      v += n
    }
    from += many * wide * fresh
  }
  for (const { rows } of read) {
    const whole = new Int32Array(rows.buffer, 0, rows.length >> 2),
      reals = new Float32Array(rows.buffer, 0, rows.length >> 2),
      short = new Int16Array(rows.buffer, 0, rows.length >> 1)
    for (const { at, size, step, real } of grains) {
      const wide = real ? 4 : 2
      const to = real ? reals : short,
        now = real ? whole : short
      for (let i = at / wide; i < to.length; i += stride / wide)
        for (let m = i; m < i + size; m++) to[m] = now[m] * step
    }
  }
  return read
}
