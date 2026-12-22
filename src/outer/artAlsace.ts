import { Vector3 } from 'three'
import { Form, type XYZ } from '../cours/form.ts'
import { grow } from '../bedding.ts'
import { roman } from '../signs/roman.ts'
import { solid } from '../signs/solid.ts'
import { shrub } from './shrub.ts'
import { ellipse, rect, reveal, rim, strokes, wall, type P } from './alsace.ts'
import { galleryStairs, gallerySteps as steps } from './plan.ts'

// L'Art en Alsace, plot 118 of the scene: a gallery of blue roughcast on piers, with a
// passage under it to the footbridge. Solved from one plate, A45702S, which A45703S
// repeats. Metres in the building's own frame: x runs south along the front, z comes
// out of it, y is up. The depth, the inner walls and the sides rest on the plan of the
// report, the roof and its tower on the air photographs. See research/atlas/alsace.md.
const blue = 0xa8adb0
const pale = 0xdcdad0
const white = 0xecebe3
const stone = 0xcdcbc1
const roofing = 0x8a8c8b
const gilt = 0xc4b182
const dark = 0x2d3138

const half = galleryStairs.half,
  inner = galleryStairs.inner,
  back = -15.9,
  loggia = galleryStairs.back
const floor = galleryStairs.floor
const soffit = 7.39
const slab = 2.72
const sill = 4.3,
  head = 6.76
// The round of the bay: a circle through the two middle columns.
const bay = { half: 2.33, reach: 0.89, radius: 3.48 }
const bayAngle = Math.asin(bay.half / bay.radius)

// Window of five rows and three lights in a broad plaster frame. Frame at x, facing +z.
function sash(f: Form, x: number, z: number, w = 0.68) {
  const [l, r] = [x - w / 2, x + w / 2]
  f.use('plaster', pale)
  const [a, b] = [rect(l - 0.13, sill - 0.12, r + 0.13, head + 0.13), rect(l, sill, r, head)]
  rim(f, a, b, z + 0.035, 0.035)
  reveal(f, b, b, z + 0.035, z - 0.2)
  f.box(x, sill - 0.012, z - 0.02, w, 0.02, 0.13, 0.004)
  f.use('wood', white)
  const y0 = sill,
    h = head - sill
  for (const s of [-1, 1]) f.box(x + s * (w / 2 - 0.025), y0, z - 0.1, 0.05, h, 0.06)
  for (const y of [y0, head - 0.05]) f.box(x, y, z - 0.1, w, 0.05, 0.06)
  for (const s of [-1, 1]) f.box(x + (s * w) / 6, y0, z - 0.1, 0.022, h, 0.04)
  for (let i = 1; i < 5; i++) f.box(x, y0 + (h * i) / 5 - 0.011, z - 0.1, w, 0.022, 0.04)
  // A small opening light, as in the middle of each window.
  for (const row of [1, 3]) {
    const [a, b] = [y0 + (h * row) / 5, y0 + (h * (row + 1)) / 5]
    for (const y of [a, b - 0.03]) f.box(x, y, z - 0.083, w / 3, 0.03, 0.05)
    for (const s of [-1, 1]) f.box(x + s * (w / 6 - 0.015), a, z - 0.083, 0.03, b - a, 0.05)
  }
  f.use('pane', 0x9aa6b0)
  f.quad([l, y0, z - 0.11], [r, y0, z - 0.11], [r, head, z - 0.11], [l, head, z - 0.11])
  // Light curtains hang behind some of the panes. The room is dark beyond.
  f.use('plaster', 0x5f5d58)
  for (const s of [1])
    for (let i = 0; i < 4; i++) {
      const u = (k: number) => x + s * (w / 2 - k * 0.04),
        d = (k: number) => z - 0.22 - 0.02 * (k % 2)
      const [p, q] = s > 0 ? [i + 1, i] : [i, i + 1]
      f.quad([u(p), y0, d(p)], [u(q), y0, d(q)], [u(q), head, d(q)], [u(p), head, d(p)])
    }
  f.use('wood', 0x2b2925)
  f.quad(
    [l - 0.3, y0 - 0.3, z - 0.9],
    [r + 0.3, y0 - 0.3, z - 0.9],
    [r + 0.3, head + 0.3, z - 0.9],
    [l - 0.3, head + 0.3, z - 0.9],
  )
}
const opening = (x: number, w = 0.68): P[] => rect(x - w / 2, sill, x + w / 2, head)

// Column of eight sides on a square block. A ring of leaves, then a fluted cup.
function column(f: Form, x: number, z: number, w = 0.36) {
  f.use('plaster', stone, 1.02)
  f.box(x, 0, z, w + 0.12, 0.24, w + 0.12, 0.015)
  const eight = (r: number, cut: number): P[] => [
    [r, cut],
    [cut, r],
    [-cut, r],
    [-r, cut],
    [-r, -cut],
    [-cut, -r],
    [cut, -r],
    [r, -cut],
  ]
  const prism = (y0: number, y1: number, r0: number, r1: number, c0 = 0.62, c1 = c0) => {
    const [a, b] = [eight(r0, r0 * c0), eight(r1, r1 * c1)]
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8
      f.quad(
        [x + a[j][0], y0, z + a[j][1]],
        [x + a[i][0], y0, z + a[i][1]],
        [x + b[i][0], y1, z + b[i][1]],
        [x + b[j][0], y1, z + b[j][1]],
      )
    }
  }
  const r = w / 2,
    neck = 6.36
  prism(0.24, 0.3, r + 0.02, r)
  prism(0.3, neck, r, r - 0.01)
  f.lathe(
    x,
    z,
    [
      [neck, r - 0.02],
      [neck, r + 0.035],
      [neck + 0.03, r + 0.06],
      [neck + 0.06, r + 0.035],
      [neck + 0.06, r - 0.02],
    ],
    20,
  )
  // Eight broad leaves stand on the ring.
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + 0.39
    f.at(
      x + (r + 0.004) * Math.sin(a),
      neck + 0.06,
      z + (r + 0.004) * Math.cos(a),
      (-a * 180) / Math.PI,
      () => {
        const heart: P[] = [
          [0, 0],
          [0.068, 0.079],
          [0.081, 0.149],
          [0.054, 0.196],
          [0.018, 0.185],
          [0, 0.158],
          [-0.018, 0.185],
          [-0.054, 0.196],
          [-0.081, 0.149],
          [-0.068, 0.079],
        ]
        wall(f, heart, 0.045, 0.07)
      },
    )
  }
  // The cup swells in ten soft flutes to a thin square plate.
  f.lathe(
    x,
    z,
    [
      [neck + 0.06, r - 0.03],
      [neck + 0.3, r - 0.015],
      [neck + 0.55, r + 0.005],
      [neck + 0.75, r + 0.025],
      [neck + 0.86, r + 0.045],
      [neck + 0.9, r + 0.045],
      [neck + 0.9, 0],
    ],
    40,
    0.045,
    10,
  )
  f.box(x, neck + 0.9, z, w + 0.1, soffit - neck - 0.9, w + 0.1, 0.012)
}

