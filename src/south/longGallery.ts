// The French and foreign galleries: one tiled porch 172 m long on marble posts,
// with halls behind it and two planted courts. Bays run along x, avenue at +z,
// and the post line is z = 0. A45489, A45557S, A45594S and A47055S.
import * as T from 'three'
import { mixedBorder } from '../flowerBeds.ts'
import { beam, box, group, relief, both, sized } from '../kit.ts'
import { painting } from '../paintings.ts'
import {
  ball,
  blend,
  clamp,
  dice,
  figure,
  fuse,
  hedge,
  limb,
  model,
  painted,
  planting,
  sheet,
  slab,
  turned,
  vase,
  type V3,
} from '../southKit.ts'
import { grow } from '../bedding.ts'
import { lawn } from '../gardens.ts'
import { cloud, mix, shade } from './plumet.ts'
import { awning, ceiling, roofAt } from './galleryEave.ts'
import {
  basketGirl,
  downpipe,
  eastCorner,
  eastCornerBack,
  eastDoor,
  eastDoorGlass,
  eastPane,
  eastPicture,
  eastPier,
  eastTrim,
  eastWindow,
  plinth,
  plinthTop,
  postBands,
  postStone,
  westGlass,
  westMarble,
  westWall,
  windowHeight,
} from './galleryWall.ts'
import { line, pitch, runs } from './towerSites.ts'

const L = pitch,
  wallAt = -3.84,
  back0 = -3.88,
  back = -21.84,
  wall = 0xefe6d6,
  pale = 0xf8f2e5,
  slate = 0x3c3f40
type Side = 'west' | 'east'

export function post(side: Side, z: number, i: number) {
  const turn = i % 2 === 0
  relief('gallery-post-' + side + turn, () => postStone(side, turn), 0, 0, z, 1, 1, 1, 0xffffff)
  relief('gallery-bands-' + side, () => postBands(side), 0, 0, z, 1, 1, 1, 0xffffff)
}

// Structure of one bay over the porch, common to halls and courts.
function porch() {
  const parts: T.BufferGeometry[] = []
  const paving = (x: number, z: number) => mix(0xe4ddd0, 0xcfc7b8, cloud(x * 2, z * 2))
  parts.push(slab(0, 0, -1.8, L, 0.094, 4.1, 0x9b9384))
  // Pale slabs, two to a bay, with a kerb along the path.
  for (const i of both)
    for (let k = 0; k < 3; k++)
      parts.push(
        slab((i * L) / 4, 0, -0.44 - k * 1.27, L / 2 - 0.012, 0.1, 1.258, (x, _y, z) =>
          paving(x + i * 7, z + k * 3),
        ),
      )
  parts.push(slab(0, 0, 0.32, L - 0.008, 0.105, 0.25, 0xd2cabb))
  parts.push(slab(0, ceiling, -2.0, L, 0.1, 3.7, 0xffffff), slab(0, 5.9, -2.6, L, 0.1, 4.4, 0xc7b7a4))
  // A shallow beam from each post to the wall.
  parts.push(slab(-L / 2, 4.95, -1.9, 0.3, 0.26, 3.7, 0xf0ede6))
  // Trough above the tiles, with the small blocks which carry it.
  parts.push(slab(0, 6, -0.62, L, 0.34, 0.5, pale), slab(0, 6.32, -0.6, L, 0.08, 0.6, pale))
  parts.push(slab(0, 6.4, -0.62, L, 0.02, 0.44, 0x5c4c37))
  for (let i = 0; i < 8; i++) parts.push(slab((i - 3.5) * (L / 8), 5.86, -0.35, 0.22, 0.24, 0.3, wall))
  return fuse(...parts)
}

function roofBay() {
  const parts: T.BufferGeometry[] = []
  const add = (...q: T.BufferGeometry[]) => parts.push(...q)
  const z = -2.7
  // Clerestory: five square lights between bracketed piers.
  add(slab(0, 5.9, z - 0.15, L, 1.12, 0.3, wall), slab(0, 7.62, z - 0.15, L, 0.25, 0.3, wall))
  for (let i = 0; i <= 5; i++) add(slab((i - 2.5) * 1.0, 7, z - 0.15, 0.42, 0.65, 0.3, wall))
  for (const i of both)
    add(
      slab(i * (L / 2 - 0.16), 5.9, z, 0.32, 1.95, 0.42, wall),
      slab(i * 2.86, 7, z - 0.15, 0.4, 0.65, 0.3, wall),
    )
  add(slab(0, 6.9, z + 0.05, L, 0.09, 0.2, pale))
  // Cornice on curved consoles, one at each bay line and one between.
  for (const x of [-L / 2, 0, L / 2]) {
    const q = new T.Shape()
    q.moveTo(0, 6.9)
    q.lineTo(0.12, 6.9)
    q.quadraticCurveTo(0.2, 7.5, 0.72, 7.72)
    q.lineTo(0.72, 7.9)
    q.lineTo(0, 7.9)
    q.closePath()
    const c = new T.ExtrudeGeometry(q, { depth: 0.22, curveSegments: 6, bevelEnabled: false })
    add(
      painted(
        c
          .translate(0, 0, -0.11)
          .rotateY(-Math.PI / 2)
          .translate(x, 0, z),
        wall,
      ),
    )
  }
  const band = (o: number, y: number, O: number, Y: number, paint: number) =>
    add(sheet(1, 1, (u, v): V3 => [(u - 0.5) * L, y + (Y - y) * v, z + o + (O - o) * v], paint))
  band(0.05, 7.8, 0.82, 7.8, 0xb9ae9b)
  parts[parts.length - 1].index!.array.reverse()
  band(0.82, 7.78, 0.82, 7.98, pale)
  band(0.82, 7.98, 0.94, 8.06, pale)
  band(0.94, 8.06, 0.94, 8.32, pale)
  band(0.94, 8.32, 0.8, 8.4, shade(pale, 0.92))
  // Roof slopes: flat interlocking tiles laid in visible courses.
  const course = 13,
    cell = 16
  const slope = (o: number, y: number, O: number, Y: number) => {
    for (let k = 0; k < course; k++) {
      const a = k / course,
        b = (k + 1) / course
      add(
        sheet(
          cell,
          1,
          (u, v): V3 => {
            const t = a + (b - a) * v
            return [(o > O ? u - 0.5 : 0.5 - u) * L, y + (Y - y) * t + 0.03 * (1 - v), o + (O - o) * t]
          },
          (x, _y, w) => mix(0xb9a48b, 0x8e8272, cloud(x * 2.6, w * 1.4)),
        ),
      )
    }
  }
  slope(-1.86, 8.38, -12.25, 12.4)
  slope(back - 0.5, 8.5, -12.25, 12.4)
  add(slab(0, 12.36, -12.25, L, 0.2, 0.4, 0xa39078))
  // The plain outer elevation: pilasters, a high window strip and gutter.
  for (const i of both) add(slab(i * (L / 2 - 0.2), 0, back - 0.05, 0.4, 8.3, 0.4, wall))
  add(
    slab(0, 8.2, back - 0.2, L, 0.28, 0.6, pale),
    slab(0, 0, back - 0.02, L, 0.9, 0.24, shade(wall, 0.82)),
  )
  add(slab(0, 5.6, back - 0.05, 4.4, 0.14, 0.3, pale), slab(0, 7.4, back - 0.05, 4.4, 0.14, 0.3, pale))
  for (let i = 0; i < 6; i++) add(slab((i - 2.5) * 0.84, 5.7, back - 0.03, 0.14, 1.75, 0.18, pale))
  return fuse(...parts)
}
function roofGlass() {
  const parts: T.BufferGeometry[] = []
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 1.0
    parts.push(slab(x, 7, -2.87, 0.58, 0.62, 0.02, (_x, y) => mix(0x26302f, 0x687370, (y - 7) * 1.5)))
    parts.push(
      slab(x, 7, -2.84, 0.035, 0.62, 0.03, 0x4c5552),
      slab(x, 7.29, -2.84, 0.58, 0.035, 0.03, 0x4c5552),
    )
  }
  parts.push(
    slab(0, 5.72, back + 0, 4.2, 1.7, 0.06, (_x, y) => mix(0x2a3432, 0x64706d, (y - 5.7) * 0.6)),
  )
  const q = fuse(...parts)
  q.name = 'glazed clerestory'
  return q
}

