// Arthur Goldscheider's shop for La Stèle and L'Évolution, after A47970: a tall
// glass front between stepped pylons, and a splayed porch on each side. Local x
// runs north along the front and z toward the avenue. The south side mirrors
// the north one. A45591S shows the long lean-to behind the porch, roofed in
// seamed metal, and the aerial how it wraps round the back.
import { mast } from '../../kit/flags/mast.ts'
import * as T from 'three'
import type { Place } from '../../world/model.ts'
import { both, box, group, relief, sized } from '../../kit/kit.ts'
import { hangPane } from '../bridge/shops/shopPanes.ts'
import { fuse, painted, slab, softSlab, turned, type V3 } from '../../kit/southKit.ts'
import { heap } from '../../plants/flowerBeds.ts'
import { cloud, mix, shade } from './plumet.ts'
import { porchDoor, porchGlass, porchWall } from './goldscheiderPorch.ts'
import { words } from './gardenPavilions.ts'
import { bar, facet } from './diamantaires.ts'
import { ahead, nameBox, shop } from './goldscheiderSites.ts'
import { goldscheiderWindow, room } from './goldscheiderWindow.ts'

const wall = 0xf3eee4,
  metal = 0x8d8f90,
  iron = 0xb7b2a6,
  step = 0.12,
  s = Math.SQRT1_2
// Where the splay of the porch leaves the front, in x and z.
const splay: [number, number] = [3.86, -0.2]
const lights = [-2.8, -2.36, -1.88, -1.42, -0.96]

