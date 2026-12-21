import { MeshoptSimplifier as S } from 'three/addons/libs/meshopt_simplifier.module.js'
import { BufferGeometry, BufferAttribute } from 'three'
import { readFileSync } from 'node:fs'
import { pack } from '../metric.mjs'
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
const [near, far] = pack(v, normal, primary, secondary, 0x3147574e, 'sciences.bin')
if (near < 47000 || near > 48000 || far < 9500 || far > 10000)
  throw Error('Unexpected simplification or detached surfaces')
