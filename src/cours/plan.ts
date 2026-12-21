import type { Place } from '../model.ts'

// Walking limits for the Cours-la-Reine pavilions, in the frames their models
// use. No Three here, because the plan and its tests load without it.
const turn = (-5.71 * Math.PI) / 180,
  cos = Math.cos(turn),
  sin = Math.sin(turn)
export const japanSite = { x: 23.7, z: -88.2 }
export const forecourt = { gap: 27.2, shift: -0.2 }
export const gateRing = {
  radius: 11.28,
  side: 2.45,
  angles: [20, 55, 90, 125, 163],
  statue: [0.14, 12.05],
}

const box = (x: number, z: number, x0: number, x1: number, z0: number, z1: number, pad: number) =>
  x > x0 - pad && x < x1 + pad && z > z0 - pad && z < z1 + pad

function poland(x: number, z: number, pad: number) {
  return (
    box(x, z, -5.35, 5.35, -38.7, -0.6, pad) ||
    box(x, z, -4.7, 4.7, -1, 1.2, pad) ||
    box(x, z, -3.9, 3.4, -40.4, -38, pad)
  )
}
function sweden(x: number, z: number, pad: number) {
  if (box(x, z, -5.5, 5.5, -14.6, 0, pad) || box(x, z, -6.8, -5, -14.6, -2.3, pad)) return true
  // Steps, basin, urn, bronze, benches, tubs and the row of geraniums.
  return (
    box(x, z, -4.9, 4.9, 0, 1.45, pad) ||
    box(x, z, -2.33, 2.19, 2.7, 15.06, pad - 0.12) ||
    box(x, z, -0.9, 0.56, 15.84, 18.06, pad - 0.15) ||
    box(x, z, 7.5, 8.15, 1.7, 2.35, pad - 0.15) ||
    box(x, z, 7.5, 8.05, 8.3, 14.6, pad - 0.15) ||
    Math.hypot(x - 5.24, z - 21.65) < 0.47 + pad ||
    Math.hypot(x + 5, z - 21.65) < 0.47 + pad ||
    (box(x, z, -5.22, -4.82, 3.3, 14.8, pad - 0.2) &&
      [3.5, 5.55, 7.7, 10.1, 12.7, 14.6].some((q) => Math.hypot(x + 5.02, z - q) < 0.2 + pad))
  )
}
function japan(x: number, z: number, pad: number) {
  if (box(x, z, -2, 9.1, -12.9, 2.95, pad)) return true
  // Bamboo paling along the garden, taken as straight between its corners.
  const line = [
    [9, 2.81],
    [11.4, 2.3],
    [13.4, 1.1],
    [16, 0.1],
    [21, -0.5],
    [25.6, -0.8],
  ]
  if (x < 9 - pad || x > 25.7 + pad || z < -12 - pad) return false
  const u = Math.min(25.6, Math.max(9, x))
  const i = Math.max(
    1,
    line.findIndex((p) => p[0] >= u),
  )
  const [a, b] = [line[i - 1], line[i]]
  return z < a[1] + ((b[1] - a[1]) * (u - a[0])) / (b[0] - a[0]) + pad
}
function gate(x: number, z: number, pad: number) {
  // Coordinates turn with each pier, whose sides are radial.
  const r = Math.hypot(x, z),
    a = Math.abs(Math.atan2(-z, x) * (180 / Math.PI))
  // x points at the Place de la Concorde and -z to the right of the plate.
  const [side, out] = [-z, x]
  if (Math.hypot(side - gateRing.statue[0], out - gateRing.statue[1]) < 1.35 + pad) return true
  const u = Math.abs(side)
  if (
    box(u, out, 7.7, 9.3, 11.6, 13.2, pad) ||
    Math.hypot(u - 4.7, out - 13.4) < 0.68 + pad ||
    Math.hypot(u - 10.1, out - 10.6) < 0.68 + pad
  )
    return true
  if (
    [
      [2.9, 7.4],
      [6.5, 6.8],
      [8.6, 2.4],
    ].some(([a, b]) => Math.hypot(u - a, out - b) < 0.3 + pad)
  )
    return true
  if (u > 11.8 && u < 25.3 && Math.abs(out - 8.4 - ((u - 12.1) * 13.1) / 12.9) < 0.6 + pad) return true
  return gateRing.angles.some((q) => {
    const d = ((a - q) * Math.PI) / 180
    return (
      Math.abs(r * Math.cos(d) - gateRing.radius) < gateRing.side / 2 + pad &&
      Math.abs(r * Math.sin(d)) < gateRing.side / 2 + pad
    )
  })
}
export const fittedCours = (p: Place) =>
  p.kind === 'gate' || ['64', '65', '66'].includes(p.ref) || (p.ref === '62' && p.w > 35)

export function coursHit(p: Place, x: number, z: number, pad: number) {
  const local = (cx: number, cz: number) => [
    (x - cx) * cos + (z - cz) * sin,
    (z - cz) * cos - (x - cx) * sin,
  ]
  if (p.ref === '62') {
    const [u, v] = local(japanSite.x, japanSite.z)
    return japan(u, v, pad)
  }
  const [u, v] = local(p.x, p.z)
  if (p.kind === 'gate') return gate(u, v, pad)
  if (p.ref === '64')
    return box(u, v, -6.3, 6.3, -6.15, 6.2, pad) || box(u, v, -6.45, 6.45, -8.15, -6, pad)
  // Poland faces west along its plot. Sweden looks back at it.
  const px = v,
    pz = -(u + 38.54 / 2)
  if (p.ref === '66') return poland(px, pz, pad)
  const [ox, oz] = local(204.45, -121.73)
  return sweden(forecourt.shift - oz, forecourt.gap + ox + 38.54 / 2, pad)
}
