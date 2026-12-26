import { Shape } from 'three'
import { boss, stamp } from './carved.ts'
import { Finish, type Mass } from './mass.ts'

// The gate of the Hôtel des Invalides: two lodges, an iron arch and the bridge
// over the moat. All of it still stands. Positions and heights are from IGN's
// laser survey, the carving from photographs of today, checked against 101069
// of 1925, which looks down on it from the roof of the palace.
// Metres from the middle of the arch at the level of the drive, z to the river.
const stone = 0xa1998a,
  pale = 0xb2aa9a,
  carved = 0x7f7767,
  cap = 0xbbb4a4,
  iron = 0x1d2125,
  lit = 0x4d483a,
  bronze = 0x3a3f38
const plain = 0.26

type Point = [number, number]

// A closed outline that swells towards the middle, for shields and faces.
function swell(
  m: Mass,
  line: Point[],
  x: number,
  y: number,
  z: number,
  out: number,
  color: number,
  rim = true,
) {
  m = m.carving
  const profile = rim
    ? [
        [1, 0],
        [1, 0.7],
        [0.94, 1],
        [0.86, 0.95],
        [0.82, 0.5],
        [0.5, 0.75],
        [0.001, 0.85],
      ]
    : [
        [1, 0],
        [0.92, 0.45],
        [0.7, 0.8],
        [0.35, 0.97],
        [0.001, 1],
      ]
  const rows = profile.map(([k, h], j) => {
    const [p, q] = [profile[Math.max(0, j - 1)], profile[Math.min(profile.length - 1, j + 1)]]
    const rise = (q[1] - p[1]) * out,
      run = (p[0] - q[0]) * 0.5
    return line.map(([u, v]) => {
      const r = Math.hypot(u, v) || 1
      return m.vertex(
        x + u * k,
        y + v * k,
        z + h * out,
        (u / r) * rise,
        (v / r) * rise,
        run + 1e-5,
        plain,
        plain,
        color,
        Finish.stone,
      )
    })
  })
  for (let j = 1; j < rows.length; j++)
    for (let i = 0; i < line.length; i++) {
      const k = (i + 1) % line.length
      m.face(rows[j - 1][i], rows[j - 1][k], rows[j][k], rows[j][i])
    }
}
const oval = (w: number, h: number, n = 28): Point[] =>
  Array.from({ length: n }, (_, i) => {
    const t = (i / n) * 2 * Math.PI
    return [Math.cos(t) * w, Math.sin(t) * h]
  })
// Broad at the shoulders, drawn in to a point at the foot.
const escutcheon = (w: number, h: number): Point[] =>
  oval(w, h, 32).map(([u, v]) => [u * (v < 0 ? 1 - 0.42 * (v / h) ** 2 : 1 + 0.12 * (v / h) ** 2), v])

function lily(m: Mass, x: number, y: number, z: number, size: number, color: number) {
  const s = size
  boss(m, x, y + 0.12 * s, z, 0.26 * s, 0.82 * s, 0.16 * s, color)
  for (const k of [-1, 1]) {
    boss(m, x + k * 0.26 * s, y + 0.12 * s, z, 0.2 * s, 0.6 * s, 0.14 * s, color, -k * 0.5)
    boss(m, x + k * 0.4 * s, y + 0.18 * s, z, 0.22 * s, 0.2 * s, 0.13 * s, color)
    boss(m, x + k * 0.15 * s, y - 0.36 * s, z, 0.16 * s, 0.3 * s, 0.12 * s, color, k * 0.6)
  }
  boss(m, x, y - 0.14 * s, z, 0.52 * s, 0.13 * s, 0.17 * s, color)
}