// The outline of the eaves, seen from above, shifted outwards by `d`. The front swells
// round the bay, and so do both sides (A-144_0024).
function eaves(d: number, n = 18): P[] {
  const line: P[] = []
  const [w, front, rear] = [half + d, d, back - d]
  const bulge = (R: number, reach: number): P[] => {
    // Circle about the bay, met by the straight edge.
    const r = R + d,
      a = Math.acos(Math.min(1, (R - reach + d) / r))
    return Array.from({ length: n + 1 }, (_, i): P => {
      const t = -a + (2 * a * i) / n
      return [r * Math.sin(t), r * Math.cos(t) - (R - reach)]
    })
  }
  const swell = bulge(bay.radius, bay.reach)
  const mid = -8.2
  line.push([-w, front])
  for (const [u, v] of swell) line.push([u, v])
  line.push([w, front])
  for (const [u, v] of swell) line.push([half + v, mid - u])
  line.push([w, rear], [-w, rear])
  for (const [u, v] of swell) line.push([-half - v, mid + u])
  return line
}
function roof(f: Form) {
  // Flat top, then the rims as bands between two outlines.
  const band = (a: P[], ya: number, b: P[], yb: number) => {
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length
      f.quad(
        [a[i][0], ya, a[i][1]],
        [a[j][0], ya, a[j][1]],
        [b[j][0], yb, b[j][1]],
        [b[i][0], yb, b[i][1]],
      )
    }
  }
  const lip = eaves(0.9),
    under = eaves(0.86),
    cove = eaves(0.55),
    root = eaves(0.02)
  f.use('plaster', 0xbcbbb3)
  band(root, soffit, cove, soffit + 0.05)
  band(cove, soffit + 0.05, under, soffit + 0.17)
  f.paint(pale)
  band(under, soffit + 0.17, lip, soffit + 0.19)
  band(lip, soffit + 0.19, lip, soffit + 0.31)
  // Rolled felt over the edge, a low step, and the field.
  f.use('zinc', roofing, 0.75)
  const [r1, r2] = [eaves(0.93), eaves(0.84)]
  band(lip, soffit + 0.31, r1, soffit + 0.33)
  band(r1, soffit + 0.33, r1, soffit + 0.4)
  band(r1, soffit + 0.4, r2, soffit + 0.44)
  f.use('plaster', roofing)
  const [s0, s1, s2] = [eaves(0.45), eaves(0.4), eaves(0.1)]
  band(r2, soffit + 0.44, s0, soffit + 0.62)
  band(s0, soffit + 0.62, s1, soffit + 0.86)
  band(s1, soffit + 0.86, s2, soffit + 0.9)
  const flat = (line: P[], y: number, up: boolean) =>
    f.at(
      0,
      y,
      0,
      0,
      () =>
        f.slab(
          line.map(([x, z]) => [x, up ? -z : z]),
          0,
          0,
        ),
      up ? -Math.PI / 2 : Math.PI / 2,
    )
  flat(s2, soffit + 0.9, true)
  // The gravel throws warm light on it, which the plate does not show.
  f.use('plaster', 0xa4a8aa, 0.94)
  flat(root, soffit, false)
}

