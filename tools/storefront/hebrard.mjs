// The window of A. A. Hébrard: node tools/storefront/hebrard.mjs
// Writes tools/storefront/hebrard/hebrard.bin. Read hebrard_prints.py first for the finishes.
import { readFileSync } from 'node:fs'
import { CatmullRomCurve3 } from 'three'
import { goldsmith } from './hebrard/plan.ts'
import { V, block, drape, floor } from './cloth.mjs'
import { forge, lerp, tau } from './forge.mjs'
import { on, pose, stock } from './parts.mjs'

const s = stock(new URL('hebrard.json', import.meta.url))
const { part, grid, box, tube, random, emit, bake } = s
const { blade, lettering } = forge(s)
const { half, ground, sill, band, top, back, stage } = goldsmith

// A turned or pressed wall. The profile runs up the outside from the foot, and
// down the inside where the piece is open. n squares its plan, sx and sz widen it.
function vessel(frame, profile, region, o = {}) {
  const { sx = 1, sz = 1, n = 2, sides = 34, finish = 'glaze', tint = 1, turns = 2, tall = 0.12 } = o
  const { hard = false, cut = () => 1, span, flat } = o
  const line = hard
    ? profile
    : new CatmullRomCurve3(
        profile.map(([r, y]) => V(r, y, 0)),
        false,
        'centripetal',
      )
        .getSpacedPoints(Math.max(18, profile.length * 4))
        .map((p) => [Math.max(p.x, 0.0004), p.y])
  let run = 0
  const total = line.reduce(
    (d, p, i) => d + (i ? Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) : 0),
    0,
  )
  const p = part(finish, region, { frame, tint })
  const rows = line.map(([r, y], j) => {
    if (j) run += Math.hypot(r - line[j - 1][0], y - line[j - 1][1])
    return Array.from({ length: sides + 1 }, (_, i) => {
      const a = (tau * i) / sides,
        c = Math.cos(a),
        d = Math.sin(a)
      const q = (r * cut(a, y)) / (Math.abs(c) ** n + Math.abs(d) ** n) ** (1 / n)
      return flat
        ? p.v(q * c * sx, y, q * d * sz, (q * c) / 0.3, (q * d) / 0.3)
        : p.v(q * c * sx, y, q * d * sz, (turns * i) / sides, span ? 1 - run / total : run / tall)
    })
  })
  for (let j = 1; j < rows.length; j++)
    for (let i = 0; i < sides; i++) p.f(rows[j - 1][i], rows[j][i], rows[j][i + 1], rows[j - 1][i + 1])
  p.done()
}
const mirror = (profile, k, lift = 0) => profile.map(([r, y]) => [Math.max(0, r - k), y + lift])
function ball(p, x, y, z, r, sides = 8, rings = 5) {
  const rows = Array.from({ length: rings + 1 }, (_, j) => {
    const b = -Math.PI / 2 + (Math.PI * j) / rings
    return Array.from({ length: sides + 1 }, (_, i) => {
      const a = (tau * i) / sides
      return p.v(
        x + r * Math.cos(b) * Math.cos(a),
        y + r * Math.sin(b),
        z + r * Math.cos(b) * Math.sin(a),
        i / sides,
        j / rings,
      )
    })
  })
  for (let j = 1; j <= rings; j++)
    for (let i = 0; i < sides; i++) p.f(rows[j - 1][i], rows[j][i], rows[j][i + 1], rows[j - 1][i + 1])
}