// A gable end. Outline follows the roof; front +z after it is turned.
function gable() {
  const q = new T.Shape()
  q.moveTo(back0, 0)
  q.lineTo(back0, 5.9)
  q.lineTo(-2.7, 5.9)
  q.lineTo(-2.7, 8.5)
  q.lineTo(-12.25, 12.75)
  q.lineTo(back - 0.2, 8.85)
  q.lineTo(back - 0.2, 0)
  q.closePath()
  // The profile lies across the hall. Its own x becomes local z.
  const body = painted(
    new T.ExtrudeGeometry(q, { depth: 0.34, bevelEnabled: false }).rotateY(-Math.PI / 2),
    wall,
  )
  const parts = [body]
  const cap = (a: number, y: number, b: number, Y: number) => {
    const l = Math.hypot(b - a, Y - y)
    const g = new T.BoxGeometry(0.5, 0.16, l).rotateX(-Math.atan2(Y - y, b - a))
    parts.push(painted(g.translate(-0.17, (y + Y) / 2 + 0.05, (a + b) / 2), pale))
  }
  cap(-12.25, 12.75, -2.5, 8.45)
  cap(back - 0.3, 8.8, -12.25, 12.75)
  return fuse(...parts)
}

// The Dutch entrance at the north end of the sculpture court. A47175S and A45415
// gave the shapes, at 0.93 of their first size. The front stands on the line of
// the third post, where the air photograph has the court's end wall. X is zero
// on the ridge. The other three court ends keep the plainer gable above.
const dutchX = -13.35,
  dutchScale = 0.931,
  // The hall behind keeps its ridge below the parapet.
  dutchRoof = 0.92
