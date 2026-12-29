import sitePlan from '../../world/places.json' with { type: 'json' }
import { africaHit } from '../albert/africaPlan.ts'
import { maghrebHeight, maghrebHit } from '../albert/maghrebPlan.ts'
import { asieHit } from '../albert/asiePlan.ts'
import { colonialHit } from '../albert/colonialPlan.ts'
import { hall as horticulture, hallHit } from '../albert/hallPlan.ts'
import type { Place } from '../../world/model.ts'
import { outerHit, outerPlots } from '../outer/plan.ts'
import { monacoHit } from './monacoPlan.ts'
import { holland, hollandHeight, hollandHit } from './netherlandsPlan.ts'
import { provence, provenceHeight, provenceHit } from './provencePlan.ts'
import { limoges, limogesFrame, limogesHeight, limogesHit } from './limogesPlan.ts'
import { eleganceFrame, eleganceHeight, eleganceHit, eleganceSolids } from './elegancePlan.ts'
import { closFrame, closHit, northSolids, ringuetFrame, ringuetHit } from './northPlan.ts'
import { alpes, alpesFrame, alpesHeight, alpesHit } from './alpesPlan.ts'
import { franche, francheFrame, francheHit } from './franchePlan.ts'

// Walking limits for the Cours-la-Reine pavilions, in the frames their models
// use. No Three here, because the plan and its tests load without it.
const turn = (-5.71 * Math.PI) / 180,
  cos = Math.cos(turn),
  sin = Math.sin(turn)
// Plot centres of the site plan, so that a pavilion moves with its plot.
const at = (ref: string): [number, number] => {
  const { x, z } = sitePlan.find((p) => p.ref === ref)!
  return [x, z]
}
export const japanSite = { x: 28.3, z: -93.1 }
// The garden's bamboo paling: two bundles of canes stand at the second and third corner,
// with a low gate between them. Measured on A45712S as far as x = 17, then inferred.
export const paling: [number, number][] = [
  [12.2, 2.75],
  [14.95, 3.25],
  [17.2, 4],
  [19.5, 3.4],
  [22.4, 1.2],
  [25.6, -0.8],
]
// The foot of its flag mast. See src/kit/flags/stray.ts.
export const japanMast = { x: 17.2, z: -101.75 }
// Metres on the ground for one unit of each model. The fits left size and
// distance free. Plate VI gives both: a Swedish front of 9 m, 25.7 m from the
// Polish one, whose hall is 9.8 m wide.
export const size = { sweden: 0.84, poland: 0.945 }
// Along the axis of the Polish model, in its own units, from the lettered face:
// middle of the lantern and hall, wall and marble of the court, garden gate and
// mast. The section's own floor plan and plate VI give the lengths, and the
// three outside photographs fit them as well as they fitted a longer building.
export const polishPlan = { tower: -11.6, court: -19.7, statue: -23.68, gate: -29.5, mast: -33.76 }
// The covered walks round the court and what stands in it, from the section's
// own plan, A45681S and A45678S, which agree to a few centimetres.
export const polishWalk = {
  inner: 2.68, // court side of the posts, from the axis
  wall: 4.6, // inner face of the outer walls
  post: 0.345,
  posts: [-22.55, -25.02, -27.6], // middles, from the pavilion to the gate
  start: -19.85,
  across: -27.6,
  gate: [-1.34, 0.82], // posts on either side of the way in
  floor: 0.357,
  gravel: 0.24,
  statue: 0.05,
  tubs: [
    [2.34, -20.8],
    [-2.29, -20.9],
  ],
}
// In units of the Polish model.
export const forecourt = { gap: 27.2, shift: -0.2 }
// Sizes before the enlargement by `scale`, as fitted to A47212S.
// The official plan VI and the slanted air photograph A-144_0025 both give the
// ring a radius of 15.4 m, so everything first set out at 13.2 m grows by this.
export const gateGrowth = 1.167
export const gateRing = {
  scale: 1.17,
  radius: 11.28,
  side: 2.45,
  angles: [20, 55, 90, 125, 163],
  statue: [-0.22, 14.4],
}
// Tramway mast at the kerb, before the growth, to the right and forward of the ring.
export const gateMast = [12.4, 18.8]
// Pillars and rows of posts on both sides of the ring, before the growth.
export const gateEntrance = {
  // Middle of the first pillar from the axis, and the front of the pillars from
  // the middle of the ring. The left row stands nearer the square.
  left: { first: 17.1, out: 3.6 },
  right: { first: 17.39, out: 0 },
  pitch: 2.08,
  count: 5,
  wide: 1.02,
  deep: 1.45,
  tall: 3.4,
  posts: [1.3, 3.15, 5, 6.85, 8.7],
}
// The prow stands at the Concorde end of plot 68, x to its right and z ahead.
// Set back a little, so that its fountain meets the star drawn on the 1925 plan.
export const czechSite = {
  prow: 15.9,
  fountain: { x: 0.27, z: 14.9 },
  lawn: 4.7,
  kiosk: { x: -4.9, z: 4.4 },
  // Where the lines of sight of A45401S and A46201 cross.
  mast: { x: -3.98, z: 8.48 },
}