// Curved wall of the bay, y0 to y1, cut for three windows.
function bow(f: Form, side = false) {
  const { radius: R, reach } = bay,
    c = reach - R
  const at = (t: number, y: number, h = 0): XYZ => [(R + h) * Math.sin(t), y, c + (R + h) * Math.cos(t)]
  const strip = (t0: number, t1: number, y0: number, y1: number, h = 0) => {
    const n = Math.max(1, Math.ceil((t1 - t0) / 0.045))
    for (let i = 0; i < n; i++) {
      const [a, b] = [t0 + ((t1 - t0) * i) / n, t0 + ((t1 - t0) * (i + 1)) / n]
      f.quad(at(a, y0, h), at(b, y0, h), at(b, y1, h), at(a, y1, h))
    }
  }
  const w = 0.34 / R
  const mids = [-0.383, 0, 0.383]
  f.use('roughcast', blue)
  let from = -bayAngle
  for (const m of mids) {
    strip(from, m - w, slab + 0.08, soffit)
    strip(m - w, m + w, slab + 0.08, sill)
    strip(m - w, m + w, head, soffit)
    from = m + w
  }
  strip(from, bayAngle, slab + 0.08, soffit)
  for (const m of mids)
    f.at((R - 0.012) * Math.sin(m), 0, c + (R - 0.012) * Math.cos(m), (-m * 180) / Math.PI, () =>
      sash(f, 0, 0),
    )
  // White band along the foot, and the soffit behind it.
  f.use('plaster', white)
  strip(-bayAngle, bayAngle, slab - 0.02, slab + 0.09, 0.025)
  const n = 24
  for (let i = 0; i < n; i++) {
    const [a, b] = [-bayAngle + (2 * bayAngle * i) / n, -bayAngle + (2 * bayAngle * (i + 1)) / n]
    const [p, q] = [at(a, slab + 0.09, 0.025), at(b, slab + 0.09, 0.025)]
    f.quad(p, q, at(b, slab + 0.09), at(a, slab + 0.09))
    f.quad(
      [p[0], slab - 0.02, -0.1],
      [q[0], slab - 0.02, -0.1],
      [q[0], slab - 0.02, q[2]],
      [p[0], slab - 0.02, p[2]],
    )
  }
  for (const t of [-bayAngle + 0.062, bayAngle - 0.062]) strip(t - 0.014, t + 0.014, slab, soffit, 0.018)
  if (side) return
  // Gilt capitals with feet, one by one round the curve. L, A and A are taller.
  const text: [string, number, number][] = [
    ['L', 0.17, 0.3],
    ["'", 0.05, 0.3],
    ['A', 0.26, 0.3],
    ['R', 0.21, 0.3],
    ['T', 0.22, 0.3],
    [' ', 0.09, 0],
    ['E', 0.12, 0.2],
    ['N', 0.16, 0.2],
    [' ', 0.11, 0],
    ['A', 0.21, 0.27],
    ['L', 0.15, 0.27],
    ['S', 0.14, 0.27],
    ['A', 0.21, 0.27],
    ['C', 0.18, 0.27],
    ['E', 0.15, 0.27],
  ]
  const gap = 0.062
  const total = text.reduce((n, [, w]) => n + w + gap, -gap)
  let u = -total / 2
  for (const [ch, w, h] of text) {
    const t = (u + w / 2) / R
    u += w + gap
    if (ch === ' ') continue
    f.at(R * Math.sin(t), 0, c + R * Math.cos(t), (-t * 180) / Math.PI, () => {
      f.use('metal', gilt)
      if (ch === "'") f.box(0, 3.72, 0.03, 0.028, 0.08, 0.03)
      else {
        const g = solid(
          roman(ch, -w / 2, w / 2, 3.5, 3.5 + h, { broad: 0.045 * (h / 0.3), thin: 0.02, foot: 0.018 }),
          0.012,
          0.045,
        )
        const p = g.attributes.position,
          index = g.index!
        const v = (i: number): XYZ => [
          p.getX(index.getX(i)),
          p.getY(index.getX(i)),
          p.getZ(index.getX(i)),
        ]
        for (let i = 0; i < index.count; i += 3) f.tri(v(i), v(i + 1), v(i + 2))
      }
    })
  }
}

