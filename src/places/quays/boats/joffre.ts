import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { frames, toSite } from '../../albert/plan.ts'
import { bank, lineAt, lipWidth } from '../../albert/quayPlan.ts'
import { levels } from '../../albert/quayLevels.ts'
import { heap } from '../../../plants/flowerBeds.ts'
import { caneChair } from '../flowerBoat.ts'
import { backedPane, beam, both, box, drum, finish, group, relief } from '../../../kit/kit.ts'
import { roman } from '../../../kit/signs/roman.ts'
import { solid } from '../../../kit/signs/solid.ts'
import { hem, rope, slopingNet } from './parts.ts'
import { Strips, breadth, soften, type Outline } from './hullForm.ts'
import { joffre as place } from './plan.ts'

// The barge "Maréchal Joffre", a restaurant in 1925. x runs back from the stem
// at 0 to negative, z to the river, y up from the water. Lengths come from a
// postcard of its port side at Gournay, heights from the 1925 exposition
// postcard, the bow from a press photograph of 1923. No colour photograph is
// known. A later visitor saw a reddish brown hull, white and green shutters,
// white tables and chairs.
const brown = 0x5a3527,
  tar = 0x211c1a,
  cream = 0xe9e0cb,
  green = 0x2f5140,
  white = 0xeee9dc,
  wood = 0x3f2a20
const form: Outline = { long: place.long, half: 3.15, bow: 3.4, stern: 3, full: 3 }
const water = -8

const { long } = form
// The sheer of the hull: high at the stem, almost level behind, up at the stern.
const top = (u: number) => 2.62 + 0.93 * Math.exp(-u / 2.6) + 0.35 * Math.exp(-(long - u) / 3)
const band = (u: number) => 2.13 + 0.46 * Math.exp(-u / 3) + 0.3 * Math.exp(-(long - u) / 3)
const head = (u: number) => band(u) - 0.2
const sill = (u: number) => 0.54 + 0.8 * Math.exp(-u / 1.7)
const terrace = 3.04
const aft = { from: 28, to: 34.8 }
const roof = { from: 2.2, to: 21.4, edge: 5.6, rise: 0.36, half: 2.42 }

// Windows round the bow, from one side of the stem to the end of the curve.
const lights = [
  [0.07, 1.42],
  [1.62, 2.4],
  [2.64, 3.5],
  [3.74, 4.95],
  [5.2, 6.5],
]
// Windows of the straight side with their two shutters, first and last metre.
const windows = [
  [7.95, 9.02, 10.72, 11.75],
  [11.95, 12.92, 14.48, 15.4],
  [15.55, 16.5, 18.0, 18.9],
  [20.45, 20.95, 22.0, 22.5],
  [24.7, 25.3, 26.0, 26.6],
  [27.8, 28.45, 29.1, 29.7],
  [30.15, 31.1, 32.3, 32.8],
  [33.0, 34.0, 34.65, 35.3],
]

