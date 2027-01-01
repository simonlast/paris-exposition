import { headSize, startOf } from './file.ts'

// The heads of all shapes (file.ts) come before the first picture. They tell where every piece
// is, how large and how far off. Nobody needs that to the last bit: a ball that is a hundredth
// larger still holds its piece. So they are rounded once, when the files are written, and each
// kind of number lies by itself, a byte at a time. That packs into less than half.

type Words = Uint32Array<ArrayBuffer>
const bits = new Uint32Array(1)
const real = new Float32Array(bits.buffer)
/** The next larger number of those that need only half a word. What has a minus keeps it (`lines` in cut.ts). */
const up = (v: number): number => {
  if (v < 0) return -up(-v)
  real[0] = v
  if (real[0] < v) bits[0]++
  bits[0] = Math.ceil(bits[0] / 65536) * 65536
  return real[0]
}
// Where a head keeps what, in words.
function plan(head: Words) {
  const { many, steps, from } = startOf(head)
  const at = from,
    begin = at + many + 1,
    count = begin + steps + 1,
    vertices = count + many,
    step = vertices + many,
    ball = step + many
  return { many, steps, from, at, begin, count, vertices, step, ball, over: ball + 4 * many }
}
// How fine places are told: a power of two, so that every one of them is a true number.
function unitOf(list: Float32Array, from: number, to: number, wide: number) {
  let far = 0,
    size = 0
  for (let k = 0; k < 3; k++) {
    let lo = Infinity,
      hi = -Infinity
    for (let i = from + k; i < to; i += wide) {
      lo = Math.min(lo, list[i])
      hi = Math.max(hi, list[i])
    }
    if (hi < lo) continue
    size = Math.max(size, hi - lo)
    far = Math.max(far, Math.abs(lo), Math.abs(hi))
  }
  return 2 ** Math.max(-60, Math.ceil(Math.log2(size)) - 14, Math.ceil(Math.log2(far)) - 23)
}

/**
 * A head whose balls and errors take fewer bits. Every ball still holds what it held, and no
 * simpler step says that it is better than what it stands for. Rounding again changes nothing.
 */
export function rounded(given: Words): Words {
  const head = given.slice()
  const real = new Float32Array(head.buffer)
  const { steps, begin, step, ball, over } = plan(head)
  const tidy = (from: number, to: number, wide: number) => {
    let unit = unitOf(real, from, to, wide)
    // Rounding can take the outermost a little further out, where the next unit begins.
    // The nought is for -0, which has no place among whole numbers.
    const turned = new Float32Array(to - from)
    for (;;) {
      for (let i = from; i < to; i++) turned[i - from] = Math.round(real[i] / unit) * unit + 0
      const next = unitOf(turned, 0, turned.length, wide)
      if (next <= unit) break
      unit = next
    }
    for (let i = from; i < to; i += wide) {
      let off = 0
      for (let k = i; k < i + 3; k++) {
        const v = turned[k - from]
        off += (v - real[k]) ** 2
        real[k] = v
      }
      for (let k = i + 3; k < i + wide; k++) real[k] = up(real[k] + (k === i + 3 ? Math.sqrt(off) : 0))
    }
  }
  tidy(ball, over, 4)
  tidy(over, head.length, 5)
  // The finer steps come last.
  for (let s = steps - 1; s >= 0; s--) {
    const a = over + 5 * s
    for (let i = head[begin + s]; i < head[begin + s + 1]; i++) {
      if (!head[step + i]) continue
      const b = over + 5 * (head[step + i] - 1)
      const away = Math.hypot(real[a] - real[b], real[a + 1] - real[b + 1], real[a + 2] - real[b + 2])
      if (real[a + 3] < away + real[b + 3]) real[a + 3] = up(away + real[b + 3])
      const least = Math.abs(real[b + 4])
      if (Math.abs(real[a + 4]) < least) real[a + 4] = real[a + 4] < 0 ? -least : least
    }
  }
  return head
}

// The kinds of numbers in a head, and how far one lies behind the last. `half` needs only the
// upper half of a word. `grows` and `place` are told as how much more they are than the last.
type Row = { kind: 'plain' | 'half' | 'grows' | 'place'; from: number; to: number; wide: number }
function rowsOf(head: Words): Row[] {
  const { at, begin, count, vertices, step, ball, over } = plan(head)
  const row = (kind: Row['kind'], from: number, to: number, wide = 1) => ({ kind, from, to, wide })
  const balls = (from: number, to: number, wide: number) =>
    Array.from({ length: wide }, (_, k) => row(k < 3 ? 'place' : 'half', from + k, to, wide))
  return [
    row('grows', at, begin),
    row('grows', begin, count),
    row('plain', count, vertices),
    row('plain', vertices, step),
    row('grows', step, ball),
    ...balls(ball, over, 4),
    ...balls(over, head.length, 5),
  ]
}
const rows = 14
// Small numbers of either sign as small numbers without one.
const fold = (n: number) => (n < 0 ? -2 * n - 1 : 2 * n)
const unfold = (n: number) => (n % 2 ? -(n + 1) / 2 : n / 2)
const words = (bytes: Uint8Array, at: number, many: number) =>
  new Uint32Array(bytes.slice(at, at + 4 * many).buffer)