// The stair at one end, drawn for the north side. `s` mirrors it.
function stair(f: Form, s: number) {
  const { rise, fan, curved, turnX } = galleryStairs
  const box = (x0: number, x1: number, y: number, h: number, z0: number, z1: number, a = 0) =>
    f.box((s * (x0 + x1)) / 2, y, (z0 + z1) / 2, Math.abs(x1 - x0), h, Math.abs(z1 - z0), a)
  // Curved steps, the widest at the foot. The first runs round the outer newel, the
  // others end behind it. Two straight ones follow between the columns.
  const outline = (k: number, d = 0): P[] => {
    const { x, z, left } = steps(k)
    const line = Array.from({ length: 25 }, (_, i): P => {
      const a = (i * Math.PI) / 48
      return [turnX + (x + d) * Math.cos(a), (z + d) * Math.sin(a)]
    })
    const end: P[] = Array.from({ length: 9 }, (_, i): P => {
      const a = Math.PI / 2 + (i * Math.PI) / 16
      return k
        ? [turnX - ((turnX - left) * (i + 1)) / 9, z + d]
        : [turnX - 0.35 + (0.65 + d) * Math.cos(a), z - 0.7 + (0.7 + d) * Math.sin(a)]
    })
    return [...line, ...end]
  }
  const put = ([x, z]: P, y: number): XYZ => [-s * x, y, z]
  const flip = (a: XYZ, b: XYZ, c: XYZ, d: XYZ) => (s < 0 ? f.quad(b, a, d, c) : f.quad(a, b, c, d))
  for (let k = 0; k < curved; k++) {
    const y = rise * (k + 1)
    const [nose, riser] = [outline(k), outline(k, -0.03)]
    const deep: P[] = k + 1 < curved ? outline(k + 1, -0.06) : nose.map(([x]): P => [x, -0.2])
    for (let i = 0; i < nose.length - 1; i++) {
      f.use('stone', stone, 0.86)
      flip(
        put(riser[i], y - rise),
        put(riser[i + 1], y - rise),
        put(riser[i + 1], y - 0.05),
        put(riser[i], y - 0.05),
      )
      f.paint(stone, 0.8)
      flip(
        put(riser[i], y - 0.05),
        put(riser[i + 1], y - 0.05),
        put(nose[i + 1], y - 0.045),
        put(nose[i], y - 0.045),
      )
      f.paint(stone, 1.06)
      flip(
        put(nose[i], y - 0.045),
        put(nose[i + 1], y - 0.045),
        put(nose[i + 1], y - 0.008),
        put(nose[i], y - 0.008),
      )
      flip(put(nose[i], y - 0.008), put(nose[i + 1], y - 0.008), put(deep[i + 1], y), put(deep[i], y))
    }
  }
  for (let k = curved; k < fan; k++) {
    const z = steps(k).z
    f.use('stone', stone, 0.88)
    box(-half, -8.6, 0, rise * (k + 1) - 0.05, z - 0.03, loggia)
    f.paint(stone, 1.05)
    box(-half, -8.6, rise * (k + 1) - 0.05, 0.05, z, loggia, 0.01)
  }
  // From the landing the straight flight goes up behind the parapet.
  const level = rise * fan
  for (let j = 1; j <= 9; j++) {
    const x = -8.6 + 0.3 * (j - 1),
      y = level + rise * j
    f.paint(stone, f.vary(0.04))
    box(x - 0.025, x + 0.34, y - 0.05, 0.05, loggia, -0.1, 0.01)
    f.paint(stone, 0.86)
    box(x, x + 0.3, y - rise, rise - 0.05, loggia, -0.1)
  }
  box(-5.9, -inner, floor - 0.12, 0.12, loggia, 0)
  // Parapet of roughcast between pale mouldings, rising to the door.
  const side = (line: P[]) => line.map(([x, y]): P => [-s * x, y])
  const top: P[] = [
    [-8.62, 2.6],
    [-5.99, 3.78],
    [-4.7, 3.82],
  ]
  f.use('roughcast', blue)
  wall(
    f,
    side([
      [-8.62, 0],
      [-4.7, 0],
      [-4.7, 3.82],
      [-5.99, 3.78],
      [-8.62, 2.6],
    ]),
    0,
    0.14,
  )
  const strip = (a: P, b: P, z: number, w: number, d: number) =>
    f.bar([-s * a[0], a[1], z], [-s * b[0], b[1], z], d, w)
  f.use('plaster', pale)
  for (let i = 1; i < 3; i++) {
    strip(top[i - 1], top[i], -0.06, 0.09, 0.24)
    strip([top[i - 1][0], top[i - 1][1] - 0.1], [top[i][0], top[i][1] - 0.1], 0.004, 0.11, 0.05)
  }
  strip([-8.5, 1.63], [-5.45, 0.34], 0.006, 0.1, 0.04)
  const newel = (x: number, y0: number, y1: number, z = -0.02) => {
    f.use('plaster', pale)
    box(x - 0.11, x + 0.11, y0, y1 - y0, z - 0.12, z + 0.12, 0.012)
    box(x - 0.15, x + 0.15, y1 - 0.02, 0.05, z - 0.16, z + 0.16, 0.012)
    box(x - 0.13, x + 0.13, y1 + 0.03, 0.05, z - 0.14, z + 0.14, 0.02)
  }
  newel(-8.62, 0, 2.62)
  newel(-9.93, 0.1, 1.36, 1.06)
  // The low outer parapet comes forward from the corner column to that newel.
  const [near, far]: [XYZ, XYZ] = [
    [-9.93, 1.3, 1.0],
    [-10.3, 2.06, 0.12],
  ]
  const lean = (Math.atan2(far[0] - near[0], near[2] - far[2]) * 180) / Math.PI
  const long = Math.hypot(far[0] - near[0], far[2] - near[2])
  f.at(-s * near[0], 0, near[2], -s * lean, () => {
    f.at(0, 0, 0, 90, () => {
      // Along x the wall now runs back from the newel.
      const face: P[] = [
        [0, 0],
        [-long, 0],
        [-long, far[1]],
        [0, near[1]],
      ]
      f.use('roughcast', blue)
      wall(f, face, 0.07, 0.14)
      f.use('plaster', pale)
      f.bar([0, near[1] + 0.05, 0], [-long, far[1] + 0.05, 0], 0.24, 0.09)
      f.bar([0, near[1] - 0.05, 0], [-long, far[1] - 0.05, 0], 0.18, 0.1)
    })
  })
  // Outer parapet from column to column, level with the landing's rail.
  f.use('roughcast', blue)
  box(-half - 0.04, -half + 0.1, 0, 2.55, loggia, 0)
  f.use('plaster', pale)
  box(-half - 0.1, -half + 0.16, 2.55, 0.09, loggia, 0, 0.012)

  // Wall of the loggia with its three windows, and the inner wall with the door.
  f.use('roughcast', blue)
  const mids = [-9.2, -7.53, -5.84]
  wall(
    f,
    side([
      [-half, 0],
      [-inner, 0],
      [-inner, soffit],
      [-half, soffit],
    ]),
    loggia,
    0.3,
    mids.map((x) => opening(-s * x)),
  )
  for (const x of mids) sash(f, -s * x, loggia)
  f.use('plaster', pale)
  strip([-9.1, 1.62], [-5.95, 3.12], loggia + 0.01, 0.16, 0.05)
  strip([-half, 1.6], [-9.1, 1.6], loggia + 0.01, 0.16, 0.05)
  strip([-5.95, 3.1], [-inner, 3.1], loggia + 0.01, 0.16, 0.05)
  f.at(-s * inner, 0, 0, 90 * s, () => {
    // Facing out of the passage block: x runs along z here.
    const q = (z: number) => s * z
    const door = rect(Math.min(q(-2.18), q(-1.12)), floor, Math.max(q(-2.18), q(-1.12)), 5.12)
    const [a, b] = [Math.min(q(loggia), 0), Math.max(q(loggia), 0)]
    f.use('roughcast', blue)
    wall(f, rect(a, floor - 0.1, door[0][0], soffit), 0.02, 0.24)
    wall(f, rect(door[1][0], floor - 0.1, b, soffit), 0.02, 0.24)
    wall(f, rect(door[0][0], 5.12, door[1][0], soffit), 0.02, 0.24)
    f.use('plaster', pale)
    const m = (door[0][0] + door[1][0]) / 2
    rim(f, rect(door[0][0] - 0.13, floor, door[1][0] + 0.13, 5.25), door, 0.05, 0.06)
    // One leaf stands ajar (A45702S).
    const leaf = (x: number) => {
      f.use('wood', 0x59616b)
      f.box(x, floor, 0, 0.52, 2.17, 0.045)
      // Two sunk panels in each leaf.
      for (const [y, h] of [
        [0.16, 0.72],
        [1.02, 1.0],
      ])
        rim(
          f,
          rect(x - 0.17, floor + y, x + 0.17, floor + y + h),
          rect(x - 0.145, floor + y + 0.025, x + 0.145, floor + y + h - 0.025),
          0.034,
          0.012,
        )
    }
    f.at(m, 0, -0.07, 0, () => leaf(-0.265))
    f.at(m + 0.53, 0, -0.05, -16, () => leaf(-0.262))
    f.use('metal', 0xc9c3a8)
    for (const e of [-1, 1])
      f.ball(m + e * 0.05, floor + 1.0, e > 0 ? 0.12 : -0.02, 0.025, 0, [0xc9c3a8])
    f.use('wood', 0x1f1f20)
    f.quad([m - 0.6, floor, -0.5], [m + 0.6, floor, -0.5], [m + 0.6, 5.2, -0.5], [m - 0.6, 5.2, -0.5])
    medallion(f, m, 6.12)
  })
}
// Octagon with a seated woman in it above each door. The picture is the one of A45702S,
// drawn flat by tools/britain_cloth.py and kept as soft as the plate has it.
function medallion(f: Form, x: number, y: number) {
  const eight = (rx: number, ry: number): P[] =>
    ellipse(x, y, rx, ry, 16)
      .filter((_, i) => i % 2 === 1)
      .map(([a, b]): P => [a, b])
  f.use('stone', 0x6b5a5c)
  rim(f, eight(0.56, 0.72), eight(0.52, 0.68), 0.05, 0.03)
  f.use('cloth', 0xffffff)
  const line = eight(0.53, 0.69)
  const uv = ([a, b]: P) => [
    (3.006 + 0.988 * ((a - x) / 1.06 + 0.5)) / 4,
    (0.003 + 0.994 * ((b - y) / 1.38 + 0.5)) / 2,
  ]
  const point = ([a, b]: P): XYZ => [a, b, 0.028]
  const up = new Vector3(0, 0, 1)
  for (let i = 2; i < line.length; i++) {
    const three = [line[0], line[i - 1], line[i]]
    f.tri(point(three[0]), point(three[1]), point(three[2]), [up, up, up], three.flatMap(uv))
  }
}

