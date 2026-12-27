import { chair } from '../../kit/furniture/index.ts'
import { fountainSill } from './side.ts'
import { lobby, portal } from './portal.ts'
import type { StandardPlanting } from '../../plants/clippedCrown.ts'
import { grow } from '../../plants/bedding.ts'
import { britishArms } from './arms.ts'
import { beam, both, box, drum, group, groundForm, oval, trim, relief } from '../../kit/kit.ts'
import type { Place } from '../../world/model.ts'
import { britishPots, pillars, sites, chairs, lampSite, mastSite, type Vessel } from './garden.ts'
export { britishTrees } from './garden.ts'
import * as T from 'three'

// Easton & Robertson, Architects' Journal, 20 Aug 1924 pp. 266 and 269.
// Use the competition plan for the broad hall and narrower gallery. A45534
// and A45536 supersede the competition rendering for the entrance itself.
const plaster = 0xf2e9d9,
  bronze = 0x70553d,
  gilt = 0xc19a60,
  base = 0xded4c2,
  lead = 0x3a3735

function height(w: number, vessel: Vessel) {
  return w * (vessel === 'crate' ? 0.82 : 0.94)
}

// The front plate distinguishes thin wire backs and crossed folding chairs.
// The following positions use the chairs visible clear of their neighbours.
function seats() {
  for (const [x, z, b, f] of chairs) chair(f ? 'slat' : 'arm', x, z, b + 180, 0)
}

// The lamp's island. A45534 shows its northern end. The southern one, behind the
// margin of the plate, is inferred to be as round. Metres from the lamp.
const verge0 = -0.9,
  nose0 = -0.1,
  half = 1.75
