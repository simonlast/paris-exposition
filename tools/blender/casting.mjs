// Apply authored positions and normals directly to the frozen survey buffer.
// A complete Blender round trip changes duplicate faces and shading normals.
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
export function editedCasting() {
  const bytes = readFileSync(
    new URL('../../research/bridge-survey/southwest/pegasus36000.glb', import.meta.url),
  )
  if (
    createHash('sha256').update(bytes).digest('hex') !==
    '70d3b54e2ae46675439e1143f26bc90cb1496506420f71677cf6eb6bdeb1099c'
  )
    throw Error('The survey mesh changed. Refit the Blender controls before packing.')
  const offset = 28 + bytes.readUInt32LE(12)
  // The validated GLB has adjacent, tightly packed float32 VEC3 accessors.
  const vector = (k) =>
    new Float32Array(bytes.buffer, bytes.byteOffset + offset + k * 19212 * 12, 19212 * 3)
  const position = vector(0),
    normal = vector(1)
  const records = readFileSync(new URL('./knee.csv', import.meta.url), 'utf8')
    .trim()
    .split(/\r?\n/)
    .slice(1)
  let previous = -1
  for (const record of records) {
    const [i, x, y, z, ...n] = record.split(',').map(Number)
    if (
      !Number.isInteger(i) ||
      i <= previous ||
      i >= 19212 ||
      n.length !== 3 ||
      ![x, y, z, ...n].every(Number.isFinite) ||
      Math.abs(Math.hypot(...n) - 1) > 0.00001 ||
      Math.hypot(x - position[i * 3], y - position[i * 3 + 1], z - position[i * 3 + 2]) > 0.16
    )
      throw Error('Invalid vertex in knee.csv ' + i)
    position.set([x, y, z], 3 * i)
    normal.set(n, 3 * i)
    previous = i
  }
  if (records.length !== 72) throw Error('Incomplete knee patch')
  return bytes
}