// Row of small dark triangles, the stencil that frames the shop fronts under the gallery.
function stencil(f: Form, a: P, b: P, z: number, w = 0.13) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    [ux, uy] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
  f.use('plaster', white, 0.72)
  const [nx, ny] = [-uy, ux]
  const at = (t: number, h: number, d: number): XYZ => [
    a[0] + ux * t + nx * h,
    a[1] + uy * t + ny * h,
    z + d,
  ]
  f.quad(at(0, -w / 2, 0), at(l, -w / 2, 0), at(l, w / 2, 0), at(0, w / 2, 0))
  f.use('plaster', dark)
  const n = Math.round(l / 0.075),
    p = l / n
  for (let i = 0; i < n; i++) {
    const t = i * p + 0.008
    f.tri(at(t, -w * 0.28, 0.003), at(t + p - 0.016, -w * 0.28, 0.003), at(t + p / 2, w * 0.24, 0.003))
  }
}

// Under the gallery: piers, the stencilled posts and the shop fronts of the two halves.
function passage(f: Form) {
  // The bake of the sky does not reach this far west, so the paint carries the shade.
  const shade = 0x6d6c68
  f.use('stone', 0x8d887b)
  f.box(0, 0, back / 2, 2 * inner, 0.03, -back + 0.2)
  f.use('plaster', 0x5f6468)
  f.box(0, slab, back / 2 - 0.05, 2 * inner, 0.06, -back - 0.1)
  for (const s of [-1, 1]) {
    f.use('plaster', stone)
    f.box(s * 2.5, 0, -0.68, 0.47, 0.22, 0.47, 0.014)
    f.box(s * 2.5, 0.2, -0.68, 0.35, slab - 0.16, 0.35, 0.02)
  }
  for (const z of [-1.3, -3.2, -7, -11.5]) {
    f.use('plaster', stone)
    f.box(-1.1, 0, z, 0.3, 0.2, 0.3, 0.014)
    f.box(-1.1, 0.2, z, 0.18, slab - 0.16, 0.18, 0.008)
    for (const b of [0, 90, 180, 270])
      f.at(-1.1, 0, z, b, () => stencil(f, [0, 0.24], [0, slab - 0.04], 0.091, 0.12))
  }
  for (const s of [-1, 1])
    f.at(s * (inner - 0.08), 0, 0, 90 * s, () => {
      // Facing into the passage. x runs along z.
      const q = (z: number) => s * z
      const span = (a: number, b: number): [number, number] => [
        Math.min(q(a), q(b)),
        Math.max(q(a), q(b)),
      ]
      const board = (a: number, b: number, y0: number, y1: number, z = 0, d = 0.1) => {
        const [l, r] = span(a, b)
        f.box((l + r) / 2, y0, z - d / 2, r - l, y1 - y0, d)
      }
      f.use('plaster', shade)
      board(-0.1, -2.75, 0, slab)
      board(-2.75, back, 2.42, slab + 0.02)
      board(back + 0.3, back, 0, slab)
      // One stencilled band runs over windows and doors, and a dark wall closes the shops.
      {
        const [l, r] = span(-2.75, back + 0.35)
        stencil(f, [l, 2.5], [r, 2.5], 0.012, 0.15)
        f.use('wood', 0x211e1a)
        f.quad([l - 0.2, 0, -1.02], [r + 0.2, 0, -1.02], [r + 0.2, 2.6, -1.02], [l - 0.2, 2.6, -1.02])
      }
      // Two shops: a window, a door, a window, and again.
      for (const at of [-2.9, -9.3]) {
        for (const [a, b] of [
          [at, at - 1.5],
          [at - 2.95, at - 4.45],
        ]) {
          f.use('plaster', shade)
          board(a, b, 0, 0.58)
          const [l, r] = span(a, b)
          for (const x of [l + 0.065, r - 0.065]) stencil(f, [x, 0.12], [x, 2.42], 0.006)
          for (const y of [0.12, 0.6]) stencil(f, [l, y], [r, y], 0.008)
          f.use('wood', 0x55524b)
          rim(f, rect(l + 0.13, 0.66, r - 0.13, 2.36), rect(l + 0.18, 0.71, r - 0.18, 2.31), -0.02, 0.06)
          f.use('pane', 0x8c989c)
          f.quad(
            [l + 0.1, 0.62, -0.05],
            [r - 0.1, 0.62, -0.05],
            [r - 0.1, 2.4, -0.05],
            [l + 0.1, 2.4, -0.05],
          )
          f.use('wood', 0x4d4436)
          f.box((l + r) / 2, 0.6, -0.4, r - l, 0.03, 0.6)
          f.use('wood', 0x2f2b26)
          f.quad([l, 0.6, -0.72], [r, 0.6, -0.72], [r, 2.45, -0.72], [l, 2.45, -0.72])
          // Pots and dishes on two shelves, dim behind the glass. Their kind is inferred.
          f.use('wood', 0x3d362b)
          f.box((l + r) / 2, 1.42, -0.52, r - l - 0.5, 0.025, 0.28)
          for (const [y, d] of [
            [0.63, -0.4],
            [1.445, -0.52],
          ])
            for (let i = 0; i < 5; i++) {
              const x = l + 0.38 + ((r - l - 0.76) * i) / 4
              const k = 0.8 + 0.5 * f.random()
              f.use(
                'tile',
                [0x5a4334, 0x3f4c5c, 0x6b6250, 0x4a5a46, 0x6e4a35][(i * 2 + (y > 1 ? 1 : 0)) % 5],
              )
              f.lathe(
                x,
                d,
                [
                  [0, 0.045],
                  [0.05, 0.075],
                  [0.11, 0.08],
                  [0.17, 0.045],
                  [0.2, 0.04],
                  [0.22, 0.052],
                  [0.2, 0],
                ].map(([h, w]) => [y + h * k * 1.2, w * (2 - k)]),
                14,
              )
            }
          // Folded curtain at each side.
          f.use('plaster', 0x6f6455)
          for (const e of [-1, 1])
            for (let i = 0; i < 5; i++) {
              const x = (e > 0 ? r - 0.2 : l + 0.2) - e * i * 0.05
              f.box(x, 0.64, -0.2 - 0.02 * (i % 2), 0.05, 1.76, 0.03)
            }
        }
        const [l, r] = span(at - 1.62, at - 2.83)
        f.use('plaster', shade)
        f.box(l - 0.03, 0, -0.03, 0.14, 2.42, 0.12)
        f.box(r + 0.03, 0, -0.03, 0.14, 2.42, 0.12)
        f.use('wood', 0x3b3833)
        for (const e of [-1, 1]) {
          const x = (l + r) / 2 + e * 0.27
          rim(f, rect(x - 0.27, 0.03, x + 0.27, 2.38), rect(x - 0.19, 0.4, x + 0.19, 2.28), -0.05, 0.05)
          f.box(x, 0.03, -0.09, 0.44, 0.4, 0.03)
        }
        f.use('pane', 0x8c989c)
        f.quad([l, 0.4, -0.08], [r, 0.4, -0.08], [r, 2.35, -0.08], [l, 2.35, -0.08])
        f.use('wood', 0x26231f)
        f.quad([l, 0, -1], [r, 0, -1], [r, 2.45, -1], [l, 2.45, -1])
      }
      f.use('plaster', shade, 0.9)
      board(-7.35, -9.3, 0, 2.42)
      board(-13.75, back, 0, 2.42)
    })
}

