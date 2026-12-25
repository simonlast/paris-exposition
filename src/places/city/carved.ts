import { Shape } from 'three'
import { Finish, Mass } from './mass.ts'
import { pale, stone } from './palaisWalls.ts'

// Carved parts of the Grand Palais, read from the plates of Armand Guérinet,
// "Les palais des beaux-arts" (about 1900). Plate numbers are printed ones.
// Each part is shaped once and stamped wherever it repeats.

// Joints are drawn from the metric coordinates of a face. Here is none.
const plain = 0.26
const deep = 0x75736a,
  groove = 0x8f8b82
const parts = new Map<string, Mass>()
export function stamp(m: Mass, key: string, make: (m: Mass) => void) {
  let part = parts.get(key)
  if (!part) {
    part = new Mass()
    part.fine = new Mass()
    make(part)
    parts.set(key, part)
  }
  m.stamp(part)
}

// A small rounded boss: an egg, a berry or a petal. Half sunk in the wall.
export function boss(
  m: Mass,
  x: number,
  y: number,
  z: number,
  wide: number,
  high: number,
  out: number,
  color = pale,
  lean = 0,
) {
  m = m.carving
  const around = Math.max(wide, high) > 0.35 ? 10 : 7,
    rings = Math.max(wide, high) > 0.35 ? 4 : 3
  const c = Math.cos(lean),
    s = Math.sin(lean)
  const rows = Array.from({ length: rings }, (_, i) => {
    const t = (i / rings) * (Math.PI / 2),
      r = Math.cos(t)
    return Array.from({ length: around }, (_, k) => {
      const a = (k / around) * 2 * Math.PI
      const u = Math.cos(a) * r,
        v = Math.sin(a) * r,
        w = Math.sin(t)
      const px = (u * wide) / 2,
        py = (v * high) / 2
      const nx = u / wide,
        ny = v / high
      return m.vertex(
        x + px * c - py * s,
        y + px * s + py * c,
        z + w * out,
        nx * c - ny * s,
        nx * s + ny * c,
        w / (2 * out),
        plain,
        plain,
        color,
        Finish.stone,
      )
    })
  })
  const tip = m.vertex(x, y, z + out, 0, 0, 1, plain, plain, color, Finish.stone)
  for (let i = 1; i < rings; i++)
    for (let k = 0; k < around; k++) {
      const n = (k + 1) % around
      m.face(rows[i - 1][k], rows[i - 1][n], rows[i][n], rows[i][k])
    }
  for (let k = 0; k < around; k++) m.triangle(rows[rings - 1][k], rows[rings - 1][(k + 1) % around], tip)
}