const box = (x: number, z: number, x0: number, x1: number, z0: number, z1: number, pad: number) =>
  x > x0 - pad && x < x1 + pad && z > z0 - pad && z < z1 + pad

// The iron gate stands open, as in A45411S, so the court can be entered.
const gateway = { x: -0.26, z: polishPlan.gate, half: 1.0, rise: 0.56 }
// Through the front door, the hall under the lantern and out to the court.
const hall = { z: polishPlan.tower, wall: 4.86, column: 3.96 }
function polishRooms(x: number, z: number, pad: number) {
  const u = Math.abs(x),
    d = z - hall.z
  // Steps and the folded leaves of the door.
  if (z > 0.05) return z < 1.6 && u < 3.55 - pad
  if (z > -0.95) return u < 0.76 - 0.75 * pad
  if (z > hall.z + hall.wall + 0.2) return u < 1.62 - pad
  if (Math.abs(d) <= hall.wall - 0.75 * pad) {
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4,
        out = x * Math.sin(a) + d * Math.cos(a),
        along = Math.abs(x * Math.cos(a) - d * Math.sin(a)),
        b = a + Math.PI / 8
      if (Math.hypot(x - hall.column * Math.sin(b), d - hall.column * Math.cos(b)) < 0.2 + pad * 0.65)
        return false
      if (k % 4 === 0) continue
      // Benches along four walls and a table along two. The corners beside them are free.
      const [half, deep] = k % 4 === 2 ? [1.05, 0.52] : [1.2, 0.65]
      if (out > hall.wall - pad * 0.6) return false
      if (along < half + pad * 0.5 && out > hall.wall - deep - pad * 0.5) return false
    }
    return true
  }
  if (z > hall.z) return u < 1.2 - pad
  if (z > polishPlan.court + 0.42) return u < 1.12 - pad
  return z > polishPlan.court - 1.38 && Math.abs(x + 0.05) < 0.87 - 0.75 * pad
}
function poland(x: number, z: number, pad: number) {
  const { court, gate, statue, mast } = polishPlan
  if (polishRooms(x, z, pad)) return false
  if (box(x, z, -4.7, 4.7, -1, 1.2, pad)) return true
  // Foot of the mast by the gate, and the box balls beside the front, whose outer twigs give way.
  if (Math.hypot(x + 5.26, z - mast) < 1.7 + pad) return true
  if (Math.hypot(x + 6.1, z + 0.7) < 0.45 + pad || Math.hypot(x - 6.1, z + 0.6) < 0.45 + pad) return true
  if (!box(x, z, -5.35, 5.35, gate - 1.9, -0.6, pad)) return false
  // Hall, outer walls of the court and the benches along them.
  const { inner, wall, post, posts, start, across } = polishWalk
  if (z > start - pad || Math.abs(x) > wall - pad) {
    if (z > gate - 0.6 - pad) return true
  }
  if (z > gate - 0.7 - pad && z < gate + 0.6 + pad)
    return Math.abs(x - gateway.x) > gateway.half - pad * 0.75
  // Boxes of geraniums, then the tubs and the marble in the court.
  if (z < gate - 0.4)
    return Math.abs(Math.abs(x - gateway.x) - 3.15) < 0.5 + pad && z > gate - 1.75 - pad
  return (
    Math.max(Math.abs(x - polishWalk.statue), Math.abs(z - statue)) < 0.66 + pad ||
    polishWalk.tubs.some(([a, b]) => Math.hypot(x - a, z - b) < 0.3 + pad) ||
    // Benches along the walls, then the posts.
    (Math.abs(x) > wall - 0.3 - pad && z > posts[2] + 0.2 - pad) ||
    posts.some((c) => box(Math.abs(x), z, inner, inner + post, c - post / 2, c + post / 2, pad)) ||
    polishWalk.gate.some((c) =>
      box(x, z, c - post / 2, c + post / 2, across - post / 2, across + post / 2, pad),
    )
  )
}
function sweden(x: number, z: number, pad: number) {
  // The rooms behind reach past the curved recess on each side.
  if (box(x, z, -5.3, 5.3, -21.8, -8.5, pad) || box(x, z, -5.5, 5.5, -3.1, -2.05, pad)) return true
  if (box(x, z, -5.4, 5.4, -8.55, -3.1, pad)) {
    const [r, c] = [2.87, 6.375]
    if (Math.hypot(Math.abs(x) - c, z + 5.8) > r - pad) return true
  }
  // Cauldrons beside the avenue door and the lamp on the river side.
  if (z < -2 && [-3.25, -8.35].some((q) => Math.hypot(x - 6.36, z - q) < 0.5 + pad)) return true
  if (Math.hypot(x + 4.72, z + 7.4) < 0.3 + pad) return true
  // End piers of the open portico, its two shafts, bowls and lamps.
  if (z < 0.8 && Math.abs(x) > 4.7 - pad && box(x, z, -5.5, 5.5, -2.1, 0.75, pad)) return true
  if (
    [1.952, 3.33, 4.35].some(
      (q, i) => Math.hypot(Math.abs(x) - q, z + [0.32, 0.3, 1.7][i]) < [0.27, 0.45, 0.2][i] + pad,
    )
  )
    return true
  // Basin, urn, bronze, benches, tubs and the row of geraniums.
  return (
    box(x, z, -2.45, 2.36, 2.55, 14.97, pad - 0.12) ||
    box(x, z, -1.01, 0.59, 16.06, 17.46, pad - 0.15) ||
    box(x, z, 7.5, 8.15, 1.7, 2.35, pad - 0.15) ||
    box(x, z, 7.5, 8.05, 8.3, 14.6, pad - 0.15) ||
    box(x, z, 7.75, 9.95, -3.25, -2.65, pad - 0.15) ||
    Math.hypot(x - 5.24, z - 21.2) < 0.41 + pad ||
    Math.hypot(x - 4.84, z - 10.5) < 0.13 + pad ||
    box(x, z, 4.32, 4.88, 5.65, 7.51, pad - 0.15) ||
    Math.hypot(x - 4.41, z - 9.73) < 0.3 + pad ||
    Math.hypot(x - 4.16, z - 8.9) < 0.26 + pad ||
    Math.hypot(x + 5, z - 21.2) < 0.41 + pad ||
    (box(x, z, -4.95, -4.57, 2.4, 14.95, pad - 0.2) &&
      [2.6, 4.6, 6.95, 9.5, 12.2, 14.75].some((q) => Math.hypot(x + 4.76, z - q) < 0.19 + pad))
  )
}
function japan(x: number, z: number, pad: number) {
  if (box(x, z, -5.15, 4.46, -9.8, 4.35, pad) || box(x, z, 4.4, 12, -11.9, 2.2, pad)) return true
  // Bamboo paling along the garden, taken as straight between its corners.
  const line = [[4.46, 4.2], ...paling]
  if (x < 4.46 - pad || x > 25.7 + pad || z < -12 - pad) return false
  const u = Math.min(25.6, Math.max(4.46, x))
  const i = Math.max(
    1,
    line.findIndex((p) => p[0] >= u),
  )
  const [a, b] = [line[i - 1], line[i]]
  return z < a[1] + ((b[1] - a[1]) * (u - a[0])) / (b[0] - a[0]) + pad
}
function czech(x: number, z: number, pad: number) {
  const { fountain: q, kiosk: k, mast } = czechSite
  if (box(x, z, -5.2, 5.2, -31.6, -9, pad) || box(x, z, -7.1, 7.1, -9.2, -3.7, pad)) return true
  // Porch posts at the west end of the hall.
  if (z < -32.5 && [2.5, 0.95].some((q) => Math.hypot(Math.abs(x) - q, z + 33.4) < 0.25 + pad))
    return true
  // Wedge of the prow over its square plinth.
  if (box(x, z, -3.62, 3.62, -5, -0.55, pad)) return true
  const [a, b] = [x - q.x, z - q.z]
  return (
    Math.abs(a) + Math.abs(b) < 2.15 + 1.4 * pad ||
    box(x, z, k.x - 1, k.x + 1, k.z - 1, k.z + 1, pad) ||
    Math.hypot(x - mast.x, z - mast.z) < 0.75 + pad
  )
}
function entrance(side: number, out: number, pad: number) {
  const { left, right, pitch, count, wide, deep, posts } = gateEntrance
  const { first, out: front } = side < 0 ? left : right
  out -= front
  const last = first + (count - 1) * pitch,
    u = Math.abs(side)
  if (box(u, out, first - wide / 2, last + wide / 2, -deep, 0, pad)) return true
  if (side < 0 && box(u, out, 13.2, first, 8.68, 8.72, pad)) return true
  const row = first + pitch * Math.min(count - 1, Math.max(0, Math.round((u - first) / pitch)))
  return box(u, out, row - 0.33, row + 0.33, posts[0] - 0.23, posts[posts.length - 1] + 0.23, pad)
}
function gate(x: number, z: number, pad: number) {
  x /= gateGrowth
  z /= gateGrowth
  pad /= gateGrowth
  if (entrance(-z, x, pad) || Math.hypot(-z - gateMast[0], x - gateMast[1]) < 0.26 + pad) return true
  x /= gateRing.scale
  z /= gateRing.scale
  pad /= gateRing.scale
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
      [2.55, 11.9],
      [6.5, 6.8],
      [8.6, 2.4],
    ].some(([a, b]) => Math.hypot(u - a, out - b) < 0.3 + pad)
  )
    return true
  return gateRing.angles.some((q) => {
    const d = ((a - q) * Math.PI) / 180
    return (
      Math.abs(r * Math.cos(d) - gateRing.radius) < gateRing.side / 2 + pad &&
      Math.abs(r * Math.sin(d)) < gateRing.side / 2 + pad
    )
  })
}
export const fittedCours = (p: Place) =>
  p.kind === 'gate' ||
  p.ref in outerPlots ||
  [
    '123',
    '124',
    '125',
    '126',
    '127',
    '64',
    '65',
    '66',
    '67',
    '68',
    '69',
    '70',
    '101',
    '72',
    '73',
    '103',
    '74',
  ].includes(p.ref) ||
  (p.ref === '62' && p.w > 35)