const dutch = { half: 8.97, mural: 7.78, foot: 4.87, side: 8.81, peak: 11.06, door: 0.09 }
function dutchGable() {
  const { half, door } = dutch,
    parts: T.BufferGeometry[] = []
  const add = (...q: T.BufferGeometry[]) => parts.push(...q)
  const q = new T.Shape()
  q.moveTo(-half, 0)
  for (const [x, y] of [
    [half, 0],
    [half, 9.92],
    [7.95, 9.92],
    [7.85, 10.06],
    [0, 12.45],
    [-7.85, 10.06],
    [-7.95, 9.92],
    [-half, 9.92],
  ])
    q.lineTo(x, y)
  q.closePath()
  add(
    painted(new T.ExtrudeGeometry(q, { depth: 0.34, bevelEnabled: false }).translate(0, 0, -0.34), pale),
  )
  for (const i of both) {
    // Waved fillets run down each shoulder.
    for (const [x, low] of [
      [8.52, 8.1],
      [8.3, 8.1],
      [7.88, 9],
    ])
      add(
        sheet(
          2,
          26,
          (u, v): V3 => [
            i * x + (u - 0.5) * 0.07 + 0.022 * Math.sin(v * 21),
            low + v * (9.9 - low),
            0.012 + 0.03 * Math.sin(u * Math.PI),
          ],
          shade(pale, 0.84),
        ),
      )
    const l = (half + 1.615) / 2,
      w = half - 1.615
    add(slab(i * l + door * (1 - l / half), 0, 0.09, w, 0.94, 0.18, shade(wall, 0.88)))
    // Terracotta panel in a plain frame.
    const X = i * 5.4 - 0.02
    add(slab(X, 0.94, 0.02, 1.74, 3.33, 0.04, 0xc08e5c))
    for (const e of both) add(slab(X + e * 1.09, 0.94, 0.04, 0.42, 3.33, 0.08, pale))
    add(slab(X, 4.27, 0.07, 2.56, 0.1, 0.16, pale))
    const clay = (_x: number, y: number, z: number) =>
      mix(0x9c6c42, 0xd9ab78, 0.25 + z * 1.4 + 0.1 * Math.sin(y * 9))
    for (const [k, u] of [-0.36, 0.2].entries()) {
      const body = model(
        figure(3, 0.05, [2.1 - k * 0.5, 0.8], true),
        [-1, -0.05, -0.5],
        [1.1, 3.5, 0.6],
        32,
        clay,
      )
      add(body.scale(0.62, 0.7, 0.4).translate(X + i * u, 1.12, 0.06 + 0.02 * k))
    }
    for (let k = 0; k < 26; k++) {
      const leaf = new T.IcosahedronGeometry(1, 1)
        .scale(0.07, 0.17, 0.035)
        .rotateZ(0.9 * Math.sin(k * 1.7))
      add(
        painted(
          leaf.translate(X + 0.72 * Math.sin(k * 2.4), 3.1 + 1.02 * ((k * 0.618) % 1), 0.05),
          (_x, _y, z) => mix(0x9c6c42, 0xd3a26e, z * 9),
        ),
      )
    }
    // Door surround, its plaque and the outer light.
    add(slab(door + i * 1.89, 0.94, 0.08, 0.55, 5.1, 0.16, pale))
    add(slab(door + i * 1.89, 2.36, 0.17, 0.5, 0.22, 0.03, shade(pale, 0.86)))
    add(slab(door + i * 1.89, 2.42, 0.186, 0.4, 0.1, 0.01, 0xa98d5c))
  }
  add(slab(door, 5.32, 0.08, 3.24, 0.72, 0.16, pale), slab(door, 6.04, 0.12, 4.5, 0.16, 0.24, wall))
  add(slab(door, 6.2, 0.17, 5.46, 0.35, 0.36, pale), slab(door, 6.55, 0.08, 4.34, 0.44, 0.18, pale))
  // A row of shallow scallops on the edge of the canopy.
  for (let k = 0; k < 9; k++)
    add(
      painted(
        new T.SphereGeometry(0.29, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2)
          .scale(1, 0.55, 0.16)
          .translate(door + (k - 4) * 0.6, 6.36, 0.35),
        shade(pale, 0.95),
      ),
    )
  // Three leaded lights over a pair of glazed doors, the inner bay left open.
  const iron = 0x3b3c39,
    grey = 0xb9b6ab
  add(slab(door, 0.22, 0.01, 3.23, 5.1, 0.02, 0x191a19))
  for (let k = -1; k <= 1; k++) {
    const x = door + k * 1.077
    add(slab(x, 3.04, 0.03, 1, 2.24, 0.02, 0x6c706c))
    for (const e of both) {
      add(slab(x + e * 0.515, 2.98, 0.08, 0.075, 2.34, 0.1, iron))
      add(slab(x + e * 0.44, 3.08, 0.06, 0.03, 2.16, 0.03, iron))
      // Funnel of pale glass above, its mirror below.
      for (const [a, b, y, Y] of [
        [0.36, 0.1, 5.2, 4.3],
        [0.1, 0.4, 3.95, 3.1],
      ]) {
        const g = new T.BoxGeometry(0.022, Math.hypot(b - a, Y - y), 0.03)
        g.rotateZ(Math.atan2(e * (a - b), y - Y) * -1)
        add(painted(g.translate(x + (e * (a + b)) / 2, (y + Y) / 2, 0.06), iron))
      }
    }
    add(
      sheet(
        6,
        12,
        (u, v): V3 => [x + (u - 0.5) * (0.22 + 0.5 * v), 4.3 + 0.9 * v, 0.045],
        (_x, y) => mix(0xa9aaa2, 0xd6d3c6, (y - 4.3) / 0.9),
      ),
      slab(x, 3.95, 0.06, 0.2, 0.35, 0.03, 0x4c4d47),
      slab(x, 3.62, 0.045, 0.66, 0.28, 0.01, 0xd9d6cb),
    )
    for (let r = 0; r < 5; r++) add(slab(x, 3.12 + r * 0.1, 0.055, 0.8, 0.018, 0.02, iron))
  }
  add(slab(door, 2.9, 0.09, 3.23, 0.1, 0.14, grey))
  for (const e of both) {
    const x = door + e * 1.08,
      tone = e < 0 ? 0xc9c6bb : 0x6b6a62
    for (const f of both) add(slab(x + f * 0.46, 0.22, 0.06, 0.13, 2.68, 0.07, tone))
    add(slab(x, 0.22, 0.05, 1.03, 0.95, 0.05, tone), slab(x, 2.78, 0.06, 1.03, 0.12, 0.07, tone))
    add(slab(x, 1.17, 0.03, 0.8, 1.6, 0.01, 0x4c5450))
    for (let k = 1; k < 5; k++) add(slab(x - 0.4 + k * 0.16, 1.95, 0.06, 0.028, 0.83, 0.04, tone))
    for (let k = 0; k < 5; k++) add(slab(x, 1.78 + k * 0.2, 0.06, 0.8, 0.028, 0.04, tone))
    for (let k = 0; k < 13; k++) add(slab(x - 0.42 + k * 0.07, 1.14, 0.13, 0.018, 0.55, 0.02, 0xd6d1c2))
    for (const y of [1.14, 1.69]) add(slab(x, y, 0.13, 0.92, 0.035, 0.03, 0xd6d1c2))
  }
  // Two broad steps.
  add(slab(door, 0, 0.45, 4.7, 0.11, 0.9, 0xc9c0ae), slab(door, 0.11, 0.32, 4.2, 0.11, 0.64, 0xd3cab8))
  return fuse(...parts)
}

