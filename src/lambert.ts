import * as T from 'three'
import { box, drum, group, relief } from './kit.ts'
import { beaconForm, lambertStand } from './lambertStand.ts'
import { bush, cone, fringe, mound, petals, sow, sward } from './gardens.ts'
import {
  annexEdge,
  annexFar,
  annexNear,
  gardens,
  half,
  lawnEdge,
  pots,
  shafts,
  solitary,
  tallShaft,
  tubRadius,
  tubs,
  turf,
  type Garden,
} from './lambertSites.ts'
import { fuse, painted } from './southKit.ts'
const cream = 0xe5dbbf
type Point = [u: number, v: number]

// Everything here is drawn once in local metres and turned for the west.
const each = (fn: (g: Garden) => void) => {
  for (const g of gardens) group(g.x, 0, g.z, g.side > 0 ? 0 : 180, () => fn(g))
}

// A lawn as rows across it, close together where its edge turns.
function ground(rows: number[], edge: (v: number) => Point, sink = 0) {
  const steps = [0, 0.02, 0.05, 0.1, 0.17, 0.25, 0.34, 0.45, 0.6, 0.8, 1]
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
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}
const lawnRows = [13.3, 12.6, 11.9, 10.5, 9, 7, 5.6, 4.9, 4, 2]
const rows = [...lawnRows.map((v) => -v), 0, ...lawnRows.slice().reverse()]
const annexRows = [annexFar, -25.4, -24.6, -24, -23.4, -22.9, annexNear]

