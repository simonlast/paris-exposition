import { chair } from '../outer/alsace.ts'
import { Form, type XYZ } from './form.ts'
import { franche, roofAt } from './franchePlan.ts'

// The house of Franche-Comté. Seen on photographs: the shingled roof, its two
// kinds of dormer, the upper window with its flower boxes and the striped
// awnings, all on the east end (A46145S). The air view shows the west end built
// alike. Fronts, hall and terrace follow the plan. Their timbers are inferred.
const { roof, half, posts, fin, bay, floor } = franche
const blue = 0x7b95cb
const pale = 0xb9c6de
const cream = 0xe9dfb4
const ochre = 0xbf9a5c
const lime = 0xe9e3d3
const beam = 0x7a5b3c
type P = [number, number]

// Weathered spruce: silver, straw and a little lilac, never one tone.
const shingleTones = [0xcfcabf, 0xc3beb3, 0xdad4c7, 0xcac6c3, 0xbab4a9, 0xd3cab9, 0xc7c1bc]
type Face = {
  // Point of the slope at `along`, `down` metres of its own length from the top.
  at: (along: number, down: number) => XYZ
  up: XYZ
  from: number
  to: number
  row: (down: number) => P | undefined
  keep?: (along: number, down: number) => boolean
  // `along` at height `down`, said in the terms of the course at `other`, for
  // faces whose courses do not all start on one straight line down the slope.
  level?: (down: number, other: number, along: number) => number
  // 1 where `along` runs to the right of someone who looks up the slope.
  hand: 1 | -1
}
const course = 0.205
// Split shingles in courses, each with its own width, tone and slight lift.
function shingles(f: Form, { at, up, from, to, row, keep, hand, level }: Face) {
  const lift = ([x, y, z]: XYZ, h: number): XYZ => [x + up[0] * h, y + up[1] * h, z + up[2] * h]
  const n = Math.max(1, Math.round((to - from) / course)),
    step = (to - from) / n
  for (let i = 1; i <= n; i++) {
    const foot = from + i * step
    const span = row(foot - step / 2)
    if (!span) continue
    const weather = f.vary(0.045)
    let x = span[0] - 0.12 * f.random()
    while (x < span[1]) {
      const w = 0.09 + 0.1 * f.random()
      const l = Math.max(span[0], x),
        r = Math.min(span[1], x + w)
      x += w
      if (r - l < 0.015 || (keep && !keep((l + r) / 2, foot - step / 2))) continue
      const end = foot + 0.022 * (f.random() - 0.5)
      const top = Math.max(from, foot - step - 0.035)
      const h = 0.021 + 0.013 * f.random(),
        g = h + 0.007 * (f.random() - 0.5)
      f.use('wood', shingleTones[Math.floor(f.random() * shingleTones.length)], weather * f.vary(0.1))
      const [p, q] = hand > 0 ? [l + 0.003, r - 0.003] : [r - 0.003, l + 0.003]
      const a = lift(at(p, end), h),
        b = lift(at(q, end), g),
        c = lift(at(level?.(top, end, q) ?? q, top), 0.004),
        d = lift(at(level?.(top, end, p) ?? p, top), 0.004)
      const u = 7 * f.random()
      f.quad(a, b, c, d, [u, p, u, q, u + 0.24, q, u + 0.24, p])
      f.paint(0x8a857b, f.vary(0.1))
      f.quad(lift(at(p, end), -0.004), lift(at(q, end), -0.004), b, a)
    }
  }
}
const mix = (a: XYZ, b: XYZ, t: number): XYZ => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
]
// Overlapping boards that close a hip or a ridge, one row on each slope.
function cap(f: Form, a: XYZ, b: XYZ, left: XYZ, right: XYZ, wide = 0.13) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
    n = Math.round(l / 0.2)
  for (let i = 0; i < n; i++)
    for (const [side, w] of [
      [left, -1],
      [right, 1],
    ] as [XYZ, number][]) {
      f.use('wood', shingleTones[Math.floor(f.random() * shingleTones.length)], 1.04 * f.vary(0.08))
      const p = mix(a, b, i / n),
        q = mix(a, b, (i + 1.12) / n)
      const e = (v: XYZ, h: number): XYZ => [v[0], v[1] + h, v[2]]
      const o = (v: XYZ, h: number): XYZ => [
        v[0] + side[0] * wide,
        v[1] + side[1] * wide + h,
        v[2] + side[2] * wide,
      ]
      const c = [e(p, 0.035), e(q, 0.062), o(q, 0.062), o(p, 0.035)]
      if (w > 0) c.reverse()
      f.quad(c[0], c[1], c[2], c[3])
      const foot = [e(q, 0.062), e(q, 0.02), o(q, 0.02), o(q, 0.062)]
      if (w > 0) foot.reverse()
      f.quad(foot[0], foot[1], foot[2], foot[3])
    }
}
const both = (f: Form, a: XYZ, b: XYZ, c: XYZ, d: XYZ) => {
  f.quad(a, b, c, d)
  f.quad(d, c, b, a)
}