function rim(t: number): [number, number, number] {
  const straight = nose0 - verge0,
    arc = Math.PI * half
  const s = (t * 2 * (straight + arc)) % (straight + arc),
    back = t >= 0.5 ? -1 : 1,
    end = back > 0 ? nose0 : verge0
  if (s < straight) return [end - back * (straight - s), back * half, 0]
  const a = (s - straight) / half
  return [end + back * half * Math.sin(a), back * half * Math.cos(a), (-a * 180) / Math.PI]
}
function nose() {
  const shape = new T.Shape()
  shape.moveTo(verge0, -half)
  shape.lineTo(nose0, -half)
  shape.absarc(nose0, 0, half, -Math.PI / 2, Math.PI / 2, false)
  shape.absarc(verge0, 0, half, Math.PI / 2, (3 * Math.PI) / 2, false)
  shape.closePath()
  const g = new T.ExtrudeGeometry(shape, { depth: 0.112, bevelEnabled: false, curveSegments: 14 })
  return g.rotateX(-Math.PI / 2)
}
// Estimate pavement positions from the verge endpoints in A45534 and A45536.
function verge() {
  group(lampSite.x, 0, lampSite.z, 0, () => {
    // Rough grey stones ring a verge with a rounded nose, set close, and the road's
    // gravel lies level with them (A45534).
    relief('verge-island', nose, 0, 0, 0, 1, 1, 1, base)
    groundForm('verge-gravel', () => nose().scale(0.97, 1, 0.97).translate(0, 0.006, 0), 0xcdc8c1)
    for (let i = 0; i < 44; i++) {
      const [x, z, turn] = rim(i / 44)
      group(x, 0, z, turn, () =>
        box(
          0,
          -0.02,
          0,
          0.287 + 0.004 * Math.sin(i * 7),
          0.143 + 0.007 * Math.sin(i * 11),
          0.17 + 0.012 * Math.sin(i * 5),
          [0xc6c0b4, 0xbab4a9, 0xd0cabe, 0xb3aea4][(i * 7) % 4],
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
const rose = 0xe2cbb4
function standards() {
  for (const [x, z, , , vessel] of [...sites, ...pillars]) {
    const floor = vessel === 'sill' ? 1 : 0
    const turn = vessel === 'crate' ? 35 : vessel === 'sill' && x < 0 ? 40 : 0
    group(x, floor, z, turn, () => {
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
        // A square chest of lead grey, .52 m across the rim, on the scan of A45534: pale lip,
        // black band, a body drawn in towards the foot and a rose on every face. The left one
        // stands turned, so two of its faces show.
        drum(0, 0.03, 0, 0.312, 0.05, 0x757575, 4)
        drum(0, 0.075, 0, 0.3, 0.255, 0x7f7f80, 4, 1.13)
        drum(0, 0.33, 0, 0.35, 0.058, 0x3f3e42, 4)
        drum(0, 0.386, 0, 0.368, 0.05, 0xe3d9bd, 4)
        drum(0, 0.434, 0, 0.321, 0.008, 0x382d24, 4)
        for (const side of [0, 90, 180, 270])
          group(0, 0, 0, side, () => {
            for (const s of both) box(0.158 * s, 0, 0.2, 0.12, 0.04, 0.03, 0x757575)
            for (let i = 0; i < 6; i++) box(-0.19 + 0.076 * i, 0.312, 0.236, 0.05, 0.03, 0.012, 0x3f3e42)
            for (const s of both) box(0.024 * s, 0.31, 0.25, 0.036, 0.036, 0.016, rose, 0, 0, 0.6)
            box(0, 0.225, 0.236, 0.062, 0.062, 0.018, rose, 0, 0.07, Math.PI / 4)
            box(0, 0.244, 0.246, 0.03, 0.03, 0.012, 0x7f7f80, 0, 0.07, Math.PI / 4)
            box(0, 0.17, 0.226, 0.022, 0.07, 0.016, rose, 0, 0.07, 0.15)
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
      // Each just inside its cap of earth.
      const soil = vessel === 'blue' ? 0.835 : vessel === 'sill' ? 1.436 : 0.476
      return { x, z, top, width, height: height(width, vessel), angle: 2.72 * i + 1.67045, soil }
    }),
  )
  // Two leaders to each, one shorter, so the pillar thins out to a loose tip.
  pillars.forEach(([, , top, width], i) => {
    const { x, z } = britishPots[sites.length + i]
    const [y, wide] = [0.476, width / 1.9]
    grow(
      'laurel',
      [1, 0.7].map((share, k) => ({
        x: x + 0.05 * k,
        y,
        z: z - 0.04 * k,
        size: wide * (0.8 + 0.35 * k),
        height: ((top - y) / 2.4) * share,
        turn: 2 * i + 3 * k,
      })),
    )
  })
}

function entrance() {
  britishArms()
  // The fifth tread meets the inset floor in hallBase.
  for (let i = 0; i < 4; i++)
    box(0, 0, (-0.05 - 0.35 * i) / 2, 5.7 - 0.25 * i, (i + 1) * 0.2, 3.55 - 0.35 * i, base)
  // The plaster front stands in body.ts.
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
  // Floors behind the plaster shell, which stands in body.ts.
  hallBase(1.34)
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
  for (const s of both) {
    const x = s * (width / 2 - 0.25)
    box(x, 8.85, -20.2, 0.5, 0.315, 16.8, plaster)
    box(x + s * 0.018, 9.165, -20.2, 0.536, 0.074, 16.8, 0x796e58)
    box(x + s * 0.055, 9.239, -20.2, 0.61, 0.125, 16.8, trim)
  }
}

export function britain(p: Place) {
  group(p.w / 2 - 1.75, 0, 0, -90, () => {
    const length = p.w - 1.75
    // Dark core of the hall for concerts and of the lower rooms behind it. The walls are plaster.
    const rear = -30.1,
      back = -41.75
    box(0, 0, (rear + back) / 2, p.d - 0.76, 8.8, rear - back - 0.2, 0x4b4640)
    box(0, 0, (back - length + 1.4) / 2, 9.8, 6.6, length + back - 1.4, 0x4b4640)
    // Floor of the gallery. Its rooms are in rooms.ts.
    box(0, 0, (rear - 11.84) / 2, p.d - 0.76, 1, -11.84 - rear, 0x4b4640)
    concertHall(p.d)
    for (const z of [-4.3, -9.7]) {
      drum(7.83, 0, z, 0.089, 16.26, bronze, 10, 0.415)
      oval(7.83, 16.251, z, 0.176, 0.176, 0.176, gilt)
    }
    hall()
    entrance()
    verge()
    standards()
    seats()
  })
}
