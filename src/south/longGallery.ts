// The French and foreign galleries: one tiled porch 172 m long on marble posts,
// with halls behind it and two planted courts. Bays run along x, avenue at +z,
// and the post line is z = 0. A45489, A45557S, A45594S and A47055S.
import * as T from 'three'
import { beam, box, group, relief, both, sized } from '../kit.ts'
import { painting } from '../paintings.ts'
import {
  ball,
  blend,
  blooms,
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
import { awning } from './galleryEave.ts'
import {
  basketGirl,
  downpipe,
  eastDoor,
  eastEnd,
  endWidth,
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
import { inset, line, pitch, runs } from './towerSites.ts'
import {
  archedSeat,
  domedPier,
  finial,
  hood,
  lampRow,
  leanTo,
  palisade,
  patioFence,
  stems,
  terracotta,
  totem,
  casting,
  openings,
  privet,
  yew,
  shedGate,
} from './poeteCourt.ts'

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
  parts.push(
    slab(0, 5.5, -2.0, L, 0.1, 3.7, 0xffffff),
    slab(0, 5.02, -0.2, L, 0.48, 0.03, 0x2a2724),
    slab(0, 5.9, -2.6, L, 0.1, 4.4, 0xc7b7a4),
  )
  // A shallow beam from each post to the wall.
  parts.push(slab(-L / 2, 4.95, -1.9, 0.3, 0.26, 3.7, 0xf0ede6))
  // Trough above the tiles, with the small blocks which carry it.
  parts.push(slab(0, 6, -0.62, L, 0.34, 0.5, pale), slab(0, 6.32, -0.6, L, 0.08, 0.6, pale))
  parts.push(slab(0, 6.4, -0.62, L, 0.02, 0.44, 0x5c4c37))
  for (let i = 0; i < 8; i++) parts.push(slab((i - 3.5) * (L / 8), 5.86, -0.35, 0.22, 0.24, 0.3, wall))
  return fuse(...parts)
}

// One console of the outer eave, its wall face at z = 0 and its nose toward -z.
function eave(x: number) {
  const q = new T.Shape()
  q.moveTo(0, 7.22)
  q.lineTo(0.07, 7.22)
  q.quadraticCurveTo(0.12, 7.48, 0.4, 7.68)
  q.lineTo(0.42, 7.78)
  q.lineTo(0, 7.78)
  q.closePath()
  const g = new T.ExtrudeGeometry(q, { depth: 0.12, curveSegments: 8, bevelEnabled: false })
  return painted(
    g
      .translate(0, 0, -0.06)
      .rotateY(Math.PI / 2)
      .translate(x, 0, 0),
    wall,
  )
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
  return fuse(...parts)
}
// The outer elevation is a plain wall under the same bracketed eave, with
// close upright bars between the brackets (A45415).
function outerEave() {
  const parts: T.BufferGeometry[] = []
  const add = (...q: T.BufferGeometry[]) => parts.push(...q)
  const outer = back - 0.02
  add(eave(0).translate(0, 0, outer))
  add(
    slab(0, 7.78, outer - 0.3, L, 0.05, 0.62, 0xc4baa8),
    slab(0, 7.83, outer - 0.33, L, 0.13, 0.68, pale),
    slab(0, 7.96, outer - 0.2, L, 0.44, 0.5, shade(pale, 0.97)),
  )
  add(
    slab(0, 7.13, outer - 0.04, L, 0.06, 0.1, pale),
    slab(0, 7.19, outer + 0.03, L, 0.6, 0.02, 0x57544c),
  )
  for (let i = 0; i < 22; i++)
    add(slab(((i + 0.5) / 22 - 0.5) * L, 7.19, outer - 0.02, 0.1, 0.6, 0.08, wall))
  add(slab(0, 6.4, outer + 0.2, L, 2, 0.36, pale))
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
  q.lineTo(back - 0.03, 8.75)
  q.lineTo(back - 0.03, 0)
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
// gave the shapes. A45489 sees the same front from the east, and only one place
// suits all three plates, within 6 px: midway between two posts, at 0.93 of the
// first size. X is zero on the ridge. The other three court ends keep the
// plainer gable above.
const dutchAt = 3.462,
  dutchX = -13.35,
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
          shade(pale, 0.96),
        ),
      )
    const l = (half + 1.615) / 2,
      w = half - 1.615
    add(slab(i * l + door * (1 - l / half), 0, 0.09, w, 0.94, 0.18, shade(wall, 0.88)))
    // Terracotta panel in a plain frame.
    const X = i * 5.4 - 0.02
    add(slab(X, 0.94, 0.0, 1.74, 3.33, 0.04, 0x8a5d44), terracotta(1.74, 3.33).translate(X, 0.94, 0.022))
    for (const e of both) add(slab(X + e * 1.09, 0.94, 0.04, 0.42, 3.33, 0.08, pale))
    add(slab(X, 4.27, 0.07, 2.56, 0.1, 0.16, pale))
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
  parts.push(finial().translate(0, 0.05, 0))
  return fuse(...parts)
}
function trellis() {
  const parts: T.BufferGeometry[] = []
  for (const y of [0.35, 0.72, 1.09, 1.46]) parts.push(slab(0, y, 0, 3.2, 0.05, 0.05, pale))
  for (let i = 0; i < 13; i++)
    parts.push(slab((i - 6) * 0.25, 0.08, 0, 0.045, i % 4 === 2 ? 1.62 : 1.42, 0.045, pale))
  return fuse(...parts)
}
function bench() {
  const arch = sheet(
    18,
    5,
    (u, v): V3 => [(u - 0.5) * 2.1, 0.45 + v * (0.35 + 0.5 * Math.sin(u * Math.PI)), -0.28],
    (x, y) => mix(0xb7aea0, 0x8e8779, cloud(x * 4, y * 5)),
  )
  const rear = sheet(
    18,
    1,
    (u, v): V3 => [(0.5 - u) * 2.1, v * (0.8 + 0.5 * Math.sin(u * Math.PI)), -0.42],
    0xa59b8b,
  )
  const top = sheet(
    18,
    1,
    (u, v): V3 => [(u - 0.5) * 2.1, 0.8 + 0.5 * Math.sin(u * Math.PI), -0.28 - 0.14 * v],
    0xc9c0b0,
  )
  return fuse(
    arch,
    rear,
    top,
    slab(0, 0, 0, 2.1, 0.42, 0.55, 0xa99f8f),
    slab(0, 0.42, 0.02, 2.2, 0.07, 0.62, 0xc9bfae),
    ...both.map((i) => slab(i * 1.16, 0, -0.06, 0.24, 0.86, 0.76, 0xb7ad9d)),
  )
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

// What each bay and post of the east wall carries. The door of bay 8 is in
// A45557S and that of bay 11 in A45594S, each with a matched onyx to its south.
const pictures = ['women', 'flowers', 'door'] as const
const piers = ['onyx', 'drapery', 'breche'] as const

// The wall of one bay. A part bay at a hall's end keeps its proportions.
function front(side: Side, i: number, cut = false) {
  group(0, 0, wallAt, 0, () => {
    if (side === 'west') {
      const w = cut ? endWidth / L : 1
      relief('gallery-west', westWall, 0, 0, 0, w, 1, 1, 0xffffff)
      relief('gallery-west-marble', westMarble, 0, 0, 0, w, 1, 1, 0xffffff)
      relief('gallery-west-glass', westGlass, 0, 0, 0, w, 1, 1, 0xffffff)
      return
    }
    if (cut) {
      relief('gallery-trim', eastTrim, 0, 0, 0, endWidth / L, 1, 1, 0xffffff)
      relief('gallery-end', eastEnd, 0, 0, 0, 1, 1, 1, 0xffffff)
      return
    }
    const kind = pictures[i % 3]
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
  roses(6.3, -0.22, i)
  if (kind === 'hall') {
    // The long hall stops short of its end posts, at z = 346.9 in A45415.
    const cut = i === 6 || i === 20 ? inset / L : 0,
      w = 1 - cut,
      low = side === 'west' && i < 3 ? dutchRoof : 1
    if (!cut) front(side, i)
    group(((i === 6) === (side === 'east') ? 1 : -1) * 0.5 * cut * L, 0, 0, 0, () => {
      relief('gallery-roof', roofBay, 0, 0, 0, w, low, 1, 0xffffff)
      relief('gallery-eave', outerEave, 0, low < 1 ? 0.6 : 0, 0, w, low, 1, 0xffffff)
      relief('gallery-roof-glass', roofGlass, 0, 0, 0, w, low, 1, 0xffffff)
      if (cut) front(side, i, true)
      box(0, 0, -12.95, L * w, 5.9, 17.8, pale)
      box(0, 5.9, -12.4, L * w, low < 1 ? 1.84 : 2.4, 18.8, wall)
    })
  } else {
    // The court side repeats the tiled lip and trough.
    group(0, 0, wallAt, 180, () => relief('gallery-awning', awning, 0, 0, 0, 1, 1, 1, 0xffffff))
  }
}
// Roses in the trough above the tiles. Single canes lean out over the lip,
// uneven and thin in A45489, thicker beyond the Dutch door in A46154.
function roses(y: number, z: number, i: number) {
  const roll = dice(i * 77 + 5)
  const jog = (k: number) => k * (roll() - 0.5)
  const tones = [0xf0dcd8, 0xe3b9b6, 0xf6eee8, 0xc98a8c]
  const n = 11 + ((i * 5) % 4)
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
  grow('rose', plants(0.35, 0.65))
  grow('foliage', plants(0.5, 0.55))
  // Canes wander down the tiles in a few places and hang about the lip.
  const drifts = [jog(L), jog(L), jog(L)]
  grow(
    'rose',
    Array.from({ length: 13 }, (_, k) => {
      const down = 1.45 * Math.sqrt(roll()),
        s = 0.35 + 0.4 * roll()
      return {
        x: Math.max(-L / 2, Math.min(L / 2, drifts[k % 3] + jog(1.5))),
        y: 5.82 - 0.313 * down,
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
  box(0, 0.05, mid - 0.6, width - 4.6, 0.05, 11.2, 0x647b3e)
  lawn(0, mid - 0.6, width - 4.6, 11.2, 0.103)
  hedge(0, 0.05, back + 0.7, width - 0.8, 2.3, 0.9)
  for (const i of both) hedge(i * (width / 2 - 1.8), 0.05, mid - 0.8, 0.6, 0.75, 9.8)
  blooms(0, 0.08, mid + 4.5, width - 6, 0.5, 0.8, [0xc8432f, 0xe7a54a, 0xe8dccb], false)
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
// a totem at (-61.8, 341.5), its pair by the wall, a bench between and a
// planter. The eastern bench stands just behind the porch in A45489.
function planter() {
  const green = (x: number, y: number) => mix(0x4a514b, 0x737a72, cloud(x * 2.2, y * 7))
  const parts = [slab(0, 0.06, 0, 5.7, 0.36, 0.72, green), slab(0, 0.42, 0, 5.73, 0.016, 0.75, 0x6d776f)]
  for (const x of [-2.4, 0, 2.4]) parts.push(slab(x, 0, 0, 0.12, 0.06, 0.66, 0x3a3f3a))
  return fuse(...parts, slab(0, 0.45, 0, 5.6, 0.012, 0.62, 0x3b3026))
}
function sculptureCourt(width: number) {
  const white = 0xffffff,
    mid = (back - 4.9) / 2
  box(0, 0.01, mid, width, 0.05, 17.4, 0xcdc4b2)
  relief('gallery-totem', totem, -6.4, 0.05, -21.85, 1, 1, 1, white)
  relief('gallery-bronze', () => casting(false), -6.4, 0.05, -21.85, 1, 1, 1, white, 46)
  relief('gallery-totem', totem, 2.1, 0.05, -21.2, 1.07, 1.075, 1.07, white)
  relief('gallery-bronze-pair', () => casting(true), 2.1, 0.05, -21.2, 1.07, 1.075, 1.07, white, -10)
  relief('gallery-seat', archedSeat, -4.55, 0.05, -22.2, 1, 1, 1, white, 180)
  relief('gallery-bench', bench, -4.2, 0.05, -5.75, 1.2, 1.1, 1.1, white)
  // White palisades between four domed piers, behind the seat and the hedge.
  const piers = [
    [-0.2, -21.05],
    [-6.05, -21.4],
    [-4.5, -19.35],
    [-0.1, -16.85],
  ]
  for (const [x, z] of piers) relief('gallery-domed-pier', domedPier, x, 0.05, z, 1, 1.07, 1, white)
  for (let i = 1; i < piers.length; i++) {
    const [ax, az] = piers[i - 1],
      [bx, bz] = piers[i]
    const long = Math.hypot(bx - ax, bz - az) - 0.46
    const turn = (Math.atan2(bz - az, bx - ax) * 180) / Math.PI
    relief(
      'gallery-palisade-' + i,
      () => palisade(long),
      (ax + bx) / 2,
      0.05,
      (az + bz) / 2,
      1,
      1.11,
      1,
      white,
      turn,
    )
  }
  // The same rail stands behind the eastern bench.
  for (let i = 0; i < 3; i++) relief('gallery-rail', rail, -4.9 + i * 2.2, 0.05, -6.6, 1, 1, 1, white)
  for (const x of [-6, 0.6])
    for (const z of [-17.4, -19.7]) relief('gallery-rail', rail, x, 0.05, z, 1, 1, 1, white, 90)
  // A clipped hedge on bare stems, in a long green box.
  relief('gallery-planter', planter, -7, 0.05, -19.12, 1, 1, 1, white, 90)
  relief('gallery-stems', () => stems(5.5), -7, 0.44, -19.12, 1, 1, 1, white, 90)
  relief('gallery-privet', () => privet(5.5), -7, 0.58, -19.12, 1, 1, 1, white, 90)
  // By the wall of the long hall: the patio fence and the hood of its door.
  relief('gallery-patio-fence', patioFence, -13.15, 0.05, -21.98, 1, 1, 1, white, 180)
  relief('gallery-hood', hood, -14.55, 0.05, -21.9, 1, 1, 1, white, 180)
  relief('gallery-shed-gate', shedGate, 6.8, 0.02, -22.2, 1, 1, 1, white, 90)
  relief('gallery-lean-to', leanTo, 11, 0.02, -22.75, 1, 1, 1, white, 90)
  relief('gallery-lamps', () => lampRow(9), -16.3, 0.02, -21.9, 1, 1, 1, white, 180)
  relief('gallery-openings', openings, 11.1, 0.02, -21.88, 1, 1, 1, white, 180)
  box(-2.7, 0.05, -17.45, 5.6, 0.06, 5.7, 0x6a7d45)
  lawn(-2.7, -17.45, 5.6, 5.7, 0.113)
  planting('ball', -2.7, 0.1, -19.2, 1.2, 0.8, 1.2)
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
    relief('gallery-yew', yew, 5.65, 0.6, z, 1, 1, 1, white, z * 40)
  }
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
      // Rainwater pipes stand on every third post in both views of each side.
      if (i % 3 === 1) relief('gallery-pipe', downpipe, 0.28, 0, 0.12, 1, 1, 1, 0xffffff)
      const court = runs.find((r) => r.kind === 'court' && i > r.from && i < r.to)
      if (court && !(west && i === 4)) post(side, wallAt, i)
      if (west || !runs.some((r) => r.kind === 'hall' && i > r.from && i < r.to)) return
      const kind = piers[i % 3]
      relief('gallery-pier-' + kind, () => eastPier(kind), 0, 0, wallAt, 1, 1, 1, 0xffffff)
      if (kind === 'breche') return
      relief('gallery-plinth', plinth, -0.1, 0, wallAt + 0.42, 1, 1, 1, 0xffffff)
      relief('gallery-plinth-top', plinthTop, -0.1, 0, wallAt + 0.42, 1, 1, 1, 0xffffff)
      relief('gallery-girl', basketGirl, -0.1, 1.58, wallAt + 0.4, 1, 1, 1, 0xffffff)
    })
  // North of the sculpture court the wall runs on for one bay and ends in a
  // pier. The postcard and A45489 both show it before the Dutch door.
  if (west) {
    at(3.5, () => front('west', 3))
    const w = (dutchAt - 3) * L
    at(3 + (dutchAt - 3) / 2, () => {
      relief('gallery-roof', roofBay, 0, 0, 0, w / L, dutchRoof, 1, 0xffffff)
      relief('gallery-eave', outerEave, 0, 0.6, 0, w / L, dutchRoof, 1, 0xffffff)
      relief('gallery-roof-glass', roofGlass, 0, 0, 0, w / L, dutchRoof, 1, 0xffffff)
      box(0, 0, -12.95, w, 5.9, 17.8, pale)
      box(0, 5.9, -12.4, w, 1.84, 18.8, wall)
    })
    at(4, () => box(0, 0.1, wallAt - 0.1, 0.42, 5.1, 0.36, pale))
  }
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
      const shift = i === 6 ? inset / L : i === 21 ? -inset / L : 0
      // The west and east frames run opposite ways along the esplanade.
      const north = west && i === 3
      at(north ? dutchAt : i + shift, () => {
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
                beam(0, peak, 0.02, i * mural, side, 0.02, 0.022, 0.035, 0x7b746c)
                beam(i * mural, side, 0.02, i * mural, foot, 0.02, 0.014, 0.02, 0x8a837b)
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
