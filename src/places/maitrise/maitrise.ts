import { seated } from './maitriseCrest.ts'
import { ExtrudeGeometry, Path, Shape, Vector2 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { box, backedPane, beam, relief, drum, finish, group, both } from '../../kit/kit.ts'
import { inscribe } from '../../kit/signs/relief.ts'
import { caseTitle, endTitle, porchTitle } from '../../kit/signs/lafayette.ts'
import { frontGlass, reed } from './maitriseGlass.ts'
import {
  ascendingLight,
  band,
  creeper,
  curtained,
  featherLight,
  frame,
  parasol,
  rambler,
  roseColumn,
  roseOver,
  roseRow,
  post,
  rim,
  showcase,
  windowRow,
} from './maitriseGoods.ts'
import { mainFlight, sideCentre, sideToe, sideRun, porch, vestibule } from './maitriseSites.ts'

// White veined marble outside, a net-veined brown one inside the porches, and
// smooth white plaster above. A47095 and plate 194.
const marble = 0xf0ece2,
  crackled = 0xcfc6b4,
  white = 0xf3efe5,
  grille = 0x53473a,
  gilt = 0xb99654,
  // Where two pieces of the marble meet and little of the sky comes in.
  groove = 0xb0aca4
// A tread is a slab that stands out over its riser, with a dark line under its lip all across the
// flight. A47206S, and the side flight in A47095. The lip faces +Z of the current frame.
function tread(x: number, y: number, z: number, w: number, d: number) {
  const slab = 0.036,
    lip = 0.026
  box(x, y - slab, z - (d - lip) / 2, w, slab, d + lip, marble)
  finish('coat', () => box(x, y - slab - 0.02, z + 0.002, w - 0.004, 0.02, 0.008, groove))
}
function title(kind: 'main' | 'case' | 'north' | 'south', y: number, z: number) {
  if (kind === 'case')
    return inscribe('lafayette-case', () => ({ forms: caseTitle(), depth: 0.012 }), 0, y, z, grille)
  // Cut into the wall. See signs/lafayette.ts.
  inscribe('lafayette-' + kind, kind === 'main' ? porchTitle : () => endTitle(kind === 'north'), 0, y, z)
}
type Pair = [number, number]
function plan(shape: Pair[]) {
  return new ExtrudeGeometry(new Shape(shape.map(([x, z]) => new Vector2(x, -z))), {
    depth: 1,
    bevelEnabled: false,
  }).rotateX(-Math.PI * 0.5)
}
// A wall with openings through it, base at y = 0 and face at z = 0.
type Hole = { x: number; y: number; w: number; h: number; cut?: number }
function pierced(
  key: string,
  w: number,
  h: number,
  d: number,
  holes: Hole[],
  colour: number,
  z = 0,
  x = 0,
) {
  relief(
    key,
    () => {
      const s = new Shape([
        new Vector2(-w / 2, 0),
        new Vector2(w / 2, 0),
        new Vector2(w / 2, h),
        new Vector2(-w / 2, h),
      ])
      for (const { x, y, w, h, cut = 0 } of holes) {
        const l = x - w / 2,
          r = x + w / 2,
          t = y + h
        s.holes.push(
          new Path(
            (cut
              ? [
                  [l, y],
                  [l, t - cut],
                  [l + cut, t],
                  [r - cut, t],
                  [r, t - cut],
                  [r, y],
                ]
              : [
                  [l, y],
                  [l, t],
                  [r, t],
                  [r, y],
                ]
            ).map(([a, b]) => new Vector2(a, b)),
          ),
        )
      }
      return new ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d)
    },
    x,
    0,
    z,
    1,
    1,
    1,
    colour,
  )
}
// The parapet's ornament: a rolled coping, a row of small tongues, bronze
// studs, and the scalloped hem of the band they sit on. `y` is the hem.
function hem(w: number, y: number, z: number) {
  const n = Math.round(w / 0.247)
  relief(
    'maitrise-hem-' + n,
    () => {
      const s = new Shape()
      s.moveTo(-0.5 * n, 0.46)
      s.lineTo(-0.5 * n, 0.07)
      for (let i = 0; i < n; i++) {
        const x = i - 0.5 * n
        s.quadraticCurveTo(x + 0.05, 0.03, x + 0.2, 0.035)
        s.quadraticCurveTo(x + 0.34, 0.03, x + 0.5, 0)
        s.quadraticCurveTo(x + 0.66, 0.03, x + 0.8, 0.035)
        s.quadraticCurveTo(x + 0.95, 0.03, x + 1, 0.07)
      }
      s.lineTo(0.5 * n, 0.46)
      return new ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false, curveSegments: 3 })
    },
    0,
    y,
    z - 0.008,
    w / n,
    1,
    1,
    marble,
  )
  const tongues = n * 2
  for (let i = 0; i < tongues; i++)
    relief(
      'maitrise-reed',
      reed,
      w * ((i + 0.5) / tongues - 0.5),
      y + 0.4,
      z + 0.018,
      0.043,
      0.15,
      0.028,
      marble,
    )
  const studs = Math.round(w / 0.84)
  for (let i = 0; i < studs; i++)
    box(w * ((i + 0.5) / studs - 0.5), y + 0.2, z + 0.024, 0.052, 0.052, 0.02, 0x77613c)
  beam(-w / 2, y + 0.605, z - 0.06, w / 2, y + 0.605, z - 0.06, 0.09, 0.2, marble)
  relief(
    'maitrise-roll',
    () => reed().rotateZ(-Math.PI / 2),
    -w / 2,
    y + 0.605,
    z + 0.035,
    w,
    0.045,
    0.045,
    marble,
  )
}
// Looking out of the atrium, +Z is the west approach. The side flights
// rise to a different level. Keep the glazed rebates clear of all three.
function centre() {
  for (const [j, f] of mainFlight.entries()) {
    for (let i = 0; i < f.n; i++) {
      const x = f.x + i * f.tread,
        next = i + 1 === f.n && !j ? mainFlight[1].x : x + f.tread
      const y = f.y + (i + 1) * f.dy
      box((x + next) * 0.5, 0, 0, next - x, y - 0.03, 5.899, marble)
      group(x, 0, 0, 90, () => tread(0, y, 0, 5.899, next - x))
    }
  }
  for (const s of both) {
    group(-7.237, 0, s * 3.29, s < 0 ? 0 : 180, () => {
      const sill = 2.12,
        x = 0.497 * s
      box(s * 0.06, 0, -0.09, 4.2, 5.67, 0.24, marble)
      pierced(
        'maitrise-stair-wall-' + s,
        4.2,
        5.67,
        0.4,
        [{ x: x - s * 0.06, y: sill, w: 1.5, h: 1.6 }],
        marble,
        0.4145,
        s * 0.06,
      )
      group(x, sill, 0.4145, 0, () => {
        showcase(1.5, 1.6, 60 + s * 11)
        title('case', 1.68, 0.006)
      })
      hem(4.16, 5.06, 0.4145)
    })
    // Shoulder below the narrowing top flight.
    box(-6.277, 0, s * 2.841, 2.268, 1.48, 0.664, marble)
  }
  frontGlass()
}
// The entry between the two windows: a small lobby with a framed notice, a
// door to the rooms and a pair of hanging flasks. The words of the
// notice cannot be read in A47095.
function passage(sill: number, head: number, back: number) {
  const wall = 0xb7ad9b,
    deep = -2.465 - 0.56 - back
  for (const s of both) box(s * 1.62, 0, back + deep / 2, 0.54, head + 0.4, deep, white)
  box(0, sill - 0.05, (back - 2.465) / 2, 2.72, 0.05, -2.465 - back, 0xa39a88)
  box(0, 0, back - 0.05, 3.6, 5.5, 0.1, wall)
  box(0, head + 0.25, back + deep / 2, 2.8, 0.06, deep, 0xd6cebd)
  // The door to the rooms, out of sight in A47095, so inferred.
  box(0.5, sill, back + 0.012, 0.72, 2.06, 0.024, 0x4a3b2c)
  for (const x of [0.12, 0.88]) box(x, sill, back + 0.03, 0.05, 2.1, 0.06, 0x3c3126)
  box(0.5, sill + 2.06, back + 0.03, 0.81, 0.05, 0.06, 0x3c3126)
  for (const y of [0.14, 1.12]) box(0.5, sill + y, back + 0.03, 0.5, 0.84, 0.02, 0x574735)
  // Notice in a dark frame, right of the middle of the doorway in A47095.
  const at = -0.6
  box(at, sill + 0.14, back + 0.02, 0.54, 1.64, 0.04, 0x2a2420)
  box(at, sill + 0.18, back + 0.043, 0.45, 1.53, 0.012, 0xb3aa98)
  for (let i = 0; i < 25; i++)
    box(
      at + 0.01 * Math.sin(i * 5),
      sill + 0.25 + i * 0.056,
      back + 0.05,
      0.36 - 0.09 * ((i * 7) % 3 === 0 ? 1 : 0),
      0.012,
      0.004,
      0x7d7668,
    )
  // Two dark flasks on pale stems hang left of it.
  for (const [x, z, drop] of [
    [-1.2, 0.3, 1.5],
    [-1.02, 0.16, 1.62],
  ]) {
    beam(x, head + 0.2, back + z, x, head - drop + 0.42, back + z, 0.012, 0.012, 0xcfc8ba)
    drum(x, head - drop, back + z, 0.075, 0.34, 0x2c2520, 14, 0.93)
    drum(x, head - drop + 0.34, back + z, 0.07, 0.1, 0x2c2520, 14, 0.25)
  }
}
function side(seed: number) {
  // A four-tread run and the landing nose, then the raised doorway.
  for (let i = 0; i < 5; i++) {
    const z = sideToe - i * sideRun,
      h = ((i + 1) * porch) / 5
    box(0, 0, z - sideRun / 2, 7.142 - 0.185 * i, h - 0.03, sideRun, marble)
    tread(0, h, z, 7.142 - 0.185 * i, sideRun)
  }
  box(0, 0, -1.682, 6.65, porch, 2.16, marble)
  for (let i = 0; i < 2; i++)
    box(0, porch, -1.922 - i * 0.251, 3.32 - i * 0.41, 0.165 * (i + 1), 1.09 - i * 0.5, marble)
  const { half, sill, head, back } = vestibule
  pierced(
    'maitrise-entry',
    3.666,
    5.631,
    0.56,
    [{ x: 0, y: sill, w: 2 * half, h: head - sill, cut: 0.36 }],
    crackled,
    -2.465,
  )
  passage(sill, head, back)
  for (const s of both) {
    // Each showcase faces the middle of the recess.
    group(s * 2.244, 0, -1.474, s * 37, () => {
      box(0, 0, -0.41, 2.946, 4.3, 0.024, crackled)
      pierced('maitrise-case-wall', 2.946, 4.3, 0.4, [{ x: 0, y: 1.62, w: 1.62, h: 1.26 }], crackled)
      // The big crock of A47206S stands in the window nearest gallery 50.
      group(0, 1.62, 0, 0, () => showcase(1.62, 1.26, 20 + seed * 31 + s * 9, seed < 0 && s < 0))
    })
    // A small cove under the ceiling. Without it the sun leaks along the joint.
    group(s * 2.244, 0, -1.474, s * 37, () =>
      relief(
        'maitrise-cove',
        () =>
          new ExtrudeGeometry(
            new Shape([new Vector2(0, 0), new Vector2(0.13, 0), new Vector2(0, -0.05)]),
            {
              depth: 1,
              bevelEnabled: false,
            },
          )
            .translate(0, 0, -0.5)
            .rotateY(-Math.PI / 2),
        0,
        4.03,
        0,
        2.94,
        1,
        1,
        crackled,
      ),
    )
    box(s * 3.337, 0.802, -0.253, 0.459, 3.28, 0.53, marble)
  }
  const soffit: Pair[] = [
    [-4.18, 0],
    [4.18, 0],
    [4.18, -0.51],
    [1.41, -3.28],
    [-1.41, -3.28],
    [-4.18, -0.51],
  ]
  relief('lafayette-recess', () => plan(soffit), 0, 4.041, 0, 1, 1.642, 1, marble)
  relief('lafayette-recess', () => plan(soffit), 0, 4.027, -0.05, 0.985, 0.02, 0.97, crackled)
  hem(7.3, 5.06, 0.002)
  title('main', 4.141, 0.002)
}
// The garden walls and the angled ends beyond them. The windows follow the
// ground plan on p. 582: from the south corner a slit, a sash between two dark
// lights, then plain wall up to a raised block at the far end of the terrace.
const angled = 8.275
function returns() {
  for (const s of both)
    group(0, 0, s * 10, s < 0 ? 180 : 0, () => {
      box(s * 0.488, 0, -0.797, 7.319, 4.912, 1.594, white)
      box(-s * 2.76, 4.912, -0.797, 0.823, 0.724, 1.594, white)
      box(s * 3.249, 4.912, -0.797, 1.796, 0.724, 1.594, white)
      const lights =
        s < 0
          ? [
              [0, 1.738],
              [-1.27, 0.456],
              [1.27, 0.456],
            ]
          : [[0.3, 2]]
      for (const [i, [x, w]] of lights.entries())
        group(s * x, 0, 0, 0, () =>
          curtained(w, 1.507, 2.379, 30 + i + 4 * s, { parted: 0, tint: 0xd8d2c6, bare: s < 0 }),
        )
      if (s < 0) group(s * 3, 0, 0, 0, () => featherLight(0.902, 1.48, 2.411))
      // Soil, and a loose low row of plants along the front of the terrace.
      box(0, 4.911, -0.221, 4.712, 0.115, 0.431, 0x3a2f20)
      windowRow(0, 4.98, -0.12, 4.6, 0.42, 300 + s)
    })
  for (const s of both) {
    group(7.075, 0, s * 7.075, -90 + s * 45, () => {
      // Terrace floor and its parapet, whose top is solved from A47095.
      box(0, 0, -0.808, angled, 5.62, 1.616, white)
      box(0, 5.62, -0.1, angled, 0.32, 0.2, white)
      title(s < 0 ? 'north' : 'south', 5.218, 0)
      // The parapet turns the corner by the porch.
      box(-s * (angled / 2 - 0.1), 5.62, -0.88, 0.2, 0.32, 1.36, white)
      box(s * 3.55, 5.62, -0.6, 1.18, 2.33, 1.2, white)
      const from = (t: number) => s * (t - angled / 2)
      const light = (t: number, w: number, fn: () => void) => group(from(t + w / 2), 0, 0, 0, fn)
      if (s === 1) {
        light(0.52, 0.24, () => slit(0.24))
        light(2.28, 0.42, () => slit(0.42))
        light(4.78, 0.42, () => slit(0.42))
        light(2.93, 1.65, () => {
          curtained(1.65, 2.72, 1.18, 71, { parted: 0 })
          curtained(1.65, 1.45, 0.82, 72, { parted: 0 })
          box(0, 2.27, 0.012, 1.6, 0.46, 0.024, 0x26231f)
          for (const j of both) box(j * 0.79, 1.4, 0.035, 0.09, 2.54, 0.09, white)
          for (const y of [1.4, 2.25, 2.69, 3.86]) box(0, y, 0.036, 1.6, 0.07, 0.085, white)
        })
      } else light(3.35, 1.5, () => curtained(1.5, 1.063, 2.6, 77, { tint: 0xf4ecd8, parted: 0 }))
    })
  }
  group(10, 0, 0, -90, () => {
    box(0, 0, -0.821, 8.301, 5.613, 1.642, white)
    for (const s of both) {
      backedPane(s * 3.149, 0.786, 0.039, 1.052, 2.17, 0.086, grille)
      for (const j of [1, 2])
        group(s * (j - 0.5) * 1.063, 0, 0.236, (j === 1 ? -1 : 1) * s * 22, () => {
          box(0, 1.11, -0.04, 1.161, 2.84, 0.08, white)
          curtained(1.12, 1.123, 2.82, 81 + j + 3 * s)
        })
    }
    box(0, 3.929, 0.144, 4.457, 0.439, 1.019, white)
    windowRow(0, 4.36, 0.3, 4.1, 0.45, 333)
    box(0, 0.782, 0.12, 4.341, 0.339, 0.862, white)
  })
}
function slit(w: number) {
  box(0, 1.45, 0.006, w, 2.45, 0.02, 0x2f2b27)
  frame(w, 1.45, 2.45, 0.03, 0x4d463c, 0.02)
}
// The tea room windows. Posts carry climbers up to a white pergola, with a
// low row of plants before them. Post positions from A47095 and A45572S.
// Behind the glass the curtains are drawn on the south side, but for a gap in
// two of them (A47095). On the north a flowered pink one is half drawn on 18 June
// (A45532S); on 22 June it is open (A45572S). East is inferred.
const drawn = {
  south: [
    [0.62, 1],
    [0.4, 0.58],
    [0, 0],
  ],
  open: [
    [0.24, 1],
    [0.13, 0.88],
    [0.34, 1],
  ],
  north: [
    [0.2, 1],
    [0.05, 0.39],
    [0.62, 1],
  ],
} as const
function pergola(w: number, seed: number, way: keyof typeof drawn = 'open', roofed = true) {
  const k = w / 4.2
  const posts = [-2.02, -0.92, 1.2, 2.02].map((x) => x * k)
  const sill = 5.3,
    tall = 2.0
  box(0, 5.02, 0.2, w + 0.3, 0.3, 0.42, white)
  box(0, 5.3, 0.22, w + 0.1, 0.03, 0.3, 0x3a2f20)
  for (let i = 0; i < 3; i++) {
    const a = posts[i] + 0.09,
      b = posts[i + 1] - 0.09
    group((a + b) / 2, 0, 0.004, 0, () => {
      curtained(b - a, sill, tall, seed + i, {
        tint: way === 'south' && i === 0 ? 0xffeeb4 : way === 'north' ? 0xffdccb : 0xffffff,
        parted: 0,
        white: way === 'north' ? 232 : 170,
        clear: drawn[way][i],
      })
      if (i === 1) box(0, sill + tall * 0.5, 0.03, b - a, 0.025, 0.03, 0xb9b4a6)
      // A pale crock on the sill, by the parted curtain. A45532S.
      if (i === 1 && way === 'north') {
        drum(-0.3 * (b - a), sill + 0.03, 0.03, 0.1, 0.24, 0x8e9196, 18, 1.18)
        drum(-0.3 * (b - a), sill + 0.27, 0.03, 0.125, 0.03, 0x9da0a4, 18, 1)
      }
    })
  }
  for (const [i, x] of posts.entries()) {
    box(x, sill, 0.05, 0.18, tall + 0.12, 0.12, white)
    for (let j = 0; j < 7; j++)
      box(x + (j / 6 - 0.5) * 0.36, sill, 0.125, 0.011, tall + 0.1, 0.011, white)
    creeper(x, sill, 0.13, 0.46, tall + 0.2, seed * 7 + i)
    creeper(x + 0.03, sill, 0.14, 0.42, tall + 0.1, seed * 7 + i + 50)
    creeper(x - 0.04, sill + tall * 0.5, 0.16, 0.56, tall * 0.55, seed * 7 + i + 90)
    rambler(x, sill - 0.05, 0.16, tall + 0.35, seed * 7 + i)
    roseColumn(x + 0.04 * Math.sign(x), sill, 0.14, tall + 0.25, seed * 7 + i + 130)
    if (roofed) box(x, 7.36, 0.6, 0.14, 0.15, 1.24, white)
  }
  windowRow(0, 5.32, 0.24, w, 0.2, seed + 400, 0)
  roseRow(0, 5.32, 0.26, w, seed + 410)
  if (!roofed) return
  const reach = w + 0.62
  for (let i = 0; i <= 10; i++) box(reach * (i / 10 - 0.5), 7.52, 0.62, 0.095, 0.14, 1.32, white)
  box(0, 7.4, 1.0, reach, 0.12, 0.1, white)
  box(0, 7.5, 1.27, reach + 0.12, 0.2, 0.09, white)
  // The roses have come up through the beams in bunches. A45532S.
  for (const [i, [at, wide]] of (
    [
      [-0.42, 0.35],
      [-0.2, 0.5],
      [0.1, 0.7],
      [0.27, 0.35],
      [0.42, 0.5],
    ] as const
  ).entries())
    roseOver(at * w, 7.56, 0.75, wide, seed + 440 + i)
}