function hull() {
  const s = new Strips(form)
  for (const k of both) {
    // The bottom draws in a little below the water.
    s.course('tar', k, 0, long, -0.6, 0.02, -0.22, 0)
    s.course('tar', k, 0, 6.7, 0.02, sill)
    s.course('tar', k, 6.7, long, 0.02, 0.36)
    s.course('brown', k, 6.7, long, 0.36, band)
    s.course('brown', k, 0, long, band, top)
    s.course('brown', k, 0, 6.7, head, band)
    // Seams of the planks, as thin shadow lines that follow the sheer.
    for (const t of [0.33, 0.66]) {
      const y = (u: number) => band(u) + (top(u) - band(u)) * t
      s.course('tar', k, 6.7, long, y, (u) => y(u) + 0.012, 0.003)
    }
    for (const y of [0.78, 1.2, 1.62]) s.course('tar', k, 6.7, long, y, y + 0.012, 0.003)
    for (const y of [0.14, 0.3]) s.course('seam', k, 0.1, long, y, y + 0.012, 0.003)
    // Ledge below the name, the pale sill of the bow windows, the rubbing
    // strake and the cap of the bulwark, white at the bow only.
    s.strake('wood', k, 0, 6.8, (u) => band(u) - 0.1, 0.1, 0.1)
    s.strake('cream', k, 0.07, 6.7, (u) => sill(u) - 0.02, 0.1, 0.05, -0.16)
    s.strake('cream', k, 5.9, long - 2.4, 0.3, 0.1, 0.07)
    s.strake('cream', k, 0.02, 4.1, top, 0.09, 0.05, -0.14)
    s.strake('wood', k, 4.1, long, top, 0.07, 0.05, -0.14)
    // Inside of the bulwark.
    s.course('wood', -k, 0.02, long, (u) => top(u) - 0.42, top, -0.12)
    // The bow windows stand back between posts, so that each has a depth.
    const posts = [
      [0.02, lights[0][0]],
      ...lights.slice(1).map(([a], i) => [lights[i][1], a]),
      [6.5, 6.7],
    ]
    for (const [a, b] of posts) {
      s.course('brown', k, a, b, sill, head)
      for (const [u, turn] of [
        [a, k > 0],
        [b, k < 0],
      ] as const)
        s.add(
          'brown',
          [
            s.at(u, k, sill(u), -0.15),
            s.at(u, k, sill(u), 0),
            s.at(u, k, head(u), 0),
            s.at(u, k, head(u), -0.15),
          ],
          !turn,
        )
      // Turned colonnettes stand before the posts in 1923 and 1925.
      if (b > 1 && b < 6) s.strake('cream', k, a + 0.03, b - 0.03, sill, head(a) - sill(a) - 0.02, 0.05)
    }
    s.course('brown', k, 0.02, 6.6, head, head, 0, -0.15)
    // Sash bars, two rows of panes.
    lights.forEach(([a, b], j) => {
      const n = [4, 2, 2, 3, 3][j]
      for (let i = 0; i <= n; i++) {
        const u = j ? a + ((b - a) * i) / n : [0.07, 0.24, 0.53, 0.93, 1.42][i]
        const half = i % n ? 0.013 : 0.03
        const w = half / Math.hypot(1, (breadth(form, u + 0.03) - breadth(form, u - 0.03)) / 0.06)
        s.course('cream', k, Math.max(0.03, u - w), u + w, sill, head, -0.11)
      }
      const mid = (u: number) => (sill(u) + head(u)) / 2
      s.course(
        'cream',
        k,
        a,
        b,
        (u) => mid(u) - 0.014,
        (u) => mid(u) + 0.014,
        -0.11,
      )
      s.course('cream', k, a, b, (u) => head(u) - 0.05, head, -0.11)
      // Pale drapes drawn apart behind the panes.
      const fold = Math.min(0.16, (b - a) * 0.14)
      s.course('drape', k, a + 0.02, a + 0.02 + fold, sill, head, -0.13)
      s.course('drape', k, b - 0.02 - fold, b - 0.02, sill, head, -0.13)
    })
    // The board across the stem.
    s.strake('cream', k, 0, 0.62, (u) => band(u) - 0.02, 0.15, 0.16)
  }
  s.deck('planks', 0.05, long, (u) => top(u) - 0.42, 0.1)
  s.hang('joffre', {
    tar: [tar, 'paint'],
    seam: [0x3a302b, 'paint'],
    brown: [brown, 'paint'],
    wood: [wood, 'paint'],
    cream: [cream, 'paint'],
    drape: [0xcfc6b2, 'plain'],
    planks: [0x7a6550, 'timber'],
  })
}

// Flat panes behind the bars of the bow, one to each division of a sash.
function bowGlass() {
  const s = new Strips(form)
  for (const k of both)
    lights.forEach(([a, b], j) => {
      const n = j ? [0, 2, 2, 3, 3][j] : 4
      for (let i = 0; i < n; i++) {
        const cut = (q: number) => (j ? a + ((b - a) * q) / n : [0.07, 0.24, 0.53, 0.93, 1.42][q])
        const [x, , z] = s.at(cut(i), k, 0, -0.155),
          [X, , Z] = s.at(cut(i + 1), k, 0, -0.155)
        const low = sill(cut(i + 1)),
          high = head(cut(i))
        group((x + X) / 2, low, (z + Z) / 2, (Math.atan2(Z - z, X - x) * 180) / Math.PI, () =>
          backedPane(0, 0, 0, Math.hypot(X - x, Z - z) + 0.01, high - low, 0.02, 0x2c3436),
        )
      }
    })
}

