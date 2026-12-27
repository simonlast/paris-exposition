import type { Form, XYZ } from '../cours/form.ts'

// The glazed tubs beside the fountain, from the museum's larger scan of A46152S: a bowl of eight
// sides on a plinth of eight sides. Scallops hang below its rolled rim, beads run round the
// shoulder, every second side has a framed panel in relief and the foot has a slot in each side.
// The scene in the panels is known only as a low bank with something slender leaning over it.
const glaze = 0x798693,
  pale = 0x8a959e,
  deep = 0x5e6b77,
  plinth = 0xe6ded0
const eighth = Math.PI / 4,
  // From a corner to the middle of a side.
  flat = Math.cos(eighth / 2)
/** Where the earth lies. index.ts puts it in. */
export const vesselSoil = 0.89

export function glazedTub(f: Form, x: number, z: number, turn: number) {
  f.at(x, 0, z, turn, () => {
    const corner = (i: number, r: number, y: number): XYZ => {
      const a = (i + 0.5) * eighth
      return [r * Math.sin(a), y, r * Math.cos(a)]
    }
    const bead = (u: number, y: number, z: number, r: number) => {
      const row = (k: number, out: number) =>
        Array.from({ length: 7 }, (_, i): XYZ => {
          const a = (i * 2 * Math.PI) / 7
          return [u + r * k * Math.cos(a), y + r * k * Math.sin(a), z + r * out]
        })
      const [foot, crown] = [row(1, 0), row(0.68, 0.7)]
      foot.forEach((p, i) => {
        const j = (i + 1) % 7
        f.quad(p, foot[j], crown[j], crown[i])
        f.tri(crown[i], crown[j], [u, y, z + r])
      })
    }
    const turned = (profile: number[][]) => {
      for (let k = 1; k < profile.length; k++)
        for (let i = 0; i < 8; i++) {
          const [[r, y], [R, Y]] = [profile[k - 1], profile[k]]
          f.quad(corner(i, r, y), corner(i + 1, r, y), corner(i + 1, R, Y), corner(i, R, Y))
        }
    }
    f.use('plaster', plinth)
    turned([
      [0.4, 0],
      [0.4, 0.372],
      [0.392, 0.38],
      [0, 0.38],
    ])
    f.use('glaze', deep)
    turned([
      [0.33, 0.38],
      [0.33, 0.396],
      [0.312, 0.404],
      [0.3, 0.455],
      [0.318, 0.47],
      [0.3, 0.48],
    ])
    f.use('glaze', glaze, 0.92)
    turned([
      [0.3, 0.48],
      [0.352, 0.498],
      [0.392, 0.532],
      [0.412, 0.578],
    ])
    f.use('glaze', glaze)
    turned([
      [0.412, 0.578],
      [0.42, 0.583],
      [0.42, 0.597],
      [0.414, 0.602],
      [0.424, 0.795],
    ])
    f.use('glaze', pale)
    turned([
      [0.424, 0.795],
      [0.43, 0.8],
      [0.43, 0.812],
      [0.42, 0.82],
      [0.404, 0.872],
      [0.384, 0.905],
      [0.36, 0.925],
      [0.34, 0.93],
      [0.325, 0.924],
      [0.32, 0.88],
    ])
    for (let i = 0; i < 8; i++)
      f.at(0, 0, 0, i * 45, () => {
        // Beads on the shoulder.
        const side = 2 * 0.428 * Math.sin(eighth / 2)
        f.use('glaze', pale)
        for (let k = 0; k < 11; k++)
          bead(((k + 0.5) / 11 - 0.5) * side, 0.806, 0.43 * flat - 0.001, 0.0108)
        // Scallops, each a rope hung between two points of the rim.
        const leaning = (y: number) => {
          const t = (y - 0.82) / 0.052
          return (0.42 - 0.016 * t) * flat
        }
        const wide = (2 * 0.4 * Math.sin(eighth / 2)) / 4
        for (let k = 0; k < 4; k++) {
          const at = (t: number): XYZ => {
            const y = 0.872 - 0.036 * Math.sin(Math.PI * t)
            return [(k - 2 + t) * wide, y, leaning(y) + 0.002]
          }
          f.tube(
            [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => at(t)),
            0.006,
            5,
          )
        }
        // A dark slot in the foot.
        f.use('stone', 0x25282b)
        f.box(0, 0.42, 0.304 * flat, 0.075, 0.017, 0.012)
        if (i % 2) return
        const front = (y: number) => (0.414 + (0.01 * (y - 0.602)) / 0.193) * flat
        const [w, low, high] = [0.108, 0.632, 0.77]
        f.use('glaze', pale)
        const frame: XYZ[] = [
          [-w, low, front(low)],
          [w, low, front(low)],
          [w, high, front(high)],
          [-w, high, front(high)],
        ]
        frame.forEach((p, k) => f.tube([p, frame[(k + 1) % 4]], 0.0065, 6))
        // The bank and what leans over it.
        const bank = (u: number) => low + 0.012 + 0.02 * Math.sin(2.2 * u + 0.4) ** 2 + 0.018 * u
        const on = (u: number, y: number, out = 0.004): XYZ => [u * (w - 0.012), y, front(y) + out]
        f.tube(
          [-1, -0.6, -0.2, 0.2, 0.6, 1].map((u) => on(u, bank(u), 0)),
          0.011,
          6,
        )
        f.tube(
          [on(-0.55, bank(-0.5)), on(-0.1, 0.682), on(0.35, 0.716), on(0.62, 0.75)],
          (t) => 0.009 * Math.sin(Math.PI * (0.15 + 0.75 * t)),
          6,
        )
        f.tube([on(0.05, 0.69), on(0.3, 0.688), on(0.56, 0.7)], (t) => 0.007 * (1 - 0.7 * t), 5)
      })
  })
}
