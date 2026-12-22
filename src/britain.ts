import { bays, fountainSill } from './britishSide.ts'
import { lobby, portal } from './britishPortal.ts'
import type { StandardPlanting } from './clippedCrown.ts'
import { britishArms } from './britishArms.ts'
import { beam, both, box, drum, group, oval, trim, relief } from './kit.ts'
import type { Place } from './model.ts'
import { britishPots, sites, chairs, lampSite, mastSite, type Vessel } from './britainGarden.ts'
export { britishTrees } from './britainGarden.ts'
import * as T from 'three'

// Easton & Robertson, Architects' Journal, 20 Aug 1924 pp. 266 and 269.
// Use the competition plan for the broad hall and narrower gallery. A45534
// and A45536 supersede the competition rendering for the entrance itself.
const plaster = 0xf2e9d9,
  bronze = 0x70553d,
  gilt = 0xc19a60,
  base = 0xded4c2,
  lead = 0x3a3735

// Local +z faces out of the entrance. The arch is elliptical on the plates.
function arch(rx: number, ry: number, spring: number, z: number, w: number, depth: number, c: number) {
  for (let i = 0; i < 24; i++) {
    const a = (Math.PI * i) / 24,
      b = (Math.PI * (i + 1)) / 24
    beam(
      rx * Math.cos(a),
      spring + ry * Math.sin(a),
      z,
      rx * Math.cos(b),
      spring + ry * Math.sin(b),
      z,
      depth,
      w,
      c,
    )
  }
}

function height(w: number, vessel: Vessel) {
  return w * (vessel === 'crate' ? 0.82 : 0.94)
}

// The front plate distinguishes thin wire backs and crossed folding chairs.
// The following positions use the chairs visible clear of their neighbours.
function seats() {
  function chair(x: number, z: number, angle: number, folding: boolean) {
    const c = folding ? 0x846545 : 0x47423b
    group(x, 0, z, angle, () => {
      for (const s of both) {
        const a = s * 0.193
        beam(a, 0, 0.213, a, folding ? 0.803 : 0.56, folding ? -0.27 : 0.185, 0.016, 0.015, c)
        if (folding) beam(a, 0, -0.212, a, 0.434, 0.182, 0.015, 0.016, c)
        else {
          beam(a, 0, -0.2, a, 0.775, -0.212, 0.016, 0.015, c)
          beam(a, 0.56, 0.185, a, 0.59, -0.213, 0.016, 0.014, c)
          beam(a, 0.777, -0.214, a * 0.819, 0.815, -0.238, 0.016, 0.015, c)
        }
      }
      if (folding) {
        for (const y of [0.736, 0.802]) box(0, y, -0.256, 0.391, 0.047, 0.021, c)
      } else {
        beam(-0.164, 0.815, -0.241, 0.164, 0.815, -0.241, 0.016, 0.015, c)
        beam(-0.192, 0.75, -0.215, 0.192, 0.75, -0.215, 0.016, 0.015, c)
        for (let i = -2; i <= 2; i++)
          beam(i * 0.055, 0.427, -0.18, i * 0.067, 0.755, -0.22, 0.011, 0.012, c)
      }
      for (let i = 0; i < 6; i++) box(0, 0.424, -0.174 + 0.07 * i, 0.406, 0.019, 0.058, c)
    })
  }
  for (const [x, z, b, f] of chairs) chair(x, z, b, Boolean(f))
}

// One end of the lamp verge is round, the other is square. Metres from the lamp.
const verge0 = -4.1,
  nose0 = -0.1,
  half = 1.75