// Carved porphyry shaft with a bronze group, height about 5.3 m.
function totem() {
  const shaft = turned(
    [
      [0.13, 0],
      [0.135, 0.2],
      [0.12, 0.9],
      ...Array.from({ length: 40 }, (_, i): [number, number] => [0.118, 1 + i * 0.078]),
      [0.15, 4.18],
      [0.15, 4.28],
    ],
    14,
    0x7d5a4a,
  )
  const p = shaft.getAttribute('position'),
    c = shaft.getAttribute('color')
  const tone = new T.Color()
  for (let i = 0; i < p.count; i++) {
    tone.setHex(mix(0x6b5145, 0xc0a695, cloud(p.getX(i) * 12 + p.getZ(i) * 9, p.getY(i) * 5)))
    c.setXYZ(i, tone.r, tone.g, tone.b)
  }
  const man = model(
    figure(1.05, 0.08, [2.5, 0.7]),
    [-0.45, -0.02, -0.25],
    [0.5, 1.25, 0.3],
    34,
    0x3c3a2f,
  )
  return fuse(shaft, man.translate(0, 4.28, 0))
}
function rail() {
  // One 2.2 m length of white palisade and its ball-topped pier.
  const parts = [slab(0, 0.24, 0, 2.2, 0.09, 0.06, pale), slab(0, 1.05, 0, 2.2, 0.09, 0.07, pale)]
  for (let i = 0; i < 9; i++) parts.push(slab(-0.98 + i * 0.245, 0.1, 0, 0.07, 1.05, 0.045, pale))
  parts.push(slab(1.1, 0, 0, 0.36, 1.35, 0.36, pale), slab(1.1, 1.35, 0, 0.46, 0.1, 0.46, pale))
  parts.push(
    turned(
      [
        [0.08, 1.45],
        [0.17, 1.52],
        [0.19, 1.64],
        [0.12, 1.77],
        [0, 1.8],
      ],
      12,
      pale,
    ).translate(1.1, 0, 0),
  )
  return fuse(...parts)
}
// Square pier of the gate in A47175S: open trellis, a carved panel and a ball.
function gatePier() {
  const parts = [slab(0, 0, 0, 0.5, 0.1, 0.5, pale)]
  for (const x of both)
    for (const z of both) parts.push(slab(x * 0.18, 0.1, z * 0.18, 0.08, 1.9, 0.08, pale))
  for (const y of [0.35, 0.72, 1.09, 1.46]) {
    for (const i of both)
      parts.push(
        slab(0, y, i * 0.18, 0.44, 0.045, 0.045, pale),
        slab(i * 0.18, y, 0, 0.045, 0.045, 0.44, pale),
      )
  }
  parts.push(
    slab(0, 1.58, 0, 0.35, 0.36, 0.35, shade(pale, 0.9)),
    slab(0, 1.94, 0, 0.5, 0.08, 0.5, pale),
  )
  parts.push(
    turned(
      [
        [0.1, 2.02],
        [0.13, 2.05],
        [0.145, 2.08],
        [0.145, 2.18],
        [0.13, 2.19],
        [0.15, 2.27],
        [0.13, 2.37],
        [0.07, 2.43],
        [0, 2.45],
      ],
      18,
      pale,
    ),
  )
  return fuse(...parts)
}
function trellis() {
  const parts: T.BufferGeometry[] = []
  for (const y of [0.35, 0.72, 1.09, 1.46]) parts.push(slab(0, y, 0, 3.2, 0.05, 0.05, pale))
  for (let i = 0; i < 13; i++)
    parts.push(slab((i - 6) * 0.25, 0.08, 0, 0.045, i % 4 === 2 ? 1.62 : 1.42, 0.045, pale))
  return fuse(...parts)
}
// The white screen behind the seat in A45489 and A45517S: open squares of
// 31 cm, with every other upright standing above the top rail.
const screenWidth = 16 * 0.31
function screen() {
  const parts: T.BufferGeometry[] = []
  for (let i = 0; i <= 16; i++) {
    const stout = i % 2 === 0
    parts.push(
      slab((i - 8) * 0.31, 0, 0, stout ? 0.06 : 0.04, stout ? 1.76 : 1.6, stout ? 0.06 : 0.04, pale),
    )
  }
  for (const y of [0.32, 0.63, 0.94, 1.25]) parts.push(slab(0, y, 0.004, screenWidth, 0.04, 0.035, pale))
  parts.push(slab(0, 1.54, 0.004, screenWidth + 0.06, 0.075, 0.05, pale))
  return fuse(...parts)
}
// Cast seat of A45489, 2.95 m long: block arms, a mosaic strip along the seat
// and a high back with a moulded arch. Its colour is that of the plate.
const cast = 0xd9cfbe
function bench() {
  const grain = (x: number, y: number, z: number) =>
    shade(cast, 0.9 + 0.13 * cloud(x * 3 + z * 2, y * 4) + 0.05 * cloud(x * 23, y * 19 + z * 17))
  const arch = (r: number) => (t: number) => [
    0.98 * r * Math.sin(t),
    1.12 + (0.35 + 0.98 * (r - 1)) * Math.cos(t),
  ]
  const back = new T.Shape()
  back.moveTo(-1.42, 0)
  back.lineTo(1.42, 0)
  back.lineTo(1.42, 1.1)
  for (let k = 0; k <= 24; k++) {
    const [x, y] = arch(1)(Math.PI * (0.5 - k / 24))
    back.lineTo(x, y)
  }
  back.lineTo(-1.42, 1.1)
  back.closePath()
  const parts = [
    painted(
      new T.ExtrudeGeometry(back, {
        depth: 0.14,
        curveSegments: 1,
        bevelEnabled: true,
        bevelSize: 0.012,
        bevelThickness: 0.012,
        bevelSegments: 2,
      }).translate(0, 0, -0.4),
      grain,
    ),
  ]
  // A flat moulding follows the arch, with a row of beads under it.
  const ribbon = new T.Shape()
  for (let k = 0; k <= 30; k++) {
    const [x, y] = arch(0.985)(Math.PI * (k / 30 - 0.5))
    if (k) ribbon.lineTo(x, y)
    else ribbon.moveTo(x, y)
  }
  for (let k = 30; k >= 0; k--) {
    const [x, y] = arch(0.87)(Math.PI * (k / 30 - 0.5))
    ribbon.lineTo(x, y)
  }
  parts.push(
    painted(
      new T.ExtrudeGeometry(ribbon, {
        depth: 0.03,
        bevelEnabled: true,
        bevelSize: 0.008,
        bevelThickness: 0.008,
        bevelSegments: 2,
      }).translate(0, 0, -0.25),
      grain,
    ),
  )
  for (let k = 0; k <= 40; k++) {
    const [x, y] = arch(0.835)(Math.PI * (k / 40 - 0.5))
    parts.push(painted(new T.SphereGeometry(0.014, 6, 4).translate(x, y, -0.243), shade(cast, 0.8)))
  }
  for (const i of both) {
    const arm = new T.ExtrudeGeometry(
      new T.Shape(
        [
          [-0.17, 0],
          [0.17, 0],
          [0.17, 0.8],
          [-0.17, 0.8],
        ].map(([x, y]) => new T.Vector2(x, y)),
      ),
      { depth: 0.74, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 },
    )
    parts.push(painted(arm.translate(i * 1.3, 0, -0.4), grain))
    // Four blue tesserae set high in the front of each arm, a strip below.
    for (const x of both)
      for (const y of both)
        parts.push(slab(i * 1.3 + x * 0.034, 0.665 + y * 0.034, 0.353, 0.055, 0.055, 0.006, 0x5d6a84))
    for (let k = 0; k < 5; k++)
      parts.push(slab(i * 1.3 + (k - 2) * 0.05, 0.2, 0.353, 0.04, 0.04, 0.006, 0x7b765f))
  }
  parts.push(slab(0, 0, -0.03, 2.3, 0.42, 0.52, grain), slab(0, 0.42, 0, 2.3, 0.035, 0.58, 0x6f685b))
  parts.push(slab(0, 0.455, 0, 2.3, 0.075, 0.6, grain))
  // The seat's edge is a strip of small pale tiles.
  const roll = dice(12)
  for (let k = 0; k < 74; k++)
    for (const y of [0.462, 0.49])
      parts.push(
        slab((k - 36.5) * 0.031, y, 0.301, 0.026, 0.023, 0.005, mix(0xb9ad97, 0xefe7d8, roll())),
      )
  return fuse(...parts)
}
// The mask fountain of A47055S, 2.5 m high with a basin.
function fountain() {
  const parts = [
    slab(0, 0, -0.3, 1.5, 2.2, 0.5, 0xc9bca4),
    slab(0, 2.2, -0.26, 1.72, 0.12, 0.74, 0xd8ccb5),
    slab(0, 2.32, -0.26, 1.86, 0.24, 0.86, 0xcdc0a8),
  ]
  parts.push(slab(0, 0, -0.02, 0.9, 2.05, 0.1, 0xbfb299), slab(0, 1.2, 0.07, 0.42, 0.5, 0.14, 0xb1a48b))
  parts.push(
    vase(
      [
        [0, 0],
        [0.26, 0],
        [0.2, 0.18],
        [0.42, 0.34],
        [0.74, 0.52],
        [0.8, 0.62],
      ],
      20,
      0xae9f86,
    ).translate(0, 0, 0.4),
  )
  return fuse(...parts)
}