// One long slope in the frame of its end wall: x to the right as one looks at
// the house, z out. The dormers are the same at both ends.
const hood = { half: 2.2, z: 15.46, y: 6.57, wing: 4.02, foot: 13.83, apex: 7.06 }
const brow = { z: 5.56, half: 1.84, y: 9.7, high: 0.74 }
const slope = (z: number) => roof.peak - roof.side * z
const browLine = (x: number) => brow.y + brow.high * Math.cos((Math.PI * x) / (2 * brow.half)) ** 2
function longSlope(f: Form) {
  const c = Math.hypot(1, roof.side),
    up: XYZ = [0, 1 / c, roof.side / c]
  const hip = (z: number) => (z * roof.side) / roof.front
  const wide = (z: number) => (hip(z) < roof.lip ? hip(z) : roof.verge)
  const inHood = (x: number, z: number) => {
    const u = Math.abs(x)
    if (u < 1.78 && z > hood.foot - 0.05) return z < half.x + 0.1
    return (
      z < hood.foot &&
      z > hood.apex &&
      u < (hood.wing * (z - hood.apex)) / (hood.foot - hood.apex) - 0.02
    )
  }
  const inBrow = (x: number, z: number) =>
    Math.abs(x) < brow.half && z < brow.z && z > (roof.peak - browLine(x)) / roof.side
  shingles(f, {
    at: (x, d) => [x, slope(d / c), d / c],
    up,
    from: 0.12,
    to: roof.eave * c,
    row: (d) => [-wide(d / c), wide(d / c)],
    keep: (x, d) => !inHood(x, d / c) && !inBrow(x, d / c),
    hand: 1,
  })
  // Boarding under the shingles, seen dark from below and warm in the hall.
  // Two skins, so that no sun comes through where they meet the walls.
  const n = 44
  for (const [h, tone, face] of [
    [-0.012, 0x6e675c, 1],
    [-0.09, beam, -1],
  ] as [number, number, number][])
    for (let i = 0; i < n; i++) {
      const a = (roof.eave * i) / n,
        b = (roof.eave * (i + 1)) / n
      const p = Math.min(wide(a), roof.verge),
        q = Math.min(wide(b), roof.verge)
      const cut = (x: number, z: number) => inHood(x, z)
      const zones: P[] = []
      // Cut the boards back where the hood opens the roof.
      const m = (a + b) / 2
      let gap = 0
      if (cut(0, m)) for (let x = 0; x < 4.1; x += 0.05) if (cut(x, m)) gap = x
      if (gap) zones.push([-1, -gap], [gap, 1])
      else zones.push([-1, 1])
      for (const [l, r] of zones) {
        const L = (w: number) => (l === -1 ? -w : l),
          R = (w: number) => (r === 1 ? w : r)
        f.use('wood', tone, face < 0 ? 0.8 * f.vary(0.09) : 1)
        const quad: XYZ[] = [
          [L(q), slope(b) + h, b],
          [R(q), slope(b) + h, b],
          [R(p), slope(a) + h, a],
          [L(p), slope(a) + h, a],
        ]
        if (face < 0) quad.reverse()
        f.quad(quad[0], quad[1], quad[2], quad[3])
      }
    }
  // Rafters under the open overhang, boards at the edges, beam and gutter.
  f.use('wood', blue, 0.72)
  for (let x = -5.4; x < 5.5; x += 0.72)
    f.bar(
      [x, slope(14.6) - 0.16, 14.6],
      [x, slope(roof.eave - 0.08) - 0.16, roof.eave - 0.08],
      0.09,
      0.13,
    )
  const top = (roof.verge * roof.front) / roof.side + 0.02
  for (const s of [-1, 1]) {
    f.use('wood', pale)
    const x = s * (roof.verge + 0.02)
    f.bar([x, slope(top) - 0.07, top], [x, slope(roof.eave) - 0.07, roof.eave + 0.02], 0.05, 0.27)
    f.use('wood', blue)
    f.bar(
      [x + s * 0.03, slope(top) + 0.045, top],
      [x + s * 0.03, slope(roof.eave) + 0.045, roof.eave],
      0.11,
      0.045,
    )
    // The end of the beam under the eaves, shaped like a drop.
    f.box(s * 5.55, slope(roof.eave) - 0.62, roof.eave - 0.32, 0.2, 0.42, 0.2, 0.03)
    f.lathe(
      s * 5.55,
      roof.eave - 0.32,
      [
        [-0.8, 0],
        [-0.76, 0.06],
        [-0.68, 0.1],
        [-0.6, 0.06],
      ].map(([y, r]) => [slope(roof.eave) + y, r]),
      12,
    )
  }
  f.use('wood', blue)
  f.box(0, slope(roof.eave) - 0.2, roof.eave - 0.01, 2 * roof.verge + 0.1, 0.18, 0.05, 0.008)
  f.use('zinc', 0x9aa0a2)
  f.bar(
    [-roof.verge, slope(roof.eave) - 0.05, roof.eave + 0.07],
    [roof.verge, slope(roof.eave) - 0.05, roof.eave + 0.07],
    0.12,
    0.09,
  )

  eyebrow(f)
  gabled(f)
}

// The curved dormer near the peak: a wave of shingles over a small dark hatch.
function eyebrow(f: Form) {
  const n = 26
  const xs = Array.from({ length: n + 1 }, (_, i) => -brow.half + (2 * brow.half * i) / n)
  const zf = brow.z
  const back = (y: number) => (roof.peak - y) / roof.side
  // Shingles run level from the front back into the slope.
  for (let i = 0; i < n; i++) {
    const [a, b] = [xs[i], xs[i + 1]],
      [p, q] = [browLine(a), browLine(b)]
    const end = Math.min(back(p), back(q))
    const rows = Math.max(1, Math.round((zf + 0.2 - end) / course))
    for (let k = 0; k < rows; k++) {
      const z1 = zf + 0.2 - ((zf + 0.2 - end) * k) / rows,
        z0 = zf + 0.2 - ((zf + 0.2 - end) * (k + 1.15)) / rows
      const up = 0.02 + 0.012 * f.random()
      f.use('wood', shingleTones[Math.floor(f.random() * shingleTones.length)], f.vary(0.09))
      const u = 5 * f.random()
      f.quad(
        [a, p + up, z1],
        [b, q + up, z1],
        [b, q + 0.004, z0],
        [a, p + 0.004, z0],
        [u, a, u, b, u + 0.24, b, u + 0.24, a],
      )
      f.quad([a, p - 0.005, z1], [b, q - 0.005, z1], [b, q + up, z1], [a, p + up, z1])
    }
    f.use('wood', 0x4d4a46)
    f.quad([b, q - 0.02, end], [b, q - 0.02, zf + 0.2], [a, p - 0.02, zf + 0.2], [a, p - 0.02, end])
    // Blue bow along the front, with a dark line of shingle ends over it.
    f.use('wood', blue)
    f.quad([a, p - 0.13, zf + 0.17], [b, q - 0.13, zf + 0.17], [b, q, zf + 0.17], [a, p, zf + 0.17])
    f.quad(
      [a, p - 0.13, zf + 0.08],
      [b, q - 0.13, zf + 0.08],
      [b, q - 0.13, zf + 0.17],
      [a, p - 0.13, zf + 0.17],
    )
  }
  // Pegs that hold the bow.
  f.use('wood', 0x3f3a35)
  for (let i = 2; i < n; i += 3) f.box(xs[i], browLine(xs[i]) - 0.03, zf + 0.2, 0.05, 0.07, 0.07)
  const base = slope(zf) - 0.02
  const outline = [...xs.map((x): P => [x, browLine(x) - 0.03])]
  outline.push([brow.half, base], [-brow.half, base])
  const hatch: P[] = [
    [-0.29, 9.54],
    [0.29, 9.54],
    [0.29, 10.07],
    [-0.29, 10.07],
  ]
  // Shingled cheek with the hatch cut in it.
  f.use('wood', 0xb9bcbf)
  f.slab(outline, zf - 0.06, 0.06, [hatch])
  for (let y = 9.53; y < browLine(0) - 0.12; y += 0.13)
    for (let x = -1.6; x < 1.6; x += 0.115) {
      const m = x + 0.057
      if (browLine(m) - 0.14 < y + 0.12 || (Math.abs(m) < 0.38 && y < 10.11)) continue
      f.use('wood', 0xc3c7cc, f.vary(0.08))
      f.box(m, y, zf + 0.004 + 0.008 * f.random(), 0.108, 0.125, 0.014)
    }
  f.use('wood', 0x17130f)
  f.box(0, 9.43, zf - 0.5, 0.9, 0.8, 0.02)
  f.use('wood', blue)
  f.box(0, base, zf + 0.02, 2 * brow.half, 0.12, 0.05, 0.006)
  for (const s of [-1, 1]) f.box(s * 0.32, 9.51, zf + 0.02, 0.06, 0.6, 0.06, 0.005)
  f.box(0, 10.07, zf + 0.02, 0.7, 0.06, 0.06, 0.005)
}