// One hanging leaf: narrow at its root, broad above the middle, pointed, with a ridge down its back,
// a hollow on either side of it and edges that go down into the ground. `lean` swings it about the root.
function leaf(
  m: Mass,
  x: number,
  y: number,
  z: number,
  wide: number,
  long: number,
  out: number,
  lean = 0,
  fine = false,
) {
  m = m.carving
  const c = Math.cos(lean),
    s = Math.sin(lean)
  // A fine leaf is hollow between a narrow midrib and a rolled edge, with side ribs in the hollow.
  const blade = (t: number, a: number) => {
    const hollow = Math.sin(Math.PI * Math.min(1, a / 0.86))
    const side = 0.09 * hollow * Math.cos((t * 4 - 1.1 * a) * 2 * Math.PI) * Math.sin(Math.PI * t)
    const edge = a < 0.8 ? 1 : 1 - ((a - 0.8) / 0.2) ** 2 * 1.15
    return (0.5 + 0.5 * Math.exp(-((a / 0.1) ** 2)) + 0.32 * a ** 2 - 0.2 * hollow + side) * edge
  }
  const at = (t: number, v: number): [number, number, number] => {
    const wave = fine ? 1 + 0.08 * Math.cos((t * 4 - 1.1) * 2 * Math.PI) * Math.sin(Math.PI * t) : 1
    const full = fine
      ? 1.1 * Math.sin(Math.PI * Math.min(1, t ** 0.62)) ** 0.95
      : 1.02 * Math.sin(Math.PI * t ** 0.7) ** 0.8
    const half = (wide / 2) * (0.2 * (1 - t) + full) * wave
    const rise = 0.35 + 0.65 * Math.sin(Math.PI * (0.1 + 0.68 * t)) + 0.2 * t ** 5
    const a = Math.abs(v)
    const section = fine
      ? blade(t, a)
      : 0.95 * (1 - a) ** 1.7 + 0.42 * Math.sin(Math.PI * a) ** 1.3 - 0.12 * a ** 3
    const [u, w] = [v * half, -t * long]
    return [x + u * c - w * s, y + u * s + w * c, z + out * rise * section]
  }
  const n = fine ? 18 : 7
  const near = fine ? 0.05 : 0.12
  const side = fine ? [0, 0.08, 0.2, 0.45, 0.72, 0.88, 1] : [0, 0.45, 1]
  const across = [...side.map((v) => [-v, -1]).reverse(), ...side.map((v) => [v, 1])]
  const rows = Array.from({ length: n + 1 }, (_, i) =>
    // The ridge belongs to both halves, each with a slope of its own, so it stays sharp.
    across.map(([v, half]) => {
      const t = i / n
      const mid = Math.min(0.94, Math.max(0.05, t))
      const [from, to] =
        half < 0
          ? [Math.max(-1, v - near), Math.min(0, v + near)]
          : [Math.max(0, v - near), Math.min(1, v + near)]
      const [l, r] = [at(mid, from), at(mid, to)]
      const [a, b] = [at(Math.max(0, t - 0.03), v), at(Math.min(1, t + 0.03), v)]
      const [e, f] = [r.map((q, k) => q - l[k]), a.map((q, k) => q - b[k])]
      return m.vertex(
        ...at(t, v),
        e[1] * f[2] - e[2] * f[1],
        e[2] * f[0] - e[0] * f[2],
        e[0] * f[1] - e[1] * f[0],
        plain,
        plain,
        pale,
        Finish.stone,
      )
    }),
  )
  for (let i = 1; i < rows.length; i++)
    for (let k = 1; k < across.length; k++)
      if (k !== side.length) m.face(rows[i][k - 1], rows[i][k], rows[i - 1][k], rows[i - 1][k - 1])
}
// A chain of husks hung from a ring, the ornament that runs all over the front
// (plates 70 and 83). Each husk opens into three leaves over the next.
export function husks(
  m: Mass,
  x: number,
  y: number,
  z: number,
  length: number,
  wide = 0.3,
  fine = false,
) {
  const count = Math.max(2, Math.round(length / (wide * 0.95))),
    step = length / count
  for (let i = 0; i < count; i++) {
    const top = y - i * step,
      w = wide * (1 - 0.32 * (i / count))
    // The leaves lie over the head of the husk below, so the chain has no gaps.
    for (const s of [-1, 1])
      leaf(
        m,
        x + s * w * 0.08,
        top - step * 0.1,
        z - w * 0.02,
        w * 0.5,
        step * 1.12,
        w * 0.24,
        s * 0.34,
        fine,
      )
    leaf(m, x, top - step * 0.12, z + w * 0.1, w * 0.56, step * 1.3, w * 0.3, 0, fine)
    // The hollow of a fine leaf would let the knob below it through.
    if (!fine || i === 0) boss(m, x, top - step * 0.1, z, w * 0.34, step * 0.22, w * 0.42)
  }
  boss(m, x, y - length - wide * 0.18, z, wide * 0.2, wide * 0.26, wide * 0.2)
}

// Leaves laid along a level band, all pointing outward from the middle.
export function laurel(m: Mass, x: number, y: number, z: number, wide: number, high: number) {
  const step = high * 0.62,
    count = Math.round(wide / step)
  for (let i = 0; i < count; i++) {
    const u = ((i + 0.5) / count - 0.5) * wide,
      s = u < 0 ? -1 : 1
    for (const v of [-0.28, 0.06, 0.34])
      boss(
        m,
        x + u + s * step * 0.2 * Math.cos(v * 9),
        y + high * (0.5 + v * 0.95),
        z,
        step * 1.35,
        high * 0.34,
        high * 0.24,
        pale,
        s * v * 1.3,
      )
  }
}

