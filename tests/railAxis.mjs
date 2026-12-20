import * as T from 'three'

// Unfold the long run into its station coordinates for testing.
// The local mesh is scaled by .87 in height after construction.
const axis = new T.Vector3(0, 1, 0)
const turn = 0.795
const yaw = Math.atan(0.092)
const slope = 0.021 / 0.87

export function inRail(p) {
  if (p.x < 0) return p
  p.x -= turn
  p.applyAxisAngle(axis, -yaw)
  p.y += p.x * slope
  p.x += turn
  return p
}

export function railPoint(x, y, z = 0, station = x) {
  if (x < 0) return new T.Vector3(x, y, z)
  const d = x - turn
  const p = new T.Vector3(d, y - (station - turn) * slope, z)
  p.applyAxisAngle(axis, yaw)
  p.x += turn
  return p
}
