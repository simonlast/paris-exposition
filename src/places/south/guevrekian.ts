// The garden of water and light by Gabriel Guévrékian, in the triangle between the curved walk
// and the road to the western gate. Four three-cornered pools step down round a ball of
// leaded glass by Barillet, beds fold like paper round them, and a wall of small triangles
// fades from white to red behind. Places and heights are in guevrekianPlan.ts.
import * as T from 'three'
import { grow, type Seedling, type Species } from '../../plants/bedding.ts'
import { grassGround, looseHedge, sheet as ground, turfed } from '../../plants/gardens.ts'
import { finish, group, groundForm, relief } from '../../kit/kit.ts'
import { dice, fuse, painted, slab, sown } from '../../kit/southKit.ts'
import {
  ball,
  bare,
  beds,
  block,
  corner,
  fence,
  half,
  lamp,
  leg,
  levels,
  openings,
  plane,
  stand,
  wall,
  well,
  type Bed,
  type UV,
} from './guevrekianPlan.ts'
import { traced } from './guevrekianGlass.ts'
import { cloud, mix, noise } from './plumet.ts'

const white = 0xeee5d4
const cement = 0xe2d9c7
const red = 0xbe6e50
const blue = 0x6484c2
const pink = 0xc98370
const lead = 0x34343a
const whole = (key: string, make: () => T.BufferGeometry) =>
  relief('guevrekian-' + key, make, 0, 0, 0, 1, 1, 1, 0xffffff)
// The kit throws mud on the foot of every wall in the street, which would lie as a band
// across walls that go down into the water. A name that begins 'indoors' keeps its paint.
const weatherless = (key: string, make: () => T.BufferGeometry) =>
  whole(key, () => {
    const g = make()
    g.name = 'indoors ' + key
    return g
  })
const turned = (line: UV[]): UV[] => line.map(([u, v]): UV => [v, u]).reverse()

// Upright walls on an outline, with a top. `tones` gives a color for the side after each corner.
function prism(line: UV[], low: number, high: number, top: number, tones: number | number[]) {
  const parts: T.BufferGeometry[] = [flat(line, high, top)]
  // Sides face outwards when the outline runs clockwise seen from above, x east and z south.
  const way = Math.sign(
    line.reduce((s, [u, v], i) => {
      const [a, b] = line[(i + 1) % line.length]
      return s + u * b - a * v
    }, 0),
  )
  line.forEach(([u, v], i) => {
    const [a, b] = line[(i + 1) % line.length]
    const n = Math.max(1, Math.round(Math.hypot(a - u, b - v) / 0.05)),
      rows = Math.max(1, Math.round((high - low) / 0.12))
    const tone = typeof tones === 'number' ? tones : tones[i]
    const xyz: number[] = [],
      index: number[] = []
    for (let k = 0; k <= n; k++)
      for (let q = 0; q <= rows; q++) {
        xyz.push(u + ((a - u) * k) / n, low + ((high - low) * q) / rows, v + ((b - v) * k) / n)
        if (k === n || q === rows) continue
        const j = k * (rows + 1) + q,
          o = j + rows + 1
        index.push(...(way > 0 ? [j, j + 1, o, j + 1, o + 1, o] : [j, o, j + 1, j + 1, o, o + 1]))
      }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
    g.setIndex(index)
    g.computeVertexNormals()
    parts.push(painted(g, (x, y, z) => worn(tone, x, y, z, high)))
  })
  return fuse(...parts)
}
function flat(line: UV[], y: number, tone: number) {
  return painted(
    ground(line, () => y, 0.09),
    (x, _y, z) => worn(tone, x, y, z),
  )
}
// One season of use, as A47133S shows it: cloud cement, brown runs below the rims, a
// dark line where the water stood, and corners knocked down to the coarse core.
function worn(tone: number, x: number, y: number, z: number, high?: number) {
  const s = x - z,
    blot = cloud(s * 1.1 + 5, y * 2.6 + (x + z) * 0.9)
  let c = mix(tone, 0x6f6455, 0.17 * step(0.42, 0.78, blot))
  c = mix(c, 0xe9dfcd, 0.2 * step(0.5, 0.8, cloud(s * 2.3 + 40, y * 3 + 2 * x)))
  c = mix(c, 0x5d5346, 0.17 * step(0.6, 0.82, cloud(s * 7.1, (x + z) * 7.1 + y * 6)))
  if (high === undefined) return c
  const down = high - y
  const run = step(0.5, 0.85, noise(s * 9.3, 0.7 * y + 3)) * Math.exp(-down * 2.2)
  c = mix(c, 0x574a3c, 0.22 * run)
  c = mix(c, 0x55493b, 0.28 * step(0.45, 0.8, cloud(s * 6 + 9, y * 8)) * Math.exp(-down * 22))
  const wet = Math.min(
    ...[levels.back, levels.middle, levels.side].map((w) => (y > w - 0.05 ? Math.abs(y - w - 0.02) : 9)),
  )
  return mix(c, 0x453f2e, 0.3 * Math.exp(-wet * 26) * (0.5 + 0.5 * noise(s * 5, 2)))
}
const step = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

