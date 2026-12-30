import * as T from 'three'
import { box, drum, flagstone, group, relief } from '../../kit/kit.ts'
import { beaconForm, lambertStand } from './lambertStand.ts'
import {
  grow,
  pelargoniumTub,
  pottedPelargoniums,
  thicket,
  type Seedling,
  type Species,
} from '../../plants/bedding.ts'
import { leafyMound, petuniaTub } from '../../plants/flowerBeds.ts'
import { blades, conifer, fringe, hedge, sward } from '../../plants/gardens.ts'
import { moulding, slabForm, type Section } from '../../ground/masonry.ts'
import {
  annexEdge,
  annexFar,
  annexNear,
  cornerEdge,
  cornerFar,
  cornerNear,
  cornerTub,
  courtEdge,
  courtFar,
  gardens,
  half,
  lawnEdge,
  pots,
  shafts,
  solitary,
  tallShaft,
  tubRadius,
  tubs,
  westFar,
  shopWall,
  westNear,
  turf,
  dip,
  own,
  within,
  type Garden,
} from './lambertSites.ts'
import { fuse, painted } from '../../kit/southKit.ts'
const cream = 0xe5dbbf
type Point = [u: number, v: number]
type Corner = [x: number, y: number, z: number]

// Everything here is drawn once in local metres and turned for the west.
const each = (fn: (g: Garden) => void) => {
  for (const g of gardens) group(g.x, 0, g.z, g.side > 0 ? 0 : 180, () => within(g, () => fn(g)))
}

// A lawn as rows across it, close together where its edge turns. A banked one
// needs `sides`, which run down from its rim to under the coping.
function ground(rows: number[], edge: (v: number) => Point, sink = 0, sides = false) {
  // Fine enough that the surface never rises over the blades.
  const steps = Array.from({ length: 49 }, (_, i) => i / 48)
  const xyz: number[] = [],
    index: number[] = []
  const n = steps.length
  for (const [j, v] of rows.entries()) {
    const [a, b] = edge(v)
    for (const t of steps) {
      const u = a + (b - a) * t
      xyz.push(u, turf(u, v) - sink, v)
    }
    if (j)
      for (let i = 1; i < n; i++) {
        const p = (j - 1) * n + i,
          q = j * n + i
        index.push(p - 1, q - 1, p, p, q - 1, q)
      }
  }
  if (sides) {
    const last = (rows.length - 1) * n
    const rim = [
      ...steps.map((_, i) => [i, 0, -1]),
      ...rows.map((_, j) => [j * n + n - 1, 1, 0]),
      ...steps.map((_, i) => [last + n - 1 - i, 0, 1]),
      ...rows.map((_, j) => [last - j * n, -1, 0]),
    ]
    const foot = xyz.length / 3
    for (const [k, [p, du, dv]] of rim.entries()) {
      xyz.push(xyz[p * 3] + du * 0.05, Math.min(xyz[p * 3 + 1], 0.28), xyz[p * 3 + 2] + dv * 0.05)
      const next = (k + 1) % rim.length
      index.push(p, rim[next][0], foot + k, rim[next][0], foot + next, foot + k)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}
const lawnRows = [13.3, 12.6, 11.9, 10.5, 9, 7, 5.3, 4.9, 4, 2]
const rows = [...lawnRows.map((v) => -v), 0, ...lawnRows.slice().reverse()]
// Where the kerb of the court lawn is left out, by the paving of Pomone.
const openKerb = [-43.5, -30.15]
const annexRows = {
  east: [annexFar, -25.4, -24.6, -24, -23.4, -22.9, annexNear],
  west: [annexFar, -25.6, -24.8, -24, -23.2, -22.6, -21.9, -21.2, westNear],
}
// Behind the shop of Goldscheider.
const westRows = [
  westFar,
  -42.6,
  shopWall - 0.06,
  shopWall + 0.06,
  -39.4,
  -36,
  -33,
  -30.5,
  -28.7,
  annexFar - 0.02,
]
const courtRows = [courtFar, -47, -43.5, -38.5, -34, -31.4, -30.15, -28, annexFar]
const cornerRows = [0.02, 0.14, 0.42, 0.8, 2.3, 3.7, 4.5, 4.98, 5.38, 5.64, 5.78].map(
  (d) => cornerFar + d,
)
const closer = (rows: number[]) =>
  rows.flatMap((v, i) => {
    if (!i) return [v]
    const n = Math.ceil((v - rows[i - 1]) / 0.25)
    return Array.from({ length: n }, (_, k) => rows[i - 1] + ((v - rows[i - 1]) * (k + 1)) / n)
  })

// Straight sections of the double kerb, with the lawn on their right.
const kerbRun = (rows: number[], edge: (v: number) => Point): Point[] => {
  const near = rows.map((v): Point => [edge(v)[0], v]).reverse(),
    far = rows.map((v): Point => [edge(v)[1], v])
  return [...near, ...far, near[0]]
}
// The grass meets a coping. Below it a steep hollow runs down to an upright
// plinth, 21 cm in all. Measured at the joint nearest the camera of A47096S,
// from the walk up. Metres out from the edge of the soil.
const lip = 0.16,
  toe = 0.253
const kerbSection: Section = [
  [-lip, 0.25],
  [-lip, 0.322],
  [-lip + 0.01, 0.328],
  [0.158, 0.328],
  [0.166, 0.324],
  [0.168, 0.314],
  [0.171, 0.294],
  [0.18, 0.268],
  [0.196, 0.247],
  [0.218, 0.235],
  [0.238, 0.231],
  [0.249, 0.227],
  [toe, 0.219],
  [toe, -0.3],
]
// A slab of one metre each way whose top falls towards `way`.
function incline(way: number) {
  const g = slabForm().translate(0, 0.5, 0)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.5 && p.getZ(i) * way > 0) p.setY(i, 0.31)
  g.computeVertexNormals()
  return g
}
const pale = 0xc8c7bf,
  tones = [0xcbcac2, 0xc3c1b8, 0xd2d0c7]
// Corners closer together than a stone are left out of the kerb.
const kerb = (key: string, line: Point[]) => {
  const run = line.filter(
    (p, i) => !i || Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) > 0.05,
  )
  const laid = own(() => {
    const g = moulding(run, kerbSection, 2.4, 0.003)
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - dip(p.getX(i), p.getZ(i)))
    return g
  })
  relief('flag-' + key, laid, 0, 0, 0, 1, 1, 1, pale)
}
// Blades over the whole lawn, up to the coping.
function mow(from: number, to: number, edge: (v: number) => Point) {
  const tile = 0.57,
    inset = lip + tile / 2 - 0.03
  const sod: [number, number][] = []
  const n = Math.round((to - from - 2 * inset) / tile)
  for (let j = 0; j <= n; j++) {
    const v = from + inset + ((to - from - 2 * inset) * j) / n
    const ends = [edge(v - tile / 2), edge(v + tile / 2)]
    const a = Math.max(ends[0][0], ends[1][0]) + inset,
      b = Math.min(ends[0][1], ends[1][1]) - inset
    const m = Math.max(1, Math.round((b - a) / tile))
    for (let i = 0; i <= m; i++) sod.push([a + ((b - a) * i) / m, v])
  }
  blades(sod, own(turf))
}