// The broad dormer over the end wall. A low hood leans back into the roof and
// its wings come down on both sides like a cap.
function gabled(f: Form) {
  const A: XYZ = [-hood.half, hood.y, hood.z],
    B: XYZ = [hood.half, hood.y, hood.z],
    V: XYZ = [0, slope(hood.apex), hood.apex],
    C: XYZ = [-hood.wing, slope(hood.foot), hood.foot],
    D: XYZ = [hood.wing, slope(hood.foot), hood.foot]
  // Shingles on a triangle in level courses, from its lowest corner up to V.
  const triangle = (a: XYZ, b: XYZ) => {
    const n = normal(a, b, V)
    const low = Math.min(a[1], b[1])
    // Metres on the slope for each metre of height.
    const c = 1 / Math.hypot(n[0], n[2])
    // Where a level line enters and leaves the triangle.
    const ends = (height: number) => {
      const y = Math.max(low, height)
      const cross = (p: XYZ, q: XYZ) => mix(p, q, Math.min(1, Math.max(0, (y - p[1]) / (q[1] - p[1]))))
      const l = y < a[1] ? cross(b, a) : cross(a, V)
      const r = y < b[1] ? cross(a, b) : cross(b, V)
      return [l, r]
    }
    const width = (y: number) => {
      const [l, r] = ends(y)
      return Math.hypot(r[0] - l[0], r[2] - l[2])
    }
    const way = ((): XYZ => {
      const [l, r] = ends(Math.max(a[1], b[1]))
      const w = Math.hypot(r[0] - l[0], r[2] - l[2])
      return [(r[0] - l[0]) / w, 0, (r[2] - l[2]) / w]
    })()
    shingles(f, {
      at: (x, d) => {
        const [l] = ends(V[1] - d / c)
        return [l[0] + way[0] * x, l[1], l[2] + way[2] * x]
      },
      up: n,
      from: 0.05,
      to: (V[1] - low) * c,
      row: (d) => [0, width(V[1] - d / c)],
      hand: 1,
      level: (d, e, x) => {
        // Keep the side edges of a shingle square to its course.
        const [l] = ends(V[1] - d / c),
          [m] = ends(V[1] - e / c)
        return x + (m[0] - l[0]) * way[0] + (m[2] - l[2]) * way[2]
      },
    })
    f.use('wood', 0x6e675c)
    f.tri(a, b, V)
    f.use('wood', beam, 0.7)
    const e = (p: XYZ): XYZ => [p[0], p[1] - 0.09, p[2]]
    f.tri(e(V), e(b), e(a))
  }
  triangle(A, B)
  triangle(C, A)
  triangle(B, D)
  // Light boards along the two valleys, bright in the photograph.
  f.use('wood', 0xd8d6cc)
  for (const p of [A, B]) f.bar([p[0], p[1] + 0.035, p[2]], [V[0], V[1] + 0.035, V[2]], 0.09, 0.02)
  // Shingles laid over the seam between each wing and the main slope.
  f.use('wood', shingleTones[0])
  for (const p of [C, D]) f.bar([p[0], p[1] + 0.02, p[2]], [V[0], V[1] + 0.02, V[2]], 0.14, 0.03)
  // Stepped cornice, then the boards of the wings.
  f.use('wood', blue)
  f.box(0, hood.y - 0.13, hood.z - 0.03, 2 * hood.half + 0.16, 0.15, 0.12, 0.01)
  f.paint(blue, 0.9)
  f.box(0, hood.y - 0.3, hood.z - 0.07, 2 * hood.half + 0.04, 0.17, 0.08, 0.01)
  f.paint(pale)
  f.box(0, hood.y - 0.1, hood.z + 0.035, 2 * hood.half + 0.16, 0.025, 0.02)
  f.box(0, hood.y - 0.24, hood.z - 0.02, 2 * hood.half + 0.04, 0.02, 0.02)
  f.use('wood', beam, 0.62)
  f.box(0, hood.y - 0.31, (hood.z + half.x) / 2, 2 * hood.half, 0.03, hood.z - half.x)
  for (const [p, q] of [
    [A, C],
    [B, D],
  ]) {
    const s = Math.sign(p[0])
    const a: XYZ = [p[0] + s * 0.03, p[1] - 0.17, p[2] - 0.02],
      b: XYZ = [q[0] + s * 0.05, q[1] - 0.05, q[2] + 0.03]
    f.use('wood', blue)
    f.bar(a, b, 0.07, 0.27)
    f.use('wood', pale)
    f.bar([a[0], a[1] + 0.13, a[2] + 0.02], [b[0], b[1] + 0.13, b[2] + 0.02], 0.09, 0.035)
  }
  // Cheeks back to the slope.
  const y0 = slope(half.x) - 0.1
  for (const s of [-1, 1]) {
    f.use('wood', blue, 0.7)
    const x = s * 1.8
    const deep = (roof.peak - 6.25) / roof.side
    both(f, [x, y0, half.x], [x, 6.25, half.x], [x, 6.25, deep], [x, 6.24, deep])
  }
  // Dark boards close the space under each wing.
  f.use('wood', 0x3b2f25)
  const n = normal(B, D, V)
  const under = (x: number, z: number) => B[1] - (n[0] * (x - B[0]) + n[2] * (z - B[2])) / n[1] - 0.05
  const zb = 13.9
  for (const s of [-1, 1])
    both(
      f,
      [s * 1.8, slope(zb) - 0.1, zb],
      [s * 4, slope(zb) - 0.1, zb],
      [s * 4, Math.max(slope(zb) - 0.09, under(4, zb)), zb],
      [s * 1.8, under(1.8, zb), zb],
    )
  // The upper wall: a row of small ochre panels, then the wide white window.
  const z = half.x
  f.use('plaster', cream)
  f.box(0, y0, z - 0.09, 3.6, 6.33 - y0, 0.14)
  for (let i = 0; i < 6; i++) {
    f.use('plaster', ochre, f.vary(0.05))
    f.box(-1.45 + 0.58 * i, 5.97, z - 0.01, 0.44, 0.31, 0.05)
  }
  f.use('wood', blue)
  f.box(0, 5.8, z + 0.02, 3.68, 0.17, 0.12, 0.012)
  f.box(0, 6.21, z + 0.02, 3.68, 0.1, 0.12, 0.01)
  for (let i = 0; i <= 6; i++) f.box(-1.74 + 0.58 * i, 5.88, z + 0.015, 0.12, 0.34, 0.1, 0.01)
  for (const x of [-1.74, -1.17, 1.17, 1.74]) f.box(x, y0, z + 0.02, 0.13, 5.82 - y0, 0.12, 0.012)
  f.box(0, 4.6, z + 0.02, 3.6, 0.12, 0.12, 0.01)
  window(f, -1.1, 4.7, 1.1, 5.79, z + 0.03, 4, 2)
  flowerCase(f, 0, 4.42, z + 0.1, 2.9)
}
const normal = (a: XYZ, b: XYZ, c: XYZ): XYZ => {
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
    v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
  const l = Math.hypot(n[0], n[1], n[2])
  return [n[0] / l, n[1] / l, n[2] / l]
}

// White casements on a dark room, with a light curtain in each half.
function window(
  f: Form,
  l: number,
  b: number,
  r: number,
  t: number,
  z: number,
  lights: number,
  high: number,
  curtains = true,
) {
  f.use('plaster', 0x24221f)
  f.box((l + r) / 2, b, z - 0.06, r - l, t - b, 0.02)
  if (curtains) {
    f.use('plaster', 0xe3ddcd)
    for (const s of [-1, 1]) {
      const w = (r - l) * 0.14
      const x = s < 0 ? l + w / 2 : r - w / 2
      for (let i = 0; i < 5; i++)
        f.box(
          x + (w * (i - 2)) / 5,
          b + 0.03,
          z - 0.044 + (i % 2) * 0.006,
          w / 5 + 0.006,
          t - b - 0.05,
          0.008,
        )
    }
  }
  f.use('pane', 0x2a3134)
  f.quad([l, b, z - 0.022], [r, b, z - 0.022], [r, t, z - 0.022], [l, t, z - 0.022])
  f.use('wood', 0xeeeae0)
  const w = (r - l) / lights
  for (let i = 0; i < lights; i++) {
    const x = l + (i + 0.5) * w
    for (const s of [-1, 1]) f.box(x + s * (w / 2 - 0.03), b, z, 0.06, t - b, 0.05, 0.005)
    f.box(x, b, z, w, 0.07, 0.05, 0.005)
    f.box(x, t - 0.06, z, w, 0.06, 0.05, 0.005)
    for (let k = 1; k < high; k++)
      f.box(x, b + ((t - b) * k) / high - 0.015, z - 0.004, w - 0.1, 0.03, 0.035)
  }
}
// Plank box. Its flowers are planted by francheGarden.
function flowerCase(f: Form, x: number, y: number, z: number, w: number) {
  f.use('wood', 0xcfcabb)
  const n = Math.max(1, Math.round(w / 0.95))
  for (let i = 0; i < n; i++) {
    const c = x - w / 2 + (w * (i + 0.5)) / n
    f.use('wood', 0xd6cfbd, f.vary(0.05))
    f.box(c, y, z + 0.13, w / n - 0.05, 0.2, 0.24, 0.01)
    f.use('stone', 0x3a3024)
    f.box(c, y + 0.19, z + 0.13, w / n - 0.1, 0.012, 0.18)
  }
  f.use('wood', blue)
  for (const s of [-1, 1])
    f.bar([x + s * (w / 2 - 0.3), y - 0.02, z + 0.24], [x + s * (w / 2 - 0.3), y - 0.26, z], 0.05, 0.05)
}

