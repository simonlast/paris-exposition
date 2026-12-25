// Run from the repository root. Sections of the actual cast iron before
// other objects hide it. The near southwest post is invisible in Rol.
import assert from 'node:assert/strict'
import * as T from 'three'
import poses from './poses.json' with { type: 'json' }
import { lens } from '../../../tests/galleryRoof.mjs'
import { castingScale, bridgeCasting, castingLayers } from '../../../src/places/bridge/bridgeIron.ts'
import { bridgePoint } from '../../../src/archive/surveys/bridgeSurvey.ts'

const [x, y, z, yaw, pitch, roll, fov, shift] = poses.w29.pose
const d = Math.PI / 180
const w29 = new T.PerspectiveCamera(fov, 5184 / 3456)
w29.position.set(x, y, z)
w29.rotation.set(pitch * d, -yaw * d, roll * d, 'YXZ')
w29.projectionMatrix.elements[9] = 2 * shift
w29.updateMatrixWorld()
const layers = castingLayers.slice(0, 2).map(([, layer]) => bridgeCasting(layer))

function section(camera, w, h, row, b) {
  let left = Infinity,
    right = -Infinity
  const p = new T.Vector3()
  for (const g of layers) {
    const pos = g.attributes.position,
      idx = g.index.array
    const points = new Map()
    for (let i = 0; i < pos.count; i++) {
      if (Math.abs(pos.getZ(i) + b) > 0.52 || Math.abs(pos.getX(i) - 19.68) > 0.47) continue
      const v = bridgePoint(-pos.getX(i) * castingScale, -pos.getZ(i))
      p.set(v.x, pos.getY(i), v.z).project(camera)
      points.set(i, [((p.x + 1) * w) / 2, ((1 - p.y) * h) / 2 - row])
    }
    for (let i = 0; i < idx.length; i += 3) {
      if (!points.has(idx[i]) || !points.has(idx[i + 1]) || !points.has(idx[i + 2])) continue
      for (let j = 0; j < 3; j++) {
        const [x, y] = points.get(idx[i + j])
        const [u, v] = points.get(idx[i + ((j + 1) % 3)])
        if (y < 0 === v < 0) continue
        const hit = x - (y * (u - x)) / (v - y)
        left = Math.min(left, hit)
        right = Math.max(right, hit)
      }
    }
  }
  return { centre: (left + right) / 2, width: right - left }
}
for (const [id, camera, w, h, row, sign, pitch, width, tolerance] of [
  ['w29', w29, 5184, 3456, 2470, 1, 234, 54, 5],
  ['A73764X', lens('A73764X'), 2560, 1899, 1040, 1, 56.5, 12, 3],
  ['751 NW', lens('751'), 8470, 6167, 3235, -1, -30, 32, 5],
]) {
  const prior = section(camera, w, h, row, sign * 14.5 * 3.627)
  const end = section(camera, w, h, row, sign * 54.97)
  const gap = end.centre - prior.centre
  console.log(id, { prior, end, gap })
  assert.ok(Math.abs(gap - pitch) < tolerance && Math.abs(end.width - width) < tolerance)
  if (id === 'w29') assert.ok(Math.abs(end.centre - 4508.5) < 5)
  if (id === 'A73764X') assert.ok(Math.abs(end.centre - 1696) < 3)
}
