// Provisional volumes. Roubaix-Tourcoing and Nancy appear only at a distance, on
// A45492 from the north and across the avenue on A45514. Those two cameras give the
// brick hall, white terraces, slotted drum and ribbed half dome. Doors, planting
// and every face away from the avenue are invented.
import * as T from 'three'
import { backedPane, beam, box, relief } from '../kit.ts'
import { dice, frieze, fuse, painted, planting, sheet, slab, turned, type V3 } from '../southKit.ts'

const white = 0xeee9dc,
  rim = 0xd7d2c5,
  bricks = [0x75564a, 0x674a3f, 0x7e6152, 0x5c453b, 0x6e5146, 0x866a5a]

// Individually toned bricks as flush quads. A runs to B seen from outside.
function brickwork(
  a: [number, number],
  b: [number, number],
  y0: number,
  y1: number,
  seed: number,
  holes: [number, number, number, number][] = [],
) {
  const roll = dice(seed)
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    ux = (b[0] - a[0]) / l,
    uz = (b[1] - a[1]) / l,
    nx = -uz,
    nz = ux
  const rows = Math.round((y1 - y0) / 0.115),
    cols = Math.round(l / 0.4),
    p: number[] = [],
    n: number[] = [],
    c: number[] = [],
    index: number[] = [],
    tone = new T.Color()
  const quad = (s: number, e: number, y: number, Y: number, out: number, hex: number, light = 1) => {
    tone.setHex(hex)
    const f = p.length / 3
    for (const [t, h] of [
      [s, y],
      [e, y],
      [e, Y],
      [s, Y],
    ]) {
      p.push(a[0] + ux * t + nx * out, h, a[1] + uz * t + nz * out)
      n.push(nx, 0, nz)
      c.push(
        Math.min(255, tone.r * 255 * light),
        Math.min(255, tone.g * 255 * light),
        Math.min(255, tone.b * 255 * light),
        255,
      )
    }
    index.push(f, f + 1, f + 2, f, f + 2, f + 3)
  }
  // Mortar bed, left open behind windows.
  const cuts = [0, ...holes.flatMap((h) => [h[0], h[1]]), l].sort((m, k) => m - k)
  for (let i = 1; i < cuts.length; i++) {
    const h = holes.find((q) => cuts[i - 1] >= q[0] - 1e-6 && cuts[i] <= q[1] + 1e-6)
    if (!h) quad(cuts[i - 1], cuts[i], y0, y1, 0, 0x968b7b)
    else {
      if (h[2] > y0) quad(cuts[i - 1], cuts[i], y0, h[2], 0, 0x968b7b)
      quad(cuts[i - 1], cuts[i], h[3], y1, 0, 0x968b7b)
    }
  }
  for (let j = 0; j < rows; j++)
    for (let i = -1; i < cols; i++) {
      const s = Math.max(0, ((i + (j % 2) * 0.5) * l) / cols + 0.005),
        e = Math.min(l, ((i + 1 + (j % 2) * 0.5) * l) / cols - 0.005)
      const y = y0 + ((y1 - y0) * j) / rows
      if (e <= s || holes.some((h) => e > h[0] && s < h[1] && y > h[2] - 0.05 && y < h[3])) continue
      // Every sixth course sits forward and catches a line of light.
      quad(
        s,
        e,
        y + 0.005,
        y + (y1 - y0) / rows - 0.006,
        j % 6 === 5 ? 0.02 : 0.008,
        bricks[Math.floor(roll() * 6)],
        0.9 + 0.2 * roll(),
      )
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(n, 3))
  g.setAttribute('color', new T.BufferAttribute(Uint8Array.from(c), 4, true))
  g.setIndex(index)
  return painted(g)
}
function window(x: number, y: number, z: number, w: number, h: number, lights: number) {
  // West-facing opening with a white frame and deep glass.
  box(x - 0.02, y - 0.07, z, 0.3, 0.07, w + 0.16, rim)
  backedPane(x + 0.1, y, z, 0.03, h, w, 0x46565e)
  for (let i = 0; i <= lights; i++)
    box(x + 0.04, y, z - w / 2 + (w * i) / lights, 0.1, h, i % lights ? 0.05 : 0.08, white)
  box(x + 0.04, y + h * 0.7, z, 0.08, 0.04, w, white)
  box(x + 0.04, y + h - 0.04, z, 0.12, 0.06, w + 0.08, white)
}