// The king's arms under the face of the sun, before flags and pikes.
function royalArms(m: Mass) {
  const c = carved
  for (const s of [-1, 1]) {
    for (const [a, long, tip] of [
      [0.72, 1.18, 1],
      [0.95, 1.26, 0],
      [1.2, 1.22, 1],
      [1.5, 1.14, 0],
    ]) {
      const x = Math.sin(a) * long,
        y = 1.02 + Math.cos(a) * long
      m.carving.beam([s * 0.3, 0.85, 0.05], [s * x, y, 0.05], 0.055, c, Finish.stone)
      if (tip) boss(m, s * x, y + 0.03, 0.02, 0.09, 0.26, 0.08, c, -s * a)
      else boss(m, s * x, y, 0.02, 0.15, 0.15, 0.1, c)
    }
    // Two flags in folds, a helmet, a cuirass and a gun barrel at the foot.
    for (let k = 0; k < 9; k++) {
      const deep = 0.09 + 0.05 * (k % 2)
      boss(
        m,
        s * (0.58 + k * 0.058),
        1.52 - k * 0.062,
        0.01,
        0.09,
        0.56 - k * 0.022,
        deep,
        c,
        -s * (0.45 + k * 0.03),
      )
      boss(
        m,
        s * (0.62 + k * 0.058),
        1.02 - k * 0.05,
        0.01,
        0.085,
        0.5 - k * 0.015,
        deep,
        c,
        -s * (0.85 + k * 0.04),
      )
    }
    // Helmet in profile: skull, peak, cheek piece, neck and a curling plume.
    boss(m, s * 0.76, 0.46, 0.02, 0.33, 0.3, 0.2, c, s * 0.3)
    boss(m, s * 0.92, 0.44, 0.06, 0.24, 0.06, 0.14, c, -s * 0.35)
    boss(m, s * 0.84, 0.33, 0.04, 0.13, 0.24, 0.16, c, s * 0.2)
    boss(m, s * 0.68, 0.3, 0.02, 0.2, 0.12, 0.17, c, -s * 0.5)
    for (let k = 0; k < 5; k++) {
      const a = 0.5 - k * 0.5
      boss(
        m,
        s * (0.74 + Math.sin(a) * 0.23),
        0.46 + Math.cos(a) * 0.23,
        0.03,
        0.13,
        0.17,
        0.14,
        c,
        -s * a,
      )
    }
    // Cuirass with shoulder straps and the plates of its skirt.
    boss(m, s * 0.45, 0.38, 0.02, 0.27, 0.36, 0.17, c, -s * 0.35)
    boss(m, s * 0.42, 0.4, 0.12, 0.05, 0.3, 0.07, c, -s * 0.35)
    for (let k = -2; k <= 2; k++)
      boss(m, s * (0.52 + k * 0.055), 0.19 + k * 0.02, 0.05, 0.05, 0.15, 0.1, c, -s * 0.3)
    m.carving.beam([s * 0.2, 0.14, 0.1], [s * 1.12, 0.22, 0.08], 0.14, c, Finish.stone)
    boss(m, s * 1.12, 0.22, 0.06, 0.2, 0.22, 0.12, c)
    boss(m, s * 0.62, 0.12, 0.04, 0.17, 0.17, 0.14, c)
  }
  // Rays, then the face with brows, nose and mouth.
  for (let i = -8; i <= 8; i++) {
    const a = i * 0.205,
      r = i % 2 ? 0.52 : 0.6
    m.carving.beam(
      [Math.sin(a) * 0.2, 1.86 + Math.cos(a) * 0.2, 0.05],
      [Math.sin(a) * r, 1.86 + Math.cos(a) * r, 0.02],
      0.045,
      c,
      Finish.stone,
    )
  }
  swell(m, oval(0.24, 0.29), 0, 1.84, 0.02, 0.2, c, false)
  for (const s of [-1, 1]) {
    boss(m, s * 0.09, 1.91, 0.18, 0.12, 0.04, 0.04, c, s * 0.15)
    boss(m, s * 0.09, 1.86, 0.18, 0.07, 0.035, 0.025, 0x2f2a22)
    boss(m, s * 0.12, 1.76, 0.15, 0.1, 0.12, 0.04, c)
    for (let k = 0; k < 6; k++) {
      const a = 0.25 + k * 0.42
      boss(
        m,
        s * Math.sin(a) * 0.27,
        1.85 + Math.cos(a) * 0.3,
        0.04,
        0.11,
        0.14,
        0.13,
        c,
        -s * (a + 0.5),
      )
      boss(
        m,
        s * Math.sin(a + 0.2) * 0.35,
        1.84 + Math.cos(a + 0.2) * 0.37,
        0.02,
        0.08,
        0.12,
        0.09,
        c,
        -s * (a - 0.4),
      )
    }
  }
  boss(m, 0, 1.82, 0.19, 0.055, 0.15, 0.07, c)
  boss(m, 0, 1.715, 0.17, 0.1, 0.025, 0.02, 0x2f2a22)
  swell(m, escutcheon(0.5, 0.66), 0, 0.92, 0.06, 0.24, c)
  for (const s of [-1, 1]) lily(m, s * 0.17, 1.09, 0.24, 0.27, c)
  lily(m, 0, 0.71, 0.24, 0.27, c)
}

