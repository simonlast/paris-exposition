import type { Form, XYZ } from '../cours/form.ts'
import type { P } from '../outer/alsace.ts'
import { cut, plate, worn } from '../outer/espagneTile.ts'
import { bay, chapel, floor, inner, pews, porch, sanctuary, table, vault } from './eglisePlan.ts'
import { bayLights, facing, lights } from './egliseShell.ts'
import { choirThings, chapelThings, closed, pew } from './egliseFittings.ts'

// Inside the village church. The choir is measured on plate CNAM-II-25, the paintings are
// hung by src/places/albert/egliseArt.ts. The nave follows plate IX in plan. Its two nested arches
// show at the edges of the plate and the vault over the seats is inferred, since no
// photograph looks up at it.
const cream = 0xe6decf
const panel = 0x9b8f7f
const shade = 0.74

export function rooms(f: Form) {
  paving(f)
  walls(f)
  arches(f)
  groin(f)
  chapels(f)
  sanctuaryWalls(f)
  doorway(f)
  for (const p of pews) pew(f, p)
  closed(f)
  choirThings(f)
  chapelThings(f)
}
const flip = (line: readonly P[]): P[] => [...line].reverse().map(([x, y]): P => [-x, y])
// Half of an arch from its crown to its spring, as [reach, height].
export const curve = (half: number, spring: number, crown: number, n = 18): P[] =>
  Array.from({ length: n + 1 }, (_, i): P => {
    const a = (i * Math.PI) / 2 / n
    return [half * Math.sin(a), spring + (crown - spring) * Math.cos(a)]
  })
const flat = (f: Form, line: P[], y: number) =>
  f.at(0, y, 0, 0, () => plate(f, line.map(([x, z]): P => [x, -z]).reverse(), 0, 0), -Math.PI / 2)