// The joinery: an ebony sill, a sign band and bronze round the opening. The
// street face is in the wood finish, which is drawn at any distance.
{
  const wide = 2 * half
  box(pose(0, ground, -0.035), wide, sill - ground, 0.09, 'ebony', 'ebony', 0.004, 'wood', 0.8)
  for (const i of [-1, 0, 1])
    box(
      pose(i * 0.955, ground + 0.055, 0.006),
      0.9,
      sill - ground - 0.1,
      0.018,
      'ebony',
      'ebony',
      0.006,
      'wood',
      1.25,
    )
  box(pose(0, sill, -0.02), wide, stage - sill + 0.004, 0.075, 'bronze', 'bronze', 0.004, 'wood', 1.5)
  box(pose(0, band[0], -0.03), wide, band[1] - band[0], 0.08, 'ebony', 'ebony', 0.004, 'wood', 0.95)
  for (const y of [band[0] - 0.012, band[1] - 0.008])
    box(pose(0, y, -0.018), wide, 0.02, 0.075, 'bronze', 'bronze', 0.004, 'wood', 1.5)
  for (const e of [-1, 1])
    box(
      pose(e * (half - 0.014), sill, -0.02),
      0.028,
      top - sill,
      0.06,
      'bronze',
      'bronze',
      0.005,
      'wood',
      1.35,
    )
  box(pose(0, top - 0.026, -0.02), wide, 0.026, 0.06, 'bronze', 'bronze', 0.004, 'wood', 1.35)
  // The name in cut bronze. Its wording is documented, its lettering is not.
  const word = 'A.A.HÉBRARD'
  const wides = { '.': 0.03, A: 0.15, H: 0.125, É: 0.105, B: 0.112, R: 0.115, D: 0.125 }
  let x = 0
  const slots = [...word].map((c, i) => {
    const slot = [x, wides[c]]
    x += wides[c] + (c === '.' ? (i > 2 ? 0.11 : 0.045) : word[i + 1] === '.' ? 0.012 : 0.05)
    return slot
  })
  const o = part('wood', 'gilt', { frame: pose(0, 0, 0.018), tint: 1.3 })
  lettering(o)(word, -(x - 0.05) / 2, band[0] + 0.078, 0.165, (i) => slots[i], 0.019)
  o.done()
}

// The room: silk walls between ebony battens, over a stage with a silk top.
{
  const wall = (frame, w, h) => {
    const o = part('goods', 'silk', { frame })
    grid(
      o,
      Math.round(w / 0.085),
      Math.round(h / 0.085),
      (u, v) => [(u - 0.5) * w, (1 - v) * h, 0],
      (u, v) => [(u * Math.round(w / 0.085)) / 4, (v * Math.round(h / 0.085)) / 4],
    )
    o.done()
  }
  const high = band[0] + 0.06 - stage
  wall(pose(0, stage, back), 2 * half, high)
  for (const e of [-1, 1])
    wall(pose(e * (half - 0.03), stage, (back - 0.03) / 2, 0, -e * (Math.PI / 2)), -back - 0.03, high)
  const o = part('goods', 'silk', { frame: pose(0, stage, 0), tint: 0.72 })
  grid(
    o,
    30,
    15,
    (u, v) => [(u - 0.5) * 2 * half, 0, lerp(back, -0.02, v)],
    (u, v) => [u * 7.5, v * 3.75],
  )
  o.done()
  const c = part('goods', 'card', { frame: pose(0, band[0] + 0.05, 0), tint: 0.6 })
  grid(c, 12, 6, (u, v) => [(u - 0.5) * 2 * half, 0, lerp(-0.08, back, v)])
  c.done()
  for (const x of [-half + 0.055, -0.5, 0.5, half - 0.055]) {
    box(pose(x, stage, back + 0.012), 0.044, high, 0.024, 'ebony', 'ebony', 0.004, 'gloss')
    box(pose(x, stage, back + 0.027), 0.007, high, 0.006, 'bronze', 'bronze', 0.002, 'plate', 1.4)
  }
  // Petrol velvet hangs in the middle bay, gathered by hand, so no two folds match.
  const hang = part('cloth', 'velvet', { tint: 1.1 })
  grid(
    hang,
    220,
    26,
    (u, v) => {
      const a =
        u * 82 + 2.1 * Math.sin(u * 17) + 1.2 * Math.sin(u * 41 + 1) + 0.5 * Math.sin(v * 3 + u * 9)
      const deep = 0.017 + 0.009 * Math.sin(u * 23 + 2) + 0.008 * v
      return [(u - 0.5) * 0.95, lerp(stage + high, stage + 0.004, v), back + 0.05 + deep * Math.sin(a)]
    },
    (u, v) => [u * 5, v * 14],
  )
  hang.done()
  box(pose(0, stage, back + 0.014), 2 * half - 0.03, 0.09, 0.028, 'ebony', 'ebony', 0.004, 'gloss')
  // Gathered silk lines the light above the sign.
  const veil = part('cloth', 'silk', { tint: 1.15, fill: 0.3 })
  grid(
    veil,
    360,
    8,
    (u, v) => {
      const a = u * 210 + 1.3 * Math.sin(u * 31) + 0.35 * Math.sin(v * 5 + u * 60)
      return [(u - 0.5) * (2 * half - 0.04), lerp(top - 0.03, band[1] - 0.02, v), -0.1 + (0.008 + 0.007 * v) * Math.sin(a)] // prettier-ignore
    },
    (u, v) => [u * 9, v * 2],
  )
  veil.done()
}