// A47096S, A45591S and A46194S. A six-sided box of dark boards. A terracotta band hangs
// over its upper half and runs down to two points on every side, with a thin
// pale line along the edge. The top of the boards shows as a light rim.
const boxHeight = 0.42,
  soil = 0.35
const hem: [t: number, y: number][] = [
  [0, 0.285],
  [0.08, 0.285],
  [0.25, 0.09],
  [0.42, 0.285],
  [0.58, 0.285],
  [0.75, 0.09],
  [0.92, 0.285],
  [1, 0.285],
]
function planter() {
  const parts: T.BufferGeometry[] = []
  const at = (k: number, t: number, y: number, out: number): Corner => {
    const a = (k * Math.PI) / 3,
      b = ((k + 1) * Math.PI) / 3,
      r = tubRadius + out
    return [
      r * (Math.sin(a) * (1 - t) + Math.sin(b) * t),
      y,
      r * (Math.cos(a) * (1 - t) + Math.cos(b) * t),
    ]
  }
  const quad = (colour: number, ...p: [Corner, Corner, Corner, Corner]) => {
    const g = new T.BufferGeometry()
    g.setAttribute(
      'position',
      new T.Float32BufferAttribute([p[0], p[1], p[2], p[0], p[2], p[3]].flat(), 3),
    )
    g.computeVertexNormals()
    parts.push(painted(g, colour))
  }
  const rim = boxHeight
  for (let k = 0; k < 6; k++) {
    const boards = 5
    for (let i = 0; i < boards; i++) {
      const [a, b] = [i / boards, (i + 1) / boards]
      quad(
        [0x4a4b4c, 0x434445, 0x505152][(i * 2 + k) % 3],
        at(k, a, 0, 0),
        at(k, b, 0, 0),
        at(k, b, rim, 0),
        at(k, a, rim, 0),
      )
    }
    for (const [i, [t, y]] of hem.slice(0, -1).entries()) {
      const [u, w] = hem[i + 1]
      quad(0xad7258, at(k, t, y, 0.012), at(k, u, w, 0.012), at(k, u, rim, 0.012), at(k, t, rim, 0.012))
      // The line is as thick across the slopes as along the level parts.
      const d = y === w ? 0.011 : 0.017
      quad(
        0xc9cdd2,
        at(k, t, y - d, 0.009),
        at(k, u, w - d, 0.009),
        at(k, u, w + 0.004, 0.0135),
        at(k, t, y + 0.004, 0.0135),
      )
    }
    quad(
      0xc79a7c,
      at(k, 0, rim, 0.013),
      at(k, 1, rim, 0.013),
      at(k, 1, rim, -0.022),
      at(k, 0, rim, -0.022),
    )
    quad(
      0x5a4636,
      at(k, 0, rim, -0.022),
      at(k, 1, rim, -0.022),
      at(k, 1, soil - 0.02, -0.022),
      at(k, 0, soil - 0.02, -0.022),
    )
  }
  const earth = new T.CircleGeometry(tubRadius, 6, Math.PI / 6)
    .rotateX(-Math.PI / 2)
    .translate(0, soil, 0)
  parts.push(painted(earth, 0x3a2f20))
  return fuse(...parts)
}

// A47096S places a row of small pale pots above the dark foot of the shaft.
// Continue the visible shelf around the exposed corner only.
const cups = [
  [-0.502, -0.262],
  [-0.502, 0],
  [-0.502, 0.262],
  [-0.502, 0.524],
  [-0.24, 0.524],
  [0.022, 0.524],
  [0.284, 0.524],
]
const step = 0.31,
  cup = 0.226