// What each bay and post of the east wall carries. Doors and windows alternate:
// A45557S shows a window in bay 6 and a door in bay 7, A45595S doors in bays 13,
// 15 and 17 with windows between. The two mosaics take turns in the windows.
const picture = (i: number) => (i % 2 ? 'door' : i % 4 ? 'flowers' : 'women')
// Posts 8, 12 and 14 stand by onyx and post 13 by black and white stone. The
// other piers follow the mosaics beside them. Figures are seen at 12 and 14,
// and the one of A47113, right of the flowers, fits only post 15.
const figures = [12, 14, 15]
const pier = (i: number) =>
  i % 3 === 2 || figures.includes(i) ? 'onyx' : i % 3 === 1 ? 'breche' : 'drapery'

// The wall of one bay.
function front(side: Side, i: number) {
  group(0, 0, wallAt, 0, () => {
    if (side === 'west') {
      relief('gallery-west', westWall, 0, 0, 0, 1, 1, 1, 0xffffff)
      relief('gallery-west-marble', westMarble, 0, 0, 0, 1, 1, 1, 0xffffff)
      relief('gallery-west-glass', westGlass, 0, 0, 0, 1, 1, 1, 0xffffff)
      return
    }
    const kind = picture(i)
    relief('gallery-trim', eastTrim, 0, 0, 0, 1, 1, 1, 0xffffff)
    relief('gallery-picture-' + kind, () => eastPicture(kind), 0, 0, 0, 1, 1, 1, 0xffffff)
    if (kind === 'door') {
      relief('gallery-door', eastDoor, 0, 0, 0, 1, 1, 1, 0xffffff)
      relief('gallery-door-glass', eastDoorGlass, 0, 0, 0, 1, 1, 1, 0xffffff)
    } else {
      relief('gallery-window-' + kind, () => eastWindow(kind), 0, 0, 0, 1, 1, 1, 0xffffff)
      relief('gallery-pane', () => eastPane(0), 0, windowHeight[kind], 0, 1, 1, 1, 0xffffff)
    }
  })
}
function bay(side: Side, kind: 'hall' | 'court', i: number) {
  relief('gallery-awning', awning, 0, 0, 0, 1, 1, 1, 0xffffff)
  relief('gallery-porch', porch, 0, 0, 0, 1, 1, 1, 0xffffff)
  roses(6.3, -0.5, i, side)
  if (kind === 'hall') {
    const low = side === 'west' && i < 3 ? dutchRoof : 1
    front(side, i)
    relief('gallery-roof', roofBay, 0, 0, 0, 1, low, 1, 0xffffff)
    relief('gallery-roof-glass', roofGlass, 0, 0, 0, 1, low, 1, 0xffffff)
    box(0, 0, -12.95, L, 5.9, 17.8, wall)
    box(0, 5.9, -12.4, L, low < 1 ? 1.84 : 2.4, 18.8, wall)
  } else {
    // The court side repeats the tiled lip and trough.
    group(0, 0, wallAt, 180, () => relief('gallery-awning', awning, 0, 0, 0, 1, 1, 1, 0xffffff))
  }
}
// Roses in the trough above the tiles. Single canes lean out over the lip,
// uneven and thin in A45489, thicker beyond the Dutch door in A46154. On the
// east A45557S and A45595S show a clean edge with hardly a sprig.
function roses(y: number, z: number, i: number, side: Side) {
  const roll = dice(i * 77 + 5)
  const jog = (k: number) => k * (roll() - 0.5)
  const tones = [0xf0dcd8, 0xe3b9b6, 0xf6eee8, 0xc98a8c]
  const east = side === 'east'
  const n = east ? 3 : 11 + ((i * 5) % 4)
  const plants = (lean: number, size: number) =>
    Array.from({ length: n }, (_, k) => {
      const s = size * (0.6 + 0.7 * roll())
      return {
        x: ((k + 0.5 + jog(0.8)) / n - 0.5) * L,
        y: y - 0.05,
        z: z + jog(0.2),
        size: s,
        height: s * (0.75 + 0.5 * roll()),
        turn: 6.3 * roll(),
        tilt: new T.Vector3(jog(0.7), 1, lean + jog(0.5)).normalize(),
        colour: tones[Math.floor(roll() * tones.length)],
      }
    })
  grow('rose', plants(0.35, east ? 0.26 : 0.42))
  grow('foliage', plants(0.5, east ? 0.22 : 0.36))
  // Canes wander down the tiles in a few places and hang about the lip.
  const drifts = [jog(L), jog(L), jog(L)]
  grow(
    'rose',
    Array.from({ length: east ? 0 : 13 }, (_, k) => {
      const down = 0.9 * Math.sqrt(roll()),
        s = 0.35 + 0.4 * roll()
      return {
        x: Math.max(-L / 2, Math.min(L / 2, drifts[k % 3] + jog(1.5))),
        y: roofAt(down) + 0.03,
        z: down - 0.05,
        size: s,
        height: s * (0.7 + 0.6 * roll()),
        turn: 6.3 * roll(),
        tilt: new T.Vector3(jog(1), 1, 0.5 + jog(0.8)).normalize(),
        colour: tones[Math.floor(roll() * tones.length)],
      }
    }),
  )
}