// Serrière's copper vase, read off the plate. 518 pixels stand for 40 cm, a
// size inferred from the hand of such pieces.
function vase(frame) {
  const k = 0.4 / 518
  const at = (list) => list.map(([r, y]) => [r * k, (648 - y) * k])
  const o = { hard: true, finish: 'plate', sides: 72 }
  const smooth = { ...o, hard: false }
  vessel(frame, at([[0, 646], [116, 646], [122, 640], [121, 632], [108, 622], [98, 612]]), 'copper', { ...o, tint: 0.95 }) // prettier-ignore
  vessel(frame, at([[98, 612], [126, 590], [156, 560], [181, 520], [194, 488], [199, 480]]), 'patina', { ...smooth, turns: 6, tint: 1.15 }) // prettier-ignore
  vessel(
    frame,
    at([
      [199, 481],
      [203, 477],
      [203, 471],
      [199, 467],
    ]),
    'copper',
    { ...o, turns: 6 },
  )
  vessel(frame, at([[199, 468], [204, 440], [206, 410], [207, 384]]), 'wander', { ...smooth, turns: 1, span: true }) // prettier-ignore
  vessel(frame, at([[206, 386], [213, 378], [214, 368], [210, 360], [204, 354]]), 'copper', { ...o, turns: 6, tint: 1.15 }) // prettier-ignore
  vessel(frame, at([[205, 356], [204, 325], [196, 290], [180, 260], [158, 238], [128, 222]]), 'ribbon', { ...smooth, turns: 1, span: true }) // prettier-ignore
  vessel(frame, at([[129, 223], [130, 210], [124, 206], [100, 203], [92, 199], [82, 185], [75, 168], [77, 155], [86, 147]]), 'copper', { ...o, turns: 4 }) // prettier-ignore
  vessel(frame, at([[85, 148], [88, 142], [87, 135], [82, 132], [77, 134], [73, 142]]), 'silver', { ...o, turns: 4 }) // prettier-ignore
  vessel(
    frame,
    at([
      [74, 141],
      [70, 160],
      [74, 185],
      [100, 215],
    ]),
    'patina',
    { ...o, tint: 0.4 },
  )
}