function rim(t: number): [number, number, number] {
  const straight = nose0 - verge0,
    arc = Math.PI * half
  const s = t * (2 * straight + arc)
  if (s < straight) return [verge0 + s, half, 0]
  if (s > straight + arc) return [nose0 - (s - straight - arc), -half, 0]
  const a = (s - straight) / half
  return [nose0 + half * Math.sin(a), half * Math.cos(a), (-a * 180) / Math.PI]
}
function nose() {
  const shape = new T.Shape()
  shape.moveTo(verge0, -half)
  shape.lineTo(nose0, -half)
  shape.absarc(nose0, 0, half, -Math.PI / 2, Math.PI / 2, false)
  shape.lineTo(verge0, half)
  shape.closePath()
  const g = new T.ExtrudeGeometry(shape, { depth: 0.112, bevelEnabled: false, curveSegments: 14 })
  return g.rotateX(-Math.PI / 2)
}
// Estimate pavement positions from the verge endpoints in A45534 and A45536.
function verge() {
  group(lampSite.x, 0, lampSite.z, 0, () => {
    // Rough stones ring a verge with a rounded nose (A45534).
    relief('verge-island', nose, 0, 0, 0, 1, 1, 1, base)
    for (let i = 0; i < 46; i++) {
      const [x, z, turn] = rim(i / 46)
      group(x, 0, z, turn, () =>
        box(
          0,
          -0.02,
          0,
          0.27 + 0.03 * Math.sin(i * 7),
          0.145 + 0.018 * Math.sin(i * 11),
          0.17,
          i % 3 ? 0xcfc4ad : 0xbdb29c,
        ),
      )
    }
    // Tall square plinth, sloping shoulder and a narrow metal neck.
    relief(
      'verge-post',
      () => {
        const g = new T.CylinderGeometry(1, 1, 1, 4, 5)
        const p = g.attributes.position
        for (let i = 0; i < p.count; i++) {
          const j = Math.round((0.5 - p.getY(i)) * 5)
          const r = [0.112, 0.132, 0.164, 0.207, 0.282, 0.309][j]
          p.setXYZ(i, p.getX(i) * r, [8.746, 7.948, 7.82, 1.864, 1.71, 0.118][j], p.getZ(i) * r)
        }
        const post = g.rotateY(Math.PI / 4).toNonIndexed()
        post.computeVertexNormals()
        return post
      },
      lampSite.shaft,
      0,
      0,
      1,
      1,
      1,
      base,
    )
  })
  group(mastSite.x, 0, mastSite.z, 0, () => {
    box(1.04, 0, 0, 5.12, 0.165, 2.26, base)
    drum(0, 0.165, 0, 0.219, 0.315, lead, 12)
    drum(0, 0.48, 0, 0.161, 17.58, 0x68584f, 12, 0.583)
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6
      drum(0.166 * Math.sin(a), 0.48, 0.166 * Math.cos(a), 0.026, 2.041, 0xaf8952, 6)
    }
  })
}
function upperTrim() {
  for (const s of both) {
    // Arch, lower swag and pendant return continuously around the corner.
    const sample = (v: number) => {
      const d = v * (2.2 + 0.65 * Math.PI + 7.4)
      const a = Math.max(0, Math.min(Math.PI / 2, (d - 2.2) / 1.3))
      const x = Math.min(6.2, 4 + d) + 1.315 * Math.sin(a)
      const z = -3.1 + 1.315 * Math.cos(a) - Math.max(0, d - 2.2 - 0.65 * Math.PI)
      return [s * x, z, a]
    }
    for (let j = 0; j < 13; j++) {
      for (let k = 0; k < 7; k++) {
        const [x, z] = sample((j + k / 7) / 13),
          [u, v] = sample((j + (k + 1) / 7) / 13)
        const y = (n: number) => 11.167 + 0.306 * Math.sin((Math.PI * n) / 7)
        beam(x, y(k), z, u, y(k + 1), v, 0.019, 0.024, bronze)
        const h = (n: number) => 11.058 - 0.102 * Math.sin((Math.PI * n) / 7)
        beam(x, h(k), z, u, h(k + 1), v, 0.017, 0.019, 0xa88e62)
      }
      for (let k = 0; k < 7; k++) {
        if (s < 0 || (j >= 6 && j < 12)) continue
        const [x, z, da] = sample((j + k / 7) / 13),
          [u, v, db] = sample((j + (k + 1) / 7) / 13)
        const h = (n: number) => 1.046 + 0.088 * (1 - n / 7) ** 5 + 0.061 * (n / 7) ** 3
        beam(
          x + s * 0.041 * Math.sin(da),
          h(k),
          z + 0.041 * Math.cos(da),
          u + s * 0.041 * Math.sin(db),
          h(k + 1),
          v + 0.041 * Math.cos(db),
          0.023,
          0.033,
          0x544d45,
        )
      }
      const [q, r] = sample(j / 13)
      beam(q, 11.061, r, q, 10.781, r, 0.025, 0.023, bronze)
      const [x, z, a] = sample((j + 0.5) / 13)
      group(x, 0, z, (-s * a * 180) / Math.PI, () => {
        for (const n of both) box(n * 0.104, 11.29, 0, 0.137, 0.115, 0.031, 0xc9b187, 0, 0, Math.PI / 4)
        box(0, 11.22, 0, 0.154, 0.157, 0.031, 0xc9b187, 0, 0, Math.PI / 4)
      })
    }
  }
}