type Opening = {
  l: number
  b: number
  r: number
  t: number
  lights: number
  high: number
  door?: boolean
}
// A timbered wall that looks towards +z. `top` is its upper edge.
function timbered(
  f: Form,
  x0: number,
  x1: number,
  z: number,
  top: (x: number) => number,
  {
    openings,
    rails,
    studs,
    bands,
  }: { openings: Opening[]; rails: number[]; studs: number[]; bands: P[] },
) {
  const edge: P[] = []
  const n = 24
  for (let i = 0; i <= n; i++) {
    const x = x1 + ((x0 - x1) * i) / n
    edge.push([x, top(x)])
  }
  f.use('plaster', cream)
  f.slab(
    [[x0, 0.4], [x1, 0.4], ...edge],
    z - 0.16,
    0.16,
    openings.map(({ l, b, r, t }) => [
      [l, b],
      [r, b],
      [r, t],
      [l, t],
    ]),
    true,
  )
  // Panels in the bands are ochre, a little uneven as laid by hand.
  const lines = [...studs].sort((a, b) => a - b)
  for (const [b, t] of bands)
    for (let i = 1; i < lines.length; i++) {
      const l = lines[i - 1] + 0.09,
        r = lines[i] - 0.09
      if (r - l < 0.1 || Math.min(top(l), top(r)) < t + 0.05) continue
      f.use('plaster', ochre, f.vary(0.06))
      f.box((l + r) / 2, b, z, r - l, t - b, 0.03, 0.006)
    }
  // Stone foot.
  f.use('stone', 0xbdb5a4)
  const doors = openings.filter((o) => o.door).sort((a, b) => a.l - b.l)
  let x = x0
  for (const o of [...doors, { l: x1, r: x1 }]) {
    if (o.l - x > 0.05) f.box((x + o.l) / 2, 0, z - 0.08, o.l - x, 0.46, 0.24, 0.012)
    x = o.r
  }
  const clear = (l: number, r: number, b: number, t: number) =>
    openings.every((o) => r <= o.l + 0.01 || l >= o.r - 0.01 || t <= o.b + 0.01 || b >= o.t - 0.01)
  for (const y of rails) {
    // Break each rail where an opening or the roof cuts it.
    const cuts = [x0, x1, ...openings.flatMap((o) => [o.l, o.r])].filter((q) => q >= x0 && q <= x1)
    cuts.sort((a, b) => a - b)
    for (let i = 1; i < cuts.length; i++) {
      let [l, r] = [cuts[i - 1], cuts[i]]
      while (r - l > 0.1 && top(l) < y + 0.18) l += 0.05
      while (r - l > 0.1 && top(r) < y + 0.18) r -= 0.05
      if (r - l < 0.12 || !clear(l + 0.02, r - 0.02, y, y + 0.16)) continue
      f.use('wood', blue, f.vary(0.06))
      f.box((l + r) / 2, y, z + 0.005, r - l, 0.16, 0.09, 0.012)
    }
  }
  const levels = [...rails, 99]
  for (const s of studs)
    for (let i = 1; i < levels.length; i++) {
      const b = levels[i - 1] + 0.15,
        t = Math.min(levels[i] + 0.01, top(s) - 0.02)
      if (t - b < 0.12 || !clear(s - 0.06, s + 0.06, b, t)) continue
      f.use('wood', blue, f.vary(0.07))
      f.box(s, b, z + 0.002, 0.15, t - b, 0.09, 0.012)
    }
  // The rafter that ends the panels under the slope.
  f.use('wood', blue)
  for (let i = 0; i < n; i++) {
    const a = x0 + ((x1 - x0) * i) / n,
      b = x0 + ((x1 - x0) * (i + 1)) / n
    f.bar([a, top(a) - 0.09, z + 0.005], [b, top(b) - 0.09, z + 0.005], 0.09, 0.18)
  }
  for (const o of openings) {
    const lift = o.door ? floor : o.b
    window(f, o.l + 0.02, lift + 0.02, o.r - 0.02, o.t - 0.02, z - 0.03, o.lights, o.high)
    f.use('wood', blue)
    for (const q of [o.l, o.r]) f.box(q, lift, z + 0.012, 0.13, o.t - lift, 0.11, 0.012)
    f.box((o.l + o.r) / 2, o.t - 0.02, z + 0.012, o.r - o.l + 0.13, 0.15, 0.11, 0.012)
    if (!o.door) f.box((o.l + o.r) / 2, o.b - 0.09, z + 0.03, o.r - o.l + 0.26, 0.1, 0.17, 0.012)
  }
}
const brace = (f: Form, a: P, b: P, z: number) => {
  f.use('wood', blue, f.vary(0.06))
  f.bar([a[0], a[1], z], [b[0], b[1], z], 0.07, 0.15)
}

// End wall under the long eave, with its three awnings.
function endWall(f: Form) {
  const z = half.x
  timbered(f, -half.z, half.z, z, () => 4.72, {
    openings: [
      { l: -3.9, b: 1, r: -1.95, t: 2.75, lights: 3, high: 3 },
      { l: -0.95, b: 0.4, r: 0.95, t: 2.6, lights: 2, high: 4, door: true },
      { l: 1.95, b: 1, r: 3.9, t: 2.75, lights: 3, high: 3 },
    ],
    rails: [0.42, 2.95, 3.9],
    studs: [-4.48, -3.9, -2.92, -1.95, -0.95, 0, 0.95, 1.95, 2.92, 3.9, 4.48],
    bands: [[3.13, 3.88]],
  })
  for (const [l, r] of [
    [-5.55, -1.92],
    [-1.86, 1.78],
    [1.84, 5.55],
  ])
    awning(f, l, r)
}
function awning(f: Form, l: number, r: number) {
  const [y0, z0, y1, z1] = [3.79, 15.5, 2.82, 17.2]
  const n = Math.round((r - l) / 0.103)
  const sag = (t: number) => -0.05 * Math.sin(Math.PI * t)
  for (let i = 0; i < n; i++) {
    const a = l + ((r - l) * i) / n,
      b = l + ((r - l) * (i + 1)) / n
    f.use('plaster', i % 2 ? 0xf0ead9 : 0xe2ab45, 1)
    for (let k = 0; k < 5; k++) {
      const [s, t] = [k / 5, (k + 1) / 5]
      const at = (x: number, q: number, h = 0): XYZ => [
        x,
        y0 + (y1 - y0) * q + sag(q) + h,
        z0 + (z1 - z0) * q,
      ]
      f.quad(at(a, t), at(b, t), at(b, s), at(a, s))
      f.quad(at(a, s, -0.004), at(b, s, -0.004), at(b, t, -0.004), at(a, t, -0.004))
    }
    // Short cut hem that hangs from the rail.
    const h = 0.17
    const foot = (x: number) => y1 - h - 0.02 * Math.cos(((x - l) / 0.206) * 2 * Math.PI)
    both(f, [a, foot(a), z1 + 0.012], [b, foot(b), z1 + 0.012], [b, y1, z1], [a, y1, z1])
  }
  f.use('metal', 0x8c8d88)
  f.bar([l, y1 - 0.012, z1 - 0.012], [r, y1 - 0.012, z1 - 0.012], 0.025, 0.025)
  f.use('wood', pale)
  f.box((l + r) / 2, y0 - 0.02, z0 - 0.06, r - l, 0.08, 0.1, 0.01)
  f.use('metal', 0x8c8d88)
  for (const x of [l + 0.12, r - 0.12])
    f.bar([x, y1 - 0.02, z1 - 0.03], [x, 2.5, half.x + 0.06], 0.02, 0.02)
}

