// Pavillon de Lyon et Saint-Étienne, Tony Garnier. The octagonal lantern, chamfered
// corner, blind panels and urns are measured on A45578S and A47957S. The south half
// is only seen edge-on, so its glazed vault and rear walls are provisional.
import * as T from 'three'
import { backedPane, box, group, relief } from '../kit.ts'
import {
  ball,
  blend,
  dice,
  ease,
  fuse,
  limb,
  painted,
  planting,
  sheet,
  slab,
  turned,
  type Field,
  type V3,
} from '../southKit.ts'

const white = 0xf1ece0,
  shade = 0xe2dccd,
  coping = 0xd9d5ca
const E = -15.8,
  W = -32,
  N = 364.59,
  S = 415.4,
  H = 4.79

// One wall bay with a recessed blind panel, local +x along, front −z.
function bay(parts: T.BufferGeometry[], at: number, wide: number, panel: number, top = 3.28) {
  const q = (wide - panel) / 2,
    b = 0.16
  for (const s of [-1, 1]) {
    // Pier, groove, raised fillet, then the panel edge.
    parts.push(slab(at + s * (panel / 2 + q / 2 + 0.17), 0, 0.09, q - 0.34, top, 0.18, white))
    parts.push(slab(at + s * (panel / 2 + b / 2 + 0.02), 0, 0.09, b, top, 0.18, white))
  }
  parts.push(slab(at, 0, 0.3, wide, top, 0.24, shade))
  parts.push(slab(at, 0, 0.12, panel + 0.02, 0.28, 0.24, white))
}
function shell() {
  const parts: T.BufferGeometry[] = []
  const face = (x: number, z: number, bearing: number, fn: (p: T.BufferGeometry[]) => void) => {
    const own: T.BufferGeometry[] = []
    fn(own)
    const g = fuse(...own)
    g.rotateY((-bearing * Math.PI) / 180)
    g.translate(x, 0, z)
    parts.push(repack(g))
  }
  // East front, six bays between the chamfer and the entrance block. Local x runs
  // south to north when the wall faces east.
  face(E, 0, 90, (p) => {
    for (const z of [382.4, 379.9, 377.4, 374.95, 372.7, 370.2]) bay(p, z, 2.46, 1.2)
    p.push(slab((367.75 + 385.3) / 2, 3.28, 0.12, 17.55, H - 3.28, 0.24, white))
    p.push(slab(368.35, 0, 0.1, 1.24, 3.28, 0.2, white))
    p.push(slab(384.45, 0, 0.1, 1.7, 3.28, 0.2, white))
    p.push(slab((367.75 + 385.3) / 2, H, 0.18, 17.5, 0.07, 0.42, coping))
  })
  // Chamfer.
  const dx = -18.5 - E,
    dz = N - 367.75,
    long = Math.hypot(dx, dz),
    angle = (Math.atan2(-dz, -dx) * 180) / Math.PI
  face((E - 18.5) / 2, (367.75 + N) / 2, angle, (p) => {
    bay(p, 0, long, 1.5)
    p.push(
      slab(0, 3.28, 0.12, long, H - 3.28, 0.24, white),
      slab(0, H, 0.18, long + 0.1, 0.07, 0.42, coping),
    )
  })
  face(0, N, 0, (p) => {
    for (const x of [-20.65, -24.2, -27.75, -30.6]) bay(p, x, x < -30 ? 2.6 : 3.55, 1.2, 3.26)
    p.push(slab(-18.7, 0, 0.1, 0.38, 3.3, 0.2, white))
    p.push(slab((W - 18.5) / 2, 3.26, 0.12, -18.5 - W, H - 3.26, 0.24, white))
    p.push(slab((W - 18.5) / 2, H, 0.18, -18.4 - W, 0.09, 0.44, 0x4d5356))
  })
  // South wing repeats the bay rhythm beyond the entrance.
  face(E, 0, 90, (p) => {
    for (const z of [398.4, 400.9, 403.4, 405.9, 408.4, 410.9]) bay(p, z, 2.5, 1.2)
    p.push(
      slab(404.6, 3.28, 0.12, 15, H - 3.28, 0.24, white),
      slab(404.6, H, 0.18, 15, 0.07, 0.42, coping),
    )
  })
  parts.push(
    slab(E - 0.3, 0, 413.7, 0.6, H, 3.3, white),
    slab((E + W) / 2, 0, S - 0.2, E - W, H, 0.4, white),
    slab(W + 0.2, 0, (N + S) / 2, 0.4, H, S - N, white),
  )
  parts.push(
    slab(-24.95, 0, 390.7, 13.7, H - 0.12, 48.6, 0xcfcabd),
    slab(-18.9, 0, 376.7, 5.4, H - 0.1, 17, 0xcfcabd),
    slab(-18.9, 0, 405.2, 5.4, H - 0.1, 17.6, 0xcfcabd),
  )
  return fuse(...parts)
}
function repack(g: T.BufferGeometry) {
  // Transforming packed normals leaves a float copy. Pack it again.
  const n = g.attributes.normal
  const q = new Int8Array(n.count * 4)
  for (let i = 0; i < n.count; i++) q.set([n.getX(i) * 127, n.getY(i) * 127, n.getZ(i) * 127], i * 4)
  g.setAttribute('normal', new T.BufferAttribute(q, 4, true))
  return g
}
// The two north plates share one line of sight to the lantern, so its depth is weak.
// A47957S shows no lantern above the entrance block, which places it this far south.
const lx = -23.25,
  lz = 386.5
