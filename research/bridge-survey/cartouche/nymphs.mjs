import { MeshoptSimplifier as S } from 'three/addons/libs/meshopt_simplifier.module.js'
import { BufferAttribute, BufferGeometry } from 'three'
import { readFileSync } from 'node:fs'
import { pack } from '../metric.mjs'
const main = 36000,
  mirror = 7800
const raw = readFileSync('master.bin'),
  parts = JSON.parse(readFileSync('master.json'))
const buf = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)
const [n, m] = new Uint32Array(buf, 0, 2),
  v = new Float32Array(buf, 8, 3 * n),
  f = new Uint32Array(buf, 8 + 12 * n, 3 * m)
const g = new BufferGeometry()
g.setAttribute('position', new BufferAttribute(v, 3))
g.setIndex(new BufferAttribute(f, 1))
g.computeVertexNormals()
const normal = g.attributes.normal.array
const tagged = new Uint8Array(n),
  locks = new Uint8Array(n),
  anchor = new Uint8Array(n)
for (const [k, spans] of Object.entries(parts))
  for (const [offset, count] of spans) {
    if (k === 'gold' || k === 'stud') tagged.fill(1, offset, offset + count)
    if (k === 'body') anchor.fill(1, offset, offset + count)
  }
await S.ready
function simplify(indices, target, weight) {
  return S.simplifyWithAttributes(
    indices,
    v,
    3,
    normal,
    3,
    [weight, weight, weight],
    locks,
    3 * target,
    0.14,
  )[0]
}
const close = simplify(f, main, 0.013)
const omit = new Uint8Array(n)
for (const k of [
  'stud',
  'part',
  'roll',
  'rolls',
  'neck',
  'toe',
  'fingers',
  'grasp',
  'feather',
  'coverts',
  'locks',
  'rim',
  'reed',
  'fold',
]) {
  for (const [j, [offset, count]] of parts[k].entries())
    if (!['reed', 'feather', 'locks'].includes(k) || j % 3 !== 0) omit.fill(1, offset, offset + count)
}
const wide = simplify(
  close.filter((i) => !omit[i]),
  mirror,
  0.006,
)
for (let i = 0; i < v.length; i++) v[i] = (Math.round((v[i] * 32767) / 5.25) * 5.25) / 32767
// Keep the sculpted normals except where a collapse crosses the
// tangent plane. Project just those averages into the shared hemisphere.
for (let pass = 0; pass < 12; pass++) {
  let changed = 0
  for (const t of [close, wide]) {
    for (let j = 0; j < t.length; j += 3) {
      const a = t[j] * 3,
        b = t[j + 1] * 3,
        c = t[j + 2] * 3
      const u = v[b] - v[a],
        w = v[b + 1] - v[a + 1],
        q = v[b + 2] - v[a + 2]
      const r = v[c] - v[a],
        s = v[c + 1] - v[a + 1],
        d = v[c + 2] - v[a + 2]
      const x = w * d - q * s,
        y = q * r - u * d,
        z = u * s - w * r
      const len = Math.sqrt(x * x + y * y + z * z)
      const dot =
        x * (normal[a] + normal[b] + normal[c]) +
        y * (normal[a + 1] + normal[b + 1] + normal[c + 1]) +
        z * (normal[a + 2] + normal[b + 2] + normal[c + 2])
      if (dot < 0.06 * len && len > 0) {
        changed++
        const k = (0.16 - dot / len) / (3 * len)
        for (const i of [a, b, c]) {
          const A = normal[i] + x * k,
            B = normal[i + 1] + y * k,
            C = normal[i + 2] + z * k,
            L = Math.hypot(A, B, C)
          normal[i] = A / L
          normal[i + 1] = B / L
          normal[i + 2] = C / L
        }
      }
    }
  }
  if (!changed) break
}
const [a, b] = pack(
  v,
  normal,
  close,
  wide,
  0x314d594e,
  'nymphs.bin',
  parts,
  5.25,
  (i) => anchor[i],
  (a, b) => tagged[b] - tagged[a],
)
if (a > main || b > mirror) throw Error('Over budget')
const out = readFileSync('nymphs.bin')
// Check the patina boundary on the actual serialized vertices.
const key = (x, y, z) => [x, y, z].join()
const gilt = new Set()
for (let i = 0; i < n; i++)
  if (tagged[i])
    gilt.add(key(...Array.from(v.subarray(3 * i, 3 * i + 3), (x) => Math.round((x * 32767) / 5.25))))
const vertexCount = out.readInt32LE(4)
let count = 0
for (let i = 0; i < vertexCount; i++)
  if (gilt.has(key(...[0, 1, 2].map((j) => out.readInt16LE(16 + i * 6 + j * 2))))) {
    if (count !== i) throw Error('Mixed patina')
    count++
  }
if (count !== 1351) throw Error('Verify gilded boundary')
console.log('Gilt vertices before first bronze', count)