function court(width: number) {
  const deep = back + 4.9,
    mid = (back - 4.9) / 2
  // Paving with a panel of lawn, enclosed by hedges.
  box(0, 0.01, mid, width, 0.05, -deep, 0xc8bda8)
  lawn(0, mid - 0.6, width - 4.6, 11.2, 0.09)
  hedge(0, 0.05, back + 0.7, width - 0.8, 2.3, 0.9)
  for (const i of both) hedge(i * (width / 2 - 1.8), 0.05, mid - 0.8, 0.6, 0.75, 9.8)
  // No plate shows these courts. The border follows the one of A45514.
  const z = mid + 4.5,
    end = width / 2 - 3
  mixedBorder(
    [
      [-end, z - 0.5],
      [-end * 0.3, z - 0.72],
      [end * 0.4, z - 0.45],
      [end, z - 0.62],
      [end, z + 0.42],
      [end * 0.2, z + 0.62],
      [-end * 0.5, z + 0.4],
      [-end, z + 0.55],
    ],
    { y: 0.08, front: (_x, v) => 0.75 - Math.abs(v - z) },
  )
  relief('gallery-fountain', fountain, 0, 0.05, back + 3.2, 1.25, 1.25, 1.25, 0xffffff)
  for (const i of both) {
    planting('cone', i * 2.3, 0.05, back + 2.4, 1.1, 3.4, 1.1)
    planting('cone', i * 5.2, 0.05, back + 2.1, 1.3, 4.2, 1.3)
    planting('mound', i * 3.6, 0.05, mid - 2.4, 2, 1, 1.7)
    relief('gallery-bench', bench, i * 3.4, 0.06, -7.4, 1, 1, 1, 0xffffff)
  }
  for (let i = -3; i <= 3; i++) {
    relief('gallery-rail', rail, i * 2.3, 0.05, back - 0.2, 1, 1, 1, 0xffffff)
    if (Math.abs(i) > 1) relief('gallery-rail', rail, i * 2.3, 0.05, -5.7, 1, 1, 1, 0xffffff)
  }
}
// The sculpture court, open to the path on the west. A45415 gives the places:
// a totem at (-63.5, 339.3), its pair by the wall, a bench between and a
// planter. A45489 gives the seat and screen just behind the porch.
function sculptureCourt(width: number) {
  const white = 0xffffff,
    mid = (back - 4.9) / 2
  box(0, 0.01, mid, width, 0.05, 17.4, 0xcdc4b2)
  relief('gallery-bench', bench, 0, 0.05, -4.63, 1, 1, 1, white)
  relief('gallery-screen', screen, 0, 0.05, -5.12, 1, 1, 1, white)
  // The rest was measured from the Dutch door, which stands 9.54 m off.
  group(2.94, 0, 0, 0, () => {
    relief('gallery-totem', totem, -6.4, 0.05, -21.85, 1, 1, 1, white, 200)
    relief('gallery-totem', totem, 4.5, 0.05, -20.65, 1, 1, 1, white, 160)
    relief('gallery-bench', bench, -3.6, 0.05, -21.4, 1, 1, 1, white, 180)
    // The palisade makes a small enclosure behind the western bench.
    for (let i = 0; i < 3; i++) relief('gallery-rail', rail, -4.9 + i * 2.2, 0.05, -20.8, 1, 1, 1, white)
    for (const x of [-6, 0.6])
      for (const z of [-17.4, -19.7]) relief('gallery-rail', rail, x, 0.05, z, 1, 1, 1, white, 90)
    box(-7, 0.05, -18.45, 0.75, 0.55, 5.6, 0x5d6f66)
    hedge(-7, 0.5, -18.45, 0.7, 1.15, 5.5)
    lawn(-2.7, -17.45, 5.6, 5.7, 0.09)
    planting('ball', -2.7, 0.1, -19.4, 1.9, 1.5, 1.9)
    relief('gallery-fountain', fountain, -2.7, 0.05, -17.4, 1, 1, 1, white)
    // A47175S looks north through this gate to the Dutch door.
    for (const z of [-14.91, -11.1]) {
      for (const x of [-5.16, -1.83]) relief('gallery-gate-pier', gatePier, x, 0.05, z, 1, 1, 1, white)
      relief('gallery-trellis', trellis, -3.5, 0.05, z, 1, 1, 1, white)
    }
    relief('gallery-trellis', trellis, -5.16, 0.05, -9.3, 1, 1, 1, white, 90)
    relief('gallery-trellis', trellis, -5.16, 0.05, -16.7, 1, 1, 1, white, 90)
    hedge(-5.8, 0.05, -16.4, 0.6, 1.2, 2.6)
    hedge(-5.8, 0.05, -9.2, 0.6, 1.2, 2.8)
    for (const z of [-21.05, -6.5]) {
      box(5.65, 0.05, z, 0.8, 0.6, 0.8, 0x6b6f64)
      planting('cone', 5.65, 0.6, z, 1.25, 3.2, 1.25)
    }
  })
}