function paving(f: Form) {
  // Pale cement flags, a little uneven in tone, on a dark bed. Each stretch ends inside its wall,
  // as [half width, back, front].
  const size = 0.62
  const stretches = [
    [4.52, -10.7, -2.47],
    [3.52, -2.47, -1.37],
  ]
  const tones = Array.from({ length: 22 * 18 }, () => shade * f.vary(0.05))
  const lay = (front: number, y: number, l: number, r: number, back: number) =>
    f.quad([l, y, front], [r, y, front], [r, y, back], [l, y, back])
  for (const [half, back, front] of stretches) {
    for (let i = -11; i < 11; i++)
      for (let j = -18; j < 0; j++) {
        const [l, r] = [Math.max(-half, i * size), Math.min(half, (i + 1) * size - 0.005)]
        const [b, t] = [Math.max(back, j * size), Math.min(front, (j + 1) * size - 0.005)]
        if (r - l < 0.01 || t - b < 0.01) continue
        f.use('stone', 0xb8ae9d, tones[(i + 11) * 18 + j + 18])
        lay(t, floor, l, r, b)
      }
    f.use('plaster', 0x7d7467, 0.8)
    if (front < 0) lay(front, floor - 0.004, -half, half, back)
  }
  // The porch has a floor of its own, of cement (eglisePorch.ts). This only closes what lies under it.
  f.use('plaster', 0x7d7467, 0.8)
  lay(0, floor - 0.012, -2.6, 2.6, -1.37)
  // One long step to the choir, with a rounded edge, and the low stage of the altar.
  const { step, level, stage } = sanctuary
  f.use('stone', 0xc4baa8, shade * 0.95)
  f.box(0, floor, (step + inner.back) / 2, 2 * inner.arch, level - floor, step - inner.back, 0.012)
  f.box(
    0,
    floor,
    (step - 10.56) / 2,
    2 * inner.shoulder - 0.02,
    level - floor,
    Math.max(0.02, step + 10.56),
    0.012,
  )
  f.box(
    0,
    level,
    (stage.front + inner.back) / 2,
    2 * stage.half,
    stage.level - level,
    stage.front - inner.back,
    0.012,
  )
}
// Walls to the dado, the dado's cap, and plaster above it.
function face(f: Form, a: P, b: P, top: number, seed: number) {
  facing(f, a, b, (w) => {
    const { dado } = inner
    cut(f, [0, dado, w, top], [], 0, (x, y) => shade * worn(seed)(x, y), cream)
    f.use('plaster', panel, shade)
    // A little too long at both ends, so that no light comes through an outer corner.
    const e = 0.02
    f.quad([-e, floor, e], [w + e, floor, e], [w + e, dado, e], [-e, dado, e])
    const n = Math.max(1, Math.round(w / 0.62))
    f.use('plaster', panel, shade * 0.9)
    f.box(w / 2, floor, 0.03, w + 0.04, 0.16, 0.03, 0.006)
    f.box(w / 2, dado - 0.05, 0.035, w + 0.1, 0.07, 0.06, 0.012)
    f.box(w / 2, dado - 0.2, 0.026, w, 0.02, 0.014, 0.004)
    f.use('plaster', panel, shade * 0.62)
    for (let i = 1; i < n; i++)
      f.box((i * w) / n, floor + 0.16, 0.0205, 0.005, dado - floor - 0.37, 0.002)
  })
}
function walls(f: Form) {
  const { side, shoulder, arch } = inner
  const [n1, n2, s1, s2] = [-10.56, -9.46, -1.54, -2.64]
  for (const s of [-1, 1]) {
    const wall = (a: P, b: P, top: number, seed: number) =>
      s < 0 ? face(f, a, b, top, seed) : face(f, [-b[0], b[1]], [-a[0], a[1]], top, seed)
    // Written for the west side: seen from within, a is at the left.
    wall([-shoulder, n1], [-arch, n1], 8.2, 41 + s)
    wall([-shoulder, n2], [-shoulder, n1], vault.second.spring, 43 + s)
    wall([-side, n2], [-shoulder, n2], vault.second.spring, 47 + s)
    wall([-side, chapel.far + 0.3], [-side, n2], vault.spring, 49 + s)
    wall([-side, s2], [-side, chapel.near - 0.3], vault.spring, 53 + s)
    wall([-shoulder, s2], [-side, s2], vault.second.spring, 59 + s)
    wall([-shoulder, s1], [-shoulder, s2], vault.second.spring, 61 + s)
    wall([-porch.door, s1], [-shoulder, s1], 4.0, 67 + s)
  }
  // Over the door, round the great octagon.
  f.at(0, 0, s1, 180, () => {
    const oct = (r: number): P[] =>
      Array.from({ length: 8 }, (_, i): P => {
        const a = ((i + 0.5) * Math.PI) / 4
        return [
          (r / Math.cos(Math.PI / 8)) * Math.sin(a),
          6.1 + (r / Math.cos(Math.PI / 8)) * Math.cos(a),
        ]
      })
    f.use('stucco', cream, shade)
    plate(
      f,
      [
        [-porch.door, 2.55],
        [porch.door, 2.55],
        [porch.door, 4],
        [-porch.door, 4],
      ],
      0,
      0,
    )
    const top = curve(shoulder, vault.second.spring, vault.second.crown)
    plate(
      f,
      [[shoulder, 4], ...[...top].reverse(), ...flip(top).reverse().slice(1), [-shoulder, 4]],
      0,
      0,
      [oct(1.62)],
    )
    const [a, b] = [oct(1.62), oct(1.56)]
    a.forEach((p, i) => {
      const [q, c, d] = [a[(i + 1) % 8], b[i], b[(i + 1) % 8]]
      f.quad([q[0], q[1], 0], [p[0], p[1], 0], [c[0], c[1], -0.2], [d[0], d[1], -0.2])
      f.quad([p[0], p[1], 0], [q[0], q[1], 0], [d[0], d[1], -0.2], [c[0], c[1], -0.2])
    })
  })
}
// A sheet that follows an arch between two depths, seen from below.
export function soffit(f: Form, line: readonly P[], z0: number, z1: number) {
  const full = [...flip(line), ...line.slice(1)]
  for (let i = 1; i < full.length; i++) {
    const [a, b] = [full[i - 1], full[i]]
    f.quad([b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1], [a[0], a[1], z0])
    f.quad([a[0], a[1], z0], [a[0], a[1], z1], [b[0], b[1], z1], [b[0], b[1], z0])
  }
}
function arches(f: Form) {
  const { arch, shoulder, side } = inner
  const near = curve(arch, vault.choir.spring, vault.choir.crown)
  const far = curve(shoulder, vault.second.spring, vault.second.crown)
  // The wall over the choir arch. Its flanks below 8.2 m are drawn with the walls.
  f.use('stucco', cream, shade * 0.97)
  const open = near.filter(([, y]) => y >= 8.2)
  const at: P = [
    arch * Math.sqrt(1 - ((8.2 - vault.choir.spring) / (vault.choir.crown - vault.choir.spring)) ** 2),
    8.2,
  ]
  const outer = far.filter(([, y]) => y > 8.2)
  const edge: P = [
    shoulder *
      Math.sqrt(1 - ((8.2 - vault.second.spring) / (vault.second.crown - vault.second.spring)) ** 2),
    8.2,
  ]
  const half = [...outer, edge, at, ...[...open].reverse()]
  f.at(0, 0, -10.56, 0, () => {
    plate(f, half, 0, 0)
    plate(f, flip(half), 0, 0)
    // The spandrels between the straight side of the wall and the start of the arch.
    const spandrel = [...near.filter(([, y]) => y < 8.2).map((p): P => p), at].sort(
      (p, q) => p[1] - q[1],
    )
    const tri: P[] = [[arch, 8.2], ...[...spandrel].reverse()]
    plate(f, tri, 0, 0)
    plate(f, flip(tri), 0, 0)
  })
  f.use('stucco', cream, shade * 0.9)
  soffit(f, near, -10.56, -10.9)
  for (const s of [-1, 1]) {
    const x = s * arch
    f.use('stucco', cream, shade * 0.92)
    const q: XYZ[] = [
      [x, sanctuary.level, -10.56],
      [x, sanctuary.level, -10.9],
      [x, vault.choir.spring, -10.9],
      [x, vault.choir.spring, -10.56],
    ]
    if (s < 0) f.quad(q[0], q[1], q[2], q[3])
    else f.quad(q[3], q[2], q[1], q[0])
  }
  // Barrels over the two shallow bays, and the walls that carry the nave vault.
  f.use('stucco', cream, shade * 0.88)
  soffit(f, far, -9.46, -10.56)
  soffit(f, far, -1.54, -2.64)
  const big = curve(side, vault.spring, vault.crown, 24)
  const rim = [...big, [side, vault.second.spring] as P, ...[...far].reverse()]
  for (const [z, turn] of [
    [-9.46, 0],
    [-2.64, 180],
  ] as const)
    f.at(0, 0, z, turn, () => {
      f.use('stucco', cream, shade * 0.95)
      plate(f, rim, 0, 0)
      plate(f, flip(rim), 0, 0)
    })
}
// Two barrels that cross over the seats. Both have one height at every corner, so the
// groins run along the diagonals of the grid.
function groin(f: Form) {
  const { side } = inner
  const [mid, deep] = [-6.05, 3.41]
  const n = 18
  const s = (i: number) => Math.sin((i * Math.PI) / 2 / n)
  const h = (i: number, j: number) =>
    vault.spring +
    (vault.crown - vault.spring) * Math.cos((Math.min(Math.abs(i), Math.abs(j)) * Math.PI) / 2 / n)
  const p = (i: number, j: number): XYZ => [side * s(i), h(i, j), mid + deep * s(j)]
  for (let i = -n; i < n; i++)
    for (let j = -n; j < n; j++) {
      const across = Math.abs(i + 0.5) < Math.abs(j + 0.5)
      f.use('stucco', cream, shade * (across ? 0.93 : 0.9))
      const [a, b, c, d] = [p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)]
      if (i * j >= 0 && (i + 1) * (j + 1) >= 0 && i < 0 === j < 0) {
        f.tri(a, b, c)
        f.tri(a, c, d)
      } else {
        f.tri(a, b, d)
        f.tri(b, c, d)
      }
    }
}

