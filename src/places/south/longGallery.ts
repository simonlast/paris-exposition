// The French and foreign galleries: one tiled porch 172 m long on marble posts,
// with halls behind it and two planted courts. Bays run along x, avenue at +z,
// and the post line is z = 0. A45489, A45557S, A45594S and A47055S.
import * as T from 'three'
import { box, group, groundForm, relief, both, sized } from '../../kit/kit.ts'
import { painting } from '../../kit/paintings.ts'
import { dice, fuse, painted, sheet, slab, softSlab, turned, vase, type V3 } from '../../kit/southKit.ts'
import { grow } from '../../plants/bedding.ts'
import { lawn } from '../../plants/gardens.ts'
import { cloud, mix, shade } from './plumet.ts'
import { awning, courtEave, dancersEave, ceiling, roofAt } from './galleryEave.ts'
import {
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
  postBands,
  nicheMarble,
  greyPost,
  redPost,
  westGlass,
  westMarble,
  westWall,
  windowHeight,
} from './galleryWall.ts'
import {
  clayPot,
  dutchDoor,
  dutchGable,
  dutchGlass,
  fence,
  fenceLength,
  fresco,
  gatePier,
  niche,
  panelAt,
  potSoil,
  tiledSeat,
  tub,
} from './dutchFront.ts'
import {
  casting,
  domedPier,
  hood,
  lampRow,
  leanTo,
  openings,
  patioFence,
  privet,
  shedGate,
  stems,
  totem,
} from './poeteCourt.ts'
import { bernardCourt, brecciaPost } from './bernardCourt.ts'
import { decoratorsCourt } from './classSeven.ts'
import { firstCourt } from './firstCourt.ts'
import { eastEave, eastLamps, eastPlanting } from './eastEave.ts'
import { porchEdge, gravelBank, porchFloorLift } from '../../ground/porch.ts'
import {
  courtAt,
  dutchEnd,
  east as french,
  galleryStatues,
  line,
  pitch,
  runs,
  tower,
} from './towerSites.ts'

const L = pitch,
  // Faces of the back walls, seen from the post line.
  wallAt = { west: -3.84, east: french.wall },
  back = -21.84,
  wall = 0xefe6d6,
  pale = 0xf8f2e5,
  slate = 0x3c3f40
type Side = 'west' | 'east'
// Front of the solid halls behind the walls.
const frontOf: Record<Side, number> = { west: -4.05, east: french.wall - 0.21 }
// Share of a bay between the first post and the northern wine tower.
const stub: Record<Side, number> = {
  west: (line.west.start - tower.north.west - tower.reach) / L,
  east: (line.east.start - tower.north.east - tower.reach) / L,
}

export function post(side: Side, z: number, i: number) {
  if (side === 'west') greyPost(z, i)
  else redPost(z, i)
  relief('gallery-bands-' + side, () => postBands(side), 0, 0, z, 1, 1, 1, 0xffffff)
}

// The face of the slabs under one bay. The ground's shader draws each slab, so no two
// bays are alike. See ground/porch.ts.
function porchFloor(back: number, long = L) {
  const front = porchEdge.kerb
  const deep = front - back
  groundForm(
    'gallery-floor-' + deep.toFixed(2) + (long < L ? '-stub' : ''),
    () =>
      new T.PlaneGeometry(long, deep)
        .rotateX(-Math.PI / 2)
        .translate(0, porchFloorLift, front - deep / 2),
    0xffffff,
  )
  groundForm(
    'gallery-bank' + (long < L ? '-stub' : ''),
    () => {
      const { height, width } = gravelBank
      const g = new T.PlaneGeometry(long, width, 1, 6)
        .rotateX(-Math.PI / 2)
        .translate(0, 0, front + width / 2)
      const p = g.getAttribute('position')
      for (let i = 0; i < p.count; i++)
        p.setY(i, (height + 0.004) * (1 - (p.getZ(i) - front) / width) ** 2 - 0.004)
      g.computeVertexNormals()
      return g
    },
    0xffffff,
  )
}

// The kerb's stones, a quarter of a bay long. Their joints go through to the top, where
// ground/porch.ts draws them, and miss those of the slabs.
const kerbStones = () =>
  [-0.4375, -0.25, 0, 0.25, 0.4375].map((x, i) => {
    const end = i % 4 === 0
    // Grey cast stone like the floor, rubbed pale along its edge and dark with earth at its foot
    // (A45594S, A45595S). It was cream and stood out as a brown line along the whole walk.
    const own = [0xe6e2d9, 0xeeeae1, 0xdfdbd1, 0xeae6dc, 0xe6e2d9][i]
    const tone = (_x: number, y: number) => mix(0xc2bcb0, own, y > 0.05 ? 1 : 0)
    return slab(
      x * L,
      0,
      0.32 - 0.003 * (i % 2),
      L / (end ? 8 : 4) - (end ? 0.004 : 0.008),
      0.105,
      0.25,
      tone,
    )
  })