// The front on the avenue and its twin on the garden, +z out.
function front(f: Form) {
  const z = half.z
  const top = (x: number) => roofAt(x, z) - 0.12
  for (const s of [-1, 1]) {
    // Rooms beside the hall. The bay stands forward under the verge.
    const [a, b] = [posts[3], half.x]
    const at = (l: number, r: number): P => (s > 0 ? [l, r] : [-r, -l])
    const open = (
      l: number,
      bottom: number,
      r: number,
      t: number,
      lights: number,
      high: number,
    ): Opening => {
      const [p, q] = at(l, r)
      return { l: p, b: bottom, r: q, t, lights, high }
    }
    const [x0, x1] = at(a, b)
    const studs = [a + 0.08, 6.9, 7.75, 8.85, 9.95, 10.8, 11.45, 12.3, 13.4, 14.1, b - 0.08].map(
      (q) => q * s,
    )
    timbered(f, x0, x1, z, top, {
      openings: [open(12.3, 1.05, 13.4, 2.45, 2, 3), open(7.75, 4.05, 9.95, 5.2, 4, 2)],
      rails: [0.42, 2.72, 3.4, 5.42, 6.6],
      studs,
      bands: [[2.9, 3.38]],
    })
    for (const [p, q] of [
      [
        [6.0, 3.6],
        [6.85, 5.4],
      ],
      [
        [11.4, 3.6],
        [10.85, 4.9],
      ],
      [
        [13.45, 0.6],
        [14.05, 2.7],
      ],
      [
        [12.25, 0.6],
        [11.5, 2.7],
      ],
    ] as [P, P][])
      brace(f, [p[0] * s, p[1]], [q[0] * s, q[1]], z + 0.004)
    flowerCase(f, s * 8.85, 3.72, z + 0.1, 2.2)
    // The bay with its ribbon of panes and shingled lid.
    const [l, r] = at(bay.inner, bay.outer)
    timbered(f, l, r, bay.out, () => 3.02, {
      openings: [{ l: l + 0.55, b: 0.95, r: r - 0.55, t: 2.5, lights: 6, high: 3 }],
      rails: [0.42, 2.66],
      studs: [l + 0.08, l + 0.55, (l + r) / 2, r - 0.55, r - 0.08],
      bands: [],
    })
    for (const x of [l, r]) {
      const e = x === l ? -1 : 1
      f.use('plaster', cream)
      f.box(x - e * 0.08, 0.4, (z + bay.out) / 2, 0.16, 2.62, bay.out - z - 0.1)
      f.use('stone', 0xbdb5a4)
      f.box(x - e * 0.06, 0, (z + bay.out) / 2, 0.22, 0.46, bay.out - z)
      f.use('wood', blue)
      for (const y of [0.42, 2.66]) f.box(x, y, (z + bay.out) / 2, 0.08, 0.16, bay.out - z + 0.06, 0.01)
    }
    const run = bay.out + 0.18 - z
    f.at(0, 3.32, z + 0.06, 0, () => {
      const c = Math.hypot(run, 0.36)
      shingles(f, {
        at: (x, d) => [x, -(0.36 * d) / c, (run * d) / c],
        up: [0, run / c, 0.36 / c],
        from: 0,
        to: c,
        row: () => [l - 0.12, r + 0.12],
        hand: 1,
      })
      f.use('wood', blue)
      f.box((l + r) / 2, -0.5, run - 0.03, r - l + 0.26, 0.14, 0.05, 0.01)
      f.use('wood', beam, 0.7)
      f.box((l + r) / 2, -0.52, run / 2, r - l + 0.2, 0.04, run)
      both(f, [l - 0.12, -0.5, run], [r + 0.12, -0.5, run], [r + 0.12, -0.02, 0], [l - 0.12, -0.02, 0])
    })
  }
}