const inner = leg - wall * Math.SQRT2
// What the lower basin on the east has. The one on the south mirrors it.
const lower = {
  wall: [
    [half, wall],
    [half + wall, wall],
    [half + wall, inner - half - wall],
    [half, inner - half],
  ] as UV[],
  water: [
    [half + wall, wall],
    [inner - wall, wall],
    [half + wall, inner - half - wall],
  ] as UV[],
  foot: [
    [half + wall, wall],
    [inner - wall, wall],
    [inner - wall - 0.24, wall + 0.1],
    [half + wall + 0.1, wall + 0.1],
  ] as UV[],
  side: [
    [half + wall, wall],
    [half + wall + 0.1, wall + 0.1],
    [half + wall + 0.1, inner - half - wall - 0.24],
    [half + wall, inner - half - wall],
  ] as UV[],
}
const front = half + wall * 1.35
const middle: UV[] = [
  [front - wall, wall],
  [half, wall],
  [half, inner - half],
  [inner - half, half],
  [wall, half],
  [wall, front - wall],
]
function pools() {
  const { rim, low, ledge, foot, floor } = levels
  const north: UV[] = [
    [0, 0],
    [leg, 0],
    [inner - wall, wall],
    [wall, wall],
  ]
  finish('coat', () => {
    weatherless('rims', () => {
      const parts = [
        // The long sides, pale round the upper pool and red above the lower ones.
        prism(
          [
            [0, 0],
            [half, 0],
            [half, wall],
            [wall, wall],
          ],
          floor,
          rim,
          white,
          cement,
        ),
        prism(
          [
            [half, 0],
            [leg, 0],
            [inner - wall, wall],
            [half, wall],
          ],
          floor,
          rim,
          white,
          [cement, cement, red, red],
        ),
        prism(
          [
            [leg, 0],
            [0, leg],
            [wall, inner - wall],
            [inner - wall, wall],
          ],
          floor,
          rim,
          white,
          cement,
        ),
      ]
      for (const g of parts.slice(0, 2)) parts.push(mirrored(g))
      return fuse(...parts)
    })
    weatherless('steps', () => {
      const upper: UV[] = [
        [front - wall, wall],
        [front, wall],
        [wall, front],
        [wall, front - wall],
      ]
      const parts = [
        prism(upper, floor, rim, white, cement),
        // The ledge before it, pink like the inside of the middle pool.
        prism(
          [
            [half, front + wall - half],
            [half, front + wall + 0.14 - half],
            [front + wall + 0.14 - half, half],
            [front + wall - half, half],
          ],
          floor,
          ledge,
          pink,
          pink,
        ),
      ]
      const pair = [
        prism(lower.wall, floor, low, white, [cement, blue, cement, pink]),
        prism(lower.foot, floor, foot, white, cement),
        prism(lower.side, floor, foot, white, cement),
      ]
      return fuse(...parts, ...pair, ...pair.map(mirrored))
    })
    weatherless('stand', plinth)
    for (const mirror of [false, true])
      weatherless('block' + (mirror ? '-south' : ''), () => (mirror ? mirrored(end()) : end()))
  })
  whole('water', () => {
    const at = (line: UV[], y: number) => {
      const g = flat(line, y, 0x131b1b)
      return painted(g, 0x131b1b)
    }
    const side = at(lower.water, levels.side)
    const g = fuse(
      at(
        [
          [wall, wall],
          [front - wall, wall],
          [wall, front - wall],
        ],
        levels.back,
      ),
      at(middle, levels.middle),
      side,
      mirrored(side),
    )
    g.name = 'glazed-water guevrekian'
    return g
  })
  whole('pipes', () => {
    const parts: T.BufferGeometry[] = []
    const pipe = (x: number, y: number, z: number, a: number) =>
      parts.push(
        painted(
          new T.CylinderGeometry(0.014, 0.014, 0.42, 8)
            .rotateZ(Math.PI / 2)
            .translate(0.17, 0, 0)
            .rotateY(-a)
            .translate(x, y, z),
          0x6e3a2c,
        ),
      )
    for (const s of [-1, 1])
      for (const k of [-1, 0, 1]) {
        const t = (front + wall) / 2 + s * (1.5 + 0.1 * k)
        pipe(t, 0.02, front + wall - t, Math.PI / 4)
        const w = 2.95 + 0.1 * k
        if (s > 0) pipe(half + wall, low - 0.09, w, 0)
        else pipe(w, low - 0.09, half + wall, Math.PI / 2)
      }
    const g = fuse(...parts)
    g.name = 'cast pipes'
    return g
  })
}
// The same part across the line u = v.
function mirrored(g: T.BufferGeometry) {
  const m = g.clone()
  const { position: p, normal: n } = m.attributes
  for (const a of [p, n])
    for (let i = 0; i < a.count; i++) {
      const [x, z] = [a.getX(i), a.getZ(i)]
      a.setX(i, z)
      a.setZ(i, x)
    }
  const index = m.index!
  for (let i = 0; i < index.count; i += 3) {
    const b = index.getX(i + 1)
    index.setX(i + 1, index.getX(i + 2))
    index.setX(i + 2, b)
  }
  return m
}
// The red block under the ball, set in the upper wall, with its painted words. Six pairs of
// lines can be counted, but no letter of them can be read, so they are short strokes.
function plinth() {
  const { wide, from, to, top } = stand
  const parts = [
    slab(0, levels.floor, (from + to) / 2, wide, top - 0.03 - levels.floor, to - from, (x, y, z) =>
      worn(red, x, y, z, top),
    ),
    slab(0, top - 0.03, (from + to) / 2, wide + 0.02, 0.03, to - from + 0.02, 0xa9a698),
  ]
  const rows = [
    [[-0.05, 0.24]],
    [
      [-0.24, -0.15],
      [-0.11, 0.13],
      [0.17, 0.28],
    ],
    [
      [-0.25, -0.12],
      [-0.08, 0.1],
    ],
    [
      [-0.24, -0.1],
      [-0.06, 0.1],
      [0.14, 0.27],
    ],
    [
      [-0.2, -0.05],
      [0.13, 0.27],
    ],
    [
      [-0.2, -0.05],
      [0, 0.24],
    ],
    [
      [-0.18, -0.02],
      [0.02, 0.2],
    ],
    [
      [-0.18, -0.02],
      [0.05, 0.19],
    ],
    [
      [-0.25, -0.13],
      [0, 0.26],
    ],
    [
      [-0.13, -0.06],
      [0, 0.18],
    ],
  ]
  const roll = dice(73)
  rows.forEach((row, i) => {
    for (const [a, b] of row)
      for (let x = a; x < b - 0.008; x += 0.017) {
        const h = 0.018 + 0.006 * roll()
        parts.push(
          slab(x + 0.006, 0.03 - 0.032 * i, to + 0.0015, 0.005 + 0.007 * roll(), h, 0.001, 0xe3cdb6),
        )
      }
  })
  return fuse(...parts).rotateY(Math.PI / 4)
}
// A block of red cement ends the pool at the road. Its top is a lamp's pale lid.
function end() {
  const { u, v, wide, deep, h } = block
  const g = fuse(
    slab(wide / 2, 0, -deep / 2, wide, h - 0.02, deep, (x, y, z) =>
      mix(0x8a4433, 0x5e3328, 0.6 * noise(x * 3, y * 3 + z * 2)),
    ),
    slab(wide / 2, h - 0.02, -deep / 2, wide + 0.01, 0.02, deep + 0.01, (x, _y, z) =>
      mix(0xcfc8b8, 0x9d9585, 0.4 * noise(x * 6, z * 6)),
    ),
  )
  return g.rotateY(Math.PI / 4).translate(u, 0, v)
}

