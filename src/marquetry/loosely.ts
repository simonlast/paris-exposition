/**
 * The corners of a part whose triangles hardly share an edge, such as a leaf of two slivers. Laid two by two
 * (pairs.ts) every second triangle there is one without any size. Here they follow each other, and only an odd one
 * gets such a partner, so that the next part begins a new two. Only for a shape that says `loose` in its geometry's
 * `userData`: drawn in the order of pairs, every second triangle would be wrong.
 */
export function loosely(corner: Uint16Array): Uint16Array<ArrayBuffer> {
  const last = corner[corner.length - 1]
  return Uint16Array.from((corner.length / 3) % 2 ? [...corner, last, last, last] : corner)
}