// The hall opens between four posts. Over the doors runs one long light, then
// panels up to the short eave.
function hallFront(f: Form) {
  const z = half.z
  const low = 3.05
  const top = (x: number) => roofAt(x, z) - 0.12
  const e = posts[3]
  const outline: P[] = [
    [-e, low],
    [e, low],
  ]
  for (let i = 0; i <= 24; i++) outline.push([e - (2 * e * i) / 24, top(e - (2 * e * i) / 24)])
  const lights: P[] = [
    [-5.7, -2.15],
    [-1.75, 1.75],
    [2.15, 5.7],
  ]
  f.use('plaster', cream)
  f.slab(
    outline,
    z - 0.16,
    0.16,
    lights.map(([l, r]) => [
      [l, 4.1],
      [r, 4.1],
      [r, 5.6],
      [l, 5.6],
    ]),
    true,
  )
  for (const [l, r] of lights) {
    f.use('pane', 0x9aa5a6)
    f.quad([l, 4.1, z - 0.08], [r, 4.1, z - 0.08], [r, 5.6, z - 0.08], [l, 5.6, z - 0.08])
    f.use('wood', 0xeeeae0)
    for (let i = 0; i <= 7; i++) f.box(l + ((r - l) * i) / 7, 4.1, z - 0.07, 0.05, 1.5, 0.05, 0.005)
    for (const y of [4.08, 4.58, 5.08, 5.55]) f.box((l + r) / 2, y, z - 0.07, r - l, 0.05, 0.05, 0.005)
  }
  f.use('wood', blue)
  for (const y of [low, 3.86, 5.62, 6.9, 7.9]) {
    let w = 2 * e
    while (top(w / 2) < y + 0.2) w -= 0.1
    f.box(0, y, z + 0.01, w, 0.19, 0.12, 0.014)
  }
  const studs = [-5.8, -4.55, -3.25, -1.95, -0.65, 0.65, 1.95, 3.25, 4.55, 5.8]
  for (const [b, t] of [
    [3.24, 3.87],
    [5.8, 6.92],
    [7.08, 7.92],
  ])
    for (let i = 0; i < studs.length; i++) {
      const s = studs[i]
      if (top(s) > t) {
        f.use('wood', blue, f.vary(0.06))
        f.box(s, b, z + 0.004, 0.15, t - b, 0.1, 0.012)
      }
      if (!i || t > 4) continue
      f.use('plaster', ochre, f.vary(0.06))
      f.box((s + studs[i - 1]) / 2, b + 0.02, z, s - studs[i - 1] - 0.17, t - b - 0.05, 0.03, 0.006)
    }
  for (const [a, b] of [
    [
      [-5.7, 5.85],
      [-4.65, 6.9],
    ],
    [
      [5.7, 5.85],
      [4.65, 6.9],
    ],
    [
      [-1.85, 5.85],
      [-0.75, 6.9],
    ],
    [
      [1.85, 5.85],
      [0.75, 6.9],
    ],
    [
      [-3.15, 7.1],
      [-2.05, 7.9],
    ],
    [
      [3.15, 7.1],
      [2.05, 7.9],
    ],
  ] as [P, P][])
    brace(f, a, b, z + 0.005)
  f.use('wood', blue)
  for (let i = 0; i < 24; i++) {
    const a = -e + (2 * e * i) / 24,
      b = -e + (2 * e * (i + 1)) / 24
    f.bar([a, top(a) - 0.09, z + 0.005], [b, top(b) - 0.09, z + 0.005], 0.1, 0.18)
  }
  // Posts on stone feet, arched braces to the lintel, tubs before them.
  for (const x of posts) {
    f.use('stone', 0xbdb5a4)
    f.box(x, 0, z - 0.08, 0.46, 0.5, 0.42, 0.02)
    f.use('wood', blue)
    f.box(x, 0.5, z - 0.08, 0.3, low - 0.5, 0.28, 0.025)
    for (const s of [-1, 1]) {
      if (Math.abs(x + s) > e) continue
      const pts: XYZ[] = []
      for (let i = 0; i <= 6; i++) {
        const a = (i * Math.PI) / 12
        pts.push([x + s * (0.12 + 0.75 * (1 - Math.cos(a))), 2.25 + 0.82 * Math.sin(a), z - 0.06])
      }
      for (let i = 1; i < pts.length; i++) f.bar(pts[i - 1], pts[i], 0.12, 0.13)
    }
    f.use('wood', 0x8c96a8)
    f.lathe(
      x,
      5.05,
      [
        [0.02, 0.24],
        [0.42, 0.29],
        [0.46, 0.29],
        [0.46, 0.25],
        [0.4, 0.24],
        [0.4, 0],
      ],
      14,
    )
    f.use('metal', 0x4c4a45)
    for (const y of [0.1, 0.34])
      f.lathe(
        x,
        5.05,
        [
          [y, 0.262 + 0.1 * y],
          [y + 0.03, 0.268 + 0.1 * y],
        ],
        14,
      )
  }
  // Folding doors, laid back against the fins.
  for (const [i, x] of posts.entries())
    for (const s of [-1, 1]) {
      if ((i === 0 && s < 0) || (i === 3 && s > 0)) continue
      f.at(x + s * 0.2, floor, z - 0.75, 90, () => {
        f.use('wood', 0xe9e5da)
        for (const q of [-0.46, 0.46]) f.box(q, 0, 0, 0.09, 2.85, 0.045, 0.006)
        for (const y of [0, 0.72, 1.78, 2.75]) f.box(0, y, 0, 0.84, 0.1, 0.045, 0.006)
        f.box(0, 0.08, 0, 0.84, 0.66, 0.02)
        f.use('pane', 0x9aa5a6)
        f.quad([-0.42, 0.8, 0], [0.42, 0.8, 0], [0.42, 2.76, 0], [-0.42, 2.76, 0])
      })
    }
}

// The short slopes with their fascia, drawn towards +z.
function shortSlope(f: Form) {
  const c = Math.hypot(1, roof.front),
    up: XYZ = [0, 1 / c, roof.front / c]
  const y = (z: number) => roof.peak - roof.front * z
  const wide = (z: number) => (z * roof.front) / roof.side
  shingles(f, {
    at: (x, d) => [x, y(d / c), d / c],
    up,
    from: 0.12,
    to: roof.lip * c,
    row: (d) => [-wide(d / c), wide(d / c)],
    hand: 1,
  })
  const l = roof.lip
  for (const [h, tone, face] of [
    [-0.012, 0x6e675c, 1],
    [-0.09, beam, -1],
  ])
    for (let i = 0; i < 20; i++) {
      const a = (l * i) / 20,
        b = (l * (i + 1)) / 20
      f.use('wood', tone, face < 0 ? 0.8 * f.vary(0.09) : 1)
      const quad: XYZ[] = [
        [-wide(b), y(b) + h, b],
        [wide(b), y(b) + h, b],
        [wide(a), y(a) + h, a],
        [-wide(a), y(a) + h, a],
      ]
      if (face < 0) quad.reverse()
      f.quad(quad[0], quad[1], quad[2], quad[3])
    }
  const e = wide(l)
  f.use('wood', blue)
  f.box(0, y(l) - 0.24, l - 0.02, 2 * e + 0.06, 0.25, 0.06, 0.01)
  f.paint(pale)
  f.box(0, y(l) - 0.03, l + 0.02, 2 * e + 0.1, 0.05, 0.04, 0.006)
  f.use('wood', blue, 0.72)
  for (let x = -6.5; x < 6.6; x += 0.72) {
    // They start clear of the long slopes at the corners.
    const z = Math.max(4.62, (Math.abs(x) * roof.side) / roof.front + 0.25)
    if (z < l - 0.3) f.bar([x, y(z) - 0.16, z], [x, y(l - 0.1) - 0.16, l - 0.1], 0.09, 0.13)
  }
  // Blue ends close the overhang beside the boards of the long slopes.
  for (const s of [-1, 1]) {
    const v = roof.verge
    const [p, q] = [wide(v), e]
    f.use('wood', blue)
    both(
      f,
      [s * p, y(v) - 0.3, v],
      [s * q, y(l) - 0.24, l],
      [s * q, y(l) + 0.02, l],
      [s * p, y(v) + 0.02, v],
    )
    f.box(s * (p + 0.12), y(v) - 0.42, v + 0.2, 0.42, 0.16, 0.5, 0.02)
  }
}

function peak(f: Form) {
  const { side, front: fr, lip } = roof
  const w = (lip * fr) / side
  for (const s of [-1, 1])
    for (const t of [-1, 1]) {
      const a: XYZ = [0, roof.peak + 0.01, 0],
        b: XYZ = [s * w, roof.peak - fr * lip + 0.01, t * lip]
      const toShort: XYZ = [-s, 0, 0]
      const toLong: XYZ = [0, 0, -t]
      const flip = s * t > 0
      cap(f, a, b, flip ? toLong : toShort, flip ? toShort : toLong)
    }
  f.use('metal', 0x8e9290)
  f.lathe(
    0,
    0,
    [
      [-0.08, 0.17],
      [0.06, 0.1],
      [0.12, 0.05],
      [0.2, 0.045],
      [0.24, 0.085],
      [0.3, 0.085],
      [0.34, 0.03],
      [0.62, 0.012],
      [0.66, 0],
    ].map(([y, r]) => [roof.peak + y, r]),
    14,
  )
}