// Lantern hung in each loggia: a wire cage that closes to a point.
function lantern(f: Form, x: number, z: number) {
  const [top, mid, foot] = [7.05, 6.98, 6.58]
  f.use('metal', 0x2e2b27)
  f.box(x, 7.27, z, 0.16, 0.12, 0.16, 0.01)
  const ring: P[] = [
    [-0.33, -0.33],
    [0.33, -0.33],
    [0.33, 0.33],
    [-0.33, 0.33],
  ]
  for (let i = 0; i < 4; i++) {
    const [a, b] = [ring[i], ring[(i + 1) % 4]]
    f.bar([x + a[0], mid, z + a[1]], [x + b[0], mid, z + b[1]], 0.02)
    f.bar(
      [x + a[0] * 0.5, mid - 0.2, z + a[1] * 0.5],
      [x + b[0] * 0.5, mid - 0.2, z + b[1] * 0.5],
      0.014,
    )
    f.bar([x + a[0], mid, z + a[1]], [x, foot, z], 0.016)
    f.bar([x + a[0] * 0.2, 7.27, z + a[1] * 0.2], [x + a[0], top - 0.06, z + a[1]], 0.012)
  }
  f.use('glass', 0xe8e2cd)
  f.lathe(
    x,
    z,
    [
      [6.76, 0],
      [6.78, 0.05],
      [6.86, 0.07],
      [6.94, 0.045],
      [7.0, 0.03],
    ],
    12,
  )
}

