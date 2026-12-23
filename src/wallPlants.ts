import { along, Kind, mix, shoot, smooth, V, type Rgb, type Weave } from './weave.ts'
import { leaf } from './calendula.ts'

// Plants on and against a wall. A45706S, A48012 and A48013.
const bearing = (a: number, rise: number) => V(Math.cos(a), rise, Math.sin(a))

// Virginia creeper on a wall that stands at z = 0: a length of 0.6 m, about
// 0.35 m wide. Every leaf hangs from a long stalk as five pointed leaflets, one
// over the other like slates, with their upper faces to the light. `young` is
// the thin end of a shoot, whose leaves are small and pale.
export function woodbine(w: Weave, young = false) {
  const dark: Rgb = [0.036, 0.066, 0.02],
    fresh: Rgb = [0.2, 0.26, 0.075],
    bark: Rgb = [0.12, 0.08, 0.05],
    red: Rgb = [0.2, 0.11, 0.06]
  const shoots = young ? 2 : 4
  for (let k = 0; k < shoots; k++) {
    w.part(1, k)
    const loose = !young && k === 3 && w.rnd() < 0.4
    const path = shoot(w, V(w.jit(young ? 0.05 : 0.1), 0, 0.012), V(w.jit(0.3), 1, loose ? 0.4 : 0.02), young ? 0.5 : 0.62, 6, 0.28, loose ? 0.22 : 0)
    if (!loose) for (const p of path) p.z = 0.008 + 0.25 * Math.abs(p.z)
    if (w.coarse < 9) w.stem(path, young ? 0.0022 : 0.0036, 0.0014, bark, 0.5, 0.05)
    const leaves = young ? 11 : 18
    for (let i = 0; i < leaves; i++) {
      if (w.part(2, k, i) >= 1) continue
      const t = (i + 0.6 * w.rnd()) / leaves
      const { p } = along(path, t)
      const small = young ? 1 - 0.65 * t : loose ? 1 - 0.4 * t : 1
      const hand = (i + k) % 2 ? 1 : -1
      const out = 0.014 + (loose ? 0.08 : 0.05) * w.rnd() * small
      const hub = p.clone().add(V(hand * (0.02 + 0.055 * w.rnd()) * small, 0.03 * w.rnd(), out))
      const access = 0.24 + 0.76 * smooth((out - 0.012) / 0.038)
      const age = w.rnd()
      const tone = mix(dark, fresh, 0.85 * age ** 2.4 + (young ? 0.45 * t : 0))
      if (w.coarse === 1) w.stem([p, p.clone().lerp(hub, 0.5).add(V(0, 0.008, 0)), hub], 0.0011, 0.0009, red, access * 0.8, 0.4)
      // The leaf as a whole: which way it hangs and which way it looks.
      const lean = w.jit(0.42)
      const face = V(w.jit(0.45) + 0.2 * hand, 0.35 + 0.6 * w.rnd(), 1).normalize()
      const down = V(Math.sin(lean), -Math.cos(lean), 0.34)
      down.addScaledVector(face, -down.dot(face)).normalize()
      const side = V(0, 0, 0).crossVectors(down, face)
      const long = (0.05 + 0.034 * w.rnd()) * small
      const fingers = w.coarse > 9 ? [[0, 1.1]] : [[0, 1], [-0.82, 0.9], [0.82, 0.9], [-1.72, 0.64], [1.72, 0.64]]
      for (const [turn, size] of fingers) {
        const a = turn + w.jit(0.13)
        const way = down.clone().multiplyScalar(Math.cos(a)).addScaledVector(side, Math.sin(a))
        // Leaflets fold back a little from the middle one.
        const look = face.clone().addScaledVector(side, 0.3 * Math.sin(a) + w.jit(0.16)).addScaledVector(down, w.jit(0.2)).normalize()
        const l = long * size * (0.92 + 0.16 * w.rnd())
        const k = 0.9 + 0.2 * w.rnd()
        const green: Rgb = [tone[0] * k, tone[1] * k, tone[2] * k]
        if (w.coarse === 1 && !w.fine) {
          w.oval(hub.clone().addScaledVector(way, 0.011), way, look, l, 0.425 * l, green, access, 0.4)
          continue
        }
        leaf(w, hub.clone().addScaledVector(way, w.coarse > 9 ? 0.004 : 0.011), way, look, l, l * (w.coarse > 9 ? 1 : w.coarse > 1 ? 0.5 : 0.43), 0.6, green, access)
      }
    }
  }
}