// His oval silver basket. The camera stood level with it, so the outline gives
// its height and length. The depth, at 62 in 100, is inferred.
function basket(frame) {
  const k = 0.5 / 652
  const wall = [[0, 0], [186, 1], [187, 8], [183, 14], [170, 20], [152, 27], [139, 36], [138, 46], [160, 52], [196, 68], [222, 90], [233, 112], [232, 132], [222, 148], [213, 156], [210, 160], [205, 158], [204, 150], [206, 130], [196, 95], [150, 66], [0, 60]] // prettier-ignore
  vessel(frame, wall.map(([r, y]) => [r * k, y * k]), 'silver', { sz: 0.62, hard: true, finish: 'plate', sides: 96, turns: 6, tint: 0.95 }) // prettier-ignore
  // Bunches of grapes hang between vine leaves, all the way round.
  for (let c = 0; c < 10; c++) {
    const a = Math.PI / 2 + (tau * c) / 10
    if (Math.abs(Math.cos(a)) > 0.96) continue
    const place = (y, off) => {
      const r = lerp(233, 214, Math.min(1, Math.abs(y - 118) / 46) ** 2)
      const q = a + off / (r * 0.8)
      return pose(r * k * Math.cos(q), y * k, r * k * 0.62 * Math.sin(q))
    }
    const o = part('plate', 'silver', { frame, tint: 1.05 })
    for (let row = 0; row < 8; row++) {
      const n = [5, 6, 6, 5, 4, 3, 2, 1][row]
      for (let i = 0; i < n; i++) {
        const e = place(142 - row * 9.6, (i - (n - 1) / 2) * 12.5 + 3 * (random() - 0.5)).elements
        ball(o, e[12], e[13], e[14], (6.6 + 1.2 * random()) * k, 7, 4)
      }
    }
    o.done()
    const b = a + tau / 20
    const f = frame
      .clone()
      .multiply(pose(231 * k * Math.cos(b), 122 * k, 231 * k * 0.62 * Math.sin(b), 0, Math.atan2(Math.cos(b) * 0.62, Math.sin(b)))) // prettier-ignore
    const p = part('plate', 'silver', { frame: f, tint: 0.95 })
    for (const [turn, long] of [
      [-1.57, 0.034],
      [-0.65, 0.031],
      [-2.5, 0.031],
      [0.35, 0.024],
      [2.8, 0.024],
    ])
      // prettier-ignore
      blade(p, 0, 0.008, turn, long, long * 0.34, 0.0035, 0.001, -0.002)
    p.done()
    tube(
      [-1, -0.6, 0, 0.6, 1].map((t) => {
        const q = b + t * 0.3
        const r = 224 * k
        return V(r * Math.cos(q), (150 - 5 * Math.cos(t * 5)) * k, r * 0.62 * Math.sin(q))
      }),
      0.0028,
      'silver',
      { frame, finish: 'plate', sides: 6 },
    )
  }
  // Two vine stems part at the rim and join in each curled handle.
  for (const e of [-1, 1]) {
    for (const [f, thick] of [
      [-1, 0.0085],
      [0, 0.011],
      [1, 0.0085],
    ]) {
      const c = new CatmullRomCurve3(
        [[196, 118, 62 * f], [228, 134, 42 * f], [262, 152, 20 * f], [296, 162, 9 * f], [318, 154, 6 * f], [324, 138, 4 * f]].map(([x, y, z]) => V(e * x * k, (y + 9 * Math.abs(f)) * k, z * k)), // prettier-ignore
      )
      tube(c.getSpacedPoints(26), (t, a) => thick * (1 - 0.35 * t) * (1 + 0.12 * Math.cos(3 * a + 9 * t)), 'silver', { frame, finish: 'plate', sides: 10 }) // prettier-ignore
    }
    const o = part('plate', 'silver', { frame })
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4,
        h = 1 - (2 * (i + 0.5)) / 26,
        r = Math.sqrt(1 - h * h)
      ball(o, e * (322 + 13 * h) * k, (142 + 14 * r * Math.sin(a)) * k, 15 * r * Math.cos(a) * k, 6.5 * k, 7, 4) // prettier-ignore
    }
    o.done()
  }
}

// A footed bowl of the same workshop, copper below a silver zigzag.
function coupe(frame) {
  const o = { hard: true, finish: 'plate', sides: 64 }
  vessel(frame, [[0, 0], [0.052, 0.001], [0.054, 0.007], [0.044, 0.013], [0.032, 0.022], [0.031, 0.03]], 'copper', o) // prettier-ignore
  vessel(frame, [[0.031, 0.03], [0.062, 0.043], [0.098, 0.066], [0.122, 0.094]], 'copper', { ...o, hard: false, turns: 5 }) // prettier-ignore
  vessel(frame, [[0.122, 0.094], [0.13, 0.112], [0.134, 0.132]], 'zigzag', { ...o, turns: 1, span: true }) // prettier-ignore
  vessel(frame, [[0.134, 0.132], [0.136, 0.136], [0.132, 0.137], [0.128, 0.12], [0.11, 0.085], [0.07, 0.055], [0.0005, 0.045]], 'patina', { ...o, turns: 5, tint: 1.2 }) // prettier-ignore
}