function standards() {
  for (const [x, z, , , vessel] of sites) {
    const floor = vessel === 'sill' ? 1 : 0
    group(x, floor, z, vessel === 'crate' ? 35 : 0, () => {
      if (vessel === 'blue') {
        box(0, 0, 0, 0.54, 0.37, 0.54, base)
        drum(0, 0.37, 0, 0.32, 0.05, 0x506065, 8)
        drum(0, 0.42, 0, 0.36, 0.37, 0x758c9c, 8, 1.1)
        drum(0, 0.455, 0, 0.376, 0.046, 0x617784, 8)
        drum(0, 0.753, 0, 0.402, 0.037, 0x627e90, 8)
        drum(0, 0.79, 0, 0.401, 0.068, 0x9aaeb6, 8)
        for (let i = 0; i < 8; i++) {
          group(0, 0, 0, i * 45, () => {
            box(0, 0.509, 0.351, 0.237, 0.212, 0.017, 0x829daa, 0, 0.083)
            box(0, 0.561, 0.361, 0.073, 0.084, 0.012, 0x9bb2bb, 0, 0.083, Math.PI / 4)
          })
        }
        drum(0, 0.835, 0, 0.359, 0.025, 0x372b22, 8)
      } else if (vessel === 'sill') {
        // A45534 and A45536 constrain the rim to about 0.55 m across
        // the flats. The back corners must also clear the splayed reveal.
        drum(0, 0, 0, 0.26, 0.35, 0x665952, 4, 1.286)
        drum(0, 0.35, 0, 0.342, 0.043, 0x999082, 4)
        drum(0, 0.393, 0, 0.375, 0.043, 0xe3d9bd, 4)
        drum(0, 0.432, 0, 0.321, 0.008, 0x382d24, 4)
        drum(0, 0.025, 0, 0.275, 0.026, 0xa79580, 4)
        for (const side of [0, 90, 180, 270])
          group(0, 0, 0, side, () => {
            box(0, 0.205, 0.224, 0.093, 0.093, 0.018, base, 0, 0.14, Math.PI / 4)
            box(0, 0.227, 0.238, 0.052, 0.052, 0.017, bronze, 0, 0.14, Math.PI / 4)
            box(0, 0.115, 0.208, 0.021, 0.099, 0.018, base, 0, 0.14)
          })
      } else {
        box(0, 0.046, 0, 0.495, 0.426, 0.495, 0xba9d69)
        box(0, 0.452, 0, 0.528, 0.048, 0.528, 0x8b764d)
        box(0, 0.476, 0, 0.442, 0.03, 0.442, 0x382d24)
        for (const side of [0, 90, 180, 270]) {
          group(0, 0, 0, side, () => {
            box(0.232, 0, 0.232, 0.048, 0.5, 0.048, 0x8d7d5b)
            box(0, 0.234, 0.25, 0.132, 0.13, 0.016, 0x544e47)
            for (const sign of both) box(0.042 * sign, 0.274, 0.264, 0.018, 0.066, 0.026, 0xb3a689)
            box(0, 0.26, 0.275, 0.101, 0.021, 0.017, 0xc9bc9d)
          })
        }
      }
    })
  }
}

export function britishPlanting(plant: StandardPlanting) {
  plant(
    'Britain',
    sites.map(([, , top, width, vessel], i) => {
      const { x, z } = britishPots[i]
      const soil = vessel === 'blue' ? 0.835 : vessel === 'sill' ? 1.432 : 0.476
      return { x, z, top, width, height: height(width, vessel), angle: 2.72 * i + 1.67045, soil }
    }),
  )
}

