// Loose planting for the garden. Each kind is modelled in metres and reused
// whole, so leaves keep their size. No solid core shows through the gaps.
import * as T from 'three'
import { relief } from '../kit.ts'
import { dice, fuse, painted, type V3 } from '../southKit.ts'
import { cottage, sage, spill, tufted } from './potted.ts'

type Leaf = {
  at: V3
  out: V3
  size: number
  tone: number
  kind?: 'round' | 'needle' | 'petal'
  light?: number
  rise?: number
}
const ring = (n: number, r: (i: number) => number) =>
  Array.from(
    { length: n },
    (_, i) =>
      [Math.cos((i * 2 * Math.PI) / n) * r(i), Math.sin((i * 2 * Math.PI) / n) * r(i)] as [
        number,
        number,
      ],
  )
const disc = ring(8, () => 1),
  trumpet = ring(10, (i) => (i % 2 ? 0.8 : 1.05))
function spread(leaves: Leaf[], seed: number) {
  const roll = dice(seed)
  const p: number[] = [],
    n: number[] = [],
    c: number[] = [],
    index: number[] = []
  const tone = new T.Color(),
    out = new T.Vector3(),
    a = new T.Vector3(),
    b = new T.Vector3()
  for (const l of leaves) {
    out.set(...l.out).normalize()
    a.set(roll() - 0.5, roll() - 0.5, roll() - 0.5)
      .cross(out)
      .normalize()
    b.crossVectors(out, a)
    if (l.kind === 'needle') {
      // Sprigs stand up and outwards.
      b.set(
        out.x * 0.55 + (roll() - 0.5) * 0.5,
        l.rise ?? 1,
        out.z * 0.55 + (roll() - 0.5) * 0.5,
      ).normalize()
      a.crossVectors(b, out).normalize()
    } else {
      b.addScaledVector(out, (roll() - 0.4) * 0.8).normalize()
      a.addScaledVector(out, (roll() - 0.5) * 0.5).normalize()
    }
    tone.setHex(l.tone)
    const light = (l.light ?? 1) * (0.82 + 0.36 * roll())
    const first = p.length / 3
    const rim: [number, number][] =
      l.kind === 'round'
        ? disc
        : l.kind === 'petal'
          ? trumpet
          : l.kind === 'needle'
            ? [
                [0, -0.5],
                [0.34, 0.3],
                [0, 1.7],
                [-0.34, 0.3],
              ]
            : [
                [0, -1],
                [0.62, 0],
                [0, 1.1],
                [-0.62, 0],
              ]
    for (const [u, v] of rim) {
      const lift = l.kind === 'round' || l.kind === 'petal' ? 0.12 : 0.2 * Math.abs(u)
      for (let k = 0; k < 3; k++)
        p.push(
          l.at[k] +
            (a.getComponent(k) * u + b.getComponent(k) * v + out.getComponent(k) * lift) * l.size,
        )
      n.push(out.x + a.x * u * 0.45, out.y + a.y * u * 0.45, out.z + a.z * u * 0.45)
      const edge = l.kind === 'needle' ? 0.72 + 0.28 * (v > 0 ? 1 : 0) : 1
      for (const q of [tone.r, tone.g, tone.b]) c.push(Math.min(255, q * 255 * light * edge))
      c.push(255)
    }
    for (let i = 2; i < rim.length; i++)
      index.push(first, first + i - 1, first + i, first, first + i, first + i - 1)
  }
  const length = p.length / 3
  for (let i = 0; i < length; i++) {
    const q = Math.hypot(n[i * 3], n[i * 3 + 1], n[i * 3 + 2])
    for (let k = 0; k < 3; k++) n[i * 3 + k] /= q
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(n, 3))
  g.setAttribute('color', new T.BufferAttribute(Uint8Array.from(c), 4, true))
  g.setIndex(index)
  return painted(g)
}
const from = (a: number[], r: number) => a[Math.floor(r * a.length)]