// Structure of one bay over the porch, common to halls and courts.
function porch(open = false, wide = false) {
  const more = wide ? wallAt.west - courtAt : 0
  const parts: T.BufferGeometry[] = []
  const paving = (x: number, z: number) => mix(0xe4ddd0, 0xcfc7b8, cloud(x * 2, z * 2))
  // No dark edge shows toward the southern court (A46160).
  parts.push(slab(0, 0, -1.8 - more / 2, L, 0.094, 4.1 + more, wide ? 0xcfc7b8 : 0x9b9384))
  // Pale slabs, two to a bay, with a kerb along the path.
  for (const i of both)
    for (let k = 0; k < 3; k++)
      parts.push(
        slab((i * L) / 4, 0, -0.44 - k * 1.27, L / 2 - 0.012, 0.1, 1.258, (x, _y, z) =>
          paving(x + i * 7, z + k * 3),
        ),
      )
  if (wide)
    for (const i of both)
      parts.push(
        slab((i * L) / 4, 0, -0.44 - 2.5 * 1.27 - more / 2, L / 2 - 0.012, 0.1, more, (x, _y, z) =>
          paving(x + i * 7, z),
        ),
      )
  parts.push(...kerbStones())
  parts.push(
    slab(0, ceiling, -1.9 - more / 2, L, 0.1, 3.9 + more, 0xffffff),
    open
      ? slab(0, 5.9, -2.1 - more / 2, L, 0.1, 3.4 + more, 0xc7b7a4)
      : slab(0, 5.9, -2.6, L, 0.1, 4.4, 0xc7b7a4),
  )
  // A board closes the gap between the pierced beam and the tiles. Without it low
  // sun came in over the beam as a row of teeth.
  parts.push(slab(0, 5.27, -0.04, L, 0.5, 0.1, 0x5b5146))
  // A shallow beam from each post to the wall.
  parts.push(softSlab(-L / 2, 4.95, -1.9 - more / 2, 0.3, 0.26, 3.7 + more, 0xf0ede6))
  // Trough above the tiles, with the small blocks which carry it.
  parts.push(slab(0, 6, -0.62, L, 0.34, 0.5, pale), slab(0, 6.32, -0.6, L, 0.08, 0.6, pale))
  parts.push(slab(0, 6.4, -0.62, L, 0.02, 0.44, 0x5c4c37))
  for (let i = 0; i < 8; i++) parts.push(slab((i - 3.5) * (L / 8), 5.86, -0.35, 0.22, 0.24, 0.3, wall))
  return fuse(...parts)
}