// Japanese spindle, the evergreen of Paris hedges: stiff shoots 0.3 m tall with
// leathery leaves in pairs, each pair across the last, and pale new tips.
// The small clipped blocks and the loose shrubs before them look like it, but
// the plates do not settle the kind.
export function spindle(
  w: Weave,
  { dark = [0.034, 0.062, 0.024] as Rgb, fresh = [0.2, 0.26, 0.09] as Rgb, long: tall = 0.23, leaf: blade = 0.038, wide = 0.56, spread = 0.11, shoots = 9, nodes = 12, droop = 0 } = {},
) {
  const wood: Rgb = [0.1, 0.13, 0.05]
  for (let k = 0; k < shoots; k++) {
    w.part(1, k)
    const a = k * 2.39996 + w.jit(0.4),
      r = spread * Math.sqrt((k + 0.2) / shoots)
    const long = tall * (1 + 0.55 * w.rnd())
    const path = shoot(w, bearing(a, 0).multiplyScalar(0.6 * r), bearing(a, 0.32 / r), long, 5, 0.12, 0)
    if (w.coarse < 9) w.stem(path, 0.0034, 0.0018, wood, 0.4, 0.25)
    for (let i = 0; i < nodes; i++)
      for (const hand of [0, Math.PI]) {
        if (w.part(2, k, 2 * i + (hand ? 1 : 0)) >= 1) continue
        const t = 0.14 + (0.86 * i) / (nodes - 1)
        const { p } = along(path, t)
        const b = k + (i % 2) * 1.5708 + hand + w.jit(0.45)
        const tip = smooth(5 * t - 3.7)
        const size = blade * (1 + 0.5 * w.rnd()) * (1 - 0.35 * tip)
        const rise = 0.25 + 0.7 * t + w.jit(0.45) - droop * (1 - 0.6 * tip)
        const out = bearing(b, rise).normalize()
        const face = bearing(b, 0).multiplyScalar(-rise).add(V(w.jit(0.5), 1.1, w.jit(0.5))).normalize()
        leaf(w, p, out, face, size, wide * size, 0.52, mix(dark, fresh, 0.35 * w.rnd() ** 2 + 0.75 * tip * (0.4 + 0.6 * w.rnd())), 0.12 + 0.88 * smooth(1.5 * t - 0.35 + w.jit(0.12)))
      }
  }
}