// The name, bent round the bow. Letters are 37 cm high, as in the postcard.
const edges = (() => {
  const widths: Record<string, number> = {
    M: 0.33,
    A: 0.27,
    R: 0.25,
    É: 0.22,
    C: 0.24,
    H: 0.27,
    L: 0.21,
    J: 0.19,
    O: 0.25,
    F: 0.21,
    E: 0.22,
  }
  let x = 0
  const out: [string, number, number][] = []
  for (const c of 'MARÉCHAL JOFFRE') {
    if (c === ' ') x += 0.22
    else {
      out.push([c, x, x + widths[c]])
      x += widths[c] + 0.075
    }
  }
  return { letters: out, long: x - 0.075 }
})()
const tall = 0.37
function glyph(c: string, a: number, b: number) {
  const cut = { broad: 0.075, thin: 0.026, foot: 0.022 }
  const w = b - a
  const stem = (x: number) => roman('I', x - cut.broad / 2, x + cut.broad / 2, 0, tall, cut)
  if (c === 'É')
    return [
      ...roman('E', a, b, 0, tall, cut),
      [
        [
          [a + 0.1, tall + 0.03],
          [a + 0.13, tall + 0.03],
          [a + 0.21, tall + 0.11],
          [a + 0.15, tall + 0.11],
        ] as [number, number][],
      ],
    ]
  if (c === 'F') return roman('E', a, b, 0, tall, cut).filter((_, i) => ![3, 4].includes(i))
  if (c === 'H')
    return [
      ...stem(a + 0.05),
      ...stem(b - 0.05),
      [
        [
          [a + 0.05, 0.2],
          [b - 0.05, 0.2],
          [b - 0.05, 0.228],
          [a + 0.05, 0.228],
        ] as [number, number][],
      ],
    ]
  if (c === 'M') {
    const leg = (x: number, t: number) => [
      [
        [x, 0],
        [x + t, 0],
        [x + t, tall],
        [x, tall],
      ] as [number, number][],
    ]
    const slant = (p: [number, number][]) => [p]
    return [
      leg(a, 0.028),
      leg(b - 0.08, 0.08),
      leg(a - 0.02, 0.07).map((k) => k.map(([x, y]) => [x, y ? 0.018 : 0] as [number, number])),
      slant([
        [a, tall],
        [a + 0.09, tall],
        [a + w * 0.53, 0.05],
        [a + w * 0.43, 0.05],
      ]),
      slant([
        [b - 0.05, tall],
        [b, tall],
        [b - 0.05, tall - 0.06],
        [a + w * 0.5, 0.05],
        [a + w * 0.45, 0.05],
      ]),
    ]
  }
  if (c === 'J') {
    const pts: [number, number][] = [
      [b - 0.085, tall],
      [b, tall],
      [b, 0.1],
    ]
    for (let i = 0; i <= 8; i++) {
      const t = (-i / 8) * Math.PI * 0.85
      pts.push([b - 0.09 + 0.09 * Math.cos(t), 0.09 + 0.1 * Math.sin(t)])
    }
    pts.push([a, 0.1], [a + 0.05, 0.12], [a + 0.055, 0.04], [b - 0.09, 0.05])
    return [[pts]]
  }
  return roman(c, a, b, 0, tall, cut)
}
function name(side: number) {
  // Length along the outline, tabulated from the stem.
  const arc: [number, number][] = [[0, 0]]
  for (let u = 0.01; u < 7; u += 0.01) {
    const [, was] = arc.at(-1)!
    arc.push([u, was + Math.hypot(0.01, breadth(form, u) - breadth(form, u - 0.01))])
  }
  const reach = (d: number) => {
    const i = arc.findIndex(([, l]) => l >= d)
    return i < 1 ? 0.001 : arc[i][0]
  }
  const s = new Strips(form)
  const start = 0.36
  const parts = edges.letters.map(([c, a, b]) => {
    const g = solid(glyph(c, a, b), -0.004, 0.006)
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      // Read from the stem back on the quay side, toward it on the river side.
      const d = start + (side < 0 ? p.getX(i) : edges.long - p.getX(i))
      const u = reach(d)
      const y = (band(u) + top(u)) / 2 - tall / 2 + p.getY(i)
      p.setXYZ(i, ...s.at(u, side, y, 0.004 + p.getZ(i)))
    }
    g.computeVertexNormals()
    return g
  })
  const g = mergeGeometries(parts.map((q) => (q.index ? q.toNonIndexed() : q)))!
  soften(g, 0.9)
  g.name = 'Joffre name'
  return g
}

