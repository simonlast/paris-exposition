// The flowers of Vacherot's garden as A45514 shows them close to the lens:
// marigolds on long stems over drifts of pink, lilac and white, trumpets and
// nasturtium leaves spilling from a moulded pot, and yews of short tufts.
import * as T from 'three'
import { dice, fuse, painted, vase, type V3 } from '../southKit.ts'

// Triangles with a colour at every corner. Both sides show.
function sprays() {
  const p: number[] = [],
    c: number[] = [],
    n: number[] = [],
    index: number[] = []
  const tone = new T.Color()
  const point = (v: T.Vector3, up: T.Vector3, paint: number, light: number) => {
    tone.setHex(paint)
    p.push(v.x, v.y, v.z)
    n.push(up.x, up.y, up.z)
    c.push(...[tone.r, tone.g, tone.b].map((q) => Math.min(255, q * 255 * light)), 255)
    return p.length / 3 - 1
  }
  const face = (...k: number[]) => index.push(k[0], k[1], k[2], k[0], k[2], k[1])
  const done = () => {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    g.setAttribute('normal', new T.Float32BufferAttribute(n, 3))
    g.setAttribute('color', new T.BufferAttribute(Uint8Array.from(c), 4, true))
    g.setIndex(index)
    return painted(g)
  }
  return { point, face, done }
}
type Spray = ReturnType<typeof sprays>
const v3 = (q: V3) => new T.Vector3(...q)
function frame(out: T.Vector3, spin: number) {
  const o = out.clone().normalize()
  const a = new T.Vector3(Math.cos(spin), 0.31, Math.sin(spin)).cross(o).normalize()
  return { o, a, b: new T.Vector3().crossVectors(o, a) }
}
// A stem of two crossed ribbons.
function stem(s: Spray, from: V3, to: V3, bow: number, paint: number, w = 0.0028) {
  const a = v3(from),
    b = v3(to)
  const rows: number[][] = []
  for (let i = 0; i <= 3; i++) {
    const t = i / 3,
      q = a.clone().lerp(b, t)
    q.x += bow * Math.sin(Math.PI * t) * Math.sign(b.x - a.x || 1)
    q.z += bow * Math.sin(Math.PI * t) * Math.sign(b.z - a.z || 1)
    const up = new T.Vector3(0.4, 0.6, 0.6).normalize()
    rows.push(
      [
        [w, 0],
        [-w, 0],
        [0, w],
        [0, -w],
      ].map(([x, z]) => s.point(q.clone().add(new T.Vector3(x, 0, z)), up, paint, 0.6 + 0.4 * t)),
    )
  }
  for (let i = 1; i < 4; i++)
    for (const [k, l] of [
      [0, 1],
      [2, 3],
    ]) {
      s.face(rows[i - 1][k], rows[i - 1][l], rows[i][l])
      s.face(rows[i - 1][k], rows[i][l], rows[i][k])
    }
}
// A full marigold: two rings of petals round a darker eye.
function marigold(s: Spray, at: V3, out: V3, r: number, petal: number, eye: number, roll: () => number) {
  const { o, a, b } = frame(v3(out), 6.28 * roll()),
    c = v3(at)
  for (const [count, size, lift, light] of [
    [13, 1, 0.1, 0.86],
    [9, 0.62, 0.3, 1.05],
  ]) {
    const heart = s.point(c.clone().addScaledVector(o, r * lift * 0.5), o, petal, light * 0.72)
    for (let i = 0; i < count; i++) {
      const t = ((i + 0.3 * roll()) * 6.283) / count,
        wide = (2.4 / count) * 1.05,
        long = r * size * (0.88 + 0.2 * roll())
      const tip = (q: number, l: number, h: number) =>
        c
          .clone()
          .addScaledVector(a, Math.cos(q) * l)
          .addScaledVector(b, Math.sin(q) * l)
          .addScaledVector(o, h)
      const l = s.point(tip(t - wide, long * 0.72, r * lift), o, petal, light * 0.9),
        m = s.point(tip(t, long, r * (lift - 0.1 + 0.12 * roll())), o, petal, light * 1.08),
        q = s.point(tip(t + wide, long * 0.72, r * lift), o, petal, light * 0.96)
      s.face(heart, l, m)
      s.face(heart, m, q)
    }
  }
  const mid = s.point(c.clone().addScaledVector(o, r * 0.38), o, eye, 1)
  const ring = Array.from({ length: 7 }, (_, i) =>
    s.point(
      c
        .clone()
        .addScaledVector(a, Math.cos((i * 6.283) / 7) * r * 0.24)
        .addScaledVector(b, Math.sin((i * 6.283) / 7) * r * 0.24)
        .addScaledVector(o, r * 0.3),
      o,
      eye,
      0.75,
    ),
  )
  ring.forEach((k, i) => s.face(mid, k, ring[(i + 1) % 7]))
}
// Open trumpet with a waved rim and a deep throat.
function trumpet(
  s: Spray,
  at: V3,
  out: V3,
  r: number,
  petal: number,
  throat: number,
  roll: () => number,
) {
  const { o, a, b } = frame(v3(out), 6.28 * roll()),
    c = v3(at)
  // No two open alike: some frilled, some still half shut.
  const frill = 0.5 + 1.1 * roll(),
    turn = 6.283 * roll(),
    open = roll() < 0.25 ? 0.5 : 0.1 * roll()
  const deep = s.point(c.clone().addScaledVector(o, -r * 1.1), o, throat, 0.55)
  const rows = [
    [0.24, -0.42, 0.8],
    [0.46, -0.2, 0.93],
    [1, 0.02, 1.02],
  ].map(([size, h, light], row) => {
    const j = row === 2
    return Array.from({ length: 25 }, (_, i) => {
      const t = (i * 6.283) / 25,
        wave = j ? 1 + 0.08 * Math.cos(5 * t) + frill * 0.07 * Math.sin(13 * t + turn) : 1,
        up = j
          ? open +
            frill * (0.16 * Math.cos(5 * t + turn) + 0.12 * Math.sin(11 * t + 2 * turn)) +
            0.06 * roll()
          : 0
      const q = c
        .clone()
        .addScaledVector(a, Math.cos(t) * r * size * wave)
        .addScaledVector(b, Math.sin(t) * r * size * wave)
        .addScaledVector(o, r * (h + up))
      const lean = o
        .clone()
        .addScaledVector(a, -0.35 * Math.cos(t))
        .addScaledVector(b, -0.35 * Math.sin(t))
        .normalize()
      // Five pale creases run into the throat.
      return s.point(
        q,
        lean,
        row ? petal : throat,
        light * (j ? (i % 5 === 0 ? 0.84 : 0.93 + 0.12 * roll()) : 1),
      )
    })
  })
  for (let i = 0; i < 25; i++) {
    const k = (i + 1) % 25
    s.face(deep, rows[0][i], rows[0][k])
    for (const r of [0, 1]) {
      s.face(rows[r][i], rows[r + 1][i], rows[r + 1][k])
      s.face(rows[r][i], rows[r + 1][k], rows[r][k])
    }
  }
}
// Round leaf on its stalk, a little dished, with pale veins.
function shield(s: Spray, at: V3, out: V3, r: number, paint: number, light: number, roll: () => number) {
  const { o, a, b } = frame(v3(out), 6.28 * roll()),
    c = v3(at)
  const mid = s.point(c.clone().addScaledVector(o, -0.12 * r), o, 0xaab583, light)
  const rim = Array.from({ length: 22 }, (_, i) => {
    const t = (i * 6.283) / 22,
      w = 1 + 0.025 * Math.cos(5 * t) + 0.015 * roll()
    return s.point(
      c
        .clone()
        .addScaledVector(a, Math.cos(t) * r * w)
        .addScaledVector(b, Math.sin(t) * r * w)
        .addScaledVector(o, 0.1 * r * Math.cos(2 * t + 1)),
      o
        .clone()
        .addScaledVector(a, 0.3 * Math.cos(t))
        .addScaledVector(b, 0.3 * Math.sin(t))
        .normalize(),
      i % 2 ? paint : 0x95a36c,
      light * (i % 2 ? 0.92 : 1),
    )
  })
  rim.forEach((k, i) => s.face(mid, k, rim[(i + 1) % 22]))
}
// Lance-shaped leaf folded along the middle.
function blade(
  s: Spray,
  at: V3,
  out: V3,
  long: number,
  wide: number,
  paint: number,
  light: number,
  roll: () => number,
) {
  const { o, a, b } = frame(v3(out), 6.28 * roll()),
    c = v3(at)
  const on = (l: number, w: number, h: number) =>
    c
      .clone()
      .addScaledVector(o, l * long)
      .addScaledVector(a, w * wide)
      .addScaledVector(b, h * wide)
  // Lit like the outside of the bush, so no leaf turns black.
  const n = o
    .clone()
    .multiplyScalar(0.7)
    .add(new T.Vector3(0, 0.45, 0))
    .normalize()
  const f = s.point(on(0, 0, 0), n, paint, light * 0.7),
    l = s.point(on(0.45, 0.5, 0.18), n, paint, light),
    r = s.point(on(0.45, -0.5, 0.18), n, paint, light * 0.9),
    t = s.point(on(1, 0, -0.2), n, paint, light * 1.1)
  s.face(f, l, t)
  s.face(f, t, r)
}
const from = (a: number[], r: number) => a[Math.floor(r * a.length)]
const greens = [0x63764a, 0x72865a, 0x55683f, 0x7f9166]