// Straight sections of the double kerb, with the lawn on their right.
const kerbRun = (rows: number[], edge: (v: number) => Point): Point[] => {
  const near = rows.map((v): Point => [edge(v)[0], v]).reverse(),
    far = rows.map((v): Point => [edge(v)[1], v])
  return [...near, ...far, near[0]]
}
function kerb(line: Point[]) {
  for (const [i, b] of line.slice(1).entries()) {
    const a = line[i]
    const length = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (length < 0.05) continue
    const bearing = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI
    // The lawn lies on the +z side of each run in its own frame.
    group((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, bearing, () => {
      box(0, -0.015, 0.05, length + 0.1, 0.167, 0.19, cream)
      box(0, -0.015, -0.1, length + 0.1, 0.13, 0.13, cream)
    })
    fringe(a, b, turf)
  }
}

// A46194S. Eight planks to a box, painted dark, with one terracotta tooth on
// each that runs down to a point at its middle. A pale line follows the edge.
const boxHeight = 0.46,
  soil = 0.41
function planter() {
  const parts: T.BufferGeometry[] = []
  const at = (k: number, t: number, y: number, out: number): [number, number, number] => {
    const a = ((k - 0.5) * Math.PI) / 4,
      b = ((k + 0.5) * Math.PI) / 4
    const r = tubRadius + out + 0.05 * (y / boxHeight)
    return [
      r * (Math.sin(a) * (1 - t) + Math.sin(b) * t),
      y,
      r * (Math.cos(a) * (1 - t) + Math.cos(b) * t),
    ]
  }
  const face = (points: [number, number, number][], colour: number) => {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(points.flat(), 3))
    g.computeVertexNormals()
    parts.push(painted(g, colour))
  }
  const quad = (
    k: number,
    [a, b]: number[],
    [c, d]: number[],
    low: [number, number],
    high: [number, number],
    out: number,
    colour: number,
  ) => {
    // From t = a to b, between two sloping edges.
    const p = [
      at(k, a, low[0], out),
      at(k, b, low[1], out),
      at(k, d, high[1], out),
      at(k, c, high[0], out),
    ]
    face([p[0], p[1], p[2], p[0], p[2], p[3]], colour)
  }
  const rim = boxHeight,
    notch = 0.27,
    point = 0.03
  for (let k = 0; k < 8; k++) {
    quad(k, [0, 1], [0, 1], [0, 0], [rim, rim], 0, 0x3f3633)
    for (const [d, colour] of [
      [0.022, 0xc9cdd2],
      [0, 0xb47c5c],
    ]) {
      const e = d ? 0.004 : 0.008
      quad(k, [0, 0.12], [0, 0.12], [notch - d, notch - d], [rim, rim], e, colour)
      quad(k, [0.12, 0.5], [0.12, 0.5], [notch - d, point - d], [rim, rim], e, colour)
      quad(k, [0.5, 0.88], [0.5, 0.88], [point - d, notch - d], [rim, rim], e, colour)
      quad(k, [0.88, 1], [0.88, 1], [notch - d, notch - d], [rim, rim], e, colour)
    }
  }
  const earth = new T.CircleGeometry(tubRadius, 8, Math.PI / 8)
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
    relief('lambert-soil-' + garden.name, () => ground(rows, edge, 0.012), 0, 0, 0, 1, 1, 1, 0x4a452c)
    relief('lambert-annex', () => ground(annexRows, annexEdge, 0.012), 0, 0, 0, 1, 1, 1, 0x4a452c)
    sward('lambert-' + garden.name, () => ground(rows, edge))
    sward('lambert-annex', () => ground(annexRows, annexEdge))
    kerb(kerbRun(rows, edge))
    kerb(kerbRun([annexFar, annexNear], annexEdge))
    // A raised stone walk, one metre wide, follows the avenue side. A47096S.
    for (let v = -half + 1.6, i = 0; v < half - 1.7; v += 1.9, i++) {
      const tone = [0xebe5d6, 0xe3dccb, 0xe8e0cf][(i * 5) % 3]
      box(garden.kerb - 0.66, -0.015, v + 0.95, 0.98, 0.09, 1.888, tone)
    }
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

type Plant = [number, number, number, number, number?]
// Loose rows of single plants on the slope of the lawn. Drifts, not stripes.
function drift(
  from: Point,
  to: Point,
  pitch: number,
  size: number,
  colours: number[],
  sink = 0,
): Plant[] {
  const nu = Math.max(1, Math.round((to[0] - from[0]) / pitch)),
    nv = Math.round((to[1] - from[1]) / pitch)
  const at: Plant[] = []
  for (let i = 0; i < nv; i++)
    for (let j = 0; j < nu; j++) {
      const k = i * 31 + j * 17
      const u = from[0] + ((j + 0.5 + 0.38 * Math.sin(k * 1.7)) / nu) * (to[0] - from[0]),
        v = from[1] + ((i + 0.5 + 0.38 * Math.cos(k * 2.3)) / nv) * (to[1] - from[1])
      at.push([
        u,
        turf(u, v) - sink,
        v,
        size * (1 + 0.24 * Math.sin(k * 4.7)),
        colours[Math.abs(k * 7 + i) % colours.length],
      ])
    }
  return at
}

// The east follows the June plates A45593S and A45591S: an orange ribbon, a
// strip of lawn and a green hedge of shrubs. The west follows September in
// A46194S and A46336S: dark red foliage, a blue band and pink heads behind.
export function lambertPlanting() {
  each((garden) => {
    for (const { u, v } of tubs[garden.name])
      group(u, turf(u, v) - 0.02, v, 0, () =>
        mound(0, 0, 0.86, { y: soil, rim: boxHeight + 0.02, rise: 0.36, drop: 0.2 }),
      )
    const base = turf(solitary.u, solitary.v) + step + cup - 0.03
    sow(
      'geranium',
      cups.map(([a, b]): Plant => [solitary.u + a, base, solitary.v + b, 0.5, petals.pale[1]]),
    )
    // The stand: a heap of trailing pelargoniums that hides its upper shelves.
    const salmon = [0xc6634a, 0xd98466, 0xb8503a, 0xe0a486]
    sow(
      'geranium',
      pots.flatMap(({ u, v, y }, i): Plant[] => [
        [u, y - 0.02, v, 1.05 + 0.3 * Math.sin(i * 2.9), salmon[i % 4]],
        ...(i % 2
          ? [[u - 0.12, y + 0.04, v + 0.1, 0.85 + 0.2 * Math.cos(i), salmon[(i * 3) % 4]] as Plant]
          : []),
      ]),
    )
    if (garden.name === 'east') {
      sow('geranium', drift([16.9, -10.8], [18.2, 9.6], 0.3, 0.75, [0xe0a02c, 0xd58a22, 0xe8b548]))
      sow('daisy', drift([12.6, 1.4], [16.2, 12.6], 0.45, 1.2, [0xffffff]))
    } else {
      sow(
        'geranium',
        drift([16.2, -10.4], [17.9, 10.4], 0.3, 0.62, [0x5a211c, 0x6b2a22, 0x4c1a18], 0.06),
      )
      sow('geranium', drift([18.1, -8], [18.9, 8], 0.32, 0.66, [0x7d86c4, 0x98a0d2, 0x6a72b4]))
      sow(
        'geranium',
        drift([19.2, -7.6], [21.2, 7.6], 0.42, 1.25, [0xc87468, 0xb85046, 0xdba79c, 0xc06a5c]),
      )
    }
    // Shrubs before the trellis, and lower ones along the foot of the stand.
    for (let i = 0; i < 34; i++) {
      const v = -12.4 + i * 0.72
      if (Math.abs(Math.abs(v) - 9) < 0.9) continue
      const u = (Math.abs(v) > 6.5 ? 20.35 : 21) + 0.25 * Math.sin(i * 7)
      bush(u, v, 0.42, (Math.abs(v) > 6.5 ? 0.56 : 0.74) + 0.16 * Math.sin(i * 3.4), turf(u, v))
    }
    // Two slender columns stand between the shafts at either end.
    for (const s of [-1, 1]) {
      cone(22.1, s * 6.35, 0.36, 2.55 + 0.2 * s, turf(22.1, 6.35))
      for (let i = 0; i < 9; i++) {
        const u = 24.4 + i * 0.82
        const v = s * (9.4 + 0.5 * Math.sin(i * 2.1))
        bush(u, v, 0.75, 2.2 + 0.8 * Math.sin(i * 1.9 + s), turf(u, v))
      }
      for (let i = 0; i < 4; i++) {
        const u = 25.3 + 0.8 * Math.sin(i * 3),
          v = s * (1.4 + i * 1.9)
        bush(u, v, 0.9, 2.7 + 0.7 * Math.cos(i * 2.6 + s), turf(u, v))
      }
    }
    // Behind the seven rosettes of the annex.
    for (let i = 0; i < 9; i++) {
      const u = 23.3 + i * 0.7,
        v = -25.35 + 0.2 * Math.cos(i * 4.1)
      bush(u, v, 0.62, 2.1 + 0.6 * Math.cos(i * 1.9), turf(u, v))
    }
  })
}
