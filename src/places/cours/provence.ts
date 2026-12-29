import { Color, Vector3 } from 'three'
import { Form, type XYZ } from './form.ts'
import { bankHeight, provence, provenceHeight } from './provencePlan.ts'
import { chequer, chequers, towerWindow } from './provenceArms.ts'
import { coping, eaveLamps, genoise, gutter, ridgeTiles, tileRoof } from './provenceRoofs.ts'
import { crookedStems, jarAt, ledgePots, vineStems } from './provenceGarden.ts'
import { provenceHearth } from './provenceHearth.ts'

// The Provence pavilion. The house with its tower follows A45671S and A45647S,
// the garden court A46128S, A46145S and A46192S, the gallery A45649S and
// A73815X. The north side is on no photograph and follows the plan.
export const wash = 0xebe6dc // the house
export const rose = 0xd7cfc5 // the court, limewashed with a little pink
const lime = 0xe6e1d9 // inside the arches
const pillar = 0xcbcac0 // the columns, a greyer wash
export const straw = 0xd8ccb5 // the gallery
const terracotta = 0x8f6150
export const green = 0x6a837d
const shutter = 0x587565
const flag = 0x9d978c
const timber = 0x5b4a3b
const downpipe = 0xc4b6a4
// The boards over the arches, greyer and darker than the paint of the doors (A45671S).
const boards = 0x566c61
const elbow = 0x7d5a47
// Under the deep eave the boards are nearly black in A46192S, a quarter of the shaded stone below them.
const sooty = 0x3a3029
const { floor, court, range, hearth, passage, gallery, mas, well } = provence

type Hole = number[][]
// An opening with a round head. A sill or the ground closes it below.
const arch = (l: number, r: number, low: number, apex: number, sides = 22): Hole => {
  const R = (r - l) / 2,
    c = (l + r) / 2
  return [
    [l, low],
    ...Array.from({ length: sides + 1 }, (_, i) => {
      const a = Math.PI * (1 - i / sides)
      return [c + R * Math.cos(a), apex - R + R * Math.sin(a)]
    }),
    [r, low],
  ]
}
const square = (l: number, r: number, b: number, t: number): Hole => [
  [l, b],
  [r, b],
  [r, t],
  [l, t],
]
const oval = (x: number, y: number, a: number, b: number): Hole =>
  Array.from({ length: 28 }, (_, i) => {
    const t = (i * 2 * Math.PI) / 28
    return [x + a * Math.cos(t), y + b * Math.sin(t)]
  })
// Draw in a wall that runs north and south. x becomes z of the plan and depth
// runs from the plane at `x` towards the west.
const facingWest = (f: Form, x: number, fn: () => void) => f.at(x, 0, 0, 90, fn)
const slab = (
  f: Form,
  colour: number,
  outline: Hole,
  z: number,
  deep: number,
  holes: Hole[] = [],
  tone = 1,
) => {
  // The house and its tower have a fine, even roughcast, best seen in the shade (A45671S).
  f.use(colour === wash ? 'stucco' : 'plaster', colour, tone)
  f.slab(outline, z, deep, holes, true)
}
// Whiter wash on the thickness of a wall, as the arches of A46192S and A46128S have it. It leaves
// the foot open where `closed` is false.
function reveal(f: Form, hole: Hole, z: number, deep: number, closed: boolean) {
  f.use('plaster', lime)
  const cx = (hole[0][0] + hole[hole.length - 1][0]) / 2
  const near = hole.map(([x, y], i) => {
    const a = hole[Math.max(0, i - 1)],
      b = hole[Math.min(hole.length - 1, i + 1)]
    const l = Math.hypot(b[0] - a[0], b[1] - a[1])
    const n = new Vector3((b[1] - a[1]) / l, -(b[0] - a[0]) / l, 0)
    // The straight jambs face each other squarely.
    if (i < 2 || i > hole.length - 3) n.set(Math.sign(cx - x), 0, 0)
    return { x, y, n }
  })
  for (let i = 1; i < near.length; i++) {
    const [a, b] = [near[i - 1], near[i]]
    const p = (q: typeof a, w: number): XYZ => [q.x, q.y, w]
    const [u, v, h] = [a.y + a.x, b.y + b.x, z + deep]
    f.tri(p(a, h), p(a, z), p(b, z), [a.n, a.n, b.n], [h, u, z, u, z, v])
    f.tri(p(a, h), p(b, z), p(b, h), [a.n, b.n, b.n], [h, u, z, v, h, v])
  }
  if (!closed) return
  const [l, r, y] = [near[0].x, near[near.length - 1].x, hole[0][1]]
  f.quad([l, y, z + deep], [r, y, z + deep], [r, y, z], [l, y, z])
}

// A wall whose street face, at z = 0, was darkened by a summer of dust: brown with splashed
// earth over the lowest half metre, and streaked under the sills, in patches and not in bands
// (A46128S, A46192S). The openings stay without their thickness, see `reveal`. `beside` is how high and deep the walls are that go on at its two ends.
// What they cover is left out: the sunlit end of a wall showed as a pale line where two faces meet.
function streetWall(
  f: Form,
  x0: number,
  x1: number,
  top: number,
  deep: number,
  holes: Hole[],
  beside: (readonly [top: number, deep: number] | undefined)[] = [],
) {
  const foot = 0
  f.use('plaster', rose)
  // The face towards the court, the two ends and the top.
  const gates = holes.filter((h) => h[0][1] <= foot)
  f.slab(
    [
      [x0, foot],
      ...gates.flatMap((h) => [[h[0][0], foot], ...h.slice(1, -1), [h[h.length - 1][0], foot]]),
      [x1, foot],
      [x1, top],
      [x0, top],
    ],
    -deep,
    0,
    holes.filter((h) => h[0][1] > foot),
    true,
  )
  for (const [i, x] of [x0, x1].entries()) {
    const [high, back] = beside[i] ?? [foot, 0]
    const end = (y0: number, y1: number, z: number) => {
      const [a, b] = i ? [z, -deep] : [-deep, z]
      f.quad([x, y0, a], [x, y0, b], [x, y1, b], [x, y1, a])
    }
    if (high < top) end(high, top, 0)
    if (high > foot && back < deep) end(foot, Math.min(high, top), -back)
  }
  f.quad([x0, top, 0], [x1, top, 0], [x1, top, -deep], [x0, top, -deep])
  const base = new Color(rose)
  const bump = (a: number, b: number, n: number) =>
    Math.sin(a * 1.7 + n) * Math.cos(b * 2.1 - n * 1.3) + 0.5 * Math.sin(a * 4.3 - b * 3.1 + n * 2.7)
  const tint = (x: number, y: number): XYZ => {
    const reach = 0.5 + 0.2 * bump(x, 0, 1)
    const dust = Math.max(0, 1 - y / Math.max(0.15, reach + 0.25)) ** 1.4
    let k = 0.8 * (1 + 0.045 * bump(x * 0.8, y, 4)) * (1 - 0.42 * dust)
    // Water from the plant boxes has run down the wall below them.
    for (const h of holes)
      if (h[0][1] > 0.5) {
        const [l, r] = [h[0][0], h[h.length - 1][0]]
        const across = Math.max(0, Math.min(1, (x - l + 0.15) / 0.3, (r + 0.15 - x) / 0.3))
        const down = Math.max(0, h[0][1] - y)
        if (down > 0) k *= 1 - 0.26 * across * Math.exp(-down / 0.45) * (0.7 + 0.5 * bump(x * 3, 0, 9))
      }
    return [base.r * k, base.g * k * (1 - 0.05 * dust), base.b * k * (1 - 0.2 * dust)]
  }
  const cuts = new Set<number>([x0, x1])
  for (const h of holes) for (const [x] of h) if (x > x0 && x < x1) cuts.add(x)
  for (let x = x0 + 0.2; x < x1; x += 0.2)
    if (![...cuts].some((c) => Math.abs(c - x) < 0.06)) cuts.add(x)
  const xs = [...cuts].sort((a, b) => a - b)
  // Height of the arch over x, from the outline itself.
  const over = (h: Hole, x: number) => {
    for (let i = 2; i < h.length - 1; i++)
      if (x <= h[i][0] + 1e-9) {
        const [a, b] = [h[i - 1], h[i]]
        return a[1] + ((b[1] - a[1]) * (x - a[0])) / Math.max(1e-9, b[0] - a[0])
      }
    return h[h.length - 2][1]
  }
  const z = 0
  const strip = (a: number, b: number, low: [number, number], high: [number, number]) => {
    const n = Math.max(1, Math.round(Math.max(high[0] - low[0], high[1] - low[1]) / 0.2))
    for (let i = 0; i < n; i++) {
      const at = (x: number, k: 0 | 1, t: number): XYZ => [x, low[k] + (high[k] - low[k]) * t, z]
      const [p, q, s, t] = [
        at(a, 0, i / n),
        at(b, 1, i / n),
        at(b, 1, (i + 1) / n),
        at(a, 0, (i + 1) / n),
      ]
      const c = [p, q, s, t].map((v) => tint(v[0], v[1]))
      f.tri(p, q, s, undefined, undefined, [c[0], c[1], c[2]])
      f.tri(p, s, t, undefined, undefined, [c[0], c[2], c[3]])
    }
  }
  for (let i = 1; i < xs.length; i++) {
    const [a, b] = [xs[i - 1], xs[i]]
    if (b - a < 1e-6) continue
    const h = holes.find((h) => a >= h[0][0] - 1e-6 && b <= h[h.length - 1][0] + 1e-6)
    if (!h) strip(a, b, [foot, foot], [top, top])
    else {
      if (h[0][1] > foot) strip(a, b, [foot, foot], [h[0][1], h[0][1]])
      strip(a, b, [over(h, a), over(h, b)], [top, top])
    }
  }
}

// The pergolas were a greyer green than the doors, by the sunlit one in A46192S.
const weathered = 0x666e65
const beam = (f: Form, a: XYZ, b: XYZ, w: number, d: number, colour = weathered) => {
  f.use('wood', colour, f.vary(0.06))
  f.bar(a, b, w, d)
}

