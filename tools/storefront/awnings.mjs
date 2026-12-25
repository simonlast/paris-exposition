// The two canvases of the bridge's awnings, hung as real cloth between the roller above
// the window and the bar in front: one wound out slack, one drawn tight with a valance.
//   node awnings.mjs        hangs both and writes src/places/bridge/shops/awningCloth.ts
import { writeFileSync } from 'node:fs'
import { fall, stuffs } from './drape.mjs'

const wide = 3.654,
  // Breadths of canvas sewn side by side.
  breadths = 6,
  slope = 24,
  valance = 4
const canvases = {
  // slack: how much longer the cloth is than the way down, in parts of it. The threads give
  // some two parts in a hundred under their weight, so the tight one is cut short. uneven: how much
  // of that differs from place to place, as it winds unevenly on the roller.
  loose: { drop: 1.32, reach: 1.6, slack: 0.0095, uneven: 0.006, hang: 0, seed: 31 },
  taut: { drop: 1.48, reach: 1.55, slack: -0.021, uneven: 0.003, hang: 0.2, seed: 7 },
}

function hang({ drop, reach, slack, uneven, hang, seed }) {
  const long = Math.hypot(drop, reach),
    rows = slope + (hang ? valance : 0),
    bar = slope / rows
  const wander = (u) =>
    0.5 * Math.sin(5.1 * u + seed) +
    0.3 * Math.sin(11.7 * u + 2 * seed) +
    0.2 * Math.sin(23 * u + 3 * seed)
  // A seam is four layers thick and draws up a little as it is sewn, and so does a hem.
  const seam = (u) => Math.exp(-((((u * breadths + 0.5) % 1) - 0.5) ** 2) / 0.004)
  const down = (u, v) => {
    const t = Math.min(1, v / bar)
    const cloth = long * (1 + slack + uneven * wander(u) - 0.0022 * seam(u))
    return t * cloth + Math.max(0, (v - bar) / (1 - bar || 1)) * hang
  }
  const start = (u, v) => {
    const t = Math.min(1, v / bar),
      below = Math.max(0, down(u, v) - down(u, bar))
    return [
      (u - 0.5) * wide,
      -drop * t - 0.05 * Math.sin(Math.PI * t) - below,
      reach * t + (below ? 0.022 : 0),
    ]
  }
  const state = fall(
    {
      stuff: stuffs.canvas,
      panels: [{ nx: 48, ny: rows, cut: (u, v) => [u * wide, down(u, v)], start }],
    },
    {
      hold: (_p, u, v) => {
        if (v === 0) return [(u - 0.5) * wide, 0, 0]
        if (Math.abs(v - bar) < 1e-6) return [(u - 0.5) * wide * 0.998, -drop, reach]
        return null
      },
      solids: [
        (_x, y, z, n) => {
          const [a, b] = [y + drop, z - reach + 0.002]
          const d = Math.hypot(a, b) || 1e-9
          n[0] = 0
          n[1] = a / d
          n[2] = b / d
          return y < -drop - 0.02 ? d - 0.018 : 1
        },
      ],
      stages: [
        { seconds: 1.6, sub: 30 },
        { seconds: 1, sub: 50 },
      ],
      seed,
      log: true,
    },
  )
  const { P } = state,
    nx = 96,
    ny = rows * 2
  const at = (i, j) => P.slice(3 * (j * (nx + 1) + i), 3 * (j * (nx + 1) + i) + 3)
  const values = []
  for (let j = 0; j <= ny; j += 2)
    for (let i = 0; i <= nx; i++) {
      const [, y, z] = at(i, j)
      values.push(Math.round((y / drop) * 16000), Math.round((z / reach) * 16000))
    }
  for (const i of [0, 24, 48, 52, 72])
    console.log(i, [6, 12, 18, 24].map((j) => at(i, 2 * j).map((x) => x.toFixed(3)).join(' ')).join(' | '), (at(i, slope)[1] + drop / 2).toFixed(3)) // prettier-ignore
  return Buffer.from(Int16Array.from(values).buffer).toString('base64')
}
const text = Object.entries(canvases).map(([name, c]) => `export const ${name} =\n  '${hang(c)}'\n`)
writeFileSync(
  new URL('../../src/places/bridge/shops/awningCloth.ts', import.meta.url),
  `// Made by tools/storefront/awnings.mjs: down and out for each point of a canvas, 97 across,\n// in 16000ths of the drop and the reach. Don't edit.\n${text.join('')}`,
)
