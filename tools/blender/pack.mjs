// Convert a static untextured Blender GLB into a single indexed draw.
// Fail on unsupported semantics instead of quietly dropping material detail.
import { readFile, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import * as T from 'three'
import { decodePalette } from '../../src/palette.ts'

const [, , source, destination] = process.argv
const { scene, animations } = await new GLTFLoader().parseAsync(
  new Uint8Array(await readFile(source)).buffer,
  '',
)
assert.equal(animations.length, 0)
scene.updateMatrixWorld()
const parts = [],
  palette = new Map()
let count = 0,
  indices = 0
scene.traverse((part) => {
  if (part.isGroup || part.type === 'Object3D') return
  const { geometry: g, material: m } = part
  assert.ok(part.isMesh && !part.isSkinnedMesh && !part.isInstancedMesh && !part.morphTargetInfluences)
  assert.ok(g.index && !g.groups.length && part.matrixWorld.determinant() !== 0)
  assert.deepEqual(Object.keys(g.attributes).sort(), ['normal', 'position'])
  assert.ok(
    m.type === 'MeshStandardMaterial' &&
      m.side === T.FrontSide &&
      !m.transparent &&
      !m.alphaTest &&
      m.opacity === 1 &&
      !m.emissive.getHex() &&
      !Object.values(m).some((v) => v?.isTexture),
  )
  assert.ok([...m.color.toArray(), m.roughness, m.metalness].every((n) => n >= 0 && n <= 1))
  if (!palette.has(m)) palette.set(m, palette.size)
  parts.push(part)
  count += g.attributes.position.count
  indices += g.index.count
})
assert.ok(count && count <= 65535 && palette.size <= 128)
const bytes = new ArrayBuffer(16 + 20 * count + 2 * indices + 8 * palette.size)
new Uint32Array(bytes, 0, 4).set([0x314c4150, count, indices, palette.size])
const { geometry, material } = decodePalette(bytes)
const { position, normal, uv } = geometry.attributes
for (const [m, slot] of palette) {
  const rgb = m.color.getHex()
  material.map.image.data.set([rgb >> 16, (rgb >> 8) & 255, rgb & 255, 255], 4 * slot)
  material.roughnessMap.image.data.set(
    [255, Math.round(255 * m.roughness), Math.round(255 * m.metalness), 255],
    4 * slot,
  )
}
let start = 0,
  cursor = 0
const v = new T.Vector3()
for (const part of parts) {
  const g = part.geometry,
    matrix = part.matrixWorld
  const transform = new T.Matrix3().getNormalMatrix(matrix)
  const mirror = matrix.determinant() < 0
  const u = (palette.get(part.material) + 0.5) / palette.size
  for (let i = 0; i < g.attributes.position.count; i++) {
    v.fromBufferAttribute(g.attributes.position, i).applyMatrix4(matrix)
    position.setXYZ(start + i, v.x, v.y, v.z)
    v.fromBufferAttribute(g.attributes.normal, i).applyNormalMatrix(transform)
    assert.ok(v.lengthSq() > 0.99)
    normal.setXYZ(start + i, v.x, v.y, v.z)
    uv.setXY(start + i, u, 1)
  }
  for (let i = 0; i < g.index.count; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => start + g.index.getX(i + k))
    geometry.index.array.set(mirror ? [a, c, b] : [a, b, c], cursor)
    cursor += 3
  }
  start += g.attributes.position.count
}
assert.ok(position.array.every(Number.isFinite))
await writeFile(destination, new Uint8Array(bytes))
console.log({ parts: parts.length, count, indices, materials: palette.size, bytes: bytes.byteLength })