// Green pergola on limewashed columns. Two beams run along x and rafters cross them.
function pergola(f: Form, x0: number, x1: number, near: number, far: number, y: number) {
  for (const z of [near, far]) beam(f, [x0, y + 0.13, z], [x1, y + 0.13, z], 0.13, 0.25)
  const n = Math.round((x1 - x0) / 0.75)
  const over = near > far ? 0.42 : -0.42
  for (let i = 0; i <= n; i++) {
    const x = x0 + 0.12 + ((x1 - x0 - 0.24) * i) / n
    // Thin laths: from the avenue the sky shows between them.
    beam(f, [x, y + 0.28, near + over], [x, y + 0.28, far - over], 0.06, 0.055)
  }
}
const column = (f: Form, x: number, z: number, y0: number, y1: number, r: number, colour: number) => {
  f.use('plaster', colour)
  f.lathe(
    x,
    z,
    [
      [y0, r * 1.02],
      [y0 + 0.9 * (y1 - y0), r * 0.97],
      [y1, r * 0.97],
      [y1, 0],
    ],
    20,
  )
}

function steps(f: Form, x0: number, x1: number, dir: 1 | -1, front: number) {
  // Six treads. The lowest nose stands furthest out.
  f.use('stone', flag)
  const n = 6,
    going = 0.32
  for (let i = 0; i < n; i++) {
    const top = (floor * (i + 1)) / n
    const near = front - i * going,
      far = front - n * going
    const [a, b] = [Math.min(near * dir, (far - 0.02) * dir), Math.max(near * dir, (far - 0.02) * dir)]
    f.box((x0 + x1) / 2, top - floor / n, (a + b) / 2, x1 - x0, floor / n, b - a, 0.018)
  }
}

function passages(f: Form) {
  for (const [k, [x0, x1]] of [passage.west, passage.east].entries()) {
    const colour = k ? wash : pillar
    f.use('stone', 0xaba59a)
    f.box((x0 + x1) / 2, 0, -5.6, x1 - x0, floor, 9.7)
    steps(f, x0 + 0.34, x1 - 0.34, 1, passage.steps)
    steps(f, x0 + 0.34, x1 - 0.34, -1, 13.25)
    for (const [s, z, back] of [
      [1, 0.86, -0.1],
      [-1, -13, -11.9],
    ])
      for (const x of [x0 + 0.02, x1 + 0.04]) {
        // A round foot runs back to the wall behind. The front column stands on it.
        f.use('stone', flag)
        f.lathe(
          x,
          z,
          [
            [0, 0.4],
            [0.52, 0.4],
            [0.55, 0.37],
            [0.55, 0],
          ],
          24,
        )
        f.box(x, 0, z - s * 0.45, 0.78, 0.55, 0.9, 0.015)
        column(f, x, z, 0.55, 3.66, 0.185, colour)
        // The one beside the arcade stands on the low wall.
        if (s > 0 && !k && x === x0 + 0.02) column(f, x - 0.02, -0.2, court.low, 3.66, 0.2, colour)
        else column(f, x, back, floor, 3.66, 0.2, colour)
      }
    pergola(f, x0 - 0.42, x1 + 0.4, 0.86, -1.8, 3.66)
    pergola(f, x0 - 0.42, x1 + 0.4, -13, -11.9, 3.66)
  }
}

// Low iron stand for a pot just inside the gate.
function stand(f: Form, x: number, y: number, z: number) {
  const [w, d, h] = [0.235, 0.14, 0.34]
  f.use('metal', 0x2c2b28)
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) f.bar([x + s * w, y, z + t * d], [x + s * w, y + h, z + t * d], 0.014)
    for (const v of [0.05, 0.24, h]) {
      f.bar([x - w, y + v, z + s * d], [x + w, y + v, z + s * d], 0.01)
      f.bar([x + s * w, y + v, z - d], [x + s * w, y + v, z + d], 0.01)
    }
    for (let i = 1; i < 6; i++) {
      const u = x - w + (i * 2 * w) / 6
      f.bar([u, y + 0.05, z + s * d], [u, y + 0.24, z + s * d], 0.006)
    }
  }
  f.use('mud', 0x5a4a3a)
  f.box(x, y + 0.05, z, 2 * w - 0.04, 0.08, 2 * d - 0.04, 0.01)
}

// A flower box of four dark boards that stands or hangs on one corner, with a board set back in its
// front. (x, y) is the middle of the front, which looks to +z before it is turned.
function cornerBox(f: Form, x: number, y: number, z: number, turn: number, side: number, deep: number) {
  const t = 0.013,
    h = (side * Math.SQRT2) / 2,
    k = h - t * Math.SQRT2
  const ring = (r: number, d: number): XYZ[] => [
    [0, r, d],
    [-r, 0, d],
    [0, -r, d],
    [r, 0, d],
  ]
  f.at(x, y, z, turn, () => {
    const [front, inner, sunk, back] = [ring(h, 0), ring(k, 0), ring(k, -0.02), ring(h, -deep)]
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      f.use('wood', 0x6a665b, f.vary(0.1))
      f.quad(back[i], back[j], front[j], front[i])
      f.use('wood', 0x837e70, f.vary(0.1))
      f.quad(front[i], front[j], inner[j], inner[i])
      f.quad(inner[i], inner[j], sunk[j], sunk[i])
    }
    f.use('wood', 0x4d4b45, f.vary(0.12))
    f.quad(sunk[0], sunk[1], sunk[2], sunk[3])
    f.quad(back[3], back[2], back[1], back[0])
  })
}

function gardenCourt(f: Form) {
  const { wall, windows, gate, ground, sill, apex, low, pier, west } = court
  // The arcade towards the avenue.
  const holes = [
    arch(windows[0][0], windows[0][1], sill, apex),
    arch(windows[1][0], windows[1][1], sill, apex),
  ]
  const [g0, g1] = gate
  const head = arch(g0, g1, -0.1, apex)
  streetWall(
    f,
    wall.x0,
    wall.x1,
    wall.top,
    wall.deep,
    [holes[0], head, holes[1]],
    [
      [low, 0.4],
      [low, 0.4],
    ],
  )
  for (const h of holes) reveal(f, h, -wall.deep, wall.deep, true)
  reveal(f, head, -wall.deep, wall.deep, false)
  coping(f, wall.x0 - 0.1, wall.x1 + 0.1, wall.top, -wall.deep, 0)
  f.use('stone', 0xd3ccbf)
  f.box(-10.81, 1, 0.01, 0.42, 0.97, 0.05, 0.004)
  // Two stone treads at the gate.
  f.use('stone', flag)
  f.box((g0 + g1) / 2, 0, -0.02, g1 - g0 + 0.62, 0.125, 1.2, 0.012)
  f.box((g0 + g1) / 2, 0.125, -0.12, g1 - g0 - 0.01, 0.125, 0.78, 0.012)
  // Low walls either side of the arcade.
  streetWall(f, wall.x1, passage.west[0] + 0.2, low, 0.4, [], [[wall.top, wall.deep]])
  streetWall(f, west - 0.4, wall.x0, low, 0.4, [], [undefined, [wall.top, wall.deep]])
  // A strip right behind each joint, so that no light from the court shows between the two faces.
  f.use('plaster', rose)
  for (const x of [wall.x0, wall.x1])
    f.quad(
      [x - 0.03, 0, -0.005],
      [x + 0.03, 0, -0.005],
      [x + 0.03, low, -0.005],
      [x - 0.03, low, -0.005],
    )
  column(f, west - 0.05, -0.32, low, pier, 0.17, rose)
  column(f, west - 0.1, 0.02 - 0.3, low, 2.8, 0.1, rose)
  // The west wall behind the statue is open in the middle, with a pier on each side.
  facingWest(f, west, () => {
    slab(f, rose, square(-2, -0.38, 0, low), 0, 0.3)
    slab(f, rose, square(-2.52, -1.98, 0, pier), 0, 0.42)
    slab(f, rose, square(-5.79, -5.25, 0, pier), 0, 0.42)
    slab(f, rose, square(-7.2, -5.77, 0, low), 0, 0.3)
  })
  for (const [z0, z1] of [
    [-2.85, 0.1],
    [-7.15, -4.95],
  ]) {
    for (const x of [west - 0.02, west - 0.36])
      beam(f, [x, pier + 0.13, z0], [x, pier + 0.13, z1], 0.09, 0.24)
    for (let z = z0 + 0.25; z < z1; z += 0.42)
      beam(f, [west + 0.28, pier + 0.3, z], [west - 0.68, pier + 0.3, z], 0.07, 0.1)
  }
  // White bases on the bank, with a chain from one to the other. The small painted saint on the left one
  // is left out until it can be carved well.
  f.use('plaster', lime)
  const bases = [
    [-7.88, -5.6, 0.48],
    [-6.1, -5.14, 0.64],
  ]
  const [p, q] = bases.map(([x, z, h]) => [x, bankHeight(x, z) + h, z])
  // They are turned to the gate.
  for (const [x, y, z] of [p, q])
    f.at(x, 0, z, 45, () => f.box(0, ground - 0.02, 0, 0.48, y - ground + 0.02, 0.48, 0.012))
  f.at(p[0], p[1], p[2], 45, () => f.box(0, 0, 0, 0.29, 0.24, 0.29, 0.01))
  f.use('metal', 0x57544d)
  const [from, to]: XYZ[] = [
    [p[0] + 0.02, p[1] - 0.2, p[2] + 0.33],
    [q[0] - 0.33, q[1] - 0.06, q[2] - 0.02],
  ]
  f.tube(
    Array.from({ length: 13 }, (_, i): XYZ => {
      const t = i / 12
      return [
        from[0] + (to[0] - from[0]) * t,
        from[1] + (to[1] - from[1]) * t - 0.5 * t * (1 - t),
        from[2] + (to[2] - from[2]) * t,
      ]
    }),
    0.011,
    6,
  )
  vineStems(f)
  stand(f, -10.79, ground, -1.05)
  // Dark troughs for the geraniums on both sills.
  f.use('wood', 0x3d3a2f)
  for (const [l, r] of windows) {
    f.box((l + r) / 2, sill + 0.004, -0.27, r - l - 0.05, 0.13, 0.22, 0.008)
    // Square boxes stand on their corners in a row before them, tip to tip (large scan of A46192S).
    const n = Math.round((r - l - 0.06) / 0.236),
      w = (r - l - 0.06) / n
    for (let i = 0; i < n; i++)
      cornerBox(f, l + 0.03 + (i + 0.5) * w, sill + w / 2, 0, 3 * f.vary(1) - 3, w * 0.7, 0.24)
  }
  // Three more hang among the climbers, on the back range, at the low roof beside it and on the pier by the gallery.
  cornerBox(f, -8.02, 3.73, -8.72, -40, 0.2, 0.17)
  cornerBox(f, -8.11, 2.77, -5.5, 24, 0.19, 0.17)
  cornerBox(f, -5.42, 3.45, -5.85, -20, 0.2, 0.17)
  // Beside the steps up to the gallery.
  facingWest(f, passage.west[0], () => {
    slab(f, rose, square(-2.12, -0.1, 0, low + 0.03), -0.02, 0.36)
    slab(f, rose, square(-2.12, -1.52, 0, pier), -0.02, 0.36)
    slab(f, rose, square(-7.1, -5.7, 0, low + 0.03), -0.02, 0.36)
    slab(f, rose, square(-6.2, -5.7, 0, pier), -0.02, 0.36)
  })
  f.use('stone', flag)
  for (let i = 0; i < 3; i++) {
    const top = ground + ((floor - ground) * (i + 1)) / 3
    f.box(-5.05 - (0.95 - i * 0.32) / 2, 0, -3.55, 0.95 - i * 0.32, top, 2.86, 0.015)
  }
}