// Barillet's ball. The half that A47133S shows is traced pane by pane from the photograph,
// so its leads, triangles, discs and colours stand where they stood. The half behind is that
// half in a mirror, because no photograph shows both. The glass is old: cloud, unevenly
// tinted, and dirty along the leads.
function glassBall() {
  const { nodes, panes, across, middle } = traced
  const view = new T.Vector3(11.26, 0.6, 0.25).normalize(),
    right = new T.Vector3(0, 1, 0).cross(view).normalize(),
    up = view.clone().cross(right)
  type Flat = readonly [a: number, b: number]
  const plan = ([x, y]: Flat): Flat => [(x - middle[0]) / across, (middle[1] - y) / across]
  // A point of the photograph on the sphere. Those at the rim lie on the great circle.
  const lift = (id: string) => {
    const { at, rim } = nodes[id]
    let [a, b] = plan(at)
    const l = Math.hypot(a, b)
    if (rim || l > 0.995) [a, b] = [a / l, b / l]
    return new T.Vector3(a, b, Math.sqrt(Math.max(0, 1 - a * a - b * b)))
  }
  const glassParts: T.BufferGeometry[] = [],
    leadParts: T.BufferGeometry[] = []
  const place = (v: T.Vector3, side: number) =>
    new T.Vector3()
      .addScaledVector(right, v.x)
      .addScaledVector(up, v.y)
      .addScaledVector(view, side * v.z)
      .multiplyScalar(ball.r)
  const known = new Set<string>()
  panes.forEach(({ of, tone, marks = [] }, k) => {
    const corners = of.map(lift)
    const mid = corners.reduce((s, p) => s.add(p), new T.Vector3()).multiplyScalar(1 / corners.length)
    // The even plane of the pane, seen from the front.
    const face = new T.Vector3()
    corners.forEach((p, i) =>
      face.add(
        p
          .clone()
          .sub(mid)
          .cross(corners[(i + 1) % corners.length].clone().sub(mid)),
      ),
    )
    face.normalize()
    if (face.z < 0) face.negate()
    const outline = corners.map((p): Flat => [p.x, p.y])
    // Depth runs straight between the corners, so that neighbours always meet. A pane with
    // more than three corners is a hair off flat, and is shaded as if it were flat.
    const thirds = T.ShapeUtils.triangulateShape(
      outline.map(([a, b]) => new T.Vector2(a, b)),
      [],
    )
    // Nothing sticks out over the lead.
    const lay = (a: number, b: number) => {
      let best = -9
      const at = mid.clone()
      for (const [i, j, l] of thirds) {
        const [p, q, r] = [corners[i], corners[j], corners[l]]
        const d = (q.y - r.y) * (p.x - r.x) + (r.x - q.x) * (p.y - r.y)
        const u = ((q.y - r.y) * (a - r.x) + (r.x - q.x) * (b - r.y)) / d,
          v = ((r.y - p.y) * (a - r.x) + (p.x - r.x) * (b - r.y)) / d
        const least = Math.min(u, v, 1 - u - v)
        if (least <= best) continue
        best = least
        const parts = [u, v, 1 - u - v].map((x) => Math.max(0, x)),
          sum = parts[0] + parts[1] + parts[2]
        at.set(0, 0, 0)
          .addScaledVector(p, parts[0] / sum)
          .addScaledVector(q, parts[1] / sum)
          .addScaledVector(r, parts[2] / sum)
      }
      return at
    }
    const layers = [
      { line: outline, tone, lift: 0 },
      ...marks.map((m, i) => ({ line: m.line.map(plan), tone: m.tone, lift: 0.0022 * (i + 1) })),
    ]
    for (const { line, tone, lift: out } of layers)
      for (const side of [1, -1]) {
        const g = new T.ShapeGeometry(new T.Shape(line.map(([a, b]) => new T.Vector2(a, b))))
        const cut = fineCut(g, 0.045)
        const p = cut.attributes.position
        for (let i = 0; i < p.count; i++) {
          const v = place(lay(p.getX(i), p.getY(i)).addScaledVector(face, out), side)
          p.setXYZ(i, v.x, v.y, v.z)
        }
        if (side < 0) {
          const index = cut.index!
          for (let i = 0; i < index.count; i += 3) {
            const b = index.getX(i + 1)
            index.setX(i + 1, index.getX(i + 2))
            index.setX(i + 2, b)
          }
        }
        cut.computeVertexNormals()
        const n = cut.attributes.normal
        const bend = new T.Vector3(),
          even = place(face, side).normalize()
        for (let i = 0; i < p.count; i++) {
          const [x, y, z] = [p.getX(i) * 14 + k, p.getY(i) * 14, p.getZ(i) * 14]
          bend.copy(even)
          bend.x += 0.09 * (noise(y, z) - 0.5)
          bend.y += 0.09 * (noise(z + 9, x) - 0.5)
          bend.z += 0.09 * (noise(x, y + 5) - 0.5)
          bend.normalize()
          n.setXYZ(i, bend.x, bend.y, bend.z)
        }
        const turn = (k * 2.4) % Math.PI
        glassParts.push(
          painted(cut, (x, y, z) => {
            // Streaks of the blown sheet, then milk, then dirt that gathers at the foot.
            const along = (x + z) * Math.cos(turn) + y * Math.sin(turn),
              over = y * Math.cos(turn) - (x + z) * Math.sin(turn)
            let c = mix(tone, 0xece6da, 0.3 * step(0.45, 0.85, cloud(along * 3 + k, over * 17)))
            c = mix(c, 0x3c3a42, 0.3 * step(0.45, 0.85, cloud(over * 6 + 3 * k, along * 5 + 8)))
            return mix(c, 0x4c463c, 0.25 * step(0.1, -0.6, y / ball.r) * noise(x * 20, z * 20 + y * 9))
          }),
        )
      }
    of.forEach((id, i) => {
      const next = of[(i + 1) % of.length],
        key = [id, next].sort().join(' ')
      if (known.has(key)) return
      known.add(key)
      const [a, b] = [corners[i], corners[(i + 1) % of.length]]
      for (const side of nodes[id].rim && nodes[next].rim ? [1] : [1, -1]) {
        const [p, q] = [place(a, side), place(b, side)]
        const half = p.clone().add(q).multiplyScalar(0.5),
          out = half.clone().normalize(),
          along = q.clone().sub(p),
          length = along.length()
        along.normalize()
        out.addScaledVector(along, -out.dot(along)).normalize()
        leadParts.push(
          painted(
            new T.BoxGeometry(length + 0.008, 0.012, 0.012).applyMatrix4(
              new T.Matrix4().makeBasis(along, out, along.clone().cross(out)).setPosition(half),
            ),
            mix(lead, 0x77736c, 0.35 * noise(3 * i + k, k)),
          ),
        )
      }
    })
  })
  whole('ball', () => {
    const g = fuse(...glassParts).translate(ball.u, ball.y, ball.v)
    g.name = 'glazed ball'
    return g
  })
  whole('leads', () => {
    const { top } = stand
    const foot = painted(
      new T.CylinderGeometry(0.05, 0.09, ball.y - ball.r - top + 0.04, 16).translate(
        0,
        (top - ball.y - ball.r + 0.04) / 2,
        0,
      ),
      lead,
    )
    const g = fuse(...leadParts, foot).translate(ball.u, ball.y, ball.v)
    g.name = 'cast leads'
    return g
  })
}
// Halves the longest edges until none is longer than `size`.
function fineCut(g: T.BufferGeometry, size: number) {
  const from = g.attributes.position
  const points: number[][] = Array.from({ length: from.count }, (_, i) => [from.getX(i), from.getY(i)])
  const halves = new Map<string, number>()
  const middle = (a: number, b: number) => {
    const key = a < b ? `${a} ${b}` : `${b} ${a}`
    let m = halves.get(key)
    if (m === undefined) {
      m = points.push([(points[a][0] + points[b][0]) / 2, (points[a][1] + points[b][1]) / 2]) - 1
      halves.set(key, m)
    }
    return m
  }
  const long = (a: number, b: number) =>
    Math.hypot(points[a][0] - points[b][0], points[a][1] - points[b][1])
  const done: number[] = [],
    open: [number, number, number][] = []
  for (let i = 0; i < g.index!.count; i += 3)
    open.push([g.index!.getX(i), g.index!.getX(i + 1), g.index!.getX(i + 2)])
  while (open.length) {
    const [a, b, c] = open.pop()!
    const [p, q, r] = [long(a, b), long(b, c), long(c, a)],
      most = Math.max(p, q, r)
    if (most <= size) done.push(a, b, c)
    else if (most === p) open.push([a, middle(a, b), c], [middle(a, b), b, c])
    else if (most === q) open.push([a, b, middle(b, c)], [a, middle(b, c), c])
    else open.push([a, b, middle(c, a)], [middle(c, a), b, c])
  }
  const cut = new T.BufferGeometry()
  cut.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      points.flatMap(([x, y]) => [x, y, 0]),
      3,
    ),
  )
  cut.setIndex(done)
  return cut
}