// Marinot blew colour, metal flecks and air into walls up to 2 cm thick. A
// coloured heart sits in clear glass. A clear piece shows both of its walls.
function glass(frame, profile, region, { wall = 0.008, clear = false, stopper, ...o } = {}) {
  const y0 = profile[0][1]
  const high = Math.max(...profile.map((p) => p[1]))
  const outside = [[0, y0], ...profile]
  if (clear) {
    vessel(frame, mirror(profile, wall, 0.004).map(([r, y]) => [r, Math.max(y, y0 + 1.6 * wall)]).reverse(), region, { ...o, finish: 'crystal' }) // prettier-ignore
    vessel(frame, outside, region, { ...o, finish: 'crystal' })
  } else {
    const heart = mirror(profile, wall).map(([r, y]) => [r, lerp(y0 + 1.5 * wall, high - 0.003, (y - y0) / (high - y0))]) // prettier-ignore
    vessel(frame, [[0, y0 + 1.5 * wall], ...heart], region, { ...o, finish: 'glaze' })
    vessel(frame, outside, 'shell', { ...o, finish: 'crystal' })
  }
  if (stopper) {
    const f = on(frame, 0, high, 0)
    const [kind, r] = stopper
    const shape =
      kind === 'ball'
        ? [[0.45, -0.2], [0.42, 0.06], [0.72, 0.3], [1, 0.95], [0.75, 1.6], [0.32, 1.88], [0, 1.94]]
        : [[0.7, -0.2], [0.72, 0], [0.8, 0.6], [1, 1.45], [0.95, 1.6], [0.5, 1.64], [0, 1.64]] // prettier-ignore
    const at = (q) => shape.map(([a, b]) => [a * r * q, b * r + (1 - q) * r * 0.8])
    if (!clear) vessel(f, at(0.7), region, { sides: 20, finish: 'glaze' })
    vessel(f, at(1), clear ? region : 'shell', { sides: 24, finish: 'crystal' })
  }
}
const facets = (n, d) => (a) => {
  const w = tau / n
  const q = ((((a + w / 2) % w) + w) % w) - w / 2
  return lerp(1, Math.cos(w / 2) / Math.cos(q), d)
}
// Forms and sizes of pieces in museums, listed in research/storefronts.md.
const glassware = {
  jar: (f) => glass(f, [[0.05, 0], [0.058, 0.006], [0.07, 0.06], [0.076, 0.13], [0.07, 0.172], [0.045, 0.19], [0.034, 0.196], [0.034, 0.21], [0.043, 0.216], [0.043, 0.222]], 'moss', { wall: 0.011 }), // prettier-ignore
  urn: (f) => glass(f, [[0.046, 0], [0.047, 0.012], [0.03, 0.026], [0.03, 0.036], [0.055, 0.07], [0.066, 0.13], [0.064, 0.18], [0.05, 0.205], [0.05, 0.214]], 'amber', { wall: 0.01, stopper: ['cone', 0.042] }), // prettier-ignore
  ruby: (f) => glass(f, [[0.026, 0.044], [0.028, 0.054], [0.052, 0.07], [0.062, 0.1], [0.052, 0.128], [0.03, 0.138], [0.028, 0.146]], 'ruby', { wall: 0.007, sz: 0.72, stopper: ['ball', 0.017] }), // prettier-ignore
  wound: (f) => glass(f, [[0.037, 0], [0.04, 0.004], [0.047, 0.05], [0.057, 0.092], [0.054, 0.102], [0.028, 0.126], [0.025, 0.134], [0.027, 0.14], [0.026, 0.144]], 'wound', { wall: 0.004, tall: 0.165, turns: 2, stopper: ['cone', 0.015] }), // prettier-ignore
  crackle: (f) => glass(f, [[0.05, 0], [0.056, 0.006], [0.06, 0.04], [0.055, 0.075], [0.032, 0.1], [0.02, 0.112], [0.019, 0.128], [0.023, 0.13], [0.023, 0.135]], 'crackle', { clear: true, wall: 0.007, sz: 0.68, stopper: ['ball', 0.013] }), // prettier-ignore
  lilac: (f) => glass(f, [[0.032, 0], [0.04, 0.005], [0.06, 0.045], [0.063, 0.075], [0.05, 0.112], [0.028, 0.13], [0.024, 0.146], [0.029, 0.148], [0.029, 0.156]], 'lilac', { clear: true, wall: 0.01, sz: 0.6, stopper: ['cone', 0.02] }), // prettier-ignore
  block: (f) => glass(f, [[0.052, 0], [0.056, 0.004], [0.057, 0.05], [0.057, 0.084], [0.05, 0.094], [0.022, 0.098], [0.02, 0.104]], 'ruby', { wall: 0.012, n: 5, sz: 0.58, stopper: ['ball', 0.012] }), // prettier-ignore
  bowl: (f) => glass(f, [[0.05, 0], [0.056, 0.006], [0.074, 0.05], [0.079, 0.1], [0.076, 0.13], [0.074, 0.136]], 'smoke', { clear: true, wall: 0.013 }), // prettier-ignore
  cutVase: (f) => glass(f, [[0.05, 0], [0.056, 0.006], [0.066, 0.04], [0.075, 0.085], [0.072, 0.115], [0.066, 0.127]], 'smoke', { clear: true, wall: 0.012, cut: facets(8, 0.9), sides: 48 }), // prettier-ignore
  round: (f) => glass(f, [[0.03, 0], [0.036, 0.003], [0.05, 0.032], [0.051, 0.05], [0.036, 0.074], [0.02, 0.082], [0.02, 0.088]], 'amber', { wall: 0.008, stopper: ['ball', 0.012] }), // prettier-ignore
  smoky: (f) => glass(f, [[0.034, 0], [0.038, 0.003], [0.046, 0.035], [0.045, 0.07], [0.026, 0.09], [0.021, 0.098], [0.024, 0.102]], 'smoke', { wall: 0.007, n: 3, stopper: ['ball', 0.012] }), // prettier-ignore
  flask: (f) => glass(f, [[0.032, 0], [0.036, 0.003], [0.038, 0.04], [0.036, 0.075], [0.02, 0.088], [0.016, 0.098]], 'lilac', { wall: 0.007, sz: 0.84, n: 4, cut: facets(6, 0.6), stopper: ['cone', 0.013] }), // prettier-ignore
  tall: (f) => glass(f, [[0.034, 0], [0.038, 0.004], [0.047, 0.05], [0.052, 0.09], [0.044, 0.12], [0.022, 0.134], [0.02, 0.142]], 'moss', { wall: 0.008, stopper: ['ball', 0.017] }), // prettier-ignore
}
const slab = (f) => {
  vessel(f, [[0, 0], [0.052, 0], [0.06, 0.008], [0.06, 0.03], [0.05, 0.036], [0.028, 0.038], [0.026, 0.046]], 'shell', { n: 5, sz: 0.62, finish: 'crystal' }) // prettier-ignore
  vessel(f, [[0, 0.008], [0.046, 0.009], [0.048, 0.026], [0.03, 0.031], [0.014, 0.034], [0.014, 0.05]], 'ruby', { n: 5, sz: 0.6, tint: 0.6 }) // prettier-ignore
}