// The range at the back of the court: a deep eave on braces, two side rooms and
// the wall behind the fireplace with its green doors.
function backRange(f: Form) {
  const { back, wall, eave, ridge, east, rooms, front } = range
  const west = rooms[0][0],
    apex = 2.79,
    beamed = 4.03
  const doors = range.doors.map((x): [number, number] => [x - range.door / 2, x + range.door / 2])
  const outline = [
    [west, 0],
    ...arch(...doors[0], 0, apex),
    // The chamber of the fireplace reaches through the wall.
    [hearth.x - 1.96, 0],
    [hearth.x - 1.96, 2.64],
    [hearth.x + 1.96, 2.64],
    [hearth.x + 1.96, 0],
    ...arch(...doors[1], 0, apex),
    [east, 0],
    // Up to the roof, which slopes over it.
    [east, 4.96],
    [west, 4.96],
  ]
  slab(f, rose, outline, wall - 0.3, 0.3)
  for (const x of range.doors) courtDoor(f, x, range.door, court.ground + 0.12, apex, wall - 0.25)
  f.use('stone', flag)
  for (const [l, r] of doors)
    f.box((l + r) / 2, 0, wall - 0.16, r - l - 0.01, court.ground + 0.11, 0.38, 0.01)
  // Dark rooms behind the glass.
  f.use('plaster', 0x4a4640)
  f.box((west + east) / 2, court.ground, wall - 1.5, east - west - 0.8, 3.4, 0.1)
  const gable = [
    [back, 0],
    [front, 0],
    [front, eave.y + 0.02],
    [ridge.z, ridge.y - 0.15],
    [back, 4.3],
  ]
  facingWest(f, west + 0.3, () => slab(f, rose, gable, 0, 0.3, [oval(-9, 2.6, 0.42, 0.6)]))
  facingWest(f, east, () => slab(f, rose, gable, 0, 0.24))
  // The end wall of the court closes on the right door (A47900S).
  slab(f, rose, square(range.end, east - 0.2, 0, eave.y), wall - 0.05, front - 0.3 - wall)
  facingWest(f, rooms[0][1], () =>
    slab(
      f,
      rose,
      gable.map(([z, y]) => [Math.max(z, wall), y]),
      0,
      0.3,
    ),
  )
  // A deep beam carries the eave between two piers. Only the western one has a slanting brace: A47900S
  // and A46192S show none in the east.
  for (const [k, [x0, x1]] of rooms.entries()) {
    // The eastern pier stands a hand's breadth before the end wall (A46192S).
    slab(f, rose, square(x0, k ? x1 + 0.17 : x1, 0, eave.y), front - 0.35, 0.35)
    if (k) continue
    beam(
      f,
      [x1 + 1.35, beamed + 0.02, front - 0.13],
      [x1 - 0.02, 2.52, front - 0.13],
      0.17,
      0.15,
      timber,
    )
  }
  beam(
    f,
    [rooms[0][1] - 0.1, beamed + 0.14, front - 0.15],
    [rooms[1][0] + 0.1, beamed + 0.14, front - 0.15],
    0.24,
    0.24,
    sooty,
  )
  // Boards close the ceiling behind the beam.
  f.use('wood', sooty, 0.8)
  f.box(
    (rooms[0][1] + rooms[1][0]) / 2,
    beamed + 0.3,
    (wall + front) / 2 - 0.1,
    rooms[1][0] - rooms[0][1],
    0.04,
    front - wall,
  )
  // A low tiled roof fills the north-west corner of the court.
  const [a, b] = [court.west + 0.02, rooms[0][1] + 0.05]
  f.at(0, 2.66, -5.95, 0, () => tileRoof(f, { from: a, to: b, run: 1.12, rise: 0.6, soffit: timber }))
  slab(f, rose, square(a + 0.03, b - 0.03, 0, 2.62), front, 0.86)
  // The one in the north-east climbs far back between the range and the gallery's wall, and a post
  // props its eave (A46192S).
  const [e0, e1] = [east - 0.02, passage.west[0] + 0.02],
    low = { z: -5.95, y: 2.66, run: 2.95, rise: 0.84 }
  f.at(0, low.y, low.z, 0, () =>
    tileRoof(f, { from: e0, to: passage.west[0] - 0.34, run: low.run, rise: low.rise, soffit: timber }),
  )
  slab(f, rose, square(e0, e1, 0, 2.62), front, 0.72)
  f.use('wood', timber, 0.9)
  f.box(-6.12, 0.7, -5.98, 0.1, 1.98, 0.1, 0.008)
  // Rooms with a flat roof behind it reach from the gable to the passage.
  const deep = low.z - low.run
  slab(f, rose, square(e0, e1, 0, 3.5), deep - 0.3, 0.3)
  slab(f, rose, square(e0, e1, 0, 3.5), back, 0.3, [square(-6.7, -5.8, 1.2, 2.6)])
  // The gallery's wall runs on beside them, with a pergola over it like the one across the court.
  facingWest(f, passage.west[0], () => slab(f, rose, square(back + 0.02, -6.15, 0, 3.72), -0.02, 0.36))
  for (const x of [e1 + 0.02, e1 - 0.3]) beam(f, [x, 3.85, -9.6], [x, 3.85, -5.6], 0.09, 0.24)
  for (let z = -9.45; z < -5.6; z += 0.42) beam(f, [e1 + 0.36, 4.02, z], [e1 - 0.62, 4.02, z], 0.07, 0.1)
  f.use('zinc', 0x8d9294)
  f.quad([e0, 3.38, deep - 0.2], [e1, 3.38, deep - 0.2], [e1, 3.38, back + 0.2], [e0, 3.38, back + 0.2])
  const small = [-16.6, -14.2, -10, -8.6]
  slab(
    f,
    rose,
    square(west, east, 0, 4.35),
    back,
    0.3,
    small.map((x) => square(x - 0.5, x + 0.5, 1.1, 2.6)),
  )
  for (const x of [...small, -6.25])
    f.at(0, 0, back, 180, () =>
      window(f, -x, x === -6.25 ? 1.2 : 1.1, 2.6, x === -6.25 ? 0.45 : 0.5, false),
    )
  // Roof, higher in the middle, falling to the court and to the north.
  // It stands well out over the corner pier (A46192S).
  const end = east + 0.66
  const run = eave.z - ridge.z,
    rise = ridge.y - eave.y
  f.at(0, eave.y, eave.z, 0, () =>
    tileRoof(f, { from: west - 0.25, to: end, run, rise, soffit: sooty, thick: 0.13 }),
  )
  f.at(0, 4.3, back - 0.35, 180, () =>
    tileRoof(f, {
      from: -end,
      to: -west + 0.25,
      run: 4.35,
      rise: ridge.y - 4.3,
      soffit: timber,
      thick: 0.13,
    }),
  )
  ridgeTiles(f, [west - 0.28, ridge.y + 0.05, ridge.z], [end + 0.03, ridge.y + 0.05, ridge.z])
  // Rafters show under the eave.
  for (let x = west + 0.3; x < end; x += 0.62)
    beam(f, [x, eave.y - 0.17, eave.z - 0.03], [x, ridge.y - 0.17, ridge.z], 0.09, 0.12, sooty)
  f.use('metal', 0x4a4037)
  f.tube(
    [
      [west - 0.2, eave.y - 0.02, eave.z + 0.07],
      [end - 0.02, eave.y - 0.02, eave.z + 0.07],
    ],
    0.055,
    8,
  )
  // The copper pipe turns in under the eave and runs down the outer corner of the pier.
  f.use('metal', 0x6e5a48)
  const x = rooms[1][1] + 0.235
  f.tube(
    [
      [x + 0.26, eave.y - 0.03, eave.z + 0.06],
      [x + 0.26, eave.y - 0.16, eave.z + 0.06],
      [x + 0.2, eave.y - 0.27, eave.z + 0.07],
      [x + 0.02, eave.y - 0.44, front + 0.05],
      [x, eave.y - 0.56, front + 0.04],
      [x, court.ground, front + 0.04],
    ],
    0.042,
    8,
  )
  for (const y of [1.2, 2.5, eave.y - 0.62]) f.box(x, y, front + 0.04, 0.1, 0.05, 0.1, 0.01)
}

// Glazed double door under a round head, painted green.
function greenDoor(f: Form, x: number, w: number, y: number, apex: number, z: number) {
  const paint = 0x3a4c4c
  const R = w / 2,
    spring = apex - R
  const bar = (a: XYZ, b: XYZ, t = 0.05) => {
    f.use('wood', paint, f.vary(0.05))
    f.bar(a, b, t, 0.045)
  }
  f.use('wood', paint)
  for (const s of [-1, 1]) f.box(x + s * (R / 2), y, z, R - 0.02, 0.95, 0.045, 0.005)
  for (const u of [-R + 0.04, -0.035, 0.035, R - 0.04]) bar([x + u, y, z], [x + u, spring, z], 0.07)
  for (const s of [-1, 1]) bar([x + (s * R) / 2, y + 0.95, z], [x + (s * R) / 2, spring, z], 0.028)
  for (const h of [0.98, 1.3, 1.62]) bar([x - R, y + h * 0.9, z], [x + R, y + h * 0.9, z], 0.03)
  bar([x - R, spring, z], [x + R, spring, z], 0.09)
  for (let i = 0; i < 10; i++) {
    const p = (k: number): XYZ => [
      x + (R - 0.03) * Math.cos((k * Math.PI) / 10),
      spring + (R - 0.03) * Math.sin((k * Math.PI) / 10),
      z,
    ]
    bar(p(i), p(i + 1), 0.06)
  }
  for (const k of [3, 5, 7])
    bar(
      [x, spring, z],
      [x + R * Math.cos((k * Math.PI) / 10), spring + R * Math.sin((k * Math.PI) / 10), z],
      0.028,
    )
  f.use('pane', 0x1f2526)
  f.quad(
    [x - R, y + 0.9, z - 0.01],
    [x + R, y + 0.9, z - 0.01],
    [x + R, spring, z - 0.01],
    [x - R, spring, z - 0.01],
  )
  f.slab(arch(x - R, x + R, spring, apex, 12), z - 0.01, 0)
}

