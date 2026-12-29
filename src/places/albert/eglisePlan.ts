import type { P } from '../outer/alsace.ts'

// The church of the French village in its own frame: metres from the middle of its front,
// x to the right of someone facing it from inside, z out towards the river. The walls are
// traced from plate IX of the official plans, the heights from A47985 and A47107.
// The tower's bay is 1.85 m to each side. The glazed sides of the porch reach 1.92 (A47901SX).
export const porch = { half: 1.85, wide: 1.92, door: 0.9, back: -1.2, head: 2.99, lip: 3.27 }
export const tower = {
  half: 2.8,
  upper: 2.2,
  back: -1.5,
  shoulder: 13.3,
  ramp: 0.45,
  eaves: 17.05,
  top: 18.0,
}
export const nave = { cross: -6, ridge: 10.65, fall: 0.35, wall: 0.34 }
// The heights of the side chapels come from A47985: sight lines to the corner of the plan.
export const chapel = { eaves: 8.45, sill: 5.1, head: 7.85, inner: 4.7, near: -3.3, far: -8.6 }
export const choir = { half: 2.7, front: -10.9, back: -14.1, rail: -11.9 }
// Heights count from the floor of the porch, which lies this much above the road. One step
// leads up to it (A47902S).
export const rise = 0.1
export const floor = 0.02
// Half of the outline from the tower to the choir. The other half mirrors it.
const steps: P[] = [
  [2.8, -1.2],
  [3.7, -1.2],
  [3.7, -2.3],
  [4.7, -2.3],
  [4.7, -9.8],
  [3.7, -9.8],
  [3.7, -10.9],
  [2.7, -10.9],
  [2.7, -14.1],
]
export const main: P[] = [...steps, ...[...steps].reverse().map(([x, z]): P => [-x, z])]
export const bay: P[] = [
  [4.7, -3.3],
  [5.7, -3.3],
  [6.8, -4.35],
  [6.8, -7.55],
  [5.8, -8.6],
  [4.7, -8.6],
]
// Two low gables that cross. The roof is the higher of them everywhere.
export const roof = (x: number, z: number) =>
  nave.ridge - nave.fall * Math.min(Math.abs(x), Math.abs(z - nave.cross))
// Pews as the plan draws them, the last row shorter. The plan has two more rows before the
// choir, but plate CNAM-II-25 shows open floor there.
export const pews = Array.from({ length: 5 }, (_, i) => {
  const z = -7.2 + i * 1.0
  return [-1, 1].map((s) => {
    // A47901SX looks in on the last row: it leaves 98 cm between its ends, not 64.
    const [near, wide] = i === 4 ? [0.49, 2.58] : [0.32, 3.35]
    return { x: s * (near + wide / 2), z, w: wide, d: 0.44 }
  })
}).flat()
// Behind it a pale bar closed the way, laid from pew to pew, and a notice on a post sent
// visitors to the right. Heights from the same plate. `z` is the back of the pews.
export const lastPew = { z: -3, rail: 0.455 }
export const barrier = {
  z: -2.93,
  bar: { l: -0.6, r: 0.53, y: 0.545 },
  post: 0.47,
  board: { l: 0.28, r: 0.67, b: 1.74, t: 2.04 },
}
// Inside. The walls are 0.34 m thick, so the stepped plan gives three nested openings:
// the choir arch, a shoulder and the nave. Choir measured on plate CNAM-II-25.
export const inner = { arch: 2.4, shoulder: 3.36, side: 4.36, back: -13.76, dado: 3.02 }
export const vault = {
  spring: 6.9,
  crown: 9.95,
  choir: { spring: 7.4, crown: 8.98 },
  second: { spring: 5.8, crown: 9.3 },
}
export const sanctuary = {
  step: -10.5,
  level: 0.17,
  rail: -10.8,
  stage: { front: -12.0, half: 1.9, level: 0.32 },
}
export const table = { x: 0.11, half: 1.36, front: -12.55, back: -13.35, top: 1.46, wall: 3.95 }
export const retable = { l: -1.4, r: 1.3, b: 2.02, t: 3.9, z: -13.6, posts: [-1.42, -0.58, 0.36, 1.32] }
// The architect's model of the church on a draped stand by the arch.
export const maquette = { x: 3.09, z: -10.15, w: 0.93, d: 0.56, top: 1.44 }
// Rails of the side chapels, in the arches.
export const chapelRail = { x: 4.53, near: -3.62, far: -8.28 }

const slabs: (readonly [number, number, number, number])[] = []
const wallAt = (x0: number, x1: number, z0: number, z1: number) => {
  slabs.push([x0, x1, z0, z1], [-x1, -x0, z0, z1])
}
wallAt(porch.door, 2.8, -1.54, 0.02)
wallAt(2.7, 3.7, -1.54, -1.2)
wallAt(3.36, 3.7, -2.64, -1.2)
wallAt(3.36, 4.7, -2.64, -2.3)
wallAt(4.36, 4.7, -3.6, -2.3)
wallAt(4.36, 4.7, -9.8, -8.3)
wallAt(3.36, 4.7, -9.8, -9.46)
wallAt(3.36, 3.7, -10.9, -9.46)
wallAt(2.4, 3.7, -10.9, -10.56)
wallAt(2.4, 2.7, -14.1, -10.56)
// The two benches of the court, see src/places/albert/egliseYard.ts.
slabs.push([-2.25, -0.05, 6.2, 7.05], [-6.0, -5.3, -1.2, -0.45])
// The open leaves of the door, the rails, and the outer walls of the chapels.
wallAt(porch.door, porch.door + 0.08, -2.44, -1.54)
wallAt(chapelRail.x - 0.05, 6.8, -8.6, -3.3)
slabs.push([-2.7, 2.7, -14.1, sanctuary.rail + 0.06])
slabs.push([
  maquette.x - maquette.w / 2,
  maquette.x + maquette.w / 2,
  maquette.z - maquette.d / 2,
  maquette.z + maquette.d / 2,
])
export const egliseHit = (x: number, z: number, pad: number) =>
  slabs.some(([l, r, far, near]) => x > l - pad && x < r + pad && z > far - pad && z < near + pad) ||
  // The plan leaves 0.64 m between the pews, so a visitor passes them a little sideways.
  pews.some((p) => {
    const tight = Math.min(pad, 0.22)
    return Math.abs(x - p.x) < p.w / 2 + tight && Math.abs(z - p.z) < p.d / 2 + tight
  })
// Height of the floor for a visitor, above the road.
export function egliseLevel(x: number, z: number) {
  const ax = Math.abs(x)
  if (z < 0.7 && z > 0 && ax < 1.92) return rise
  if (z <= 0 && z > -10.9 && ax < 4.7)
    return rise + (z < sanctuary.step && ax < 3.4 ? sanctuary.level : floor)
  return 0
}