function entrance() {
  britishArms()
  // The fifth tread meets the inset floor in hallBase.
  for (let i = 0; i < 4; i++)
    box(0, 0, (-0.05 - 0.35 * i) / 2, 5.7 - 0.25 * i, (i + 1) * 0.2, 3.55 - 0.35 * i, base)
  for (const s of both) {
    box(3.155 * s, 0, -0.9, 1.69, 12.47, 1.8, plaster)
    box(3.155 * s, 0, -0.9, 1.7, 1, 1.84, base)
    box(2.325 * s, 1, -0.9, 0.048, 5.58, 1.8, 0xc3aa84)
    for (let i = 0; i < 4; i++) box(4 * s, 1, -0.075 - i * 0.47, 0.14, 11.47, 0.155, plaster, 45)
  }

  // A recessed, open arch. Narrow vertical spandrel sections stop above
  // the curved soffit, which returns all the way to the inner screen.
  for (let i = 0; i < 48; i++) {
    const a = (Math.PI * i) / 48,
      b = (Math.PI * (i + 1)) / 48
    const l = 2.31 * Math.cos(b),
      r = 2.31 * Math.cos(a)
    const y = 6.58 + 3.07 * Math.max(Math.sin(a), Math.sin(b))
    box((l + r) / 2, y, -0.9, r - l, 12.47 - y, 1.8, plaster)
  }
  arch(2.39, 3.15, 6.58, -0.9, 0.16, 1.796, plaster)

  arch(2.36, 3.12, 6.58, 0, 0.08, 0.12, base)
  for (const sign of both) box(sign * 2.36, 1, 0, 0.08, 5.58, 0.12, base)
  portal()
}

// One exposed surface at the 1 m datum. The former hall slabs and top
// step extended through the dark finish, causing flicker at the doorway.
function hallBase(radius: number) {
  const { front, rear, half, finish } = lobby
  const back = -10.5 - radius
  const stepBack = -1.8
  const jamb = 3.155 - 1.7 / 2
  const slab = (left: number, right: number, a: number, b: number, h = 1) =>
    box((left + right) / 2, 0, (a + b) / 2, right - left, h, b - a, base)

  slab(-2.35, 2.35, 0.02, 0.35)
  slab(-jamb, jamb, front, 0.02)
  slab(-half, half, back, rear)
  slab(-half, half, rear, front, 1 - finish)
  box(0, 1 - finish, (rear + front) / 2, 2 * half, finish, front - rear, 0x564537)
  slab(-jamb, -half, stepBack, front)
  slab(half, jamb, stepBack, front)
  slab(-6.2, -half, back, stepBack)
  slab(half, 6.2, back, stepBack)

  // The south return carries a flush ceramic sill under the fountain.
  const { centre, half: span, plane, inset } = fountainSill
  const outer = 6.2 + radius
  const inner = plane - inset
  slab(6.2, outer, -10.5, -3.1)
  slab(-outer, -6.2, -10.5, centre - span)
  slab(-outer, -6.2, centre + span, -3.1)
  slab(-outer, -inner, centre - span, centre + span, 0.97)
  slab(-inner, -6.2, centre - span, centre + span)
}