// The doors beside the fireplace: two leaves with solid panels below, two by three panes above and a
// boarded head, in the green of A47900S. The panes mirror the bright court.
function courtDoor(f: Form, x: number, w: number, y: number, apex: number, z: number) {
  const paint = 0x4b6064,
    R = w / 2,
    [sill, top, rail] = [1.16, 2.05, 2.22]
  const board = (x0: number, x1: number, y0: number, y1: number, d: number, tone = 1) => {
    f.use('wood', paint, tone * f.vary(0.03))
    f.box((x0 + x1) / 2, y0, z + d / 2, x1 - x0, y1 - y0, d, 0.004)
  }
  for (const s of [-1, 1]) {
    const at = (a: number, b: number): [number, number] => (s < 0 ? [x - b, x - a] : [x + a, x + b])
    // Stiles and rails, the lower panel a little behind them.
    board(...at(0.008, 0.095), y, top + 0.1, 0.045)
    board(...at(R - 0.105, R - 0.005), y, top + 0.1, 0.045)
    board(...at(0.095, R - 0.105), y, y + 0.13, 0.043)
    board(...at(0.095, R - 0.105), sill - 0.12, sill, 0.043)
    board(...at(0.095, R - 0.105), top, top + 0.1, 0.043)
    board(...at(0.095, R - 0.105), y + 0.13, sill - 0.12, 0.024, 0.96)
    const mid = (0.095 + R - 0.105) / 2
    board(...at(mid - 0.012, mid + 0.012), sill, top, 0.035)
    for (const h of [1.46, 1.84]) board(...at(0.095, R - 0.105), h - 0.012, h + 0.012, 0.034)
    f.use('glass', 0xa3afb4)
    const [l, r] = at(0.095, R - 0.105)
    f.quad([l, sill, z + 0.012], [r, sill, z + 0.012], [r, top, z + 0.012], [l, top, z + 0.012])
  }
  // Cover strip, transom and head.
  board(x - 0.022, x + 0.022, y, top + 0.1, 0.058)
  board(x - R, x + R, top + 0.1, rail, 0.07)
  f.use('wood', paint, 0.55)
  f.slab(arch(x - R, x + R, rail, apex, 14), z, 0.02)
  board(x - 0.035, x + 0.035, rail, apex - 0.01, 0.05, 0.8)
  const spring = apex - R
  f.use('wood', paint, 0.8)
  for (let i = 0; i < 14; i++) {
    const p = (k: number): XYZ => [
      x + (R - 0.03) * Math.cos((k * Math.PI) / 14),
      Math.max(rail, spring + (R - 0.03) * Math.sin((k * Math.PI) / 14)),
      z + 0.02,
    ]
    if (p(i + 1)[1] > rail || p(i)[1] > rail) f.bar(p(i), p(i + 1), 0.06, 0.045)
  }
  // Lever handle on the right leaf.
  f.use('metal', 0xcfcabc)
  f.box(x + 0.055, sill - 0.13, z + 0.052, 0.03, 0.16, 0.012, 0.004)
  f.bar([x + 0.055, sill - 0.03, z + 0.075], [x + 0.15, sill - 0.055, z + 0.08], 0.016, 0.016)
}

const greenDoorAt = (f: Form, x: number, bearing: number, ...door: [number, number, number, number]) =>
  f.at(x, 0, 0, bearing, () => greenDoor(f, ...door, -0.1))

// Damp has risen in the west wall over the summer and left its salts in two white bands of
// blooms over a grey foot, and in runs from the pergola down. A46192S.
function salts(f: Form) {
  const { thick, arch: pass } = provence.gallery
  const [l, r, high] = [pass[1], 0, 4.2]
  const wall = new Color(straw),
    grey = new Color(0xa39c90),
    white = new Color(0xf6f3ee)
  const dot = (i: number, k: number) => {
    const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453
    return v - Math.floor(v)
  }
  const ease = (a: number, b: number, v: number) => {
    const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
    return t * t * (3 - 2 * t)
  }
  const mist = (u: number, y: number) => {
    const [i, k] = [Math.floor(u), Math.floor(y)],
      [a, b] = [ease(0, 1, u - i), ease(0, 1, y - k)]
    const low = dot(i, k) * (1 - a) + dot(i + 1, k) * a,
      top = dot(i, k + 1) * (1 - a) + dot(i + 1, k + 1) * a
    return low * (1 - b) + top * b
  }
  const cloud = (u: number, y: number) =>
    0.55 * mist(u * 4.1 + 40, y * 4.6) + 0.45 * mist(u * 10.3 + 70, y * 11.1)
  const band = (y: number, mid: number, half: number) => ease(half, 0.2 * half, Math.abs(y - mid))
  const tint = (u: number, y: number): XYZ => {
    // The colour of the wall itself round the edges.
    const share = ease(high, high - 0.12, y) * ease(l, l + 0.08, u) * ease(r, r - 0.08, u)
    const sway = 0.12 * (mist(u * 2.3 + 11, 3.5) - 0.5)
    const upper = band(y, 1.76 + sway, 0.15) * ease(0.34, 0.62, cloud(u, y)),
      lower = band(y, 1.4 + sway, 0.21) * ease(0.2, 0.62, cloud(u + 9, y)),
      runs =
        0.7 *
        ease(2.9 + 0.9 * mist(u * 5 + 3, 8.5), 4.1, y) *
        ease(0.5, 0.8, mist(u * 8.7 + 21, y * 0.8))
    const damp = 0.5 * ease(1.98, 1.65, y + sway) + 0.4 * ease(1.3, 1.12, y)
    const c = wall.clone().lerp(grey, share * damp * (0.7 + 0.6 * cloud(u + 3, y)))
    c.lerp(white, 0.9 * share * Math.min(1, upper + lower + runs))
    return [c.r, c.g, c.b]
  }
  f.use('plaster', straw)
  facingWest(f, thick, () => {
    const across = 40,
      up = 56
    const at = (i: number, k: number): XYZ => [
      l + ((r - l) * i) / across,
      floor + ((high - floor) * k) / up,
      thick + 0.004,
    ]
    for (let i = 0; i < across; i++)
      for (let k = 0; k < up; k++) {
        const q = [at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1)],
          c = q.map(([u, y]) => tint(u, y))
        f.tri(q[0], q[1], q[2], undefined, undefined, [c[0], c[1], c[2]])
        f.tri(q[0], q[2], q[3], undefined, undefined, [c[0], c[2], c[3]])
      }
  })
}