// Trusses, purlins and rafters over the open hall, and the walls beside it.
function hall(f: Form) {
  f.use('stone', 0x8b7f70)
  f.box(0, floor - 0.2, 0, 2 * posts[3], 0.196, 2 * half.z + 0.1)
  // Square tiles of fired clay, laid by hand.
  const nx = 40,
    nz = 31,
    w = (2 * posts[3]) / nx,
    d = (2 * half.z + 0.1) / nz
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const x = -posts[3] + (i + 0.5) * w,
        z = -half.z - 0.05 + (j + 0.5) * d
      const a = w / 2 - 0.005,
        b = d / 2 - 0.005
      const y = floor + 0.0015 * f.random()
      f.use('stone', [0xb0644a, 0xa85c44, 0xb97058, 0x9f5a46][Math.floor(4 * f.random())], f.vary(0.07))
      f.quad([x - a, y, z + b], [x + a, y, z + b], [x + a, y, z - b], [x - a, y, z - b])
    }
  f.use('stone', 0xbdb5a4)
  for (const s of [-1, 1])
    f.box(0, -0.1, s * (half.z + 0.17), 2 * posts[3] + 0.4, 0.1 + floor / 2, 0.42, 0.015)
  const wood = (k = 1) => f.use('wood', beam, k * f.vary(0.08))
  for (const x of posts) {
    const end = Math.abs(x) > 5
    const edge = (z: number) => roofAt(x, z) - 0.2
    wood()
    f.box(x, 5.7, 0, 0.24, 0.32, 2 * half.z - 0.2, 0.025)
    const crown = roofAt(x, 0) - 0.35
    if (crown > 6.2) {
      wood()
      f.box(x, 6.02, 0, 0.22, crown - 6.02, 0.22, 0.02)
    }
    for (const s of [-1, 1]) {
      wood()
      f.box(x, floor, s * (half.z - 0.3), 0.24, 5.6 - floor, 0.24, 0.02)
      f.box(x, floor, s * (half.z - fin), 0.22, 5.6 - floor, 0.22, 0.02)
      wood()
      f.bar([x, 4.6, s * (half.z - fin)], [x, 5.72, s * (half.z - fin - 1.15)], 0.16, 0.18)
      wood()
      f.bar([x, 6.0, s * 2.2], [x, Math.min(edge(1.4), 8.6), s * 1.2], 0.16, 0.18)
      wood()
      f.bar([x, edge(half.z), s * half.z], [x, edge(0.2), s * 0.2], 0.18, 0.22)
      // The fin: panels on a rail, with a glazed case on each side.
      f.use('plaster', lime)
      f.box(x, floor, s * (half.z - 0.3 - (fin - 0.3) / 2), 0.1, 3.4, fin - 0.35)
      wood()
      f.box(x, 3.45, s * (half.z - fin / 2 - 0.1), 0.16, 0.16, fin, 0.012)
      for (const e of [-1, 1])
        if (!end || e === -Math.sign(x)) showcase(f, x + e * 0.29, s * (half.z - 1.24), e)
    }
  }
  // Purlins from end to end, then the boards of the closed rooms beside.
  for (const z of [-2.3, 0, 2.3]) {
    const y = Math.min(roofAt(posts[3], z), roofAt(0, z)) - 0.28
    wood()
    f.box(0, z ? Math.min(y, 8.2) : 8.2, z, 2 * posts[3], 0.22, 0.18, 0.02)
  }
  for (const s of [-1, 1])
    for (const side of [-1, 1])
      for (let q = 0.7; q < 5.7; q += 0.7) {
        wood(0.95)
        const z0 = (q * roof.side) / roof.front
        if (z0 < 4.2)
          f.bar(
            [side * q, roofAt(q, z0) - 0.17, s * z0],
            [side * q, roofAt(q, 4.5) - 0.17, s * 4.5],
            0.09,
            0.12,
          )
      }
  for (const s of [-1, 1]) {
    const x = s * (posts[3] + 0.09)
    const w = half.z - 0.16
    const door = { half: 1.15, top: 2.65 }
    const outline: P[] = [
      [-w, 0],
      [-door.half, 0],
      [-door.half, door.top],
      [door.half, door.top],
      [door.half, 0],
      [w, 0],
    ]
    const high = (z: number) => roofAt(x, z) - 0.05
    for (let i = 0; i <= 12; i++) outline.push([w - (2 * w * i) / 12, high(w - (2 * w * i) / 12)])
    f.at(x, 0, 0, s > 0 ? -90 : 90, () => {
      // Its face to the hall looks back along -z of this frame.
      f.use('plaster', lime)
      f.slab(outline, -0.05, 0.1, [], true)
      f.use('wood', beam, 0.9)
      for (const e of [-1, 1])
        f.box(e * (door.half + 0.06), floor, -0.06, 0.14, door.top - floor, 0.18, 0.012)
      f.box(0, door.top, -0.06, 2 * door.half + 0.3, 0.16, 0.18, 0.012)
      for (const y of [3.4, 5.7]) f.box(0, y, -0.07, 2 * w, 0.17, 0.1, 0.012)
      for (const q of [-3, -1.5, 1.5, 3]) f.box(q, 3.55, -0.065, 0.14, 2.2, 0.09, 0.01)
      // Glazed doors, shut: the restaurant and the flat are not entered.
      f.at(0, floor, -0.02, 180, () => window(f, -door.half, 0, door.half, door.top - floor, 0, 4, 4))
    })
  }
  stand(f)
}

// A small turned piece: foot, neck, swelling and lip.
const turned = (y: number, h: number, r: number) => {
  const out: number[][] = [[y, r * 0.72]]
  for (let i = 0; i <= 12; i++) {
    const t = i / 12
    out.push([y + 0.015 + (h - 0.015) * t, r * (0.44 + 0.22 * Math.cos(9 * t) + 0.1 * (1 - t))])
  }
  return [...out, [y + h, 0]]
}

