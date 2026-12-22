import * as T from 'three'
import { fuse, painted, slab, type V3 } from '../southKit.ts'
import { bar } from './seating.ts'

// A45506. A black roadster stood by its pedal on the kerb. It heads along +x.
export function bicycle() {
  const enamel = 0x23231f,
    steel = 0x77746c,
    tyre = 0x4a4640
  const wheel = 0.345,
    rear: V3 = [-0.55, wheel, 0],
    front: V3 = [0.57, wheel, 0]
  const crank: V3 = [-0.1, 0.28, 0],
    saddle: V3 = [-0.27, 0.79, 0],
    head: V3 = [0.36, 0.82, 0],
    fork: V3 = [0.4, 0.68, 0]
  const parts: T.BufferGeometry[] = []
  const arc = (c: V3, r: number, a: number, b: number, n: number, z = 0) =>
    Array.from({ length: n + 1 }, (_, i): V3 => {
      const t = a + ((b - a) * i) / n
      return [c[0] + r * Math.cos(t), c[1] + r * Math.sin(t), z]
    })
  for (const c of [rear, front]) {
    parts.push(painted(new T.TorusGeometry(wheel - 0.018, 0.018, 5, 26).translate(...c), tyre))
    parts.push(painted(new T.TorusGeometry(wheel - 0.044, 0.008, 4, 26).translate(...c), steel))
    parts.push(
      painted(new T.CylinderGeometry(0.02, 0.02, 0.09, 6).rotateX(Math.PI / 2).translate(...c), steel),
    )
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2,
        s = i % 2 ? 0.03 : -0.03
      parts.push(
        bar(
          [
            [c[0], c[1], s],
            [c[0] + 0.3 * Math.cos(a), c[1] + 0.3 * Math.sin(a), 0],
          ],
          0.0016,
          steel,
          0,
          3,
        ),
      )
    }
  }
  const tube = (r: number, ...p: V3[]) => parts.push(bar(p, r, enamel, 0, 6))
  tube(0.0145, saddle, [0.35, 0.8, 0])
  tube(0.0155, fork, crank)
  tube(0.0145, crank, saddle, [-0.285, 0.87, 0])
  tube(0.018, fork, head, [0.345, 0.9, 0])
  for (const s of [-0.05, 0.05]) {
    tube(0.009, [crank[0], crank[1], s * 0.6], [rear[0], rear[1], s])
    tube(0.008, [saddle[0], saddle[1] - 0.02, s * 0.4], [rear[0], rear[1], s])
    parts.push(
      bar(
        [
          [fork[0], fork[1], s * 0.7],
          [0.47, 0.5, s],
          [front[0], front[1], s],
        ],
        0.01,
        enamel,
        5,
      ),
    )
  }
  // Mudguards, chain and its wheel, saddle and the turned-back handlebar.
  parts.push(bar(arc(rear, wheel + 0.024, 0.35, 3.0, 12), 0.019, enamel, 0, 4))
  parts.push(bar(arc(front, wheel + 0.024, 0.75, 2.75, 9), 0.019, enamel, 0, 4))
  parts.push(
    painted(new T.TorusGeometry(0.09, 0.008, 4, 14).translate(crank[0], crank[1], 0.055), steel),
  )
  for (const y of [0.075, -0.075])
    parts.push(
      bar(
        [
          [crank[0], crank[1] + y, 0.055],
          [rear[0], rear[1] + y * 0.4, 0.055],
        ],
        0.005,
        tyre,
        0,
        4,
      ),
    )
  for (const s of [-1, 1]) {
    parts.push(
      bar(
        [
          [crank[0], crank[1], s * 0.06],
          [crank[0] + s * 0.04, crank[1] - s * 0.16, s * 0.09],
        ],
        0.008,
        steel,
        0,
        4,
      ),
      slab(crank[0] + s * 0.04, crank[1] - s * 0.16 - 0.01, s * 0.14, 0.09, 0.022, 0.08, tyre),
    )
  }
  parts.push(
    bar(
      [
        [0.18, 0.95, -0.25],
        [0.3, 0.96, -0.24],
        [0.39, 0.95, -0.13],
        [0.36, 0.93, 0],
        [0.39, 0.95, 0.13],
        [0.3, 0.96, 0.24],
        [0.18, 0.95, 0.25],
      ],
      0.011,
      steel,
      16,
    ),
    painted(
      new T.SphereGeometry(1, 8, 5).scale(0.14, 0.032, 0.085).translate(-0.31, 0.905, 0),
      0x54402e,
    ),
    painted(new T.SphereGeometry(0.05, 7, 5).translate(0.46, 0.83, 0), steel),
  )
  // Leaned until the near pedal meets the kerb.
  return fuse(...parts).rotateX(-0.13)
}