/** Heads that are `rounded`, one behind the other, ready to be zipped. */
export function packHeads(heads: Words[]): Uint8Array<ArrayBuffer> {
  const plans = heads.map(rowsOf)
  const reals = heads.map((head) => new Float32Array(head.buffer, head.byteOffset, head.length))
  const start = [heads.length, 0],
    units: number[][] = []
  heads.forEach((head, h) => {
    const { from, ball, over } = plan(head)
    units[h] = [unitOf(reals[h], ball, over, 4), unitOf(reals[h], over, head.length, 5)]
    start.push(...units[h].map((unit) => Math.log2(unit) + 128), ...head.subarray(0, from))
  })
  start[1] = start.length
  const out = [new Uint8Array(Uint32Array.from(start).buffer)]
  for (let r = 0; r < rows; r++) {
    const list = new Uint32Array(
      plans.reduce((n, p) => n + Math.ceil((p[r].to - p[r].from) / p[r].wide), 0),
    )
    let n = 0
    heads.forEach((head, h) => {
      const { kind, from, to, wide } = plans[h][r],
        unit = units[h][+(r > 8)]
      let last = 0
      for (let i = from; i < to; i += wide) {
        if (kind === 'plain') list[n++] = head[i]
        else if (kind === 'half') list[n++] = head[i] >>> 16
        else {
          const now = kind === 'grows' ? head[i] : reals[h][i] / unit
          list[n++] = fold(now - last)
          last = now
        }
      }
    })
    // First the lowest byte of each number, then the next ones as far as any number needs them.
    let most = 0
    for (const v of list) if (v > most) most = v
    const deep = Math.ceil((32 - Math.clz32(most)) / 8)
    const packed = new Uint8Array(1 + deep * list.length)
    packed[0] = deep
    for (let d = 0, to = 1; d < deep; d++)
      for (let i = 0; i < list.length; i++) packed[to++] = list[i] >>> (8 * d)
    out.push(packed)
  }
  const all = new Uint8Array(out.reduce((sum, { length }) => sum + length, 0))
  let to = 0
  for (const one of out) {
    all.set(one, to)
    to += one.length
  }
  return all
}

/** The heads again, one behind the other as they were. */
export function unpackHeads(bytes: Uint8Array): Words {
  const [many, long] = words(bytes, 0, 2)
  const start = words(bytes, 0, long)
  const heads: { at: number; plan: Row[]; units: number[] }[] = []
  let size = 0
  for (let from = 2, h = 0; h < many; h++) {
    const own = start.subarray(from + 2)
    heads.push({
      at: size,
      plan: [],
      units: [...start.subarray(from, from + 2)].map((v) => 2 ** (v - 128)),
    })
    size += headSize(own)
    from += 2 + startOf(own).from
  }
  const all = new Uint32Array(size)
  const real = new Float32Array(all.buffer)
  for (let from = 2, h = 0; h < many; h++) {
    const own = start.subarray(from + 2)
    const { from: words } = startOf(own)
    all.set(own.subarray(0, words), heads[h].at)
    heads[h].plan = rowsOf(all.subarray(heads[h].at, heads[h].at + headSize(own)))
    from += 2 + words
  }
  let at = 4 * long
  for (let r = 0; r < rows; r++) {
    const deep = bytes[at++]
    let count = 0
    for (const { plan } of heads) count += Math.ceil((plan[r].to - plan[r].from) / plan[r].wide)
    const list = new Uint32Array(count)
    for (let d = 0; d < deep; d++) for (let i = 0; i < count; i++) list[i] |= bytes[at++] << (8 * d)
    let n = 0
    for (const { at: base, plan, units } of heads) {
      const { kind, from, to, wide } = plan[r],
        unit = units[+(r > 8)]
      let last = 0
      for (let i = base + from; i < base + to; i += wide) {
        const v = list[n++]
        if (kind === 'plain') all[i] = v
        else if (kind === 'half') all[i] = v << 16
        else {
          last += unfold(v)
          if (kind === 'grows') all[i] = last
          else real[i] = last * unit
        }
      }
    }
  }
  return all
}