export function roubaix() {
  relief(
    'roubaix-brick',
    () => {
      const parts: T.BufferGeometry[] = []
      const ring: [number, number][] = [
        [18.3, 340.4],
        [18.3, 343.2],
        [19.1, 344.4],
        [19.1, 353],
        [18.3, 354.2],
        [18.3, 357],
        [31.2, 357],
        [31.2, 340.4],
      ]
      for (let i = 0; i < ring.length; i++)
        if (i !== 6) parts.push(brickwork(ring[i], ring[(i + 1) % ring.length], 3.9, 7.1, 81 + i))
      parts.push(
        brickwork([15.7, 339.9], [15.7, 357.5], 0, 4.1, 91, [
          [6.8, 10.8, 0, 3.1],
          [1.5, 4.4, 1, 2.9],
          [13.2, 16.1, 1, 2.9],
        ]),
      )
      parts.push(
        brickwork([31, 339.9], [15.7, 339.9], 0, 4.1, 92, [
          [3, 6, 1, 2.9],
          [8, 11, 1, 2.9],
        ]),
        brickwork([15.7, 357.5], [31, 357.5], 0, 4.1, 93),
      )
      parts.push(
        slab(23.3, 0, 348.7, 14.7, 4.05, 17.2, 0x665247),
        slab(24.8, 3.9, 348.7, 11.2, 3.15, 16.4, 0x5c4a40),
      )
      parts.push(slab(23.3, 4.1, 348.7, 15.4, 0.11, 17.9, 0xb9ae9c))
      parts.push(
        slab(24.75, 7.1, 341.8, 13.3, 0.14, 3.7, 0x6e767a),
        slab(24.75, 7.1, 355.6, 13.3, 0.14, 3.7, 0x6e767a),
        slab(25.15, 7.1, 348.7, 12.4, 0.14, 11, 0x6e767a),
      )
      // Standing-seam hipped metal roof.
      const at = (k: number, u: number, v: number): V3 => {
        const q = 1 - v,
          a = (2 * u - 1) * q,
          s = k % 2 ? 8.5 : 6.3,
          d = k % 2 ? 6.3 : 8.5
        const [X, Z] = [
          [a * s, -q * d],
          [q * d, a * s],
          [-a * s, q * d],
          [-q * d, -a * s],
        ][k]
        return [24.75 + X, 7.22 + 1.85 * v, 348.7 + Z]
      }
      for (let k = 0; k < 4; k++) {
        parts.push(sheet(1, 1, (u, v) => at(k, 1 - u, v * 0.98), 0xb9c0bf))
        for (let i = 0; i <= 18; i++) {
          const u = i / 18,
            top = Math.min(0.97, 0.98 - 0)
          const a = at(k, u, 0),
            b = at(k, u, top)
          const v = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
            l = v.length()
          const g = new T.BoxGeometry(0.035, l, 0.06)
          g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize()))
          g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.03, (a[2] + b[2]) / 2)
          parts.push(painted(g, 0xd4d8d4))
        }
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
  for (const z of [342.85, 354.55]) window(15.72, 1, z, 2.9, 1.9, 5)
  // Recessed door in a stepped brick frame under a loom-shaped metal canopy.
  for (let i = 0; i < 4; i++)
    for (const s of [-1, 1])
      box(
        15.65 - i * 0.09,
        0,
        348.7 + s * (1.72 + i * 0.13),
        0.5,
        3.1 + i * 0.22,
        0.14,
        i % 2 ? 0x74513f : 0x97705c,
      )
  box(15.5, 3.1, 348.7, 0.9, 0.16, 4.1, 0x6e767a)
  backedPane(15.95, 0.1, 348.7, 0.04, 3, 3.3, 0x32414a)
  for (let i = -4; i <= 4; i++) box(15.9, 0.1, 348.7 + i * 0.41, 0.07, 3, i % 2 ? 0.035 : 0.06, 0xcaa96b)
  for (let i = -9; i <= 9; i++)
    beam(
      15.12,
      3.26,
      348.7 + i * 0.2,
      15.55,
      3.85 - 0.035 * Math.abs(i),
      348.7 + i * 0.17,
      0.02,
      0.02,
      0xcaa96b,
    )
  box(15.3, 0, 348.7, 1.4, 0.13, 4.4, 0xc9c1b0)
  for (const z of [342, 345.4, 352, 355.4]) planting('cone', 13.9, 0, z, 1.05, 2.3, 1.05)
  for (let z = 341.6; z < 356.4; z += 1.2)
    if (Math.abs(z - 348.7) > 2.4)
      planting('flowers', 14.5, 0, z, 1.1, 0.5, 1.25, [0xc8452c, 0xe8e2d6, 0xd9a83a])
}