// Helmet, breastplate and shields heaped on the roof.
function trophy(m: Mass) {
  m.turned(
    0,
    0,
    [
      [0.62, 0],
      [0.62, 0.12],
      [0.5, 0.18],
      [0.42, 0.42],
      [0.27, 0.6],
      [0.31, 0.72],
      [0.2, 0.86],
      [0.13, 0.92],
      [0.2, 0.98],
      [0.235, 1.12],
      [0.19, 1.28],
      [0.02, 1.37],
    ],
    14,
    bronze,
    Finish.iron,
  )
  for (let i = 0; i < 4; i++)
    m.at(0, 0, 0, i * 90 + 45, () => {
      boss(m, 0, 0.3, 0.4, 0.5, 0.56, 0.2, bronze, 0.3)
      boss(m, 0.34, 0.22, 0.36, 0.2, 0.5, 0.18, bronze, -0.7)
      boss(m, -0.3, 0.2, 0.38, 0.2, 0.44, 0.16, bronze, 0.8)
    })
  const plume = new Shape()
  plume.moveTo(-0.3, 1.02)
  plume.quadraticCurveTo(-0.32, 1.5, 0.05, 1.52)
  plume.quadraticCurveTo(0.24, 1.48, 0.22, 1.28)
  plume.quadraticCurveTo(-0.08, 1.42, -0.3, 1.02)
  m.slab(plume, 0, 0.1, bronze, Finish.iron, 6)
}

const half = 2.62
function lodge(m: Mass, side: number) {
  // Its foot stands in the moat, banded like the corners above.
  m.box(0, -2.3, 0, 2 * half - 0.1, 2.2, 2 * half - 0.1, stone)
  m.box(0, -0.12, 0, 2 * half + 0.22, 0.13, 2 * half + 0.22, pale)
  m.box(0, 0.01, 0, 2 * half + 0.08, 0.92, 2 * half + 0.08, stone)
  m.box(0, 0.93, 0, 2 * half - 0.06, 3.2, 2 * half - 0.06, stone)
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      for (let k = 0; k < 7; k++)
        m.box(x * (half - 0.52), 0.97 + k * 0.42, z * (half - 0.52), 1.12, 0.36, 1.12, pale)
      for (let k = 0; k < 5; k++)
        m.box(x * (half - 0.52), -2.3 + k * 0.42, z * (half - 0.52), 1.16, 0.36, 1.16, stone)
    }
  for (const [y, h, out] of [
    [3.93, 0.1, 0.06],
    [4.13, 0.12, 0.12],
    [4.25, 0.12, 0.24],
    [4.37, 0.13, 0.32],
  ])
    m.box(0, y, 0, 2 * (half + out), h, 2 * (half + out), pale)
  ;[2.62, 2.2, 1.78, 1.36, 0.94].forEach((r, i) => {
    m.box(0, 4.5 + i * 0.27, 0, 2 * r, 0.14, 2 * r, cap)
    m.box(0, 4.64 + i * 0.27, 0, 2 * r + 0.1, 0.13, 2 * r + 0.1, cap)
  })
  m.at(0, 5.85, 0, side * 90, () => trophy(m))
  for (const turn of [0, 180])
    m.at(0, 0, 0, turn, () => {
      const z = half - 0.03
      // A moulded frame round the carving.
      for (const [w, t, out] of [
        [2.72, 0.13, 0.05],
        [2.44, 0.07, 0.09],
      ]) {
        for (const x of [-1, 1]) m.box(x * (w / 2 - t / 2), 1.08, z, t, 2.7, 2 * out, pale)
        for (const y of [1.08, 3.78 - t]) m.box(0, y, z, w - 2 * t, t, 2 * out, pale)
      }
      m.at(0, 1.27, z, 0, () => stamp(m, 'royal arms', royalArms))
    })
  // A window on the side away from the drive, lighting the guard.
  m.at(0, 0, 0, side * 90, () => {
    const z = half - 0.03
    for (const x of [-1, 1]) m.box(x * 0.68, 1.1, z, 0.2, 2.3, 0.18, pale)
    m.box(0, 3.4, z, 1.7, 0.24, 0.24, pale)
    m.box(0, 0.98, z, 1.7, 0.14, 0.3, pale)
    m.box(0, 1.12, z, 1.16, 2.28, 0.03, 0x1e2325, Finish.iron)
    for (const x of [-0.53, 0, 0.53]) m.box(x, 1.12, z + 0.02, 0.07, 2.28, 0.05, 0x8a8372)
    for (const y of [1.12, 1.68, 2.24, 2.8, 3.34]) m.box(0, y, z + 0.02, 1.1, 0.05, 0.045, 0x8a8372)
  })
}

