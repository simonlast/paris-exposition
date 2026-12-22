import * as T from 'three'

// Share vertices that agree in every attribute. The triangles, their order
// and every value the shader reads stay as they were.
export function weld(g: T.BufferGeometry) {
  if (g.index) throw Error('Already indexed')
  const attributes = Object.entries(g.attributes) as [string, T.BufferAttribute][]
  const count = g.attributes.position.count
  const streams = attributes.map(([, a]) => {
    const bytes = a.itemSize * a.array.BYTES_PER_ELEMENT
    if (bytes % 4) throw Error('Expected whole words per vertex')
    return {
      step: bytes / 4,
      words: new Uint32Array(a.array.buffer, a.array.byteOffset, (bytes / 4) * count),
    }
  })
  let slots = 1
  while (slots < count * 2) slots *= 2
  const table = new Int32Array(slots).fill(-1)
  const kept = new Uint32Array(count),
    index = new Uint32Array(count)
  let unique = 0
  const same = (a: number, b: number) => {
    for (const { step, words } of streams)
      for (let k = 0; k < step; k++) if (words[a * step + k] !== words[b * step + k]) return false
    return true
  }
  for (let i = 0; i < count; i++) {
    let h = 0
    for (const { step, words } of streams)
      for (let k = 0; k < step; k++) {
        h = Math.imul(h ^ words[i * step + k], 0x9e3779b1)
        h ^= h >>> 15
      }
    let slot = h & (slots - 1)
    while (table[slot] >= 0 && !same(kept[table[slot]], i)) slot = (slot + 1) & (slots - 1)
    if (table[slot] < 0) {
      kept[unique] = i
      table[slot] = unique++
    }
    index[i] = table[slot]
  }
  for (const [key, a] of attributes) {
    const n = a.itemSize
    const array = new (a.array.constructor as new (length: number) => T.TypedArray)(unique * n)
    for (let j = 0; j < unique; j++)
      for (let k = 0; k < n; k++) array[j * n + k] = a.array[kept[j] * n + k]
    g.setAttribute(key, new T.BufferAttribute(array, n, a.normalized))
  }
  g.setIndex(new T.BufferAttribute(unique > 65535 ? index : new Uint16Array(index), 1))
  return g
}
