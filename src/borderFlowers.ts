import * as T from 'three'
import { along, Kind, mix, shoot, smooth, V, type Rgb, type Weave } from './weave.ts'
import { umbel } from './flowers.ts'

// Flowers of the Vacherot garden, grown as in flowers.ts. A45514.
const stalk: Rgb = [0.16, 0.2, 0.09]
const bearing = (a: number, rise: number) => V(Math.cos(a), rise, Math.sin(a))
const pale = (w: Weave, dim = 0.25): Rgb => {
  const c = 1 - dim * w.rnd()
  return [c, c, c]
}

// A dark, fine, upright plant for boxes, 0.42 m tall: stiff shoots set with
// narrow leaves, and a small yellow or rust head on one in four. A73765X shows
// the habit, not the kind. Wallflower is a guess.
export function boxShoot(w: Weave) {
  const dark: Rgb = [0.03, 0.05, 0.022],
    fresh: Rgb = [0.12, 0.155, 0.065]
  for (let k = 0; k < 11; k++) {
    w.part(1, k)
    const a = k * 2.39996,
      r = 0.12 * Math.sqrt((k + 0.2) / 11)
    const path = shoot(w, bearing(a, 0).multiplyScalar(0.5 * r), bearing(a, 0.5 / r), 0.28 + 0.14 * w.rnd(), 5, 0.09, 0)
    w.stem(path, 0.0028, 0.0014, stalk, 0.5, 0.5)
    for (let i = 0; i < 22; i++) {
      if (w.part(2, k, i) >= 1) continue
      const t = 0.08 + (0.9 * i) / 22,
        b = i * 2.39996 + k
      const { p } = along(path, t)
      const size = (0.042 + 0.02 * w.rnd()) * (1.15 - 0.6 * t)
      w.oval(
        p,
        bearing(b, 0.9 + 0.8 * t).normalize(),
        bearing(b, 1.2).add(V(w.jit(0.6), 0, w.jit(0.6))).normalize(),
        size,
        0.24 * size,
        mix(dark, fresh, 0.75 * t + 0.25 * w.rnd()),
        0.15 + 0.85 * smooth(p.y / 0.3),
        0.35,
      )
    }
    w.part(3, k)
    if (k % 2) umbel(w, 70 + k, path[path.length - 1], bearing(a, 2.4).normalize(), 0.3 + 0.5 * w.rnd(), 0.5)
  }
}

// A climbing rose on one side of a stone pier that faces +z: stems lean in from
// the ground, cross and climb, and carry their leaves in tufts, thick from the
// knee up to head height and thin above. 2.5 m.
export function pillarRose(w: Weave) {
  const dark: Rgb = [0.055, 0.08, 0.035],
    fresh: Rgb = [0.23, 0.28, 0.13],
    bark: Rgb = [0.25, 0.2, 0.14]
  for (let k = 0; k < 6; k++) {
    w.part(1, k)
    const tall = 2.5 * (0.6 + 0.4 * w.rnd()),
      foot = (k - 2.5) * 0.11 + w.jit(0.06),
      lean = w.jit(0.13),
      phase = 6.3 * w.rnd()
    const wind = 0.035 + 0.04 * w.rnd()
    const path = Array.from({ length: 13 }, (_, i) => {
      const t = i / 12
      return V(
        // Bare stems wander over the whole face.
        foot * (0.75 - 0.35 * t) + lean * smooth(1.6 * t) + 1.7 * wind * Math.sin(phase + 6 * t) * smooth(3 * t),
        tall * t,
        // Rooted a little in front of the pier.
        0.03 + 0.07 * (1 - smooth(t * 3.5)) + 0.012 * Math.sin(phase + 11 * t),
      )
    })
    w.stem(path, 0.0065, 0.0025, bark, 0.75, 0.05)
    for (let i = 0; i < 26; i++) {
      w.part(2, k, i)
      const t = 0.12 + 0.88 * ((i + w.rnd()) / 26)
      const height = (t * tall) / 2.5
      if (w.rnd() > 0.35 + 0.9 * smooth((height - 0.1) * 6) * smooth((1.02 - height) * 2.1)) continue
      const { p } = along(path, t)
      const b = 0.2 + w.rnd() * 2.74
      const twig = shoot(w, p, V(1.2 * Math.cos(b), 0.35 + w.jit(0.9), 0.75 * Math.sin(b)), 0.09 + 0.17 * w.rnd(), 3, 0.25, 0.05)
      if (w.coarse < 3) w.stem(twig, 0.0022, 0.0011, bark, 0.7, 0.4)
      for (let j = 0; j < 12; j++) {
        if (w.part(3, k, i, j) >= 1) continue
        const at = along(twig, 0.15 + (0.85 * j) / 12).p
        const e = b + (j % 2 ? 1 : -1) * (0.9 + w.jit(0.6))
        const size = 0.034 + 0.02 * w.rnd()
        w.oval(
          at,
          V(Math.cos(e), w.jit(0.9) - 0.15, 0.6 * Math.sin(e)).normalize(),
          V(w.jit(0.9), 0.7 + w.jit(0.5), 1).normalize(),
          size,
          0.58 * size,
          mix(dark, fresh, w.rnd() ** 1.4),
          0.35 + 0.65 * smooth(at.z / 0.16),
          0.4,
        )
      }
      if (i % 13 === 4) {
        w.part(4, k, i)
        const end = twig[twig.length - 1]
        w.floret(end, V(w.jit(0.5), 0.5, 1).normalize(), 0.019, pale(w), 1, 0.6)
      }
    }
  }
}