// A46181X. A cast-iron street fountain with a domed head, on a stone block,
// before an upright white slab. The spout faces +z.
export function fountain() {
  const iron = 0x4d524a
  const body = new T.LatheGeometry(
    [
      [0.275, 0.15],
      [0.27, 0.2],
      [0.205, 0.27],
      [0.185, 0.36],
      [0.18, 0.72],
      [0.19, 0.76],
      [0.178, 0.8],
      [0.155, 0.88],
      [0.1, 0.945],
      [0.035, 0.97],
      [0.03, 1.0],
      [0.001, 1.015],
    ].map(([x, y]) => new T.Vector2(x, y)),
    16,
  )
  const parts = [
    painted(body, iron),
    slab(0, 0, 0.08, 0.56, 0.15, 0.7, 0xcfc7b4),
    slab(0, 0, -0.36, 0.72, 1.12, 0.13, 0xe3ded1),
    slab(0, 0, -0.285, 0.62, 1.09, 0.02, 0x7e7d72),
    painted(new T.SphereGeometry(0.085, 10, 6).scale(1, 1.15, 0.6).translate(0, 0.77, 0.165), 0x5b5f55),
    bar(
      [
        [0, 0.71, 0.17],
        [0, 0.71, 0.25],
        [0, 0.66, 0.275],
      ],
      0.017,
      0x8c8260,
      5,
      6,
    ),
    painted(new T.SphereGeometry(0.028, 8, 5).translate(0.2, 0.55, 0), 0xb5a97e),
    // Grating that takes the waste water.
    slab(0, 0.15, 0.32, 0.36, 0.012, 0.18, 0x3b3d38),
  ]
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2
    parts.push(slab(Math.sin(a) * 0.184, 0.3, Math.cos(a) * 0.184, 0.018, 0.42, 0.018, 0x5b5f55))
  }
  return fuse(...parts)
}

// A45415. The plank first-aid chest by the patio fence. A white cross on a
// red card, and two battens.
export function chest() {
  const planks = [0x6b645b, 0x5f5850, 0x746c61, 0x665f56]
  const w = 0.62,
    h = 1.12,
    d = 0.46
  const parts = [slab(0, 0.03, -0.01, w - 0.02, h - 0.04, d - 0.03, 0x47423b)]
  for (let i = 0; i < 4; i++)
    parts.push(slab(((i - 1.5) * w) / 4, 0, d / 2 - 0.01, w / 4 - 0.006, h, 0.022, planks[i]))
  for (const y of [0.13, h - 0.2]) parts.push(slab(0, y, d / 2 + 0.013, w, 0.085, 0.024, 0x6d665c))
  parts.push(slab(0, h, 0, w + 0.05, 0.028, d + 0.06, 0x5a544c))
  const z = d / 2 + 0.005
  parts.push(
    slab(-0.18, 0.58, z, 0.17, 0.24, 0.006, 0xb5ad9c),
    slab(-0.18, 0.592, z + 0.002, 0.15, 0.216, 0.006, 0x7d3a35),
    slab(-0.18, 0.685, z + 0.004, 0.11, 0.034, 0.006, 0xc4bcac),
    slab(-0.18, 0.632, z + 0.0045, 0.034, 0.14, 0.006, 0xc4bcac),
  )
  // Worn stencilled letters, too rubbed in the plate to read.
  const stroke = (x: number, y: number, w: number, h: number) =>
    parts.push(painted(new T.PlaneGeometry(w, h).translate(x, y + h / 2, z + 0.003), 0x35312c))
  for (const [x, y, n] of [
    [0.02, 0.3, 5],
    [0.05, 0.62, 4],
    [0.17, 0.5, 3],
  ])
    for (let k = 0; k < n; k++) {
      stroke(x, y + k * 0.052, 0.05, 0.01)
      stroke(x - 0.02 + 0.04 * (k % 2), y + k * 0.052, 0.01, 0.036)
    }
  return fuse(...parts)
}