// One face of a scroll: a band that winds inward over a sunk ground.
export function scroll(m: Mass, r: number, thick: number) {
  const back = new Shape()
  back.absarc(0, 0, r * 0.97, 0, 2 * Math.PI, false)
  m.slab(back, 0, thick, stone, Finish.stone, 24)
  const turns = 2.6,
    n = 44
  const out = (t: number) => r * Math.exp(-1.72 * t)
  const at = (t: number, k: number): [number, number] => {
    const a = Math.PI * 0.5 - t * turns * 2 * Math.PI,
      q = out(t) * k
    return [q * Math.cos(a), q * Math.sin(a)]
  }
  for (const side of [-1, 1]) {
    const face = (thick / 2 + r * 0.075) * side,
      ground = (thick / 2 - 0.004) * side
    const rows = Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n,
        a = Math.PI * 0.5 - t * turns * 2 * Math.PI
      const put = (k: number, z: number, tilt: number) => {
        const [x, y] = at(t, k)
        return m.vertex(
          x,
          y,
          z,
          Math.cos(a) * tilt,
          Math.sin(a) * tilt,
          side * (1 - Math.abs(tilt) * 0.5),
          plain,
          plain,
          pale,
          Finish.stone,
        )
      }
      return [
        put(1, ground, 0.9),
        put(0.97, face, 0.25),
        put(0.74, face - side * r * 0.02, -0.25),
        put(0.7, ground, -0.9),
      ]
    })
    for (let i = 1; i <= n; i++)
      for (let k = 1; k < 4; k++) {
        const f = [rows[i - 1][k - 1], rows[i - 1][k], rows[i][k], rows[i][k - 1]] as const
        if (side < 0) m.face(f[3], f[2], f[1], f[0])
        else m.face(...f)
      }
  }
  m.at(0, 0, thick / 2, 0, () => boss(m, 0, 0, 0, r * 0.3, r * 0.3, r * 0.17))
  m.at(0, 0, -thick / 2, 180, () => boss(m, 0, 0, 0, r * 0.3, r * 0.3, r * 0.17))
}

// One side of the capital of plate 69, for a shaft of radius one: two scrolls
// joined by a channel, eggs between them, a chain of husks inside each scroll,
// and a flower on the slab above. The wall or the bell stands at `z`.
export const capitalRise = 1.62
export function capitalSide(m: Mass, z: number, turn: number, close = true) {
  for (const s of [-1, 1]) {
    m.at(s * 1.06, 0.8, z + 0.1, s < 0 ? 180 + turn : -turn, () => {
      if (close) scroll(m, 0.56, 0.15)
      else disc(m, 0.56, 0.2)
    })
    if (!close) continue
    husks(m, s * 0.72, 0.44, z + 0.02, 0.8, 0.36)
    for (const [y, a] of [
      [0.78, 0.9],
      [0.98, 1.25],
    ])
      boss(m, s * 0.52, y, z + 0.06, 0.13, 0.42, 0.12, pale, s * a)
  }
  m.box(0, 1.2, z, 1.9, 0.17, 0.3, pale)
  m.box(0, 1.14, z + 0.05, 1.5, 0.05, 0.3, pale)
  if (!close) return
  for (const x of [-0.42, -0.14, 0.14, 0.42]) {
    boss(m, x, 0.86, z - 0.02 - x * x * 0.3, 0.2, 0.4, 0.17)
    boss(m, x + 0.14, 0.88, z - 0.02 - x * x * 0.3, 0.05, 0.36, 0.13)
  }
  m.box(0, 0.6, z - 0.1, 1.05, 0.07, 0.24, pale)
  // The flower stands on a tuft of leaves.
  for (const [x, y, w, h, a] of [
    [0, 1.16, 0.2, 0.36, 0],
    [-0.15, 1.2, 0.15, 0.34, 0.7],
    [0.15, 1.2, 0.15, 0.34, -0.7],
  ])
    boss(m, x, y, z + 0.16, w, h, 0.14, pale, a)
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * 2 * Math.PI
    boss(
      m,
      0.15 * Math.cos(a),
      1.5 + 0.15 * Math.sin(a),
      z + 0.24,
      0.19,
      0.25,
      0.12,
      pale,
      a - Math.PI / 2,
    )
  }
  boss(m, 0, 1.5, z + 0.3, 0.13, 0.13, 0.1, deep)
}
function disc(m: Mass, r: number, thick: number) {
  const round = new Shape()
  round.absarc(0, 0, r, 0, 2 * Math.PI, false)
  m.slab(round, 0, thick, pale, Finish.stone, 7)
}
function capital(m: Mass, close: boolean) {
  m.turned(
    0,
    0,
    [
      [0.94, -0.02],
      [0.94, 0.5],
      [1.0, 0.56],
      [1.0, 1.36],
    ],
    close ? 24 : 12,
    pale,
  )
  for (let i = 0; i < 4; i++)
    m.at(0, 0, 0, i * 90, () => {
      // The slab on top is hollowed on each side and cut off at the corners.
      const edge = new Shape()
      const reach = 1.5,
        cut = 0.14,
        sink = 0.3
      edge.moveTo(0, 0)
      edge.lineTo(-reach, reach - cut)
      edge.lineTo(-reach + cut, reach)
      for (let k = 1; k < 10; k++) {
        const x = (k / 5 - 1) * (reach - cut)
        edge.lineTo(x, reach - sink * (1 - (x / (reach - cut)) ** 2))
      }
      edge.lineTo(reach - cut, reach)
      edge.lineTo(reach, reach - cut)
      edge.closePath()
      m.level(edge, 1.36, 0.08, pale, 0.9)
      m.level(edge, 1.44, 0.07, pale, 0.96)
      m.level(edge, 1.51, 0.11, pale, 1.02)
      capitalSide(m, 1.0, 16, close)
    })
}