// Round drum and the square sign tower on it, crowned with globes.
function tower(f: Form) {
  const z = -9.84,
    base = soffit + 0.9
  const drum = 4.03,
    crown = 12.44
  f.use('roughcast', 0xcfd2d6)
  f.lathe(
    0,
    z,
    [
      [base, drum - 0.15],
      [crown - 0.32, drum - 0.15],
    ],
    56,
  )
  f.use('plaster', pale)
  f.lathe(
    0,
    z,
    [
      [crown - 0.36, drum - 0.15],
      [crown - 0.3, drum - 0.02],
      [crown - 0.12, drum],
      [crown, drum],
      [crown, drum],
      [crown + 0.05, drum - 0.1],
      [crown + 0.12, 1.5],
    ],
    56,
  )
  for (let i = 0; i < 12; i++)
    f.at(0, 0, z, 30 * i + 15, () => {
      f.use('wood', white)
      rim(f, rect(-0.42, 9.6, 0.42, 10.75), rect(-0.35, 9.67, 0.35, 10.68), drum - 0.13, 0.06)
      f.box(0, 9.67, drum - 0.15, 0.03, 1, 0.03)
      f.use('pane', 0x59626b)
      f.quad(
        [-0.35, 9.67, drum - 0.14],
        [0.35, 9.67, drum - 0.14],
        [0.35, 10.68, drum - 0.14],
        [-0.35, 10.68, drum - 0.14],
      )
    })
  const [low, high] = [2.46, 2.02],
    [ledge, top] = [14.22, 15.5]
  f.use('roughcast', blue, 0.94)
  f.box(0, crown, z, 2 * low, ledge - crown, 2 * low)
  f.box(0, ledge, z, 2 * high, top - ledge, 2 * high)
  f.use('plaster', pale)
  f.box(0, ledge - 0.03, z, 2 * low + 0.12, 0.09, 2 * low + 0.12, 0.02)
  // Eaves of the cap: a sloping soffit, a thin edge and a low roof.
  const cap: [number, number][] = [
    [top - 0.04, high],
    [top + 0.08, 2.5],
    [top + 0.17, 2.52],
    [top + 0.4, 1.2],
    [top + 0.5, 0.05],
  ]
  for (let i = 1; i < cap.length; i++) {
    const [[y0, r0], [y1, r1]] = [cap[i - 1], cap[i]]
    f.use(i > 2 ? 'zinc' : 'plaster', i > 2 ? roofing : pale)
    for (const b of [0, 90, 180, 270])
      f.at(0, 0, z, b, () => f.quad([-r0, y0, r0], [r0, y0, r0], [r1, y1, r1], [-r1, y1, r1]))
  }
  const globe = (x: number, y: number, w: number, r: number, foot = 0.05) => {
    f.use('metal', 0x7d8083)
    f.lathe(
      x,
      w,
      [
        [y, r * 0.62],
        [y + foot, r * 0.5],
        [y + foot + 0.02, r * 0.42],
      ],
      12,
    )
    f.use('glass', 0xf1efe6)
    const n = r > 0.15 ? 12 : 7
    f.lathe(
      x,
      w,
      Array.from({ length: n + 1 }, (_, i) => {
        const a = (i * Math.PI) / n
        return [y + foot + r - r * Math.cos(a), r * Math.sin(a)]
      }),
      r > 0.15 ? 24 : 12,
    )
  }
  // One stacked pair on each corner of the cap, a large one on its peak.
  for (const s of [-1, 1])
    for (const t of [-1, 1]) {
      globe(s * 2.3, top + 0.2, z + t * 2.3, 0.17)
      globe(s * 2.3, top + 0.58, z + t * 2.3, 0.1)
      globe(s * 2.62, crown + 0.02, z + t * 2.62, 0.3, 0.08)
    }
  globe(0, top + 0.5, z, 0.24)
  for (const b of [0, 90, 180, 270])
    f.at(0, 0, z, b, () => {
      for (let i = 0; i < 17; i++) {
        const x = -low + (2 * low * (i + 0.5)) / 17
        globe(x, ledge + 0.05, low - 0.08, 0.085, 0.03)
      }
      name(f, "L'ART·EN", -1.78, 1.78, 14.52, 0.72, high)
      name(f, '·ALSACE·', -1.95, 1.95, 13.32, 0.68, low)
    })
  // The mast behind the loggia.
  f.use('metal', 0x4a4c4c)
  f.tube(
    [
      [-7.2, soffit + 0.8, -4.2],
      [-7.2, soffit + 5.6, -4.2],
    ],
    0.028,
    8,
  )
}
// Sign letters built up as shallow troughs, with a row of bulbs along every stroke.
function name(f: Form, text: string, l: number, r: number, y: number, h: number, z: number) {
  const wide = (c: string) => (c === "'" ? 0.18 : c === '·' ? 0.42 : c === 'E' || c === 'L' ? 0.72 : 0.9)
  const chars = [...text]
  const total = chars.reduce((n, c) => n + wide(c) + 0.26, -0.26),
    unit = (r - l) / total
  let x = l
  for (const c of chars) {
    const w = wide(c) * unit
    if (c === '·' || c === "'") {
      f.use('metal', 0x4b5058)
      const cy = c === '·' ? y + h / 2 : y + h * 0.88
      f.tri(
        [x + w / 2 - 0.06, cy + 0.05, z + 0.03],
        [x + w / 2, cy - 0.06, z + 0.03],
        [x + w / 2 + 0.06, cy + 0.05, z + 0.03],
      )
    } else
      for (const line of strokes[c])
        for (let i = 1; i < line.length; i++) {
          const p = (k: number): XYZ => [x + line[k][0] * w, y + line[k][1] * h, z + 0.025]
          const [a, b] = [p(i - 1), p(i)]
          const d = Math.hypot(b[0] - a[0], b[1] - a[1]),
            [u, v] = [(b[0] - a[0]) / d, (b[1] - a[1]) / d]
          // Dark floor between two thin sides, with a bulb every 4 cm (A45702S).
          f.use('plaster', 0x8a93a0)
          f.bar([a[0], a[1], z + 0.012], [b[0], b[1], z + 0.012], 0.056, 0.02)
          f.use('metal', 0x6a717a)
          for (const s of [-0.029, 0.029])
            f.bar(
              [a[0] - v * s - u * 0.03, a[1] + u * s - v * 0.03, z + 0.03],
              [b[0] - v * s + u * 0.03, b[1] + u * s + v * 0.03, z + 0.03],
              0.009,
              0.06,
            )
          f.use('glass', 0xdedbd0)
          const n = Math.max(1, Math.round(d / 0.042)),
            r = 0.014
          for (let k = 0; k < n; k++) {
            const t = ((k + 0.5) / n) * d
            const [cx, cy, foot] = [a[0] + u * t, a[1] + v * t, z + 0.022]
            const tip: XYZ = [cx, cy, foot + 0.03]
            const rim: XYZ[] = [
              [cx - r, cy - r, foot],
              [cx + r, cy - r, foot],
              [cx + r, cy + r, foot],
              [cx - r, cy + r, foot],
            ]
            for (let q = 0; q < 4; q++) f.tri(rim[q], rim[(q + 1) % 4], tip)
          }
        }
    x += w + 0.26 * unit
  }
}