function local(x: number, z: number, cx: number, cz: number) {
  return [(x - cx) * cos + (z - cz) * sin, (z - cz) * cos - (x - cx) * sin]
}
const polishFront = sitePlan.find((p) => p.ref === '66')!.w / 2
// Poland faces west along its plot. Sweden looks back at it.
function polish(x: number, z: number) {
  const [u, v] = local(x, z, ...at('66'))
  return [v / size.poland, -(u + polishFront) / size.poland]
}
// Where Kuna's Rhythm stands: the middle of her block in poland.ts, and its top.
export const rhythm = (() => {
  const [cx, cz] = at('66')
  const u = -polishPlan.statue * size.poland - polishFront,
    v = polishWalk.statue * size.poland
  return { x: cx + u * cos - v * sin, y: 0.917 * size.poland, z: cz + u * sin + v * cos }
})()
// The Dutch front looks back at Poland, z = 0 at its front wall.
function dutch(x: number, z: number) {
  const [u, v] = local(x, z, ...at('67'))
  return [v, 34.31 / 2 - holland.east - u]
}
const provencal = (x: number, z: number) => local(x, z, provence.site.x, provence.site.z)
const swedish = ([px, pz]: number[]) =>
  [forecourt.shift - px, forecourt.gap - pz].map((v) => (v * size.poland) / size.sweden)

