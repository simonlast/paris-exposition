import { bush, grassPlot, hedge, sow } from '../../plants/gardens.ts'
import { PlaneGeometry } from 'three'
import { clubName } from '../../kit/signs/club.ts'
import { inscribe } from '../../kit/signs/relief.ts'
import { group, groundForm } from '../../kit/kit.ts'
import { paper, painting } from '../../kit/paintings.ts'
import { edge, gate, level, lining, planters, slopes, stairs, statue, terrace } from './clubPlan.ts'
import { floorOf, fromClub, moranceHit } from './morancePlan.ts'
import { porchPictures, waysOut } from './clubPorch.ts'
import { drumPanels, windowLine } from './clubHall.ts'

// Planting round the club, and every surface of it that carries a picture. The hedge, the
// tiled tubs and the grass strip are read from A45607S.
export function clubGarden() {
  ground()
  porchPictures()
  const [p, q] = [gate.p, gate.q]
  const turn = (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI
  group((p[0] + q[0]) / 2, terrace, (p[1] + q[1]) / 2, turn, () =>
    inscribe('club', clubName, 0, 3.72, 0.278),
  )
  glass()
  const runs = [
    [edge.left, stairs[1].left - 0.45],
    [stairs[1].right + 0.45, stairs[0].left - 0.45],
    [stairs[0].right + 0.45, edge.right],
    // The far end follows the slope down.
    [edge.left - 5, edge.left],
  ]
  for (const [l, r] of runs) hedge((l + r) / 2, edge.z + 0.62, r - l, 0.95, 0.92)
  const strip = (l: number, r: number) =>
    grassPlot(
      'club-' + Math.round(l),
      [
        [l, edge.z + 1.05],
        [r, edge.z + 1.05],
        [r, edge.z + 1.75],
        [l, edge.z + 1.75],
      ],
      () => 0.04,
    )
  strip(edge.left, stairs[1].left - 0.7)
  strip(stairs[1].right + 0.7, stairs[0].left - 0.7)
  strip(stairs[0].right + 0.7, edge.right)
  // Pink bedding, heaped in the tubs.
  for (const { x, z, w, d } of planters) {
    const spots: [number, number, number, number, number][] = []
    const n = Math.round(w * d * 70)
    for (let i = 0; i < n; i++) {
      const [u, v] = [(i * 0.754878) % 1, (i * 0.56984) % 1]
      const hill = 0.16 * (1 - (2 * u - 1) ** 4) * (1 - (2 * v - 1) ** 4)
      spots.push([
        x + (u - 0.5) * (w - 0.42),
        terrace + 0.23 + hill,
        z + (v - 0.5) * (d - 0.42),
        0.6 + 0.35 * ((i * 0.317) % 1),
        [0x99636e, 0x8a5460, 0xa8787f, 0x7c4853][i % 4],
      ])
    }
    sow('geranium', spots)
  }
  // The green horseshoe behind the statue, then the shrubs by the ways through (club-3).
  for (let i = 0; i <= 9; i++) {
    const a = -0.85 + (i * 1.7) / 9
    bush(11.2 + 4.3 * Math.cos(a), 11.4 + 4.3 * Math.sin(a), 0.85, 2.1 + 0.4 * Math.sin(3 * i), terrace)
  }
  for (const [x, z, r, h] of [
    [11.9, 0.2, 0.9, 2.1],
    // A low row before the fence, so the right porch leads out beside it (plan VI).
    [11.3, 2.35, 0.5, 1.1],
    [12.5, 2.4, 0.6, 1.4],
    [13.8, 2.5, 0.65, 1.5],
    [15.2, 2.7, 0.8, 1.9],
    [16.4, 4.4, 1.0, 2.4],
    [16.8, 13.8, 1.1, 1.3],
    [18.4, 16.2, 1.2, 1.9],
    [20.4, 17.2, 1.2, 1.7],
    [16.4, 15.8, 1.0, 0.95],
    [10.4, -0.9, 0.9, 1.5],
    // Lilac and laurel heaped against the wall right of the court door, with a low white
    // shrub before them (club-3).
    [-9.6, 0.3, 1.1, 2.7],
    [-9.0, -1.0, 0.8, 2.2],
    [-10.4, -0.4, 0.8, 1.2],
    [-11.5, 0.1, 0.75, 2.3],
    [-14.8, 2.0, 0.8, 1.3],
    [-16.4, 2.2, 1.1, 2.2],
    [-18.4, 2.0, 1.1, 2.0],
    [-20.6, 1.8, 1.1, 1.9],
    [-22.8, 2.4, 1.1, 1.9],
    [-6.6, -7.8, 1.0, 1.9],
    [-5.2, -9.4, 1.1, 2.1],
    [-4.6, -11.6, 1.1, 2.0],
    // The dark bank that closes the court in A45586, by eye.
    [-19.6, -13.4, 1.3, 2.2],
    [-21.4, -14.8, 1.7, 4.0],
    [-23.6, -13.2, 1.9, 4.6],
    [-22.0, -11.0, 1.6, 3.4],
    [-25.2, -11.2, 2.0, 5.0],
    [-24.4, -8.8, 1.4, 2.4],
    [-26.8, -14.2, 2.1, 5.2],
    [-20.4, -16.6, 1.7, 3.8],
    [-23.2, -16.8, 2.0, 4.8],
  ])
    if (!moranceHit(...fromClub(x, z), 0.6 * r)) bush(x, z, r, h, level(x, z, false))
  // Low clumps hug the jambs of both ways through (A45586).
  for (const { x, z, out, half } of waysOut)
    for (const side of [-1, 1])
      for (const [on, away, r, h] of [
        [0.42, 0.3, 0.36, 0.62],
        [0.7, 0.7, 0.42, 0.5],
        [0.95, 0.15, 0.5, 1.25],
      ]) {
        const [u, v] = [
          x + out[0] * away - out[1] * side * (half + on),
          z + out[1] * away + out[0] * side * (half + on),
        ]
        bush(u, v, r, h, level(u, v, false))
      }
}
function ground() {
  // Gravel over the whole terrace and down the slope to the court.
  const { left, right, z } = edge
  const run = slopes.run
  const cell = 0.36
  groundForm(
    'club',
    () => {
      const [l, r, b, t] = [left - run, right + run, slopes.back - run, z - 0.02]
      const [nx, nz] = [Math.round((r - l) / cell), Math.round((t - b) / cell)]
      const g = new PlaneGeometry(r - l, t - b, nx, nz)
        .rotateX(-Math.PI / 2)
        .translate((l + r) / 2, 0, (b + t) / 2)
      const p = g.attributes.position
      for (let i = 0; i < p.count; i++)
        p.setY(i, level(p.getX(i), Math.min(z, p.getZ(i)), false) - 0.004)
      g.computeVertexNormals()
      // The house of Morancé has floors of its own.
      const index = [...g.index!.array]
      const kept: number[] = []
      for (let i = 0; i < index.length; i += 3) {
        const three = index.slice(i, i + 3)
        const mid = [p.getX, p.getZ].map((get) => three.reduce((sum, k) => sum + get.call(p, k), 0) / 3)
        if (floorOf(...fromClub(mid[0], mid[1])) === undefined) kept.push(...three)
      }
      g.setIndex(kept)
      return g
    },
    0xd8cdb8,
  )
}
function glass() {
  // Opal glass in the drum, lit by the windows behind it.
  const { points, uv, index } = drumPanels()
  group(0, terrace, 0, 0, () => paper('club-opal', points, uv, index, { tone: 0xd8d2c0, lit: 0.6 }))
  const i = 9
  const [p, q] = [lining[i], lining[i + 1]]
  const bearing = (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI + 180
  group((p[0] + q[0]) / 2, terrace, (p[1] + q[1]) / 2, bearing, () => {
    painting(
      'club-gruber',
      windowLine().map(([x, y]) => [x, y]),
      0,
      0,
      -0.02,
      { tone: 0x55564e, lit: 0.55 },
    )
    group(0, 0, -0.05, 180, () =>
      painting(
        'club-gruber',
        windowLine().map(([x, y]) => [x, y]),
        0,
        0,
        0,
        { tone: 0x25282a, lit: -0.75 },
      ),
    )
  })
}
