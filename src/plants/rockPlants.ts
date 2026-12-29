import { sheet } from './calendula.ts'
import { Kind, mix, shoot, smooth, V, type Rgb, type Weave } from './weave.ts'

// What grows among the rocks of the sunken garden, read from A45450 on the museum's large scan.

// A low clump of bamboo, 1 m high and 1.4 m wide. Broad leaves in drooping fans hide the canes.
export function lowBamboo(w: Weave) {
  const old: Rgb = [0.055, 0.075, 0.034],
    young: Rgb = [0.24, 0.27, 0.14]
  const canes = 46
  for (let k = 0; k < canes; k++) {
    w.part(1, k)
    const a = k * 2.39996 + w.jit(0.5),
      s = Math.sqrt((k + 0.5) / canes)
    const tall = (1.02 - 0.42 * s) * (0.8 + 0.3 * w.rnd())
    const cane = shoot(
      w,
      V(0.3 * s * Math.cos(a), 0, 0.3 * s * Math.sin(a)),
      V(0.6 * s * Math.cos(a), 1, 0.6 * s * Math.sin(a)),
      tall,
      6,
      0.08,
      0.07 + 0.12 * s,
    )
    if (w.coarse < 3) w.stem(cane, 0.0035, 0.0012, [0.2, 0.2, 0.09], 0.5, 0.3)
    for (let i = 0; i < 17; i++) {
      if (!w.keep()) continue
      const t = 0.3 + (0.7 * (i + w.rnd())) / 17
      const at = cane[Math.min(cane.length - 1, Math.round(t * (cane.length - 1)))].clone()
      at.add(V(w.jit(0.03), w.jit(0.05), w.jit(0.03)))
      const b = a + (i % 2 ? 1 : -1) * (0.3 + 1.2 * w.rnd())
      const point = V(Math.cos(b), 0.35 - 1.25 * w.rnd(), Math.sin(b)).normalize()
      w.oval(
        at,
        point,
        V(w.jit(0.5), 1, w.jit(0.5)).normalize(),
        0.17 + 0.1 * w.rnd(),
        0.031 + 0.01 * w.rnd(),
        mix(old, young, w.rnd() * 0.7 + 0.3 * t),
        0.15 + 0.85 * smooth(0.7 * t + 0.4 * s),
        0.25 + 0.4 * t,
      )
    }
  }
}

// An evergreen with long pale leaves in whorls at the ends of its shoots, a close mound 0.75 m high and 1.1 m
// wide: a spotted laurel, by its look. The leaves are lighter than anything else in the garden.
export function spottedLaurel(w: Weave) {
  const deep: Rgb = [0.1, 0.13, 0.06],
    pale: Rgb = [0.35, 0.38, 0.2]
  const heads = 84
  for (let k = 0; k < heads; k++) {
    w.part(1, k)
    const a = k * 2.39996 + w.jit(0.4),
      s = Math.sqrt((k + 0.5) / heads)
    // Leafy to the ground: the outer shoots hang low.
    const reach = Math.sin(1.7 * s) * (0.88 + 0.2 * w.rnd()),
      tall = 0.13 + 0.54 * Math.cos(1.5 * s) + w.jit(0.06)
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
    const leaves = 10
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
        0.115 + 0.055 * w.rnd(),
        0.038 + 0.014 * w.rnd(),
        mix(deep, pale, Math.min(1, 0.12 + 0.95 * w.rnd() ** 1.6 * (1.2 - 0.5 * open))),
        (0.3 + 0.7 * smooth(1.1 - 0.6 * open)) * (1 - 0.3 * s * s),
        0.12,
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
    const c = mix([0.06, 0.09, 0.045], [0.26, 0.31, 0.17], w.rnd())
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