// A ring of iron seen from both sides, with a flower in it.
function rosette(m: Mass, x: number, y: number, r: number) {
  const n = r > 0.1 ? 14 : 9
  for (let k = 0; k < n; k++) {
    const [a, b] = [k, k + 1].map((i) => (i / n) * 2 * Math.PI)
    m.beam(
      [x + Math.cos(a) * r, y + Math.sin(a) * r, 0],
      [x + Math.cos(b) * r, y + Math.sin(b) * r, 0],
      0.026,
      iron,
    )
  }
  if (r < 0.1) return
  for (const turn of [0, 180])
    m.at(x, y, 0, turn, () => {
      for (let k = 0; k < 9; k++) {
        const a = (k / 9) * 2 * Math.PI
        boss(m, Math.sin(a) * r * 0.5, Math.cos(a) * r * 0.5, 0, r * 0.4, r * 0.8, 0.045, lit, -a)
      }
      boss(m, 0, 0, 0.02, r * 0.45, r * 0.45, 0.05, lit)
    })
}
// An open scroll, wound from the outside in.
function curl(m: Mass, x: number, y: number, r: number, from: number, way: number, thick = 0.035) {
  const n = 18
  const at = (i: number): [number, number, number] => {
    const t = i / n,
      a = from + way * t * 3.1 * Math.PI,
      q = r * (1 - 0.78 * t)
    return [x + Math.cos(a) * q, y + Math.sin(a) * q, 0]
  }
  for (let i = 0; i < n; i++) m.beam(at(i), at(i + 1), thick, iron)
}