// One clump of the mixed border, about 0.8 m across.
export function cottage(seed: number, heads: number[], drifts: number[]) {
  const roll = dice(seed),
    s = sprays()
  const spot = (reach: number) => {
    const t = 6.283 * roll(),
      q = reach * Math.sqrt(roll())
    return [q * Math.sin(t), q * Math.cos(t)]
  }
  for (let i = 0; i < 1050; i++) {
    const [x, z] = spot(0.44),
      y = 0.02 + 0.4 * roll() * (1.1 - (x * x + z * z) * 3)
    blade(
      s,
      [x, y, z],
      [x * 1.5 + roll() - 0.5, 0.5 + roll(), z * 1.5 + roll() - 0.5],
      0.045 + 0.04 * roll(),
      0.016 + 0.014 * roll(),
      from(greens, roll()),
      0.5 + 1.2 * y,
      roll,
    )
  }
  // Drifts of small flowers in rounded trusses.
  for (let i = 0; i < 26; i++) {
    const [x, z] = spot(0.42),
      y = 0.26 + 0.14 * roll(),
      hue = from(drifts, roll())
    stem(s, [x * 0.8, 0, z * 0.8], [x, y, z], 0.02, 0x66754c)
    for (let j = 0; j < 13; j++) {
      const t = j * 2.4,
        q = 0.032 * Math.sqrt(j / 13)
      const u = q * Math.cos(t),
        v = q * Math.sin(t)
      const { o, a, b } = frame(v3([u * 22, 1, v * 22]), roll() * 6),
        c = v3([x + u, y + 0.02 - 12 * q * q + 0.006 * roll(), z + v])
      const heart = s.point(c, o, hue, 0.7)
      const rim = Array.from({ length: 10 }, (_, k) =>
        s.point(
          c
            .clone()
            .addScaledVector(a, Math.cos(k * 0.628) * (k % 2 ? 0.006 : 0.0125))
            .addScaledVector(b, Math.sin(k * 0.628) * (k % 2 ? 0.006 : 0.0125))
            .addScaledVector(o, 0.002),
          o,
          hue,
          0.92 + 0.2 * roll(),
        ),
      )
      rim.forEach((k, l) => s.face(heart, k, rim[(l + 1) % 10]))
    }
  }
  // Marigolds stand clear of the rest.
  for (let i = 0; i < 21; i++) {
    const [x, z] = spot(0.4),
      y = 0.4 + 0.2 * roll(),
      X = x * 1.15 + 0.06 * (roll() - 0.5),
      Z = z * 1.15 + 0.06 * (roll() - 0.5)
    stem(s, [x * 0.8, 0.05, z * 0.8], [X, y, Z], 0.025, 0x74825a)
    for (let j = 0; j < 4; j++)
      blade(
        s,
        [x + (X - x) * 0.4, y * (0.35 + 0.13 * j), z + (Z - z) * 0.4],
        [roll() - 0.5, 0.7, roll() - 0.5],
        0.06,
        0.012,
        from(greens, roll()),
        0.95,
        roll,
      )
    marigold(
      s,
      [X, y, Z],
      [X + 0.6 * (roll() - 0.3), 1, Z + 0.7 * roll()],
      0.021 + 0.009 * roll(),
      from(heads, roll()),
      0xa9803f,
      roll,
    )
  }
  return s.done()
}
// What spills from the pots: petunias over nasturtium leaves on trailing stalks.
export function spill(seed: number, petals: number[], throat: number) {
  const roll = dice(seed),
    s = sprays()
  // Leaves close over the soil.
  for (let i = 0; i < 230; i++) {
    const t = 6.283 * roll(),
      r = 0.29 * Math.sqrt(roll()),
      y = 0.03 + (0.14 + 0.2 * (1 - r / 0.29)) * roll()
    const at: V3 = [r * Math.sin(t), y, r * Math.cos(t)],
      out: V3 = [
        Math.sin(t) * r * 3 + 0.5 * (roll() - 0.5),
        0.8,
        Math.cos(t) * r * 3 + 0.5 * (roll() - 0.5),
      ]
    if (roll() < 0.5)
      shield(
        s,
        at,
        out,
        0.02 + 0.02 * roll(),
        from([0x71824f, 0x647644, 0x7f8f5e], roll()),
        0.5 + 1.3 * y,
        roll,
      )
    else blade(s, at, out, 0.07, 0.034, from(greens, roll()), 0.5 + 1.3 * y, roll)
  }
  for (let k = 0; k < 58; k++) {
    const t = 6.283 * roll(),
      over = k < 26,
      lean = over ? 0.37 + 0.09 * roll() : 0.05 + 0.2 * roll(),
      top = over ? 0.12 + 0.16 * roll() : 0.3 + 0.34 * roll(),
      end = over ? top - 0.12 - 0.22 * roll() : top
    const sx = Math.sin(t),
      sz = Math.cos(t)
    stem(s, [0.12 * sx, 0, 0.12 * sz], [lean * sx, end, lean * sz], 0.05, 0x7c875c, 0.0015)
    const n = over ? 9 : 14
    for (let j = 0; j < n; j++) {
      const q = 0.25 + (0.75 * (j + roll())) / n,
        a = t + 0.9 * (roll() - 0.5)
      const y = end * q + 0.22 * top * Math.sin(Math.PI * q),
        // What hangs stays clear of the rim.
        r = Math.max(over && y < 0.07 ? 0.375 : 0, 0.12 + (lean - 0.12) * q + 0.03 * roll())
      const at: V3 = [r * Math.sin(a), y + 0.04 * (roll() - 0.5), r * Math.cos(a)]
      const out: V3 = [Math.sin(a) + 0.5 * (roll() - 0.5), 0.75, Math.cos(a) + 0.5 * (roll() - 0.5)]
      if (over || roll() < 0.35)
        shield(
          s,
          at,
          out,
          0.022 + 0.024 * roll(),
          from([0x7c8c58, 0x6d7f4b, 0x8a9a68], roll()),
          0.7 + 0.35 * q,
          roll,
        )
      else blade(s, at, out, 0.07, 0.03, from(greens, roll()), 0.62 + 0.45 * q, roll)
    }
  }
  for (let i = 0; i < 84; i++) {
    const t = 6.283 * roll(),
      y = 0.1 + 0.5 * roll(),
      r = 0.31 * Math.sqrt(Math.max(0.05, 1 - Math.pow((y - 0.18) / 0.5, 2))) * (0.75 + 0.3 * roll())
    trumpet(
      s,
      [r * Math.sin(t), y, r * Math.cos(t)],
      [Math.sin(t), 0.35 + 0.5 * roll(), Math.cos(t)],
      0.021 + 0.017 * roll(),
      from(petals, roll()),
      throat,
      roll,
    )
  }
  return s.done()
}
// Irish yew, 1.5 m, in short tufts that each open like a star.
export function tufted(seed: number) {
  const roll = dice(seed),
    s = sprays()
  // Broad and lumpy at knee height, then narrowing by steps to a loose tip.
  const radius = (y: number, t: number) =>
    (0.018 + 0.215 * Math.pow(Math.max(0, 1 - y / 1.7), 0.86) * Math.min(1, 0.7 + 0.8 * y)) *
    (1 +
      0.15 * Math.sin(2 * t + y * 5) +
      0.17 * Math.sin(3 * t - y * 11 + 1) +
      0.12 * Math.sin(5 * t + y * 19) +
      0.13 * Math.sin(y * 24 + 2 * Math.sin(t)))
  for (let i = 0; i < 5000; i++) {
    const y = 1.62 * Math.pow(roll(), 1.2),
      t = 6.283 * roll(),
      deep = roll() ** 2,
      r = radius(y, t) * (1.05 - 0.3 * deep)
    const at: V3 = [Math.sin(t) * r, y, Math.cos(t) * r]
    const { o, a, b } = frame(
        v3([Math.sin(t), 0.9 + 0.8 * roll() + (y > 1.4 ? 1 : 0), Math.cos(t)]),
        6 * roll(),
      ),
      paint = from([0x34442f, 0x3f5036, 0x4b5c40, 0x2c3a28, 0x5b6a4b], roll()),
      light = 1.2 - 0.6 * deep
    const up = new T.Vector3(Math.sin(t), 0.55, Math.cos(t)).normalize()
    // Needles stand round a short shoot.
    for (let k = 0; k < 9; k++) {
      const q = k * 2.4 + roll(),
        along = 0.022 * (k / 11)
      const dir = o
          .clone()
          .multiplyScalar(0.55 + 0.9 * (k / 11))
          .addScaledVector(a, Math.cos(q))
          .addScaledVector(b, Math.sin(q))
          .normalize(),
        across = new T.Vector3().crossVectors(dir, up).normalize().multiplyScalar(0.0031)
      const root = v3(at).addScaledVector(o, along),
        end = root.clone().addScaledVector(dir, 0.019 + 0.008 * roll())
      s.face(
        s.point(root.clone().add(across), up, paint, light * 0.75),
        s.point(root.clone().sub(across), up, paint, light * 0.75),
        s.point(end, up, paint, light * 1.15),
      )
    }
  }
  // The dense heart follows the outline, so no pole shows between the shoots.
  const core = vase(
    Array.from({ length: 23 }, (_, i): [number, number] => [
      i === 22 ? 0 : 0.76 * radius((i * 1.5) / 22, 0.8),
      (i * 1.5) / 22,
    ]),
    16,
    (_x, y, z) => [0x434f39, 0x384430, 0x4b5941][Math.abs(Math.floor(41 * y + 67 * z)) % 3],
  )
  return fuse(core, s.done())
}
// Knee-high bush of pale scalloped leaves beside the yews.
export function sage(seed: number) {
  const roll = dice(seed),
    s = sprays()
  // Leafy shoots of unequal height, each with its leaves in pairs. A45514.
  for (let n = 0; n < 62; n++) {
    const t = n * 2.4,
      q = Math.sqrt((n + 0.5) / 62),
      tall = 0.46 * Math.sqrt(1 - 0.72 * q * q) * (0.8 + 0.4 * roll()),
      lean = 0.27 * q
    for (let k = 0; k < 11; k++) {
      const up = (k + 0.6) / 11,
        turn = k * 1.57 + (k % 2) * 0.4 + n,
        y = tall * up,
        r = lean * (0.55 + 0.5 * up),
        long = (0.05 - 0.026 * up) * (0.8 + 0.45 * roll())
      for (const s2 of [0, Math.PI])
        blade(
          s,
          [r * Math.sin(t), y, r * Math.cos(t)],
          [
            Math.cos(turn + s2) + 0.5 * Math.sin(t) * q,
            0.35 + 0.8 * up,
            Math.sin(turn + s2) + 0.5 * Math.cos(t) * q,
          ],
          long,
          0.6 * long,
          from([0x8d9a72, 0x9aa67f, 0x7d8b62, 0x6d7c54], roll()),
          0.42 + 0.5 * up + 0.25 * q,
          roll,
        )
    }
  }
  return s.done()
}

