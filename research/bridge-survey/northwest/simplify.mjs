import { MeshoptSimplifier as S } from 'three/addons/libs/meshopt_simplifier.module.js'
import { BufferGeometry, BufferAttribute } from 'three'
import { readFileSync, writeFileSync } from 'node:fs'
import { MeshBVH } from 'three-mesh-bvh'
import { Matrix4 } from 'three'
// Called in a temporary directory by tools/gilding.mjs.
const input = 'master'
const raw = readFileSync(input + '.bin'),
  buf = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)
const [nv, m] = new Uint32Array(buf, 0, 2)
const parts = JSON.parse(readFileSync(input + '.json'))
const extra = readFileSync('wings.bin'),
  fan = extra.buffer.slice(extra.byteOffset, extra.byteOffset + extra.byteLength)
const [nw, mw] = new Uint32Array(fan, 0, 2)
const body = new Float32Array(buf, 8, nv * 3),
  f = new Uint32Array(buf, 8 + nv * 12, m * 3)
const n = nv + nw
const v = new Float32Array(3 * n)
v.set(body)
v.set(new Float32Array(fan, 8, nw * 3), nv * 3)
const tail = new Uint32Array(fan, 8 + nw * 12, mw * 3).map((i) => i + nv)
const all = new Uint32Array((m + mw) * 3)
all.set(f)
all.set(tail, f.length)
const g = new BufferGeometry()
g.setAttribute('position', new BufferAttribute(v, 3))
g.setIndex(new BufferAttribute(all, 1))
g.computeVertexNormals()
const normal = g.attributes.normal.array
await S.ready
const locks = Uint8Array.from({ length: n }, (_, i) => +(v[3 * i + 1] === 0))
const keep = (part, subset) => {
  for (const [start, l] of part)
    for (let i = start; i < start + l; i++) if (!subset || subset.has(i)) locks[i] = 1
}
keep([...parts.spray, ...parts.sprig, ...parts.leaf, ...parts.base])
const [primary] = S.simplifyWithAttributes(
  f,
  v,
  3,
  normal,
  3,
  [0.018, 0.018, 0.018],
  locks,
  48000 * 3,
  0.09,
)
const coarse = new Uint8Array(n)
for (const [type, ar] of Object.entries(parts)) {
  if (
    ![
      'horse',
      'hoof',
      'ear',
      'mane',
      'tail',
      'primary high',
      'primary low',
      'figure',
      'spray',
      'sprig',
      'base',
      'rock',
      'foot',
      'brace',
      'drapery',
      'cap',
      'jaw',
      'wreath',
      'wreath leaf',
      'forelock',
      'leaf',
      'rein',
      'sash',
      'sleeve',
      'finger',
      'drape',
    ].includes(type)
  )
    continue
  for (const [start, l] of ar) coarse.fill(1, start, start + l)
}
const broad = primary.filter((i) => coarse[i])
locks.fill(0)
const active = new Set(broad)
for (const i of active) if (v[3 * i] > 1.92 && v[3 * i + 1] > 3.05 && v[3 * i + 1] < 3.4) locks[i] = 1
keep(
  [
    ...parts.base,
    ...parts.spray,
    ...parts.rein,
    parts.brace[0],
    parts.sash[1],
    ...parts.sprig,
    parts.mane[0],
    parts.forelock[0],
  ],
  active,
)
for (const [start, l] of [...parts.sprig, ...parts.leaf, ...parts['wreath leaf']]) {
  for (const j of [0, 2, 4, 6, 8, 11, 14, l - 1, l - 2, l - 5])
    if (active.has(start + j)) locks[start + j] = 1
}
const [rough] = S.simplifyWithAttributes(
  broad,
  v,
  3,
  normal,
  3,
  [0.005, 0.005, 0.005],
  locks,
  9980 * 3 - tail.length,
  0.1,
)
const secondary = new Uint32Array(rough.length + tail.length)
secondary.set(rough)
secondary.set(tail, rough.length)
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
  const live = new Set(parts.filter((p) => p.list.some((i) => v[i * 3 + 1] === 0)))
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
for (let i = 0; i < v.length; i++) v[i] = (Math.round((32767 * v[i]) / 5.25) * 5.25) / 32767
const close = prune(primary),
  wide = prune(secondary)
if (
  close.length < 47000 * 3 ||
  close.length > 48000 * 3 ||
  wide.length < 9500 * 3 ||
  wide.length > 10000 * 3
)
  throw Error('Unexpected simplification or detached surfaces')

console.log(
  'parts',
  [close, wide].map((x) => x.length / 3),
)
const list = [...new Set([...close, ...wide])]
if (list.length > 30000) throw Error('near mesh budget')
if (list.length % 2) list.push(list.at(-1))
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
const packed = Int16Array.from(pos, (a) => Math.round((a * 32767) / 5.25))
const bytes = Buffer.concat(
  [
    new Uint32Array([0x3147574e, list.length, near.length, far.length]),
    packed,
    Int8Array.from(norm, (a) => Math.round(a * 127)),
    near,
    far,
  ].map((a) => Buffer.from(a.buffer)),
)
writeFileSync('sciences.bin', bytes)
console.log(list.length, near.length / 3, far.length / 3, bytes.length)