// Steps up to the Swedish portico and over the sill of the Polish gate.
export function coursHeight(x: number, z: number) {
  // The porch of the tourist pavilion.
  if (x > -36.1 && x < -31.32 && z > -164.7 && z < -159.05)
    return 0.13 * Math.min(1, (-159.05 - z) / 0.3, (-31.32 - x) / 0.3)
  // Its booking hall lies level with the porch.
  if (x > -36.8 && x < -31.9 && z > -190.2 && z <= -164.7) return 0.13
  if (x < -520 && x > -600 && z > -80 && z < 0) return maghrebHeight(x, z)
  if (x > 213.5 && x < 252 && z > -124 && z < -110) {
    const [u, v] = dutch(x, z)
    return hollandHeight(u, v)
  }
  if (x > 247 && x < 322 && z < -145 && z > -195) {
    const [u, v] = provencal(x, z)
    return provenceHeight(u, v)
  }
  if (x > 69 && x < 97 && z < -165 && z > -205) {
    const [u, v] = alpesFrame(x, z)
    return alpesHeight(u, v)
  }
  if (x > 76 && x < 104 && z < -124 && z > -148) {
    const [u, v] = limogesFrame(x, z)
    return limogesHeight(u, v)
  }
  if (x > 48 && x < 62 && z < -161 && z > -170) {
    const [u, v] = eleganceFrame(x, z)
    return eleganceHeight(u, v)
  }
  if (x < 148 || x > 230 || z < -128 || z > -98) return 0
  const p = polish(x, z)
  const ramp = (v: number, high: number, low: number) =>
    Math.min(1, Math.max(0, (low - v) / (low - high)))
  const sill = gateway.z - p[1]
  // Raised gravel in the court, and the walks one low step above it.
  const { inner, floor, gravel, across, post } = polishWalk
  const beside = Math.max(Math.abs(p[0]) - inner, across + post / 2 - p[1])
  const yard = gravel + (floor - gravel) * ramp(-beside, 0, 0.12)
  if (Math.abs(p[0] - gateway.x) < 2.8 && sill > -1.65 && sill < 0)
    return sill > -1.0 || Math.abs(p[0] - gateway.x) < 1.2
      ? size.poland * (yard + (gateway.rise - yard) * ramp(-sill, 0.87, 1.25))
      : size.poland * yard
  if (Math.abs(p[0] - gateway.x) < 2.8 && sill >= 0 && sill < 1.5)
    return size.poland * gateway.rise * ramp(sill, 0.75, 1.5)
  // Three treads up to the hall and one down to the court behind it.
  if (Math.abs(p[0]) < 5 && p[1] < 1.6 && p[1] > polishPlan.court - 1.18)
    return (
      size.poland *
      (p[1] > polishPlan.tower
        ? 0.34 * ramp(p[1], 0.95, 1.6)
        : yard + (0.34 - yard) * ramp(polishPlan.court - p[1], 0.68, 0.98))
    )
  if (Math.abs(p[0]) < 4.8 && p[1] <= polishPlan.court - 1.18 && sill < -0.3) return size.poland * yard
  const [u, v] = swedish(p)
  if (Math.abs(u) < 5 && v > -2.1 && v < 1.87) return size.sweden * 0.61 * ramp(v, 0.7, 1.87)
  // The landing on the river side and the steps to the shut door on the avenue.
  if (u < -3.4 && v > -9.4 && v < -3)
    return size.sweden * 0.53 * ramp(-u, 7.2, 7.5) * ramp(v, -3.45, -3.2)
  // The top step ends before the cauldrons, which stand one lower.
  if (u > 3.4 && v > -8.9 && v < -2.7)
    return size.sweden * 0.61 * ramp(u, 6.8, 7.7) * (2 / 3 + ramp(Math.abs(v + 5.8), 1.9, 2.1) / 3)
  return 0
}