function stage(
  R: number,
  y0: number,
  y1: number,
  sill: number,
  head: number,
  slots: number,
  width: number,
) {
  const a = R * Math.cos(Math.PI / 8),
    side = 2 * R * Math.sin(Math.PI / 8)
  for (let k = 0; k < 8; k++)
    group(lx, 0, lz, k * 45, () => {
      const pier = 0.17
      const run = slots * width + (slots - 1) * pier,
        end = (side - run) / 2
      box(0, y0, -a + 0.15, side, sill - y0, 0.3, white)
      box(0, head, -a + 0.15, side, y1 - head, 0.3, white)
      box(0, y1, -a + 0.17, side + 0.08, 0.05, 0.42, coping)
      for (const s of [-1, 1])
        box(s * (side / 2 - end / 2), sill, -a + 0.15, end, head - sill, 0.3, white)
      for (let i = 0; i < slots; i++) {
        const x = -run / 2 + width / 2 + i * (width + pier)
        if (i) box(x - width / 2 - pier / 2, sill, -a + 0.15, pier, head - sill, 0.3, white)
        backedPane(x, sill, -a + 0.27, width, head - sill, 0.03, 0x54481d)
        // Ochre blinds hang behind the glass, a little unevenly drawn.
        box(x + width * 0.22, sill, -a + 0.245, width * 0.5, head - sill, 0.02, 0x8d7a35)
        box(x, sill - 0.02, -a + 0.1, width + 0.02, 0.03, 0.24, shade)
      }
    })
}

const urns: [number, number][][] = [
  // Tall krater, shell dish, broad tazza, footed bowl, low dish, square jardinière.
  [
    [0.2, 0],
    [0.2, 0.05],
    [0.09, 0.16],
    [0.1, 0.24],
    [0.27, 0.4],
    [0.33, 0.68],
    [0.32, 0.92],
    [0.44, 1],
    [0.47, 1.03],
    [0.47, 1.08],
    [0.4, 1.06],
    [0.28, 0.9],
  ],
  [
    [0.26, 0],
    [0.26, 0.34],
    [0.3, 0.36],
    [0.34, 0.5],
    [0.52, 0.62],
    [0.58, 0.64],
    [0.58, 0.7],
    [0.5, 0.68],
    [0.2, 0.58],
  ],
  [
    [0.17, 0],
    [0.17, 0.36],
    [0.22, 0.4],
    [0.3, 0.52],
    [0.62, 0.66],
    [0.68, 0.67],
    [0.68, 0.73],
    [0.6, 0.71],
    [0.2, 0.62],
  ],
  [
    [0.17, 0],
    [0.14, 0.24],
    [0.24, 0.33],
    [0.5, 0.42],
    [0.55, 0.43],
    [0.55, 0.49],
    [0.46, 0.47],
    [0.16, 0.38],
  ],
  [
    [0.24, 0],
    [0.24, 0.2],
    [0.3, 0.22],
    [0.5, 0.36],
    [0.54, 0.38],
    [0.54, 0.47],
    [0.46, 0.46],
    [0.2, 0.34],
  ],
  [
    [0.36, 0],
    [0.36, 0.2],
    [0.42, 0.22],
    [0.5, 0.27],
    [0.52, 0.3],
    [0.52, 0.46],
    [0.46, 0.46],
    [0.4, 0.34],
  ],
]
function urn(i: number) {
  const parts = [
    turned(urns[i], 28, (x, y) => (y > 0.9 * urns[i][urns[i].length - 3][1] ? 0xe9e2d0 : 0xddd4c0)),
  ]
  if (i === 1 || i === 2 || i === 3)
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2
      parts.push(slab(Math.sin(a) * 0.26, 0.03, Math.cos(a) * 0.26, 0.13, 0.28, 0.13, 0xe2d9c5))
    }
  if (i === 5)
    for (let k = 0; k < 12; k++) {
      const a = (k * Math.PI) / 6
      parts.push(slab(Math.sin(a) * 0.51, 0.3, Math.cos(a) * 0.51, 0.09, 0.14, 0.06, 0xece6d6))
    }
  return fuse(...parts)
}

