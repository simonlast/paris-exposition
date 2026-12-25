// Yews of short tufts, pale-leaved bushes and the moulded pot of Vacherot's
// garden, as A45514 shows them close to the lens.
import * as T from 'three'
import { dice, fuse, painted, vase, type V3 } from '../../kit/southKit.ts'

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

// Irish yew, 1.5 m, in short tufts that each open like a star.
export function tufted(seed: number) {
  const roll = dice(seed),
    s = sprays()
  // Broad and lumpy at knee height, then narrowing by steps to a loose tip.
  const radius = (y: number, t: number) =>
    (0.016 + 0.17 * Math.pow(Math.max(0, 1 - y / 1.7), 0.8) * Math.min(1, 0.62 + 0.9 * y)) *
    (1 +
      0.15 * Math.sin(2 * t + y * 5) +
      0.22 * Math.sin(3 * t - y * 11 + 1) +
      0.12 * Math.sin(5 * t + y * 19) +
      0.2 * Math.sin(y * 21 + 2 * Math.sin(t)))
  // The stem leans, and its tip straightens again.
  const lean = (y: number) => 0.075 * Math.sin(1.5 * y) * y + 0.012 * Math.sin(6 * y)
  for (let i = 0; i < 5000; i++) {
    const y = 1.62 * Math.pow(roll(), 1.2),
      t = 6.283 * roll(),
      deep = roll() ** 2,
      r = radius(y, t) * (1.05 - 0.3 * deep)
    const at: V3 = [Math.sin(t) * r + lean(y), y, Math.cos(t) * r]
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
  const p = core.attributes.position
  for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + lean(p.getY(i)))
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
    [0.257, 0.368],
    [0.281, 0.37],
    [0.294, 0.38],
    [0.299, 0.41],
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
      // A45514 shows each medallion inside a raised ring.
      const hoop = new T.TorusGeometry(0.0262, 0.0034, 5, 24).rotateX(0.27)
      parts.push(painted(hoop.translate(0, y, wall(y) + 0.0005).rotateY(t + dt), 0xcbbba3))
    }
  }
  return fuse(...parts)
}