function exhibitionGallery(f: Form) {
  const { east, back, north, thick, bays, fin, roof, ends } = gallery
  // West and east walls: tall towards the salons, then stepping down over the gallery.
  const side = (x: number, colour: number, pass: number[], wide = thick) =>
    facingWest(f, x, () =>
      slab(
        f,
        colour,
        [
          [north, 0],
          [pass[0], 0],
          ...arch(pass[0], pass[1], floor, pass[2]).slice(1, -1),
          [pass[1], 0],
          [0, 0],
          [0, 4.25],
          [-1.42, 5.15],
          [-1.42, fin.top],
          [-5.68, fin.top],
          [-5.68, ends + 0.18],
          [north, ends],
        ],
        0,
        wide,
        [oval(-8.26, 4.8, 0.74, 0.8)],
      ),
    )
  side(thick, straw, gallery.arch)
  const pass = gallery.eastArch
  side(east + 0.1, straw, pass, 0.24)
  salts(f)
  // Shadows are cast by the faces turned away from the sun, and a wall lets a
  // thin line of light into its corner. A second skin inside it stops that.
  facingWest(f, east + 0.02, () =>
    f.slab(
      [
        [back - 0.1, 0],
        [pass[0], 0],
        ...arch(pass[0], pass[1], floor, pass[2]).slice(1, -1),
        [pass[1], 0],
        [-0.1, 0],
        [-0.1, 4.2],
        [-1.45, 5.1],
        [-1.45, 6.2],
        [back - 0.1, 6.2],
      ],
      0,
      0,
    ),
  )
  for (const x of [thick / 2, east - thick / 2]) {
    f.use('pane', 0x39403e)
    facingWest(f, x, () => f.slab(oval(-8.26, 4.8, 0.74, 0.8), 0, 0))
    f.at(x, 0, 0, -90, () => f.slab(oval(8.26, 4.8, 0.74, 0.8), 0, 0))
    f.use('metal', 0x4c5450)
    for (const dz of [-0.36, 0, 0.36]) f.bar([x, 4.05, -8.26 + dz], [x, 5.55, -8.26 + dz], 0.035)
    for (const y of [4.4, 4.8, 5.2]) f.bar([x, y, -9], [x, y, -7.55], 0.035)
  }
  // The floor falls towards the avenue, and the flower pots stand along its
  // edge (A45649S). Only the middle bay with its steps is level.
  const { ledge } = provence.gallery
  bays.slice(1).forEach((r, i) => {
    const [a, b] = [bays[i] - (i ? 0 : 0.05), r + (i === 4 ? 0.1 : 0)]
    f.use('stone', 0xc2bbad)
    if (i === 2) return f.box((a + b) / 2, 0, -3.5, b - a, floor, 5)
    f.quad([a, ledge, -0.24], [b, ledge, -0.24], [b, floor, back], [a, floor, back])
    f.quad([a, 0, -0.24], [b, 0, -0.24], [b, ledge, -0.24], [a, ledge, -0.24])
    f.quad([a, 0, back], [a, 0, -0.24], [a, ledge, -0.24], [a, floor, back])
    f.quad([b, 0, -0.24], [b, 0, back], [b, floor, back], [b, ledge, -0.24])
  })
  // The trunk of the slim tree in the passage, seen through the east arch.
  const { x: tx, z: tz } = gallery.tree
  f.use('wood', 0x4a4036)
  f.lathe(
    tx,
    tz,
    [
      [3.6, 0.03],
      [2.2, 0.075],
      [1.5, 0.09],
      [1.18, 0.12],
      [1.04, 0.17],
    ],
    9,
  )
  // The salons. Each bay opens to the gallery between plain piers.
  const holes = bays.slice(1).map((r, i) => {
    const c = i === 4 ? 23.3 : (bays[i] + r) / 2
    return square(c - 1.56, c + 1.56, floor, 4.14)
  })
  slab(f, straw, square(thick, east - 0.1, floor, 6), back - 0.35, 0.35, holes)
  holes.forEach((h, i) => salon(f, h[0][0], h[1][0], i))
  // Fins on the roof between the bays, standing over a post in front.
  for (const x of bays.slice(1, -1)) {
    facingWest(f, x + fin.wide / 2, () =>
      slab(
        f,
        straw,
        [
          [back, 5.6],
          [-0.95, 4.2],
          [-0.95, 4.02],
          [0, 4.02],
          [0, 4.25],
          [fin.out, 4.7],
          [fin.out, fin.top],
          [-4.6, fin.top],
          [back, 6.1],
        ],
        0,
        fin.wide,
      ),
    )
    facingWest(f, x + fin.wide / 2, () => slab(f, straw, square(-1.55, 0, 0, 4.05), 0, fin.wide))
  }
  // Tiled lean-to between the fins, on dark beams.
  bays.slice(1).forEach((r, i) => {
    // Let into the walls, or the sun finds the gap.
    const a = bays[i] + (i ? 0.1 : thick - 0.08),
      b = r - (i === 4 ? 0 : 0.1)
    f.at(0, roof.eave, 0.2, 0, () =>
      tileRoof(f, {
        from: a,
        to: b,
        run: 6.35,
        rise: ((roof.top - roof.eave) * 6.35) / 6.15,
        soffit: 0x4b3c33,
        thick: 0.1,
      }),
    )
    // The same skin between the tiles and the boards under them.
    const at = (z: number) => roof.eave + 0.05 + ((0.2 - z) * (roof.top - roof.eave)) / 6.15
    f.use('plaster', 0x4b3c33)
    f.quad([a, at(-6.1), -6.1], [b, at(-6.1), -6.1], [b, at(0.1), 0.1], [a, at(0.1), 0.1])
    // The eave rests on tile ends over a beam, which A45649S shows from below.
    beam(f, [a, roof.eave - 0.4, -0.2], [b, roof.eave - 0.4, -0.2], 0.24, 0.26, 0x54433a)
    f.at(0, roof.eave - 0.02, -0.08, 0, () => genoise(f, a, b, 2, 0.8, true))
    f.use('wood', 0x54433a, 0.9)
    f.box((a + b) / 2, roof.eave - 0.27, -0.2, b - a, 0.27, 0.22)
    beam(f, [a, roof.eave + 0.12, -1.75], [b, roof.eave + 0.12, -1.75], 0.12, 0.16, 0x54433a)
    // Steps up to the middle bay.
    if (i === 2) {
      f.use('stone', flag)
      for (let k = 0; k < 4; k++)
        f.box(
          (a + b) / 2,
          (floor * k) / 4,
          -0.98 + ((3 - k) * 0.32) / 2,
          b - a,
          floor / 4,
          (3 - k) * 0.32 + 0.04,
          0.015,
        )
    }
  })
  // Frames for the pictures of the last salon. See provenceHearth.ts.
  f.use('stone', 0xe2dccf)
  f.box(21.385, 2.26, back + 0.02, 0.41, 0.76, 0.05, 0.004)
  f.box(25.33, 2.25, back + 0.02, 0.41, 0.79, 0.05, 0.004)
  f.use('plaster', straw, 0.92)
  f.box(23.32, 4.37, back + 0.02, 3.5, 0.06, 0.08, 0.008)
  salonsBehind(f)
}

// Glazed doors to one salon and the room that shows through them.
function salon(f: Form, l: number, r: number, i: number) {
  const z = gallery.back - 0.2,
    top = 4.1
  const leaf = 0x6b4a38
  const bar = (a: XYZ, b: XYZ, t = 0.045) => {
    f.use('wood', leaf, f.vary(0.06))
    f.bar(a, b, t, 0.05)
  }
  const w = r - l,
    [a, b] = [l + w * 0.3, r - w * 0.3]
  for (const x of [l + 0.03, a, b, r - 0.03]) bar([x, floor, z], [x, top, z], 0.09)
  bar([l, top, z], [r, top, z], 0.1)
  bar([a, 3.1, z], [b, 3.1, z], 0.07)
  for (const [p, q, y0, n] of [
    [l + 0.05, a, floor + 0.62, 3],
    [b, r - 0.05, floor + 0.62, 3],
    [a, b, 3.1, 4],
  ] as const) {
    for (let k = 1; k < n; k++)
      bar([p + ((q - p) * k) / n, y0, z], [p + ((q - p) * k) / n, top, z], 0.026)
    const m = Math.max(1, Math.round((top - y0) / 0.44))
    for (let k = 1; k < m; k++)
      bar([p, y0 + ((top - y0) * k) / m, z], [q, y0 + ((top - y0) * k) / m, z], 0.026)
    f.use('pane', 0x3c4346)
    f.quad([p, y0, z - 0.01], [q, y0, z - 0.01], [q, top, z - 0.01], [p, top, z - 0.01])
    if (n === 3) {
      f.use('wood', leaf)
      f.box((p + q) / 2, floor, z, q - p, 0.62, 0.05, 0.005)
    }
  }
  // Inside: pale walls and a parquet. Only the last salon is on a plate (A45649S), with a
  // table under a blue cloth and a shelf that rises to a panel. The others stand empty.
  const far = z - 3.4,
    c = (l + r) / 2,
    half = 2.1
  f.use('plaster', 0xd6d2ca)
  f.quad([c - half, floor, far], [c + half, floor, far], [c + half, 4.6, far], [c - half, 4.6, far])
  f.quad([c - half, floor, z], [c - half, floor, far], [c - half, 4.6, far], [c - half, 4.6, z])
  f.quad([c + half, floor, far], [c + half, floor, z], [c + half, 4.6, z], [c + half, 4.6, far])
  f.quad([c - half, 4.6, far], [c + half, 4.6, far], [c + half, 4.6, z], [c - half, 4.6, z])
  f.use('wood', 0x8a6b4c)
  f.quad(
    [c - half, floor + 0.01, z],
    [c + half, floor + 0.01, z],
    [c + half, floor + 0.01, far],
    [c - half, floor + 0.01, far],
  )
  if (i < 4) return
  f.use('plaster', 0xd3d8ee)
  f.box(c, floor, far + 1.5, 2.8, 0.86, 0.7, 0.02)
  f.use('wood', 0x6a5a48)
  f.box(c, 2.02, far + 1.32, 2.4, 0.03, 0.3, 0.004)
  f.box(c, floor, far + 1.16, 2.6, 2.3, 0.04)
}

// The body of the salons: a taller nave over three bays, lower rooms at the
// ends and three apses to the north.
function salonsBehind(f: Form) {
  const { bays, back, north, nave, ends, east } = gallery
  const [n0, n1] = [bays[1], bays[4]]
  // A pane set in green bars behind an opening of the wall that faces z = 0.
  const light = (x: number, half: number, y0: number, y1: number) => {
    f.use('pane', 0x39403e)
    f.quad([x - half, y0, -0.2], [x + half, y0, -0.2], [x + half, y1, -0.2], [x - half, y1, -0.2])
    f.use('wood', green)
    for (const u of half > 0.5 ? [-half + 0.03, 0, half - 0.03] : [0])
      f.bar([x + u, y0, -0.17], [x + u, y1, -0.17], 0.045)
    for (const t of [0.02, 0.35, 0.68, 0.98])
      f.bar([x - half, y0 + t * (y1 - y0), -0.17], [x + half, y0 + t * (y1 - y0), -0.17], 0.04)
  }
  // End rooms under an almost flat tiled roof.
  for (const [x0, x1] of [
    [0.02, n0 + 0.1],
    [n1 - 0.1, east - 0.02],
  ]) {
    slab(f, wash, square(x0, x1, 6, ends + 0.18), back - 0.35, 0.35)
    f.at(0, ends + 0.18, back, 0, () => genoise(f, x0 - 0.05, x1, 1))
    f.at(0, 0, north, 180, () => {
      const c = -(x0 + x1) / 2
      slab(f, wash, square(-x1, -x0, 0, ends), -0.35, 0.35, [square(c - 0.55, c + 0.55, 2, 3.7)])
      light(c, 0.55, 2, 3.7)
      f.at(0, ends, 0, 0, () => genoise(f, -x1, -x0 + 0.05, 1))
    })
    f.at(0, ends, north - 0.16, 180, () =>
      tileRoof(f, {
        from: -x1 - 0.02,
        to: -x0 + 0.1,
        run: back - north + 0.32,
        rise: 0.27,
        soffit: timber,
        thick: 0.05,
      }),
    )
  }
  // The nave: one lower bay, then the tall part with its row of small windows.
  const part = (x0: number, x1: number, top: number, y0: number, y1: number, count: number) => {
    const w = (x1 - x0) / count
    const at = Array.from({ length: count }, (_, i) => x0 + (i + 0.5) * w)
    slab(
      f,
      wash,
      square(x0, x1, 6, top),
      back - 0.35,
      0.35,
      at.map((x) => square(x - 0.38, x + 0.38, y0, y1)),
    )
    f.at(0, 0, back, 0, () => at.forEach((x) => light(x, 0.38, y0, y1)))
    f.at(0, 0, north, 180, () => slab(f, wash, square(-x1, -x0, 0, top), -0.35, 0.35))
    for (const x of [x0 + 0.35, x1])
      facingWest(f, x, () => slab(f, wash, square(north, back, 5.6, top), 0, 0.35))
    f.use('zinc', 0x8d9294)
    f.quad(
      [x0, top - 0.12, back - 0.1],
      [x1, top - 0.12, back - 0.1],
      [x1, top - 0.12, north + 0.1],
      [x0, top - 0.12, north + 0.1],
    )
  }
  part(n0, nave.x, nave.low, 6.75, 7.5, 3)
  part(nave.x, n1, nave.high, 8.2, 9.2, 6)
  f.at(0, nave.high, back + 0.2, 0, () =>
    tileRoof(f, {
      from: nave.x - 0.15,
      to: n1 + 0.15,
      run: 0.95,
      rise: 0.27,
      soffit: timber,
      thick: 0.06,
    }),
  )
  f.at(0, nave.high, back, 0, () => genoise(f, nave.x, n1, 1))
  // Apses. The outer two are canted, the middle one is round.
  const apse = (pts: number[][], h: number) => {
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = [pts[i - 1], pts[i]]
      const long = Math.hypot(b[0] - a[0], b[1] - a[1])
      const bearing = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI
      f.at((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, bearing, () => {
        const pierced = long > 2
        slab(
          f,
          wash,
          square(-long / 2 - 0.02, long / 2 + 0.02, 0, h),
          -0.3,
          0.3,
          pierced ? [square(-0.6, 0.6, 2.1, 4)] : [],
        )
        if (pierced) light(0, 0.6, 2.1, 4)
        f.use('stone', flag)
        f.box(0, h, -0.14, long + 0.1, 0.06, 0.4, 0.01)
      })
    }
    f.use('zinc', 0x8d9294)
    const [x0, x1] = [pts[pts.length - 1][0], pts[0][0]]
    const mid: XYZ = [(x0 + x1) / 2, h - 0.12, north]
    for (let i = 1; i < pts.length; i++)
      f.tri(mid, [pts[i - 1][0], h - 0.12, pts[i - 1][1]], [pts[i][0], h - 0.12, pts[i][1]])
  }
  // Listed from east to west, so that the walls look outwards.
  const [a, b, c, d] = bays.slice(1)
  apse(
    [
      [b, north],
      [b - 0.4, -12.9],
      [b - 1.5, -14],
      [a + 1.4, -14],
      [a, -12.6],
      [a, north],
    ],
    6,
  )
  apse(
    Array.from({ length: 17 }, (_, i) => {
      const t = (i / 16) * Math.PI
      return [(b + c) / 2 + 2.75 * Math.cos(t), -12.1 - 2.5 * Math.sin(t)]
    }),
    6.4,
  )
  apse(
    [
      [d, north],
      [d, -12.6],
      [d - 1.4, -14],
      [c + 1.5, -14],
      [c + 0.4, -12.9],
      [c, north],
    ],
    6,
  )
}