// Fruit, leaves and two garland arms gathered into one plaster roundel.
function roundel() {
  const roll = dice(77),
    w = 3.7,
    h = 2.9
  const lumps = Array.from({ length: 90 }, () => {
    const a = roll() * Math.PI * 2,
      r = Math.sqrt(roll())
    return [Math.cos(a) * r * 1.42, -0.42 + Math.sin(a) * r * 0.88, 0.09 + 0.13 * roll(), roll()]
  })
  const arms: Field = blend(
    0.12,
    limb([-1.0, 1.1, 0], [-0.62, 0.15, 0], 0.16, 0.22),
    limb([-0.35, 1.25, 0], [-0.1, 0.35, 0], 0.13, 0.2),
    limb([0.55, 0.95, 0], [0.42, 0.05, 0], 0.2, 0.17),
    limb([1.15, 0.9, 0], [0.85, 0.2, 0], 0.17, 0.2),
    ball([0.18, 0.72, 0], 0.25, [0.8, 1.15, 1]),
    ball([-0.62, 1.12, 0], 0.17),
    ball([0.62, 1.12, 0], 0.17),
  )
  return sheet(
    76,
    60,
    (u, v) => {
      const x = (u - 0.5) * w,
        y = (v - 0.5) * h
      const lobe = 1.52 + 0.07 * Math.sin(5 * Math.atan2(y + 0.35, x))
      let d = 0.1 * ease(lobe, lobe - 0.16, Math.hypot(x, (y + 0.35) * 1.42))
      if (d > 0)
        for (const [a, b, r, t] of lumps) {
          const q = Math.hypot(x - a, y - b)
          if (q < r)
            d = Math.max(
              d,
              0.1 +
                Math.sqrt(r * r - q * q) * (0.75 + 0.25 * Math.sin(14 * t * Math.atan2(y - b, x - a))),
            )
        }
      const k = arms(x, y, 0)
      if (k < 0.02)
        d = Math.max(d, 0.1 + 1.05 * Math.sqrt(Math.max(0, Math.min(0.045, (0.02 - k) * 0.24))))
      return [x, y, d * 1.1 - 0.01]
    },
    (x, y, z) => (z < 0.02 ? white : z < 0.13 ? 0xe5ddcb : 0xf0eadc),
  )
}
function entrance() {
  const parts: T.BufferGeometry[] = []
  const z0 = 385.3,
    z1 = 396.3,
    mid = (z0 + z1) / 2
  // The relief block stands a little proud and oversails the doors on a curve.
  parts.push(
    slab(-17.8, 3.2, mid, 4, 3.4, z1 - z0, white),
    slab(-17.8, 6.6, mid, 4.1, 0.06, z1 - z0 + 0.1, coping),
  )
  parts.push(slab(-19.2, 0, mid, 3.4, 3.3, z1 - z0, 0xd7d1c2))
  const lip = 24
  for (let i = 0; i < lip; i++) {
    const t = (i + 0.5) / lip,
      out = 0.72 * Math.sqrt(1 - Math.pow(2 * t - 1, 4))
    parts.push(slab(E + out / 2, 3.12, z0 + t * (z1 - z0), out, 0.1, (z1 - z0) / lip + 0.01, white))
  }
  // Fluted jambs step in towards three pairs of ironwork doors.
  for (const s of [-1, 1]) {
    parts.push(slab(-16.7, 0, mid + s * 4.55, 1.85, 3.2, 1.9, white))
    for (let i = 0; i < 4; i++)
      parts.push(slab(-16.02 - i * 0.24, 0, mid + s * (3.62 - 0.15 * i), 0.24, 3.15, 0.3, white))
  }
  for (let i = 0; i < 6; i++) {
    const z = mid + (i - 2.5) * 1.07
    parts.push(slab(-17.3, 0, z, 0.09, 3.12, 1.05, 0x2e2621))
    parts.push(
      slab(-17.23, 2.42, z, 0.06, 0.5, 0.52, 0x65513d),
      slab(-17.2, 2.5, z, 0.05, 0.34, 0.36, 0x33291f),
    )
  }
  parts.push(slab(-15.9, 0, mid, 2.2, 0.12, 7, 0xcfc8b8))
  return fuse(...parts)
}
export function lyon() {
  relief('lyon-shell', shell, 0, 0, 0, 1, 1, 1, 0xffffff)
  relief('lyon-entrance', entrance, 0, 0, 0, 1, 1, 1, 0xffffff)
  // Pierced ironwork in the lower part of the six doors.
  for (let i = 0; i < 6; i++)
    for (let k = 0; k < 6; k++)
      for (let j = 0; j < 17; j++) {
        const odd = (j + k) % 2
        const z = 390.8 + (i - 2.5) * 1.07 - 0.36 + k * 0.144
        box(-17.24, 0.35 + j * 0.115, z, 0.05, 0.1, 0.06 + 0.035 * odd, odd ? 0x6d5943 : 0x4b3c2f)
      }
  relief('lyon-roundel', roundel, E + 0.2, 5.1, 387.6, 1, 1, 1, 0xffffff, 270)
  relief('lyon-roundel', roundel, E + 0.2, 5.1, 394, 1, 1, 1, 0xffffff, 270)
  // Broad tier mostly hidden by the parapet, then the two lit stages.
  stage(6.3, H - 0.2, 6.42, 5.52, 5.98, 9, 0.33)
  stage(4.5, 6.4, 8.58, 6.73, 8.09, 5, 0.41)
  stage(3, 8.6, 10.92, 8.96, 10.32, 3, 0.41)
  for (const [r, y] of [
    [6.2, 6.4],
    [4.42, 8.56],
    [2.93, 10.9],
  ])
    relief(
      'lyon-cap',
      () => painted(new T.CylinderGeometry(1, 1, 0.05, 8).rotateY(Math.PI / 8), 0xd5d0c3),
      lx,
      y,
      lz,
      r,
      1,
      r,
      0xffffff,
    )
  box(-23.4, H, 372, 2, 1.72, 2.4, white)
  box(-23.4, H + 1.72, 372, 2.12, 0.05, 2.5, coping)
  box(-22.9, H + 0.1, 370.78, 0.8, 1.2, 0.04, shade)
  // Glazed vault behind the entrance.
  const at = (u: number, v: number): V3 => [
    -17.4 - 11.4 * u,
    4.7 + 2.5 * Math.sin(Math.PI * v),
    402.4 - 4 * Math.cos(Math.PI * v),
  ]
  relief(
    'lyon-vault',
    () => {
      const g = sheet(12, 24, at, 0xaab9ba, true)
      g.name = 'glazed-lyon-vault'
      return g
    },
    0,
    0,
    0,
    1,
    1,
    1,
    0xffffff,
  )
  relief(
    'lyon-ribs',
    () => {
      const parts: T.BufferGeometry[] = []
      for (let i = 0; i <= 12; i++)
        parts.push(
          sheet(
            1,
            24,
            (u, v) => {
              const p = at(i / 12 + (u - 0.5) * 0.008, v)
              return [p[0], p[1] + 0.05, p[2]]
            },
            0xe8e2d3,
            true,
          ),
        )
      for (let j = 1; j < 12; j++) {
        const p = at(0, j / 12)
        parts.push(slab(-23.1, p[1] + 0.01, p[2], 11.4, 0.05, 0.05, 0xe8e2d3))
      }
      return fuse(...parts)
    },
    0,
    0,
    0,
    1,
    1,
    1,
    0xffffff,
  )
  // Urns on square plinths along the east wall and bracketed bowls at the corner.
  ;[382.6, 380.1, 377.7, 375.2, 372.5, 370.3].forEach((z, i) => {
    box(-15, 0, z, 0.66, [1.44, 1.3, 1.42, 1.35, 1.38, 1.42][i], 0.66, 0xe9e3d4)
    box(-15, [1.44, 1.3, 1.42, 1.35, 1.38, 1.42][i] - 0.05, z, 0.72, 0.06, 0.72, 0xf3eee2)
    relief(
      'lyon-urn' + i,
      () => urn(i),
      -15,
      [1.44, 1.3, 1.42, 1.35, 1.38, 1.42][i],
      z,
      1,
      1,
      1,
      0xffffff,
    )
  })
  for (const x of [-20.75, -24.2, -27.75]) {
    box(x, 0, N - 0.32, 0.5, 1.18, 0.5, 0xe9e3d4)
    relief('lyon-urn2', () => urn(2), x, 1.16, N - 0.45, 0.9, 0.75, 0.9, 0xffffff)
  }
  relief('lyon-urn2', () => urn(2), -17.42, 1.25, 365.86, 0.85, 0.8, 0.85, 0xffffff)
  box(-17.35, 0, 365.94, 0.42, 1.27, 0.42, 0xe9e3d4, 40)
  // Clipped cones and low planting along the front.
  for (const [x, z, h] of [
    [-13, 367, 3.1],
    [-13.2, 374.2, 2.7],
    [-13.2, 381.6, 2.7],
  ])
    planting('cone', x, 0, z, 1.25, h, 1.25)
  for (let z = 368; z < 384; z += 1.25)
    planting('mound', -14, 0, z, 1.2, 0.65, 1.3, [0xe8dfc8, 0xc65a4a])
}