// The shaft of the main order: a third of the height up, two rows of leaves
// close the lower part, whose grooves are filled; above it they are open. At
// the foot the grooves are cut free for the height of a hand rail.
// `banded` leaves that ornament off, as on the Palais d'Antin.
export function giant(
  m: Mass,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  close = true,
  banded = true,
) {
  const flutes = 24
  m.turned(
    x,
    z,
    [
      [r * 1.42, y],
      [r * 1.42, y + r * 0.16],
      [r * 1.46, y + r * 0.3],
      [r * 1.4, y + r * 0.44],
      [r * 1.24, y + r * 0.5],
      [r * 1.2, y + r * 0.6],
      [r * 1.28, y + r * 0.68],
      [r * 1.28, y + r * 0.82],
      [r * 1.1, y + r * 0.92],
      [r * 1.02, y + r * 1.05],
    ],
    close ? 28 : 12,
    pale,
  )
  m.quad(
    [x - r * 1.44, y + 0.005, z + r * 1.44],
    [x + r * 1.44, y + 0.005, z + r * 1.44],
    [x + r * 1.44, y + 0.005, z - r * 1.44],
    [x - r * 1.44, y + 0.005, z - r * 1.44],
    pale,
  )
  const foot = y + r * 1.05,
    neck = y + h - r * capitalRise,
    tall = neck - foot,
    third = 0.3 * tall
  // Height above the foot and the depth of the groove there.
  const cuts: [number, number][] = [
    [0, 0],
    [r * 0.18, 0],
    [r * 0.24, 1],
    ...((banded
      ? [
          [r * 1.12, 1],
          [r * 1.18, 0.22],
          [third, 0.22],
          [third + r * 0.1, 0.05],
          [third + r * 1.7, 0.05],
          [third + r * 1.8, 1],
        ]
      : [[third, 1]]) as [number, number][]),
    [tall * 0.65, 1],
    [tall - r * 0.34, 1],
    [tall - r * 0.24, 0],
    [tall, 0],
  ]
  const around = flutes * 4
  const rows = cuts.map(([up, cut]) => {
    const t = up / tall,
      wide = r * (1 - 0.15 * t ** 1.7)
    return Array.from({ length: around }, (_, i) => {
      const angle = (Math.floor(i / 4) + [0, 0.24, 0.62, 1][i % 4]) * ((2 * Math.PI) / flutes)
      const sunk = i % 4 === 2 ? 1 - 0.11 * cut : 1
      const turn = angle + [0, 0.85, 0, -0.85][i % 4] * cut
      return m.vertex(
        x + wide * sunk * Math.sin(angle),
        foot + up,
        z + wide * sunk * Math.cos(angle),
        Math.sin(turn),
        0,
        Math.cos(turn),
        plain,
        plain,
        i % 4 === 2 && cut > 0.5 ? groove : stone,
        Finish.stone,
      )
    })
  })
  for (let k = 1; k < rows.length; k++)
    for (let i = 0; i < around; i++) {
      const j = (i + 1) % around
      m.face(rows[k - 1][i], rows[k - 1][j], rows[k][j], rows[k][i])
    }
  // Leaves of the band, and tongues of leaf at the head of each groove.
  if (close && banded)
    for (let i = 0; i < flutes; i++)
      m.at(x, 0, z, -(i + 0.6) * (360 / flutes), () => {
        const wide = r * (1 - 0.15 * 0.32 ** 1.7)
        for (const [up, w] of [
          [third + r * 0.42, 0.2],
          [third + r * 0.86, 0.17],
          [third + r * 1.3, 0.2],
        ]) {
          boss(m, 0, foot + up, wide - 0.008, r * w, r * 0.5, r * 0.06)
          boss(m, r * 0.07, foot + up - r * 0.16, wide - 0.012, r * 0.09, r * 0.3, r * 0.05, pale, 0.5)
          boss(m, -r * 0.07, foot + up - r * 0.16, wide - 0.012, r * 0.09, r * 0.3, r * 0.05, pale, -0.5)
        }
        for (const up of [0.62, 1]) boss(m, 0, neck - r * up, r * 0.835, r * 0.12, r * 0.34, r * 0.05)
      })
  m.at(x, neck, z, 0, () => capital(m, close), r * 0.86)
}