// Bearings of the four lights round the staircase lobby, solved from A47095.
const stairLights = [0.18, 0.52, 0.88, 1.22]
// Top of the hall's walls.
const stageTop = 10.24
function upper() {
  // The central room steps back behind the high light. The northern
  // and southern tea rooms carry a separate, much lower terrace.
  // Its corners are cut at 45 degrees. A47095 and A45572S, solved together,
  // and the air photograph of 24 May 1925.
  const hall: Pair[] = [
    [-5.162, -2.47],
    [-5.162, 2.47],
    [-4.7, 2.47],
    [-3.05, 4.7],
    [-3.05, 5.15],
    [3, 5.15],
    [5.05, 3.1],
    [5.05, -3.1],
    [3, -5.15],
    [-3.05, -5.15],
    [-3.05, -4.7],
    [-4.7, -2.47],
  ]
  // Below the terraces the front leaves room for the three entries.
  const cut = 5.52,
    foot: Pair[] = [
      [-3.8, -1.4],
      [-3.8, 1.4],
      [-5.162, 1.4],
      [-5.162, 2.06],
      [-2.87, 4.355],
      [4.1, 4.25],
      [6.233, 2.25],
      [6.233, -2.25],
      [4.1, -4.25],
      [-2.87, -4.355],
      [-5.162, -2.06],
      [-5.162, -1.4],
    ]
  relief('lafayette-foot', () => plan(foot), 0, 0, 0, 1, cut, 1, white)
  relief('lafayette-stage', () => plan(hall), 0, cut, 0, 1, stageTop - cut, 1, white)
  // The top storey. Towards the front its side walls rake down to the piers of
  // the tall window, over a sloping roof.
  relief(
    'maitrise-top',
    () => {
      const s = new Shape(
        [
          [1.5, 10.1],
          [1.5, 12.4],
          [-4.93, 12.4],
          [-4.93, 12.14],
          [-5.04, 12.14],
          [-5.76, 11.42],
          [-5.76, 11.1],
          [-5.1, 11.1],
          [-5.1, 10.1],
        ].map(([x, y]) => new Vector2(x, y)),
      )
      return new ExtrudeGeometry(s, { depth: 4.98, bevelEnabled: false }).translate(0, 0, -2.49)
    },
    0,
    0,
    0,
    1,
    1,
    1,
    white,
  )
  rim(-1.715, 12.38, 0, 6.43, 4.98, 0.34)
  // Down to the ground behind the rooms.
  box(-1.572, 0, 0, 2.18, 5, 10.687, white)
  box(1.544, 0, 0, 6.087, 5, 10.263, white)
  for (const s of both) {
    band(-0.025, stageTop - 0.02, s * 4.98, 6.05, 0.34, 0.34)
    group(3.9, 0, s * 4, s * -45, () => band(0, stageTop - 0.02, 0, 2.9, 0.34, 0.34))
  }
  band(4.88, stageTop - 0.02, 0, 0.34, 6.1, 0.34)
  for (const s of both) {
    // The rounded transition of the staircase lobby has four vertical lights.
    const x = -2.85,
      z = s * 3.15
    drum(x, 4.965, z, 1.9, stageTop - 0.12 - 4.965, white, 48)
    for (let i = 3; i < 7; i++) {
      const a = i * 28 - 78
      group(x, 0, z, s * a + (s < 0 ? 180 : 0), () => band(0, stageTop - 0.14, 1.71, 0.92, 0.34, 0.34))
    }
    for (let i = 0; i < 4; i++) {
      const a = stairLights[i]
      group(
        x - 1.891 * Math.cos(a),
        0,
        z + s * 1.891 * Math.sin(a),
        90 - (s * a * 180) / Math.PI,
        () => {
          ascendingLight(5.7, 1.94 + 0.233 * i, i)
        },
      )
    }
    group(0.24, 0, s * 9.237, s < 0 ? 180 : 0, () => {
      box(0, 0, -2.402, 5.48, 8.42, 4.804, white)
      rim(0, 8.4, -2.402, 5.48, 4.8, 0.42)
      for (const j of both) for (const z of [-0.18, -3.62]) post(j * 2.56, 8.4, z, 1.12)
      pergola(4.082, 40 + 3 * s, s > 0 ? 'south' : 'north')
      group(2.806 * s, 0, -2.298, -90 * s, () => pergola(3.521, 50 + 3 * s, 'open', false))
    })
    // The floor of that terrace, between the two rooms and the hall.
    const floor: Pair[] = [
      [2.9, 5],
      [2.9, 9],
      [6.2, 7.6],
      [7.6, 6.2],
      [9.1, 2.7],
      [4.9, 2.7],
    ]
    relief(
      'maitrise-corner-floor-' + s,
      () => plan(floor.map(([x, z]): Pair => [x, s * z])),
      0,
      4.6,
      0,
      1,
      1,
      1,
      white,
    )
    // Two rails cross the corner terrace from this room to the eastern one, with
    // short rungs through them. Both ends of the outer rail were found in A47095
    // and A45572S; the rungs in A45572S.
    const from = [3.5, 8.83],
      to = [6.3, 2.75]
    const long = Math.hypot(to[0] - from[0], to[1] - from[1])
    const turn = (Math.atan2(to[0] - from[0], from[1] - to[1]) * 180) / Math.PI
    group((from[0] + to[0]) / 2, 0, (s * (from[1] + to[1])) / 2, s * -(90 - turn), () => {
      box(0, 7.48, 0, long, 0.2, 0.09, white)
      box(0, 7.48, -s * 0.34, long, 0.16, 0.08, white)
      for (let i = 0; i < 5; i++)
        box((i / 4 - 0.5) * (long - 0.5), 7.4, -s * 0.24, 0.12, 0.14, 0.8, white)
    })
  }
  group(9.134, 0, 0, -90, () => {
    box(0, 0, -2.063, 5.6, 8.6, 4.125, white)
    rim(0, 8.58, -2.063, 5.6, 4.12, 0.42)
    for (const j of both) post(j * 2.62, 8.58, -0.18, 1.05)
    pergola(3.856, 60)
  })
}
function pilaster(x: number, z: number, bearing: number) {
  group(x, 0, z, bearing, () => {
    drum(0, 0, 0, 0.555, 0.306, marble, 28)
    // The reeds nearly touch. Between them it is dark even in the shade, as in A47095.
    finish('coat', () => drum(0, 0.306, 0, 0.555, 5.86, groove, 60))
    drum(0, 6.15, 0, 0.555, 0.202, marble, 28)
    const n = 20
    for (let i = 0; i < n; i++) {
      const a = (i * 2 * Math.PI) / n
      relief(
        'maitrise-reed',
        reed,
        0.54 * Math.sin(a),
        0.306,
        0.54 * Math.cos(a),
        0.079,
        5.85,
        0.075,
        marble,
        (-a * 180) / Math.PI,
      )
    }
    drum(0, 6.156, 0, 0.6, 0.2, marble, 28)
    relief('maitrise-crown', crown, 0, 6.352, 0, 1, 1, 1, 0xe4dfd2)
    crest()
  })
}
// The gilded drum under each group: cut panels that swell and draw in, with a
// reeded tablet to the front. A45572S and A47095.
function crown() {
  const sides = 12
  const parts: ExtrudeGeometry[] = []
  const petal = (tall: number, foot: number, tip: number) => {
    const s = new Shape([
      new Vector2(-0.158, foot),
      new Vector2(0, foot - tip),
      new Vector2(0.158, foot),
      new Vector2(0.158, foot + tall),
      new Vector2(-0.158, foot + tall),
    ])
    return new ExtrudeGeometry(s, {
      depth: 0.1,
      bevelEnabled: true,
      bevelSize: 0.008,
      bevelThickness: 0.03,
      bevelSegments: 1,
    })
  }
  for (let row = 0; row < 2; row++)
    for (let i = 0; i < sides; i++) {
      if (i === 0) continue
      const a = ((i + (row ? 0.0 : 0.5)) * 2 * Math.PI) / sides
      if (!row && i === sides - 1) continue
      parts.push(
        petal(row ? 0.3 : 0.29, row ? 0.33 : 0.03, row ? 0.05 : 0.0)
          .translate(0, 0, row ? 0.49 : 0.52)
          .rotateY(a),
      )
    }
  for (let i = -3; i <= 3; i++) {
    const s = new Shape([
      new Vector2(-0.028, 0),
      new Vector2(0.028, 0),
      new Vector2(0.028, 0.6),
      new Vector2(-0.028, 0.6),
    ])
    parts.push(
      new ExtrudeGeometry(s, {
        depth: 0.12,
        bevelEnabled: true,
        bevelSize: 0.004,
        bevelThickness: 0.02,
        bevelSegments: 1,
      })
        .translate(0, 0.02, 0.515)
        .rotateY(i * 0.112),
    )
  }
  const g = mergeGeometries(parts)
  g.name = 'worn crown'
  return g
}
function crest() {
  relief('lafayette-crest', seated, 0, 6.974, 0, 1, 1, 1, 0xe4dfd2)
}
export function maitrise() {
  centre()
  returns()
  upper()
  for (const s of both) {
    group(-sideCentre, 0, s * sideCentre, s < 0 ? 135 : 45, () => {
      side(s)
      // White parasols over the terrace tables, as in plate 193 and A47206S.
      // The southern porch has none in A47095, where they would hide the lights.
      const y = 5.67
      if (s < 0) {
        parasol(-2.75, y, -1.2, 1.05, 1.32)
        parasol(-1.2, y, -1.45, 0.8, 1.2, true)
        parasol(0.35, y, -1.3, 1.2, 1.42)
        parasol(2.5, y, -1.35, 1.0, 1.3)
        table(-1.95, y, -1.0)
        table(1.45, y, -1.1)
      }
    })
    // The terraces at the angled ends.
    group(7.075, 0, s * 7.075, -90 + s * 45, () => {
      // Only the southern one has parasols. The northern is bare in A45532S.
      if (s > 0) {
        parasol(-1.55, 5.62, -1.05, 1.55, 1.42)
        parasol(0.9, 5.62, -1.35, 1.2, 1.4)
      }
      table(-s * 0.1, 5.62, -0.9)
    })
    pilaster(-9.3, s * 3.5, 90 - s * 16)
    pilaster(-3.28, s * 9.3, 90 - s * 65)
  }
}
// A small round tea table. Its cloth is an estimate.
function table(x: number, y: number, z: number) {
  drum(x, y, z, 0.18, 0.03, 0x5a5348, 12)
  drum(x, y, z, 0.025, 0.7, 0x5a5348, 8)
  drum(x, y + 0.7, z, 0.36, 0.03, white, 20)
}