export function lambert() {
  each((garden) => {
    const edge = (v: number) => lawnEdge(v, garden.kerb)
    const annex = (v: number) => annexEdge(v, garden.side)
    relief(
      'lambert-soil-' + garden.name,
      own(() => ground(closer(rows), edge, 0.012)),
      0,
      0,
      0,
      1,
      1,
      1,
      0x4a452c,
    )
    relief(
      'lambert-annex-' + garden.name,
      own(() => ground(closer(annexRows[garden.name]), annex, 0.012, true)),
      0,
      0,
      0,
      1,
      1,
      1,
      0x4a452c,
    )
    sward(
      'lambert-' + garden.name,
      own(() => ground(closer(rows), edge)),
    )
    sward(
      'lambert-annex-' + garden.name,
      own(() => ground(closer(annexRows[garden.name]), annex, 0, true)),
    )
    kerb('lambert-kerb-' + garden.name, kerbRun(rows, edge))
    const front = annexRows.west.map((v): Point => [annex(v)[0], v]).reverse()
    const nose: Point[] = [[annex(westNear)[1], westNear], ...front]
    const inner = annex(westFar)[0]
    const behind: Point[] = [
      [inner, shopWall],
      [inner, westFar],
      ...westRows.map((v): Point => [annex(v)[1], v]),
    ]
    if (garden.side < 0) {
      relief(
        'lambert-shop-lawn',
        own(() => ground(closer(westRows), annex, 0.012)),
        0,
        0,
        0,
        1,
        1,
        1,
        0x4a452c,
      )
      sward(
        'lambert-shop-lawn',
        own(() => ground(closer(westRows), annex)),
      )
      mow(westFar, annexFar + 0.57, (v) => annex(Math.min(v, annexFar - 0.02)))
      // Open where the grass meets the walls of the shop.
      kerb('lambert-kerb-annex', nose)
      kerb('lambert-kerb-shop', behind)
    } else {
      relief(
        'lambert-court',
        own(() => ground(closer(courtRows), courtEdge, 0.012, true)),
        0,
        0,
        0,
        1,
        1,
        1,
        0x4a452c,
      )
      sward(
        'lambert-court',
        own(() => ground(closer(courtRows), courtEdge, 0, true)),
      )
      const [near, far] = annex(annexNear)
      // Towards Pomone the grass runs on to the paving without a kerb. A45587S.
      const ring: Point[] = [
        [near, annexNear],
        [near, annexFar],
        ...kerbRun(courtRows, courtEdge).slice(0, -1),
        [far, annexNear],
        [near, annexNear],
      ]
      const at = (v: number) => ring.map((p) => p[1]).lastIndexOf(v)
      kerb('lambert-kerb-court', ring.slice(0, at(openKerb[0]) + 1))
      kerb('lambert-kerb-court-end', ring.slice(at(openKerb[1])))
      // One row more, over the seam between the two lawns.
      mow(courtFar, annexFar + 0.57, courtEdge)
      // Where there is no kerb the blades run on to the very edge, over the
      // seam with the bank that falls to the paving. A45587S.
      const last: [number, number][] = []
      for (let v = openKerb[0] + 0.25; v < openKerb[1]; v += 0.5)
        for (const back of [0.62, 0.2])
          last.push([Math.min(courtEdge(v - 0.28)[1], courtEdge(v + 0.28)[1]) - back, v])
      blades(last, own(turf))
      relief(
        'lambert-corner',
        own(() => ground(cornerRows, cornerEdge, 0.012)),
        0,
        0,
        0,
        1,
        1,
        1,
        0x4a452c,
      )
      sward(
        'lambert-corner',
        own(() => ground(cornerRows, cornerEdge)),
      )
      kerb('lambert-kerb-corner', kerbRun(cornerRows, cornerEdge))
      mow(cornerFar, cornerNear, cornerEdge)
      relief(
        'lambert-planter',
        planter,
        cornerTub.u,
        turf(cornerTub.u, cornerTub.v) - 0.02,
        cornerTub.v,
        1,
        1,
        1,
        0xffffff,
      )
    }
    mow(-half, half, edge)
    mow(annexFar, garden.side > 0 ? annexNear : westNear, annex)
    fringe(kerbRun(rows, edge), own(turf), lip - 0.03)
    fringe(garden.side > 0 ? kerbRun([annexFar, annexNear], annex) : nose, own(turf), lip - 0.03)
    if (garden.side < 0) fringe(behind, own(turf), lip - 0.03)
    // A walk of long slabs, a little uneven, lies between the street kerb
    // and the lawn. A47096S.
    const lay = (from: number, to: number, stone: number, u: number, w: number, y: number) => {
      const n = Math.round((to - from) / stone)
      let v = from
      for (let i = 0; i < n; i++) {
        const next = i === n - 1 ? to : from + ((to - from) * (i + 1 + 0.36 * Math.sin(i * 2.7 + u))) / n
        const shift = 0.004 * Math.sin(i * 5.1 + u)
        flagstone(
          u + shift,
          -0.05,
          (v + next) / 2,
          w,
          0.05 + y + shift,
          next - v - 0.009,
          tones[(i * 5 + n) % 3],
        )
        v = next
      }
    }
    const foot = garden.kerb - toe,
      wide = garden.side > 0 ? 0.74 : 1.03
    lay(-half - 1.7, half + 1.7, 2.15, foot - 0.01 - wide / 2, wide, 0.119)
    // Its ends run down to the paving, without a step (A46194S).
    for (const way of [-1, 1])
      relief(
        'flag-walk-end' + (way < 0 ? '-north' : '-south'),
        () => incline(way),
        foot - 0.01 - wide / 2,
        -0.05,
        way * (half + 1.7 + 0.8),
        wide,
        0.169,
        1.6,
        tones[1],
      )
    for (const { u, v } of tubs[garden.name])
      relief('lambert-planter', planter, u, turf(u, v) - 0.02, v, 1, 1, 1, 0xffffff)
    for (const { u, v, h } of shafts) {
      const tall = h === tallShaft
      box(u, turf(u, v) - 0.05, v, 0.92, 0.2, 0.92, 0x765945)
      relief('lambert-shaft-' + h, () => beaconForm(h, tall), u, 0, v, 1, 1, 1, 0xffffff)
    }
    const { u, v } = solitary
    const y = turf(u, v) + step
    group(u, 0, v, 0, () => {
      box(-0.53, y - 0.36, 0, 0.2, 0.36, 1.2, 0x5a4537)
      box(0, y - 0.36, 0.53, 1.24, 0.36, 0.2, 0x5a4537)
      for (const [a, b] of cups) drum(a, y - 0.002, b, 0.091, cup, 0xe8d4a2, 8, 1.32)
    })
    lambertStand(garden)
  })
}