// The lamp among the flowers that lit the ball: a slim folded shaft of violet and white
// glass with its small light on top.
function beacon() {
  const y = lamp.y
  group(lamp.at, y, lamp.at, 0, () => {
    whole('lamp', () => {
      const steps: [y: number, r: number][] = [
        [0, 0.135],
        [0.3, 0.125],
        [0.56, 0.145],
        [0.76, 0.095],
        [0.94, 0.08],
      ]
      const tones = [0x6b6177, 0x7a7089, 0xe6e2da, 0x5b566c]
      const parts: T.BufferGeometry[] = []
      const n = 6
      const at = ([h, r]: [number, number], k: number, odd: boolean) => {
        const a = ((k + (odd ? 0.5 : 0)) / n) * 2 * Math.PI
        return [r * Math.cos(a), h, r * Math.sin(a)]
      }
      steps.slice(1).forEach((b, i) => {
        const a = steps[i]
        for (let k = 0; k < n; k++) {
          const odd = i % 2 === 1
          const [p, q, r, s] = [
            at(a, k, odd),
            at(a, k + 1, odd),
            at(b, odd ? k + 1 : k, !odd),
            at(b, odd ? k + 2 : k + 1, !odd),
          ]
          for (const [t, tone] of [
            [[p, r, q], tones[(k + i) % 4]],
            [[q, r, s], tones[(k * 2 + i + 1) % 4 === 2 && k % 3 ? 1 : (k * 2 + i + 1) % 4]],
          ] as const) {
            const g = new T.BufferGeometry()
            g.setAttribute('position', new T.Float32BufferAttribute(t.flat(), 3))
            g.setIndex([0, 1, 2])
            g.computeVertexNormals()
            parts.push(painted(g, tone))
          }
        }
      })
      const g = fuse(...parts)
      g.name = 'glazed lamp'
      return g
    })
    whole('light', () => {
      const g = fuse(
        painted(
          new T.CylinderGeometry(0.065, 0.05, 0.17, 14)
            .rotateX(Math.PI / 2 - 0.12)
            .rotateY(Math.PI / 4)
            .translate(0.02, 0.985, 0.02),
          0x3b3d3f,
        ),
        // Dark hoops hold the glass.
        ...[
          [0.94, 0.085],
          [0.6, 0.142],
          [0.3, 0.13],
        ].map(([y, r]) => painted(new T.CylinderGeometry(r, r, 0.012, 6).translate(0, y, 0), lead)),
      )
      g.name = 'cast light'
      return g
    })
  })
}

