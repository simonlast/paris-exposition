import type * as T from 'three'
import { Finish, type Mass } from './mass.ts'

// The front of the amusement park on the left bank, west of the Pont des
// Invalides. A48036S shows it from that bridge, A73796X from further along, and
// A45420S gives its line and height behind the carousel. It is only ever seen
// from across the bridge. Local x runs along the front, z out over the quay.
const lime = 0xdcd5c6,
  pale = 0xe8e2d4,
  shade = 0xb9b1a2,
  hole = 0x5d564b,
  dark = 0x2e2b28,
  cloth = 0x9a9184
const pitch = 6.1,
  bays = 36
const floor = 0.35

type P = T.Vector3Tuple
// A strip along a line in the plane of the wall.
function stroke(
  m: Mass,
  a: [number, number],
  b: [number, number],
  wide: number,
  z: number,
  color: number,
) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    l = Math.hypot(dx, dy) || 1
  const x = (-dy / l) * (wide / 2),
    y = (dx / l) * (wide / 2)
  m.quad(
    [a[0] + x, a[1] + y, z],
    [a[0] - x, a[1] - y, z],
    [b[0] - x, b[1] - y, z],
    [b[0] + x, b[1] + y, z],
    color,
  )
}
// Pierced plaster: a fan of leaves over a rail, with a pointed drop below.
function pierced(m: Mass, y: number, wide: number, high: number) {
  const w = wide / 2
  m.quad([-w, y, 0.03], [w, y, 0.03], [w, y + high, 0.03], [-w, y + high, 0.03], hole)
  for (let row = 0; row < 3; row++) {
    const r = high * (0.38 + row * 0.27)
    for (let i = 0; i <= 8; i++) {
      const a = (i / 8) * Math.PI
      const [c, s] = [Math.cos(a), Math.sin(a)]
      const inner = r - high * 0.2
      const end: [number, number] = [
        Math.max(-w, Math.min(w, r * c * 1.15)),
        Math.min(y + high, y + r * s),
      ]
      stroke(m, [inner * c * 0.9, y + inner * s * 0.9], end, 0.07, 0.06, pale)
      if (i)
        stroke(
          m,
          [
            Math.max(-w, Math.min(w, r * Math.cos(a - Math.PI / 8) * 1.15)),
            Math.min(y + high, y + r * Math.sin(a - Math.PI / 8)),
          ],
          end,
          0.06,
          0.07,
          pale,
        )
    }
  }
  m.box(0, y - 0.14, 0.07, wide + 0.2, 0.14, 0.14, pale)
  for (const s of [-1, 1]) stroke(m, [s * w * 0.75, y - 0.14], [0, y - 0.85], 0.12, 0.05, pale)
  stroke(m, [0, y - 0.14], [0, y - 0.8], 0.14, 0.06, shade)
}
function bay(m: Mass, i: number) {
  const wide = 3.7
  // The wall of the tall bay, two pilasters with a dark inlaid line.
  m.box(0, 0, -0.3, pitch, 5.55, 0.6, lime)
  for (const s of [-1, 1]) {
    m.box((s * wide) / 2, 0, 0.1, 0.55, 5.85, 0.25, pale)
    for (let k = 0; k < 6; k++)
      m.box((s * wide) / 2 + 0.03, 3.45 + k * 0.38, 0.23, 0.05, 0.24, 0.01, hole)
    m.box(s * (wide / 2 + 0.02), 5.75, 0.16, 0.95, 0.34, 0.5, pale)
    m.box(s * (wide / 2 + 0.02), 5.85, 0.42, 0.3, 0.14, 0.02, hole)
  }
  // The bowed cornice.
  const n = 8,
    r = (t: number): [number, number] => [(t - 0.5) * (wide + 0.9), 6.02 + 0.62 * Math.sin(Math.PI * t)]
  for (let k = 0; k < n; k++) {
    const [a, b] = [r(k / n), r((k + 1) / n)]
    const front: P[] = [
      [a[0], a[1] - 0.2, 0.42],
      [b[0], b[1] - 0.2, 0.42],
      [b[0], b[1], 0.42],
      [a[0], a[1], 0.42],
    ]
    m.quad(front[0], front[1], front[2], front[3], pale)
    m.quad([a[0], a[1], 0.42], [b[0], b[1], 0.42], [b[0], b[1], -0.5], [a[0], a[1], -0.5], pale)
    m.quad(
      [b[0], b[1] - 0.2, 0.42],
      [a[0], a[1] - 0.2, 0.42],
      [a[0], a[1] - 0.2, 0],
      [b[0], b[1] - 0.2, 0],
      shade,
    )
    m.quad(
      [a[0], 5.4, 0.01],
      [b[0], 5.4, 0.01],
      [b[0], b[1] - 0.1, 0.01],
      [a[0], a[1] - 0.1, 0.01],
      lime,
    )
    m.quad([b[0], 5.4, -0.5], [a[0], 5.4, -0.5], [a[0], a[1], -0.5], [b[0], b[1], -0.5], shade)
  }
  pierced(m, 4.5, 2.3, 1.45)
  // The low bay beside it has a blind niche outlined in short dark marks.
  const x = pitch / 2
  for (let k = 0; k <= 8; k++) {
    const a = (k / 8) * Math.PI
    m.box(x + 0.85 * Math.cos(a), 4.0 + 0.75 * Math.sin(a), 0.01, 0.16, 0.06, 0.02, hole)
  }
  m.box(x, 3.3, 0.02, 0.8, 0.95, 0.05, pale)
  for (const s of [-1, 1]) stroke(m, [x + s * 0.42, 4.2], [x, 4.62], 0.07, 0.05, hole)
  // Doors and shop windows, under awnings at the near end.
  const awning = i < 6
  m.box(0, 0, 0.03, 2.4, awning ? 1.95 : 2.5, 0.06, i % 3 === 1 && !awning ? shade : dark)
  m.box(x, 0, 0.03, 1.3, 2.05, 0.06, i % 2 ? dark : hole)
  if (awning) {
    const [h, o] = [3.2, 1.9]
    m.quad(
      [-pitch / 2, h - 1.15, o],
      [pitch / 2 - 0.05, h - 1.15, o],
      [pitch / 2 - 0.05, h, 0.1],
      [-pitch / 2, h, 0.1],
      cloth,
    )
    m.quad(
      [pitch / 2, h - 1.17, o],
      [-pitch / 2, h - 1.17, o],
      [-pitch / 2, h - 0.02, 0.1],
      [pitch / 2, h - 0.02, 0.1],
      shade,
    )
  } else m.box(0, 2.65, 0.05, 2.5, 0.5, 0.1, i % 2 ? hole : pale)
}
// The deck hangs out over the quay behind a pierced fascia, on raking struts.
function deck(m: Mass, i: number) {
  const out = i < 4 ? 3.4 : 4.6
  m.box(0, -0.25, out / 2, pitch, 0.25, out, shade)
  m.box(0, 1.02, out - 0.05, pitch, 0.1, 0.12, pale)
  for (let k = 0; k < 13; k++) m.box((k / 13 - 0.46) * pitch, 0, out - 0.05, 0.1, 1.02, 0.08, pale)
  m.quad(
    [-pitch / 2, -1.3, out],
    [pitch / 2, -1.3, out],
    [pitch / 2, -0.1, out],
    [-pitch / 2, -0.1, out],
    hole,
  )
  for (const y of [-1.3, -0.16]) m.box(0, y, out + 0.02, pitch, 0.13, 0.06, pale)
  for (let k = 0; k < 6; k++) {
    const x = (k / 6 - 0.5) * pitch + 0.5
    for (const s of [-1, 1]) {
      stroke(m, [x - s * 0.5, -1.2], [x + s * 0.5, -0.15], 0.11, out + 0.03, pale)
      stroke(m, [x - 0.5 * s, -0.68], [x, s > 0 ? -1.2 : -0.15], 0.1, out + 0.04, pale)
    }
  }
  m.box(-pitch / 2, -1.3, out + 0.03, 0.3, 1.25, 0.08, pale)
  for (const s of [0.25, 0.75]) {
    const x = (s - 0.5) * pitch
    for (const w of [-0.09, 0.09])
      m.quad(
        [x + w, -6.4, 0.2],
        [x + w, -6.4, 0.5],
        [x + w, -1.2, out - 0.3],
        [x + w, -1.2, out - 0.6],
        w > 0 ? dark : hole,
      )
    m.quad(
      [x - 0.09, -6.4, 0.5],
      [x + 0.09, -6.4, 0.5],
      [x + 0.09, -1.2, out - 0.3],
      [x - 0.09, -1.2, out - 0.3],
      hole,
    )
  }
}
// Slender towers stand behind the wall, some of them bare timber at the back.
function turret(m: Mass, x: number, top: number) {
  m.box(x, 5, -0.9, 1.5, top - 5.4, 1.4, lime)
  m.box(x, top - 0.45, -0.85, 1.9, 0.2, 1.7, pale)
  m.box(x, top - 0.25, -0.85, 1.3, 0.25, 1.5, pale)
  m.box(x, top - 1.9, -0.18, 0.4, 0.7, 0.05, hole)
}
// Curved ribs over a hall about two thirds of the way along.
function vault(m: Mass, x: number) {
  const n = 12
  for (let k = 0; k < n; k++) {
    const [a, b] = [k, k + 1].map((q) => (q / n) * Math.PI)
    const at = (q: number, r: number, z: number): P => [
      x + r * 6.4 * Math.cos(q),
      4.5 + r * 5.4 * Math.sin(q),
      z,
    ]
    m.quad(at(b, 1, -2), at(a, 1, -2), at(a, 1, -14), at(b, 1, -14), shade)
    m.quad(at(a, 1, -2), at(b, 1, -2), at(b, 0.86, -2), at(a, 0.86, -2), pale)
    m.quad(at(a, 0.86, -2.3), at(b, 0.86, -2.3), [x, 4.5, -2.3], [x, 4.5, -2.3], shade)
  }
}
export function attractions(m: Mass) {
  // In the frame of the bank, 4 m in from its edge, looking to the river.
  m.at(0, 0, 56, -5.71059, () => {
    m.at(-248, floor, 4, 180, () => {
      for (let i = 0; i < bays; i++)
        m.at((i + 0.5) * pitch, 0, 0, 0, () => {
          bay(m, i)
          deck(m, i)
        })
      const end = bays * pitch
      m.box(end / 2, 0, -7.5, end, 5.2, 13.8, lime, Finish.stone, Finish.lead)
      for (const [x, top] of [
        [32, 9.2], [51, 8.9], [58, 8], [76, 8.4], [92, 8.6], [104, 7.9],
        [121, 8.5], [138, 8.1], [152, 8.6], [170, 8], [188, 8.4], [206, 8.2],
      ]) turret(m, x, top) // prettier-ignore
      vault(m, 86)
    })
  })
}
