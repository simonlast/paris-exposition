// Replay the offline contractions before normal calculation. A bit per
// vertex marks survivors. The other vertices point directly to a survivor
// with a signed little-endian displacement. No chains or new coordinates.
export type Selection = { vertices: number; triangles: number; mask: string; targets: string }
export function selectFaces(
  recipe: Selection,
  coordinates: number,
  pos: Float32Array,
  colour: Float32Array,
  index: Uint16Array | Uint32Array,
) {
  if (recipe.vertices * 3 !== coordinates) throw Error('Stale web selection. Run npm run iron.')
  const mask = atob(recipe.mask),
    data = atob(recipe.targets)
  const map = new Uint32Array(recipe.vertices)
  let used = 0,
    written = 0,
    offset = 0
  for (let i = 0; i < recipe.vertices; i++) {
    if (!(mask.charCodeAt(i >> 3) & (1 << (i & 7)))) continue
    map[i] = used / 3
    for (let j = i * 3; j < i * 3 + 3; j++) {
      pos[used] = pos[j]
      colour[used++] = colour[j]
    }
  }
  for (let i = 0; i < recipe.vertices; i++) {
    if (mask.charCodeAt(i >> 3) & (1 << (i & 7))) continue
    const lo = data.charCodeAt(offset++),
      hi = data.charCodeAt(offset++)
    const target = i + lo + ((hi << 24) >> 16)
    map[i] = map[target]
  }
  for (let j = 0; j < index.length; j += 3) {
    const a = map[index[j]],
      b = map[index[j + 1]],
      c = map[index[j + 2]]
    if (a === b || a === c || b === c) continue
    index[written++] = a
    index[written++] = b
    index[written++] = c
  }
  if (written !== recipe.triangles * 3 || offset !== data.length) throw Error('Invalid web selection')
  return { used, written }
}
