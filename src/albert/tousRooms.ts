import { Form } from '../cours/form.ts'
import type { P } from '../outer/alsace.ts'
import { gap } from './mairieSkin.ts'
import { entry, floor, porch, rooms, saw, stair, tables, teeth, wall } from './tousPlan.ts'
import { shop } from './tousShop.ts'
import { cement, deck, facing, inside, straight, timber } from './tousShell.ts'

// Behind the windows of the Maison de Tous. The plates show wicker armchairs, round tables,
// pale curtains and dark walls through the glass, and a stair behind the stepped slits.
// How the rooms lie is inferred from the doors and windows.
const cane = 0xb99a64
export function tousInside() {
  const f = new Form(1206)
  floors(f)
  walls(f)
  stairway(f)
  for (const t of tables) table(f, t)
  counter(f)
  curtains(f)
  shop(f)
  return f
}

const west = wall.west + 0.2
function floors(f: Form) {
  const { back, lobby, loggia } = rooms
  f.use('stone', 0x7f6c54)
  const teaFloor: P[] = [...saw.slice(1), [west, entry.back + 0.05], [west, back], [saw[1][0], back]]
  deck(f, teaFloor, 0, floor.tea)
  deck(
    f,
    [
      [lobby.west, back],
      [wall.east, back],
      [porch.east - 0.1, porch.north + 0.1],
      [porch.east - 0.1, loggia.north],
      [lobby.west, loggia.north],
    ],
    0,
    0.2,
  )
  f.use('stone', cement)
  deck(
    f,
    [
      [loggia.west, loggia.north],
      [porch.east, loggia.north],
      [porch.east, wall.south - 0.2],
      [loggia.west, wall.south - 0.2],
    ],
    0,
    floor.loggia,
  )
  f.use('plaster', inside, 0.95)
  // Ceiling of the upper floor.
  deck(
    f,
    [
      [west, 4.8],
      [wall.east - 0.3, 4.8],
      [wall.east - 0.3, wall.south - 0.36],
      [west, wall.south - 0.36],
    ],
    6.4,
    6.44,
  )
  // Upper floor, open over the stair.
  const { from, to, near } = stair
  deck(
    f,
    [
      [west, 6],
      [wall.east - 0.2, 6],
      [wall.east - 0.2, near],
      [west, near],
    ],
    floor.under + 0.12,
    floor.upper,
  )
  deck(
    f,
    [
      [west, near],
      [to, near],
      [to, wall.south - 0.2],
      [west, wall.south - 0.2],
    ],
    floor.under,
    floor.upper,
  )
  deck(
    f,
    [
      [west, 12.2],
      [wall.east - 0.02, 12.2],
      [wall.east - 0.02, near],
      [west, near],
    ],
    floor.under,
    floor.under + 0.12,
  )
  deck(
    f,
    [
      [from, loggia.north - 0.2],
      [porch.east - 0.2, loggia.north - 0.2],
      [porch.east - 0.2, wall.south - 0.2],
      [from, wall.south - 0.2],
    ],
    4.85,
    4.97,
  )
  deck(
    f,
    [
      [wall.east - 0.2, 12],
      [porch.east - 0.2, 13.6],
      [wall.east - 0.2, 13.8],
    ],
    4.85,
    4.97,
  )
}