const post = { near: 1.66, far: 2.36, top: 5 }
// The arch springs from the posts and rises 0.72 m.
const arch = (x: number, y: number) => y + 0.72 * (1 - (x / post.far) ** 2)
function ironArch(m: Mass) {
  const middle = (post.near + post.far) / 2,
    w = post.far - post.near
  for (const s of [-1, 1]) {
    const x = s * middle
    m.box(x, 0, 0, w + 0.24, 0.5, 0.62, iron, Finish.iron)
    m.box(x, 0.5, 0, w + 0.12, 0.12, 0.5, iron, Finish.iron)
    m.box(x, post.top - 0.12, 0, w + 0.24, 0.13, 0.42, iron, Finish.iron)
    for (const e of [-1, 1])
      for (const z of [-0.13, 0.13])
        m.box(x + e * (w / 2 - 0.05), 0.62, z, 0.09, post.top - 0.74, 0.07, iron, Finish.iron)
    for (let k = 0; k < 9; k++) {
      const y = 0.95 + k * 0.455
      rosette(m, x, y, 0.19)
      if (k < 8) rosette(m, x, y + 0.228, 0.042)
    }
    // Guard stones at the foot, and the open leaves of the gate.
    m.at(s * (post.near - 0.12), 0, 0.42, 0, () =>
      m.turned(
        0,
        0,
        [
          [0.21, 0],
          [0.19, 0.5],
          [0.13, 0.72],
          [0.02, 0.8],
        ],
        10,
        iron,
        Finish.iron,
      ),
    )
    m.at(s * post.near, 0, -0.12, s * 84, () => {
      const at = (k: number) => -s * (0.06 + k * 0.145)
      for (let k = 0; k <= 11; k++) {
        const h = 4.55 + 0.35 * (k / 11) ** 2
        m.box(at(k), 0.16, 0, 0.035, h, 0.035, iron, Finish.iron)
        if (k < 11) {
          m.box((at(k) + at(k + 1)) / 2, 0.16, 0, 0.022, 1.5, 0.022, iron, Finish.iron)
          boss(m, (at(k) + at(k + 1)) / 2, 1.72, 0, 0.05, 0.16, 0.03, lit)
        }
      }
      for (const y of [0.16, 0.42, 1.38, 1.62, 4.35])
        m.box((at(0) + at(11)) / 2, y, 0, 1.64, 0.055, 0.05, iron, Finish.iron)
      for (let k = 0; k < 8; k++)
        curl(m, at(0.7 + k * 1.37), 1.5, 0.09, k * Math.PI, k % 2 ? 1 : -1, 0.02)
      for (let k = 0; k < 4; k++) curl(m, at(1.4 + k * 2.75), 0.88, 0.16, 0, k % 2 ? 1 : -1, 0.022)
    })
    // Scrolls ride along the back of the arch.
    for (const [x, r] of [
      [2.32, 0.2],
      [1.86, 0.17],
      [1.44, 0.15],
      [1.06, 0.13],
    ])
      curl(m, s * x, arch(x, 5.1) + r, r, s > 0 ? Math.PI : 0, s > 0 ? -1 : 1)
  }
  const n = 24
  for (let i = 0; i < n; i++) {
    const [a, b] = [i, i + 1].map((k) => post.far * ((2 * k) / n - 1))
    for (const [y, thick] of [
      [4.74, 0.1],
      [5.11, 0.13],
    ])
      m.beam([a, arch(a, y), 0], [b, arch(b, y), 0], thick, iron)
    for (const z of [-0.14, 0.14]) m.beam([a, arch(a, 5.11), z], [b, arch(b, 5.11), z], 0.06, iron)
  }
  for (let k = -5; k <= 5; k++) {
    rosette(m, k * 0.41, arch(k * 0.41, 4.925), 0.145)
    if (k < 5) rosette(m, (k + 0.5) * 0.41, arch((k + 0.5) * 0.41, 4.925), 0.045)
  }
  m.at(0, -0.42, 0, 0, () => crest(m))
}
// The shield of France, collars round it and the crown above.
function crest(m: Mass) {
  for (const s of [-1, 1]) {
    // Two branches of oak pass behind the shield.
    m.beam([s * 0.3, 6.32, 0], [s * 1.06, 6.62, 0], 0.09, lit)
    for (const turn of [0, 180])
      m.at(0, 0, 0, turn, () => {
        const q = turn ? -s : s
        for (let k = 0; k < 7; k++) {
          const x = 0.5 + k * 0.11,
            y = 6.4 + k * 0.045
          for (const [d, a] of [
            [0.13, 0.75],
            [-0.12, 2.1],
          ])
            boss(m, q * (x + 0.05), y + d, 0.02, 0.12, 0.3, 0.07, lit, -q * a)
        }
      })
  }
  const back = new Shape(escutcheon(0.52, 0.6).map(([x, y]) => ({ x, y: y + 6.42 })) as never)
  m.slab(back, 0, 0.12, iron, Finish.iron)
  for (const turn of [0, 180])
    m.at(0, 0, 0, turn, () => {
      const z = 0.06
      for (const s of [-1, 1]) {
        lily(m, s * 0.1, 6.55, z + 0.02, 0.19, lit)
        curlLeaf(m, s)
      }
      lily(m, 0, 6.34, z + 0.02, 0.19, lit)
      for (const [w, h, k] of [
        [0.24, 0.3, 26],
        [0.36, 0.43, 22],
      ])
        for (let i = 0; i < k; i++) {
          const a = (i / k) * 2 * Math.PI
          boss(m, Math.cos(a) * w, 6.45 + Math.sin(a) * h, z, 0.075, 0.05, 0.03, lit, a + 0.6)
        }
      boss(m, 0, 5.97, z, 0.16, 0.18, 0.05, lit)
    })
  m.turned(
    0,
    0,
    [
      [0.24, 6.98],
      [0.26, 7.02],
      [0.24, 7.08],
      [0.27, 7.12],
    ],
    14,
    lit,
    Finish.iron,
  )
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * 2 * Math.PI,
      [c, s] = [Math.cos(a), Math.sin(a)]
    m.beam([c * 0.25, 7.12, s * 0.25], [c * 0.21, 7.3, s * 0.21], 0.05, lit)
    m.beam([c * 0.21, 7.3, s * 0.21], [0, 7.42, 0], 0.035, lit)
  }
  m.turned(
    0,
    0,
    [
      [0.03, 7.4],
      [0.08, 7.47],
      [0.05, 7.53],
      [0.07, 7.6],
      [0.005, 7.72],
    ],
    8,
    lit,
    Finish.iron,
  )
}
function curlLeaf(m: Mass, s: number) {
  for (let k = 0; k < 4; k++)
    boss(m, s * (0.44 - k * 0.015), 6.8 - k * 0.2, 0.05, 0.1, 0.24, 0.06, iron, s * (0.2 - k * 0.15))
}