function hall() {
  // Rounded shoulders of the 15 by 10 metre entrance hall.
  for (const [y, h, r, c] of [
    [0, 1, 1.34, base],
    [1, 10.49, 1.3, plaster],
    [11.49, 0.13, 1.39, trim],
  ]) {
    // Open the hall behind the door down to the measured sill.
    if (y === 0) hallBase(r)
    else if (y === 1) {
      for (const [w, d] of [
        [12.4, 7.4 + 2 * r],
        [12.4 + 2 * r, 7.4],
      ]) {
        const side = (w - 3.24) / 2
        for (const sign of both) {
          if (sign === 1 || w === 12.4) box((1.62 + side / 2) * sign, y, -6.8, side, h, d, c)
          else {
            // Recess the south niche into the hall, leaving the shoulder trims intact.
            box(-4.34, y, -6.8, 5.44, h, d, c)
            for (const dir of both) box(-7.28, y, -6.8 + dir * 2.484, 0.44, h, 2.432, c)
            box(-7.28, 8.014, -6.8, 0.44, 11.49 - 8.014, 2.536, c)
          }
        }
        box(0, 6, -6.8, 3.24, h - 5, d, c)
        box(0, 1, -6.8 - d / 2 + 1, 3.24, 5, 2, c)
      }
    } else {
      box(0, y, -6.8, 12.4, h, 7.4 + 2 * r, c)
      box(0, y, -6.8, 12.4 + 2 * r, h, 7.4, c)
    }
    for (const s of both) for (const t of both) drum(s * 6.2, y, -6.8 + t * 3.7, r, h, c, 24)
  }
  // The masts flank the opening. See britishSide for the ceramic lining.
  group(-7.5, 0, -7, 90, () => {
    for (const s of both) {
      drum(s * 2.7, 0.43, 0.33, 0.092, 15.83, bronze, 10, 0.415)
      oval(s * 2.7, 16.251, 0.33, 0.176, 0.176, 0.176, gilt)
      box(s * 2.7, 0, 0.33, 0.46, 0.55, 0.46, base)
    }
  })
}

// The A45536 roof edge cuts the lantern below its arched panels. At
// the current front plane its height is 13.65 m. A46152S separates the
// stepped bands and square knots from the nearer gallery coping.
function concertHall(width: number) {
  box(0, 8.85, -36, 11.6, 4.8, 11.5, plaster)
  const band = 0xd4be94
  const joint = (x: number, y: number) => {
    box(x, y - 0.132, -30.241, 0.264, 0.264, 0.03, band)
    box(x, y - 0.055, -30.226, 0.11, 0.11, 0.011, 0xe5d8bd)
  }
  // Stop the band where it passes out of sight behind the coping.
  const span = 0.98,
    rise = 0.668
  for (let j = 0; j < 4; j++) {
    const x = -4.2 + j * span,
      y = 11.273 + j * rise
    box(x + span / 2, y - 0.058, -30.246, span, 0.116, 0.013, band)
    const drop = j === 0 ? 1.164 : rise
    box(x, y - drop, -30.246, 0.116, drop, 0.013, band)
    joint(x, y)
    joint(x + span, y)
  }
  box(-0.28, 12.609, -30.246, 0.116, rise, 0.013, band)
  joint(-0.28, 12.609)
  box(0.179, 12.551, -30.246, 0.918, 0.116, 0.013, band)
  // The pale cap projects above a shadow line. Its outer edge follows
  // the four bays and stops short of the higher hall.
  box(0, 9.02, -20.2, width, 0.145, 16.8, plaster)
  box(0, 9.165, -20.2, width + 0.071, 0.074, 16.8, 0x796e58)
  box(0, 9.239, -20.2, width + 0.22, 0.125, 16.8, trim)
}

export function britain(p: Place) {
  group(p.w / 2 - 1.75, 0, 0, -90, () => {
    const length = p.w - 1.75
    box(0.189, 0, -(length + 11.8) / 2, p.d - 0.378, 8.85, length - 11.8, plaster)
    box(0, 8.85, -(length + 11.8) / 2, p.d, 0.17, length - 11.8, plaster)
    const strip = (a: number, b: number, y: number, h: number) =>
      box(-p.d / 2 + 0.189, y, (a + b) / 2, 0.378, h, b - a, plaster)
    let start = -length
    for (const z of bays) {
      strip(start, z - 0.9, 0, 8.85)
      strip(z - 0.9, z + 0.9, 0, 1.938)
      strip(z - 0.9, z + 0.9, 7.04, 1.81)
      start = z + 0.9
    }
    // The last window returns into the entrance wall at z = −11.8.
    concertHall(p.d)
    for (const z of [-4.3, -9.7]) {
      drum(7.83, 0, z, 0.089, 16.26, bronze, 10, 0.415)
      oval(7.83, 16.251, z, 0.176, 0.176, 0.176, gilt)
    }
    hall()
    entrance()
    verge()
    upperTrim()
    standards()
    seats()
  })
}
