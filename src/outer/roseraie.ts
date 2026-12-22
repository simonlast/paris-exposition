import { Form, raised } from '../cours/form.ts'
import { facing } from '../albert/tousShell.ts'
import { grassPlot, sow, soil } from '../gardens.ts'
import { grow, thicket } from '../bedding.ts'
import { setLine } from '../signs/block.ts'
import { bed, benches, inside, lawns, porch, posts, wall, walls } from './roseraiePlan.ts'

// The rose garden of Luxembourg by Van Werveke, planted by Vacherot: a porch of white tiles over the
// east way, low tiled walls with roses over them, and a bed of standard roses in the middle. From
// notices 00159162 and 00159272, both black and white, so every colour is inferred.
type P = [number, number]
const white = 0xe6e2d6
const joint = 0x8f8b80
const dark = 0x262b36
const rect = (l: number, b: number, r: number, t: number): P[] => [
  [l, b],
  [r, b],
  [r, t],
  [l, t],
]
export function roseraie() {
  const f = new Form(88)
  facing(f, [porch.x[1], porch.z + porch.half], [porch.x[1], porch.z - porch.half], () => arch(f))
  for (const line of walls)
    for (let i = 1; i < line.length; i++) {
      facing(f, line[i - 1], line[i], (long) => lowWall(f, long))
      if (i > 1) {
        // The corner between two lengths of wall.
        const [x, z] = line[i - 1]
        f.use('stone', white, 0.98)
        f.lathe(
          x,
          z,
          [
            [0, 0.1],
            [wall.top, 0.1],
            [wall.top + 0.001, 0],
          ],
          14,
        )
      }
    }
  for (const [x, z] of posts) post(f, x, z)
  for (const b of benches) f.at(b.x, 0, b.z, b.turn, () => bench(f))
  stakes(f)
  return f
}

// One tile: a glazed face a little proud of its joint.
function tile(f: Form, l: number, b: number, r: number, t: number, z: number, colour = white) {
  f.use('tile', colour, 0.97 + 0.06 * f.random())
  f.box((l + r) / 2, b, z, r - l, t - b, 0.012, 0.003)
}
// Tiles over a rectangle, broken where `free` says so.
function tiled(
  f: Form,
  [l, b, r, t]: readonly number[],
  z: number,
  wide: number,
  high: number,
  free: (x: number, y: number) => boolean = () => false,
) {
  const [n, m] = [Math.max(1, Math.round((r - l) / wide)), Math.max(1, Math.round((t - b) / high))]
  const [w, h] = [(r - l) / n, (t - b) / m]
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      if (free(l + (i + 0.5) * w, b + (j + 0.5) * h)) continue
      tile(f, l + i * w + 0.003, b + j * h + 0.003, l + (i + 1) * w - 0.003, b + (j + 1) * h - 0.003, z)
    }
}

