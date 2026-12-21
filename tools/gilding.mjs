// Offline only. Keep the source mesh and its survey fit independently reproducible.
// Run "node tools/gilding.mjs" to rebuild after changes to the original study.
import { editedCasting } from './blender/casting.mjs'
import { writeFile, readFile, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptSimplifier } from 'three/addons/libs/meshopt_simplifier.module.js'

const data = editedCasting()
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
// Rebuild from the installed NW study, in a private directory. Python
// dependencies are confined to authoring, see research/bridge-survey/northwest.
const source = fileURLToPath(new URL('../research/bridge-survey/northwest/', import.meta.url))
const work = await mkdtemp(join(tmpdir(), 'renommee-'))
try {
  const opt = { cwd: work, stdio: 'inherit' }
  const python = process.env.PYTHON || 'python3'
  execFileSync(
    python.includes('/') ? resolve(python) : python,
    ['-B', join(source, 'build.py'), work],
    opt,
  )
  execFileSync(process.execPath, [join(source, 'simplify.mjs')], opt)
  const nw = await readFile(join(work, 'sciences.bin'))
  const packed = Buffer.concat([bytes, nw])
  if (process.argv.includes('--check')) {
    const stored = await readFile(new URL('../src/gilding.bin', import.meta.url))
    if (!stored.equals(packed)) throw Error('Rebuild and recheck both groups before updating the binary')
  } else await writeFile(new URL('../src/gilding.bin', import.meta.url), packed)
} finally {
  await rm(work, { recursive: true, force: true })
}
console.log('Southwest gilt group', index.count / 3, far.length / 3, 'triangles,', bytes.length, 'bytes')