// Ten rows of small wooden triangles, each row on its own lath, from white above to red below.
const fade = [
  0xf1eadb, 0xefe6d6, 0xebe0cf, 0xe5d6c3, 0xddc6b4, 0xb98873, 0xa2634f, 0x934f3d, 0x884737, 0x7e4032,
]
function teeth(side: 'north' | 'west') {
  const { rows, top, pitch, tooth, u: start, end } = fence
  const roll = dice(side === 'north' ? 31 : 47)
  const long = end - start
  const n = Math.floor(long / tooth)
  const clear = (s: number, y: number) =>
    [...openings[side], ...(side === 'north' ? [bare] : [])].every(
      (o) => s < o.from || s > o.to || y > o.high - 0.03 || y < o.low - 0.1,
    )
  // Seen along the wall each tooth has a broad top: it is a wedge, 7 cm deep.
  const shape = new T.Shape([new T.Vector2(-0.092, 0), new T.Vector2(0.092, 0), new T.Vector2(0, 0.172)])
  const one = new T.ExtrudeGeometry(shape, { depth: 0.07, bevelEnabled: false }).translate(0, 0, -0.035)
  one.deleteAttribute('uv')
  const frames: T.Matrix4[] = [],
    tones: number[] = []
  const laths: T.BufferGeometry[] = []
  for (let r = 0; r < rows; r++) {
    const y = top - r * pitch
    let from: number | undefined
    for (let i = 0; i <= n; i++) {
      const s = start + (i + 0.5) * tooth
      const on = i < n && clear(s, y)
      if (on) {
        from ??= s - tooth / 2
        // Here and there one has slipped.
        const slack = roll() < 0.04 ? 0.25 : 0.03
        frames.push(
          new T.Matrix4().makeRotationZ(slack * (roll() - 0.5)).setPosition(s, y + 0.016, 0.03),
        )
        tones.push(
          mix(
            fade[r],
            fade[Math.min(rows - 1, Math.max(0, r + (roll() < 0.5 ? -1 : 1)))],
            0.55 * roll(),
          ),
        )
      } else if (from !== undefined) {
        const to = s - tooth / 2
        laths.push(
          slab((from + to) / 2, y - 0.012, 0.015, to - from, 0.028, 0.05, mix(fade[r], 0xb7aa99, 0.25)),
        )
        from = undefined
      }
    }
  }
  // Under the opening on the north two rows were gone in both photographs, and pale
  // upright slats showed.
  if (side === 'north')
    for (let s = bare.from + tooth / 2; s < bare.to; s += tooth)
      laths.push(slab(s, 0.2, 0.02, 0.13, bare.high - 0.2, 0.025, mix(0xd6cfc4, 0x8d857a, 0.5 * roll())))
  for (let s = start; s < end; s += 2)
    laths.push(slab(s + 0.05, 0, -0.045, 0.07, top + 0.04, 0.07, 0xcabfb1))
  return fuse(
    sown(one, frames, (_x, _y, _z, i) => tones[i]),
    ...laths,
  )
}
function wallOfTeeth() {
  finish('paint', () => {
    group(0, 0, fence.v, 0, () => whole('teeth-north', () => teeth('north')))
    // Seen from the garden its length runs the other way.
    group(fence.u, 0, 0, 0, () => whole('teeth-west', () => mirrored(teeth('west'))))
  })
  // The hedge behind, which plan II draws. It fills the openings.
  const { u, v, end } = fence
  looseHedge(u - 1.05, v - 1.45, end, 0.75, 1.75)
  group(0, 0, v - 1.05, 90, () => looseHedge(0, -end, 1.3 - u, 0.75, 1.75))
  for (const { from, to, high } of openings.west) looseHedge(u - 0.5, from + 0.05, to - 0.05, 0.3, high)
  group(0, 0, v - 0.5, 90, () => {
    for (const { from, to, high } of openings.north) looseHedge(0, 0.05 - to, -0.05 - from, 0.3, high)
  })
}