export function nancy() {
  const x0 = 15.3,
    z0 = 366,
    z1 = 415.3,
    cx = 24.6,
    cz = 391.5
  // Low outer wall with grouped lights, then two set-back terraces.
  box(24.6, 0, (z0 + z1) / 2, 17, 5.3, z1 - z0 - 0.4, 0xcfc9bb)
  const groups = [368.9, 374.2, 379.5, 399.6, 404.9, 410.2]
  const edges = [z0, ...groups.flatMap((z) => [z - 1.75, z + 1.75])]
  for (let i = 0; i < edges.length; i += 2) {
    const a = edges[i],
      b = edges[i + 1] ?? z1
    if (a > 380 && a < 382) {
      box(x0 + 0.15, 0, (a + 385.4) / 2, 0.5, 5.4, 385.4 - a, white)
      box(x0 + 0.15, 0, (393.4 + b) / 2, 0.5, 5.4, b - 393.4, white)
    } else box(x0 + 0.15, 0, (a + b) / 2, 0.5, 5.4, b - a, white)
  }
  for (const z of groups) {
    box(x0 + 0.15, 0, z, 0.5, 1.4, 3.5, white)
    box(x0 + 0.15, 2.95, z, 0.5, 2.45, 3.5, white)
    for (let i = 0; i < 5; i++) {
      const q = z + (i - 2) * 0.68
      if (i) box(x0 + 0.12, 1.4, q - 0.34, 0.4, 1.55, 0.13, white)
      backedPane(x0 + 0.3, 1.4, q, 0.04, 1.55, 0.56, 0x4a5a61)
      box(x0 + 0.27, 2.45, q, 0.05, 0.03, 0.56, 0xb8b6aa)
      box(x0 + 0.27, 1.4, q, 0.05, 1.55, 0.03, 0xb8b6aa)
    }
    box(x0 - 0.13, 1.32, z, 0.14, 0.08, 3.6, rim)
    box(x0 - 0.12, 3.1, z, 0.08, 0.06, 3.5, rim)
  }
  // Fine horizontal mouldings carry the length of the front.
  for (const [y, d, h] of [
    [4.25, 0.05, 0.05],
    [4.6, 0.08, 0.06],
    [5.32, 0.16, 0.13],
  ])
    box(x0 - 0.1 - d / 2, y, (z0 + z1) / 2, d, h, z1 - z0, rim)
  box(25.2, 5.3, (z0 + z1) / 2, 15.6, 0.1, z1 - z0 - 0.6, rim)
  box(25, 5.3, cz - 1.5, 13, 1.3, 29, white)
  box(25, 6.6, cz - 1.5, 13.2, 0.08, 29.2, rim)
  box(cx, 6.6, cz, 10.9, 1.75, 10.9, white)
  box(cx, 8.35, cz, 11.05, 0.08, 11.05, rim)
  relief(
    'nancy-drum',
    () => {
      const parts = [
        turned(
          [
            [4.95, 0],
            [4.95, 0.72],
            [4.88, 0.72],
            [4.88, 1.32],
            [4.98, 1.32],
            [4.98, 1.5],
            [4.9, 1.5],
          ],
          72,
          white,
        ),
        sheet(
          72,
          10,
          (u, v) => {
            const a = u * Math.PI * 2,
              r = 4.92 * Math.cos((v * Math.PI) / 2)
            return [Math.sin(a) * r, 1.5 + 0.95 * Math.sin((v * Math.PI) / 2), Math.cos(a) * r]
          },
          0xe7e2d6,
        ),
      ]
      for (let i = 0; i < 60; i++) {
        const a = (i * Math.PI) / 30
        const slot = new T.BoxGeometry(0.26, 0.4, 0.06)
          .rotateY(a)
          .translate(Math.sin(a) * 4.87, 1.02, Math.cos(a) * 4.87)
        const pier = new T.BoxGeometry(0.13, 0.6, 0.16)
          .rotateY(a + Math.PI / 60)
          .translate(Math.sin(a + Math.PI / 60) * 4.92, 1.02, Math.cos(a + Math.PI / 60) * 4.92)
        parts.push(painted(slot, 0x535d5f), painted(pier, white))
      }
      return fuse(...parts)
    },
    cx,
    8.4,
    cz,
    1,
    1,
    1,
    0xffffff,
  )
  // Ribbed half dome over a glazed bow near the south end.
  const dome =
    (r: number, out: number): ((u: number, v: number) => V3) =>
    (u, v) => {
      const a = u * Math.PI * 2,
        t = (v * Math.PI) / 2
      return [
        Math.sin(a) * (r * Math.cos(t) + out),
        2.5 * Math.sin(t) + out,
        Math.cos(a) * (r * Math.cos(t) + out),
      ]
    }
  relief(
    'nancy-dome',
    () => {
      const g = sheet(48, 12, dome(3.15, 0), 0xd9dccf)
      g.name = 'glazed-nancy-dome'
      return g
    },
    21.2,
    5.75,
    410.2,
    1,
    1,
    1,
    0xffffff,
  )
  relief(
    'nancy-ribs',
    () => {
      const parts: T.BufferGeometry[] = [
        turned(
          [
            [3.3, -0.6],
            [3.3, 0],
            [3.4, 0],
            [3.4, 0.1],
            [3.1, 0.1],
          ],
          48,
          white,
        ),
      ]
      for (let i = 0; i < 24; i++)
        parts.push(
          sheet(
            1,
            12,
            (u, v) => dome(3.15, 0.05)((i + (u - 0.5) * (0.22 + v * 0.35)) / 24, v * 0.96),
            0xf0ecdf,
          ),
        )
      parts.push(
        turned(
          [
            [0.3, 2.45],
            [0.3, 2.62],
            [0, 2.7],
          ],
          16,
          white,
        ),
      )
      return fuse(...parts)
    },
    21.2,
    5.75,
    410.2,
    1,
    1,
    1,
    0xffffff,
  )
  // Entrance under a carved band.
  const mid = 389.4
  box(x0 + 0.1, 3.3, mid, 0.7, 2.9, 8, white)
  box(x0 + 0.1, 6.2, mid, 0.8, 0.1, 8.1, rim)
  relief(
    'nancy-frieze',
    () => {
      const f = frieze(6.6, 1.35, 8, 141)
      return sheet(
        150,
        34,
        (u, v) => {
          const x = (u - 0.5) * 6.6,
            y = v * 1.35
          return [x, y, 0.13 * f(x, y)]
        },
        (x, y, z) => (z < 0.02 ? 0xd9d1c0 : 0xf0eadc),
      )
    },
    x0 - 0.27,
    4.1,
    mid,
    1,
    1,
    1,
    0xffffff,
    90,
  )
  for (let i = 0; i < 5; i++) {
    const z = mid + (i - 2) * 1.88
    box(x0 + 0.02, 0, z, 0.56, 3.3, 0.46, white)
    for (let k = -1; k <= 1; k++) box(x0 - 0.28, 0.2, z + k * 0.14, 0.05, 2.9, 0.07, rim)
    if (i === 4) continue
    const q = z + 0.94
    backedPane(x0 + 0.42, 0.1, q, 0.04, 3.1, 1.4, 0x33434a)
    // Nancy ironwork, umbel stems rising through each leaf.
    for (const s of [-0.68, 0, 0.68]) box(x0 + 0.36, 0.1, q + s, 0.06, 3.1, 0.05, 0x35403c)
    for (const s of [-0.34, 0.34]) {
      beam(x0 + 0.34, 0.2, q + s, x0 + 0.34, 2.2, q + s * 0.9, 0.025, 0.025, 0x54604f)
      for (let k = -3; k <= 3; k++)
        beam(
          x0 + 0.34,
          2.1,
          q + s,
          x0 + 0.34,
          2.75 - 0.03 * k * k,
          q + s + k * 0.085,
          0.016,
          0.016,
          0x54604f,
        )
    }
  }
  box(x0 - 0.7, 0, mid, 1.5, 0.13, 8.2, 0xcfc8b8)
  for (const z of [370, 376.8, 397.4, 402.2, 408]) planting('cone', 13.6, 0, z, 1.1, 2.5, 1.1)
  for (let z = 367; z < 415; z += 1.25)
    if (Math.abs(z - mid) > 4.6) planting('mound', 14.2, 0, z, 1.15, 0.7, 1.3, [0xe8dfc8, 0xc65a4a])
}
