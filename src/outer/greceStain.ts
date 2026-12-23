import { Color, Vector3 } from 'three'
import type { Finish, Form, XYZ } from '../cours/form.ts'
import { noise } from './coaster.ts'

// The marks that weather and hands left on the Greek house in A45553: clouds in the lime wash,
// ochre earth low on the walls, stains on bare cement, lichen, and plaster that has come away.
type Tint = [number, number, number]
const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
// Four layers of soft noise, 0 to 1 and mostly near a half.
export const cloud = (u: number, v: number) =>
  0.5 * noise(u, v) + 0.27 * noise(u * 2.13 + 5.2, v * 2.13 + 1.7) + 0.15 * noise(u * 4.4 + 9.1, v * 4.4 + 3.3) + 0.08 * noise(u * 9.2 + 2.9, v * 9.2 + 7.7)

// Lime wash over plaster. Nearly plain above, blotched with ochre in the last metre or so
// above the painted foot, which is only spotted.
export function washed(x: number, y: number, z: number, foot: number): Tint {
  const u = x * 0.97 - z + 40
  const broad = cloud(u * 0.55, y * 0.5 + 3),
    small = cloud(u * 2.1 + 11, y * 1.9)
  if (y < foot - 0.004) {
    const k = 1.06 - 0.3 * smooth(0.35, 0.75, small) + 0.1 * (broad - 0.5)
    return [k, k, k]
  }
  const low = smooth(2.4, foot, y + 0.9 * (broad - 0.5))
  const blot = smooth(0.42, 0.66, small)
  // A hand's breadth across, the wash took unevenly everywhere.
  const hand = cloud(u * 3.7 + 6, y * 3.1 + 9)
  const k = 1.05 - 0.13 * smooth(0.35, 0.75, broad) - 0.07 * smooth(0.4, 0.7, small) - 0.09 * smooth(0.38, 0.66, hand) - low * (0.09 + 0.2 * blot)
  const earth = low * (0.35 + 0.65 * smooth(0.36, 0.62, cloud(u * 1.2 + 20, y * 1.4 + 8)))
  return [k, k * (1 - 0.07 * earth), k * (1 - 0.19 * earth)]
}
// Bare cement: pale and grey where rain and light reach it, brown and blotched to the ground.
export function cement(u: number, y: number, dark = 0): Tint {
  const broad = cloud(u * 1.5 + 3, y * 1.2 + 6),
    small = cloud(u * 5.2, y * 4.3 + 2),
    run = cloud(u * 7 + 4, y * 2.2 + 1)
  // Close to, the surface is speckled all over, not clouded.
  const fine = 0.6 * noise(u * 17 + 2, y * 15) + 0.4 * noise(u * 31, y * 29 + 6)
  const low = smooth(1.35, 0.1, y + 0.55 * (broad - 0.5))
  const k = (1.13 - 0.17 * smooth(0.36, 0.7, broad) - 0.15 * smooth(0.42, 0.64, small) - 0.2 * fine - 0.05 * smooth(0.5, 0.7, run)) * (1 - 0.24 * low) * (1 - 0.3 * dark)
  const earth = low * (0.5 + 0.5 * smooth(0.35, 0.6, small)) + 0.5 * dark
  return [k, k * (1 - 0.09 * earth), k * (1 - 0.19 * earth)]
}
// Worn steps: grey, with crisp pale places on the risers where the skin has gone, and dark
// tongues that hang from under the nosing. `up` runs from the foot of a riser to its top.
export function trodden(u: number, y: number, riser: boolean, up = 0.5): Tint {
  const broad = cloud(u * 2.2 + 8, y * 2.2 + 4),
    small = cloud(u * 8, y * 8 + 3)
  const tongue = cloud(u * 9 + 31, y * 1.5)
  const bare = smooth(0.49, 0.515, 0.62 * broad + 0.28 * small + 0.1 * (1 - up) + 0.035 - 0.5 * smooth(0.5, 0.62, tongue) * smooth(0.25, 1, up))
  const k = riser ? 0.55 + 0.62 * bare - 0.12 * smooth(0.45, 0.65, small) : 1.22 - 0.3 * smooth(0.4, 0.7, broad) - 0.12 * small
  return [k, k * 0.985, k * (riser ? 0.95 : 0.97)]
}

// A curved or level face in small pieces, every corner with its own tint. `at` gives the place
// for u and v from 0 to 1, counter-clockwise as seen from outside. A round face also says which
// way it looks with `out`.
export function sheet(f: Form, finish: Finish, colour: number, at: (u: number, v: number) => XYZ, nu: number, nv: number, tint: (p: XYZ, u: number, v: number) => Tint, out?: (u: number, v: number) => Vector3) {
  const base = new Color(colour)
  f.use(finish, colour)
  const row = (j: number) =>
    Array.from({ length: nu + 1 }, (_, i) => {
      const [u, v] = [i / nu, j / nv]
      const p = at(u, v),
        t = tint(p, u, v)
      return { p, n: out?.(u, v), c: [base.r * t[0], base.g * t[1], base.b * t[2]] as XYZ }
    })
  let under = row(0)
  for (let j = 1; j <= nv; j++) {
    const over = row(j)
    for (let i = 0; i < nu; i++) {
      const [a, b, c, d] = [under[i], under[i + 1], over[i + 1], over[i]]
      const way = (...q: { n?: Vector3 }[]) => (out ? q.map(({ n }) => n!) : undefined)
      f.tri(a.p, b.p, c.p, way(a, b, c), undefined, [a.c, b.c, c.c])
      f.tri(a.p, c.p, d.p, way(a, c, d), undefined, [a.c, c.c, d.c])
    }
    under = over
  }
}
// A torn flake that stands a hair above the wall: a spot of lichen or the pale edge of a chip.
export function flake(f: Form, at: (u: number, v: number, out: number) => XYZ, u: number, v: number, wide: number, high: number, colour: number) {
  const n = 11
  f.use('plaster', colour, f.vary(0.1))
  const rim = Array.from({ length: n }, (_, i) => {
    const a = (i * 2 * Math.PI) / n,
      r = 0.68 + 0.5 * f.random()
    return [u + wide * r * Math.cos(a), v + high * r * Math.sin(a)] as const
  })
  rim.forEach(([p, q], i) => {
    const [s, t] = rim[(i + 1) % n]
    f.tri(at(u, v, 0.003), at(p, q, 0.0008), at(s, t, 0.0008))
  })
}
