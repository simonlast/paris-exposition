// The white coat and circular cape at Fourrures MAX (CNAM-XI-23) as real cloth, in the
// frame of the figure: x to her left, y up, z forward, floor between her feet. The coat
// is straight, with one line of braid. The cape is cut in a circle, hangs from a fur
// collar and falls over her raised left forearm.
import { capsule, egg } from './figure.mjs'
import { V } from './cloth.mjs'
import { fall, sampled, solid, stuffs, tangles } from './drape.mjs'
import { at, clamp, count, cut, ease, finish, mix, table, tau } from './tailor.mjs'

export function whiteCape({ stages = 2, seed = 1, log } = {}) {
  // ---- Coat
  const straight = (u, v) => {
    const a = tau * u - Math.PI,
      r = 0.05 + 0.148 * Math.min(1, v * 5.5) ** 0.7 + 0.034 * v
    return at(r, a, 1.495 - 1.185 * v ** 1.04, 0.66 + 0.1 * v)
  }
  const wool = cut(straight, [24, 48], (v) => 1 + 0.03 * v, log)
  const body = (x, y, z) =>
    Math.min(
      egg(V(0, 1.3, 0), V(0.2, 0.17, 0.12))(V(x, y, z)),
      egg(V(0, 1.03, -0.005), V(0.165, 0.2, 0.125))(V(x, y, z)),
      egg(V(0, 0.8, -0.005), V(0.175, 0.2, 0.13))(V(x, y, z)),
    )
  const low = [-0.62, 0.15, -0.55],
    high = [0.62, 1.62, 0.55]
  const trunk = sampled(body, low, high, 0.014)
  const times = [
    { seconds: 1.6, sub: 14 },
    { seconds: 0.8, sub: 20 },
  ].slice(0, stages)
  const coatFall = fall(
    {
      stuff: stuffs.wool,
      panels: [
        {
          nx: count(wool.across, 0.036),
          ny: count(wool.long, 0.04),
          cut: (u, v) => table(wool.flat, v, u),
          start: (u, v) => {
            const a = tau * u - Math.PI,
              p = table(wool.net, v, u)
            const wave = 1 + 0.02 * v * Math.cos(6 * a + 0.5)
            return [p[0] * wave, p[1], p[2] * wave]
          },
        },
      ],
      seams: [
        [
          [0, 'left'],
          [0, 'right'],
        ],
      ],
    },
    {
      solids: [solid(trunk)],
      hold: (_k, u, v) => (v === 0 ? straight(u, 0) : null),
      stages: times,
      seed: 17 + seed,
      log,
    },
  )

  // ---- Cape
  // Its two front edges stand 45 and 30 degrees off the middle.
  const open = [0.78, 0.52]
  const angle = (u) => open[1] + (tau - open[0] - open[1]) * u
  const elbow = V(0.29, 1.17, 0),
    wrist = V(0.13, 0.99, 0.215)
  const arm = [
    capsule(elbow, wrist, 0.052, 0.04),
    capsule(V(0.15, 1.385, -0.01), elbow, 0.055, 0.05),
    capsule(V(-0.15, 1.385, -0.01), V(-0.235, 1.05, -0.02), 0.055, 0.048),
  ]
  // She wears the coat beneath it: its own girth at every height.
  const under = sampled(
    (x, y, z) => {
      const v = clamp((1.495 - y) / 1.185)
      const r = 0.05 + 0.148 * Math.min(1, v * 5.5) ** 0.7 + 0.034 * v + 0.012
      const k = 0.66 + 0.1 * v
      const p = V(x, y, z)
      const tube = Math.max((Math.hypot(x, z / k) - r) * 0.7 - 0.004, y - 1.5, 0.29 - y)
      return Math.min(tube, ...arm.map((f) => f(p) - 0.006))
    },
    low,
    high,
    0.012,
  )
  const held = 0.6
  const over = [0.145, 1.045, 0.262]
  const shape = (u, v) => {
    const a = angle(u)
    const r = 0.082 + 0.165 * Math.min(1, v * 5) ** 0.75 + 0.24 * v
    // Wider on the side where her arm lifts it.
    const wide = 1 + 0.16 * Math.exp(-(((a - 1.35) / 0.7) ** 2)) * ease(v * 3)
    const p = at(r * wide, a, 1.49 - 1.12 * v ** 1.05, 0.72 + 0.16 * v)
    const e = Math.exp(-((u / 0.075) ** 2))
    const neck = at(0.082, open[1], 1.49, 0.72)
    const t = v / held
    const edge =
      t < 1
        ? neck.map((x, c) => mix(x, over[c], t) + (c === 2 ? 0.1 * Math.sin(Math.PI * t) : 0))
        : [over[0] + 0.02 * (t - 1), over[1] - 1.7 * (v - held), over[2] + 0.02]
    return p.map((x, c) => mix(x, edge[c], e))
  }
  const circle = cut(shape, [30, 72], (v) => 1.02 + 0.55 * v, log)
  const plies = 9
  const capeFall = fall(
    {
      stuff: stuffs.velvet,
      panels: [
        {
          nx: count(circle.across, 0.036),
          ny: count(circle.long, 0.036),
          cut: (u, v) => table(circle.flat, v, u),
          start: (u, v) => {
            const a = angle(u),
              p = table(circle.net, v, u)
            const deep = 0.05 * v ** 1.3 * (1 - Math.cos(tau * plies * u + 0.7 * Math.sin(5 * u + seed)))
            return [p[0] + deep * Math.sin(a), p[1], p[2] + deep * Math.cos(a)]
          },
        },
      ],
    },
    {
      solids: [solid(under)],
      hold: (_k, u, v) =>
        v === 0 || (u < 0.012 && Math.abs(v - held) < 0.02) ? table(circle.net, v, u) : null,
      stages: times.map((t) => ({ ...t, seconds: 1.5 * t.seconds })),
      seed: 31 + seed,
      log,
    },
  )
  // Where the cape covers it, the coat lies a finger deeper.
  const coat = finish(coatFall, 14000, (P) => {
    for (let i = 0; i < P.length; i += 3) {
      const a = Math.atan2(P[i], P[i + 2]),
        l = Math.hypot(P[i], P[i + 2])
      const deep = 0.02 * clamp((Math.max(a - open[1] + 0.1, -a - open[0] + 0.1) + 0.02) / 0.12)
      P[i] *= 1 - deep / l
      P[i + 2] *= 1 - deep / l
    }
  })
  const cape = finish(capeFall, 26000)
  if (log) console.log(tangles(coat.fine).length, tangles(cape.fine).length, 'points caught')
  return { coat, cape, under }
}
