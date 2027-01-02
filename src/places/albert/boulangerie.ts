import { Color, Vector3 } from 'three'
import { Form, type XYZ } from '../cours/form.ts'
import { noise } from '../cours/marble.ts'
import type { P } from '../outer/alsace.ts'
import { pot } from '../outer/bretagneGarden.ts'
import { frame, sash } from './auberge.ts'
import { furniture, pots } from './boulangerieGarden.ts'
import { doorway, hall, light, low, oven, pillar, pillars, roofAt } from './boulangeriePlan.ts'
import { cement, globes, roofs } from './boulangerieRoof.ts'
import { sign } from './boulangerieSign.ts'
import { brickwork, type Hole } from './tisserand.ts'
import { deck, facing } from './tousShell.ts'

// The bakery Au Pain de France by Alfred Levard, run by Kern: a hall on four thick pillars, open to the
// street under a tall red roof, with the oven behind it in whitewashed brick.
const white = {
  bricks: [0xb6b3aa] as readonly number[],
  joint: 0x716c63,
  washed: 0.7,
}
const tar = {
  bricks: [0x3c3833, 0x433f39, 0x36322e, 0x484339] as readonly number[],
  joint: 0x272422,
}
const chalk = 0xa8a6a0
const { dado } = oven

export function boulangerie() {
  const f = new Form(1213)
  floorOf(f)
  hallOf(f)
  ovenOf(f)
  annex(f)
  roofs(f)
  sign(f)
  furniture(f)
  for (const [x, y, z, r] of pots) pot(f, x, y, z, r, 0x7a5140)
  return f
}
// Whitewashed brick on a tarred foot, on the face from a to b.
function wall(
  f: Form,
  a: P,
  b: P,
  top: number | ((x: number) => number),
  { foot = -0.05, dark = dado as number, holes = [] as readonly Hole[], tone = 1 } = {},
) {
  facing(f, a, b, (long) => {
    if (dark > foot) brickwork(f, 0, long, foot, dark, holes, tone, tar)
    brickwork(f, 0, long, Math.max(foot, dark), top, holes, tone, white)
  })
}
function floorOf(f: Form) {
  const { east, west, kerb, back, floor } = hall
  f.use('stucco', 0x9a9284)
  deck(
    f,
    [
      [east, kerb],
      [east, back],
      [west, back],
      [west, kerb],
    ],
    -0.05,
    floor,
  )
  f.use('stone', 0xa7a196)
  const n = 9
  for (let i = 0; i < n; i++) {
    const w = (east - west) / n
    f.use('stone', 0xa7a196, f.vary(0.06))
    f.box(west + (i + 0.5) * w, -0.05, kerb - 0.03, w - 0.008, floor + 0.055, 0.22, 0.014)
  }
}
// A round pillar under plaster thrown on in small clots with dark pits between them (A47999).
// Splashes from the street have browned its foot.
function thrown(f: Form, x: number, z: number, r: number, y0: number, y1: number) {
  const pitch = 0.03
  const n = Math.round((2 * Math.PI * r) / pitch)
  const m = Math.round((y1 - y0) / pitch)
  // Lumps as wide as a hand, broken by smaller ones, no two alike.
  const heap = Array.from({ length: (m + 1) * n }, (_, k) => {
    const t = ((k % n) / n) * 2 * Math.PI,
      y = Math.floor(k / n) * pitch
    const [u, v] = [x + r * Math.cos(t), z + r * Math.sin(t)]
    const wide = noise(u * 16 + 40, y * 13, v * 16 + 40),
      small = noise(u * 34 + 40, y * 29, v * 34 + 40)
    return 0.5 * wide + 0.35 * small + 0.15 * f.random()
  })
  const pile = (i: number, j: number) => heap[Math.min(m, Math.max(0, j)) * n + ((i + n) % n)]
  const lift = (i: number, j: number) => 0.034 * Math.max(0, pile(i, j) - 0.22)
  const at = (i: number, j: number): XYZ => {
    const t = ((i + (j % 2) / 2) / n) * 2 * Math.PI
    const q = r + lift(i, j)
    return [x + q * Math.cos(t), y0 + ((y1 - y0) * j) / m, z - q * Math.sin(t)]
  }
  const normal = (i: number, j: number) => {
    const t = ((i + (j % 2) / 2) / n) * 2 * Math.PI
    const [u, v] = [
      (lift(i + 1, j) - lift(i - 1, j)) / (2 * pitch),
      (lift(i, j + 1) - lift(i, j - 1)) / (2 * pitch),
    ]
    return new Vector3(Math.cos(t) + u * Math.sin(t), -v, -Math.sin(t) + u * Math.cos(t)).normalize()
  }
  const chalky = new Color(0xc4bfb4)
  const worn = new Color(0x7d7361)
  const tone = new Color()
  // The light comes from above: a clot is pale on top, and the pit under it lies dark.
  const tint = (i: number, j: number): XYZ => {
    const h = y0 + ((y1 - y0) * j) / m
    tone.copy(worn).lerp(chalky, Math.min(1, 0.6 + h * 0.9))
    const cloud = noise(((i + n) % n) * pitch * 2.6, j * pitch * 2.6, x) - 0.5
    const shade = Math.max(0, pile(i, j + 1) - pile(i, j)),
      crown = Math.max(0, pile(i, j) - pile(i, j + 1)),
      pit = Math.max(0, 0.4 - pile(i, j))
    const k = 1.04 - 1.5 * pit - 1.3 * shade + 0.4 * crown + 0.3 * cloud
    const q = Math.min(1.22, Math.max(0.34, k))
    return [tone.r * q, tone.g * q, tone.b * q]
  }
  f.use('spatter', 0xffffff)
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      const [a, b, c, d]: [number, number][] = [
        [i, j],
        [i + 1, j],
        [i + 1, j + 1],
        [i, j + 1],
      ]
      const three = (...k: [number, number][]) =>
        f.tri(
          at(...k[0]),
          at(...k[1]),
          at(...k[2]),
          k.map((q) => normal(...q)),
          undefined,
          k.map((q) => tint(...q)),
        )
      if (j % 2) {
        three(a, b, c)
        three(a, c, d)
      } else {
        three(a, b, d)
        three(b, c, d)
      }
    }
}
function hallOf(f: Form) {
  const { east, west, back } = hall
  for (const [x, z] of pillars) {
    thrown(f, x, z, pillar.r, 0, 4.5)
  }
  // The wall of the inn is painted white inside the hall.
  wall(f, [east - 0.02, 2.52], [east - 0.02, back], 4.5, { dark: pillar.foot, tone: 0.95 })
  // The back wall is plain. The plan shows the oven behind it.
  f.use('roughcast', chalk, 0.92)
  facing(f, [east, back], [west, back], (long) => {
    f.use('roughcast', chalk, 0.9)
    f.quad([0, pillar.foot, 0], [long, pillar.foot, 0], [long, 4.5, 0], [0, 4.5, 0])
    f.use('roughcast', 0x37332e)
    f.quad([0, 0, 0.004], [long, 0, 0.004], [long, pillar.foot, 0.004], [0, pillar.foot, 0.004])
    f.quad(
      [0, pillar.foot, 0.004],
      [long, pillar.foot, 0.004],
      [long, pillar.foot, 0],
      [0, pillar.foot, 0],
    )
  })
  // Low wall between the pillar and Ti Breiz, with a stone on top.
  const [l, r] = [low.to, low.from]
  for (const [i, y] of [-0.05, 0.36].entries()) {
    const joint = l + (r - l) * (i ? 0.38 : 0.62)
    for (const [a, b] of [
      [l, joint],
      [joint, r],
    ]) {
      f.use('stucco', 0xa39d90, f.vary(0.07))
      f.box((a + b) / 2, y, low.z, b - a - 0.008, (i ? low.top - 0.1 - 0.36 : 0.41) - 0.006, 0.26, 0.016)
    }
  }
  f.use('stone', 0xb0aa9c)
  f.box((l + r) / 2, low.top - 0.1, low.z - 0.01, r - l + 0.05, 0.1, 0.34, 0.016)
  // A pipe comes down beside the inn.
  f.use('metal', 0x8a8880)
  f.tube(
    [
      [-31.95, 4.5, 2.42],
      [-31.95, 0.05, 2.42],
    ],
    0.05,
    16,
  )
  for (const y of [1.98, 3.4])
    f.tube(
      [
        [-31.95, y, 2.42],
        [-31.95, y + 0.1, 2.42],
      ],
      0.06,
      16,
    )
}
function ovenOf(f: Form) {
  const { stack, steps } = oven
  const [W, E] = stack.x
  const [N, S] = stack.z
  const at = (x: number) => x - W
  const slots: Hole[] = [-35.65, -35.42, -35.2, -34.99].map((x) => ({
    l: at(x) - 0.065,
    r: at(x) + 0.065,
    y0: 6.0,
    y1: 6.33,
  }))
  const slits: Hole[] = [
    { l: at(-35.75), r: at(-35.7), y0: 4.69, y1: 5.41 },
    { l: at(-34.9), r: at(-34.85), y0: 4.66, y1: 5.39 },
  ]
  wall(f, [W, S], [E, S], stack.top, { holes: [...slots, ...slits] })
  wall(f, [E, S], [E, N], stack.top)
  wall(f, [W, N], [W, S], stack.top)
  facing(f, [E, N], [W, N], (long) => brickwork(f, 0, long, 2.3, stack.top, [], 1, white))
  for (const { x, z, top } of steps)
    facing(f, [x[1], z[0]], [x[0], z[0]], (long) => brickwork(f, 0, long, 2.3, top, [], 1, white))
  // Behind the holes it is dark.
  f.at(W, 0, S, 0, () => {
    for (const h of [...slots, ...slits]) {
      const deep = h.r - h.l < 0.06 ? 0.035 : 0.13
      f.use('plaster', 0x24211e)
      f.quad([h.l, h.y0, -deep], [h.r, h.y0, -deep], [h.r, h.y1, -deep], [h.l, h.y1, -deep])
      f.use('stucco', white.bricks[0], 0.75)
      f.quad([h.l, h.y0, 0], [h.l, h.y0, -deep], [h.l, h.y1, -deep], [h.l, h.y1, 0])
      f.quad([h.r, h.y0, -deep], [h.r, h.y0, 0], [h.r, h.y1, 0], [h.r, h.y1, -deep])
      f.quad([h.l, h.y0, 0], [h.r, h.y0, 0], [h.r, h.y0, -deep], [h.l, h.y0, -deep])
      f.quad([h.l, h.y1, -deep], [h.r, h.y1, -deep], [h.r, h.y1, 0], [h.l, h.y1, 0])
    }
  })
  for (const { x, z, top } of steps) {
    wall(f, [x[0], z[1]], [x[1], z[1]], top)
    wall(f, [x[0], z[0]], [x[0], z[1]], top)
    // The brick ends bare, without a slab that stands out.
    f.use('stucco', cement)
    f.box((x[0] + x[1]) / 2, top - 0.012, (z[0] + z[1]) / 2, x[1] - x[0], 0.02, z[1] - z[0], 0.006)
  }
  // The cap lies flush with the brick, with bulbs along its edge. The block that shows over it on
  // the plates is the chimney of the inn.
  f.use('stucco', cement)
  f.box((W + E) / 2, stack.top - 0.01, (N + S) / 2, E - W + 0.02, 0.07, S - N + 0.02, 0.014)
  globes(f, [W + 0.02, stack.top + 0.12, S - 0.02], [E - 0.02, stack.top + 0.12, S - 0.02], 0.045, 0.112)
  // Two irons tie the slab to the wall of the hall.
  f.use('metal', 0x3a3834)
  for (const y of [4.12, 4.62])
    f.tube(
      [
        [-36.4, y, 13.7],
        [-36.75, y, hall.back + 0.1],
      ],
      0.016,
      8,
    )
  // A round brown plaque with a pale mark in the middle.
  f.at(-35.09, 1.93, S + 0.004, 0, () => {
    f.use('oak', 0x5a3524)
    const ring = (r: number, n = 32) =>
      Array.from({ length: n }, (_, i) => [
        r * Math.cos((i * 2 * Math.PI) / n),
        r * Math.sin((i * 2 * Math.PI) / n),
      ])
    f.slab(ring(0.19), 0, 0.022)
    f.use('oak', 0x3f2519)
    f.slab(ring(0.19), 0.022, 0.01, [ring(0.162)])
    f.use('stucco', 0xa99b80)
    f.slab(ring(0.034, 16), 0.022, 0.004)
  })
}
// The low rooms on either side of the oven. Nobody photographed them inside, so the door is shut.
const russet = 0x40201a
function annex(f: Form) {
  const { west, east, stack, steps, roof } = oven
  // The west wall follows the slope of its roof.
  wall(f, [west.x, roof.top.z], [west.x, west.z], (x) => roofAt(roof.top.z + x) - 0.05)
  wall(f, [west.x, west.z], [steps[1].x[0], west.z], roofAt(west.z) - 0.05)
  // Closed above by the back of the hall.
  f.use('roughcast', chalk)
  facing(f, [hall.west, hall.back + 0.05], [hall.east, hall.back + 0.05], (long) =>
    f.quad([0, 0, 0], [long, 0, 0], [long, 4.5, 0], [0, 4.5, 0]),
  )
  const at = (x: number) => x - stack.x[1]
  const [l, r] = [at(doorway.x[0]), at(doorway.x[1])]
  const pane = { l: at(light.x[0]), r: at(light.x[1]), y0: light.y[0], y1: light.y[1] }
  const long = east.x - stack.x[1]
  const head = roofAt(east.z) - 0.05
  wall(f, [stack.x[1], east.z], [east.x, east.z], head, {
    holes: [{ l, r, y0: -0.05, y1: doorway.head }, pane],
  })
  f.at(stack.x[1], 0, east.z, 0, () => {
    // White boards round the door and the window, and along the eave.
    f.use('wood', 0xc9c6bb)
    f.board([1, 0, 0], () => {
      f.box((l + long) / 2 - 0.05, doorway.head, 0.012, long - l + 0.05, 0.1, 0.05, 0.006)
      f.box(long / 2 + 0.3, head - 0.13, 0.02, long - 0.7, 0.13, 0.04, 0.006)
      f.box((pane.l + pane.r) / 2, pane.y0 - 0.05, 0.02, pane.r - pane.l + 0.14, 0.05, 0.08, 0.006)
    })
    f.board([0, 1, 0], () => {
      for (const x of [l - 0.035, r + 0.045, pane.l - 0.045, pane.r + 0.035])
        f.box(
          x,
          x < pane.l - 0.1 ? 0 : pane.y0 - 0.04,
          0.012,
          0.075,
          doorway.head - (x < pane.l - 0.1 ? 0 : pane.y0 - 0.04),
          0.045,
          0.006,
        )
    })
    // Four dark panes over a sunk panel, and four in the window, all in one red brown (A45440).
    const rail = 1.81
    sash(f, l, r, rail, doorway.head, -0.04, 2, 2, russet)
    f.use('oak', russet)
    frame(f, l, r, 0.02, rail + 0.05, -0.04, 0.07, 0.05)
    f.board([0, 1, 0], () => f.box((l + r) / 2, 0.06, -0.05, r - l - 0.1, rail - 0.06, 0.02, 0.003))
    f.use('plaster', 0x1b1916)
    f.quad([l, rail, -0.12], [r, rail, -0.12], [r, doorway.head, -0.12], [l, doorway.head, -0.12])
    f.use('metal', 0x2e2b28)
    f.tube(
      [
        [r - 0.06, 1.08, -0.02],
        [r - 0.06, 1.08, 0.04],
        [r - 0.15, 1.08, 0.04],
      ],
      0.008,
      8,
    )
    f.use('plaster', 0x211f1c)
    f.quad(
      [pane.l, pane.y0, -0.12],
      [pane.r, pane.y0, -0.12],
      [pane.r, pane.y1, -0.12],
      [pane.l, pane.y1, -0.12],
    )
    sash(f, pane.l, pane.r, pane.y0, pane.y1, -0.05, 2, 2, russet)
    // A small board points to the door from the corner of the stack.
    f.use('plaster', 0xcfc9b8)
    f.box(0.13, 1.88, 0.34, 0.22, 0.15, 0.02, 0.003)
  })
  // Pipes at both corners.
  f.use('metal', 0xb0aea6)
  for (const [x, z, y] of [
    [west.x + 0.02, west.z + 0.07, roofAt(west.z) - 0.1],
    [-32.08, east.z + 0.07, roofAt(east.z) - 0.1],
  ])
    f.tube(
      [
        [x, y, z + 0.1],
        [x, y - 0.12, z + 0.08],
        [x, y - 0.3, z],
        [x, 0.03, z],
      ],
      0.024,
      12,
    )
  // The western one starts in a square box under the eave (A45440).
  f.box(west.x + 0.07, roofAt(west.z) - 0.33, west.z + 0.09, 0.2, 0.2, 0.16, 0.008)
}