// Where things stand. Silk and ebony blocks climb to the left, two glass
// shelves hang to the right and the copper vase stands between them.
const solids = [floor(stage, 0.005)]
function step(x, y, z, w, h, d, turn = 0, region = 'walnut') {
  box(pose(x, y, z, 0, turn), w, h, d, region, region, 0.005, 'goods', 1.1) // prettier-ignore
  // The top needs the print at its own size.
  const o = part('goods', region, { frame: pose(x, y + h + 0.0006, z, 0, turn), tint: 1.1 })
  const k = region === 'walnut' ? [0.17, 0.46] : [0.34, 0.34]
  grid(
    o,
    8,
    6,
    (u, v) => [(u - 0.5) * (w - 0.012), 0, (v - 0.5) * (d - 0.012)],
    (u, v) => [(u * w) / k[0], (v * d) / k[1]],
  )
  o.done()
  solids.push(block(V(x, y + h / 2, z), V(w / 2, h / 2, d / 2), turn, 0.006))
  return y + h
}
const a1 = step(-0.1, stage, -0.92, 0.62, 0.3, 0.56, 0.05)
const a2 = step(-0.08, a1, -0.94, 0.44, 0.34, 0.42, 0.05)
box(pose(-0.08, a1 + 0.004, -0.94, 0, 0.05), 0.452, 0.012, 0.432, 'silver', 'silver', 0.002, 'plate')
vase(pose(-0.08, a2, -0.94, 0, 0.35))

