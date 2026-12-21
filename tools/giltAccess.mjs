// The shipping position and normal attributes are normalized integers.
// Trace in metres and use the camera mesh for both camera and river.
import * as T from 'three'
import { cosineAccess } from './cosineAccess.mjs'

export function gildingWithAccess(records) {
  const parts = []
  for (const [record, scale, context] of records) {
    const { buffer, byteOffset } = record
    const [, count, near, far] = new Uint32Array(buffer, byteOffset, 4)
    if (16 + 9 * count + 2 * (near + far) !== record.byteLength || count % 4)
      throw Error('Invalid gilding record')
    const data = byteOffset + 16
    const packed = new Int16Array(buffer, data, count * 3)
    const normals = new Int8Array(buffer, data + 6 * count, count * 3)
    const surface = new T.BufferGeometry()
    const metres = Float32Array.from(packed, (p) => (p * scale) / 32767)
    surface.setAttribute('position', new T.BufferAttribute(metres, 3))
    surface.setAttribute('normal', new T.BufferAttribute(normals, 3, true))
    surface.setIndex(new T.BufferAttribute(new Uint16Array(buffer, data + 9 * count, near), 1))
    const range = 0.72
    if (context) surface.translate(context.frame.x, context.frame.y, context.frame.z)
    const blockers = context ? context.blockers(surface, range) : surface.clone()
    const access = cosineAccess(surface, blockers, range)
    parts.push(record, access)
  }
  return Buffer.concat(parts)
}