export const lodgeAt = 9.25
// Everything that stands on the line of the gate.
export function ironGate(m: Mass) {
  ironArch(m)
  for (const s of [-1, 1]) {
    m.at(s * lodgeAt, 0, -1.05, 0, () => lodge(m, s))
    const pier = lodgeAt - half - 0.42
    // Wall over the moat, pier against the lodge, tall railing between.
    m.box((s * (pier + post.far)) / 2, -2.3, 0, pier - post.far + 0.1, 3.05, 0.62, stone)
    m.box((s * (pier + post.far)) / 2, 0.75, 0, pier - post.far + 0.1, 0.24, 0.78, pale)
    m.box(s * (pier + 0.2), -2.3, -0.1, 0.72, 6.4, 0.9, stone)
    m.box(s * (pier + 0.2), 4.1, -0.1, 0.86, 0.22, 1.04, pale)
    // 101069 shows a lantern on each pier.
    m.at(s * (pier + 0.2), 4.32, -0.1, 0, () => {
      m.turned(
        0,
        0,
        [
          [0.14, 0],
          [0.05, 0.12],
          [0.035, 0.7],
          [0.09, 0.78],
        ],
        8,
        iron,
        Finish.iron,
      )
      m.turned(
        0,
        0,
        [
          [0.11, 0.8],
          [0.2, 1.3],
        ],
        6,
        0x7d8078,
        Finish.iron,
        false,
      )
      m.turned(
        0,
        0,
        [
          [0.24, 1.3],
          [0.12, 1.48],
          [0.04, 1.54],
          [0.05, 1.6],
          [0.005, 1.7],
        ],
        6,
        iron,
        Finish.iron,
        false,
      )
    })
    const long = pier - 0.16 - post.far,
      count = Math.round(long / 0.155)
    for (let k = 0; k < count; k++) {
      const x = s * (post.far + ((k + 0.5) * long) / count)
      m.box(x, 0.99, 0, 0.036, 3.35, 0.036, iron, Finish.iron)
      m.turned(
        x,
        0,
        [
          [0.018, 4.34],
          [0.05, 4.4],
          [0.03, 4.5],
          [0.003, 4.68],
        ],
        5,
        lit,
        Finish.iron,
      )
      if (k) {
        const mid = x - (s * long) / count / 2
        m.box(mid, 0.99, 0, 0.022, 0.95, 0.022, iron, Finish.iron)
        m.turned(
          mid,
          0,
          [
            [0.012, 1.94],
            [0.032, 1.98],
            [0.002, 2.14],
          ],
          4,
          lit,
          Finish.iron,
        )
      }
    }
    for (const y of [1.08, 1.75, 4.1])
      m.box(s * (post.far + long / 2), y, 0, long, 0.06, 0.055, iron, Finish.iron)
    for (const e of [post.far + 0.07, pier - 0.2])
      m.box(s * e, 0.99, 0, 0.1, 3.45, 0.1, iron, Finish.iron)
  }
}