// The side chapels: the canted bay with its five lights, open to the nave by an arch.
function chapels(f: Form) {
  const { side } = inner
  const room: P[] = [
    [4.7, -3.6],
    [5.58, -3.6],
    [6.5, -4.48],
    [6.5, -7.42],
    [5.68, -8.3],
    [4.7, -8.3],
  ]
  // The floor runs in under the walls and the step, so that no day shows along its edge.
  const paved: P[] = [
    [4.6, -3.54],
    [5.62, -3.54],
    [6.56, -4.45],
    [6.56, -7.45],
    [5.72, -8.36],
    [4.6, -8.36],
  ]
  const [mid, half] = [-5.95, 2.35]
  const arch = curve(half, 5.7, 7.85)
  const step = sanctuary.level
  for (const s of [-1, 1]) {
    // The arch in the long wall, and its reveal.
    const from: P = [side * s, s < 0 ? chapel.near - 0.3 : chapel.far + 0.3]
    const to: P = [side * s, s < 0 ? chapel.far + 0.3 : chapel.near - 0.3]
    facing(f, from, to, (w) => {
      const c = w / 2
      const line = arch.map(([x, y]): P => [x, y])
      // The vault's middle lies 10 cm further back than the arch's. The wall ends just behind it.
      const off = s < 0 ? 0.1 : -0.1
      const top = (x: number) =>
        vault.spring +
        0.015 +
        (vault.crown - vault.spring) * Math.sqrt(Math.max(0, 1 - ((x - off) / 3.41) ** 2))
      f.use('stucco', cream, shade * 0.94)
      for (const k of [1, -1]) {
        const head = Array.from({ length: 13 }, (_, i): P => [(half * i) / 12, top((k * half * i) / 12)])
        const side = [...head, ...[...line].reverse()].map(([x, y]): P => [c + k * x, y])
        plate(f, side, 0, 0)
      }
      f.use('stucco', cream, shade * 0.85)
      f.at(c, 0, 0, 0, () => soffit(f, line, 0, -0.34))
      for (const k of [-1, 1]) {
        const x = c + k * half
        const q: XYZ[] = [
          [x, floor, 0],
          [x, floor, -0.34],
          [x, 5.7, -0.34],
          [x, 5.7, 0],
        ]
        if (k < 0) f.quad(q[0], q[1], q[2], q[3])
        else f.quad(q[3], q[2], q[1], q[0])
      }
      // The rest of the wall between the arch and the ends of the vault.
      for (const k of [-1, 1]) {
        const start = Math.asin((half - k * off) / 3.41)
        const pts = Array.from({ length: 12 }, (_, i): P => {
          const x = off + k * 3.41 * Math.sin(start + ((Math.PI / 2 - start) * i) / 11)
          return [c + x, top(x)]
        })
        f.use('stucco', cream, shade * 0.94)
        plate(f, [[c + k * half, vault.spring], ...pts], 0, 0)
      }
    })
    // Step, walls with their lights, and a ceiling that falls towards them.
    f.use('stone', 0xc0b6a4, shade * 0.92)
    flat(f, s < 0 ? paved.map(([x, z]): P => [-x, z]).reverse() : paved, step - 0.001)
    f.box(s * 4.53, floor, mid, 0.34, step - floor, 2 * half, 0.012)
    for (let i = 1; i < room.length; i++) {
      const [p, q] = [room[i - 1], room[i]]
      const [P0, P1] = [bay[i - 1], bay[i]]
      const [a, b]: [P, P] =
        s < 0
          ? [
              [-p[0], p[1]],
              [-q[0], q[1]],
            ]
          : [q, p]
      const wide = Math.hypot(P1[0] - P0[0], P1[1] - P0[1])
      facing(f, a, b, (w) => {
        // The lights were set out on the outer face. Carry them through to this one.
        const dir: P = [(P1[0] - P0[0]) / wide, (P1[1] - P0[1]) / wide]
        const off = (p[0] - P0[0]) * dir[0] + (p[1] - P0[1]) * dir[1]
        const holes = bayLights(i, wide, s).map(([l, r]) => {
          const [L, R] = [l - off, r - off].map((t) => (s < 0 ? t : w - t))
          // This face is shorter, and a hole that touches its end wouldn't be cut.
          const [m, n] = [Math.max(0.02, Math.min(L, R)), Math.min(w - 0.02, Math.max(L, R))]
          return [
            [m, chapel.sill],
            [n, chapel.sill],
            [n, chapel.head],
            [m, chapel.head],
          ] as P[]
        })
        cut(
          f,
          [0, step - 0.03, w, chapel.eaves - 0.25],
          holes,
          0.12,
          (x, y) => shade * (0.86 + 0.02 * y) * worn(71 + i + s)(x, y),
          i === 1 || i === 5 ? cream : 0xcdbd9f,
          0xd6cfc1,
        )
        for (const h of holes) light(f, h, -0.115)
        // A band of steps in two tones runs under the lights (chapel of the Artisans de l'Autel).
        if (s > 0) zigzag(f, w)
      })
    }
    const eaves: XYZ[] = room.map(([x, z]) => [s * x, chapel.eaves - 0.25, z])
    const crown: XYZ[] = [
      [s * 4.7, chapel.eaves + 0.45, -5.0],
      [s * 4.7, chapel.eaves + 0.45, -6.9],
    ]
    f.use('stucco', cream, shade * 0.86)
    const both = (a: XYZ, b: XYZ, c: XYZ) => {
      f.tri(a, b, c)
      f.tri(c, b, a)
    }
    both(eaves[0], eaves[1], crown[0])
    both(eaves[1], eaves[2], crown[0])
    both(eaves[2], eaves[3], crown[0])
    both(crown[0], eaves[3], crown[1])
    both(eaves[3], eaves[4], crown[1])
    both(eaves[4], eaves[5], crown[1])
    f.use('stucco', cream, shade * 0.7)
    for (const [i, c] of [
      [1, 0],
      [2, 0],
      [3, 1],
      [4, 1],
    ] as const) {
      const [a, b] = [eaves[i], crown[c]]
      f.tube(
        [
          [a[0], a[1] - 0.02, a[2]],
          [b[0], b[1] - 0.02, b[2]],
        ],
        0.045,
        8,
      )
    }
    // The back of the arch wall over the chapel's own ceiling line.
    facing(
      f,
      s < 0 ? [-4.7, chapel.far + 0.3] : [4.7, chapel.near - 0.3],
      s < 0 ? [-4.7, chapel.near - 0.3] : [4.7, chapel.far + 0.3],
      (w) => {
        const line = arch.map(([x, y]): P => [w / 2 + x, y])
        const back = (k: number): P[] => {
          const l = k > 0 ? line : line.map(([x, y]): P => [w - x, y])
          return [
            [w / 2, chapel.eaves + 0.5],
            [w / 2 + k * half, chapel.eaves + 0.5],
            ...[...l].reverse(),
          ]
        }
        f.use('stucco', cream, shade * 0.8)
        plate(f, back(1), 0, 0)
        plate(f, back(-1), 0, 0)
      },
    )
  }
}
// White glass that the day shines through, with dark leads. The designs are not legible on any plate, so
// only the pale tone and a few lines in the manner of the choir's lights are drawn.
const pale = [0xf0f2ea, 0xf3eedb, 0xe8eef0, 0xf2e9dd]
function light(f: Form, hole: readonly P[], z: number) {
  const xs = hole.map((p) => p[0]),
    ys = hole.map((p) => p[1])
  const [l, r, b, t] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  // Panes of slightly different white between bars.
  const rows = 6
  for (let i = 0; i < rows; i++) {
    f.use('milk', pale[Math.floor(f.random() * pale.length)], f.vary(0.08))
    plate(
      f,
      [
        [l, b + ((t - b) * i) / rows],
        [r, b + ((t - b) * i) / rows],
        [r, b + ((t - b) * (i + 1)) / rows],
        [l, b + ((t - b) * (i + 1)) / rows],
      ],
      z,
      0,
    )
  }
  f.use('metal', 0x2b2a27)
  for (let i = 1; i < rows; i++)
    f.box((l + r) / 2, b + ((t - b) * i) / rows - 0.006, z + 0.008, r - l, 0.012, 0.014, 0.002)
  for (let k = 0; k < 5; k++) {
    const y = b + ((k + f.random()) * (t - b)) / 5
    const p = (u: number, v: number): XYZ => [
      l + (r - l) * u,
      Math.min(t, Math.max(b, y + v)),
      z + 0.006,
    ]
    const lean = (f.random() - 0.5) * 0.9
    f.tube([p(0, 0), p(0.3, lean * 0.4 + 0.05), p(0.62, lean * 0.5 - 0.06), p(1, lean * 0.8)], 0.0055, 4)
    if (k % 2)
      f.tube([p(0.3 + 0.3 * f.random(), 0), p(0.5, 0.2), p(0.35 + 0.4 * f.random(), 0.42)], 0.0055, 4)
  }
}
function zigzag(f: Form, w: number) {
  const [y, h, z] = [3.72, 0.13, 0.004]
  f.use('stucco', 0x8d5b45, shade * 0.9)
  f.quad([0, y - 0.09, z], [w, y - 0.09, z], [w, y - 0.05, z], [0, y - 0.05, z])
  f.quad([0, y + 1.02, z], [w, y + 1.02, z], [w, y + 1.06, z], [0, y + 1.06, z])
  const n = Math.max(1, Math.round(w / 0.36))
  const p = w / n
  for (let r = 0; r < 6; r++) {
    f.use('stucco', r % 2 ? 0x8d5b45 : 0xd8c9a8, shade * 0.9)
    for (let i = 0; i < n; i++) {
      const [a, b, m] = [i * p, (i + 1) * p, (i + 0.5) * p]
      const at = y + r * h
      f.quad([a, at, z], [m, at + 0.17, z], [m, at + 0.17 + h, z], [a, at + h, z])
      f.quad([m, at + 0.17, z], [b, at, z], [b, at + h, z], [m, at + 0.17 + h, z])
    }
  }
}