// Seen from the east: x runs from the south side of the porch to the north side, and z is 0 at its
// east face.
function arch(f: Form) {
  const { half, eave, top, cut, frame, inner, plinth, out, slots, head, panel } = porch
  const [wide, deep] = [2 * half, porch.x[1] - porch.x[0]]
  const outer: P[] = [
    [0, eave],
    [cut, top],
    [wide - cut, top],
    [wide, eave],
  ]
  const under: P[] = [
    [wide - frame, inner.eave],
    [wide - inner.cut, inner.top],
    [inner.cut, inner.top],
    [frame, inner.eave],
  ]
  // The vault.
  f.use('plaster', joint)
  f.slab(
    [[0, 3.95], ...outer, [wide, 3.95], [wide - frame, 3.95], ...under, [frame, 3.95]],
    -deep,
    deep,
    [],
    true,
  )
  for (const s of [0, 1]) side(f, s ? wide - frame / 2 : frame / 2, s ? 1 : -1, deep)
  // Tiles outside on the slopes and the flat, and inside under them.
  const skins: [P, P, number][] = []
  for (let i = 1; i < 4; i++) {
    skins.push([outer[i - 1], outer[i], 1])
    skins.push([under[i - 1], under[i], 1])
  }
  for (const [a, b] of skins) slope(f, a, b, deep)
  // Raised courses over the pillars, which step the outline from the side.
  f.use('tile', white, 0.95)
  for (const z of [-0.13, -0.85, -1.7]) {
    const lift = 0.045
    const over: P[] = [
      [-lift, eave - 0.02],
      [-lift, eave + 0.02],
      [cut - 0.02, top + lift],
      [wide - cut + 0.02, top + lift],
      [wide + lift, eave + 0.02],
      [wide + lift, eave - 0.02],
      [wide - 0.01, eave - 0.02],
      [wide - cut, top - 0.01],
      [cut, top - 0.01],
      [0.01, eave - 0.02],
    ]
    f.slab(over, z - 0.13, 0.13, [], true)
  }
  // Both ends: bands of long tiles with a dark one at each joint, plain tiles lower down.
  for (const back of [false, true])
    f.at(back ? wide : 0, 0, back ? -deep : 0, back ? 180 : 0, () => {
      for (const s of [0, 1]) {
        const [l, r] = s ? [wide - frame, wide] : [0, frame]
        tiled(f, [l, plinth, r, 3], 0.004, frame, 0.36)
      }
      const mid = (a: P, b: P): P => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
      const line: P[] = [
        [frame / 2, 3.02],
        mid(outer[0], under[3]),
        mid(outer[1], under[2]),
        mid(outer[2], under[1]),
        mid(outer[3], under[0]),
        [wide - frame / 2, 3.02],
      ]
      for (let i = 1; i < line.length; i++) band(f, line[i - 1], line[i], i === 1 || i === 5)
    })
  // The panel with the name of the garden across the way.
  const face: P[] = [[wide - frame, panel.foot], ...under, [frame, panel.foot]]
  f.use('plaster', 0xc9c4b6)
  f.slab(face, -panel.x - panel.deep, panel.deep, [], true)
  for (const back of [false, true])
    f.at(back ? wide : 0, 0, back ? -panel.x - panel.deep : -panel.x, back ? 180 : 0, () =>
      mosaic(f, face, wide, back),
    )
  // Plinths, with earth on top between the pillars.
  for (const s of [0, 1]) {
    const x = s ? wide + (out - frame) / 2 : (frame - out) / 2
    f.use('stone', 0xd9d4c6)
    f.box(x, 0, -deep / 2, frame + out, plinth, deep + 0.08, 0.012)
    f.use('stone', 0x4a3f33)
    for (const [a, b] of slots)
      f.box(x, plinth - 0.02, -(a + b) / 2, frame + out - 0.08, 0.045, b - a, 0.01)
  }
}
function side(f: Form, x: number, s: 1 | -1, deep: number) {
  const { frame, plinth, slots, head } = porch
  // Seen along the garden side: x runs from the east end inwards on one side and back on the other.
  const holes = slots.map(([a, b]): P[] => [
    [a, plinth],
    [b, plinth],
    [b, head - 0.17],
    [b - 0.08, head],
    [a + 0.08, head],
    [a, head - 0.17],
  ])
  const free = (u: number, y: number) =>
    y > plinth && y < head && slots.some(([a, b]) => u > a - 0.07 && u < b + 0.07)
  for (const out of [true, false]) {
    // The face that looks away from the way in, then the one that looks into it.
    const turn = s < 0 === out ? 90 : -90
    const at = (u: number) => (turn > 0 ? deep - u : u)
    f.at(x + (out ? s : -s) * (frame / 2), 0, turn > 0 ? -deep : 0, turn, () => {
      f.use('plaster', joint)
      f.slab(
        [
          [0, plinth - 0.05],
          [deep, plinth - 0.05],
          [deep, 4.1],
          [0, 4.1],
        ],
        -frame / 2,
        frame / 2,
        holes.map((h) => h.map(([u, y]): P => [at(u), y])),
      )
      tiled(f, [0, plinth, deep, 4.06], 0.004, 0.2, 0.36, (u, y) => free(at(u), y))
      // Narrow tiles beside the openings.
      for (const [a, b] of slots) {
        const [p, q] = [Math.min(at(a), at(b)), Math.max(at(a), at(b))]
        for (let y = plinth; y < head - 0.2; y += 0.36)
          for (const [l, r] of [
            [p - 0.07, p],
            [q, q + 0.07],
          ])
            tile(f, l, y + 0.003, r, Math.min(y + 0.357, head), 0.004)
      }
    })
  }
}
// Tiles in rows along the porch on one of its slopes.
function slope(f: Form, a: P, b: P, deep: number) {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]),
    n = Math.round(long / 0.3)
  const [u, v] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long]
  const at = (t: number, z: number, up: number): [number, number, number] => [
    a[0] + u * t - v * up,
    a[1] + v * t + u * up,
    z,
  ]
  for (let i = 0; i < n; i++)
    for (let j = 0; j < 10; j++) {
      const [t0, t1] = [(long * i) / n + 0.003, (long * (i + 1)) / n - 0.003]
      const [z0, z1] = [(-deep * (j + 1)) / 10 + 0.003, (-deep * j) / 10 - 0.003]
      f.use('tile', white, 0.96 + 0.06 * f.random())
      f.quad(at(t0, z1, 0.005), at(t1, z1, 0.005), at(t1, z0, 0.005), at(t0, z0, 0.005))
    }
}
function band(f: Form, a: P, b: P, upright: boolean) {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]),
    n = Math.round(long / 0.32)
  const [u, v] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long]
  const plate = (from: number, to: number, w: number, depth: number, colour: number) => {
    f.use('tile', colour, 0.97 + 0.05 * f.random())
    const p = (t: number, o: number): P => [a[0] + u * t - v * o, a[1] + v * t + u * o]
    f.slab([p(from, -w), p(to, -w), p(to, w), p(from, w)], 0, depth)
  }
  const half = upright ? porch.frame / 2 : 0.075
  for (let i = 0; i < n; i++) {
    const [l, r] = [(long * i) / n, (long * (i + 1)) / n]
    plate(l + 0.003, r - 0.003, half - 0.003, 0.008, white)
    // A narrower tile lies on each, with a small dark square where two meet.
    plate(l + 0.06, r - 0.06, Math.min(half, 0.1) * 0.55, 0.013, 0xdcd7ca)
    plate(l - 0.028, l + 0.028, 0.028, 0.016, dark)
  }
}
function mosaic(f: Form, face: P[], wide: number, back: boolean) {
  const { frame, inner, panel } = porch
  const [m, foot] = [wide / 2, panel.foot]
  // Frames that follow the arch, one inside the other.
  const shrink = (by: number): P[] => [
    [wide - frame - by, foot + by],
    [wide - frame - by, inner.eave - by * 0.4],
    [wide - inner.cut - by * 0.38, inner.top - by],
    [inner.cut + by * 0.38, inner.top - by],
    [frame + by, inner.eave - by * 0.4],
    [frame + by, foot + by],
  ]
  const steps = back ? [0, 0.11, 0.22] : [0, 0.1]
  steps.forEach((by, i) => {
    f.use('tile', [0xd8d3c5, 0xbdb7a8, 0xd2cdbf][i], 0.98)
    f.slab(i ? shrink(by) : face, 0, 0.05 - 0.018 * i, [shrink(by + 0.1)])
  })
  const field = shrink(steps[steps.length - 1] + 0.1)
  const size = 0.052
  const [y0, y1] = [field[0][1], field[2][1]]
  for (let y = y0 + size / 2; y < y1; y += size)
    for (let x = m - 1.4; x < m + 1.4; x += size) {
      if (
        ![-1, 1].every(
          (s) =>
            inside(field, x + (s * size) / 2, y - size / 2) &&
            inside(field, x + (s * size) / 2, y + size / 2),
        )
      )
        continue
      f.use('tile', 0xd9d5c9, 0.9 + 0.16 * f.random())
      const h = size / 2 - 0.002
      f.quad([x - h, y - h, 0.004], [x + h, y - h, 0.004], [x + h, y + h, 0.004], [x - h, y + h, 0.004])
    }
  if (back) return
  f.use('tile', 0x85857f)
  raised(
    f,
    setLine('ROSERAIE', m - 0.78, m + 0.78, 3.42, 0.145, { s: 0.022, t: 0.02 }, 0.35),
    0.004,
    0.012,
  )
  raised(
    f,
    setLine('LUXEMBOURGEOISE', m - 0.76, m + 0.76, 3.29, 0.085, { s: 0.014, t: 0.012 }, 0.3),
    0.004,
    0.012,
  )
}

