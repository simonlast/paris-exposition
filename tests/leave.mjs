import { edge } from '../src/fair.ts'
import { move } from '../src/flight.ts'
import { walkable, walkingEye } from '../src/model.ts'

// Whether someone set down at a solved camera can walk into the fair from there.
// A fit can be a few metres off, as A73233X is, which stands inside a corner house.
export function canLeave(m) {
  if (walkable(m.x, m.z)) return true
  const near = edge(m.x, m.z)
  if (near.away > 6) return false
  const v = { x: m.x, y: walkingEye, z: m.z, yaw: m.yaw, pitch: 0 }
  const d = (1 + 1.5 / near.away) / 50
  for (let i = 0; i < 50; i++) move(v, (near.x - m.x) * d, (near.z - m.z) * d)
  return walkable(v.x, v.z)
}