function walls(f: Form) {
  const { back, lobby, loggia, door } = rooms
  const between = (a: P, b: P, low: number, high: number, gaps: ReturnType<typeof gap>[] = []) =>
    straight(f, a, b, { low, high, gaps, thick: 0.12, colour: inside })
  // The tea room's back wall, with the way to the side door.
  between([west, back], [saw[1][0], back], 0, floor.under, [
    gap(door[0] - west, door[1] - west, floor.tea, 2.15),
  ])
  between([lobby.west, loggia.north], [lobby.west, back], 0, floor.under)
  between([loggia.west, loggia.north - 0.12], [porch.east - 0.2, loggia.north - 0.12], 0, 4.97)
  between([loggia.west, wall.south - 0.3], [loggia.west, loggia.north], floor.loggia, floor.under)
  // Upstairs only the room behind the openings is seen.
  between([west, 11.9], [wall.east - 0.2, 11.9], floor.upper, 6.47)
  // Dark panelling to the height of the sills, as behind the armchairs on A47987S.
  f.use('oak', 0x4a3828)
  facing(f, [west, back], [saw[1][0], back], () => {
    for (const [l, r] of [
      [0, door[0] - west],
      [door[1] - west, saw[1][0] - west],
    ]) {
      const n = Math.max(1, Math.round((r - l) / 0.62))
      for (let i = 0; i < n; i++) {
        const x = l + ((i + 0.5) * (r - l)) / n
        f.at(0, 0, -0.12, 0, () => {
          f.box(x, floor.tea, -0.012, (r - l) / n - 0.01, 1.05, 0.02, 0.003)
          f.box(x, floor.tea + 0.12, -0.026, (r - l) / n - 0.16, 0.8, 0.012, 0.004)
        })
      }
      f.box((l + r) / 2, floor.tea + 1.05, -0.15, r - l, 0.04, 0.06, 0.006)
    }
  })
}

function stairway(f: Form) {
  const { from, to, near, count } = stair
  const run = (from - to) / count,
    rise = (floor.upper - floor.loggia) / count
  const middle = (near + wall.south - 0.34) / 2,
    wide = wall.south - 0.34 - near
  f.use('stone', cement, 1.05)
  for (let i = 0; i < count; i++)
    f.box(from - (i + 0.5) * run, floor.loggia, middle, run + 0.02, rise * (i + 1), wide, 0.006)
  f.use('metal', 0x23262b)
  const at = (t: number) => floor.loggia + (floor.upper - floor.loggia) * t
  for (let i = 0; i <= count; i += 1) {
    const x = from - i * run
    f.bar([x, at(i / count), near + 0.05], [x, at(i / count) + 0.95, near + 0.05], 0.016)
  }
  f.use('oak', timber, 0.7)
  f.bar([from + 0.05, at(0) + 0.95, near + 0.05], [to, at(1) + 0.95, near + 0.05], 0.05, 0.045)
}

function table(f: Form, [x, z, turn, chairs]: (typeof tables)[number]) {
  f.at(x, floor.tea, z, turn, () => {
    f.use('oak', 0x6d4d2c)
    f.lathe(
      0,
      0,
      [
        [0, 0.2],
        [0.03, 0.19],
        [0.06, 0.05],
        [0.3, 0.032],
        [0.68, 0.04],
        [0.69, 0.2],
      ],
      18,
    )
    f.use('oak', 0x7a5733)
    f.lathe(
      0,
      0,
      [
        [0.69, 0.02],
        [0.69, 0.39],
        [0.705, 0.4],
        [0.72, 0.39],
        [0.722, 0],
      ],
      32,
    )
    f.use('plaster', 0xf1efe8)
    f.lathe(
      0.02,
      0.05,
      [
        [0.723, 0.02],
        [0.726, 0.085],
        [0.732, 0.088],
        [0.728, 0.05],
        [0.726, 0],
      ],
      20,
    )
    f.lathe(
      0.15,
      -0.12,
      [
        [0.723, 0.03],
        [0.74, 0.05],
        [0.79, 0.058],
        [0.788, 0.05],
        [0.735, 0],
      ],
      16,
    )
    for (let i = 0; i < chairs; i++) {
      const a = (i / chairs) * 360 + 12
      f.at(0, 0, 0, a, () => f.at(0, 0, 0.66 + 0.05 * f.random(), 0, () => armchair(f)))
    }
  })
}
// A wicker armchair that faces −z: a round seat, and a back that runs down into the arms.
function armchair(f: Form) {
  f.use('oak', 0x8d6a3c)
  for (const [x, z] of [
    [-0.2, -0.17],
    [0.2, -0.17],
    [-0.17, 0.2],
    [0.17, 0.2],
  ])
    f.tube(
      [
        [x * 1.1, 0, z * 1.12],
        [x, 0.4, z],
      ],
      0.014,
      7,
    )
  f.use('weave', cane)
  f.lathe(
    0,
    0,
    [
      [0.34, 0.24],
      [0.37, 0.262],
      [0.41, 0.262],
      [0.43, 0.24],
      [0.435, 0],
    ],
    26,
  )
  const n = 26
  const point = (i: number, t: number) => {
    // From one front corner round the back to the other.
    const a = -0.35 + ((Math.PI + 0.7) * i) / n
    const high = 0.22 + 0.27 * Math.pow(Math.max(0, Math.sin(a)), 1.6)
    const r = 0.262 + 0.05 * t
    return [r * Math.cos(a), 0.41 + high * t, r * Math.sin(a)] as const
  }
  for (let i = 0; i < n; i++)
    for (let k = 0; k < 3; k++) {
      const [a, b, c, d] = [
        point(i, k / 3),
        point(i + 1, k / 3),
        point(i + 1, (k + 1) / 3),
        point(i, (k + 1) / 3),
      ]
      f.quad(a, b, c, d)
      f.quad(b, a, d, c)
    }
  f.use('oak', 0x9c7a4a)
  f.tube(
    Array.from({ length: n + 1 }, (_, i) => point(i, 1)),
    0.016,
    7,
  )
}