const b1 = step(-1.02, stage, -1.04, 0.66, 0.52, 0.6, 0.12, 'silk')
const b2 = step(-0.98, stage, -0.56, 0.5, 0.3, 0.36, 0.2, 'silk')
const b3 = step(-1.14, b1, -1.16, 0.3, 0.16, 0.26, 0.12)
coupe(pose(-1.14, b3, -1.16))
glassware.bowl(pose(-0.84, b1, -0.9))
// A beaten charger leans on the wall behind them.
{
  const f = pose(-0.88, b1 + 0.25, back + 0.14, Math.PI / 2 - 0.2).multiply(pose(0, 0, 0, 0, 0.4))
  const o = { hard: true, finish: 'plate', sides: 96 }
  vessel(f, [[0.27, 0.03], [0.276, 0.034], [0.272, 0.039], [0.262, 0.036]], 'silver', { ...o, turns: 8 }) // prettier-ignore
  vessel(
    f,
    [
      [0.262, 0.036],
      [0.23, 0.03],
      [0.198, 0.026],
    ],
    'zigzag',
    { ...o, turns: 2, span: true },
  )
  vessel(f, [[0.198, 0.026], [0.188, 0.031], [0.179, 0.026], [0.165, 0.008], [0.12, 0.002], [0.06, 0.001], [0.0005, 0.004]], 'copper', { ...o, flat: true }) // prettier-ignore
}
const c1 = step(0.52, stage, -0.5, 0.74, 0.17, 0.42, -0.12)
basket(pose(0.52, c1, -0.5, 0, -0.2))

// Two plates of glass on bronze posts carry the smaller pieces.
const shelves = [1.2, 1.56, 1.88]
{
  const x0 = 0.52,
    x1 = 1.36,
    z0 = -1.34,
    z1 = -1.02
  for (const y of shelves)
    box(pose((x0 + x1) / 2, y - 0.01, (z0 + z1) / 2), x1 - x0, 0.01, z1 - z0, 'shell', 'shell', 0.002, 'crystal') // prettier-ignore
  for (const x of [x0 + 0.03, x1 - 0.03])
    for (const z of [z0 + 0.03, z1 - 0.03]) {
      tube([V(x, stage, z), V(x, 1.3, z), V(x, 2.09, z)], 0.007, 'bronze', { finish: 'plate', sides: 12, tint: 1.5 }) // prettier-ignore
      const o = part('plate', 'bronze', { tint: 1.6 })
      ball(o, x, 2.098, z, 0.012, 12, 8)
      for (const y of shelves) ball(o, x, y - 0.015, z, 0.011, 12, 6)
      o.done()
    }
}
const put = (name, x, y, z, turn = 0) => glassware[name](pose(x, y, z, 0, turn))
put('urn', 0.68, shelves[0], -1.19)
put('block', 0.88, shelves[0], -1.1, 0.35)
put('jar', 1.05, shelves[0], -1.22)
put('round', 1.24, shelves[0], -1.12)
put('lilac', 0.67, shelves[1], -1.16, -0.2)
put('wound', 0.86, shelves[1], -1.22, 0.4)
put('crackle', 1.04, shelves[1], -1.12, 0.25)
put('tall', 1.23, shelves[1], -1.2)
put('cutVase', 0.69, shelves[2], -1.2, 0.4)
put('ruby', 0.9, shelves[2] - 0.036, -1.14, -0.4)
slab(pose(0.9, shelves[2], -1.14, 0, -0.4))
put('wound', 1.06, shelves[2], -1.22, -0.8)
put('crackle', 1.24, shelves[2], -1.14, -0.3)
slab(pose(-1.09, b2, -0.6, 0, 0.3))
put('ruby', -1.09, b2, -0.6, 0.3)
put('cutVase', -0.89, b2, -0.52, 0.2)
put('smoky', -0.5, stage, -0.34, 0.3)
put('flask', -0.36, stage, -0.42, -0.5)
put('round', 1.17, stage, -0.36, 0.4)
put('wound', 1.25, stage, -0.58, 2.2)
put('block', -1.02, stage, -0.24, 0.5)
put('tall', -1.17, stage, -0.33)
put('lilac', 0.98, stage, -0.2, -0.3)
put('jar', -0.24, stage, -0.5)
put('smoky', 0.03, stage, -0.36, -0.3)

// A length of petrol velvet falls from behind the vase over the steps.
{
  const nx = 46,
    ny = 92,
    w = 0.62,
    long = 1.28
  const sim = drape({
    nx,
    ny,
    at: (u, v) =>
      V(
        -0.62 + 0.24 * v + (u - 0.5) * w * 0.9,
        a1 + 0.46 - 0.1 * v + 0.02 * Math.sin(u * 13 + v * 3),
        -1.28 + v * long * 0.94 + 0.03 * Math.sin(u * 9),
      ),
    solids: [...solids, (p) => (p.z = Math.max(p.z, back + 0.02))],
    steps: 420,
    bend: 0.06,
  })
  emit(sim, 'velvet', (u, v) => [u * 1.6, v * 13], { tint: 1.25 })
}