function lowWall(f: Form, long: number) {
  const { top, thick, tiles, pitch } = wall
  const [low, high] = tiles
  f.use('stone', 0xd3cdbf)
  f.box(long / 2, 0, 0, long, low, thick + 0.03, 0.01)
  f.use('plaster', 0x77736a)
  f.box(long / 2, low, 0, long, high - low, thick - 0.03)
  f.use('stone', white)
  f.box(long / 2, high, 0, long, top - high, thick + 0.02, 0.012)
  const n = Math.max(1, Math.round(long / pitch)),
    w = long / n
  const row = (high - low) / 2
  for (const turn of [0, 180])
    f.at(turn ? long : 0, 0, 0, turn, () => {
      for (let i = 0; i < n; i++)
        for (const j of [0, 1])
          tile(
            f,
            i * w + 0.009,
            low + j * row + 0.008,
            (i + 1) * w - 0.009,
            low + (j + 1) * row - 0.008,
            thick / 2 - 0.012,
          )
    })
}
function post(f: Form, x: number, z: number) {
  f.use('stone', 0xd9d4c6)
  f.box(x, 0, z, 0.34, 0.92, 0.34, 0.012)
  f.box(x, 0.92, z, 0.4, 0.06, 0.4, 0.014)
}
// Plain garden benches, only known from the plan.
function bench(f: Form) {
  f.use('wood', 0xb9b3a2)
  for (const z of [-0.14, 0, 0.14]) f.box(0, 0.42, z, 1.6, 0.035, 0.12, 0.006)
  for (const y of [0.6, 0.76]) f.box(0, y, -0.25, 1.6, 0.1, 0.03, 0.006)
  for (const x of [-0.65, 0.65]) {
    f.box(x, 0, 0.14, 0.05, 0.42, 0.05, 0.005)
    f.box(x, 0, -0.24, 0.05, 0.86, 0.05, 0.005)
    f.box(x, 0.36, -0.04, 0.045, 0.06, 0.4, 0.005)
  }
}