function bouquet(bloom: number[], seed: number, head: number) {
  const roll = dice(seed),
    leaves: Leaf[] = []
  for (let k = 0; k < 34; k++) {
    // Each stem climbs from the soil and leans out under its own weight.
    const t = roll() * 6.283,
      lean = 0.12 + 0.36 * roll(),
      tall = 0.45 + 0.4 * roll()
    for (let j = 0; j < 30; j++) {
      const s = Math.pow(roll(), 0.7),
        r = lean * s * s + 0.13 * roll(),
        a = t + (roll() - 0.5) * 0.7
      const flower = s > 0.35 && roll() < 0.3
      leaves.push({
        at: [Math.sin(a) * r, s * tall * (1 - 0.35 * lean * s), Math.cos(a) * r],
        out: [Math.sin(a), 0.7, Math.cos(a)],
        size: flower ? head * (0.75 + 0.5 * roll()) : 0.021 + 0.02 * roll(),
        kind: 'round',
        tone: flower ? from(bloom, roll()) : from([0x7d9152, 0x6a7f43, 0x8fa166, 0x566c36], roll()),
        light: 0.68 + 0.4 * s,
      })
    }
  }
  return spread(leaves, seed + 1)
}
const shapes: Record<string, () => T.BufferGeometry> = {
  // Narrow Irish yew, 1.9 m.
  yew() {
    const roll = dice(201),
      leaves: Leaf[] = []
    const radius = (y: number, t: number) =>
      (0.2 * Math.pow(Math.sin(Math.PI * Math.min(0.97, 0.16 + (0.84 * y) / 1.9)), 0.6) + 0.02) *
      (1 + 0.13 * Math.sin(3 * t + y * 5) + 0.09 * Math.sin(7 * t - y * 11))
    for (let i = 0; i < 2500; i++) {
      const y = 1.86 * roll(),
        t = roll() * 6.283,
        deep = roll(),
        r = radius(y, t) * (1 - 0.3 * deep * deep)
      leaves.push({
        at: [Math.sin(t) * r, y, Math.cos(t) * r],
        out: [Math.sin(t), 0.35, Math.cos(t)],
        size: 0.021 + 0.013 * roll(),
        tone: from([0x2f4327, 0x3a5130, 0x4a6338, 0x283a22], roll()),
        kind: 'needle',
        light: 1.1 - 0.55 * deep * deep,
      })
    }
    const core = new T.CylinderGeometry(0.015, 0.075, 1.6, 7).translate(0, 0.86, 0)
    return fuse(painted(core, 0x18220f), spread(leaves, 202))
  },
  // Clipped column of Irish yew, 1.5 m, thick from the ground up. A47055S.
  column() {
    const roll = dice(203),
      leaves: Leaf[] = []
    const radius = (y: number, t: number) =>
      0.178 *
      Math.pow(Math.min(1, 0.72 + y), 0.6) *
      Math.pow(Math.max(0.02, 1 - Math.pow(y / 1.54, 5)), 0.5) *
      (1 +
        0.07 * Math.sin(3 * t + y * 6) +
        0.08 * Math.sin(5 * t - y * 13) +
        0.05 * Math.sin(9 * t + y * 23))
    for (let i = 0; i < 4300; i++) {
      const y = 1.52 * roll(),
        t = roll() * 6.283,
        deep = roll(),
        r = radius(y, t) * (1.02 - 0.22 * deep * deep) + 0.012 * (roll() - 0.5)
      leaves.push({
        at: [Math.sin(t) * r, y, Math.cos(t) * r],
        out: [Math.sin(t), 0.5 * roll() + (y > 1.4 ? 1.2 : 0), Math.cos(t)],
        size: 0.021 + 0.012 * roll(),
        tone: from([0x2c3f2a, 0x35492f, 0x435a3a, 0x263722, 0x50664a], roll()),
        kind: 'needle',
        light: 1.12 - 0.62 * deep * deep,
      })
    }
    const core = new T.CylinderGeometry(0.075, 0.1, 1.3, 9).translate(0, 0.67, 0)
    return fuse(painted(core, 0x141c0e), spread(leaves, 204))
  },
  // Half a metre of low yellow-green edging, spilling a little. A47055S.
  edging() {
    const roll = dice(241),
      leaves: Leaf[] = []
    for (let i = 0; i < 620; i++) {
      const t = (roll() - 0.5) * Math.PI,
        x = (roll() - 0.5) * 0.52,
        r = 0.085 * (0.75 + 0.35 * roll()) * (1 + 0.2 * Math.sin(17 * x) + 0.12 * Math.sin(39 * x))
      leaves.push({
        at: [x, 0.012 + 1.25 * r * Math.cos(t), r * Math.sin(t)],
        out: [(roll() - 0.5) * 0.8, 0.4 + Math.cos(t), Math.sin(t)],
        size: 0.0095 + 0.006 * roll(),
        tone: from([0xb9b85a, 0xa9ad4c, 0xc9c56f, 0x8f9a3f], roll()),
        light: 0.66 + 0.4 * Math.cos(t),
      })
    }
    return spread(leaves, 242)
  },
  // Low bush with broad dark red leaves, 0.38 m high. A47058S.
  claret() {
    // Small overlapping leaves that stand out all round and hide the stems down
    // to a few centimetres from the grass, the topmost tipped upwards. A46722S.
    const roll = dice(251),
      leaves: Leaf[] = []
    for (let i = 0; i < 620; i++) {
      const t = i * 2.39996 + 0.5 * roll(),
        // Height on the bush, from the skirt to the crown.
        h = (i + roll()) / 620,
        shell = 0.72 + 0.32 * roll(),
        wide =
          Math.sqrt(1 - Math.pow(Math.max(0, h - 0.34) / 0.7, 2)) * (0.74 + 0.26 * Math.min(1, h * 3)),
        r = 0.2 * wide * shell * (1 + 0.16 * Math.sin(3 * t + 1 + 4 * h) + 0.1 * Math.sin(5 * t - 9 * h))
      leaves.push({
        at: [
          Math.sin(t) * r,
          0.03 + 0.34 * h * (0.86 + 0.2 * roll() + 0.13 * Math.sin(2 * t + 2)),
          Math.cos(t) * r,
        ],
        out: [
          Math.sin(t) * (0.9 - 0.5 * h) + 0.5 * (roll() - 0.5),
          0.35 + 0.55 * h,
          Math.cos(t) * (0.9 - 0.5 * h) + 0.5 * (roll() - 0.5),
        ],
        size: 0.017 + 0.012 * roll(),
        tone: from([0x4b2c2e, 0x5a3437, 0x3c2427, 0x6b4344, 0x4a3530, 0x55413a], roll()),
        light: (0.5 + 0.55 * h) * (0.55 + 0.5 * shell),
      })
    }
    return spread(leaves, 252)
  },
  // Nasturtium mound, 1.2 m across, big round pale leaves.
  nasturtium() {
    const roll = dice(231),
      leaves: Leaf[] = []
    for (let i = 0; i < 760; i++) {
      const t = roll() * 6.283,
        q = Math.sqrt(roll()),
        r = q * 0.62
      const y =
        0.62 * Math.sqrt(1 - q * q * 0.94) * (0.72 + 0.32 * roll()) * (1 + 0.16 * Math.sin(3 * t))
      const flower = roll() < 0.09
      leaves.push({
        at: [Math.sin(t) * r, y, Math.cos(t) * r],
        out: [Math.sin(t) * q, 0.75, Math.cos(t) * q],
        size: flower ? 0.022 : 0.026 + 0.024 * roll(),
        kind: 'round',
        tone: flower
          ? from([0xd9722a, 0xe3a02c, 0xc94a24], roll())
          : from([0x7c9551, 0x8ba463, 0x688142, 0x5b7440], roll()),
        light: 0.6 + 0.55 * (y / 0.62),
      })
    }
    const core = new T.SphereGeometry(0.46, 10, 6).scale(1, 0.75, 1).translate(0, 0.12, 0)
    return fuse(painted(core, 0x26321a), spread(leaves, 232))
  },
  // Trails of nasturtium over a beam or wall top, about 0.9 m long.
  trail() {
    const roll = dice(241),
      leaves: Leaf[] = [],
      wood: T.BufferGeometry[] = []
    for (let k = 0; k < 15; k++) {
      const x = (roll() - 0.5) * 0.85,
        z = roll() < 0.5 ? -1 : 1,
        long = 0.12 + 0.5 * roll() * roll()
      for (let j = 0; j < 26; j++) {
        const s = roll(),
          over = 0.13 + 0.07 * Math.sin(s * 3)
        const y = s < 0.3 ? 0.06 * roll() : -((s - 0.3) / 0.7) * long
        const flower = roll() < 0.3
        leaves.push({
          at: [
            x + (roll() - 0.5) * 0.15 + 0.1 * s,
            y,
            z * (s < 0.3 ? (s / 0.3) * over : over) + (roll() - 0.5) * 0.06,
          ],
          out: [roll() - 0.5, 0.6, z],
          size: flower ? 0.024 + 0.012 * roll() : 0.02 + 0.017 * roll(),
          kind: 'round',
          tone: flower
            ? from([0xe8b52f, 0xe59a2a, 0xdf7f2c, 0xf0cf58], roll())
            : from([0x7b8f4c, 0x67793d, 0x94a363, 0x55682f], roll()),
        })
      }
    }
    return fuse(...wood, spread(leaves, 242))
  },
  // Dark growth hanging out of a trough, 0.6 m of it, thin enough to show the
  // wall behind. A45486.
  hanging() {
    const roll = dice(243),
      leaves: Leaf[] = [],
      wood: T.BufferGeometry[] = []
    for (let k = 0; k < 13; k++) {
      const x = (roll() - 0.5) * 0.62,
        long = 0.14 + 0.5 * roll() ** 1.4,
        lean = (roll() - 0.5) * 0.22,
        rise = 0.05 + 0.1 * roll(),
        out = 0.1 + 0.08 * roll()
      const at = (s: number): V3 =>
        s < 0.35
          ? [x, rise * Math.sin((s / 0.35) * 1.7), out * (s / 0.35)]
          : [
              x + lean * (s - 0.35),
              rise - ((s - 0.35) / 0.65) * (long + rise),
              out + 0.03 * Math.sin(s * 9),
            ]
      const stem = new T.CatmullRomCurve3(
        [0, 0.2, 0.35, 0.6, 0.8, 1].map((q) => new T.Vector3(...at(q))),
      )
      wood.push(painted(new T.TubeGeometry(stem, 8, 0.003, 3), 0x4a4a30))
      for (let j = 0; j < 30; j++) {
        const s = roll(),
          [a, b, c] = at(s)
        leaves.push({
          at: [a + (roll() - 0.5) * 0.08, b + (roll() - 0.5) * 0.05, c + (roll() - 0.5) * 0.06],
          out: [roll() - 0.5, 0.35, 0.9],
          size: 0.02 + 0.018 * roll(),
          kind: 'round',
          tone:
            roll() < 0.05
              ? from([0x8c2f2b, 0xa8453a], roll())
              : from([0x36452a, 0x445534, 0x51613c, 0x2d3b25], roll()),
        })
      }
    }
    return fuse(...wood, spread(leaves, 244))
  },
  // Loose pot plants with many open flowers.
  potted: () => bouquet([0xe08a35, 0xd9662c, 0xe8b04a, 0xdf7a3a], 261, 0.024),
  petunia: () => bouquet([0xeee6e4, 0xb59ac4, 0xd8c6dc, 0xf2ecea, 0x9a7db2], 262, 0.036),
  // From A45514, see potted.ts.
  spill: () => spill(263, [0xb7a4c8, 0xc6b5d2, 0xd9cde0, 0xa793bd, 0xe9e2ea], 0x4a3a5c),
  spillWhite: () => spill(264, [0xf0ece4, 0xe8e3dc, 0xf4f1ea, 0xddd6dc], 0xb9b58c),
  tufted: () => tufted(205),
  sage: () => sage(206),
  marigold: () => cottage(271, [0xe0892f, 0xe39b3c, 0xd9772a, 0xe8bd62], [0xb7a6c4, 0xd9a3a2, 0xe6ded8]),
  cream: () =>
    cottage(272, [0xecd9a2, 0xe6c98a, 0xe0a24a, 0xf0e3bd], [0xe0b9bd, 0xc9b6cf, 0xefe9e4, 0xd79a9c]),
  // Mixed bedding, 1.2 by 1.2 m, small stems and heads.
  bedding() {
    const roll = dice(251),
      leaves: Leaf[] = []
    for (let i = 0; i < 1400; i++) {
      const x = (roll() - 0.5) * 1.25,
        z = (roll() - 0.5) * 1.25,
        h = 0.26 + 0.12 * Math.sin(x * 5) * Math.cos(z * 6)
      const flower = roll() < 0.34,
        y = flower ? h + 0.1 * roll() : h * (0.35 + 0.65 * roll())
      leaves.push({
        at: [x, y, z],
        out: [x * 0.5 + roll() - 0.5, 1.1, z * 0.5 + roll() - 0.5],
        size: flower ? 0.012 + 0.011 * roll() : 0.018 + 0.014 * roll(),
        kind: flower ? 'round' : undefined,
        tone: flower
          ? from([0xc68a98, 0xd8a64a, 0xb7a3c2, 0xe6dcd0, 0xc9705c], roll())
          : from([0x5f7640, 0x718850, 0x4b6132], roll()),
        light: 0.55 + 0.5 * (y / 0.4),
      })
    }
    return fuse(
      painted(new T.BoxGeometry(1.1, 0.03, 1.1).translate(0, 0.015, 0), 0x4f4836),
      spread(leaves, 252),
    )
  },
}
export function leaves(
  kind: string,
  x: number,
  y: number,
  z: number,
  scale = 1,
  bearing = 0,
  tall = scale,
) {
  relief('leaves-' + kind, shapes[kind], x, y, z, scale, tall, scale, 0xffffff, bearing)
}
