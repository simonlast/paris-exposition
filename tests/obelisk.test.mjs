import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { bridgeObelisks, obelisks } from '../src/places/bridge/obelisk.ts'
import { matches } from '../src/archive/matches.ts'
import { groundHeight } from '../src/world/model.ts'

test('A45534 · the obelisk stands where the plate shows it, 8.2 m high', () => {
  const c = matches.find((m) => m.id === 'A45534')
  const [{ x, z }] = obelisks
  const [dx, dz] = [x - c.x, z - c.z]
  const yaw = (c.yaw * Math.PI) / 180
  const deep = dx * Math.sin(yaw) - dz * Math.cos(yaw)
  const across = dx * Math.cos(yaw) + dz * Math.sin(yaw)
  const scale = 742 / Math.tan((c.fov * Math.PI) / 360) / deep
  // The axis is at 326 of 2,000 and the top at row 848 of 1,484 of the museum's scan.
  assert.ok(Math.abs(1000 + across * scale - 326) < 8)
  const top = 742 + c.shift * 1484 - (8.225 - c.eye) * scale
  assert.ok(Math.abs(top - 848) < 8, String(top))
})

test('four obelisks alike, faces outwards, on level ground', () => {
  const scene = new T.Scene()
  bridgeObelisks(scene, new T.MeshStandardMaterial())
  assert.equal(scene.children.length, 4)
  for (const { x, z } of obelisks) assert.equal(groundHeight(x, z), 0)
  const { geometry } = scene.getObjectByName('Obelisk stone')
  const p = geometry.attributes.position
  const [a, b, c] = [0, 0, 0].map(() => new T.Vector3())
  for (let i = 0; i < geometry.index.count; i += 3) {
    ;[a, b, c].forEach((v, k) => v.fromBufferAttribute(p, geometry.index.getX(i + k)))
    const face = b.clone().sub(a).cross(c.clone().sub(a))
    if (Math.abs(face.y) < face.length() / 2) assert.ok(face.x * a.x + face.z * a.z > 0)
  }
})