// The white post at the stem, with the carved lozenge on it.
function stem() {
  finish('paint', () => {
    box(0.06, band(0) - 0.62, 0, 0.13, 0.66, 0.15, cream)
    box(0.07, band(0), 0, 0.15, top(0) - band(0) + 0.16, 0.2, cream)
    box(0.045, -0.5, 0, 0.09, band(0) - 0.1, 0.12, tar)
    for (const [a, b] of [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
    ]) {
      const at = (i: number) => [
        Math.sin((i * Math.PI) / 2) * 0.062,
        3.12 + Math.cos((i * Math.PI) / 2) * 0.13,
      ]
      const [z, y] = at(a),
        [Z, Y] = at(b)
      beam(0.148, y, z, 0.148, Y, Z, 0.013, 0.013, wood)
    }
    box(0.147, 3.08, 0, 0.012, 0.08, 0.03, wood)
  })
}

function side(k: number) {
  // Everything on the flat of the hull, seen from outside.
  const z = k * form.half
  const out = (d: number) => z + k * d
  finish('paint', () => {
    for (const [a, b, c, d] of windows) {
      const y0 = 0.72,
        y1 = 1.88
      const middle = -(b + c) / 2,
        w = c - b
      backedPane(middle, y0, out(0.004), w, y1 - y0, 0.02, 0x2a3335)
      // Frame, sill and a sash of small panes.
      for (const x of [b, c]) box(-x, y0, out(0.03), 0.06, y1 - y0, 0.07, white)
      box(middle, y1 - 0.03, out(0.03), w + 0.06, 0.06, 0.07, white)
      box(middle, y0 - 0.05, out(0.05), w + 0.16, 0.06, 0.12, white)
      const n = Math.max(2, Math.round(w / 0.27))
      for (let i = 1; i < n; i++)
        box(-b - (w * i) / n, y0, out(0.02), i * 2 === n ? 0.05 : 0.022, y1 - y0, 0.024, white)
      for (let j = 1; j < 4; j++)
        box(middle, y0 + ((y1 - y0) * j) / 4 - 0.011, out(0.02), w, 0.022, 0.022, white)
      // Open shutters: white boards with a green edge and two cut hearts.
      for (const [e, f] of [
        [a, b - 0.05],
        [c + 0.05, d],
      ]) {
        const x = -(e + f) / 2,
          wide = f - e - 0.03
        if (wide < 0.25) continue
        box(x, 0.56, out(0.022), wide, 1.4, 0.03, white)
        for (const q of both) box(x + q * (wide / 2 - 0.022), 0.56, out(0.026), 0.044, 1.4, 0.034, green)
        for (const y of [0.56, 1.915]) box(x, y, out(0.026), wide, 0.044, 0.034, green)
        for (const y of [0.74, 1.55]) box(x, y, out(0.044), wide - 0.1, 0.07, 0.016, white)
        const gap = Math.min(0.15, wide / 4)
        for (const q of both)
          relief('joffre-cut', cut, x + q * gap, 1.7, out(0.038), 1, 1, 1, green, k > 0 ? 0 : 180)
      }
    }
    // Line above the shutters.
    box(-13.4, 2.0, out(0.03), 11.2, 0.05, 0.06, white)
    box(-29.9, 2.0, out(0.03), 11.4, 0.05, 0.06, white)
  })
  // Short pale posts carry the edge of the terrace on the bulwark.
  for (let u = 3.9; u < 20.7; u += 0.4)
    box(-u, top(u) + 0.05, k * 2.62, 0.07, 2.92 - top(u), 0.07, 0xcbbd9f)
}
// The pointed hole at the head of a shutter.
function cut() {
  const s = new T.Shape()
  s.moveTo(-0.05, 0)
  s.lineTo(0.05, 0)
  s.lineTo(0, 0.13)
  s.closePath()
  return new T.ExtrudeGeometry(s, { depth: 0.004, bevelEnabled: false })
}

