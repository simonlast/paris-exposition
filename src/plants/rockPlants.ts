import { sheet } from './calendula.ts'
import { Kind, mix, shoot, smooth, V, type Rgb, type Weave } from './weave.ts'

// What grows among the rocks of the sunken garden, read from A45450 on the museum's large scan.

// A low clump of bamboo, 1 m high and 1.2 m wide: a full fountain of narrow pointed leaves, a hand and a
// half long, that spring from the ends of the canes and hang outwards over each other.
export function lowBamboo(w: Weave) {
  const old: Rgb = [0.07, 0.085, 0.045],
    young: Rgb = [0.24, 0.265, 0.15]
  const canes = 84
  for (let k = 0; k < canes; k++) {
    w.part(1, k)
    const a = k * 2.39996 + w.jit(0.5),
      s = Math.sqrt((k + 0.5) / canes)
    const tall = (1.0 - 0.5 * s * s) * (0.82 + 0.26 * w.rnd())
    const cane = shoot(
      w,
      V(0.24 * s * Math.cos(a), 0, 0.24 * s * Math.sin(a)),
      V(0.4 * s * Math.cos(a), 1, 0.4 * s * Math.sin(a)),
      tall,
      6,
      0.08,
      0.08 + 0.16 * s,
    )
    if (w.coarse < 3) w.stem(cane, 0.0035, 0.0012, [0.2, 0.2, 0.09], 0.5, 0.3)
    for (let i = 0; i < 19; i++) {
      if (!w.keep()) continue
      const t = 0.22 + (0.78 * (i + w.rnd())) / 19
      const at = cane[Math.min(cane.length - 1, Math.round(t * (cane.length - 1)))].clone()
      at.add(V(w.jit(0.04), w.jit(0.06), w.jit(0.04)))
      const b = a + (i % 2 ? 1 : -1) * (0.15 + 1.15 * w.rnd() ** 1.4)
      // The newest at the tip stand up, all others hang.
      const point = V(Math.cos(b), 0.6 * t ** 3 - 0.3 - 1.7 * w.rnd() ** 0.8, Math.sin(b)).normalize()
      w.oval(
        at,
        point,
        V(w.jit(0.5), 1, w.jit(0.5)).normalize(),
        0.17 + 0.09 * w.rnd(),
        0.019 + 0.008 * w.rnd(),
        mix(old, young, Math.min(1, w.rnd() ** 1.3 * (0.45 + 0.6 * t))),
        0.12 + 0.88 * smooth(0.75 * t + 0.45 * s - 0.1),
        0.35 + 0.4 * t,
      )
    }
  }
}

// An evergreen with long pale leaves in whorls at the ends of its shoots, a close mound 0.75 m high and 1.1 m
// wide: a spotted laurel, by its look. The leaves are lighter than anything else in the garden.
export function spottedLaurel(w: Weave) {
  const deep: Rgb = [0.1, 0.13, 0.06],
    pale: Rgb = [0.38, 0.4, 0.22]
  const heads = 62
  for (let k = 0; k < heads; k++) {
    w.part(1, k)
    const a = k * 2.39996 + w.jit(0.4),
      s = Math.sqrt((k + 0.5) / heads)
    // Leafy to the ground: the outer shoots hang low.
    const reach = Math.sin(1.7 * s) * (0.8 + 0.32 * w.rnd()),
      tall = 0.13 + 0.54 * Math.cos(1.5 * s) + w.jit(0.14)
    const [x, z] = [Math.cos(a), Math.sin(a)]
    const top = V(0.48 * reach * x, tall, 0.48 * reach * z)
    const up = V(1.1 * s * x + w.jit(0.2), 1 - 0.5 * s * s, 1.1 * s * z + w.jit(0.2)).normalize()
    if (w.coarse < 3)
      w.stem(
        [V(0.08 * x, 0, 0.08 * z), V(0.28 * reach * x, 0.6 * tall + 0.08, 0.28 * reach * z), top],
        0.005,
        0.003,
        [0.16, 0.17, 0.08],
        0.5,
        0.1,
      )
    const leaves = 11
    for (let i = 0; i < leaves; i++) {
      if (!w.keep()) continue
      // Young ones stand up in the middle, the lower ones lie open.
      const open = (i + 0.5) / leaves,
        b = i * 2.39996 + a
      const point = V(Math.cos(b), 0, Math.sin(b))
        .multiplyScalar(0.25 + 1.25 * open)
        .addScaledVector(up, 1.15 - 1.2 * open)
        .normalize()
      w.oval(
        top.clone().addScaledVector(up, -0.13 * open),
        point,
        up
          .clone()
          .add(V(w.jit(0.25), 0, w.jit(0.25)))
          .normalize(),
        0.15 + 0.07 * w.rnd(),
        0.046 + 0.016 * w.rnd(),
        mix(deep, pale, Math.min(1, 0.12 + 0.95 * w.rnd() ** 1.6 * (1.2 - 0.5 * open))),
        (0.3 + 0.7 * smooth(1.1 - 0.6 * open)) * (1 - 0.3 * s * s),
        0.12,
      )
    }
  }
}