// Degas modelled the apple pickers in wax. Hébrard's foundry cast it in 1920.
{
  const h = JSON.parse(readFileSync(new URL('hebrard-relief.json', import.meta.url)))
  const w = 0.476,
    t = 0.451
  const f = pose(0, 1.98, back + 0.1)
  box(on(f, 0, -0.07, 0), w + 0.17, t + 0.14, 0.022, 'silk', 'silk', 0.004, 'goods', 1)
  for (const [x, y, a, b] of [
    [0, -0.09, w + 0.21, 0.026],
    [0, t + 0.064, w + 0.21, 0.026],
    [-w / 2 - 0.092, -0.09, 0.026, t + 0.18],
    [w / 2 + 0.092, -0.09, 0.026, t + 0.18],
  ])
    // prettier-ignore
    box(on(f, x, y, 0.006), a, b, 0.036, 'ebony', 'ebony', 0.004, 'gloss')
  box(on(f, 0, 0, 0.022), w - 0.004, t - 0.004, 0.034, 'bronze', 'bronze', 0.006, 'gloss', 0.5)
  const n = h.length
  const o = part('gloss', 'relief', { frame: on(f, 0, 0, 0.03), tint: 1.1 })
  grid(o, n - 1, n - 1, (u, v) => {
    const e = Math.min(1, 14 * Math.min(u, 1 - u, v, 1 - v))
    return [(u - 0.5) * w, (1 - v) * t, (0.012 + 0.016 * h[Math.round(v * (n - 1))][Math.round(u * (n - 1))]) * e ** 0.5] // prettier-ignore
  })
  o.done()
}

// Small cards lean by the pieces. They carry no words, since none are known.
for (const [x, y, z, a] of [
  [-0.62, stage, -0.22, 0.3],
  [0.2, stage, -0.24, -0.15],
  [1.16, stage, -0.17, -0.3],
  [-0.84, b2, -0.41, 0.2],
])
  // prettier-ignore
  box(pose(x, y, z, -0.35, a), 0.07, 0.045, 0.002, 'card', 'card', 0.0006, 'goods')

// Polished metal is made of what it mirrors. Bake the room as a visitor sees it
// from the front: the lamps behind the window head, the edge of the bright
// opening to the left, a paler one to the right, and the dark stage below.
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
const relief = (n, finish) => {
  const metal = finish === 'plate'
  if (!metal && finish !== 'crystal') return 1
  // Every hammer stroke tips its facet a little. Glass is smooth.
  const w = (k) => (metal ? 0.04 * Math.sin(k * n.x + 1.7 * k * n.y + 2.3 * k * n.z) : 0)
  const m = V(n.x + w(71), n.y + w(97), n.z + w(83)).normalize()
  const x = 2 * m.z * m.x,
    y = 2 * m.z * m.y,
    ahead = smooth(-0.5, 0.2, 2 * m.z * m.z - 1)
  const lamps = smooth(0.45, 0.6, y) * smooth(0.95, 0.8, y) * ahead
  const left = Math.exp(-(((x + 0.55) / 0.12) ** 2)) * smooth(-0.35, 0, y) * ahead
  const right = Math.exp(-(((x - 0.75) / 0.1) ** 2)) * ahead
  if (!metal) return 0.5 + 0.7 * Math.max(0.55 * lamps, 0.9 * left, 0.45 * right)
  return 0.1 + 0.16 * smooth(-0.9, 0.5, y) + 0.8 * lamps + 0.95 * left + 0.35 * right
}
bake(new URL('hebrard/hebrard.bin', import.meta.url), {
  relief,
  finishes: ['plate', 'wood', 'goods', 'gloss', 'glaze', 'cloth', 'crystal'],
  low: V(-1.54, 0.14, -1.58),
  dims: [140, 184, 78],
  below: (q) => q.y < 0.2 || q.z < back - 0.03 || (q.z < 0 && Math.abs(q.x) > half + 0.02),
})