// The awning over the terrace: a cloth on hoops, a pointed hem across the front
// and a fringe along the sides.
const curve = (z: number) => roof.edge + roof.rise * (1 - (z / roof.half) ** 2)
function cloth({ from, to, half, edge, rise }: typeof roof) {
  const at = (u: number, z: number, sag: number): [number, number, number] => [
    -u,
    edge + rise * (1 - (z / half) ** 2) - sag,
    z,
  ]
  const n = 14,
    bays = Math.round((to - from) / 3.2)
  const faces: number[] = []
  const quad = (a: number[], b: number[], c: number[], d: number[]) =>
    faces.push(...a, ...b, ...c, ...a, ...c, ...d)
  for (let j = 0; j < bays * 4; j++)
    for (let i = 0; i < n; i++) {
      const u = (q: number) => from + ((to - from) * q) / (bays * 4)
      const z = (q: number) => -half + (2 * half * q) / n
      const sag = (q: number) => 0.05 * Math.sin((Math.PI * (q % 4)) / 4)
      const p = (q: number, r: number) => at(u(q), z(r), sag(q))
      quad(p(j, i), p(j + 1, i), p(j + 1, i + 1), p(j, i + 1))
      quad(p(j, i), p(j, i + 1), p(j + 1, i + 1), p(j + 1, i))
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(faces, 3))
  g.computeVertexNormals()
  soften(g)
  g.name = 'Joffre awning'
  return g
}
function awning() {
  const long = roof.to - roof.from
  finish('plain', () => {
    relief('joffre-awning', () => cloth(roof), 0, 0, 0, 1, 1, 1, 0xe4dcc8)
    const arch = (t: number) => curve((t - 0.5) * 2 * roof.half) - roof.edge
    for (const [u, turn] of [
      [roof.from - 0.01, 90],
      [roof.to + 0.01, 270],
    ])
      relief(
        'joffre-points',
        () => hem(2 * roof.half, 0.186, 0.1, 0.13, arch),
        -u,
        roof.edge,
        0,
        1,
        1,
        1,
        0xe9e0cb,
        turn,
      )
    for (const k of both)
      relief(
        'joffre-fringe',
        () => hem(long, 0.1, 0.1, 0.06, () => 0),
        -(roof.from + long / 2),
        roof.edge,
        k * roof.half,
        1,
        1,
        1,
        0xb9a684,
      )
    // On the river side a second cloth hangs out over the water from the edge.
    box(-9.6, roof.edge - 0.86, roof.half + 0.3, 10.2, 0.9, 0.012, 0x6f6a58, 0, -0.75)
    // and a dark one closes the side as far as the middle of the terrace.
    box(-7.6, terrace + 1.36, 2.3, 9.6, 1.24, 0.012, 0x4a4a3c)
  })
  finish('paint', () => {
    for (let u = roof.from + 0.3; u < roof.to; u += 3.13) {
      // Hoops below the cloth and the two posts that hold them.
      const n = 8
      for (let i = 0; i < n; i++) {
        const z = (q: number) => -roof.half + 0.05 + ((2 * roof.half - 0.1) * q) / n
        beam(-u, curve(z(i)) - 0.07, z(i), -u, curve(z(i + 1)) - 0.07, z(i + 1), 0.04, 0.05, wood)
      }
      for (const k of both) box(-u, 2.98, k * 2.12, 0.07, curve(2.12) - 3.05, 0.07, u < 3 ? cream : wood)
    }
    for (const k of both)
      box(-(roof.from + long / 2), roof.edge - 0.05, k * 2.3, long - 0.2, 0.05, 0.05, wood)
  })
}

// Two rows of white boards in a dark frame. In the postcard the upper ones are
// broad and the lower ones narrow and tall.
function rail(from: number, to: number, z: number, y: number, rise: number) {
  const long = to - from,
    x = -(from + to) / 2
  for (const h of [0.1, 0.72, 1.24]) box(x, y + h * rise, z, long, 0.055, 0.06, wood)
  const row = (pitch: number, wide: number, low: number, high: number) => {
    const n = Math.max(1, Math.round(long / pitch))
    for (let i = 0; i < n; i++)
      box(
        -(from + ((i + 0.5) * long) / n),
        y + low * rise,
        z,
        (long / n) * wide,
        (high - low) * rise,
        0.022,
        white,
      )
  }
  row(0.89, 0.56, 0.82, 1.2)
  row(0.61, 0.52, 0.18, 0.7)
  for (const u of [from, to]) box(-u, y, z, 0.07, 1.3 * rise, 0.07, wood)
}

