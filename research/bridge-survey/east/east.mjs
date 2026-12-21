import { MeshoptSimplifier as S } from 'three/addons/libs/meshopt_simplifier.module.js'
import { BufferAttribute, BufferGeometry } from 'three'
import { readFileSync } from 'node:fs'
import { pack } from '../metric.mjs'
// Read form.py output in a private work directory.
const [corner, main = '39800', mirror = '7000'] = process.argv.slice(2)
if (!['ne', 'se'].includes(corner)) throw Error('Expected ne or se')
const raw = readFileSync('master.bin'),
  parts = JSON.parse(readFileSync('master.json'))
const buf = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)
const [n, m] = new Uint32Array(buf, 0, 2)
const v = new Float32Array(buf, 8, n * 3),
  f = new Uint32Array(buf, 8 + 12 * n, m * 3)
const g = new BufferGeometry()
g.setAttribute('position', new BufferAttribute(v, 3))
g.setIndex(new BufferAttribute(f, 1))
g.computeVertexNormals()
const normal = g.attributes.normal.array
await S.ready
const locks = Uint8Array.from({ length: n }, (_, j) => +(v[j * 3 + 1] === 0))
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
    0.12,
  )[0]
}
const close = simplify(f, +main, 0.018)
// Keep the bell and its grip through the mirror reduction.
for (const [offset, count] of parts.trumpet ?? []) locks.fill(1, offset, offset + count)
const reduced = simplify(close, +mirror, 0.006)
const [a, b] = pack(
  v,
  normal,
  close,
  reduced,
  corner === 'ne' ? 0x3147454e : 0x31474553,
  corner + '.bin',
  parts,
  corner === 'se' ? 5.5 : 5.25,
)
if (a > +main * 1.02 || b > +mirror * 1.02) throw Error('Check unresolved detail')
