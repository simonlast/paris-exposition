// The glass fountain in Nancy's hall, read from A47973, the only plate that shows it: a lobed
// foot, two drums, and on top a ring of tall uprights round slim posts, with daylight between
// them. The uprights are cast glass, fluted, with a pointed round head. The far side repeats
// the near one.
import * as T from 'three'
import { fuse, painted, sheet, slab, turned } from '../../kit/southKit.ts'
import { mix, noise } from './plumet.ts'

const body = 0x5d5f66,
  ledge = 0x505259

// One upright, w wide: three flutes with ribs between them, and a head like a pointed arch.
function upright(w: number, tall: number, deep: number) {
  const arch = 0.95 * w
  const wide = (y: number) => {
    const t = Math.max(0, (y - (tall - arch)) / arch)
    return (w / 2) * Math.sqrt(Math.max(0, 1 - t ** 1.7))
  }
  return sheet(
    12,
    16,
    (u, v) => {
      // Rows close up toward the head, where the outline turns.
      const y = tall * (1 - (1 - v) ** 1.6),
        half = wide(y),
        q = 2 * u - 1
      const flute = 0.5 + 0.5 * Math.cos(q * 3 * Math.PI)
      const rim = Math.min(1, (1 - Math.abs(q)) * 5)
      const round = Math.sqrt(Math.max(0, 1 - 0.75 * q * q))
      const top = Math.min(1, (tall - y) / (0.4 * w))
      return [q * half, y, deep * (round - 0.2 * flute * rim) * Math.sqrt(top)]
    },
    (x, y) => mix(0x9599a0, 0xc5c9cc, 0.25 + 0.6 * noise(y * 7 + 3, x * 40)),
  )
}

export function nancyFountain() {
  const parts: T.BufferGeometry[] = [
    turned(
      [
        [1.53, 0],
        [1.53, 0.05],
        [1.46, 0.07],
      ],
      64,
      0x8f8c84,
    ),
    // A waisted cushion runs up from the lobes to the first stage.
    turned(
      [
        [1.36, 0.24],
        [1.24, 0.31],
        [1.17, 0.38],
        [1.13, 0.47],
        [1.13, 0.52],
        [0.8, 0.53],
      ],
      64,
      0x6b6b70,
    ),
  ]
  const lobes = 20
  for (let i = 0; i < lobes; i++)
    parts.push(
      painted(
        new T.SphereGeometry(0.245, 14, 10)
          .scale(1, 0.56, 1.05)
          .translate(0, 0.17, 1.24)
          .rotateY((i / lobes) * 2 * Math.PI),
        i % 2 ? 0x6d6d72 : 0x65656a,
      ),
    )
  const ring = (n: number, w: number, tall: number, y: number, foot: number, head: number) => {
    for (let i = 0; i < n; i++)
      parts.push(
        upright(w, tall, 0.055)
          .rotateX(-Math.atan2(foot - head, tall))
          .translate(0, y, foot)
          // One of them faces the avenue.
          .rotateY((i / n) * 2 * Math.PI - Math.PI / 2),
      )
  }
  // The two drums, each under a ledge.
  for (const [y, h, r, over, n, w, tall] of [
    [0.52, 0.7, 0.86, 0.9, 15, 0.165, 0.55],
    [1.22, 0.75, 0.74, 0.79, 10, 0.16, 0.56],
  ]) {
    parts.push(
      turned(
        [
          [r + 0.05, y],
          [r, y + h - 0.17],
          [over - 0.015, y + h - 0.15],
          [over, y + h - 0.13],
          [over, y + h - 0.015],
          [over - 0.015, y + h],
          [0, y + h + 0.002],
        ],
        60,
        (_x, at) => (at > y + h - 0.16 ? ledge : body),
      ),
    )
    ring(n, w, tall, y, r + 0.06, r + 0.015)
  }
  // The open stage. Its head is a band that the uprights lean on.
  const y = 1.97,
    head = 3.24
  ring(8, 0.27, 1.2, y, 0.565, 0.475)
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * 2 * Math.PI - Math.PI / 2
    // Slim posts between the uprights, with a slit of daylight on either side.
    parts.push(slab(0, y, 0.4, 0.085, head - y - 0.3, 0.07, body).rotateY(a))
  }
  parts.push(
    turned(
      [
        [0.3, head - 0.36],
        [0.455, head - 0.36],
        [0.44, head - 0.02],
        [0.475, head - 0.01],
        [0.475, head + 0.01],
        [0, head + 0.03],
      ],
      40,
      body,
    ),
  )
  return fuse(...parts)
}
