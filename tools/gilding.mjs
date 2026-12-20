// Offline only. Keep the source mesh and its survey fit independently reproducible.
// Run "node tools/gilding.mjs" to rebuild after changes to the original study.
import { readFile, writeFile } from 'node:fs/promises'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptSimplifier } from 'three/addons/libs/meshopt_simplifier.module.js'

const source = new URL('../research/bridge-survey/southwest/pegasus36000.glb', import.meta.url)
const data = await readFile(source)
const gltf = await new GLTFLoader().parseAsync(
  data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength),
  '',
)
const { attributes, index } = gltf.scene.children[0].geometry
const points = attributes.position.array,
  normals = attributes.normal.array
const count = attributes.position.count
if (!(index.array instanceof Uint16Array) || count !== 19212 || index.count !== 108000)
  throw Error('Check the southwest survey before replacing the casting')

// The two levels share positions and shading normals. Preserve all twenty
// contact points along the lower rim when simplifying the distant silhouette.
await MeshoptSimplifier.ready
const locks = Uint8Array.from({ length: count }, (_, i) => +(points[3 * i + 1] < 0.001))
const [far] = MeshoptSimplifier.simplifyWithAttributes(
  index.array,
  points,
  3,
  normals,
  3,
  [0.012, 0.012, 0.012],
  locks,
  5800 * 3,
  0.01,
)
if (far.length > 5800 * 3 || points.some((n) => !Number.isFinite(n) || Math.abs(n) > 5))
  throw Error('The southwest casting exceeds the packed mesh budget')

// Layout in native little endian. Positions are signed normalized shorts in
// a five-metre unit, normals signed normalized bytes. No CPU unpack on a walk.
const bytes = Buffer.concat([
  new Uint8Array(new Uint32Array([0x31475753, count, index.count, far.length]).buffer),
  new Uint8Array(Int16Array.from(points, (v) => Math.round((v * 32767) / 5)).buffer),
  new Uint8Array(Int8Array.from(normals, (v) => Math.round(v * 127)).buffer),
  new Uint8Array(index.array.buffer, index.array.byteOffset, index.array.byteLength),
  new Uint8Array(far.buffer, far.byteOffset, far.byteLength),
])
await writeFile(new URL('../src/gilding.bin', import.meta.url), bytes)
console.log('Southwest gilt group', index.count / 3, far.length / 3, 'triangles,', bytes.length, 'bytes')
