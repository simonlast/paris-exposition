// Traced light needs no more of painted forms than their masses. The page draws every form as it is.
import * as T from 'three'

// Loose leaves, petals and tiles below the cell are thinned at random and the
// survivors enlarged to keep the covered area. Moulded surfaces are clustered
// on a grid. Single flat faces wider than the cell stay whole.
//
// A rod or a slat thinner than the grid would collapse to a line and leave a hole,
// and a thin shell would turn some of its faces round. Both are still visible, as
// a row of slats is far larger than one of them. So a surface that loses more than
// a sixth of its area takes a finer grid, and stays as it is when none will do.
export function simplify(g: T.BufferGeometry, cell: number, scale: T.Vector3) {
  const p = g.attributes.position.array as Float32Array,
    { normal, color } = g.attributes,
    index = g.index!.array
  const count = p.length / 3
  const parent = new Uint32Array(count).map((_, i) => i)
  const find = (i: number) => {
    while (parent[i] !== i) i = parent[i] = parent[parent[i]]
    return i
  }
  for (let i = 0; i < index.length; i += 3) {
    const a = find(index[i])
    parent[find(index[i + 1])] = a
    parent[find(index[i + 2])] = a
  }
  const s = [scale.x, scale.y, scale.z]
  // Bounds and triangle count of each island.
  const island = new Int32Array(count).fill(-1)
  const lo: number[] = [],
    hi: number[] = [],
    size: number[] = []
  let islands = 0
  for (let i = 0; i < count; i++) {
    const r = find(i)
    if (island[r] < 0) {
      island[r] = islands++
      lo.push(Infinity, Infinity, Infinity)
      hi.push(-Infinity, -Infinity, -Infinity)
      size.push(0)
    }
    const k = (island[i] = island[r]) * 3
    for (let a = 0; a < 3; a++) {
      const v = p[i * 3 + a] * s[a]
      lo[k + a] = Math.min(lo[k + a], v)
      hi[k + a] = Math.max(hi[k + a], v)
    }
  }
  for (let i = 0; i < index.length; i += 3) size[island[index[i]]]++
  const grow = new Float32Array(islands),
    step = new Float32Array(islands)
  for (let k = 0; k < islands; k++) {
    const e = [0, 1, 2].map((a) => hi[k * 3 + a] - lo[k * 3 + a]).sort((a, b) => b - a)
    if (e[0] < cell * 2.4 && size[k] <= 12) {
      const keep = Math.max(0.045, Math.min(1, (e[0] / (cell * 2.4)) ** 1.5))
      const roll = ((k * 2654435761) >>> 0) / 4294967296
      grow[k] = roll < keep ? Math.min(3.6, Math.sqrt(1 / keep)) : 0
    } else {
      grow[k] = 1
      if (size[k] > 12) step[k] = Math.min(cell, Math.max(e[1], e[0] * 0.2) / 3)
    }
  }
  // Island and grid cell in one integer. Every form is under 4096 cells across.
  // A grid with points at both ends of the island keeps two sides of a thin rod.
  const cellOf = (i: number, h: number, ends: boolean) => {
    const k = island[i]
    const at = (a: number) => {
      const from = lo[k * 3 + a],
        along = p[i * 3 + a] * s[a] - from
      if (!ends) return Math.floor(along / h)
      const wide = hi[k * 3 + a] - from
      return wide ? Math.round((along / wide) * Math.max(1, Math.round(wide / h))) : 0
    }
    return ((k * 4096 + at(0)) * 4096 + at(1)) * 4096 + at(2)
  }
  const own: number[][] = Array.from({ length: islands }, () => [])
  for (let i = 0; i < index.length; i += 3) if (step[island[index[i]]]) own[island[index[i]]].push(i)
  const across = (a: number, b: number, d: number, to: number[]) => {
    const u = [0, 1, 2].map((k) => (p[b * 3 + k] - p[a * 3 + k]) * s[k])
    const v = [0, 1, 2].map((k) => (p[d * 3 + k] - p[a * 3 + k]) * s[k])
    for (let k = 0; k < 3; k++) to[k] = u[(k + 1) % 3] * v[(k + 2) % 3] - u[(k + 2) % 3] * v[(k + 1) % 3]
    return Math.hypot(to[0], to[1], to[2])
  }
  const was = [0, 0, 0],
    is = [0, 0, 0]
  // The share of an island's area that still faces its own way on a grid of h.
  const left = (list: number[], h: number, ends: boolean) => {
    const first = new Map<number, number>()
    const stand = (i: number) => {
      const key = cellOf(i, h, ends),
        old = first.get(key)
      if (old === undefined) first.set(key, i)
      return old ?? i
    }
    let before = 0,
      after = 0
    for (const i of list) {
      const area = across(index[i], index[i + 1], index[i + 2], was)
      before += area
      const a = stand(index[i]),
        b = stand(index[i + 1]),
        d = stand(index[i + 2])
      if (!area || a === b || b === d || a === d) continue
      across(a, b, d, is)
      after += (was[0] * is[0] + was[1] * is[1] + was[2] * is[2]) / area
    }
    return before ? after / before : 1
  }
  const both = new Uint8Array(islands)
  for (let k = 0; k < islands; k++)
    for (let tries = 1; step[k] && left(own[k], step[k], !!both[k]) < 5 / 6; tries++) {
      if ((both[k] ^= 1)) continue
      step[k] = tries < 8 ? step[k] / 2 : 0
    }
  const to = new Int32Array(count).fill(-1)
  const seen = new Map<number, number>()
  const P: number[] = [],
    N: number[] = [],
    C: number[] = [],
    S: number[] = [],
    seams = g.getAttribute('seams')
  const vertex = (i: number) => {
    if (to[i] >= 0) return to[i]
    const k = island[i]
    if (step[k]) {
      const key = cellOf(i, step[k], !!both[k])
      const old = seen.get(key)
      if (old !== undefined) return (to[i] = old)
      seen.set(key, P.length / 3)
    }
    for (let a = 0; a < 3; a++) {
      const mid = (lo[k * 3 + a] + hi[k * 3 + a]) / 2 / (s[a] || 1)
      P.push(mid + (p[i * 3 + a] - mid) * grow[k])
    }
    // Read as numbers, as some shapes keep them packed and some do not.
    N.push(...[normal.getX(i), normal.getY(i), normal.getZ(i)].map((v) => Math.round(127 * v)), 0)
    C.push(...[color.getX(i), color.getY(i), color.getZ(i)].map((v) => Math.round(255 * v)), 255)
    if (seams) S.push(seams.getX(i), seams.getY(i), seams.getZ(i), seams.getW(i))
    return (to[i] = P.length / 3 - 1)
  }
  const tris: number[] = []
  for (let i = 0; i < index.length; i += 3) {
    if (!grow[island[index[i]]]) continue
    const a = vertex(index[i]),
      b = vertex(index[i + 1]),
      d = vertex(index[i + 2])
    if (a !== b && b !== d && a !== d) tris.push(a, b, d)
  }
  // Skip a tier that saves little.
  if (!tris.length || tris.length >= index.length * 0.75) return
  const out = new T.BufferGeometry()
  out.setAttribute('position', new T.Float32BufferAttribute(P, 3))
  out.setAttribute('normal', new T.BufferAttribute(new Int8Array(N), 4, true))
  out.setAttribute('color', new T.BufferAttribute(new Uint8Array(C), 4, true))
  if (seams) out.setAttribute('seams', new T.Float32BufferAttribute(S, 4))
  out.setIndex(tris)
  out.name = g.name
  return out
}

// The largest feature that each step drops, in metres.
const cells = [0.04, 0.1]
const known = new WeakMap<T.BufferGeometry, T.BufferGeometry>()
/** The shape of a mesh for traced light: simpler where it is a painted form that stands in many copies. */
export function massesOf(mesh: T.Mesh) {
  const { geometry } = mesh,
    { color, uv } = geometry.attributes
  if (!(mesh instanceof T.InstancedMesh) || !color || uv || !geometry.index) return geometry
  const found = known.get(geometry)
  if (found) return found
  const size = new T.Vector3(),
    one = new T.Vector3(),
    m = new T.Matrix4()
  for (let i = 0; i < mesh.count; i++) {
    mesh.getMatrixAt(i, m)
    size.max(one.setFromMatrixScale(m))
  }
  const masses = cells.reduce((g, cell) => simplify(g, cell, size) ?? g, geometry)
  known.set(geometry, masses)
  return masses
}