function table(x: number, z: number, y: number, turn: number) {
  finish('paint', () =>
    group(x, y, z, turn, () => {
      box(0, 0.72, 0, 0.72, 0.035, 0.72, white)
      box(0, 0.5, 0, 0.74, 0.225, 0.74, 0xe6e1d5)
      for (const a of both) for (const b of both) box(a * 0.28, 0, b * 0.28, 0.045, 0.6, 0.045, white)
      for (const s of both)
        relief(
          'delices-cane-chair',
          caneChair,
          s * 0.72,
          0,
          0.04 * s,
          0.94,
          0.94,
          0.94,
          white,
          s > 0 ? 0 : 180,
        )
      if (Math.round(x * 7) % 3 === 0)
        relief('delices-cane-chair', caneChair, 0.03, 0, 0.74, 0.94, 0.94, 0.94, white, 90)
    }),
  )
}

function decks() {
  const from = 2.55,
    to = 20.85
  finish('timber', () => {
    box(-(from + to) / 2, 2.92, 0, to - from, 0.12, 5.3, 0x6d5a47)
    box(-(aft.from + aft.to) / 2, 2.86, 0, aft.to - aft.from, 0.1, 4.9, 0x6d5a47)
  })
  finish('paint', () => {
    box(-(from + to) / 2, 2.62, 0, to - from - 0.3, 0.3, 4.4, wood)
    box(-(aft.from + aft.to) / 2, 2.4, 0, aft.to - aft.from - 0.3, 0.46, 4.2, wood)
    // The front of the terrace, in upright stripes.
    const n = 18,
      wide = 4.24
    box(-from, terrace - 0.02, 0, 0.03, 1.4, wide, green)
    for (let i = 0; i < n; i++)
      box(0.02 - from, terrace, ((i + 0.5) / n - 0.5) * wide, 0.03, 1.36, (wide / n) * 0.56, white)
    box(0.02 - from, terrace + 1.36, 0, 0.1, 0.05, wide + 0.06, cream)
    for (const k of both) box(-from, terrace - 0.05, k * 2.13, 0.09, 1.44, 0.09, cream)
    // Railings. The quay side is open where the gangway lands.
    rail(from + 0.1, 17.05, -2.16, terrace, 1.06)
    rail(18.35, to, -2.16, terrace, 1.06)
    rail(from + 0.1, to, 2.16, terrace, 1.06)
    group(-to, 0, 0, 90, () => rail(-2.16, 2.16, 0, terrace, 1.06))
    for (const k of both) rail(aft.from, aft.to, k * 2.1, 2.96, 0.86)
    for (const u of [aft.from, aft.to]) group(-u, 0, 0, 90, () => rail(-2.1, 2.1, 0, 2.96, 0.86))
    // The lighter roof over the after deck.
    box(-(aft.from + aft.to) / 2 + 0.4, 5.4, 0, 8.4, 0.05, 4.7, wood)
    for (let u = aft.from - 0.6; u <= aft.to + 0.1; u += 1.86)
      for (const k of both) box(-u, 2.9, k * 2.14, 0.055, 2.52, 0.055, cream)
  })
  finish('plain', () => box(-(aft.from + aft.to) / 2 + 0.4, 5.455, 0, 8.4, 0.02, 4.72, 0xd8cfba))
  // Two boxes of flowers on the front, each before a trellis.
  for (const z of [-1.17, 0.62]) {
    finish('paint', () => {
      box(-from + 0.06, terrace + 1.42, z, 0.26, 0.05, 1.28, cream)
      box(-from + 0.05, terrace + 1.44, z, 0.2, 0.25, 1.22, green)
      for (let i = 0; i < 6; i++) {
        const a = z - 0.61 + i * 0.2033
        for (let j = 0; j < 3; j++) {
          const y = terrace + 1.46 + j * 0.085
          const up = i % 2 ? 0.075 : -0.075
          beam(
            -from + 0.16,
            y + (up < 0 ? 0.075 : 0),
            a,
            -from + 0.16,
            y + (up > 0 ? 0.075 : 0),
            a + 0.2,
            0.012,
            0.016,
            cream,
          )
        }
        box(-from + 0.163, terrace + 1.44, a, 0.02, 0.26, 0.018, cream)
      }
      for (const e of both) box(-from + 0.06, terrace + 1.42, z + e * 0.63, 0.26, 0.36, 0.05, cream)
    })
    group(-from + 0.05, 0, z, 90, () =>
      heap('boxShoot', 0, 0, 1.2, 0.24, {
        y: terrace + 1.66,
        tall: 0.42,
        size: 0.7,
        step: 0.1,
        power: 8,
        dome: 0.2,
        lean: 0.5,
        wave: 0.3,
        colours: [0xe8c9bd, 0xd97f74, 0xf0e2d4, 0x5d6f38, 0x4d5f30, 0xc9554c],
      }),
    )
  }
  // White tables and chairs, as the visitor remembered them.
  for (const [i, x] of [-4.3, -6.7, -9.1, -11.5, -13.9, -16.2].entries()) {
    table(x, -1.12, terrace, 4 - i * 3)
    table(x - 0.25, 1.14, terrace, i * 4 - 8)
  }
  for (const [i, x] of [-29.6, -32.9].entries())
    for (const k of both) table(x, k * 1.05, 2.96, 7 * k + i * 5)
}