// A pair of open shutters and the window between them, in a wall whose face is z = 0.
function window(f: Form, x: number, y0: number, y1: number, half: number, opened = true) {
  f.use('plaster', 0x5a564e)
  f.quad([x - half, y0, -0.24], [x + half, y0, -0.24], [x + half, y1, -0.24], [x - half, y1, -0.24])
  f.use('wood', 0x6f7d70)
  for (const u of [-half + 0.03, 0, half - 0.03])
    f.bar([x + u, y0, -0.2], [x + u, y1, -0.2], 0.055, 0.04)
  for (const t of [0.02, 0.36, 0.7, 0.98])
    f.bar([x - half, y0 + (y1 - y0) * t, -0.2], [x + half, y0 + (y1 - y0) * t, -0.2], 0.04)
  if (!opened) return
  for (const s of [-1, 1]) {
    const c = x + s * (half * 1.5 + 0.03)
    // A frame round one sunk panel, as the scans of A45671S and A45647S show.
    const [foot, high] = [y0 - 0.04, y1 - y0 + 0.08]
    f.use('wood', shutter, f.vary(0.05))
    f.box(c, foot, 0.028, half, high, 0.02, 0.003)
    for (const q of [-1, 1]) f.box(c + q * (half / 2 - 0.03), foot, 0.043, 0.06, high, 0.022, 0.004)
    for (const h of [foot, foot + high - 0.07]) f.box(c, h, 0.043, half - 0.12, 0.07, 0.022, 0.004)
    f.use('metal', 0x3a3d3a)
    for (const t of [0.14, 0.86])
      f.box(x + s * (half + 0.02), y0 + (y1 - y0) * t - 0.02, 0.06, 0.05, 0.04, 0.03)
  }
}

function house(f: Form) {
  const { west, east, south, north, eave, ridge, porch, arches, tower } = mas
  // Frame with x to the north-east corner's left: looking at the east front, x runs from south (0) to north.
  const front = (fn: () => void) => f.at(east, 0, 0, -90, fn)
  // The east front carries the porch below and two windows above.
  const upper = [
    [-3.06, 0.36],
    [-7.75, 0.42],
  ]
  front(() => {
    const line = [
      [0, 0],
      ...arches.flatMap(([n, s, apex], i) => (i < 2 ? arch(-s, -n, 0, apex) : [])),
      [-porch.north, 0],
      [-porch.north, porch.eave],
      [-north + 0.05, porch.top - 0.05],
      [-north, eave],
      [0, eave],
    ]
    const holes = [
      arch(-arches[2][1], -arches[2][0], porch.sill, arches[2][2]),
      ...upper.map(([z, h]) => square(-z - h, -z + h, 5.28, 6.46)),
    ]
    slab(f, wash, line, -0.35, 0.35, holes)
    // Half of the second arch is closed by a parapet.
    slab(f, wash, square(-mas.parapet, -arches[1][0] + 0.02, 0, porch.sill), -0.35, 0.35)
    for (const [z, h] of upper) window(f, -z, 5.28, 6.46, h)
    f.at(0, eave, 0, 0, () => genoise(f, 0, -north, 2, sooted))
    eaveLamps(f, 0.2, -north - 0.2, eave - 0.25, 0.07)
    f.at(0, eave, 0.24, 0, () => gutter(f, -0.18, -north + 0.18))
    rails(f)
    trellis(f)
  })
  // Porch: rose back wall under the lean-to roof, two doors and a small casement.
  f.at(porch.back + 0.02, 0, 0, -90, () => {
    f.use('plaster', terracotta)
    f.slab(
      [
        [0, porch.floor],
        [-porch.north - 0.3, porch.floor],
        [-porch.north - 0.3, porch.eave + 0.05],
        [-north, porch.top - 0.1],
        [0, porch.top - 0.1],
      ],
      -0.1,
      0.1,
      [
        square(3.2, 4.2, porch.floor, 2.5),
        square(7.6, 8.2, 1.62, 2.35),
        arch(9.3, 10.5, porch.floor, 3.1),
      ],
    )
    f.use('oak', 0x4c3a2e)
    f.box(3.7, porch.floor, -0.08, 1, 2.4, 0.05)
    f.use('metal', 0x2e2b28)
    f.lathe(
      4.08,
      -0.02,
      [
        [1.13, 0],
        [1.13, 0.03],
        [1.19, 0.03],
        [1.19, 0],
      ],
      10,
    )
    f.use('plaster', 0x2e2925)
    f.quad([7.6, 1.62, -0.08], [8.2, 1.62, -0.08], [8.2, 2.35, -0.08], [7.6, 2.35, -0.08])
    f.at(7.58, 0, 0.02, 62, () => {
      f.use('wood', shutter)
      for (const x of [-0.3, 0]) f.box(x, 1.62, 0, 0.045, 0.73, 0.03)
      for (const y of [1.62, 1.97, 2.31]) f.box(-0.15, y, 0, 0.3, 0.04, 0.03)
    })
  })
  greenDoorAt(f, porch.back, -90, 9.9, 1.2, porch.floor, 3.1)
  f.use('stone', 0xa4907c)
  f.box(
    (porch.back + east) / 2 - 0.02,
    0,
    porch.north / 2,
    east - porch.back - 0.04,
    porch.floor,
    -porch.north - 0.06,
  )
  f.use('plaster', 0xcdbfae)
  f.quad([porch.back, 4.15, 0], [porch.back, 4.15, north], [east, 4.15, north], [east, 4.15, 0])
  for (const z of mas.bays) {
    const { sill, floor } = porch
    // What carries the pots is hidden by the parapet: a plain post, inferred.
    f.use('wood', 0x4f4234)
    f.box(mas.bay - 0.06, floor, z, 0.26, sill - floor, 0.3)
    f.use('tile', 0x4a3a30)
    f.lathe(
      mas.bay,
      z,
      [
        [sill, 0],
        [sill, 0.13],
        [sill + 0.03, 0.13],
        [sill + 0.05, 0.15],
        [sill + 0.52, 0.2],
        [sill + 0.52, 0.215],
        [sill + 0.6, 0.215],
        [sill + 0.6, 0.18],
        [sill + 0.56, 0],
      ],
      24,
    )
  }
  // South end of the porch is open to the avenue through another arch.
  const doorway = arch(39.9, 41.7, 0, 2.7)
  const south2 = [
    [31.7, 0.4],
    [34.4, 0.4],
    [37.4, 0.4],
    [41.2, 0.4],
  ]
  slab(
    f,
    wash,
    [[west, 0], ...doorway, [east, 0], [east, eave], [(west + east) / 2, ridge], [west, eave]],
    -0.35,
    0.35 + south,
    [
      ...south2.map(([x, h]) => square(x - h, x + h, 5.28, 6.46)),
      ...[32.6, 36.6].map((x) => square(x - 0.45, x + 0.45, 1.3, 2.9)),
    ],
  )
  for (const [x, h] of south2) window(f, x, 5.28, 6.46, h)
  for (const x of [32.6, 36.6]) window(f, x, 1.3, 2.9, 0.45)
  greenDoor(f, 40.8, 1.8, 0.04, 2.7, -0.2)
  // West and north walls.
  f.at(west, 0, 0, 90, () => {
    slab(
      f,
      wash,
      square(north, 0, 0, eave),
      -0.35,
      0.35,
      [-2.2, -5.5, -8.8]
        .map((z) => square(z - 0.4, z + 0.4, 5.28, 6.46))
        .concat([arch(-6.6, -4.9, floor, 3.5)]),
    )
    for (const z of [-2.2, -5.5, -8.8]) window(f, z, 5.28, 6.46, 0.4)
    greenDoor(f, -5.75, 1.7, floor, 3.5, -0.2)
    f.at(0, eave, 0, 0, () => genoise(f, north, 0, 2))
  })
  f.at(0, 0, north, 180, () =>
    slab(
      f,
      wash,
      [
        [-porch.back, 0],
        [-west, 0],
        [-west, eave],
        [-(west + east) / 2, ridge],
        [-porch.back, 7.9],
      ],
      -0.35,
      0.35,
      [33, 36.2].map((x) => square(-x - 0.45, -x + 0.45, 1.3, 2.9)),
    ),
  )
  f.at(0, 0, north, 180, () => {
    for (const x of [33, 36.2]) window(f, -x, 1.3, 2.9, 0.45)
  })
  // The return beside the tower, above the porch roof.
  f.at(0, 0, north, 180, () =>
    slab(
      f,
      wash,
      [
        [-east, porch.top - 0.2],
        [-porch.back, porch.top - 0.2],
        [-porch.back, 7.92],
        [-east, eave],
      ],
      -0.35,
      0.35,
    ),
  )
  // Two pitches falling east and west.
  const run = (east - west) / 2 + 0.24,
    rise = ridge - eave
  f.at(east + 0.24, eave, 0, -90, () =>
    tileRoof(f, { from: -0.16, to: -north + 0.16, run, rise, soffit: mortarUnder, thick: 0.06 }),
  )
  f.at(west - 0.24, eave, 0, 90, () =>
    tileRoof(f, { from: north - 0.16, to: 0.16, run, rise, soffit: mortarUnder, thick: 0.06 }),
  )
  ridgeTiles(
    f,
    [(west + east) / 2, ridge + 0.07, 0.16],
    [(west + east) / 2, ridge + 0.07, north - 0.16],
    0.12,
  )
  // Chimney near the ridge, from the air photograph.
  f.use('stucco', wash, 0.94)
  f.box(38.6, 8.6, -4.6, 1.1, 1.9, 0.62, 0.02)
  f.at(38.6, 10.5, -4.6, 0, () => {
    for (const s of [-1, 1]) f.box(s * 0.42, 0, 0, 0.16, 0.22, 0.6)
    f.use('tile', 0xb0917b)
    f.box(0, 0.22, 0, 1.24, 0.06, 0.78, 0.01)
  })
  // Porch roof, falling north from the return wall.
  f.at((porch.back + east) / 2, porch.eave + 0.06, porch.north - 0.22, 180, () => {
    const half = (east - porch.back) / 2
    tileRoof(f, {
      from: -half - 0.1,
      to: half,
      run: north - porch.north + 0.22,
      rise: porch.top - porch.eave,
      soffit: 0x7c6a5b,
      thick: 0.07,
    })
  })
  f.at(0, porch.eave + 0.06, porch.north, 180, () => genoise(f, -east, -porch.back, 1, sooted))
  f.at(0, porch.eave + 0.06, porch.north - 0.22, 180, () => gutter(f, -east - 0.08, -porch.back + 0.05))
  front(() => verge(f))
  // Pipes limewashed with the wall, their elbows bare.
  for (const [x, z, y] of [
    [east + 0.06, porch.north + 0.07, porch.eave - 0.1],
    [east + 0.06, north + 0.05, eave - 0.32],
  ]) {
    const foot = z < -14 ? 0 : porch.top + 0.1
    f.use('metal', elbow)
    f.tube(
      [
        [x + 0.19, y + 0.26, z - 0.08],
        [x + 0.17, y + 0.12, z - 0.05],
        [x + 0.04, y - 0.06, z],
        [x, y - 0.2, z],
      ],
      0.043,
      10,
    )
    f.use('plaster', wash, 0.84)
    f.tube(
      [
        [x, y - 0.18, z],
        [x, foot, z],
      ],
      0.047,
      10,
    )
    for (const h of [y - 0.24, y - 1.9])
      if (h > foot)
        f.tube(
          [
            [x, h, z],
            [x, h + 0.07, z],
          ],
          0.054,
          10,
        )
  }
  towerOf(f, tower)
}
const mortarUnder = 0x8d7f70
// The tile ends under the eaves had gone dark brown (A45671S).
const sooted = 0.55