// A turned baluster row between two points of the x axis.
export function balusters(m: Mass, x: number, y: number, z: number, wide: number, high: number) {
  const count = Math.max(2, Math.round(wide / (high * 0.36)))
  for (let i = 0; i < count; i++)
    m.turned(
      x + ((i + 0.5) / count - 0.5) * wide,
      z,
      (
        [
          [0.11, 0],
          [0.11, 0.08],
          [0.06, 0.12],
          [0.115, 0.3],
          [0.1, 0.42],
          [0.05, 0.62],
          [0.05, 0.8],
          [0.1, 0.86],
          [0.1, 1],
        ] as const
      ).map(([r, t]): [number, number] => [r * high, y + t * high]),
      8,
      pale,
    )
}

// A mask: brow, nose, cheeks, mouth and beard under a crown of leaves. Lions
// and old men look alike at this size (plates 61 to 64, 84).
function mask(m: Mass) {
  boss(m, 0, 0, 0, 0.86, 1.1, 0.34)
  boss(m, 0, 0.18, 0.2, 0.7, 0.24, 0.2)
  boss(m, 0, -0.03, 0.26, 0.17, 0.42, 0.24)
  for (const s of [-1, 1]) {
    boss(m, s * 0.18, 0.09, 0.27, 0.2, 0.1, 0.05, deep)
    boss(m, s * 0.2, -0.12, 0.22, 0.26, 0.26, 0.15)
    boss(m, s * 0.13, -0.24, 0.26, 0.26, 0.12, 0.13, pale, s * -0.35)
    for (const [x, y, a] of [
      [0.42, 0.34, 0.9],
      [0.52, 0.08, 1.4],
      [0.48, -0.2, 1.9],
      [0.36, -0.46, 2.5],
      [0.2, 0.52, 0.45],
    ])
      boss(m, s * x, y, 0.06, 0.24, 0.42, 0.2, pale, -s * a)
  }
  boss(m, 0, -0.32, 0.24, 0.24, 0.09, 0.05, deep)
  boss(m, 0, -0.5, 0.16, 0.38, 0.4, 0.18)
  boss(m, 0, 0.56, 0.08, 0.26, 0.42, 0.22)
}
export const face = (m: Mass, x: number, y: number, z: number, size: number) =>
  m.at(x, y, z, 0, () => stamp(m, 'mask', mask), size)

// An oval shield with a rolled rim, hung under a mask between two garlands.
export function shield(
  m: Mass,
  x: number,
  y: number,
  z: number,
  wide: number,
  high: number,
  beaded = false,
) {
  const n = 40
  const profile: [number, number][] = [
    [1.16, 0],
    [1.16, 0.12],
    [1.08, 0.2],
    [1, 0.14],
    [0.94, 0.1],
    [0.6, 0.17],
    [0.001, 0.2],
  ]
  const w = wide / 2,
    h = high / 2,
    d = wide * 0.9
  const rows = profile.map(([k, out], j) => {
    const [a, b] = [profile[Math.max(0, j - 1)], profile[Math.min(profile.length - 1, j + 1)]]
    const nr = (b[1] - a[1]) * d,
      nz = (a[0] - b[0]) * w
    return Array.from({ length: n }, (_, i) => {
      const t = (i / n) * 2 * Math.PI,
        c = Math.cos(t),
        s = Math.sin(t)
      const px = x + c * w * k,
        py = y + s * h * k
      return m.vertex(px, py, z + out * d, c * nr, s * nr, nz + 1e-5, plain, plain, pale, Finish.stone)
    })
  })
  for (let j = 1; j < rows.length; j++)
    for (let i = 0; i < n; i++) {
      const k = (i + 1) % n
      m.face(rows[j - 1][i], rows[j - 1][k], rows[j][k], rows[j][i])
    }
  if (beaded)
    for (let i = 0; i < 52; i++) {
      const t = (i / 52) * 2 * Math.PI
      boss(
        m,
        x + Math.cos(t) * w * 0.98,
        y + Math.sin(t) * h * 0.98,
        z + 0.11 * d,
        w * 0.1,
        w * 0.1,
        w * 0.06,
      )
    }
}

// Rows of small ornament under a cornice: eggs, or the teeth between them.
export function eggs(m: Mass, x: number, y: number, z: number, wide: number, high: number) {
  const count = Math.max(1, Math.round(wide / (high * 0.95)))
  for (let i = 0; i < count; i++)
    boss(m, x + ((i + 0.5) / count - 0.5) * wide, y + high / 2, z, high * 0.66, high * 0.95, high * 0.3)
}
