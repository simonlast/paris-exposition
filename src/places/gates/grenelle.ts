import { Form, type XYZ } from '../cours/form.ts'
import { both, turnstile } from './parts.ts'

// The two gates on the rue de Grenelle, by Alfred Levard. Plan II of the
// official report sets out the four pedestals, the piers and the turnstiles.
// The look comes from Levard's own drawing, and the heights of the pedestals
// from pc-esplanade-day, which shows all four from the roof of the Invalides.
// The drawing puts a tall pair of figures on each. The photograph has a slim
// upright form there, too small to make out.
// Middle of the road, in the plane of the piers, with the street at +z.
export function porteGrenelle(seed: number) {
  const f = new Form(seed),
    render = 0xd9d2c4,
    trim = 0xe6dfd1,
    iron = 0x26282a,
    top = 2.72
  // Piers either side of each footway.
  const pier = (l: number, r: number) => {
    const w = r - l,
      x = (l + r) / 2
    f.use('stone', 0xb3ada0)
    f.box(x, 0, 0, w + 0.06, 0.28, 0.52, 0.02)
    f.use('plaster', render)
    f.box(x, 0.28, 0, w, top - 0.42, 0.44, 0.02)
    f.use('plaster', trim)
    f.box(x, top - 0.14, 0, w + 0.12, 0.07, 0.56, 0.015)
    f.box(x, top - 0.07, 0, w + 0.05, 0.07, 0.49, 0.015)
    // Framed panel below the cap, on both faces.
    for (const s of both) {
      const z = s * 0.235
      f.box(x, 2.38, z, w - 0.16, 0.05, 0.05, 0.01)
      f.box(x, 1.82, z, w - 0.16, 0.05, 0.05, 0.01)
      for (const e of both) f.box(x + e * (w / 2 - 0.105), 1.87, z, 0.05, 0.51, 0.05, 0.01)
      f.box(x, 1.98, s * 0.225, w - 0.44, 0.29, 0.04, 0.012)
    }
  }
  // Wrought leaf: square bars in panels, each with a lozenge and four curls.
  const leaf = (l: number, r: number, h: number) => {
    const w = r - l
    f.use('metal', iron)
    for (const x of [l + 0.025, r - 0.025]) f.box(x, 0.04, 0, 0.05, h, 0.05, 0.006)
    const rows = 4,
      cols = Math.max(1, Math.round(w / 0.55)),
      a = (w - 0.05) / cols,
      b = (h - 0.06) / rows
    for (let j = 0; j <= rows; j++) f.box((l + r) / 2, 0.05 + j * b, 0, w - 0.05, 0.035, 0.04)
    for (let i = 0; i < cols; i++) {
      const x = l + 0.025 + (i + 0.5) * a
      if (i) f.box(x - a / 2, 0.05, 0, 0.03, h - 0.05, 0.035)
      for (let j = 0; j < rows; j++) {
        const y = 0.0675 + (j + 0.5) * b,
          p: XYZ[] = [
            [x - a / 2, y, 0],
            [x, y - b / 2, 0],
            [x + a / 2, y, 0],
            [x, y + b / 2, 0],
          ]
        for (let k = 0; k < 4; k++) f.bar(p[k], p[(k + 1) % 4], 0.02, 0.028)
        f.box(x, y - b / 2, 0, 0.018, b, 0.02)
        for (const s of both)
          for (const t of both) {
            const curl: XYZ[] = []
            for (let k = 0; k <= 9; k++) {
              const q = (k / 9) * 4.9,
                R = 0.085 * (1 - 0.13 * q)
              curl.push([
                x + s * (0.03 + 0.085 - R * Math.cos(q)),
                y + t * (0.02 + R * Math.sin(q) + 0.03),
                0,
              ])
            }
            f.tube(curl, 0.0075, 5)
          }
      }
    }
  }
  for (const s of both) {
    const span = (a: number, b: number) => [Math.min(s * a, s * b), Math.max(s * a, s * b)] as const
    pier(...span(2.65, 3.95))
    pier(...span(6.45, 7.95))
    // The footway stands open: its leaf is folded back against the inner pier.
    f.at(s * 6.4, 0, -0.2, s * 82, () => leaf(...span(0, -2.4), 2.25))
    // Half of the road gate, shut.
    leaf(...span(0.02, 2.62), 2.4)
    // The plan draws a turnstile each side of the pedestal.
    turnstile(f, s * 3.95, 0, -1.05, 0)
    turnstile(f, s * 6.45, 0, -1.05, 90)
    // Stepped pedestal, set cornerwise.
    f.at(s * 5.17, 0, -2.15, 45, () => {
      const step = (y: number, w: number, h: number, colour = render) => {
        f.use('plaster', colour)
        f.box(0, y, 0, w, h, w, 0.03)
      }
      f.use('stone', 0xb3ada0)
      f.box(0, 0, 0, 2.12, 0.3, 2.12, 0.03)
      step(0.3, 1.88, 3.3)
      step(3.6, 2.04, 0.2, trim)
      // The plan thickens the four corners.
      f.use('plaster', render)
      for (const i of both) for (const j of both) f.box(i * 0.85, 0.3, j * 0.85, 0.34, 3.3, 0.34, 0.02)
      // Two smaller blocks and a tall fluted finial. In pc-esplanade-day it is
      // about 40 pixels of light and dark: a slender pair, narrowing upwards to
      // one round head. The flutes are inferred.
      step(3.8, 1.3, 0.84)
      step(4.64, 0.78, 0.86)
      step(5.5, 0.62, 0.1, trim)
      f.use('plaster', trim)
      f.lathe(
        0,
        0,
        [
          [5.6, 0.31],
          [5.72, 0.29],
          [6.7, 0.235],
          [7.24, 0.205],
          [7.36, 0.22],
          [7.52, 0.215],
          [7.66, 0.15],
          [7.73, 0.05],
          [7.74, 0],
        ],
        48,
        0.13,
        8,
      )
    })
  }
  return f
}