export function longGallery(side: Side) {
  const q = line[side],
    west = side === 'west'
  // Turned to face the avenue, local x runs north on the west side, south on the east.
  const bearing = west ? 270 : 90
  const at = (i: number, fn: () => void) => group(q.post, 0, q.start + i * L, bearing, fn)
  for (let i = 0; i <= 27; i++)
    at(i, () => {
      post(side, 0, i)
      // Rainwater pipes stand on every third post in the views of each side.
      if (i % 3 === 0) relief('gallery-pipe', downpipe, 0, 0, west ? 0.3 : 0.25, 1, 1, 1, 0xffffff)
      const court = runs.find((r) => r.kind === 'court' && i > r.from && i < r.to)
      if (court) post(side, wallAt, i)
      if (!west && (i === 6 || i === 21)) {
        const way = i === 6 ? 1 : -1
        relief('gallery-corner' + way, () => eastCorner(way), 0, 0, wallAt, 1, 1, 1, 0xffffff)
        relief('gallery-corner-back' + way, () => eastCornerBack(way), 0, 0, wallAt, 1, 1, 1, 0xffffff)
      }
      if (west || !runs.some((r) => r.kind === 'hall' && i > r.from && i < r.to)) return
      const kind = pier(i)
      relief('gallery-pier-' + kind, () => eastPier(kind), 0, 0, wallAt, 1, 1, 1, 0xffffff)
      if (!figures.includes(i)) return
      relief('gallery-plinth', plinth, -0.1, 0, wallAt + 0.42, 1, 1, 1, 0xffffff)
      relief('gallery-plinth-top', plinthTop, -0.1, 0, wallAt + 0.42, 1, 1, 1, 0xffffff)
      relief('gallery-girl', basketGirl, -0.1, 1.58, wallAt + 0.4, 1, 1, 1, 0xffffff)
    })
  // Plain wall from the hall's corner to the Dutch front.
  if (west) at(3, () => box(-0.2, 0, wallAt - 0.75, 0.3, 5.9, 1.6, pale))
  for (const r of runs) {
    for (let i = r.from; i < r.to; i++) at(i + 0.5, () => bay(side, r.kind, i))
    if (r.kind === 'court') {
      at((r.from + r.to) / 2, () => (west && r.from === 3 ? sculptureCourt : court)((r.to - r.from) * L))
      continue
    }
    for (const [i, south] of [
      [r.from, false],
      [r.to, true],
    ] as const) {
      const flip = south === west
      // The west and east frames run opposite ways along the esplanade.
      const north = west && i === 3
      at(i, () => {
        if (!north) relief('gallery-gable', gable, flip ? 0 : 0.34, 0, 0, 1, 1, 1, 0xffffff)
        const face = flip ? -0.35 : 0.35
        group(face, 0, north ? dutchX : -12.8, flip ? 90 : 270, () => {
          if (north)
            sized(dutchScale, () => {
              // "Le Poète", fresco by Jean Adler, copied from four autochromes.
              const { mural, foot, side, peak } = dutch
              painting(
                'adler',
                [
                  [-mural, foot],
                  [mural, foot],
                  [mural, side],
                  [0, peak],
                  [-mural, side],
                ],
                0,
                0,
                0.02,
                { tone: 0xc9c3be },
              )
              // The fresco lies in a shallow recess. Its edge draws a dark line
              // along both slopes, and a finer one down the sides (A45415).
              for (const i of both) {
                beam(0, peak, 0.02, i * mural, side, 0.02, 0.03, 0.05, 0x5c5651)
                beam(i * mural, side, 0.02, i * mural, foot, 0.02, 0.022, 0.03, 0x6b645e)
              }
              relief('gallery-dutch', dutchGable, 0, 0, 0, 1, 1, 1, 0xffffff)
            })
          else relief('gallery-side', sideDoor, 0, 0, 0, 1, 1, 1, 0xffffff)
        })
      })
    }
  }
}
function sideDoor() {
  const parts: T.BufferGeometry[] = []
  for (const x of [-5.2, 0, 5.2]) {
    const door = x === 0
    const w = door ? 1.7 : 1.5,
      y = door ? 0.1 : 1.5,
      h = door ? 3.1 : 1.9
    parts.push(
      slab(x, y, 0.02, w, h, 0.05, (X, Y) =>
        door ? mix(0x6e4b31, 0x9c7049, cloud(X * 7, Y * 7)) : 0x39464a,
      ),
    )
    for (const i of both)
      parts.push(slab(x + i * (w / 2 + 0.09), y - 0.06, 0.05, 0.18, h + 0.1, 0.18, pale))
    parts.push(slab(x, y + h, 0.08, w + 0.6, 0.18, 0.3, pale))
    if (!door) {
      parts.push(
        slab(x, y - 0.14, 0.1, w + 0.4, 0.12, 0.3, pale),
        slab(x, y, 0.06, 0.06, h, 0.05, pale),
        slab(x, y + 1, 0.06, w, 0.05, 0.05, pale),
      )
    } else {
      // Carved leaves in four rows.
      for (let r = 0; r < 4; r++)
        for (const i of both)
          parts.push(slab(i * 0.39, 0.32 + r * 0.72, 0.06, 0.6, 0.56, 0.05, r % 2 ? 0x8a5e3b : 0x7a5134))
      parts.push(slab(0, 0.1, 0.1, 0.05, 3.1, 0.05, 0x4d3422))
    }
  }
  parts.push(slab(0, 0, 0.05, 15, 0.7, 0.1, shade(wall, 0.84)))
  // Shallow pilasters, a string course and a stepped panel fill the gable.
  for (const x of [-7.6, -2.6, 2.6, 7.6]) parts.push(slab(x, 0.7, 0.05, 0.5, 4.5, 0.1, pale))
  parts.push(slab(0, 5.2, 0.08, 15.7, 0.2, 0.18, pale), slab(0, 5.4, 0.05, 15.7, 0.3, 0.1, wall))
  for (const [k, w] of [7.4, 5, 2.6].entries())
    parts.push(
      slab(0, 6.5 + k * 1.15, 0.05, w, 1.15, 0.1, shade(wall, 0.95)),
      slab(0, 7.57 + k * 1.15, 0.07, w + 0.2, 0.08, 0.14, pale),
    )
  for (let i = 0; i < 7; i++)
    parts.push(slab((i - 3) * 0.95, 6.72, 0.1, 0.6, 0.62, 0.06, i % 2 ? 0xb98a5e : 0xc9a878))
  return fuse(...parts)
}