// The slanting edge of the porch roof on the east front: one row of tile ends under a smooth band of plaster.
function verge(f: Form) {
  const { north, porch } = mas
  const surface = (x: number) =>
    porch.eave +
    0.06 +
    ((-porch.north + 0.22 - x) * (porch.top - porch.eave)) / (north - porch.north + 0.22)
  const [a, b] = [-north + 0.02, -porch.north + 0.1]
  const [low, high] = [-0.11, 0.075]
  f.use('plaster', wash)
  const q = (x: number, up: number, z: number): XYZ => [x, surface(x) + up, z]
  const out = 0.125
  f.quad(q(a, low, out), q(b, low, out), q(b, high, out), q(a, high, out))
  f.quad(q(a, high, out), q(b, high, out), q(b, high + 0.03, -0.12), q(a, high + 0.03, -0.12))
  f.quad(q(a, low, 0), q(b, low, 0), q(b, low, out), q(a, low, out))
  f.quad(q(b, low, out), q(b, low, -0.1), q(b, high + 0.03, -0.1), q(b, high, out))
  const pitch = 0.16
  const n = Math.floor((b - a) / pitch)
  for (let i = 0; i < n; i++) {
    const x = a + (i + 0.5) * pitch
    f.use('tile', 0xa98a76, 0.8 * f.vary(0.2))
    const at = (k: number, r: number, z: number): XYZ => {
      const g = (k * Math.PI) / 6
      return [x + r * Math.cos(g), surface(x) + low - 0.08 + r * Math.sin(g), z]
    }
    for (let k = 0; k < 6; k++) {
      f.quad(at(k, 0.072, out), at(k + 1, 0.072, out), at(k + 1, 0.072, 0), at(k, 0.072, 0))
      f.quad(at(k, 0.054, out), at(k, 0.072, out), at(k + 1, 0.072, out), at(k + 1, 0.054, out))
      f.quad(at(k, 0.054, 0), at(k + 1, 0.054, 0), at(k + 1, 0.054, out), at(k, 0.054, out))
    }
  }
}

function towerOf(f: Form, { west, south, top, stage, high }: typeof mas.tower) {
  const { back, north } = mas.porch
  // The east face of the tower, with its window in chequered tiles.
  const [l, r, b, t] = chequers.window
  f.at(back, 0, 0, -90, () => {
    slab(
      f,
      wash,
      [
        [-south, mas.porch.top - 0.1],
        [-mas.north, mas.porch.top - 0.1],
        [-north, mas.porch.eave - 0.05],
        [-north, top],
        [-south, top],
      ],
      -0.35,
      0.35,
      [square(l, r, b, t)],
    )
    towerWindow(f)
    chequer(f, -south, -north)
    f.at(0, top, 0, 0, () => genoise(f, -south, -north, 2, sooted))
    eaveLamps(f, -south + 0.2, -north - 0.1, top - 0.25, 0.07)
    f.at(0, top, 0.24, 0, () => gutter(f, -south - 0.16, -north + 0.16))
  })
  f.at(west, 0, 0, 90, () =>
    slab(f, wash, square(north, south, 0, high), -0.35, 0.35, [square(-13.6, -12.8, 7.4, 8.7)]),
  )
  f.at(west, 0, 0, 90, () => window(f, -13.2, 7.4, 8.7, 0.4, false))
  // North face, flush with the end of the porch.
  f.at(0, 0, north, 180, () => {
    const slope = top - 0.02 + 0.45 * ((back - stage) / 1.5) * 0.9
    slab(
      f,
      wash,
      [
        [-mas.east, 0],
        [-west, 0],
        [-west, high],
        [-stage, high],
        [-stage, slope],
        [-back, top],
        [-back, 3.55],
        [-mas.east, 3.44],
      ],
      -0.35,
      0.35,
      [square(-43, -42.68, 1.82, 2.63)],
    )
    f.use('plaster', 0x2b2a28)
    f.quad([-43, 1.82, -0.3], [-42.68, 1.82, -0.3], [-42.68, 2.63, -0.3], [-43, 2.63, -0.3])
  })
  slab(
    f,
    wash,
    [
      [west, 7],
      [back, 7],
      [back, top],
      [stage, top + 0.4],
      [stage, high],
      [west, high],
    ],
    south - 0.35,
    0.35,
  )
  f.at(stage, 0, 0, -90, () => {
    slab(f, wash, square(-south, -north, top, high), -0.3, 0.3)
    f.at(0, high, 0, 0, () => genoise(f, -south, -north, 1, sooted))
    f.at(0, high, 0.16, 0, () => gutter(f, -south - 0.16, -north + 0.16))
  })
  // Lower pitch in front, the main one above it.
  f.at(back + 0.24, top, 0, -90, () =>
    tileRoof(f, {
      from: -south - 0.14,
      to: -north + 0.14,
      run: back - stage + 0.24,
      rise: 0.5,
      soffit: mortarUnder,
      thick: 0.06,
    }),
  )
  f.at(stage + 0.16, high, 0, -90, () =>
    tileRoof(f, {
      from: -south - 0.14,
      to: -north + 0.14,
      run: stage - west + 0.3,
      rise: 0.75,
      soffit: mortarUnder,
      thick: 0.06,
    }),
  )
  f.use('metal', downpipe)
  f.tube(
    [
      [back + 0.2, top - 0.04, south + 0.05],
      [back + 0.06, top - 0.3, south + 0.04],
      [back + 0.06, 7.9, south + 0.04],
    ],
    0.04,
    8,
  )
}

// Green railings in the second and third arch.
function rails(f: Form) {
  const { arches, parapet, porch } = mas
  // Fresher green than the boards above them: A45671S.
  f.use('wood', 0x5a8a75)
  for (const [a, b] of [
    [-parapet + 0.02, -arches[1][0]],
    [-arches[2][1], -arches[2][0]],
  ]) {
    const [y, Y] = [porch.sill + 0.05, porch.sill + 0.78]
    for (const h of [y, Y]) beam(f, [a, h, -0.17], [b, h, -0.17], 0.07, 0.05)
    const n = Math.round((b - a) / 0.235)
    for (let i = 0; i <= n; i++) {
      const x = a + 0.02 + ((b - a - 0.04) * i) / n
      beam(f, [x, y, -0.17], [x, Y, -0.17], 0.035, 0.035)
    }
  }
}