function counter(f: Form) {
  const { x, z, w } = rooms.counter
  f.use('oak', 0x553c26)
  f.box(x, floor.tea, z, w, 0.98, 0.55, 0.008)
  f.use('oak', 0x6b4b2e)
  f.box(x, floor.tea + 0.98, z, w + 0.1, 0.045, 0.66, 0.01)
  for (let i = 0; i < 5; i++)
    f.box(x - w / 2 + (w * (i + 0.5)) / 5, floor.tea + 0.12, z - 0.285, w / 5 - 0.1, 0.72, 0.02, 0.006)
  f.use('oak', 0x553c26)
  for (const y of [1.35, 1.72, 2.09]) f.box(x, y, rooms.back - 0.26, w, 0.03, 0.24, 0.004)
  // Tins of tea and cups.
  for (const y of [1.38, 1.75, 2.12])
    for (let i = 0; i < 13; i++) {
      const at = x - w / 2 + 0.1 + (i * (w - 0.2)) / 12
      if (f.random() < 0.25) continue
      f.use('glaze', [0x7a2f22, 0x2c3f33, 0xc5a45a, 0xe6e1d3, 0x31405e][Math.floor(f.random() * 5)])
      f.box(at, y, rooms.back - 0.26, 0.09, 0.12 + 0.06 * f.random(), 0.09, 0.004)
    }
}

// A curtain drawn to one side of every other window (A47987S).
function curtains(f: Form) {
  f.use('plaster', 0x9a907c)
  for (const [i, { point, valley, right, windows }] of teeth.entries()) {
    if (i % 2) continue
    const [a, b] = right ? [valley, point] : [point, valley]
    facing(f, a, b, (w) => {
      for (const [l] of windows) {
        const u = right ? w - l : l,
          way = right ? -1 : 1
        for (let k = 0; k < 5; k++) {
          const p = (i: number) => u + way * (0.05 + i * 0.026),
            q = (i: number) => -0.17 - (i % 2) * 0.03
          const [x0, z0, x1, z1] =
            way > 0 ? [p(k), q(k), p(k + 1), q(k + 1)] : [p(k + 1), q(k + 1), p(k), q(k)]
          f.quad([x0, 0.75, z0], [x1, 0.75, z1], [x1, 2.12, z1], [x0, 2.12, z0])
          f.quad([x1, 0.75, z1], [x0, 0.75, z0], [x0, 2.12, z0], [x1, 2.12, z1])
        }
      }
    })
  }
}