// A case of glass on a turned-leg table. What stood in them is only known by
// name: clocks of Lip and Uti, Salins ware, turned wood, paper, spectacles.
function showcase(f: Form, x: number, z: number, side: number) {
  f.at(x, floor, z, side > 0 ? 90 : -90, () => {
    f.use('wood', 0x8a6a45)
    f.box(0, 0.76, 0, 1.12, 0.07, 0.36, 0.01)
    for (const s of [-1, 1])
      for (const t of [-1, 1]) f.box(s * 0.5, 0, t * 0.13, 0.055, 0.76, 0.055, 0.008)
    f.box(0, 0.14, 0, 1.0, 0.04, 0.28, 0.006)
    f.use('plaster', 0xe4dcc8)
    f.box(0, 0.83, 0, 1.06, 0.012, 0.32)
    f.box(0, 1.22, -0.04, 1.02, 0.014, 0.2)
    f.use('wood', 0x8a6a45)
    for (const s of [-1, 1])
      for (const t of [-1, 1]) f.box(s * 0.54, 0.83, t * 0.16, 0.024, 0.8, 0.024, 0.003)
    for (const t of [-1, 1]) f.box(0, 1.61, t * 0.16, 1.1, 0.026, 0.026, 0.003)
    for (const s of [-1, 1]) f.box(s * 0.54, 1.61, 0, 0.026, 0.026, 0.34, 0.003)
    f.use('pane', 0xb8c2c2)
    f.quad([-0.53, 0.84, 0.165], [0.53, 0.84, 0.165], [0.53, 1.61, 0.165], [-0.53, 1.61, 0.165])
    f.quad([-0.53, 1.625, 0.16], [0.53, 1.625, 0.16], [0.53, 1.625, -0.16], [-0.53, 1.625, -0.16])
    const kind = Math.floor(3 * f.random())
    for (const y of [0.845, 1.234])
      for (let i = 0; i < 6; i++) {
        const q = -0.44 + 0.176 * i + 0.03 * (f.random() - 0.5),
          d = -0.03 + 0.04 * (f.random() - 0.5)
        const r = 0.045 + 0.02 * f.random(),
          h = 0.1 + 0.13 * f.random()
        if (kind === 0) {
          // Round clocks on small feet.
          f.use('wood', [0x5b3a22, 0x2f2a26, 0x8f6a3e][i % 3])
          f.box(q, y, d, 1.7 * r, 0.03, 0.05, 0.004)
          f.at(q, y + 0.03 + r * 1.2, d, 0, () => {
            f.at(
              0,
              0,
              0,
              0,
              () => {
                f.use('metal', 0xb79a5c)
                f.lathe(
                  0,
                  0,
                  [
                    [-0.02, 0],
                    [-0.02, r * 1.2],
                    [0.022, r * 1.2],
                    [0.026, r * 1.05],
                  ],
                  20,
                )
                f.use('glaze', 0xf1ede0)
                f.lathe(
                  0,
                  0,
                  [
                    [0.02, r * 1.06],
                    [0.021, 0],
                  ],
                  20,
                )
                f.use('metal', 0x26241f)
                f.box(0, 0.022, -r * 0.35, 0.004, 0.002, r * 0.7)
                f.box(r * 0.22, 0.022, 0, r * 0.45, 0.002, 0.004)
              },
              Math.PI / 2,
            )
          })
        } else if (kind === 1) {
          // Tin-glazed ware: bowls, jugs and plates.
          f.use('glaze', [0xe9e6da, 0xdfe3e0, 0x9fb3c9, 0xe6d9b8][Math.floor(4 * f.random())])
          if (i % 3 === 2)
            f.at(
              q,
              y + r * 1.4,
              d - 0.04,
              0,
              () =>
                f.lathe(
                  0,
                  0,
                  [
                    [0, 0],
                    [0.006, r],
                    [0.022, r * 1.5],
                    [0.017, r * 1.5],
                    [0.012, 0],
                  ],
                  20,
                ),
              1.25,
            )
          else
            f.lathe(
              q,
              d,
              [
                [y, r * 0.55],
                [y + 0.01, r * 0.6],
                [y + h * 0.45, r * (i % 2 ? 1.25 : 1)],
                [y + h * 0.8, r * 0.7],
                [y + h, r * 0.85],
                [y + h, r * 0.75],
                [y + h * 0.8, 0],
              ],
              18,
            )
        } else {
          // Turned boxwood and pipes of briar from the Jura.
          f.use('wood', [0xc79a5e, 0x9a6436, 0x6d3f22][i % 3], f.vary(0.08))
          f.lathe(q, d, turned(y, h, r), 16)
        }
      }
  })
}
// Round bench about a box of green plants in the middle of the hall.
function stand(f: Form) {
  f.use('wood', 0x8a6a45)
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4
    f.at(0.52 * Math.sin(a), floor, 0.52 * Math.cos(a), (-a * 180) / Math.PI, () => {
      f.use('wood', 0x8a6a45, f.vary(0.07))
      f.box(0, 0.4, 0, 0.46, 0.045, 0.34, 0.01)
      f.box(0, 0, 0.08, 0.07, 0.4, 0.07, 0.008)
      f.box(0, 0, -0.18, 0.34, 0.62, 0.04, 0.008)
    })
  }
  f.use('stone', 0x3a3024)
  f.lathe(
    0,
    0,
    [
      [floor + 0.54, 0.34],
      [floor + 0.56, 0],
    ],
    8,
  )
}

// The chimney pot that shows beside the east dormer.
function chimney(f: Form) {
  f.use('brick', 0xb98a72)
  f.box(11.8, 6.03, -1.02, 0.42, 1.62, 0.42, 0.01)
  f.use('stone', 0xc9a08c)
  f.box(11.8, 7.63, -1.02, 0.52, 0.07, 0.52, 0.012)
  f.use('stone', 0xc48873)
  f.lathe(
    11.8,
    -1.02,
    [
      [7.69, 0.17],
      [7.78, 0.15],
      [8.03, 0.13],
      [8.07, 0.16],
      [8.12, 0.16],
      [8.12, 0.11],
      [7.83, 0.1],
      [7.83, 0],
    ],
    16,
  )
}

// The terraces of the restaurant: bowers of lattice with a table in each.
function terrace(f: Form) {
  const { screens, rows, terrace: t } = franche
  for (const s of screens)
    for (const [near, far] of rows) {
      for (const x of s) {
        f.use('wood', blue, f.vary(0.05))
        for (const z of [near, far]) {
          f.box(x, 0, z, 0.09, 2.45, 0.09, 0.01)
          f.box(x, 2.45, z, 0.13, 0.04, 0.13, 0.008)
        }
        for (const y of [0.18, 1.62, 2.34])
          f.box(x, y, (near + far) / 2, 0.055, 0.075, near - far - 0.09, 0.006)
        f.use('wood', pale, f.vary(0.05))
        const long = near - far - 0.1,
          high = 1.37
        const n = 13
        for (const d of [-1, 1])
          for (let i = -6; i < n; i++) {
            // Slanted laths, cut at the frame.
            const a = (long * i) / n
            let [z0, y0, z1, y1] = [a, 0, a + high, high]
            if (z0 < 0) [y0, z0] = [-z0, 0]
            if (z1 > long) [y1, z1] = [high - (z1 - long), long]
            if (z1 - z0 < 0.05) continue
            const q = (v: number) => (d > 0 ? near - 0.05 - v : far + 0.05 + v)
            f.bar([x + d * 0.012, 0.25 + y0, q(z0)], [x + d * 0.012, 0.25 + y1, q(z1)], 0.012, 0.03)
          }
      }
      f.use('wood', blue)
      for (const z of [near - 0.1, (near + far) / 2, far + 0.1])
        f.box((s[0] + s[5]) / 2, 2.38, z, s[5] - s[0] + 0.5, 0.09, 0.06, 0.008)
      for (let i = 1; i < s.length; i++) table(f, (s[i] + s[i - 1]) / 2, (near + far) / 2)
    }
  // Low walls of brick edge the beds under the hedges.
  f.use('stone', 0xb9b09d)
  for (const s of [-1, 1]) {
    f.box(s * (t.outer + 0.42), -0.05, (t.near + t.far) / 2, 0.1, 0.17, t.near - t.far + 0.9, 0.01)
    f.box((s * (t.outer + t.inner)) / 2, -0.05, t.far - 0.42, t.outer - t.inner + 0.9, 0.17, 0.1, 0.01)
  }
}
function table(f: Form, x: number, z: number) {
  f.use('metal', 0x6a6c66)
  f.lathe(
    x,
    z,
    [
      [0, 0.24],
      [0.03, 0.22],
      [0.05, 0.04],
      [0.68, 0.03],
      [0.7, 0.12],
    ],
    14,
  )
  f.use('plaster', 0xf2efe6)
  f.lathe(
    x,
    z,
    [
      [0.56, 0.46],
      [0.7, 0.41],
      [0.735, 0.4],
      [0.74, 0.39],
      [0.74, 0],
    ],
    28,
    0.035,
    9,
  )
  f.use('glaze', 0x7d9ac0)
  f.lathe(
    x + 0.05,
    z - 0.04,
    [
      [0.74, 0.03],
      [0.8, 0.05],
      [0.87, 0.025],
      [0.9, 0.032],
      [0.9, 0],
    ],
    12,
  )
  chair(f, x, z + 0.72, 180 + 12 * (f.random() - 0.5), blue)
  chair(f, x, z - 0.72, 12 * (f.random() - 0.5), blue)
}

export function francheHouse() {
  const f = new Form(1970)
  for (const turn of [-90, 90])
    f.at(0, 0, 0, turn, () => {
      longSlope(f)
      endWall(f)
    })
  for (const turn of [0, 180])
    f.at(0, 0, 0, turn, () => {
      shortSlope(f)
      front(f)
      hallFront(f)
    })
  peak(f)
  hall(f)
  chimney(f)
  terrace(f)
  return f
}