// A loose clump by the walk, 0.65 m high: upright stems with narrow leaves, each with an open, ragged head of
// dull pink flowers as wide as a hand at the end. What it was nobody can tell from the plate, only its size,
// its heads that stand apart and their colour.
export function pinkHeads(w: Weave) {
  const old: Rgb = [0.06, 0.078, 0.04],
    young: Rgb = [0.17, 0.2, 0.1]
  const stems = 13
  for (let k = 0; k < stems; k++) {
    w.part(1, k)
    const a = k * 2.39996 + w.jit(0.6),
      s = Math.sqrt((k + 0.5) / stems)
    const out = V(Math.cos(a), 0, Math.sin(a))
    const tall = (0.62 - 0.14 * s * s) * (0.72 + 0.42 * w.rnd())
    const stem = shoot(
      w,
      V(0.16 * s * out.x, 0, 0.16 * s * out.z),
      V(0.32 * s * out.x, 1, 0.32 * s * out.z),
      tall,
      6,
      0.08,
      0.03 + 0.05 * s,
    )
    if (w.coarse < 3) w.stem(stem, 0.0042, 0.0026, [0.13, 0.14, 0.065], 0.5, 0.25)
    for (let i = 0; i < 20; i++) {
      if (!w.keep()) continue
      const t = 0.06 + (0.78 * (i + w.rnd())) / 20
      const b = i * 2.39996 + a
      w.oval(
        stem[Math.min(stem.length - 1, Math.round(t * (stem.length - 1)))]
          .clone()
          .add(V(0, w.jit(0.05), 0)),
        V(Math.cos(b), 0.45 - 0.9 * w.rnd(), Math.sin(b)).normalize(),
        V(w.jit(0.4), 1, w.jit(0.4)).normalize(),
        (0.15 - 0.07 * t) * (0.75 + 0.5 * w.rnd()),
        0.024 + 0.01 * w.rnd(),
        mix(old, young, w.rnd() * (0.4 + 0.6 * t)),
        0.15 + 0.85 * smooth(1.1 * t),
        0.25,
      )
    }
    if (w.rnd() > 0.85) continue
    const top = stem[stem.length - 1]
    const wide = 0.75 + 0.4 * w.rnd()
    for (let i = 0; i < 34; i++) {
      if (!w.keep()) continue
      // Petals spring from the middle outwards, the lowest a little down, so that the outline is a star.
      const up = 0.95 - (1.25 * (i + 0.5)) / 34 + w.jit(0.12),
        b = i * 2.39996 + w.jit(0.3)
      const flat = Math.sqrt(Math.max(0.05, 1 - up * up))
      const way = V(flat * Math.cos(b), up, flat * Math.sin(b)).normalize()
      const light = 0.6 + 0.6 * w.rnd()
      w.oval(
        top.clone().addScaledVector(way, 0.012 + 0.02 * w.rnd()),
        way,
        V(-way.x * up + w.jit(0.3), 1, -way.z * up + w.jit(0.3)).normalize(),
        0.046 * wide * (0.75 + 0.5 * w.rnd()),
        0.021 * wide,
        [0.35 * light, 0.135 * light, 0.285 * light],
        0.55 + 0.45 * smooth(up + 0.6),
        0.3,
      )
    }
  }
}