function rigging() {
  finish('paint', () => {
    // Skylights and the deckhouse between the two terraces.
    const deck = 2.3
    box(-23.4, deck, 0, 4.2, 0.75, 3.1, 0xdcd0b4)
    box(-23.4, deck + 0.75, 0, 4.4, 0.07, 3.3, wood)
    box(-26.6, deck, 0, 1.7, 1.75, 2.6, 0xdcd0b4)
    box(-26.6, deck + 1.75, 0, 1.95, 0.08, 2.85, wood)
    for (const k of both) backedPane(-26.6, deck + 1.0, k * 1.305, 0.9, 0.5, 0.02, 0x2a3335)
    // Capstans on the bow, their ropes, and the stovepipes.
    for (const k of both) {
      drum(-1.55, 2.6, k * 1.15, 0.2, 0.75, 0x2c2622, 16)
      drum(-1.55, 3.32, k * 1.15, 0.235, 0.05, 0x3a322d, 16)
      for (const [j, y] of [2.95, 3.01, 3.07].entries())
        drum(-1.55, y, k * 1.15, 0.225 + 0.01 * (j % 2), 0.05, 0x9c8a68, 14)
    }
    drum(-22.3, 2.6, -0.2, 0.12, 7.4, 0x5b4634, 14)
    drum(-22.3, 9.95, -0.2, 0.16, 0.2, 0x3c2f26, 14, 0.4)
    for (const z of [-0.62, -0.38]) {
      drum(-9.5, 5.85, z, 0.075, 0.5, 0x33302d, 10)
      drum(-9.5, 6.38, z, 0.15, 0.09, 0x33302d, 10, 0.3)
    }
  })
  finish('timber', () => {
    drum(-2.68, 2.6, 0.12, 0.075, 8.1, 0x6a4a31, 12, 0.6)
    drum(-2.68, 10.7, 0.12, 0.1, 0.05, 0x3f2a20, 12)
    drum(-17.6, 2.6, 0.12, 0.06, 11.9, 0x5f4531, 10, 0.4)
    drum(-28, 2.6, 0.3, 0.05, 6.9, 0x5f4531, 10, 0.5)
    // Two poles from the bow keep the boat off the quay.
    pole([-0.9, 3.45, -1.75], [5.9, quay + 0.08, -10.4], 5, 0.075)
    pole([-1, 3.5, -1.85], [-0.6, -0.4, -8], 4.6, 0.07)
  })
  finish('plain', () => {
    // Lines at the bow down to the river bed and across to the ring.
    rope([0.0, 3.4, 1.05], [2.4, -0.3, 1.5], 0.3)
    rope([-0.3, 3.4, -1.35], [2.1, -0.3, -2.2], 0.35)
    rope([-1.5, 3.05, -1.3], [4.6, quay + 0.06, -10.3], 0.7)
    rope([-37.4, 2.9, -1.6], [-41.5, quay + 0.06, -7.9], 0.5)
  })
}
const quay = levels.edge - water
function pole(over: number[], foot: number[], beyond: number, r: number) {
  const a = new T.Vector3(...foot),
    b = new T.Vector3(...over)
  const long = a.distanceTo(b) + beyond
  const make = () => {
    const g = new T.CylinderGeometry(r * 0.78, r, long, 12, 1)
    g.translate(0, long / 2, 0)
    const way = b.clone().sub(a).normalize()
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), way))
    g.name = 'Joffre pole'
    return g
  }
  relief('joffre-pole' + r + ':' + foot[2], make, foot[0], foot[1], foot[2], 1, 1, 1, 0x8a6a48)
}
// The gangway: a dark floor on two beams, posts, and a net along each side.
function gangway(gap: number) {
  const long = gap - form.half + 0.35,
    from = 2.72,
    drop = quay + 0.04 - from
  const n = 4
  const slope = Math.atan2(drop, long)
  group(-17.7, 0, -form.half, 180, () => {
    finish('timber', () => {
      box(
        0,
        from + drop / 2 - 0.04,
        long / 2 - 0.3,
        1.15,
        0.045,
        Math.hypot(long, drop) + 0.2,
        0x6b5744,
        0,
        -slope,
      )
      for (const k of both)
        box(
          k * 0.55,
          from + drop / 2 - 0.2,
          long / 2 - 0.3,
          0.09,
          0.17,
          Math.hypot(long, drop) + 0.2,
          wood,
          0,
          -slope,
        )
    })
    finish('paint', () => {
      for (const k of both) {
        for (let i = 0; i <= n; i++)
          box(k * 0.56, from + (drop * i) / n, -0.25 + (long * i) / n, 0.05, 1.02, 0.05, wood)
        beam(k * 0.56, from + 1.0, -0.25, k * 0.56, from + drop + 1.0, long - 0.25, 0.045, 0.045, wood)
        relief(
          'joffre-net',
          () => slopingNet(long, drop, n, 0.8),
          k * 0.56,
          from + 0.14,
          -0.25,
          1,
          1,
          1,
          0xd9cfb8,
          90,
        )
      }
    })
  })
  // A low raft with a dark chest lies below it.
  finish('timber', () => {
    box(-24.4, -0.12, -6.4, 3.4, 0.3, 1.5, 0x2f2822)
    box(-24.9, 0.18, -6.4, 1.7, 0.95, 1.1, 0x342b24)
    box(-24.9, 1.13, -6.4, 1.8, 0.05, 1.2, 0x40352c)
  })
}