function prism(points: [number, number][], y: number, h: number, paint: number) {
  // Ground plan in x and z, raised from y.
  const q = new T.Shape(points.map(([x, z]) => new T.Vector2(x, -z)))
  return painted(
    new T.ExtrudeGeometry(q, { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y, 0),
    paint,
  )
}
const mirror = (points: [number, number][], i: number) =>
  points.map(([x, z]): [number, number] => [i * x, z])

function hull() {
  const { half, wide, hall, deep } = shop
  const parts: T.BufferGeometry[] = []
  const add = (...q: T.BufferGeometry[]) => parts.push(...q)
  // Hall with a flat parapet, which ends under the metal beam. A45591S.
  const top = 5.38
  const body = hall - 0.55
  // Hollow behind the glass: goldscheiderWindow.ts lines the room.
  // A gap of 3 cm keeps the two surfaces apart.
  const gap = 0.03,
    rear = room.back - gap,
    head = room.ceiling + gap,
    foot = room.floor - gap,
    inside = room.front - rear,
    side = half - room.half - gap
  add(
    slab(0, 0, rear - (body - inside) / 2, 2 * half, top, body - inside, wall),
    slab(0, head, room.front - inside / 2, 2 * half, top - head, inside, wall),
    slab(0, 0, room.front - inside / 2, 2 * half, foot, inside, wall),
    ...both.map((i) =>
      slab(i * (half - side / 2), foot, room.front - inside / 2, side, head - foot, inside, wall),
    ),
  )
  add(softSlab(0, top, -0.55 - body / 2, 2 * half + 0.06, 0.08, body + 0.06, shade(wall, 0.92)))
  // Metal beam over the glass with its stepped ends.
  add(softSlab(0, 5.61, -0.1, 6, 0.26, 0.3, metal))
  for (const i of both)
    add(
      softSlab(i * 3.2, 5.45, -0.14, 0.7, 0.41, 0.36, metal),
      softSlab(i * 3.55, 5.45, -0.45, 0.3, 0.35, 0.28, shade(metal, 0.85)),
    )
  // Behind the beam a sheet-metal roof falls to the back, under the parapet
  // after 3.5 m. A45591S shows its dark end as a wedge.
  for (const [q, c] of [
    [
      [
        [3.3, 5.43, -0.25],
        [3.3, 5.43, -3.9],
        [3.3, 5.84, -0.25],
      ],
      0x5d6062,
    ],
    [
      [
        [-3.3, 5.43, -3.9],
        [-3.3, 5.43, -0.25],
        [-3.3, 5.84, -0.25],
      ],
      0x5d6062,
    ],
    [
      [
        [-3.3, 5.84, -0.25],
        [3.3, 5.84, -0.25],
        [3.3, 5.43, -3.9],
        [-3.3, 5.43, -3.9],
      ],
      0x77797a,
    ],
  ] as [V3[], number][])
    add(facet(q, c))
  // Apron walls and sills either side of the door.
  for (const i of both) {
    add(
      slab(i * 1.88, 0, -0.12, 1.95, 1.14, 0.5, wall),
      softSlab(i * 1.86, 1.12, 0.02, 1.9, 0.18, 0.4, 0xfbf7ee),
    )
    // Pylon in three depths, the outer strip stopping at 3.95 m.
    add(
      softSlab(i * 2.9, 0, -0.1, 0.25, 5.42, 0.36, wall),
      softSlab(i * 3.25, 0, 0, 0.58, 5.38, 0.76, wall),
    )
    add(
      softSlab(i * 3.48, 0, -0.08, 0.3, 5.38, 0.66, wall),
      softSlab(i * 3.6, 0, -0.12, 0.26, 3.95, 0.56, wall),
    )
    // The name on two faces of a dark box.
    add(slab(i * nameBox.x, nameBox.y, nameBox.z, nameBox.wide, nameBox.high, nameBox.wide, 0x2b2c2d))
    // Side wing with the corner cut for the porch.
    const a = splay,
      b: [number, number] = [wide, a[1] - (wide - a[0])]
    const n = (u: number, d: number): [number, number] => [a[0] + u * s - d * s, a[1] - u * s - d * s]
    // Two cheeks and the head leave the recess open.
    const back: [number, number] = [wide, -deep]
    const far = b[1]
    add(prism(mirror([[3.4, a[1]], a, n(0.8, 0), n(0.8, 0.85), [3.4, -2]], i), 0, 3.5, wall))
    add(prism(mirror([n(3.5, 0.85), n(3.5, 0), b, [wide, far - 0.9]], i), 0, 3.5, wall))
    add(
      prism(
        mirror([[3.4, -2.2], n(0.8, 0.85), n(3.5, 0.85), [wide, far - 0.9], back, [3.4, -deep]], i),
        0,
        3.5,
        wall,
      ),
    )
    add(prism(mirror([n(0.8, 0), n(3.5, 0), n(3.5, 0.85), n(0.8, 0.85)], i), 3, 0.5, wall))
    // Canted head of the opening.
    for (const e of both) {
      const u = 2.15 + e * 1.35
      const p = [n(u, 0), n(u - e * 0.56, 0), n(u - e * 0.56, 0.85), n(u, 0.85)].map(
        ([x, z]): [number, number] => [i * x, z],
      )
      const [A, B, C, D] = p
      const face: V3[] = [
        [A[0], 2.36, A[1]],
        [B[0], 3, B[1]],
        [A[0], 3, A[1]],
      ]
      const under: V3[] = [
        [A[0], 2.36, A[1]],
        [D[0], 2.36, D[1]],
        [C[0], 3, C[1]],
        [B[0], 3, B[1]],
      ]
      for (const q of [face, under]) add(facet(q, wall), facet([...q].reverse(), wall))
    }
    // Low plinth and a gutter board.
    add(softSlab(i * (wide - 0.01), 0, (far - deep) / 2, 0.06, 0.4, deep + far, shade(wall, 0.86)))
    add(softSlab(i * wide, 3.44, (far - deep) / 2, 0.14, 0.1, deep + far, shade(wall, 0.9)))
    // Two flat strips up the side wall, and the downpipe by the porch.
    for (const [z, d] of [
      [-3.9, 0.26],
      [-6.95, 0.33],
    ])
      add(slab(i * (wide + 0.005), 0.4, z, 0.04, 3.04, d, shade(wall, 0.96)))
    // Grey foot of the splayed wall. A47970.
    for (const [u, w] of [
      [0.4, 0.8],
      [3.88, 0.76],
    ]) {
      const [x, z] = n(u, 0)
      add(
        painted(
          new T.BoxGeometry(w, 0.4, 0.016).rotateY((i * Math.PI) / 4).translate(i * x, 0.2, z),
          shade(wall, 0.85),
        ),
      )
    }
    add(
      turned(
        [
          [0.04, 0.05],
          [0.04, 3.4],
          [0.065, 3.41],
          [0.065, 3.46],
        ],
        10,
        0xcfc9bb,
      ).translate(i * (wide + 0.07), 0, far - 0.2),
    )
    for (const y of [0.7, 1.9, 3.1])
      add(slab(i * (wide + 0.05), y, far - 0.2, 0.12, 0.03, 0.1, 0xb9b3a5))
    const mid = n(2.13, 0)
    add(
      painted(
        new T.BoxGeometry(4.35, 0.075, 0.07)
          .rotateY((i * Math.PI) / 4)
          .translate(i * mid[0], 3.49, mid[1]),
        shade(wall, 0.9),
      ),
    )
    // One slope of slates over the porch, up to a white parapet. A45591S.
    const apex: V3 = [i * half, 4.66, far - 0.06],
      A: V3 = [i * 3.74, 3.55, -0.02],
      B: V3 = [i * (wide + 0.06), 3.55, far - 0.04]
    // Small slates 11 cm to the weather. Each course has a butt edge, so a low
    // eye sees slate and not the gap under it.
    const slate = (f: V3, g: V3) => {
      const rows = 33,
        eave = Math.hypot(g[0] - f[0], g[2] - f[2])
      const at = (t: number, v: number, lift: number): V3 => {
        const p = f.map((q, k) => q + (apex[k] - q) * t),
          q = g.map((q, k) => q + (apex[k] - q) * t)
        return [p[0] + (q[0] - p[0]) * v, p[1] + (q[1] - p[1]) * v + lift, p[2] + (q[2] - p[2]) * v]
      }
      const side = (q: V3[]) => (i > 0 ? q : q.reverse())
      for (let k = 0; k < rows; k++) {
        const [t0, t1] = [k / rows, (k + 1) / rows]
        const across = eave * (1 - t0)
        const cuts = [0]
        for (let x = k % 2 ? 0.1 : 0.2; x < across - 0.05; x += 0.2) cuts.push(x / across)
        cuts.push(1)
        for (let j = 1; j < cuts.length; j++) {
          const [a, b] = [cuts[j - 1], cuts[j]]
          const up = 0.006 + 0.002 * cloud(k * 5.1 + j * 3.7, j * 2.3)
          const tone = mix(0x7d7e80, 0xb3b1ac, 0.15 + 0.7 * cloud(k * 2.3 + j * 7.1, j * 1.7 + k))
          add(facet(side([at(t0, a, up), at(t0, b, up), at(t1, b, 0.002), at(t1, a, 0.002)]), tone))
          add(facet(side([at(t0, a, 0), at(t0, b, 0), at(t0, b, up), at(t0, a, up)]), shade(tone, 0.95)))
        }
      }
      // Lead along the wall.
      add(bar([f[0], f[1] + 0.02, f[2]], [apex[0], apex[1] + 0.02, apex[2]], 0.06, 0x8b8b89, 0.03))
    }
    slate(A, B)
    // An upright wall parts it from the lean-to and follows the slope.
    const crest = new T.Shape(
      [
        [3.4, 3.4],
        [wide + 0.1, 3.4],
        [wide + 0.1, 3.7],
        [half + 0.02, 4.86],
        [3.4, 4.86],
      ].map(([x, y]) => new T.Vector2(x, y)),
    )
    const crested = new T.ExtrudeGeometry(crest, { depth: 0.22, bevelEnabled: false }).translate(
      0,
      0,
      far - 0.26,
    )
    if (i < 0) crested.rotateY(Math.PI).translate(0, 0, 2 * far - 0.3)
    add(painted(crested, wall))
    // Step before the porch.
    const m = n(2.15, -0.35)
    add(
      painted(
        new T.BoxGeometry(3.4, step, 0.7).rotateY((i * Math.PI) / 4).translate(i * m[0], step / 2, m[1]),
        0xcfc8b9,
      ),
    )
  }
  add(softSlab(0, 0, 0.55, 2.2, step, 1.1, 0xcfc8b9))
  leanTo(add)
  return fuse(...parts)
}

// Pale sheet metal in three slopes with standing seams 41 cm apart, dark along
// the ridge and the gutter. A45591S.
function leanTo(add: (...q: T.BufferGeometry[]) => void) {
  const { half, wide, hall, deep } = shop
  const [low, high, out] = [3.5, 4.64, wide + 0.12]
  const sheet = 0xc9c6b8,
    seam = 0x77766e
  // One slope: the ridge from a to b, the eave from c to d, seams running down.
  const slope = (a: V3, b: V3, c: V3, d: V3) => {
    const along = Math.hypot(d[0] - c[0], d[2] - c[2]),
      n = Math.round(along / 0.385)
    const step3: V3 = [(d[0] - c[0]) / n, 0, (d[2] - c[2]) / n]
    const ridge = Math.hypot(b[0] - a[0], b[2] - a[2])
    const start = ((a[0] - c[0]) * (d[0] - c[0]) + (a[2] - c[2]) * (d[2] - c[2])) / along
    // Head of the seam that starts t metres along the eave: on the ridge or on a hip.
    const head = (t: number): V3 => {
      const foot: V3 = [c[0] + (d[0] - c[0]) * (t / along), low, c[2] + (d[2] - c[2]) * (t / along)]
      const rise = Math.min(
        1,
        start > 0.01 ? t / start : 1,
        along - start - ridge > 0.01 ? (along - t) / (along - start - ridge) : 1,
      )
      const run: V3 = [
        a[0] - c[0] - ((d[0] - c[0]) * start) / along,
        high - low,
        a[2] - c[2] - ((d[2] - c[2]) * start) / along,
      ]
      return [foot[0] + run[0] * rise, foot[1] + run[1] * rise, foot[2] + run[2] * rise]
    }
    for (let k = 0; k < n; k++) {
      const t = (k * along) / n,
        T1 = ((k + 1) * along) / n
      const p: V3 = [c[0] + step3[0] * k, low, c[2] + step3[2] * k],
        q: V3 = [p[0] + step3[0], low, p[2] + step3[2]]
      const [h, H] = [head(t), head(T1)]
      const tone = mix(shade(sheet, 0.93), shade(sheet, 1.04), cloud(k * 1.7, along))
      add(facet([p, q, H], tone))
      if (Math.hypot(h[0] - p[0], h[2] - p[2]) > 0.02) add(facet([p, H, h], tone))
      if (k) add(bar([p[0], p[1] + 0.02, p[2]], [h[0], h[1] + 0.02, h[2]], 0.035, seam, 0.05))
    }
    add(bar([a[0], a[1] + 0.03, a[2]], [b[0], b[1] + 0.03, b[2]], 0.09, seam, 0.07))
    add(bar([c[0], c[1] - 0.03, c[2]], [d[0], d[1] - 0.03, d[2]], 0.1, seam, 0.1))
  }
  const [r, e] = [half + 0.02, wide - splay[0] - splay[1] + 0.14]
  slope([r, high, -e], [r, high, -hall], [out, low, -e], [out, low, -deep - 0.12])
  slope([-r, high, -hall], [-r, high, -e], [-out, low, -deep - 0.12], [-out, low, -e])
  slope([r, high, -hall], [-r, high, -hall], [out, low, -deep - 0.12], [-out, low, -deep - 0.12])
  for (const i of both)
    add(bar([i * r, high + 0.03, -hall], [i * out, low + 0.03, -deep - 0.12], 0.09, seam, 0.07))
}

function frontFrame() {
  const parts: T.BufferGeometry[] = []
  const add = (...q: T.BufferGeometry[]) => parts.push(...q)
  add(slab(0, 2.86, 0.03, 1.94, 0.1, 0.12, metal), slab(0, 5.56, 0, 5.64, 0.06, 0.1, metal))
  // Pane joints step down from the middle light to the edge.
  const joints = [
    [3.72, 2.27],
    [3.93, 2.47],
    [4.14, 2.69],
    [4.35, 2.9],
  ]
  for (const i of both) {
    lights.forEach((x, k) =>
      add(slab(i * x, 1.28, 0, k === 4 ? 0.13 : 0.045, 4.3, k === 4 ? 0.12 : 0.07, metal)),
    )
    joints.forEach((q, k) =>
      q.forEach((y) =>
        add(slab((i * (lights[k] + lights[k + 1])) / 2, y, -0.005, 0.42, 0.016, 0.03, 0xd7d6cf)),
      ),
    )
    add(slab(i * 1.88, 1.28, 0, 1.9, 0.04, 0.08, metal))
    add(slab(i * 0.46, 2.94, 0, 0.045, 2.64, 0.07, metal))
    add(
      slab(i * 0.23, 4.76, -0.005, 0.42, 0.016, 0.03, 0xd7d6cf),
      slab(i * 0.68, 4.56, -0.005, 0.38, 0.016, 0.03, 0xd7d6cf),
    )
  }
  add(slab(0, 2.94, 0, 0.045, 2.64, 0.07, metal))
  return fuse(...parts)
}
function frontGlass() {
  const g = slab(0, 2.94, -0.03, 5.6, 2.66, 0.02, (_x, y) => mix(0x5a6064, 0xaeb2b2, (y - 2.9) / 1.4))
  g.name = 'glazed window, atelier'
  return g
}

// Wrought doors. The right leaf is read stroke by stroke from the plate, and
// the left one is its mirror.
function doors() {
  const parts: T.BufferGeometry[] = []
  const z = 0.06
  for (const i of both) {
    const line = (x: number, y: number, X: number, Y: number, w = 0.02) =>
      parts.push(bar([i * x, y, z], [i * X, Y, z], w, iron, 0.022))
    const curl = (x: number, y: number, r: number, from = 0, turn = Math.PI * 2) => {
      // One spiral stroke, closing on its centre.
      let last: V3 | undefined
      const n = 22
      for (let k = 0; k <= n; k++) {
        const t = k / n,
          a = from + i * turn * 1.7 * t,
          q = r * (1 - 0.72 * Math.max(0, t - 0.5) * 2)
        const p: V3 = [i * x + q * Math.cos(a), y + q * Math.sin(a), z]
        if (last) parts.push(bar(last, p, 0.013, iron, 0.02))
        last = p
      }
    }
    const fan = (x: number, y: number, r: number) => {
      for (const q of [r, r * 0.55]) {
        const g = new T.TorusGeometry(q, 0.007, 4, 10, Math.PI).rotateZ(Math.PI).translate(i * x, y, z)
        parts.push(painted(g, iron))
      }
    }
    line(0.03, 0.27, 0.03, 2.74, 0.05)
    line(0.87, 0.27, 0.87, 2.74, 0.03)
    line(0.03, 2.74, 0.87, 2.74, 0.03)
    // Four wedges stacked down the leaf, each narrower and nearer the stile.
    line(0.06, 2.72, 0.54, 1.8)
    line(0.84, 2.72, 0.54, 1.8)
    line(0.2, 1.8, 0.71, 1.8)
    line(0.04, 2.3, 0.2, 1.8)
    line(0.2, 1.8, 0.36, 1.3)
    line(0.54, 1.8, 0.36, 1.3)
    line(0.12, 1.3, 0.54, 1.3)
    line(0.04, 1.63, 0.2, 0.78)
    line(0.36, 1.3, 0.2, 0.78)
    line(0.06, 0.78, 0.36, 0.78)
    line(0.21, 0.78, 0.07, 0.27)
    line(0.06, 1.0, 0.08, 0.27, 0.014)
    line(0.71, 2.31, 0.86, 2.31)
    for (const [x, y] of [
      [0.71, 2.31],
      [0.54, 1.8],
      [0.38, 1.3],
      [0.21, 0.78],
    ])
      line(x, y, x, 0.27)
    for (const [x, y, Y] of [
      [0.74, 2.45, 2.31],
      [0.78, 2.56, 2.31],
      [0.82, 2.68, 2.31],
      [0.59, 1.98, 1.8],
      [0.63, 2.1, 1.8],
      [0.67, 2.2, 1.8],
      [0.42, 1.48, 1.3],
      [0.46, 1.6, 1.3],
      [0.5, 1.7, 1.3],
      [0.25, 0.95, 0.78],
      [0.29, 1.07, 0.78],
      [0.33, 1.19, 0.78],
      [0.12, 0.45, 0.27],
      [0.16, 0.6, 0.27],
    ])
      line(x, y, x, Y, 0.011)
    for (const [x, y, r, a] of [
      [0.24, 2.66, 0.075, 3],
      [0.41, 2.6, 0.105, 2],
      [0.59, 2.66, 0.08, 3],
      [0.74, 2.66, 0.065, 1],
      [0.48, 2.39, 0.1, 2],
      [0.63, 2.47, 0.07, 4],
      [0.57, 2.24, 0.1, 0],
      [0.42, 2.24, 0.06, 2],
      [0.52, 2.03, 0.085, 1],
    ] as const)
      curl(x, y, r, a)
    for (const [x, y, r] of [
      [0.32, 2.72, 0.09],
      [0.5, 2.72, 0.08],
      [0.67, 2.72, 0.08],
      [0.39, 1.79, 0.11],
      [0.26, 1.29, 0.09],
      [0.13, 0.77, 0.06],
    ])
      fan(x, y, r)
    for (const [x, y] of [
      [0.36, 1.62],
      [0.3, 1.5],
      [0.24, 1.12],
      [0.21, 1.0],
    ])
      line(x, y, x + 0.07, y + 0.1, 0.012)
    // Kick plate and frame.
    parts.push(
      slab(i * 0.45, 0.12, 0.05, 0.84, 0.16, 0.05, 0x9d9b94),
      slab(i * 0.91, 0.12, 0.03, 0.08, 2.76, 0.12, 0x5d6062),
    )
  }
  return fuse(...parts)
}
function doorGlass() {
  const g = slab(0, 0.2, 0, 1.8, 2.64, 0.02, (x, y) =>
    mix(0x1c2128, 0x4b5259, 0.35 * y - 0.2 + 0.25 * x),
  )
  g.name = 'glazed window, atelier door'
  return g
}

export function goldscheider(_p: Place) {
  const whole = (key: string, make: () => T.BufferGeometry, x = 0, y = 0, z = 0, bearing = 0) =>
    relief('goldscheider-' + key, make, x, y, z, 1, 1, 1, 0xffffff, bearing)
  sized(shop.scale, () =>
    group(ahead / shop.scale, 0, 0, 270, () => {
      whole('hull', hull)
      whole('frame', frontFrame)
      whole('glass', frontGlass)
      goldscheiderWindow()
      whole('doors', doors)
      whole('door-glass', doorGlass)
      for (const i of both) {
        // Two long pale flags, A47970. Nothing on them can be made out: the left one
        // hangs limp and the right one moved.
        mast(
          { height: 3.76, foot: 0.045, tip: 0.035, colour: 0xe6e1d4, end: 'cap', cleat: 0.3 },
          i * 3.37,
          5.3,
          0.4,
          {
            kind: 'calm',
            design: 'pale',
            drop: 0.12,
            size: 0.5,
          },
        )
        // Middle of the recess, 2.15 m along the splay and 0.84 m in.
        const x = i * (splay[0] + 2.15 * s - 0.84 * s),
          z = splay[1] - 2.15 * s - 0.84 * s
        const turn = i > 0 ? 315 : 45
        whole('porch', porchWall, x, 0, z, turn)
        whole('porch-door' + i, () => porchDoor(i), x, 0.1, z, turn)
        whole('porch-glass', porchGlass, x, 0.1, z, turn)
        hangPane(x + i * 0.03 * s, 1.3, z + 0.03 * s, 1.5, 2.1, turn)
        // A bank of round pale heads against each pylon, low towards the street,
        // in a shaggy rim of grass. A47970 shows heads 5 to 13 cm across. China
        // asters or dwarf dahlias, too small in the plate to tell.
        const asters = [0xf1ece6, 0xe9e2ec, 0xf4efe6, 0xe2d3df, 0xefe4e0]
        box(i * 2.42, 0, 1, 2.9, 0.07, 1.36, 0x33291c)
        heap('aster', i * 2.42, 0.86, 2.3, 0.95, {
          y: 0.06,
          tall: 0.92,
          size: 0.85,
          step: 0.27,
          power: 3,
          dome: 0.45,
          colours: asters,
        })
        heap('aster', i * 2.42, 1.4, 2.5, 0.42, {
          y: 0.05,
          tall: 0.5,
          size: 0.7,
          step: 0.25,
          power: 3,
          colours: asters,
        })
        for (const [w, d, v] of [
          [3.3, 0.42, 1.72],
          [0.42, 1.3, 1.0],
        ] as const)
          for (const s of w > 1 ? [0] : [-1, 1])
            heap('rough', i * 2.42 + s * 1.5, v, w, d, {
              y: 0.04,
              tall: 1.25,
              size: 0.8,
              step: 0.12,
              dome: 0.2,
            })
      }
    }),
  )
  return true
}