// Pot of buff clay with a rolled rim and flowers pressed on in relief.
export function mouldedPot() {
  const roll = dice(91)
  const body: [number, number][] = [
    [0, 0],
    [0.15, 0],
    [0.156, 0.012],
    [0.176, 0.07],
    [0.205, 0.16],
    [0.231, 0.25],
    [0.25, 0.33],
    [0.258, 0.372],
    [0.274, 0.38],
    [0.291, 0.394],
    [0.297, 0.42],
    [0.297, 0.452],
    [0.288, 0.466],
    [0.27, 0.466],
    [0.258, 0.4],
  ]
  const fine: [number, number][] = body.flatMap(([r, y], i): [number, number][] => {
    const next = body[i + 1]
    if (!next) return [[r, y]]
    const n = Math.max(1, Math.round(Math.hypot(next[0] - r, next[1] - y) / 0.02))
    return Array.from({ length: n }, (_, k): [number, number] => [
      r + ((next[0] - r) * k) / n,
      y + ((next[1] - y) * k) / n,
    ])
  })
  const tone = new T.Color()
  const clay = (x: number, y: number, z: number) => {
    const damp = 0.05 * Math.sin(9 * x + 4 * Math.sin(7 * y)) + 0.05 * Math.sin(11 * z - 6 * y)
    return tone
      .setHex(Math.hypot(x, z) < 0.265 && y > 0.4 ? 0x8f7f6a : 0xcdbda6)
      .multiplyScalar(0.94 + damp + 0.07 * roll() - (y < 0.06 ? 0.16 : 0))
      .getHex()
  }
  const parts = [
    vase(fine, 72, clay),
    painted(new T.CircleGeometry(0.265, 24).rotateX(-Math.PI / 2).translate(0, 0.42, 0), 0x3a2d21),
  ]
  const wall = (y: number) => {
    let i = 1
    while (body[i + 1][1] < y) i++
    const [a, b] = body[i],
      [c, d] = body[i + 1]
    return a + ((c - a) * (y - b)) / (d - b)
  }
  const bead = (t: number, y: number, long: number, wide: number, turn: number) => {
    const g = new T.SphereGeometry(1, 8, 6).scale(wide, long, 0.011).rotateZ(turn)
    g.rotateX(0.27)
    parts.push(painted(g.translate(0, y, wall(y) + 0.001).rotateY(t), 0xcbbba3))
  }
  for (let k = 0; k < 5; k++) {
    const t = (k * 6.283) / 5
    // Large open flower, its petals like fingers.
    for (let i = 0; i < 13; i++) {
      const a = (i * 6.283) / 13
      const r = 0.034 + 0.004 * roll()
      bead(t + (r * Math.sin(a)) / 0.225, 0.2 + r * Math.cos(a), 0.022 + 0.004 * roll(), 0.0062, -a)
    }
    bead(t, 0.2, 0.014, 0.014, 0)
    // Small rings of beads between and above.
    for (const [dt, y] of [
      [0.42, 0.3],
      [0.84, 0.3],
      [0.63, 0.225],
      [0, 0.315],
    ]) {
      for (let i = 0; i < 7; i++) {
        const a = (i * 6.283) / 7
        bead(t + dt + (0.0165 * Math.sin(a)) / 0.24, y + 0.0165 * Math.cos(a), 0.0055, 0.0055, 0)
      }
      bead(t + dt, y, 0.0055, 0.0055, 0)
    }
  }
  return fuse(...parts)
}