// The rudder behind the round stern, as in 1921: a plank blade with a pale
// panel at its head and a white edge that sweeps back.
function rudder() {
  const make = () => {
    const s = new T.Shape()
    s.moveTo(0, -0.7)
    s.lineTo(-2.5, -0.7)
    s.lineTo(-2.45, 1.0)
    s.quadraticCurveTo(-1.9, 1.5, -1.85, 3.05)
    s.lineTo(0, 2.95)
    s.closePath()
    const g = new T.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false, curveSegments: 10 })
    g.translate(0, 0, -0.06)
    g.name = 'Joffre rudder'
    return g
  }
  finish('paint', () => {
    relief('joffre-rudder', make, -long - 0.12, 0, 0, 1, 1, 1, brown)
    drum(-long - 0.08, -0.5, 0, 0.07, 3.9, wood, 10)
    for (const k of both) box(-long - 1.0, 2.25, k * 0.066, 1.6, 0.62, 0.012, cream)
    for (const y of [0.35, 1.35, 2.1]) box(-long - 0.9, y, 0, 1.7, 0.07, 0.15, wood)
    beam(-long - 1.9, 3.1, 0, -long + 1.9, 3.3, 0, 0.14, 0.16, wood)
  })
}

export function joffre() {
  const [x, z] = toSite(place.plate, ...place.stem)
  const lip = bank.find((b) => b.plate === place.plate)!.lip
  // From the middle of the boat to the edge of the quay beside the gangway.
  const inland = 17.7 * Math.sin((place.turn * Math.PI) / 180)
  const gap = place.stem[1] - inland - lineAt(lip, place.stem[0] - 17.7) - lipWidth
  group(x, water, z, frames[place.plate].bearing + place.turn, () => {
    hull()
    bowGlass()
    stem()
    for (const k of both) {
      finish('paint', () => relief('joffre-name' + k, () => name(k), 0, 0, 0, 1, 1, 1, 0xf0ead9))
      side(k)
    }
    decks()
    awning()
    rigging()
    gangway(gap)
    rudder()
  })
}