// Loose rows of single plants on the slope of the lawn. Drifts, not stripes.
function drift(
  kind: Species,
  from: Point,
  to: Point,
  pitch: number,
  size: number,
  colours: number[],
  open: (u: number, v: number) => boolean = () => true,
  shade = 0,
  sink = 0.01,
) {
  const nu = Math.max(1, Math.round((to[0] - from[0]) / pitch)),
    nv = Math.round((to[1] - from[1]) / pitch)
  const plants: Seedling[] = []
  for (let i = 0; i < nv; i++)
    for (let j = 0; j < nu; j++) {
      const k = i * 31 + j * 17
      // Both edges of the band wander.
      const wide = 1 + 0.2 * Math.sin(i * 0.61) + 0.12 * Math.sin(i * 1.7)
      const s = ((j + 0.5) / nu - 0.5) * wide + 0.5 + (0.3 * Math.sin(k * 1.7)) / nu
      const u = from[0] + s * (to[0] - from[0]),
        v = from[1] + ((i + 0.5 + 0.38 * Math.cos(k * 2.3)) / nv) * (to[1] - from[1])
      if (!open(u, v)) continue
      const grown = size * (1 + 0.24 * Math.sin(k * 4.7))
      // Colours gather in drifts of a metre or two.
      const drift = Math.floor(2 + 1.6 * Math.sin(i * 0.43 + j * 0.8)) + (k % 3 === 0 ? 1 : 0)
      plants.push({
        x: u,
        y: turf(u, v) - sink,
        z: v,
        size: grown,
        height: grown * (1 + 0.2 * Math.sin(i * 0.9 + j)),
        turn: k * 2.4,
        shade,
        colour: colours[drift % colours.length],
      })
    }
  grow(kind, plants)
}
// Dark red leaves pinched low, so that they close over the soil. The outermost
// plants lie out over the grass. A46336S.
function redCarpet([u0, v0]: Point, [u1, v1]: Point) {
  const plants: Seedling[] = []
  const pitch = 0.2
  const nu = Math.round((u1 - u0) / pitch),
    nv = Math.round((v1 - v0) / pitch)
  for (let i = 0; i <= nv; i++)
    for (let j = 0; j <= nu; j++) {
      const k = i * 31 + j * 17
      const u = u0 + ((j + 0.5 * (i % 2) + 0.3 * Math.sin(k * 1.7)) / nu) * (u1 - u0),
        v = v0 + ((i + 0.3 * Math.cos(k * 2.3)) / nv) * (v1 - v0)
      const out = [j ? 0 : -0.7, i ? (i === nv ? 0.7 : 0) : -0.7]
      const size = 1 + 0.24 * Math.sin(k * 4.7)
      plants.push({
        x: u,
        y: turf(u, v) - 0.03,
        z: v,
        size,
        height: 0.7 + 0.09 * Math.sin(u * 3 + v * 1.3) + 0.16 * Math.sin(k * 2.9),
        turn: k * 2.4,
        tilt: new T.Vector3(
          out[0] + 0.15 * Math.sin(k),
          1,
          out[1] + 0.15 * Math.cos(k * 1.3),
        ).normalize(),
      })
    }
  grow('bloodleaf', plants)
}
// Geraniums grown together into a loose bank that rises away from the lawn. Its
// front leaves lie on the grass, and dull heads stand all through it.
// A46194S, A46336S.
function geraniumBank([u0, v0]: Point, [u1, v1]: Point) {
  const leaves: Seedling[] = [],
    heads: Seedling[] = []
  const pitch = 0.24
  const nu = Math.round((u1 - u0) / pitch),
    nv = Math.round((v1 - v0) / pitch)
  for (let i = 0; i <= nv; i++)
    for (let j = 0; j <= nu; j++) {
      const k = i * 29 + j * 13
      const t = j / nu
      const u = u0 + (t + (0.35 * Math.sin(k * 1.7)) / nu) * (u1 - u0),
        v = v0 + ((i + 0.5 * (j % 2) + 0.35 * Math.cos(k * 2.3)) / nv) * (v1 - v0)
      // Peaks and hollows a metre or so apart.
      const lump = 0.22 * Math.sin(2.7 * v + 1.3 * u) + 0.16 * Math.sin(5.9 * v - 2 * u)
      const height = (0.78 + 0.9 * t) * (1 + lump * (0.4 + t)) * (1 + 0.12 * Math.sin(k * 4.7))
      const plant: Seedling = {
        x: u,
        y: turf(u, v) - (j ? 0.03 : 0.07),
        z: v,
        // Taller plants are broader too, or their heads stretch into spikes.
        size: 0.86 * Math.max(1, height / 1.15) + 0.12 * Math.sin(k * 3.1),
        height,
        turn: k * 2.4,
        tilt: new T.Vector3(
          (j ? 0 : -0.7) + 0.22 * Math.sin(k),
          1,
          0.22 * Math.cos(k * 1.3),
        ).normalize(),
        shade: 0.38 + 0.2 * Math.sin(k * 5.3),
      }
      if (t > 0.3 && Math.sin(k * 7.1) + 1.2 * lump > 0.72)
        heads.push({ ...plant, height: height * 1.08, shade: 0, colour: dusty[(k * 7) % dusty.length] })
      else leaves.push(plant)
    }
  grow('foliage', leaves)
  grow('pelargonium', heads)
}
// Tall dark shrubs close behind the fence, and one thin conifer over them.
// A46194S, A46336S.
function darkThicket(s: number) {
  grow(
    'olive',
    Array.from({ length: 13 }, (_, i): Seedling => {
      const t = (i + 0.5) / 13,
        u = 24.1 + 5.5 * t,
        v = s * (10 + 0.35 * Math.sin(i * 2.4))
      return {
        x: u,
        y: turf(u, v) - 0.05,
        z: v,
        size: 1.05 + 0.12 * Math.sin(i * 1.7),
        // Highest between the two shafts.
        height: 0.72 + 0.3 * Math.exp(-(((u - 26) / 1.3) ** 2)) + 0.08 * Math.sin(i * 3.7),
        turn: 2.3 * i,
        shade: 0.3 + 0.15 * Math.sin(i * 5),
      }
    }),
  )
  // The highest and darkest stand behind the wings of the stand. The sight lines of
  // A46194S pass between the shafts and over the short fence there.
  grow(
    'olive',
    Array.from({ length: 15 }, (_, i): Seedling => {
      const a = 2.39996 * i,
        r = Math.sqrt((i + 0.5) / 15)
      const u = 25.9 + 1.7 * r * Math.cos(a),
        v = s * (6.3 + 1.5 * r * Math.sin(a))
      return {
        x: u,
        y: turf(u, v) - 0.05,
        z: v,
        size: 1.1 + 0.12 * Math.sin(i * 1.7),
        height: 1.02 - 0.32 * r * r + 0.06 * Math.sin(i * 3.7),
        turn: 2.3 * i,
        shade: 0.35 + 0.15 * Math.sin(i * 5),
      }
    }),
  )
  // Tall as in A46194S. No farther forward, or a bough hangs before the scalloped wall (A45591S).
  shrubs('laurel', [25.2, s * 6.8], [27.2, s * 7], 18, {
    size: 1.5,
    depth: 0.8,
    uneven: 0.3,
    shade: 0.35,
  })
  shrubs('laurel', [23.8, s * 10.4], [29.8, s * 10.4], 26, {
    size: 1.15,
    depth: 0.7,
    uneven: 0.3,
    shade: 0.3,
  })
  const [u, v] = [28.6, s * 10.5]
  grow('spruce', [{ x: u, y: turf(u, v) - 0.03, z: v, size: 0.6, height: 0.78, turn: 1.3 }])
}
const soilAt = (u: number, v: number) => turf(u, v) - 0.04
// A thicket whose plants stand on the slope at its middle.
type Loose = Omit<NonNullable<Parameters<typeof thicket>[4]>, 'y'>
const shrubs = (kind: Species, a: Point, b: Point, count: number, options: Loose) =>
  thicket(kind, a, b, count, { ...options, y: turf((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) - 0.02 })
const tall = (
  kind: 'olive' | 'bronze' | 'screen',
  at: [u: number, v: number, size: number, height: number][],
) =>
  grow(
    kind,
    at.map(([u, v, size, height], i) => ({
      x: u,
      y: turf(u, v),
      z: v,
      size,
      height,
      turn: 2.3 * i + u,
    })),
  )

// The far side of the pavilion's lawn from the south, A45568S. A clipped
// hedge carries the line of the trellis on along the edge of the octagon.
// Loose shrubs stand behind it, and a dense russet thicket, taller than a man could
// clip. Its species is inferred.
function glovePavilionLawn() {
  const from: Point = [31.7, -25.8],
    to: Point = [36.9, -31]
  const u = (from[0] + to[0]) / 2,
    v = (from[1] + to[1]) / 2
  group(u, 0, v, -45, () =>
    hedge(0, 0, Math.hypot(to[0] - from[0], to[1] - from[1]), 0.8, 1.18, turf(u, v) - 0.04),
  )
  tall('olive', [
    [31.2, -27.2, 0.85, 0.72],
    [33.1, -28.9, 0.8, 0.68],
    [33.7, -30.6, 0.8, 0.7],
    [34.7, -31.4, 0.8, 0.74],
    [35.4, -31.8, 0.75, 0.62],
    [36.3, -32.6, 0.7, 0.5],
    // Behind the far trellis of the great lawn, close to the archer.
    [33, -6.2, 0.95, 1.02],
    [31.5, -7.8, 0.9, 0.9],
    [32.4, -7, 0.95, 1.16],
    [33.4, -6.3, 0.8, 0.98],
    [32.2, -6.6, 0.9, 1.06],
  ])
  tall('bronze', [
    [30.9, -27.4, 0.8, 0.7],
    [32.1, -28.2, 0.85, 0.74],
    [34.3, -30.2, 0.75, 0.54],
    [33.9, -4.4, 0.8, 0.72],
  ])
  // The russet peak behind the trellis in A47096S is the thicket of A45568S. The camera
  // of A45568S makes it 5.8 m high and 3.8 m across, widest at two thirds of its height
  // and dense down to the hedge.
  tall('bronze', [
    [30.4, -30.3, 0.8, 1.49],
    [30.85, -30.1, 0.74, 1.36],
    [29.9, -30.4, 0.76, 1.32],
    [30.3, -29.75, 0.72, 1.24],
    [31.35, -30.45, 0.78, 1.24],
    [29.35, -30.2, 0.8, 1.22],
    [30.6, -31, 0.8, 1.2],
    [31, -29.6, 0.72, 0.98],
    [29.7, -29.5, 0.74, 0.96],
    [31.75, -30.2, 0.74, 1.06],
    [29, -29.9, 0.74, 1.02],
    [30.1, -30, 0.84, 1.38],
    [30.7, -30.6, 0.84, 1.3],
    [31.1, -30, 0.84, 1.18],
    [29.65, -30, 0.84, 1.16],
    [30.4, -29.4, 0.84, 1.04],
  ])
  // Seen from the lawn behind, they are in leaf to the ground. No plate shows that side.
  shrubs('laurel', [28.6, -31.1], [32, -31.6], 13, { size: 0.85, depth: 0.7, uneven: 0.3, shade: 0.2 })
  shrubs('laurel', [32.2, -30.3], [36.2, -33.2], 16, {
    size: 0.75,
    depth: 0.7,
    uneven: 0.3,
    shade: 0.15,
  })
  // Low and spreading, at the kerb before the hedge, and twiggy by the archer.
  shrubs('privet', [35.7, -28.1], [37, -29.4], 6, { size: 1.15, depth: 0.7, uneven: 0.2 })
  grow('sprawl', [
    { x: 35.2, y: turf(35.2, -8.1) - 0.02, z: -8.1, size: 0.86, height: 0.8, turn: -0.5 },
    { x: 35.6, y: turf(35.6, -7.75) - 0.02, z: -7.75, size: 0.72, height: 0.66, turn: -0.15 },
  ])
}

// Beside the porch of the glove pavilion: a thin feathery fir in a dark tub,
// broad pale leaves round it, a small standard rose, and the fullest of the
// flower boxes, pinker than the others. A47967S and A47096S.
function cornerBed() {
  const { u, v } = cornerTub
  const pinks = [0xeab9c8, 0xf0d0da, 0xe4a9bb, 0xf3e0e4]
  group(u, turf(u, v) - 0.02, v, 0, () => {
    pelargoniumTub(0, 0, 0.84, { y: soil, rim: soil + 0.03, colours: pinks })
    // In flower down its sides as well, most of all towards the street.
    for (const [x, reach, count, y] of [
      [-0.74, 0.5, 9, 0],
      [-0.45, 0.65, 9, 0.06],
      [0, 0.7, 9, 0.08],
      [0.4, 0.6, 6, 0.06],
    ])
      thicket('ivyGeranium', [x, -reach], [x, reach], count, {
        y: soil + y,
        size: 1.15,
        depth: 0.35,
        uneven: 0.15,
        colours: pinks,
      })
  })
  const [fu, fv] = [13.35, -27.35],
    y = turf(fu, fv)
  drum(fu, y, fv, 0.2, 0.42, 0x2f302f, 12, 1.12)
  grow('falseCypress', [{ x: fu, y: y + 0.38, z: fv, size: 0.5, height: 0.48, turn: 1.1 }])
  grow('standardRose', [{ x: 12.95, y, z: -26.65, size: 0.62, height: 0.72, turn: 2, colour: 0xe8b8b4 }])
  const low = (n: number, from: Point, to: Point, size: number): Seedling[] =>
    Array.from({ length: n }, (_, i) => {
      const t = (i + 0.5) / n,
        a = 2.4 * i
      const x = from[0] + ((i * 0.618) % 1) * (to[0] - from[0]),
        z = from[1] + t * (to[1] - from[1])
      return {
        x,
        y: turf(x, z) - 0.01,
        z,
        size: size * (0.85 + 0.3 * ((i * 0.37) % 1)),
        height: size * (0.75 + 0.45 * ((i * 0.71) % 1)),
        turn: a,
        tilt: new T.Vector3(0.2 * Math.cos(a), 1, 0.2 * Math.sin(a)).normalize(),
      }
    })
  grow('broadleaf', low(16, [12.3, -27.7], [13.6, -26], 0.95))
  grow('pallid', low(20, [12.25, -27.6], [13.6, -25.9], 1.1))
}

const scarlet = [0x923829, 0x833025, 0xa54a36],
  salmon = [0xc6634a, 0xd98466, 0xb8503a, 0xe0a486],
  dusty = [0xc0693f, 0xcf8658, 0xb2522f, 0xd3a37c, 0xbd7448]
// The petunias of the western tubs, A45591S and A46194S.
const mauve = [0xe9dfe8, 0xd9c8de, 0xf2ecec, 0xcdb8d6]
export function lambertPlanting() {
  each((garden) => {
    const east = garden.name === 'east'
    tubs[garden.name].forEach(({ u, v }, kin) =>
      group(u, turf(u, v) - 0.02, v, 0, () =>
        east
          ? // The second hangs over towards the entrance, the first nowhere. A47096S.
            pelargoniumTub(0, 0, 0.84, { y: soil, rim: soil + 0.03, kin, fall: [null, 0.95][kin] })
          : petuniaTub(0, 0, 0.88, soil, mauve),
      ),
    )
    const base = turf(solitary.u, solitary.v) + step + cup - 0.03
    pottedPelargoniums(
      cups.map(([a, b]) => ({ x: solitary.u + a, y: base, z: solitary.v + b, radius: 0.085 })),
      [0xd9764a, 0xe0b088, 0xc9543a],
    )
    if (east) flowerStand(scarlet)
    // Fuller in September: a peaked heap, orange all over. A46336S.
    else flowerStand(salmon, 3, 0.45)
    if (east) {
      // A45593S in June. A ragged ribbon of nasturtiums, and hollyhocks past
      // their best that fill the corner and thin out towards the open lawn.
      const gold = [0xe6a45c, 0xecc672, 0xde8850, 0xf0dc9c, 0xe9b964, 0xd2734a]
      drift('nasturtium', [17.4, -10.8], [18.15, 9.4], 0.225, 0.98, gold)
      const cream = [0xf3efdc, 0xefe6b8, 0xf0dccb]
      drift(
        'hollyhock',
        [12.7, 5.4],
        [17.1, 13.4],
        0.3,
        0.44,
        cream,
        (u, v) =>
          u > lawnEdge(v, garden.kerb)[0] + 0.4 &&
          u < 15.4 + 0.3 * (v - 6.3) + 0.35 * Math.sin(v * 2) &&
          // Clumps, with dark gaps between them.
          Math.sin(3.1 * u + 1.7 * v) + Math.sin(2.3 * v - 1.9 * u + 1) > -0.75,
      )
      // One plant among them has very large dark leaves. Its kind is inferred.
      grow(
        'broadleaf',
        Array.from({ length: 16 }, (_, i) => {
          const v = 5.4 + 0.5 * i,
            u = 14.3 + 0.16 * (v - 5) + 0.9 * Math.sin(i * 2.4)
          return {
            x: u,
            y: turf(u, v) - 0.01,
            z: v,
            size: 1.15,
            height: 0.72 + 0.16 * Math.sin(i * 1.7),
            turn: 2.4 * i,
            shade: 0.55,
          }
        }),
      )
    } else {
      // A46336S and A46194S in September: a broad band of dark red foliage
      // against the lawn, kept to a low carpet with an even edge, a thin one of
      // blue, green leaves, then scarlet spikes and heads that lean on the stand.
      redCarpet([16.15, -10.05], [17.95, 10.05])
      // The blue is thin and broken, with the green showing through.
      drift(
        'ageratum',
        [18.0, -9.2],
        [19.1, 9.2],
        0.24,
        1.12,
        [0x8a8fac, 0x7d84a5, 0x9a9eb6],
        (u, v) => Math.sin(2.9 * v + 2 * u) + Math.sin(6.1 * v - 3 * u) > 0.1,
      )
      geraniumBank([18.95, -8.4], [21.3, 8.4])
    }
    for (const s of [-1, 1]) {
      // Waist-high shrubs before the shafts and round the plinths, dark
      // evergreens under the shafts, and red heads between the two.
      const mound = (u: number, v: number, size: [number, number, number]) =>
        leafyMound('privetSprig', [u, 0, v], size, 3 * u + v, {
          step: 0.115,
          long: 0.22,
          ground: soilAt,
        })
      if (east)
        for (const [u, v, wide, tall, deep] of [
          [20.25, 4.6, 1.2, 0.32, 1.9],
          [20.4, 6.1, 1.35, 0.4, 1.8],
          [20.25, 7.4, 1.15, 0.36, 1.4],
        ])
          mound(u, s * v, [wide, tall, deep])
      // The row runs on before the stand, knee high.
      if (east) for (const v of [0.8, 2.5]) mound(20.05 + 0.1 * v, s * v, [0.95, 0.2, 1.9])
      if (east) {
        mound(20.45, s * 10.8, [1.3, 0.54, 1.7])
        mound(20.65, s * 12.1, [1.2, 0.5, 1.5])
      } else {
        // The geraniums run on along the fence, with fewer heads. A46336S.
        const [a, b] = s > 0 ? [9.4, 13.4] : [-13.4, -9.4]
        geraniumBank([19.8, a], [21.35, b])
        darkThicket(s)
        // A narrow column of climber on a post beside the low shafts, 3.2 m high.
        leafyMound('darkSprig', [22.35, 0, s * 6.55], [0.42, 2.95, 0.42], 5 + s, {
          step: 0.15,
          long: 0.22,
          reach: 0.22,
          ground: soilAt,
        })
      }
      if (east)
        shrubs('pelargonium', [20.9, s * 5.8], [21.1, s * 9.8], 24, {
          size: 1.15,
          depth: 0.7,
          uneven: 0.25,
          colours: scarlet,
        })
      shrubs('laurel', [22.2, s * 6], [22.3, s * 9.4], 8, { size: 0.62, depth: 0.4, uneven: 0.3 })
      // Behind the seven rosettes at either end.
      // Beside the court of Place Clichy the fence comes forward, and they with it.
      const nearer = (u: number) => (east && s > 0 ? 0.42 * (u - 22) : 0)
      const behind = (u: number, v: number): Point => [u, s * (v - nearer(u))]
      shrubs('laurel', behind(23.6, 10.4), behind(29.8, 10.4), 12, {
        size: 0.95,
        depth: 0.5,
        uneven: 0.25,
      })
      tall('olive', [
        [...behind(24.4, 9.7), 0.85, 0.72],
        [...behind(25.9, 9.8), 1, 0.9],
        [...behind(27.6, 9.6), 0.95, 0.66],
        [...behind(29.2, 9.8), 0.9, 0.82],
      ])
      // The green ground of A46194S, close behind the stand.
      tall(s > 0 ? 'bronze' : 'olive', [
        [25, s * 1.4, 0.9, 0.7],
        [25.7, s * 3.6, 1, 0.8],
        [25.1, s * 5.9, 0.9, 0.64],
      ])
    }
    if (!east) {
      // The geraniums climb against the stand and hide its foot. A46194S.
      const back = { size: 1.55, depth: 0.5, uneven: 0.25 }
      shrubs('foliage', [21.4, -5.6], [21.4, 5.6], 40, back)
      shrubs('pelargonium', [21.4, -5.8], [21.4, 5.8], 26, { ...back, size: 1.65, colours: dusty })
    } else {
      // Dark bushes to two thirds of the stand, and red heads along their foot.
      for (const [v, tall, deep] of [
        [-2.5, 0.62, 1.5],
        [-1.15, 0.92, 1.5],
        [0.2, 0.74, 1.6],
        [1.5, 0.98, 1.5],
        [2.75, 0.7, 1.5],
        // Before the wings on either side.
        [-4.1, 0.86, 1.5],
        [4.1, 0.86, 1.5],
        [-5.4, 0.62, 1.3],
        [5.4, 0.62, 1.3],
      ])
        leafyMound(
          'darkSprig',
          [21.42 + 0.09 * Math.sin(4 * v), 0, v],
          [0.75, tall, deep + 0.5],
          7 * v,
          {
            long: 0.34,
            reach: 0.29,
            ground: soilAt,
          },
        )
      const row = { size: 1.25, depth: 0.45, uneven: 0.25 }
      shrubs('foliage', [20.95, -5.6], [20.95, 5.6], 44, row)
      // Leaves lie on the grass and cover the stems.
      drift('foliage', [20.4, -5.7], [20.8, 5.7], 0.19, 0.85, scarlet, undefined, 0, 0.08)
      shrubs('pelargonium', [21.05, -5.8], [21.05, 5.8], 40, { ...row, size: 1.35, colours: scarlet })
      // A dark wall of shrubs, half as high again as the fence, fills the cut
      // corners behind it. A45499S, A45568S.
      // `rows` holds the ends of the tall row and of the low one, inside the fence.
      for (const rows of [
        [
          [28.9, -9.6],
          [32.8, -5.6],
          [29.4, -9.8],
          [33.2, -6],
        ],
        [
          [29.7, 6.3],
          [33, 3],
          [29.9, 6.8],
          [33.5, 3.4],
        ],
      ] as Point[][]) {
        const [far, near, start, stop] = rows,
          s = Math.sign(far[1])
        grow(
          'olive',
          Array.from({ length: 13 }, (_, i) => {
            const t = i / 12,
              u = far[0] + (near[0] - far[0]) * t - 0.5 * (i % 2),
              v = far[1] + (near[1] - far[1]) * t - s * 0.45 * (i % 2)
            return {
              x: u,
              y: turf(u, v),
              z: v,
              size: 0.95 + 0.15 * Math.sin(i * 2.1),
              height: 0.62 + 0.12 * Math.sin(i * 3.7),
              turn: 1.9 * i,
              colour: 0x8f9c84,
            }
          }),
        )
        for (let i = 0; i < 6; i++) {
          const at = (t: number): Point => [
            start[0] + (stop[0] - start[0]) * t,
            start[1] + (stop[1] - start[1]) * t,
          ]
          shrubs('laurel', at(i / 6), at((i + 0.8) / 6), 3, { size: 1, depth: 0.25, uneven: 0.25 })
        }
      }
      glovePavilionLawn()
      cornerBed()
    }
    // A47096S, behind the annex and round the recess: airy shrubs of three
    // to four metres, olive to the west and reddish in the middle.
    const [behind, screen] = [-25.45, -25.1]
    if (east)
      tall('olive', [
        [18.9, -26, 0.8, 0.86],
        [19.5, -26, 0.9, 1.04],
        [20.4, -26, 0.8, 0.84],
        [21.1, -26, 0.95, 0.96],
        [21.9, -26.1, 0.9, 0.9],
      ])
    tall('olive', [
      [22.9, behind, 0.9, 0.8],
      [23.6, behind, 0.85, 0.72],
      [27.2, behind, 1.05, 1.1],
      [28.1, behind, 0.95, 0.94],
      [28.9, behind, 0.85, 0.68],
    ])
    tall('bronze', [
      [24.4, behind, 0.9, 0.86],
      [25.2, behind, 1.05, 1.06],
      [25.9, behind, 1, 1.18],
      [26.6, behind, 1, 0.98],
    ])
    shrubs('screen', [22.9, screen], [29.3, screen - 0.1], 12, { size: 0.98, depth: 0.3, uneven: 0.2 })
    // A dark, glossy and even band stands a forearm above the rail.
    shrubs('laurel', [23.2, -24.78], [29.3, -24.88], 19, { size: 0.84, depth: 0.14, uneven: 0.08 })
    if (east) {
      shrubs('laurel', [18.7, -25.2], [21.2, -25.2], 10, { size: 0.4, depth: 0.6, uneven: 0.28 })
      // Small bushes in flower, each a clump of its own as high as the rosettes' middle, with dark between them.
      grow(
        'bedding',
        (
          [
            [18.75, -24.52, 0.74],
            [19.2, -24.3, 0.95],
            [19.88, -24.36, 0.98],
            [20.2, -24.52, 0.8],
            [20.86, -24.3, 0.86],
          ] as const
        ).map(([u, v, size], i) => ({
          x: u,
          y: turf(u, v) - 0.03,
          z: v,
          size: 0.62 * size,
          height: 1.12 * size,
          shade: 0.28,
          turn: 2.4 * i,
          colour: [0xecc4a8, 0xf0e4d2, 0xefe2d6, 0xe3a27c][i % 4],
        })),
      )
    } else {
      // A45591S. Low spiky evergreens against the bare wall of the shop, on
      // either side of the white figure, and one more before the last shaft.
      for (const [u, v, radius, h] of [
        [16.65, -25.35, 0.56, 1.7],
        [17.1, -25.65, 0.6, 1.4],
        [17.5, -25.3, 0.5, 1.25],
        [18.4, -25.5, 0.56, 1.45],
        [18.85, -25.2, 0.62, 1.95],
        [19.25, -25.6, 0.56, 1.6],
        [21.05, -25.4, 0.55, 1.95],
      ])
        conifer(u, v, radius, h, turf(u, v) - 0.03)
      tall(
        'screen',
        Array.from({ length: 16 }, (_, i) => {
          const u = 16.6 + 0.12 * i + (i > 7 ? 0.8 : 0)
          return [u, -25.6 + 0.3 * Math.sin(i * 2.4), 0.6, 0.48 + 0.1 * Math.sin(i * 1.7)]
        }),
      )
    }
  })
}

// Pelargoniums heaped shelf upon shelf to a peak before the scalloped panel,
// their stems hanging over the pots.
// `out` pots in five are in flower. `peak` lets the plants at the top grow taller.
function flowerStand(colours: number[], out = 2, peak = 0) {
  const heads: Seedling[] = [],
    leaves: Seedling[] = []
  const wave = (i: number, k: number) => Math.sin(i * k + 1.3 * k)
  const lowest = Math.min(...pots.map((p) => p.y))
  for (const [i, { u, v, y }] of pots.entries()) {
    const edge = y < lowest + 0.25
    const lean = (out: number, k = 5.1) => new T.Vector3(-out, 1, 0.45 * wave(i, k)).normalize()
    const plant = { x: u, y: y - 0.01, z: v, size: 1.06 + 0.16 * wave(i, 2.7), turn: i * 2.4 }
    // Most pots are between flushes: a few low heads among many leaves.
    const crown = 1 + peak * Math.max(0, 1 - Math.abs(v) / 1.3) * Math.min(1, Math.max(0, y - lowest))
    if (i % 5 < out)
      heads.push({
        ...plant,
        height: crown * (1 + 0.16 * wave(i, 1.9)),
        tilt: lean(0.35),
        colour: colours[i % colours.length],
      })
    else leaves.push({ ...plant, height: crown * (1.12 + 0.24 * wave(i, 1.9)), tilt: lean(0.25) })
    // Leaves close the gaps between neighbours and hide the shelf behind.
    leaves.push({
      ...plant,
      x: u + 0.07,
      z: v + 0.11,
      y: y + 0.04,
      size: 1.02,
      height: 1.2 + 0.25 * wave(i, 4.3),
      turn: i * 1.3,
      tilt: lean(0.1, 3.7),
      shade: 0.15,
    })
    // Stems hang over some of the pots.
    if (i % 3 === 0)
      leaves.push({
        ...plant,
        size: 0.9,
        height: 0.82 + 0.2 * wave(i, 3.3),
        turn: i,
        tilt: lean(edge ? 1.5 + 0.9 * wave(i, 0.8) : 0.95),
      })
  }
  // Sprays that fall over the lowest edge, most of them south of the middle.
  const sprays = [-2.35, -0.7, 0.95, 1.2, 1.5, 1.72, 2.05, 2.4, 3.6, 4.7].map((v, i) => ({
    x: v > 3 ? 22.72 : 21.83 + 0.52 * Math.max(0, Math.abs(v) - 1.75),
    y: lowest + 0.02,
    z: v,
    size: 1.05,
    height: 1.25 + 0.25 * wave(i, 2.1),
    turn: 2.4 * i,
    colour: colours[i % colours.length],
    tilt: new T.Vector3(-1, -0.75 - 0.5 * Math.abs(wave(i, 3.1)), 0.35 * wave(i, 5.3)).normalize(),
  }))
  grow('ivyGreen', sprays)
  grow('pelargonium', heads)
  grow('foliage', leaves)
}