// The choir behind the arch: dado of dark panels and the reveals of its lights. The
// painted walls above are pictures.
function sanctuaryWalls(f: Form) {
  const { arch, back, dado } = inner
  const { level } = sanctuary
  for (const s of [-1, 1]) {
    const [a, b]: [P, P] =
      s < 0
        ? [
            [-arch, -10.9],
            [-arch, back],
          ]
        : [
            [arch, back],
            [arch, -10.9],
          ]
    facing(f, a, b, (w) => boards(f, w, level, dado))
    // The reveals of the lights.
    for (const z of lights.at) {
      const [l, r] = [z - lights.wide / 2, z + lights.wide / 2]
      const [x, X] = [s * arch, s * 2.52]
      f.use('stucco', 0xb9ad98, shade)
      const { bottom: b, top: t } = lights
      const loop: P[] = [
        [l, b],
        [r, b],
        [r, t],
        [l, t],
      ]
      loop.forEach((p, i) => {
        const q = loop[(i + 1) % 4]
        const c: XYZ[] = [
          [x, p[1], p[0]],
          [x, q[1], q[0]],
          [X, q[1], q[0]],
          [X, p[1], p[0]],
        ]
        f.quad(c[0], c[1], c[2], c[3])
        f.quad(c[3], c[2], c[1], c[0])
      })
      f.at(X, 0, z, s < 0 ? -90 : 90, () =>
        light(
          f,
          [
            [-lights.wide / 2, b],
            [lights.wide / 2, b],
            [lights.wide / 2, t],
            [-lights.wide / 2, t],
          ],
          0,
        ),
      )
    }
  }
  facing(f, [-arch, back], [arch, back], (w) => boards(f, w, level, table.wall))
}
function boards(f: Form, w: number, b: number, t: number) {
  const n = Math.max(1, Math.round(w / 0.24))
  for (let i = 0; i < n; i++) {
    f.use('wood', 0x6b5a48, shade * 0.86 * f.vary(0.05))
    f.box(((i + 0.5) * w) / n, b, 0.006, w / n - 0.004, t - b, 0.018, 0.003)
  }
  f.use('wood', 0x54463a, shade * 0.9)
  f.box(w / 2, t - 0.05, 0.03, w, 0.06, 0.06, 0.008)
}
// The way in: a deep frame, and two oak leaves folded back into the nave. The hinges
// follow a photograph of the closed door in the ministry's library.
function doorway(f: Form) {
  const { door, back } = porch
  const z = -1.54
  f.use('plaster', 0xb5ab9b, shade)
  for (const s of [-1, 1]) {
    const q: XYZ[] = [
      [s * door, floor, back - 0.075],
      [s * door, floor, z],
      [s * door, 2.55, z],
      [s * door, 2.55, back - 0.075],
    ]
    if (s < 0) f.quad(q[0], q[1], q[2], q[3])
    else f.quad(q[3], q[2], q[1], q[0])
  }
  f.quad([-door, 2.55, z], [door, 2.55, z], [door, 2.55, back], [-door, 2.55, back])
  for (const s of [-1, 1])
    f.at(s * (door + 0.03), 0, z - 0.02, s < 0 ? -90 : 90, () => {
      // The outer face of the leaf looks at the way in. Its hinged edge is by the wall.
      const far = s < 0 ? 1 : -1
      const wide = 0.88
      for (let i = 0; i < 5; i++) {
        f.use('wood', 0x5e4932, shade * f.vary(0.05))
        f.box((far * (i + 0.5) * wide) / 5, floor + 0.01, 0, wide / 5 - 0.003, 2.5, 0.05, 0.004)
      }
      f.use('metal', 0x2a2723)
      for (const y of [0.42, 2.12]) {
        const strap: XYZ[] = [
          [0.01 * far, y, 0.03],
          [0.36 * far, y, 0.031],
          [0.62 * far, y, 0.031],
        ]
        f.bar(strap[0], strap[2], 0.05, 0.008)
        // Each strap ends in curls and carries smaller ones along its length.
        for (const [x, r] of [
          [0.22, 0.06],
          [0.42, 0.055],
          [0.62, 0.05],
        ] as const)
          for (const k of [-1, 1])
            f.tube(
              Array.from({ length: 11 }, (_, i): XYZ => {
                const a = (i / 10) * 4.4
                const q = r * (1 - 0.055 * i)
                return [far * (x + q * Math.sin(a)), y + k * (0.018 + r - q * Math.cos(a)), 0.032]
              }),
              0.009,
              5,
            )
      }
      f.box(0.78 * far, 1.02, 0.03, 0.05, 0.22, 0.01, 0.003)
      f.tube(
        [
          [0.78 * far, 1.2, 0.035],
          [0.78 * far, 1.19, 0.08],
          [0.78 * far, 1.06, 0.08],
          [0.78 * far, 1.05, 0.035],
        ],
        0.009,
        6,
      )
    })
}
