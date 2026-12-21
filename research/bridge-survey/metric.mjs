import { BufferAttribute, BufferGeometry, Matrix4 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { writeFileSync } from 'node:fs'
export function pack(
  v,
  normal,
  primary,
  secondary,
  tag,
  path,
  debugParts,
  scale = 5.25,
  anchor = (i) => v[i * 3 + 1] === 0,
  order,
) {
  if (
    v.some((x) => !Number.isFinite(x) || Math.abs(x) > scale) ||
    normal.some((x) => !Number.isFinite(x))
  )
    throw Error('invalid sculpture geometry')
  const n = v.length / 3
  const I = new Matrix4()
  // Cull only small detached fragments introduced by simplification, if any.
  function components(tri) {
    const ids = Int32Array.from({ length: n }, (_, i) => i)
    function find(i) {
      while (i !== ids[i]) {
        ids[i] = ids[ids[i]]
        i = ids[i]
      }
      return i
    }
    for (let i = 0; i < tri.length; i += 3) {
      const a = find(tri[i])
      ids[find(tri[i + 1])] = a
      ids[find(tri[i + 2])] = a
    }
    const comp = new Map()
    for (const i of tri) {
      const p = find(i)
      if (!comp.has(p)) comp.set(p, [])
      comp.get(p).push(i)
    }
    const parts = []
    for (const [id, list] of comp) {
      let g = new BufferGeometry()
      g.setAttribute('position', new BufferAttribute(v, 3))
      g.setIndex(new BufferAttribute(Uint32Array.from(list), 1))
      const tree = new MeshBVH(g)
      g.boundsTree = tree
      const bb = g.boundingBox
      parts.push({ id, tree, g, bb, list })
    }
    const live = new Set(parts.filter((p) => p.list.some(anchor)))
    let changed = true
    while (changed) {
      changed = false
      for (const p of parts)
        if (!live.has(p)) {
          for (const q of live)
            if (p.bb.intersectsBox(q.bb) && p.tree.intersectsGeometry(q.g, I)) {
              live.add(p)
              changed = true
              break
            }
        }
    }
    const hidden = parts.filter((p) => !live.has(p))
    console.log(
      'surface components',
      live.size,
      parts.length,
      hidden.map((p) => [p.list[0], p.list.length / 3]).slice(0, 12),
    )
    if (debugParts)
      for (const q of hidden) {
        const id = q.list[0]
        console.log(
          'detached',
          Object.keys(debugParts).find((k) => debugParts[k].some(([a, b]) => a <= id && id < a + b)),
          q.list.length / 3,
          Array.from(v.slice(3 * id, 3 * id + 3)).map((x) => x.toFixed(2)),
        )
      }
    let omit = new Set(hidden.map((p) => p.id))
    return tri.filter((i) => !omit.has(find(i)))
  }
  // A collapse can leave a face exactly on top of its reversed mate. Erase both.
  function prune(tri) {
    const seen = new Map()
    for (let j = 0; j < tri.length; j += 3) {
      const [a, b, c] = tri.subarray(j, j + 3)
      const key = Array.from([a, b, c])
        .sort((a, b) => a - b)
        .join()
      const sign = +(a < b) + +(b < c) + +(c < a)
      if (seen.has(key)) {
        if (seen.get(key).sign === sign) throw Error('duplicate, same orientation')
        seen.delete(key)
      } else seen.set(key, { j, sign })
    }
    const t = new Uint32Array(seen.size * 3)
    let k = 0
    for (const { j } of seen.values()) {
      t.set(tri.subarray(j, j + 3), k)
      k += 3
    }
    return components(t)
  }
  // Recheck actual intersections on quantized coordinates, including the terminal leaves.
  for (let i = 0; i < v.length; i++) v[i] = (Math.round((32767 * v[i]) / scale) * scale) / 32767
  const close = prune(primary),
    wide = prune(secondary)
  console.log(
    'parts',
    [close, wide].map((x) => x.length / 3),
  )
  const list = [...new Set([...close, ...wide])]
  if (order) list.sort(order)
  if (list.length > 30000) throw Error('near mesh budget')
  while ((list.length * 9 + 2 * (close.length + wide.length)) % 4) list.push(list.at(-1))
  const pos = new Float32Array(list.length * 3),
    norm = new Float32Array(pos.length),
    indexMap = new Uint16Array(n)
  for (const [j, i] of list.entries()) {
    indexMap[i] = j
    for (let d = 0; d < 3; d++) {
      pos[j * 3 + d] = v[i * 3 + d]
      norm[j * 3 + d] = normal[i * 3 + d]
    }
  }
  const remap = (t) => Uint16Array.from(t, (i) => indexMap[i])
  const near = remap(close),
    far = remap(wide)
  const packed = Int16Array.from(pos, (a) => Math.round((a * 32767) / scale))
  const bytes = Buffer.concat(
    [
      new Uint32Array([tag, list.length, near.length, far.length]),
      packed,
      Int8Array.from(norm, (a) => Math.round(a * 127)),
      near,
      far,
    ].map((a) => Buffer.from(a.buffer)),
  )
  writeFileSync(path, bytes)
  console.log(list.length, near.length / 3, far.length / 3, bytes.length)
  return [near.length / 3, far.length / 3]
}
