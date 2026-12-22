import { places, rad, type Place, type View } from '../model'
import type { Subject } from './catalogue'

// Find the building or garden under the pointer from the plan envelopes.
// Scene triangles are never searched, so this costs nothing while walking.
export type Ray = { x: number; y: number; z: number; dx: number; dy: number; dz: number }
export function towards(ray: Ray): Pick<View, 'yaw' | 'pitch'> {
  return {
    yaw: Math.atan2(ray.dx, -ray.dz) / rad,
    pitch: Math.asin(Math.max(-1, Math.min(1, ray.dy))) / rad,
  }
}
function enter(ray: Ray, p: Place, base: number) {
  const c = Math.cos(p.rot * rad),
    s = Math.sin(p.rot * rad)
  const x = ray.x - p.x,
    z = ray.z - p.z
  // Shallow pools and courts still need something to point at.
  const height = Math.max(p.h, 1)
  let near = 0,
    far = 420
  for (const [o, d, low, high] of [
    [x * c + z * s, ray.dx * c + ray.dz * s, -p.w / 2, p.w / 2],
    [z * c - x * s, ray.dz * c - ray.dx * s, -p.d / 2, p.d / 2],
    [ray.y - base, ray.dy, -3, height],
  ]) {
    if (Math.abs(d) < 1e-9) {
      if (o < low || o > high) return
      continue
    }
    const a = (low - o) / d,
      b = (high - o) / d
    near = Math.max(near, Math.min(a, b))
    far = Math.min(far, Math.max(a, b))
    if (near > far) return
  }
  return near > 0 ? near : undefined
}
export function pick(ray: Ray, gardens: Subject[]): string | undefined {
  let best = Infinity,
    id: string | undefined
  for (const p of places) {
    // Tenants of the bridge are found by their shop fronts first.
    const t = enter(ray, p, 0)
    if (t !== undefined && t < best) {
      best = t
      id = p.ref
    }
  }
  const ground = ray.dy < -0.01 ? -ray.y / ray.dy : Infinity
  if (ground < Math.min(best, 120)) {
    const x = ray.x + ray.dx * ground,
      z = ray.z + ray.dz * ground
    const garden = gardens.find((g) => Math.hypot(g.x! - x, g.z! - z) < 13)
    if (garden) return garden.id
  }
  return id
}