// A broad-leaved evergreen as a close, overhanging mound, 0.75 m high and 1.1 m wide, bare and
// dark beneath: the bush over the wire netting at the left of A47139. Its leaves are drooping
// pointed ovals, a finger long, grey-green where they face the sky.
export function overhangingLaurel(w: Weave) {
  const deep: Rgb = [0.05, 0.068, 0.04],
    pale: Rgb = [0.2, 0.235, 0.15]
  const heads = 124
  for (let k = 0; k < heads; k++) {
    w.part(1, k)
    const a = k * 2.39996 + w.jit(0.3),
      s = Math.sqrt((k + 0.5) / heads)
    // Round over the top, then steeply down, with the lowest shoots hanging free.
    const reach = Math.sin(1.75 * s) * (0.9 + 0.2 * w.rnd()),
      tall = 0.16 + 0.54 * Math.cos(1.75 * s) + w.jit(0.05)
    const [x, z] = [Math.cos(a), Math.sin(a)]
    const top = V(0.46 * reach * x, tall, 0.46 * reach * z)
    const up = V(1.1 * s * x + w.jit(0.2), 1 - 0.55 * s * s, 1.1 * s * z + w.jit(0.2)).normalize()
    if (w.coarse < 3)
      w.stem(
        [V(0.05 * x, 0, 0.05 * z), V(0.25 * reach * x, 0.6 * tall + 0.1, 0.25 * reach * z), top],
        0.005,
        0.003,
        [0.1, 0.1, 0.06],
        0.4,
        0.1,
      )
    const leaves = 9
    for (let i = 0; i < leaves; i++) {
      if (!w.keep()) continue
      const open = (i + 0.5) / leaves,
        b = i * 2.39996 + a
      const point = V(Math.cos(b), -0.35 * open, Math.sin(b))
        .multiplyScalar(0.35 + open)
        .addScaledVector(up, 0.8 - 0.9 * open)
        .normalize()
      w.oval(
        top.clone().addScaledVector(up, -0.09 * open),
        point,
        up
          .clone()
          .add(V(w.jit(0.35), 0, w.jit(0.35)))
          .normalize(),
        0.074 + 0.038 * w.rnd(),
        0.032 + 0.011 * w.rnd(),
        mix(deep, pale, Math.min(1, 0.15 + 0.85 * w.rnd() * (1.2 - 0.6 * open))),
        (0.3 + 0.7 * smooth(1.1 - 0.7 * open)) * (1 - 0.6 * s * s * s),
        0.1,
      )
    }
  }
}

// Day lilies or their like at the water: a full tuft of narrow leaves, 0.6 m long, that arch over
// and hang down at their ends.
export function archedSwords(w: Weave) {
  for (let i = 0; i < 38; i++) {
    if (w.part(1, i) >= 1) continue
    const a = i * 2.39996 + w.jit(0.5),
      s = Math.sqrt((i + 0.5) / 38)
    const lean = 0.08 + 0.62 * s + 0.1 * w.rnd()
    const c = mix([0.12, 0.15, 0.085], [0.38, 0.42, 0.27], w.rnd())
    const bend = 0.5 + 1.5 * s * (0.5 + w.rnd())
    sheet(
      w,
      V(0.09 * s * Math.cos(a), -0.02, 0.09 * s * Math.sin(a)),
      V(lean * Math.cos(a), 1, lean * Math.sin(a)).normalize(),
      V(Math.cos(a), 0, Math.sin(a)),
      0.45 + 0.28 * w.rnd(),
      0.027 * Math.min(6, w.coarse ** 0.8),
      {
        outline: (t) => 0.5 * Math.min(1, 0.7 + t) * Math.sqrt(Math.max(0.002, 1 - t ** 2.2)),
        turn: (t) => bend * t * t,
        hollow: (u) => 0.1 * (1 - Math.abs(u)),
        tint: () => c,
        kind: Kind.stem,
        access: (t) => 0.25 + 0.75 * t,
        swing: 0.3,
        rows: w.fine ? 10 : w.coarse > 1 ? 4 : 7,
        across: w.coarse > 1 ? 1 : 2,
      },
    )
  }
}
