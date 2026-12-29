// Numbers of a picture or a buffer in fewer bytes, for the entrance that is made ready when the
// site is built. Each is guessed from its neighbours and only what is off is kept, and the
// bytes of equal weight lie together, as the upper ones are nearly all nought. What comes out
// still has to be packed, by gzip. Every byte comes back as it was.

/** How a run of bytes was written: bytes a number, numbers side by side, numbers a row, and by what each is guessed. */
export type Written = {
  size: 1 | 2 | 4
  across: number
  wide: number
  /** 'corner' as in a picture (LOCO-I), 'above' by the row before. */
  by: 'corner' | 'above' | 'none'
  /** How many bytes of a list of all numbers that there are come first. Then each is told by its place in it. */
  list?: number
}
type Numbers = Uint8Array<ArrayBuffer> | Uint16Array<ArrayBuffer> | Uint32Array<ArrayBuffer>
const kinds = { 1: Uint8Array, 2: Uint16Array, 4: Uint32Array }
const numbersIn = (bytes: Uint8Array, size: 1 | 2 | 4): Numbers =>
  bytes.byteOffset % size
    ? new kinds[size](bytes.slice().buffer as ArrayBuffer)
    : new kinds[size](bytes.buffer as ArrayBuffer, bytes.byteOffset, bytes.byteLength / size)

/** What neighbours let one expect: the one before, the one above, and the one above that before. */
const guess = (left: number, above: number, corner: number) => {
  const most = left > above ? left : above,
    least = left > above ? above : left
  return corner >= most ? least : corner <= least ? most : left + above - corner
}

function eachGuess(n: Numbers, { across, wide, by }: Written, i: number) {
  const row = wide * across
  if (by === 'above') return i >= row ? n[i - row] : 0
  if (by === 'none') return 0
  const x = i % row
  const above = i >= row ? n[i - row] : -1
  if (x < across) return above < 0 ? 0 : above
  const left = n[i - across]
  return above < 0 ? left : guess(left, above, n[i - row - across])
}

export function write(bytes: Uint8Array, how: Written): Uint8Array<ArrayBuffer> {
  let { size } = how,
    n = numbersIn(bytes, size),
    head = new Uint8Array()
  if (how.list) {
    const all = [...new Set(n as Iterable<number>)].sort((a, b) => a - b)
    const place = new Map(all.map((v, i) => [v, i]))
    head = new Uint8Array(new kinds[size](all).buffer)
    n = Uint8Array.from(n as ArrayLike<number>, (v) => place.get(v)!)
    size = 1
  }
  const many = n.length,
    out = new Uint8Array(head.length + many * size),
    bits = 32 - 8 * size
  out.set(head)
  for (let i = 0; i < many; i++) {
    const off = ((n[i] - eachGuess(n, how, i)) << bits) >> bits
    // 0, 1, 2, 3 for 0, -1, 1, -2.
    const sign = (off << 1) ^ (off >> 31)
    for (let k = 0; k < size; k++) out[head.length + k * many + i] = sign >>> (8 * k)
  }
  return out
}

export function read(packed: Uint8Array, how: Written): Uint8Array<ArrayBuffer> {
  const { across, wide, by, list = 0 } = how,
    size = list ? 1 : how.size
  const many = (packed.length - list) / size,
    n: Numbers = new kinds[size](many),
    row = wide * across
  const b = packed.subarray(list)
  for (let i = 0; i < many; i++) {
    let sign = b[i]
    if (size > 1) sign |= b[many + i] << 8
    if (size > 2) sign |= (b[2 * many + i] << 16) | (b[3 * many + i] << 24)
    n[i] = (sign >>> 1) ^ -(sign & 1)
  }
  if (by === 'above') for (let i = row; i < many; i++) n[i] += n[i - row]
  else if (by === 'corner') {
    for (let i = across; i < Math.min(row, many); i++) n[i] += n[i - across]
    for (let from = row; from < many; from += row) {
      for (let i = from; i < from + across; i++) n[i] += n[i - row]
      for (let i = from + across; i < from + row; i++)
        n[i] += guess(n[i - across], n[i - row], n[i - row - across])
    }
  }
  if (!list) return new Uint8Array(n.buffer)
  const all = numbersIn(packed.slice(0, list), how.size)
  const whole = new kinds[how.size](many)
  for (let i = 0; i < many; i++) whole[i] = all[n[i]]
  return new Uint8Array(whole.buffer)
}