const soil = 0x4d4031
const flowers: Record<
  Exclude<Bed, 'grass'>,
  { species: Species; step: number; size: number; tones: number[] }
> = {
  yellow: { species: 'feather', step: 0.17, size: 1, tones: [0xffffff, 0xfff4d6, 0xfffbe9] },
  blue: { species: 'ageratum', step: 0.125, size: 1.1, tones: [0xb0b5d8, 0xbabfdd, 0xa4aad0] },
  white: { species: 'aster', step: 0.19, size: 1, tones: [0xfaf3dc, 0xf6eccb, 0xfcf8ea] },
  red: { species: 'begonia', step: 0.22, size: 0.9, tones: [0xc89a5e, 0xc07a48, 0xb8ad68, 0xaeae68] },
}
function planted() {
  const lots = new Map<Species, Seedling[]>()
  for (const mirror of [false, true])
    beds.forEach(({ kind, line }, i) => {
      const y = plane(line)
      const own: UV[] = mirror
        ? turned(line.map(([u, v]): UV => [u, v]))
        : line.map(([u, v]): UV => [u, v])
      const height = mirror ? (u: number, v: number) => y(v, u) : y
      const key = `guevrekian-bed-${i}${mirror ? '-south' : ''}`
      if (kind === 'grass') {
        // Whole blades only: none hang through the walls of the pools.
        grassGround(key, own, height)
        turfed(own, height, { tile: 0.36, trim: true })
        return
      }
      whole(key, () =>
        painted(
          ground(own, (u, v) => height(u, v) - 0.015, 0.4),
          soil,
        ),
      )
      const { species, step, size, tones } = flowers[kind]
      const roll = dice(100 * i + (mirror ? 7 : 3))
      const [us, vs] = [own.map((p) => p[0]), own.map((p) => p[1])]
      const inside = (u: number, v: number) => {
        const s = own.map(([a, b], k) => {
          const [c, d] = own[(k + 1) % 3]
          return ((c - a) * (v - b) - (d - b) * (u - a)) / Math.hypot(c - a, d - b)
        })
        return Math.min(...s.map(Math.abs)) > 0.05 && (s.every((x) => x > 0) || s.every((x) => x < 0))
      }
      const lot = lots.get(species) ?? []
      lots.set(species, lot)
      for (let u = Math.min(...us); u < Math.max(...us); u += step)
        for (let v = Math.min(...vs); v < Math.max(...vs); v += step) {
          const [a, b] = [u + (roll() - 0.2) * step, v + (roll() - 0.2) * step]
          if (!inside(a, b)) continue
          const s = size * (0.82 + 0.36 * roll())
          lot.push({
            x: a,
            y: height(a, b) - 0.02,
            z: b,
            size: s,
            height: s * (kind === 'white' ? 0.36 : 0.85) * (1 + 0.35 * roll()),
            turn: 6.3 * roll(),
            tilt: new T.Vector3(0.3 * (roll() - 0.5), 1, 0.3 * (roll() - 0.5)).normalize(),
            colour: tones[Math.floor(tones.length * roll())],
          })
        }
    })
  for (const [species, lot] of lots) grow(species, lot)
}

// The slab of the street leaves a square open. This closes it again outside the pool.
function street() {
  const a = 2 * well.half
  groundForm(
    'guevrekian',
    () => {
      const g = prism(
        [
          [a + 0.12, leg - a - 0.12],
          [a + 0.12, a + 0.12],
          [leg - a - 0.12, a + 0.12],
        ],
        levels.floor,
        0,
        0xffffff,
        0xffffff,
      )
      g.deleteAttribute('color')
      return g
    },
    0xcdc8c1,
  )
}

export function guevrekian() {
  group(corner.x, 0, corner.z, 0, () => {
    street()
    pools()
    glassBall()
    beacon()
    wallOfTeeth()
    planted()
  })
}