// The zigzag of green boards over the arches, and the trellis behind it.
function trellis(f: Form) {
  const outs = [0.1, 0.4, 0.7]
  const slat = (a: XYZ, b: XYZ, w = 0.05, d = 0.028) => beam(f, a, b, w, d)
  // Laths on the wall: two long rails with uprights that follow the zigzag. Its corners were
  // sighted from both sides, in A45671S and A45647S, and agree within 10 cm for an outer rail 0.7 m out.
  const line: number[][] = [
    [1, 3.24],
    [2.05, 4.3],
    [4, 4.3],
    [5.32, 3.27],
    [6.5, 4.28],
    [8.42, 4.28],
    [9.74, 3.27],
    [10.85, 4.28],
    [12.95, 4.28],
    [14.22, 3.27],
  ]
  const foot = (i: number) => i % 3 === 0
  const level = (x: number) => {
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]]
      if (x <= b[0]) return a[1] + ((b[1] - a[1]) * Math.max(0, x - a[0])) / (b[0] - a[0])
    }
    return line[line.length - 1][1]
  }
  const [x0, x1] = [0.75, 14.2]
  // The top rail follows the porch roof at its north end.
  const crown = (x: number) => (x < 11 ? 5.04 : 5.04 - (x - 11) * 0.36)
  slat([x0, 5.04, 0.04], [11, 5.04, 0.04])
  slat([11, 5.04, 0.04], [x1, crown(x1), 0.04])
  slat([x0, 4.62, 0.04], [12.2, 4.62, 0.04])
  for (let i = 0; i <= 27; i++) {
    const x = x0 + ((x1 - x0) * i) / 27
    // Near a foot they reach down to the short laths there.
    const off =
      Math.min(...line.filter((_, k) => foot(k)).map(([p]) => Math.abs(p - x))) / ((x1 - x0) / 27)
    const low = off < 1.55 ? 3.115 : off < 2.55 ? 3.695 : 9
    slat([x, Math.min(level(x) - 0.12, crown(x) - 0.3, low), 0.045], [x, crown(x), 0.045], 0.035, 0.022)
  }
  // Shorter laths close the field at each foot of the zigzag.
  const every = (x1 - x0) / 27
  for (const [i, [x]] of line.entries()) {
    if (!foot(i)) continue
    const k = Math.round((x - x0) / every)
    const at = (j: number) => x0 + Math.min(27, Math.max(0, k + j)) * every
    slat([at(-1), 3.14, 0.04], [at(1), 3.14, 0.04])
    slat([at(-2), 3.72, 0.04], [at(2), 3.72, 0.04])
  }
  // Three rails that rise and fall, tied by broad boards at every turn.
  for (const z of outs)
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]]
      f.use('wood', boards, f.vary(0.05))
      f.bar([a[0], a[1], z], [b[0], b[1], z], 0.05, 0.095)
    }
  // The boards stand on edge under the rails. Their outer lower corner is cut round.
  const board = (x: number, y: number) => {
    f.use('wood', boards, f.vary(0.05))
    f.at(x, y - 0.045, 0, 90, () => {
      const [w, h, r] = [0.76, 0.145, 0.12]
      const bow = Array.from({ length: 7 }, (_, k): number[] => {
        const a = (k * Math.PI) / 12
        return [w - r + r * Math.cos(a), -(h - r + r * Math.sin(a))]
      })
      f.slab([[0, 0], [w, 0], ...bow, [0, -h]], -0.018, 0.036, [], true)
    })
  }
  line.forEach(([x, y], i) => {
    if (foot(i)) {
      // One on each leg.
      if (i) board(x - 0.13, y + 0.1)
      if (i < line.length - 1) board(x + 0.13, y + 0.1)
    } else board(x + (i % 3 === 1 ? 0.05 : -0.05), y)
  })
}

// The well, with its wrought bracket and pulley, before the first arch.
function wellHead(f: Form) {
  const { x, z, r, step } = well
  f.use('stone', 0x6e6a62)
  f.lathe(
    x,
    z,
    [
      [0, step],
      [0.085, step],
      [0.1, step - 0.02],
      [0.1, 0],
    ],
    40,
  )
  f.use('roughcast', 0x4e4b45)
  f.lathe(
    x,
    z,
    [
      [0.1, r - 0.04],
      [0.46, r - 0.04],
    ],
    32,
  )
  f.use('stone', 0x58554e)
  f.lathe(
    x,
    z,
    [
      [0.46, r - 0.04],
      [0.46, r + 0.03],
      [0.62, r + 0.03],
      [0.65, r],
      [0.65, r - 0.17],
      [0.63, r - 0.19],
      [0.2, r - 0.19],
    ],
    32,
  )
  f.use('plaster', 0x1d1f1e)
  f.lathe(
    x,
    z,
    [
      [0.2, r - 0.19],
      [0.2, 0],
    ],
    24,
  )
  // A wrought beam runs out of the porch through the first arch, hung from its
  // crown by a rod. A curl at the end holds the pulley.
  const [y0, y1] = [2.9, 3.17]
  f.at(0, 0, (mas.arches[0][0] + mas.arches[0][1]) / 2 - 0.12, 0, () => {
    const [a, b] = [mas.porch.back, mas.east + 0.36]
    f.use('metal', 0x2f302e)
    for (const y of [y0, y1]) f.bar([a, y, 0], [b, y, 0], 0.028)
    f.bar([44.08, y1, 0], [44.08, 3.6, 0], 0.022)
    f.bar([b - 0.42, y0, 0], [b - 0.42, y1, 0], 0.02)
    f.bar([44.08, y0, 0], [43.94, y1, 0], 0.018)
    f.bar([44.08, y0, 0], [44.22, y1, 0], 0.018)
    f.bar([43.5, y0, 0], [43.94, y1, 0], 0.018)
    // Rings fill the last panel.
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 4; j++) {
        const [cx, cy] = [b - 0.385 + i * 0.066, y0 + 0.035 + j * 0.066]
        f.tube(
          Array.from({ length: 7 }, (_, k): XYZ => [
            cx + 0.034 * Math.sin((k * Math.PI) / 3),
            cy + 0.034 * Math.cos((k * Math.PI) / 3),
            0,
          ]),
          0.005,
          4,
        )
      }
    // From the top bar down past the lower one, and round.
    const curl: XYZ[] = [
      [b, y1 + 0.02, 0],
      [b + 0.012, y0 + 0.08, 0],
    ]
    for (let k = 0; k <= 18; k++) {
      const t = k / 18,
        w = -t * 5.4,
        r = 0.125 - 0.055 * t
      curl.push([b - 0.11 + r * Math.cos(w), y0 - 0.1 + r * Math.sin(w), 0])
    }
    f.tube(curl, (t) => 0.024 - 0.008 * t, 8)
    f.bar([b - 0.11, y0 - 0.21, 0], [b - 0.11, y0 - 0.33, 0], 0.018)
    f.use('oak', 0x5a4636)
    f.at(
      b - 0.11,
      y0 - 0.4,
      0,
      0,
      () =>
        f.lathe(
          0,
          0,
          [
            [-0.035, 0],
            [-0.035, 0.085],
            [-0.012, 0.062],
            [0.012, 0.062],
            [0.035, 0.085],
            [0.035, 0],
          ],
          18,
        ),
      Math.PI / 2,
    )
  })
}

// Glazed oil jars from Biot stand on round feet before each fin.
function jars(f: Form) {
  for (const [x, z] of jarAt) {
    f.use('stone', flag)
    f.lathe(
      x,
      z,
      [
        [0, 0.5],
        [0.42, 0.5],
        [0.47, 0.47],
        [0.47, 0],
      ],
      24,
    )
    const y = 0.47,
      wave = 0.86 * f.vary(0.04)
    const at = (points: number[][]) => points.map(([h, r]) => [y + h * wave, r])
    const body = (h: number) => {
      // Radius of the jar at height h, before its scale.
      const line = [
        [0, 0.17],
        [0.03, 0.2],
        [0.24, 0.3],
        [0.42, 0.36],
        [0.6, 0.395],
        [0.8, 0.4],
        [0.98, 0.365],
        [1.12, 0.28],
        [1.18, 0.235],
      ]
      const k = Math.max(
        1,
        line.findIndex(([q]) => q >= h - 1e-6),
      )
      const [[p, r], [q, R]] = [line[k - 1], line[k]]
      return r + ((R - r) * (h - p)) / (q - p)
    }
    // Honey glaze at the foot. The dark green of the shoulders ran down over it.
    const honey = new Color(0x8d7038),
      moss = new Color(0x3d4527),
      dark = new Color(0x18221d)
    const sides = 96,
      rings = 44
    const run = Array.from({ length: sides }, () => 0.1 + 0.3 * f.random() ** 2)
    const shade = Array.from({ length: sides }, () => f.vary(0.13))
    f.use('glaze', 0xffffff)
    const at2 = (i: number, j: number) => {
      const k = j % sides,
        a = (k / sides) * 2 * Math.PI,
        h = (i / rings) * 1.18,
        r = body(h)
      const slope = (body(Math.min(1.18, h + 0.03)) - body(Math.max(0, h - 0.03))) / 0.06
      const c = honey.clone().lerp(moss, Math.min(1, Math.max(0, (h - run[k] + 0.05) / 0.06)))
      c.lerp(dark, Math.min(1, Math.max(0, (h - run[k]) / 0.07))).multiplyScalar(shade[k])
      return {
        p: [x + r * Math.sin(a), y + h * wave, z + r * Math.cos(a)] as XYZ,
        n: new Vector3(Math.sin(a), -slope / wave, Math.cos(a)).normalize(),
        c: [c.r, c.g, c.b] as XYZ,
      }
    }
    for (let i = 0; i < rings; i++)
      for (let j = 0; j < sides; j++) {
        const [A, B, C, D] = [at2(i, j), at2(i, j + 1), at2(i + 1, j + 1), at2(i + 1, j)]
        f.tri(A.p, B.p, C.p, [A.n, B.n, C.n], undefined, [A.c, B.c, C.c])
        f.tri(A.p, C.p, D.p, [A.n, C.n, D.n], undefined, [A.c, C.c, D.c])
      }
    f.use('glaze', 0x232f28)
    f.lathe(
      x,
      z,
      at([
        [1.18, 0.235],
        [1.21, 0.27],
        [1.26, 0.275],
        [1.28, 0.25],
        [1.26, 0.21],
        [1.1, 0.2],
        [1.1, 0],
      ]),
      28,
    )
  }
}

function flowerPots(f: Form) {
  const clay = [0xb9ad97, 0xb98a48, 0x3b4238]
  for (const { x, z, kind, size } of ledgePots) {
    const y = provenceHeight(x, z)
    f.use('tile', clay[kind], f.vary(0.1))
    f.lathe(
      x,
      z,
      [
        [y, 0.078],
        [y + 0.17, 0.112],
        [y + 0.172, 0.126],
        [y + 0.225, 0.13],
        [y + 0.225, 0.112],
        [y + 0.19, 0.108],
      ].map(([h, r]) => [y + (h - y) * size, r * size]),
      20,
    )
    f.use('mud', 0x3f3329)
    f.lathe(
      x,
      z,
      [
        [y + 0.195 * size, 0.11 * size],
        [y + 0.195 * size, 0],
      ],
      12,
    )
  }
}

export function provencePavilion() {
  const f = new Form(69)
  gardenCourt(f)
  crookedStems(f)
  backRange(f)
  passages(f)
  exhibitionGallery(f)
  house(f)
  wellHead(f)
  jars(f)
  flowerPots(f)
  provenceHearth(f)
  return f
}