// Lateral halls, 48.9 by 15 m. Eight bays a side; the plan gives only the outline.
function sideBay() {
  const parts: T.BufferGeometry[] = [],
    w = 6.11,
    z = 7.3
  const add = (...q: T.BufferGeometry[]) => parts.push(...q)
  add(slab(0, 0, z, w, 0.8, 0.24, shade(wall, 0.82)))
  for (const i of both) {
    add(
      slab(i * (w / 2 - 0.22), 0, z + 0.05, 0.44, 5.5, 0.44, pale),
      slab(i * (w / 2 - 0.22), 5, z + 0.1, 0.5, 0.36, 0.56, pale),
    )
  }
  for (let i = 0; i <= 4; i++) add(slab((i - 2) * 1.17, 1.15, z, 0.16, 3.25, 0.26, pale))
  add(
    slab(0, 1.02, z + 0.06, 5, 0.15, 0.42, pale),
    slab(0, 4.35, z + 0.03, 5, 0.18, 0.34, pale),
    slab(0, 3.4, z, 4.7, 0.09, 0.2, pale),
  )
  for (let i = 0; i < 9; i++) add(slab((i - 4) * 0.56, 4.72, z - 0.05, 0.3, 0.3, 0.14, 0xd7c6a7))
  const prof: [number, number][] = [
    [0.1, 5.4],
    [0.3, 5.5],
    [0.3, 5.7],
    [0.62, 5.78],
    [0.62, 6],
    [0.5, 6.08],
  ]
  for (let k = 1; k < prof.length; k++)
    add(
      sheet(
        1,
        1,
        (u, v): V3 => [
          (u - 0.5) * w,
          prof[k - 1][1] + (prof[k][1] - prof[k - 1][1]) * v,
          z + prof[k - 1][0] + (prof[k][0] - prof[k - 1][0]) * v,
        ],
        pale,
      ),
    )
  for (let k = 0; k < 10; k++)
    add(
      sheet(
        14,
        1,
        (u, v): V3 => {
          const t = (k + v) / 10
          return [(u - 0.5) * w, 6.02 + 2.6 * t + 0.08 * (1 - v), z + 0.7 - (z + 0.7) * t]
        },
        (x, _y, q) => mix(0xb49a80, 0x8b7d6d, cloud(x * 2.4, q * 1.5)),
      ),
    )
  return fuse(...parts)
}
function sideGlass() {
  const parts = [
    slab(0, 1.15, 7.22, 4.7, 3.2, 0.06, (x, y) =>
      mix(0x2b3535, 0x727e79, ((y - 1) / 3.4) ** 2 + 0.1 * cloud(x, y)),
    ),
  ]
  const q = fuse(...parts)
  q.name = 'glazed lateral'
  return q
}
function sideEnd() {
  const q = new T.Shape()
  q.moveTo(-7.7, 0)
  q.lineTo(7.7, 0)
  q.lineTo(7.7, 6.4)
  q.lineTo(5.2, 6.4)
  q.lineTo(5.2, 7.5)
  q.lineTo(2.7, 7.5)
  q.lineTo(2.7, 8.6)
  q.lineTo(1.2, 8.6)
  q.lineTo(1.2, 9.2)
  for (const [x, y] of [
    [-1.2, 9.2],
    [-1.2, 8.6],
    [-2.7, 8.6],
    [-2.7, 7.5],
    [-5.2, 7.5],
    [-5.2, 6.4],
    [-7.7, 6.4],
  ])
    q.lineTo(x, y)
  q.closePath()
  const parts = [painted(new T.ExtrudeGeometry(q, { depth: 0.4, bevelEnabled: false }), wall)]
  for (const [y, w, x] of [
    [6.4, 2.6, 6.45],
    [7.5, 2.6, 3.95],
    [8.6, 1.6, 1.95],
  ])
    for (const i of both) parts.push(slab(i * x, y, 0.2, w, 0.14, 0.6, pale))
  parts.push(slab(0, 9.2, 0.2, 2.6, 0.16, 0.62, pale))
  for (let k = 0; k < 3; k++) {
    for (const i of both)
      parts.push(
        slab(i * (1.55 + k * 0.28), 0, 0.5 - k * 0.08, 0.28, 4.3 + k * 0.3, 0.44 - k * 0.1, pale),
      )
    parts.push(slab(0, 4.05 + k * 0.28, 0.5 - k * 0.08, 3.4 + k * 0.56, 0.28, 0.44 - k * 0.1, pale))
  }
  for (let i = 0; i < 4; i++)
    parts.push(
      slab((i - 1.5) * 0.7, 0.05, 0.42, 0.62, 3.3, 0.08, 0x55483a),
      slab((i - 1.5) * 0.7, 0.85, 0.47, 0.44, 2.2, 0.04, 0x26302f),
    )
  parts.push(slab(0, 0, 0.9, 4.6, 0.12, 1.2, 0xc4b9a6), slab(0, 5.6, 0.45, 4.4, 0.9, 0.12, 0xe1d4bb))
  for (let i = 0; i < 9; i++) parts.push(slab((i - 4) * 0.46, 5.75, 0.52, 0.24, 0.6, 0.08, 0xc79a58))
  for (const i of both)
    parts.push(
      slab(i * 5.2, 1.6, 0.41, 1.7, 2.6, 0.06, 0x34403f),
      slab(i * 5.2, 1.45, 0.5, 2.1, 0.14, 0.34, pale),
      slab(i * 5.2, 4.2, 0.48, 2.1, 0.16, 0.26, pale),
      slab(i * 5.2, 1.6, 0.46, 0.08, 2.6, 0.08, pale),
    )
  return fuse(...parts)
}
export function lateral(w: number, d: number) {
  const sx = w / 48.88,
    sz = d / 15.04
  box(0, 0, 0, w - 0.4, 6, 14.4 * sz, wall)
  for (const a of [0, 180])
    group(0, 0, 0, a, () => {
      for (let i = 0; i < 8; i++) {
        const x = (i - 3.5) * 6.11 * sx
        relief('lateral-bay', sideBay, x, 0, 0, sx, 1, sz, 0xffffff)
        relief('lateral-glass', sideGlass, x, 0, 0, sx, 1, sz, 0xffffff)
      }
    })
  for (const a of [90, 270])
    group(0, 0, 0, a, () => relief('lateral-end', sideEnd, 0, 0, w / 2 - 0.4, sz, 1, 1, 0xffffff))
}