// Bush dahlia grown to the chest by August: many leafy stems and full round
// heads of cupped petals just clear of the leaves, facing every way. 1 m. The
// banks before La Maîtrise, A47206S.
export function bushDahlia(w: Weave, { heads = 3, bloom = 0.018, spread = 0.013 } = {}) {
  const dark: Rgb = [0.05, 0.075, 0.03],
    fresh: Rgb = [0.19, 0.24, 0.1]
  for (let k = 0; k < 13; k++) {
    w.part(1, k)
    const a = k * 2.39996 + w.jit(0.5),
      r = 0.27 * Math.sqrt((k + 0.2) / 13)
    // Shoots without a big head stay down among the leaves.
    const budded = bloom < 0.03 || k % 2 === 0
    const tall = (0.66 + 0.36 * w.rnd()) * (budded ? 1 : 0.85)
    const path = shoot(w, bearing(a, 0).multiplyScalar(0.3 * r), bearing(a, 0.75 / r), tall, 7, 0.1, 0)
    w.stem(path, 0.0045, 0.0014, [0.15, 0.17, 0.075], 0.6, 0.4)
    for (let i = 0; i < 17; i++) {
      if (w.part(2, k, i) >= 1) continue
      const t = 0.1 + (0.84 * i) / 17,
        b = i * 2.39996 + k
      const { p } = along(path, t)
      const size = (0.085 + 0.05 * w.rnd()) * (1.15 - 0.55 * t)
      const dir = bearing(b, 0.45 - 0.9 * w.rnd()).normalize()
      w.oval(
        p.clone().addScaledVector(dir, 0.35 * size),
        dir,
        bearing(b, 1.4).add(V(w.jit(0.7), 0, w.jit(0.7))).normalize(),
        size,
        0.52 * size,
        mix(dark, fresh, 0.75 * w.rnd() + 0.25 * t),
        0.15 + 0.85 * smooth(t * 0.9 + 1.2 * Math.hypot(p.x, p.z) - 0.2),
        0.4,
      )
    }
    for (let j = 0; j < (budded ? heads : 0); j++) {
      w.part(3, k, j)
      if (w.rnd() < (j ? 0.3 : 0)) continue
      const b = a + w.jit(2.2),
        from = along(path, 1 - 0.16 * j).p
      const top = j ? from.clone().add(bearing(b, 1.1 + w.rnd()).multiplyScalar(0.06 + 0.04 * w.rnd())) : from
      if (j && w.coarse < 3) w.stem([from, top], 0.0014, 0.0011, [0.17, 0.2, 0.085], 0.8, 0.6)
      const face = bearing(b, 0.25 + 1.1 * w.rnd()).normalize()
      const size = bloom + spread * w.rnd() ** 1.5
      if (w.coarse < 9 && bloom > 0.03) {
        // A big head is a ball of petals from any side.
        const q = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), face)
        const n = w.coarse > 1 ? 10 : 20
        for (let i = 0; i < n; i++) {
          const y = 1 - (1.25 * (i + 0.5)) / n,
            r = Math.sqrt(1 - y * y)
          const d = V(Math.cos(i * 2.39996) * r, y, Math.sin(i * 2.39996) * r).applyQuaternion(q)
          w.floret(top.clone().addScaledVector(d, 0.6 * size), d, ((w.coarse > 1 ? 0.46 : 0.36) * size) / w.grown, pale(w, 0.2), 0.55 + 0.45 * smooth(0.5 + 0.6 * y), 0.6)
        }
        continue
      }
      if (w.coarse > 1) {
        // Two cupped rows keep the head round from the side.
        w.floret(top, face, size / w.grown ** 0.8, pale(w), 1, 0.6, { curl: 0.55 })
        if (w.coarse < 9) w.floret(top.clone().addScaledVector(face, 0.3 * size), face, (0.6 * size) / w.grown ** 0.8, pale(w, 0.35), 0.9, 0.6, { curl: 0.7 })
        continue
      }
      const rows = w.fine
        ? [[0, 11, 0.62, -0.1], [1, 10, 0.62, 0.35], [2, 8, 0.66, 0.8], [3, 5, 0.8, 1.3]]
        : [[0, 8, 0.8, 0.05], [1, 7, 0.8, 0.55], [2, 5, 0.9, 1.1]]
      for (const [row, petals, wide, curl] of rows)
        w.floret(top.clone().addScaledVector(face, 0.0035 * row), face, size * (1 - 0.2 * row), pale(w, 0.16).map((v) => v * (1 - 0.13 * row)) as unknown as Rgb, 1 - 0.1 * row, 0.6, {
          petals,
          wide,
          curl,
        })
    }
  }
}