export function artAlsace(f = new Form(118)) {
  // Panels between the columns, each with one window and a white band at its foot.
  for (const s of [-1, 1]) {
    f.use('roughcast', blue)
    const [l, r] = s < 0 ? [-inner + 0.1, -bay.half + 0.05] : [bay.half - 0.05, inner - 0.1]
    const x = s * 3.35
    wall(f, rect(l, slab, r, soffit), -0.12, 0.25, [opening(x)])
    sash(f, x, -0.12)
    f.use('plaster', white)
    f.box((l + r) / 2, slab - 0.02, -0.12, r - l, 0.1, 0.32, 0.01)
    for (const e of [l + 0.2, r - 0.2]) f.box(e, slab, -0.12, 0.09, soffit - slab, 0.045)
    for (const e of [2.5, inner]) column(f, s * e, 0)
    column(f, s * half, 0)
    column(f, s * half, loggia, 0.34)
    stair(f, s)
    lantern(f, s * 9.55, -1.2)
    // Beams on the soffit of the loggia.
    f.use('plaster', pale, 0.97)
    for (const b of [6.7, 8.6]) f.box(s * b, soffit - 0.12, loggia / 2, 0.22, 0.13, -loggia)
  }
  bow(f)
  passage(f)

  // Long sides: shop windows below, a bay like that of the front above.
  for (const s of [-1, 1])
    f.at(s * half, 0, -8.2, -90 * s, () => {
      const q = (z: number) => -s * (z + 8.2)
      const [a, b] = [Math.min(q(loggia), q(back)), Math.max(q(loggia), q(back))]
      f.use('roughcast', blue)
      const ground = [-4.55, -2.2, 2.2, 4.55].map((x) => rect(x - 1, 0.95, x + 1, 2.3))
      wall(f, rect(a, 0, b, slab), 0, 0.3, ground)
      const mids = [-6.3, -4.6, -3, 3, 4.6, 6.3].filter((x) => x > a + 0.6 && x < b - 0.6)
      wall(
        f,
        rect(a, slab, -bay.half, soffit),
        0,
        0.3,
        mids.filter((x) => x < 0).map((x) => opening(x)),
      )
      wall(
        f,
        rect(bay.half, slab, b, soffit),
        0,
        0.3,
        mids.filter((x) => x > 0).map((x) => opening(x)),
      )
      for (const x of mids) sash(f, x, 0)
      for (const x of [-4.55, -2.2, 2.2, 4.55]) {
        // Three lights with stout posts (left edge of A45702S).
        f.use('plaster', pale)
        rim(f, rect(x - 1.06, 0.9, x + 1.06, 2.36), rect(x - 1, 0.95, x + 1, 2.3), 0.03, 0.03)
        f.box(x, 0.86, 0.04, 2.3, 0.07, 0.16, 0.01)
        for (const e of [-1 / 3, 1 / 3]) f.box(x + e, 0.95, -0.06, 0.1, 1.35, 0.12)
        f.use('pane', 0x8c989c)
        f.quad([x - 1, 0.95, -0.14], [x + 1, 0.95, -0.14], [x + 1, 2.3, -0.14], [x - 1, 2.3, -0.14])
        f.use('wood', 0x2b2925)
        f.quad(
          [x - 1.1, 0.8, -0.45],
          [x + 1.1, 0.8, -0.45],
          [x + 1.1, 2.5, -0.45],
          [x - 1.1, 2.5, -0.45],
        )
      }
      bow(f, true)
    })
  // Plain wall towards the footbridge. Nobody photographed it.
  f.at(0, 0, back, 180, () => {
    f.use('roughcast', blue)
    wall(f, rect(-half, 0, -inner, slab), 0, 0.3)
    wall(f, rect(inner, 0, half, slab), 0, 0.3)
    const mids = [-8.6, -6.6, -4.4, -2.2, 0, 2.2, 4.4, 6.6, 8.6]
    wall(
      f,
      rect(-half, slab, half, soffit),
      0,
      0.3,
      mids.map((x) => opening(x)),
    )
    for (const x of mids) sash(f, x, 0)
  })
  roof(f)
  tower(f)
  tubs(f)
  // Laurel clipped to a pillar, a little wider at the foot.
  for (const s of [-1, 1])
    shrub(f, {
      x: s * 5.22,
      z: 0.48,
      y: 0.42,
      rx: 0.29,
      rz: 0.27,
      h: 2.75,
      square: 2.6,
      crown: 0.12,
      foot: 0.9,
      leaf: 0.062,
      density: 800,
      colours: [0x27361f, 0x32462a, 0x3e5535, 0x4d6442, 0x63785a],
    })
  return f
}

// A clipped column of box in a wooden tub beside each stair, and a bay at the outer rail.
export function artAlsaceGarden() {
  for (const s of [-1, 1]) {
    grow(
      'privet',
      [0, 1, 2].map((i) => ({
        x: s * half,
        y: 2.6,
        z: -1.2 + 0.1 * i,
        size: 0.55,
        height: 0.8 - 0.12 * i,
        turn: i * 2.1,
      })),
    )
  }
}
function tubs(f: Form) {
  for (const s of [-1, 1]) {
    f.use('wood', 0x9a958a)
    f.lathe(
      s * 5.22,
      0.48,
      [
        [0.03, 0.22],
        [0.5, 0.28],
        [0.5, 0.25],
        [0.44, 0.24],
        [0.44, 0],
      ],
      14,
    )
    f.use('metal', 0x5b5a55)
    for (const y of [0.13, 0.38])
      f.lathe(
        s * 5.22,
        0.48,
        [
          [y, 0.22 + 0.13 * y],
          [y, 0.232 + 0.13 * y],
          [y + 0.03, 0.236 + 0.13 * y],
          [y + 0.03, 0.22 + 0.13 * y],
        ],
        14,
      )
  }
}