// Every wall, as lengths moved into the garden by `by`, away from the ways in.
function rows(by: number) {
  return walls.flatMap((line) =>
    line.slice(1).map((b, i) => {
      const a = line[i]
      const long = Math.hypot(b[0] - a[0], b[1] - a[1])
      const [u, v] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long]
      const at = (t: number): P => [a[0] + u * t + v * by, a[1] + v * t - u * by]
      return { from: at(0.1), to: at(long - 0.1), long: long - 0.2, at }
    }),
  )
}
const inward = 0.42
// Thin sticks that hold the roses behind the walls.
function stakes(f: Form) {
  f.use('wood', 0x8b8371)
  for (const { long, at } of rows(inward))
    for (let t = 0.3; t < long; t += 0.42 + 0.12 * f.random()) {
      const [x, z] = at(t)
      f.box(x, 0, z, 0.022, 1.35 + 0.3 * f.random(), 0.022, 0.003)
    }
}
// Roses of every colour a border had in 1925. The photographs only show pale ones and darker ones.
const blooms = [0xf0e8da, 0xe7b8b4, 0xd98f92, 0xf3e3c0, 0xb5474c, 0xecd0cc]
const wave = (n: number) => {
  const v = Math.sin(n * 91.7) * 43758.5453
  return v - Math.floor(v)
}
export function roseraieGarden() {
  // A thick row of roses leans over every wall, with taller ones here and there.
  for (const { from, to, long } of rows(inward)) {
    thicket('caneRose', from, to, Math.round(long * 7), {
      depth: 0.34,
      size: 0.98,
      uneven: 0.16,
      colours: blooms,
    })
    thicket('caneRose', from, to, Math.round(long * 3), {
      depth: 0.6,
      size: 1.24,
      uneven: 0.2,
      colours: blooms,
    })
  }
  const heads: [number, number][] = []
  for (const { long, at } of rows(0.95))
    for (let t = 0.7; t < long - 0.4; t += 0.95 + 0.5 * wave(t + long)) {
      const [x, z] = at(t)
      if (lawns.some((line) => inside(line, x, z))) heads.push([x, z])
    }
  // The bed: standard roses in loose rows, with low ones between them.
  const low: [number, number][] = []
  for (let i = 0; i < 9; i++)
    for (let j = 0; j < 7; j++) {
      const x = -3.3 + 0.8 * i + 0.35 * (wave(i * 7 + j) - 0.5),
        z = -2.4 + 0.79 * j + 0.35 * (wave(i + j * 13) - 0.5)
      ;((i + j) % 2 ? heads : low).push([x, z])
    }
  grow(
    'standardRose',
    heads.map(([x, z], i) => ({
      x,
      y: 0,
      z,
      size: 1.02 + 0.3 * wave(i),
      height: 1.02 + 0.35 * wave(i + 40),
      turn: 6.3 * wave(i + 9),
      colour: blooms[i % blooms.length],
    })),
  )
  soil(
    heads.map(([x, z]) => ({ x, z })),
    0.32,
  )
  grow(
    'caneRose',
    low.flatMap(([x, z], i) =>
      [0, 1, 2].map((k) => ({
        x: x + 0.2 * Math.cos(2.1 * k + i),
        y: 0,
        z: z + 0.2 * Math.sin(2.1 * k + i),
        size: 0.9 + 0.3 * wave(i + k),
        height: 0.55 + 0.25 * wave(i * 3 + k),
        turn: 6.3 * wave(i + 5 * k),
        colour: blooms[(i + 2) % blooms.length],
      })),
    ),
  )
  lawns.forEach((line, i) => grassPlot('roseraie ' + i, line, () => 0.02))
  grassPlot('roseraie bed', bed, () => 0.02)
  // Geraniums on the plinths of the porch, hanging into the way.
  const { slots, plinth, half, frame } = porch
  sow(
    'geranium',
    [-1, 1].flatMap((s) =>
      slots.flatMap(([a, b], i) =>
        [0, 1, 2, 3, 4].map((k): [number, number, number, number, number] => [
          porch.x[1] - a - ((b - a) * (k + 0.5)) / 5,
          plinth + 0.02 + 0.05 * wave(k + i),
          porch.z + s * (half - frame * (0.35 + 0.75 * wave(3 * k + i + s))),
          0.7 + 0.3 * wave(k + 5 * i),
          [0xc9564f, 0xe7b8b4, 0xb5474c][k % 3],
        ]),
      ),
    ),
  )
}