// The same bay on the French side, whose porch is taller and deeper.
function eastPorch(open: boolean) {
  const parts: T.BufferGeometry[] = [],
    { ceiling, eave } = french,
    back = open ? french.court - 0.3 : french.wall,
    deep = 0.19 - back,
    middle = 0.19 - deep / 2,
    // The roof runs through below the troughs, one on each side of an open porch.
    behind = open ? french.court + eave.trough.out : french.wall + 0.02,
    before = eave.trough.out
  const paving = (x: number, z: number) => mix(0xe4ddd0, 0xcfc7b8, cloud(x * 2, z * 2))
  parts.push(slab(0, 0, middle, L, 0.094, deep + 0.05, open ? 0xcfc7b8 : 0x9b9384))
  for (const i of both)
    for (let k = 0; k < 3; k++)
      parts.push(
        slab(
          (i * L) / 4,
          0,
          0.19 - ((k + 0.5) * deep) / 3,
          L / 2 - 0.005,
          0.1,
          deep / 3 - 0.005,
          (x, _y, z) => paving(x + i * 7, z + k * 3),
        ),
      )
  parts.push(...kerbStones())
  const inner = open ? french.court + eave.beam.half : french.wall
  parts.push(
    slab(0, ceiling, (inner - eave.beam.half) / 2, L, 0.1, -inner - eave.beam.half + 0.1, 0xffffff),
  )
  const roof = eave.roof
  parts.push(slab(0, roof, (before + behind) / 2, L, 0.06, before - behind, 0xb9b2a5))
  // Closed above both beams, so that no low sun comes in over them.
  for (const z of open ? [0, french.court] : [0])
    parts.push(slab(0, eave.beam.top, z, L, roof - eave.beam.top, 0.12, 0x5b5146))
  // A shallow beam from each post to the wall (A46158S).
  parts.push(
    softSlab(
      -L / 2,
      5.48,
      (inner - eave.beam.half) / 2,
      0.3,
      ceiling - 5.47,
      -inner - eave.beam.half,
      0xf0ede6,
    ),
  )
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
// Ridge and gable top over the French hall: A47960S sees the roof meet the front of the
// decorators' court a hand's breadth below its coping.
const ridgeOf = { west: 12.4, east: 11.42 }
// On the French side the small windows stand right over the wall of the porch, under a thin
// eave (A47960S). How far they lie behind and above those of the other gallery.
const highWall = { back: 1.53, up: 0.19 }
function roofBay(side: Side = 'west') {
  const west = side === 'west',
    ridge = ridgeOf[side]
  const parts: T.BufferGeometry[] = []
  const add = (...q: T.BufferGeometry[]) => parts.push(...q)
  const z = west ? -2.7 : -2.7 - highWall.back,
    up = west ? 0 : highWall.up
  // Clerestory: five square lights between bracketed piers.
  add(
    slab(0, 5.9, z - 0.15, L, 1.12 + up, 0.3, wall),
    slab(0, 7.62 + up, z - 0.15, L, 0.25 + up, 0.3, wall),
  )
  for (let i = 0; i <= 5; i++) add(slab((i - 2.5) * 1.0, 7 + up, z - 0.15, 0.42, 0.65, 0.3, wall))
  for (const i of both)
    add(
      slab(i * (L / 2 - 0.16), 5.9, z, 0.32, 1.95, 0.42, wall),
      slab(i * 2.86, 7 + up, z - 0.15, 0.4, 0.65, 0.3, wall),
    )
  if (west) {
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
  } else {
    // A plain eave a hand high, on one block at each bay line.
    for (const i of both) add(slab(i * (L / 2 - 0.1), 7.84, z + 0.16, 0.2, 0.32, 0.32, wall))
    add(slab(0, 8.14, z + 0.13, L, 0.13, 0.52, pale), slab(0, 8.27, z + 0.11, L, 0.04, 0.6, 0x8b877e))
  }
  // Roof slopes: grey felt in long strips that lap downhill, streaked by rain.
  // pc-esplanade-night looks along them, A-144_0047 down on them by day.
  const course = 11,
    cell = 16
  const slope = (o: number, y: number, O: number, Y: number) => {
    for (let k = 0; k < course; k++) {
      const a = k / course,
        b = (k + 1) / course
      const own = 0.9 + 0.16 * cloud(k * 3.7 + o, 2)
      add(
        sheet(
          cell,
          3,
          (u, v): V3 => {
            // Each strip turns down at its lower edge, or a low eye sees the sky through the lap.
            const t = a + (b - a) * Math.max(0, 1.5 * v - 0.5)
            return [
              (o > O ? u - 0.5 : 0.5 - u) * L,
              y + (Y - y) * t + (v ? 0.027 * (1 - v) : -0.004),
              o + (O - o) * t,
            ]
          },
          (x, _y, w) => {
            const run = cloud(x * 3.4, w * 0.35)
            return shade(mix(0x5f5d59, 0x827f79, run), own - (w > z + 0.1 || w < back - 0.1 ? 0.08 : 0))
          },
        ),
      )
    }
  }
  slope(west ? -1.86 : z + 0.4, west ? 8.38 : 8.29, -12.25, ridge)
  slope(back - 0.5, 8.5, -12.25, ridge)
  add(slab(0, ridge - 0.04, -12.25, L, 0.1, 0.34, 0x6f6d68))
  return fuse(...parts)
}
// A long hall is lit from its ridge: wired glass 4.4 m down each slope, in bars
// half a metre apart, with a batten halfway and a flat bar at every bay.
function ridgeLight(side: Side) {
  const parts: T.BufferGeometry[] = [],
    ridge = ridgeOf[side],
    rises = side === 'west' ? [0.387, 0.387] : [(ridge - 8.5) / 10.09, (ridge - 8.29) / 8.42],
    rise = Math.max(...rises),
    down = 4.4 / Math.hypot(1, rise),
    n = 24
  for (const i of both) {
    const at = (t: number, up: number) => [
      ridge + 0.07 - rises[(i + 1) / 2] * down * t + up,
      -12.25 + i * (0.12 + down * t),
    ]
    // One pane, or a bar over it, from a to b down the slope.
    const strip = (x: number, X: number, a: number, b: number, up: number, tone: number) =>
      parts.push(
        sheet(
          1,
          1,
          (u, v): V3 => {
            const [y, z] = at(a + (b - a) * v, up)
            return [i < 0 ? x + (X - x) * u : X + (x - X) * u, y, z]
          },
          tone,
        ),
      )
    for (let k = 0; k < n; k++) {
      const x = (k / n - 0.5) * L,
        X = x + L / n
      for (const [a, b] of [
        [0, 0.5],
        [0.5, 1],
      ]) {
        const own = cloud(k * 5.3 + a * 9, i * 4)
        // Ribbed sheets: a light and a dark flank to each rib, down the slope.
        strip(x, (x + X) / 2, a, b, 0.05, mix(0x8d9893, 0xb4bcb5, own))
        strip((x + X) / 2, X, a, b, 0.05, mix(0x7a8581, 0xa0a9a2, own))
      }
    }
    // The sheets lap at the middle of each bay.
    strip(-0.04, 0.04, 0, 1, 0.07, 0x5d5c58)
    strip(-L / 2 - 0.05, -L / 2 + 0.05, 0, 1, 0.1, 0x5d5c58)
    strip(-L / 2, L / 2, 0.49, 0.51, 0.1, 0x6b6a65)
    strip(-L / 2, L / 2, 0.985, 1.015, 0.1, 0xc3bfb4)
  }
  const q = fuse(...parts)
  q.name = 'glazed ridge'
  return q
}
// Small lights lie low on the avenue slope, one to every second post.
function eaveLight(glass: boolean) {
  const rise = (12.4 - 8.38) / 10.39,
    slant = Math.hypot(1, rise),
    parts: T.BufferGeometry[] = []
  const [w, d] = [3.2, 2.1]
  const turn = (g: T.BufferGeometry) =>
    g.rotateX(Math.atan(rise)).translate(0, 12.4 - (rise * 8.77) / slant, -12.25 + 8.77 / slant)
  if (glass) {
    parts.push(slab(0, 0.13, 0, w - 0.1, 0.03, d - 0.1, 0x9aa6a2))
    for (let k = 1; k < 7; k++)
      parts.push(slab((k / 7 - 0.5) * w, 0.15, 0, 0.04, 0.03, d - 0.1, 0xc4c2b8))
  } else {
    for (const i of both)
      parts.push(
        slab(i * (w / 2), -0.1, 0, 0.08, 0.3, d, 0xa8a59c),
        slab(0, -0.1, i * (d / 2), w, 0.3, 0.08, 0xa8a59c),
      )
  }
  const q = turn(fuse(...parts))
  if (glass) q.name = 'glazed eave light'
  return q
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
  q.name = 'glazed window, clerestory'
  return q
}

// A gable end. Outline follows the roof; front +z after it is turned.
function gable(back0 = -3.88, top = 12.75, brow = -2.7) {
  const q = new T.Shape()
  q.moveTo(back0, 0)
  q.lineTo(back0, 5.9)
  q.lineTo(brow, 5.9)
  q.lineTo(brow, 8.5)
  q.lineTo(-12.25, top)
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
  cap(-12.25, top, brow + 0.2, 8.45)
  cap(back - 0.3, 8.8, -12.25, top)
  return fuse(...parts)
}

// The Dutch entrance at the north end of the sculpture court. A47175S and A45415
// gave the shapes, at 0.93 of their first size. The front stands on the line of
// the third post, where the air photograph has the court's end wall. X is zero
// on the ridge. The other three court ends keep the plainer gable above.
const { x: dutchX, scale: dutchScale } = dutchEnd,
  // The hall behind keeps its ridge below the parapet.
  dutchRoof = 0.92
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
  // Cast in blocks: each has its own tone, rain has greyed the foot and the
  // ledges, and thin joints run between them.
  const grain = (x: number, y: number, z: number) => {
    const block = cloud(
      Math.floor((x + 1.42) / 0.71) * 5.3 + (z > 0 ? 9 : 0),
      Math.floor(y / 0.55) * 3.7,
    )
    const wet = Math.max(0, 0.35 - y) * 0.7 + 0.16 * cloud(x * 9, 0.4) * cloud(x * 2, y * 1.5)
    return shade(
      mix(cast, 0xa79f90, Math.min(0.7, 0.45 * block + wet)),
      0.88 + 0.14 * cloud(x * 3 + z * 2, y * 4) + 0.1 * cloud(x * 23, y * 19 + z * 17),
    )
  }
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
  for (const x of [-0.71, 0, 0.71])
    parts.push(slab(x, 0.53, -0.246, 0.007, x ? 0.42 : 0.72, 0.004, 0x857c6d))
  parts.push(slab(0, 0.8, -0.246, 2.2, 0.007, 0.004, 0x857c6d))
  for (const x of [-0.58, 0.58]) parts.push(slab(x, 0, 0.231, 0.007, 0.42, 0.004, 0x857c6d))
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
// A46158S shows a third picture, fans of fine lines, in the bay before the first court.
const picture = (i: number) => (i === 2 ? 'fans' : i % 2 ? 'door' : i % 4 ? 'flowers' : 'women')
// Posts 8, 12 and 14 stand by onyx and post 13 by black and white stone. The
// other piers follow the mosaics beside them. Figures are seen at 12 and 14 in
// June. A47113 shows the girl of post 14 in September between two mosaics, so she
// had been moved: where to is not known.
const figures: readonly number[] = galleryStatues.posts
const pier = (i: number) =>
  i < 3
    ? 'plain'
    : i % 3 === 2 || i === 15 || figures.includes(i)
      ? 'onyx'
      : i % 3 === 1
        ? 'breche'
        : 'drapery'

// The wall of one bay.
function front(side: Side, i: number) {
  group(0, 0, wallAt[side], 0, () => {
    if (side === 'west') {
      // A45489 has windows at both ends of the short hall. A45488 has a door in
      // the ninth bay and a window in the tenth, counted from its solved camera.
      const kind = i % 2 ? 'door' : 'window'
      relief('gallery-west-' + kind, () => westWall(kind), 0, 0, 0, 1, 1, 1, 0xffffff)
      relief('gallery-west-marble-' + kind, () => westMarble(kind), 0, 0, 0, 1, 1, 1, 0xffffff)
      relief('gallery-west-glass-' + kind, () => westGlass(kind), 0, 0, 0, 1, 1, 1, 0xffffff)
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
      relief('gallery-pane-' + kind, () => eastPane(windowHeight[kind]), 0, 0, 0, 1, 1, 1, 0xffffff)
    }
  })
}
function bay(side: Side, kind: 'hall' | 'court', i: number) {
  const east = side === 'east',
    open = kind === 'court'
  if (east) {
    relief('gallery-eave-east', () => eastEave(), 0, 0, 0, 1, 1, 1, 0xffffff)
    relief('gallery-lamps-east', () => eastLamps(), 0, 0, 0, 1, 1, 1, 0xffffff)
    relief(
      'gallery-porch-east' + (open ? '-open' : ''),
      () => eastPorch(open),
      0,
      0,
      0,
      1,
      1,
      1,
      0xffffff,
    )
    porchFloor(open ? french.court - 0.3 : french.wall)
    eastPlanting(i)
  } else {
    relief('gallery-awning-west', () => awning(), 0, 0, 0, 1, 1, 1, 0xffffff)
    if (open) relief('gallery-porch-open-west', () => porch(true, true), 0, 0, 0, 1, 1, 1, 0xffffff)
    else relief('gallery-porch', () => porch(), 0, 0, 0, 1, 1, 1, 0xffffff)
    porchFloor(open ? courtAt - 0.15 : wallAt.west)
    roses(6.3, -0.5, i)
  }
  if (kind === 'hall') {
    // pc-esplanade-night and the painted front agree on the western height.
    // The southern front in A46160 is as low as the northern one in A45489.
    const low = side === 'west' ? dutchRoof : 1,
      front0 = frontOf[side]
    front(side, i)
    relief('gallery-roof-' + side, () => roofBay(side), 0, 0, 0, 1, low, 1, 0xffffff)
    relief('gallery-eave', outerEave, 0, low < 1 ? 0.6 : 0, 0, 1, low, 1, 0xffffff)
    relief(
      'gallery-roof-glass',
      roofGlass,
      0,
      east ? highWall.up : 0,
      east ? -highWall.back : 0,
      1,
      low,
      1,
      0xffffff,
    )
    if (i > 6 && i < 20)
      relief('gallery-ridge-' + side, () => ridgeLight(side), 0, 0, 0, 1, low, 1, 0xffffff)
    // Two small lights near the north end, 13 m apart. The plate shows no others.
    if (!east && (i === 7 || i === 9))
      for (const glass of [true, false])
        relief('gallery-eave-light' + glass, () => eaveLight(glass), 3.9, 0, 0, 1, low, 1, 0xffffff)
    const end =
      side === 'west'
        ? i === 20
          ? -1
          : i === 24
            ? 1
            : 0
        : i === 24 || i === 6
          ? -1
          : i === 2 || i === 20
            ? 1
            : 0
    if (end) {
      // The same room as behind the Dutch door, at one end of the bay.
      const deep = 2.8,
        door = !east ? -12.8 : i < 7 ? -12.34 : -12.63
      box((-end * deep) / 2, 0, (front0 - 21.85) / 2, L - deep, 5.9, front0 + 21.85, wall)
      for (const [a, b] of [
        [-21.85, door - 2],
        [door + 2, front0],
      ])
        box(end * ((L - deep) / 2 - 0.2), 0, (a + b) / 2, deep - 0.4, 5.9, b - a, wall)
    } else if (side === 'west' && i === 2) {
      // A room behind the Dutch door, 2.8 m deep.
      const deep = 2.8
      box(deep / 2, 0, -12.95, L - deep, 5.9, 17.8, wall)
      for (const [a, b] of [
        [-21.85, dutchX - 1.95],
        [dutchX + 2.1, -4.05],
      ])
        box((deep - L) / 2, 0, (a + b) / 2, deep, 5.9, b - a, wall)
    } else box(0, 0, (front0 - 21.85) / 2, L, 5.9, front0 + 21.85, wall)
    if (east) box(0, 5.9, -13.25, L, 2.35, 17.1, wall)
    else box(0, 5.9, -12.4, L, 1.84, 18.8, wall)
  } else if (east) {
    // Through the rear beam A46158S shows the same orange soffit, so the same eave
    // is taken to run along the court.
    group(0, 0, french.court, 180, () => {
      relief('gallery-eave-east', () => eastEave(), 0, 0, 0, 1, 1, 1, 0xffffff)
      relief('gallery-lamps-east', () => eastLamps(), 0, 0, 0, 1, 1, 1, 0xffffff)
      eastPlanting(i + 60)
    })
  } else {
    // Toward the court the eave is a plain brown edge without tiles, and the
    // roses stand in a pale trough held clear of the roof (A46154, A47175S).
    group(0, 0, courtAt, 180, () => {
      // The court of the dancers has round tiles in place of the roses.
      if (i > 20) {
        relief('bernard-eave', dancersEave, 0, 0, 0, 1, 1, 1, 0xffffff)
        return
      }
      relief('gallery-court-eave', courtEave, 0, 0, 0, 1, 1, 1, 0xffffff)
      const roll = dice(i * 31 + 3)
      for (const kind of ['foliage', 'rose'] as const)
        grow(
          kind,
          Array.from({ length: kind === 'rose' ? 14 : 22 }, () => {
            const s = 0.24 + 0.24 * roll()
            return {
              x: (roll() - 0.5) * L,
              y: 5.86,
              z: 0.52 + 0.3 * (roll() - 0.5),
              size: s,
              height: s * (0.7 + 0.5 * roll()),
              turn: 6.3 * roll(),
              tilt: new T.Vector3(roll() - 0.5, 1, 0.9 * roll() - 0.2).normalize(),
              colour: [0xf0dcd8, 0xe3b9b6, 0xf6eee8, 0xd9b45c][Math.floor(roll() * 4)],
            }
          }),
        )
    })
  }
}
// Roses in the trough above the tiles. Single canes lean out over the lip,
// uneven and thin in A45489, thicker beyond the Dutch door in A46154. On the
// east has its own planting, `eastPlanting`.
function roses(y: number, z: number, i: number) {
  const roll = dice(i * 77 + 5)
  const jog = (k: number) => k * (roll() - 0.5)
  const tones = [0xf0dcd8, 0xe3b9b6, 0xf6eee8, 0xc98a8c]
  const n = 17 + ((i * 5) % 4)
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
  grow('rose', plants(0.35, 0.32))
  grow('foliage', plants(0.5, 0.28))
  // In the west loose clumps lean out over the tiles all along the lip, thick in
  // one place and thin in the next (A45489).
  for (const kind of ['rose', 'foliage'] as const)
    grow(
      kind,
      Array.from({ length: 20 }, (_, k) => {
        const s = 0.17 + 0.3 * roll() * roll() + 0.1 * cloud(k * 0.9 + i * 7, 3)
        return {
          x: ((k + 0.5 + jog(1.6)) / 20 - 0.5) * L,
          y: 5.6 + jog(0.06),
          z: 0.84 + jog(0.1),
          size: s,
          height: s * (0.8 + 0.8 * roll()),
          turn: 6.3 * roll(),
          tilt: new T.Vector3(jog(0.9), 1, 0.25 + jog(0.5)).normalize(),
          colour: tones[Math.floor(roll() * tones.length)],
        }
      }),
    )
  // Canes wander down the tiles in a few places and hang about the lip.
  const drifts = [jog(L), jog(L), jog(L)]
  grow(
    'rose',
    Array.from({ length: 24 }, (_, k) => {
      const down = 0.9 * Math.sqrt(roll()),
        s = 0.16 + 0.22 * roll()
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

function planter() {
  const green = (x: number, y: number) => mix(0x4a514b, 0x737a72, cloud(x * 2.2, y * 7))
  const parts = [slab(0, 0.06, 0, 5.7, 0.36, 0.72, green), slab(0, 0.42, 0, 5.73, 0.016, 0.75, 0x6d776f)]
  for (const x of [-2.4, 0, 2.4]) parts.push(slab(x, 0, 0, 0.12, 0.06, 0.66, 0x3a3f3a))
  return fuse(...parts, slab(0, 0.45, 0, 5.6, 0.012, 0.62, 0x3b3026))
}
// What A45415 shows along the path, placed from its camera.
function pathSide() {
  const white = 0xffffff,
    { post, start } = line.west,
    middle = start + 4.5 * L
  const at = (x: number, z: number, turn: number, fn: () => void) =>
    group(middle - z, 0, x - post, turn, fn)
  at(-63.48, 339.3, 0, () => {
    relief('gallery-totem', totem, 0, 0.05, 0, 1, 1, 1, white)
    relief('gallery-bronze', () => casting(false), 0, 0.05, 0, 1, 1, 1, white, 46)
  })
  // Her pair is missing from A46154 and A47175S, taken at other times.
  at(-62.83, 330.8, 0, () => {
    relief('gallery-totem', totem, 0, 0.05, 0, 1.07, 1.075, 1.07, white)
    relief('gallery-bronze-pair', () => casting(true), 0, 0.05, 0, 1.07, 1.075, 1.07, white, -10)
  })
  at(-63.83, 337.45, 180, () => relief('gallery-bench', bench, 0, 0.05, 0, 1, 1, 1, white))
  // Domed piers end the two fences toward the path.
  for (const z of [334.83, 339.43])
    at(-62.5, z, 0, () => relief('gallery-domed-pier', domedPier, 0, 0.05, 0, 1, 1.07, 1, white))
  // A clipped hedge on bare stems, in a long green box.
  at(-60.75, 339.9, 90, () => {
    relief('gallery-planter', planter, 0, 0.05, 0, 1, 1, 1, white)
    relief('gallery-stems', () => stems(5.5), 0, 0.44, 0, 1, 1, 1, white)
    relief('gallery-privet', () => privet(5.5), 0, 0.58, 0, 1, 1, 1, white)
  })
  // By the wall of the long hall: the patio fence and the hood of its door.
  at(-63.61, 346.05, 180, () => relief('gallery-patio-fence', patioFence, 0, 0.05, 0, 1, 1, 1, white))
  at(-63.53, 347.45, 180, () => relief('gallery-hood', hood, 0, 0.05, 0, 1, 1, 1, white))
  at(-63.53, 349.2, 180, () => relief('gallery-lamps', () => lampRow(9), 0, 0.02, 0, 1, 1, 1, white))
  // Against the wall north of the court: a shed, a small gate, three openings.
  at(-64.38, 321.9, 90, () => relief('gallery-lean-to', leanTo, 0, 0.02, 0, 1, 1, 1, white))
  at(-63.83, 326.1, 90, () => relief('gallery-shed-gate', shedGate, 0, 0.02, 0, 1, 1, 1, white))
  at(-63.51, 321.8, 180, () => relief('gallery-openings', openings, 0, 0.02, 0, 1, 1, 1, white))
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
  // The rest was measured from the Dutch front, in metres west of the posts and
  // south of the wall's face. A45415 has a second totem before the west end of
  // the front, which A46154 and A47175S show without one. It is left out.
  const front = width / 2 - 0.35
  const put = (x: number, z: number, turn: number, fn: () => void) => group(front - z, 0.05, x, turn, fn)
  const ridge = dutchX
  // Two fences of open squares cross the court, each with a gate on the axis of
  // the door, the farther 8.2 m from the wall.
  for (const z of [8.2, 12.8])
    for (const i of both) {
      put(ridge + i * 2, z, 90, () => relief('gallery-gate-pier', gatePier, 0, 0, 0, 1, 1, 1, white))
      // The near fence runs on to the posts of the porch (A46163S).
      const n = i > 0 && z > 9 ? 4 : 3
      for (let k = 0; k < n; k++)
        put(ridge + i * (2.22 + (k + 0.5) * fenceLength), z, 90, () =>
          relief('gallery-fence', fence, 0, 0, 0, 1, 1, 1, white),
        )
    }
  // Between the gates and the walk A46163S shows two more domed piers in the near
  // fence and two at the end of the far one.
  for (const [x, z] of [
    [4.58, 12.8],
    [7.63, 12.8],
    [7.05, 8.2],
    [8.23, 7.9],
  ])
    put(ridge + x, z, 90, () => relief('gallery-gate-pier', gatePier, 0, 0, 0, 1, 1, 1, white))
  // The near hedge is clipped square, in a long dark box, with a few pale flowers at
  // its foot (A46163S).
  put(ridge + 5.55, 13.3, 90, () => {
    const long = 6.6 / 5.7
    relief('gallery-planter', planter, 0, -0.06, 0, long, 1.12, 0.85, 0xc4b4ba)
    relief('gallery-stems', () => stems(5.5), 0, 0.44, 0, long, 0.8, 1, white)
    relief('gallery-privet', () => privet(5.5), 0, 0.5, 0, long, 1.17, 0.9, white)
    const sprinkle = dice(1631)
    grow(
      'petunia',
      Array.from({ length: 9 }, () => ({
        x: 6.2 * (sprinkle() - 0.5),
        y: 0.45,
        z: 0.2 + 0.1 * sprinkle(),
        size: 0.28 + 0.14 * sprinkle(),
        height: 0.4 + 0.2 * sprinkle(),
        turn: 6.3 * sprinkle(),
        colour: 0xf2ece0,
      })),
    )
  })
  // Hedges stand before and behind the fences.
  const roll = dice(4717)
  for (const [z, high] of [[7.4, 1.36]])
    for (const i of both) {
      put(0, z, 90, () =>
        grow(
          'privet',
          Array.from({ length: 22 }, (_, k) => ({
            x: ridge + i * (1.95 + 0.6 + k * 0.2),
            y: 0,
            z: 0.3 * (roll() - 0.5),
            size: 0.75 + 0.2 * roll(),
            height: high * (0.92 + 0.16 * roll()),
            turn: 6.3 * roll(),
          })),
        ),
      )
      // Leaves reach down to a hand above the soil (A45415), on lower shoots.
      put(0, z, 90, () =>
        grow(
          'privet',
          Array.from({ length: 44 }, (_, k) => ({
            x: ridge + i * (1.95 + 0.55 + k * 0.1),
            y: 0,
            z: (k % 2 ? 1 : -1) * (0.14 + 0.1 * roll()),
            size: 0.55 + 0.2 * roll(),
            height: high * (k % 4 < 2 ? 0.36 + 0.14 * roll() : 0.62 + 0.16 * roll()),
            turn: 6.3 * roll(),
          })),
        ),
      )
    }
  for (const i of both) {
    put(ridge + i * 5.03, 0.03, 90, () =>
      relief('gallery-tiled-seat', tiledSeat, 0, 0, 0, 1, 1, 1, white),
    )
    put(ridge + i * 2.75, 0.55, 90, () => {
      relief('gallery-clay-pot', clayPot, 0, 0, 0, 1, 1, 1, white)
      grow(
        'pelargonium',
        [0, 1, 2].map((k) => ({
          x: 0.07 * Math.sin(k * 2.1),
          y: potSoil,
          z: 0.07 * Math.cos(k * 2.1),
          size: 0.42,
          height: 0.5 + 0.1 * k,
          turn: 2.1 * k + i,
          colour: [0xc4513e, 0xd46a55, 0xb8402f][k],
        })),
      )
    })
    put(ridge + i * 7.8, 1.05, 0, () => {
      relief('gallery-tub', tub, 0, 0, 0, 1, 1, 1, white)
      grow('weepingThuja', [{ x: 0, y: 0.81, z: 0, size: 0.95, height: 1.14, turn: 1.4 * i }])
    })
  }
  relief('gallery-fountain', fountain, 0.24, 0.05, -17.4, 1, 1, 1, white)
  pathSide()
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
      // A45489 shows none on the post its photographer stood beside.
      if (i % 3 === 0 && !(west && i === 6))
        relief('gallery-pipe-' + side, () => downpipe(side), 0, 0, west ? 0.3 : 0.25, 1, 1, 1, 0xffffff)
      const court = runs.find((r) => r.kind === 'court' && i > r.from && i < r.to)
      if (court && west && i > 20) {
        brecciaPost(courtAt, i)
        relief('gallery-bands-west', () => postBands('west'), 0, 0, courtAt, 1, 1, 1, 0xffffff)
      } else if (court) post(side, west ? courtAt : french.court, i)
      if (!west && (i === 3 || i === 6 || i === 21 || i === 24)) {
        const way = i === 6 || i === 24 ? 1 : -1
        relief('gallery-corner' + way, () => eastCorner(way), 0, 0, wallAt.east, 1, 1, 1, 0xffffff)
        relief(
          'gallery-corner-back' + way,
          () => eastCornerBack(way),
          0,
          0,
          wallAt.east,
          1,
          1,
          1,
          0xffffff,
        )
      }
      if (west || !runs.some((r) => r.kind === 'hall' && i > r.from && i < r.to)) return
      const kind = pier(i)
      relief('gallery-pier-' + kind, () => eastPier(kind), 0, 0, wallAt.east, 1, 1, 1, 0xffffff)
      if (!figures.includes(i)) return
      const { along, out } = galleryStatues
      relief('gallery-plinth', plinth, along, 0, wallAt.east + out, 1, 1, 1, 0xffffff)
    })
  // The porch runs on to the tower in part of a bay. The western one passes a
  // plain wall with one recess (A45489), the narrower eastern one a bare wall.
  const rest = stub[side]
  at(-rest / 2, () => {
    if (west) {
      relief('gallery-awning-stub-west', () => awning(rest), 0, 0, 0, 1, 1, 1, 0xffffff)
      relief('gallery-porch', () => porch(), 0, 0, 0, rest, 1, 1, 0xffffff)
      porchFloor(wallAt.west, L * rest)
    } else {
      relief('gallery-eave-stub', () => eastEave(rest), 0, 0, 0, 1, 1, 1, 0xffffff)
      relief('gallery-lamps-stub', () => eastLamps(rest), 0, 0, 0, 1, 1, 1, 0xffffff)
      relief('gallery-porch-east', () => eastPorch(false), 0, 0, 0, rest, 1, 1, 0xffffff)
      porchFloor(french.wall, L * rest)
      eastPlanting(40, L * rest)
    }
    relief('gallery-roof-' + side, () => roofBay(side), 0, 0, 0, rest, west ? dutchRoof : 1, 1, 0xffffff)
    box(0, 0, (frontOf[side] - 21.85) / 2, L * rest, 5.9, frontOf[side] + 21.85, wall)
    box(0, 5.9, west ? -12.4 : -13.25, L * rest, 1.84, west ? 18.8 : 17.1, wall)
    group(0, 0, wallAt[side], 0, () => {
      box(0, 0.1, 0.02, L * rest, 0.5, 0.08, pale)
      if (!west) return
      box(0, 0.9, 0.02, 1.5, 3.6, 0.05, shade(wall, 0.86))
      for (const i of both) box(i * 0.85, 0.6, 0.04, 0.2, 4.2, 0.12, pale)
      box(0, 4.5, 0.04, 1.9, 0.16, 0.14, pale)
    })
  })
  // Plain wall from the hall's corner to the Dutch front.
  if (west) at(3, () => box(-0.2, 0, wallAt.west - 0.75, 0.3, 5.9, 1.6, pale))
  if (west) bernardCourt()
  else {
    decoratorsCourt(q.post + 12.8)
    firstCourt()
  }
  for (const r of runs) {
    for (let i = r.from; i < r.to; i++) at(i + 0.5, () => bay(side, r.kind, i))
    if (r.kind === 'court') {
      // Both southern courts have their own fronts and gardens.
      if (r.from === 21) continue
      if (west) at((r.from + r.to) / 2, () => sculptureCourt((r.to - r.from) * L))
      continue
    }
    for (const [i, south] of [
      [r.from, false],
      [r.to, true],
    ] as const) {
      const flip = south === west
      // The west and east frames run opposite ways along the esplanade.
      const north = west && i === 3
      const plain = plainEnd(side, i)
      if (i === 21 || i === 24 || (!west && (i === 3 || i === 6))) continue
      at(i, () => {
        if (!north && !plain)
          relief(
            'gallery-gable-' + side,
            () => (west ? gable() : gable(french.wall - 0.04, ridgeOf.east + 0.35, french.wall + 0.4)),
            flip ? 0 : 0.34,
            0,
            0,
            1,
            west ? dutchRoof : 1,
            1,
            0xffffff,
          )
        const face = flip ? -0.35 : 0.35
        group(face, 0, north ? dutchX : -12.8, flip ? 90 : 270, () => {
          if (north)
            sized(dutchScale, () => {
              // "Le Poète", fresco by Jean Adler, copied from four autochromes.
              painting('adler', fresco(), 0, 0, 0.02, { tone: 0xc9c3be })
              // The carved terracottas beside it are casts: dutchPanels in sculptureSites.ts.
              relief('gallery-dutch', dutchGable, 0, 0, 0, 1, 1, 1, 0xffffff)
              relief('gallery-dutch-door', dutchDoor, 0, 0, 0, 1, 1, 1, 0xffffff)
              relief('gallery-dutch-glass', dutchGlass, 0, 0, 0, 1, 1, 1, 0xffffff)
            })
          else if (plain) {
            // As tall as the hall's own roof, which the Dutch one was not.
            const [w, h] = [dutchScale, west ? dutchScale : dutchScale / dutchRoof]
            relief('gallery-plain', () => dutchGable(true), 0, 0, 0, w, h, w, 0xffffff)
            relief('gallery-dutch-door', dutchDoor, 0, 0, 0, w, h, w, 0xffffff)
            relief('gallery-dutch-glass', dutchGlass, 0, 0, 0, w, h, w, 0xffffff)
            for (const j of both) {
              relief('gallery-niche', niche, panelAt(j) * w, 0, 0.004, w, h, w, 0xffffff)
              relief('gallery-niche-marble', nicheMarble, panelAt(j) * w, 0, 0, w, h, w, 0xffffff)
            }
            // The wall runs on to the porch on one side and the back on the other.
            box(-8.42, 0, -0.17, 0.22, 5.9, 0.34, wall)
            box(-9.25, 5.9, -0.17, 1.85, 2.9, 0.34, wall)
            box(9.05, 0, -0.17, 1.45, 8.9, 0.34, wall)
          } else relief('gallery-side', sideDoor, 0, 0, 0, 1, 1, 1, 0xffffff)
        })
      })
    }
  }
}
// The western hall beyond the sculpture court has a plain front with a hood
// (pc-esplanade-night).
const plainEnd = (side: Side, i: number) => side === 'west' && i === 6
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
      // Plain panelled leaves. No plate shows these doors, so nothing is carved on them.
      for (let r = 0; r < 4; r++)
        for (const i of both) {
          const y = 0.32 + r * 0.72
          parts.push(
            slab(i * 0.39, y, 0.05, 0.6, 0.56, 0.03, 0x6b4730),
            slab(i * 0.39, y + 0.05, 0.065, 0.5, 0.46, 0.03, 0x7f5637),
            slab(i * 0.39, y + 0.08, 0.075, 0.44, 0.4, 0.03, 0x85593a),
          )
        }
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
  q.name = 'glazed window, lateral'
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