// A tuft of grass that nobody has cut: blades of all lengths from one crown,
// arching out over each other, some of them dry. 0.2 m tall.
export function fringe(w: Weave) {
  const deep: Rgb = [0.05, 0.075, 0.022],
    green: Rgb = [0.2, 0.255, 0.085],
    straw: Rgb = [0.42, 0.385, 0.2]
  const way = 6.3 * w.rnd()
  for (let i = 0; i < 84; i++) {
    if (w.part(1, i) >= 1) continue
    const a = i * 2.39996 + w.jit(0.5),
      from = bearing(a, 0).multiplyScalar(0.035 * Math.sqrt(w.rnd()))
    const long = 0.09 + 0.15 * w.rnd() ** 1.4
    const out = bearing(a, 0).add(bearing(way, 0).multiplyScalar(0.5)).normalize()
    const lean = 0.15 + 0.75 * w.rnd()
    const dry = w.rnd() < 0.17
    const tip = dry ? straw : mix(green, straw, 0.35 * w.rnd())
    const side = V(-out.z, 0, out.x).applyAxisAngle(V(0, 1, 0), w.jit(0.9))
    const half = (0.0016 + 0.0012 * w.rnd()) * w.grown
    const rank = 0.9
    let last = -1
    for (const [t, k] of [
      [0, 1],
      [0.4, 0.95],
      [0.75, 0.65],
      [1, 0],
    ]) {
      // Longer blades bow lower.
      const p = from
        .clone()
        .addScaledVector(out, lean * long * t * t)
        .add(V(0, long * (t - 0.42 * lean * t * t), 0))
      const c = mix(dry ? straw : deep, tip, smooth(1.3 * t))
      const l = w.blade(p, side, -Math.max(half * k, 1e-5), rank, c, 0.2 + 0.8 * smooth(1.6 * t), 0.35 * t, t)
      if (!k) w.index.push(last, last + 1, l)
      else {
        w.blade(p, side, half * k, rank, c, 0.2 + 0.8 * smooth(1.6 * t), 0.35 * t, t)
        if (last >= 0) w.index.push(last, last + 1, l, l, last + 1, l + 1)
        last = l
      }
    }
  }
}

// Climbing nasturtium on a post or trellis at z = 0: a patch 0.4 m wide and high.
// Round leaves as wide as a palm lie over one another and turn up to the light, and
// a few flowers open between them. By autumn some leaves are yellow. A47177, A47960S.
export function climbingNasturtium(w: Weave) {
  const dark: Rgb = [0.07, 0.105, 0.05],
    fresh: Rgb = [0.25, 0.32, 0.15],
    pale: Rgb = [0.34, 0.35, 0.15],
    stalk: Rgb = [0.26, 0.31, 0.14]
  const leaves = 28
  for (let i = 0; i < leaves; i++) {
    if (w.part(1, i) >= 1) continue
    // The lower leaves come first and stand farthest out, like slates turned over.
    const v = (i + 0.5) / leaves
    const out = 0.03 + 0.12 * w.rnd()
    const at = V(0.2 * Math.sin(i * 2.4) + w.jit(0.05), 0.01 + 0.4 * v + w.jit(0.03), out)
    const face = V(w.jit(0.42) + 0.5 * at.x, 0.42 + 0.5 * w.rnd(), 1).normalize()
    const up = V(w.jit(0.6), 1, 0.1).normalize()
    const old = w.rnd()
    const tone = old > 0.94 ? pale : mix(dark, fresh, 0.85 * w.rnd())
    if (w.coarse === 1) w.stem([V(at.x * 0.6, at.y - 0.07, 0.01), V(at.x * 0.85, at.y - 0.045, out * 0.7), at], 0.0017, 0.0013, stalk, 0.35, 0.2)
    w.disc(at, up.addScaledVector(face, -up.dot(face)).normalize(), face, 0.023 + 0.022 * w.rnd(), tone, 0.3 + 0.7 * smooth((out - 0.03) / 0.09), 0.3, {
      rim: 13,
      cup: 0.08,
      kind: Kind.palmate,
      cut: 0.07,
    })
  }
  // Few flowers are left: A47177 shows none and A47960S a handful of orange dots.
  for (let i = 0; i < 2; i++) {
    if (w.part(2, i) >= 1) continue
    if (w.rnd() > 0.06) continue
    const at = V(w.jit(0.17), 0.08 + 0.3 * w.rnd(), 0.17)
    const c: Rgb = w.rnd() < 0.5 ? [0.62, 0.21, 0.04] : [0.3, 0.035, 0.02]
    w.floret(at, V(w.jit(0.6), 0.2, 1).normalize(), 0.024 + 0.006 * w.rnd(), c, 1, 0.4, { wide: 0.95, curl: 0.7 })
  }
}