export function coursHit(p: Place, x: number, z: number, pad: number) {
  if (p.ref === '124') return maghrebHit(x, z, pad)
  if (p.ref === '126') return asieHit(x, z, pad)
  if (p.ref === '127') return colonialHit(x, z, pad)
  if (p.ref === '125') return africaHit(x, z, pad)
  if (p.ref === '123') return hallHit(x, z, pad)
  if (p.ref in outerPlots) return outerHit(p.ref, x, z, pad)
  if (p.ref === '62') {
    if (Math.hypot(x - japanMast.x, z - japanMast.z) < 0.3 + pad) return true
    const [u, v] = local(x, z, japanSite.x, japanSite.z)
    return japan(u, v, pad)
  }
  const [u, v] = local(x, z, p.x, p.z)
  if (p.kind === 'gate') return gate(u, v, pad)
  if (p.ref === '64') return monacoHit(-u, -v - 6.1, pad)
  if (p.ref === '67') {
    const [q, r] = dutch(x, z)
    return hollandHit(q, r, pad)
  }
  if (p.ref === '69') {
    const [u, v] = provencal(x, z)
    return provenceHit(u, v, pad)
  }
  if (p.ref === '74') {
    const [u, v] = limogesFrame(x, z)
    return limogesHit(u, v, pad)
  }
  if (p.ref === '72') {
    const [u, v] = closFrame(x, z)
    return closHit(u, v, pad)
  }
  if (p.ref === '73') {
    const [u, v] = ringuetFrame(x, z)
    return ringuetHit(u, v, pad)
  }
  if (p.ref === '103') {
    const [u, v] = eleganceFrame(x, z)
    return eleganceHit(u, v, pad)
  }
  if (p.ref === '101') {
    const [u, v] = alpesFrame(x, z)
    return alpesHit(u, v, pad)
  }
  if (p.ref === '70') {
    const [u, v] = francheFrame(x, z)
    return francheHit(u, v, pad)
  }
  if (p.ref === '68') return czech(-v, u - czechSite.prow, pad)
  const [px, pz] = polish(x, z)
  if (p.ref === '66') return poland(px, pz, pad)
  const [sx, sz] = swedish([px, pz])
  return sweden(sx, sz, pad / size.sweden)
}

