// What stands at a place, among hundreds of thousands. Numbers are kept by the shape they belong to and
// the place where they stand, and found again from 2 cm away.

const near = 0.02,
  side = 0.05
const hash = (shape: number, x: number, y: number, z: number) => {
  let h = Math.imul(shape ^ 0x9e3779b9, 0x85ebca6b)
  for (const v of [x, y, z]) {
    h = Math.imul(h ^ v, 0x85ebca6b)
    h ^= h >>> 13
  }
  return h >>> 0
}

export function placesFound(room = 1024) {
  let many = 0
  let at = new Float64Array(3 * room),
    about = new Int32Array(2 * room),
    next = new Int32Array(room)
  // For each cell the last one that came there, and one more, as nought stands for none.
  let heads = new Int32Array(2 ** Math.ceil(Math.log2(2 * room)))
  const cell = (v: number) => Math.floor(v / side)
  function hang(i: number) {
    const [x, y, z] = [at[3 * i], at[3 * i + 1], at[3 * i + 2]].map(cell)
    const h = hash(about[2 * i], x, y, z) & (heads.length - 1)
    next[i] = heads[h]
    heads[h] = i + 1
  }
  function grow() {
    const wider = <A extends Float64Array | Int32Array>(to: A, from: A) => (to.set(from), to)
    at = wider(new Float64Array(2 * at.length), at)
    about = wider(new Int32Array(2 * about.length), about)
    next = new Int32Array(2 * next.length)
    heads = new Int32Array(2 * heads.length)
    for (let i = 0; i < many; i++) hang(i)
  }
  return {
    add(shape: number, x: number, y: number, z: number, value: number) {
      if (many === next.length) grow()
      at.set([x, y, z], 3 * many)
      about.set([shape, value], 2 * many)
      hang(many++)
    },
    /** The number that was kept nearest to a place, or -1. Of several as near the last one. */
    find(shape: number, x: number, y: number, z: number) {
      let best = -1,
        least = near
      for (let a = cell(x - near); a <= cell(x + near); a++)
        for (let b = cell(y - near); b <= cell(y + near); b++)
          for (let c = cell(z - near); c <= cell(z + near); c++)
            for (let i = heads[hash(shape, a, b, c) & (heads.length - 1)]; i; i = next[i - 1]) {
              const k = i - 1
              if (about[2 * k] !== shape) continue
              const far = Math.hypot(at[3 * k] - x, at[3 * k + 1] - y, at[3 * k + 2] - z)
              if (far < least) [best, least] = [about[2 * k + 1], far]
            }
      return best
    },
  }
}