// Solid parts only, for hiding a camera marker behind a building. The gardens,
// open court and ring of piers let one show through.
const solid = (p: number[], x: number, z: number, w: number, d: number, h: number) => ({
  x: p[0] + x * cos - z * sin,
  z: p[1] + z * cos + x * sin,
  w,
  d,
  h,
  rot: -5.71,
})
const plot = [...at('66')],
  japan0 = [japanSite.x, japanSite.z]
// From one distance behind the lettered face to another, in the model's units.
const polishWall = (from: number, to: number, x: number, d: number) => {
  const k = size.poland
  return solid(plot, (-k * (from + to)) / 2 - polishFront, k * x, k * (from - to), k * d, 5.7)
}
const hallWall = {
  x: horticulture.box.x,
  z: horticulture.box.z,
  w: horticulture.long,
  d: 2 * horticulture.half,
  h: 5,
  rot: horticulture.bearing,
}
export const coursWalls = [
  hallWall,
  // Poland, open along its axis and in the painted hall.
  ...[-1, 1].flatMap((s) => [
    polishWall(-0.5, polishPlan.court, s * 5.1, 0.5),
    polishWall(-0.5, hall.z + hall.wall, s * 3.5, 3.6),
    polishWall(hall.z - hall.wall, polishPlan.court, s * 3.25, 4.1),
  ]),
  solid(plot, -31.89 - polishFront, -forecourt.shift, 10.5, 9.1, 5.9),
  // The Dutch hall, open at the porch.
  ...[-1, 1].map((s) => solid([...at('67')], 9.5, s * 3.3, 12, 4.4, 9.5)),
  solid([...at('68')], -4.3, 0, 22.5, 10.4, 8.9),
  solid([...at('68')], 10.7, 0, 7.5, 7.2, 9.1),
  solid([...at('64')], 0, -2.35, 12.2, 7.5, 7.8),
  solid([...at('64')], 0, 2.5, 12, 2.2, 3.9),
  // Provence: arcade, range, gallery and house.
  ...[
    [-12.6, -0.23, 11, 0.5, 4.8],
    [-13, -10.9, 11.8, 8, 4.4],
    [12.85, -10, 25.7, 8, 7],
    [36.4, -5.5, 12.8, 11, 7.4],
    [40.6, -13, 4.2, 4.8, 10],
    [48.5, -34.3, 8.6, 7, 7.9],
  ].map(([u, v, w, d, h]) => solid([provence.site.x, provence.site.z], u, v, w, d, h)),
  // Alpes-Maritimes.
  ...alpes.rooms.map(([u0, v0, u1, v1, h]) =>
    solid([alpes.site.x, alpes.site.z], (u0 + u1) / 2, (v0 + v1) / 2, u1 - u0, v1 - v0, h),
  ),
  // Élégance: the hall, the room behind it and the block over the porch.
  ...eleganceSolids,
  ...northSolids,
  // Limoges: the hall, the low room behind it and the carved pier.
  solid([limoges.site.x, limoges.site.z], -7.05, 0, 8.3, 11.2, 6.4),
  solid([limoges.site.x, limoges.site.z], -16.3, 0, 10.2, 10.7, 4.5),
  solid([limoges.site.x, limoges.site.z], -0.3, 0.1, 0.8, 3.6, 4.2),
  // The tiled kiosk north of it.
  solid([limoges.site.x, limoges.site.z], limoges.kiosk.x, limoges.kiosk.z, 3.6, 3.6, 2.7),
  // Franche-Comté, open through the hall.
  ...[-1, 1].map((s) => solid([franche.site.x, franche.site.z], s * 10.4, 0, 9, 9.2, 5)),
  solid(japan0, 4.57, -4.2, 9.15, 8.4, 8),
  solid(japan0, -2.1, -7.08, 4.2, 2.5, 3.6),
  solid(japan0, 11.5, -5.65, 11.4, 6.1, 3.7),
]
