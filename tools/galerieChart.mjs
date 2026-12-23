// Draw the gilded fascia of the Galerie des boutiques: colour and slope of one
// bay, from the same traced pieces the relief is built from.
//   node tools/galerieChart.mjs
import { spawnSync } from 'node:child_process'
import { bay, blade, field, pieces, tie, trellis } from '../src/galerie/scrolls.ts'
import { atlas } from '../src/galerie/atlas.ts'

const over = 2,
  W = atlas.width * over,
  H = atlas.height * over,
  k = W / bay
const height = new Float32Array(W * H),
  tone = new Float32Array(W * H * 3)
// How much of the light a crevice beside a raised piece still gets.
const soot = new Float32Array(W * H).fill(1)
// Slate in the plates, where the lacquer has the sky in it.
const slate = [0.058, 0.064, 0.082],
  lacquer = [0.032, 0.033, 0.04],
  gilt = [0.74, 0.62, 0.38],
  pale = [0.84, 0.75, 0.54],
  shade = [0.3, 0.2, 0.1],
  red = [0.36, 0.15, 0.07]
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  ease = (a, b, x) => {
    const t = clamp((x - a) / (b - a))
    return t * t * (3 - 2 * t)
  },
  mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)
const noise = (n) => {
  const s = Math.sin(n * 91.7) * 43758.5453
  return s - Math.floor(s)
}
for (let i = 0; i < W * H; i++) tone.set(lacquer, i * 3)
// Paint over a patch of one tile, in metres from its lower left corner. The
// painter returns height and colour, and the higher surface wins.
function patch(tile, u, y, ru, ry, wrap, paint, crevice) {
  const [tx, ty, tw, th] = tile.map((v) => v * over)
  const s = tile[4] ? tile[4] * over : k
  for (let j = Math.max(0, Math.floor((y - ry) * s)); j <= Math.min(th - 1, (y + ry) * s); j++)
    for (let i = Math.floor((u - ru) * s); i <= (u + ru) * s; i++) {
      if (!wrap && (i < 0 || i >= tw)) continue
      const at = paint((i + 0.5) / s, (j + 0.5) / s)
      const q = (ty + th - 1 - j) * W + tx + (((i % tw) + tw) % tw)
      if (!at) {
        if (crevice) soot[q] = Math.min(soot[q], crevice((i + 0.5) / s, (j + 0.5) / s))
        continue
      }
      if (at[0] < height[q]) continue
      soot[q] = 1
      height[q] = at[0]
      tone.set(at[1], q * 3)
    }
}
// Thin gilt rods with a round stud in every opening.
function lattice(tile, width, high, wrap) {
  patch(tile, width / 2, high / 2, width / 2, high / 2, wrap, (u, y) => {
    const row = y / trellis.bar,
      r = Math.abs(row - Math.round(row)) * trellis.bar
    const wear = 0.82 + 0.18 * noise(Math.floor(u / 0.04) + 57 * Math.round(row))
    if (r < 0.0075)
      return [
        0.012 * Math.sqrt(1 - (r / 0.0075) ** 2) + 0.006,
        mix(shade, gilt, 0.46 * wear * ease(0.0075, 0.003, r)),
      ]
    const col = u / trellis.peg - 0.5,
      a = (col - Math.round(col)) * trellis.peg,
      b = (row - Math.floor(row) - 0.5) * trellis.bar,
      d = Math.hypot(a, b) / 0.0135
    if (d < 1) return [0.016 * Math.sqrt(1 - d * d) + 0.002, mix(shade, gilt, 0.46 * ease(1, 0.45, d))]
    // The upright behind the studs.
    if (Math.abs(a) < 0.004) return [0.003, mix(lacquer, gilt, 0.35)]
    return null
  })
}
const main = atlas.fascia
lattice(main, bay, field.high - field.low, true)
patch(
  main,
  bay / 2,
  (tie.low + tie.high) / 2 - field.low,
  bay / 2,
  (tie.high - tie.low) / 2,
  true,
  () => [tie.level, slate],
)
for (const p of pieces()) {
  const y0 = p.y - field.low
  if (p.kind === 'leaf') {
    const cu = p.u + (p.du * p.length) / 2,
      cy = y0 + (p.dy * p.length) / 2,
      r = p.length / 2 + p.width
    const step = 0.027 + 0.004 * noise(p.seed)
    patch(main, cu, cy, r, r, true, (u, y) => {
      const a = (u - p.u) * p.du + (y - y0) * p.dy,
        b = -(u - p.u) * p.dy + (y - y0) * p.du,
        t = a / p.length
      if (t < 0 || t > 1) return null
      const v = y + field.low
      if (v > tie.low && v < tie.high && !(p.y > tie.low && p.y < tie.high)) return null
      const w = 0.5 * p.width * blade(t),
        s = b / w
      if (Math.abs(s) > 1) return null
      // Two sets of crossing veins make the net, a rib and a rim hold it.
      const net = (x) => {
        const f = x - Math.floor(x)
        return Math.abs(f - 0.5) * 2
      }
      const vein = Math.max(
        net((a + Math.abs(b) * 1.1) / step),
        net((a - Math.abs(b) * 1.1) / step + 0.5),
      )
      const line = Math.max(
        ease(0.62, 0.86, vein),
        ease(0.15, 0.06, Math.abs(s)),
        ease(0.7, 0.82, Math.abs(s)),
        ease(0.93, 0.97, t),
      )
      const h =
        p.seat +
        p.rise *
          (0.55 + 0.45 * Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.8)) *
          Math.sqrt(1 - 0.8 * s * s) +
        0.0042 * line +
        0.0002 * noise(p.seed)
      // No two leaves are gilded alike: olive, copper and clean gold side by
      // side, a few of them bright, each dark at the root and round its edge.
      const lot = noise(p.seed + 5)
      const cast = lot < 0.34 ? [0.62, 0.6, 0.4] : lot < 0.62 ? [0.74, 0.55, 0.42] : gilt
      const light =
        p.gain * (0.34 + 0.66 * noise(p.seed + 9) ** 1.5 + (noise(p.seed + 17) > 0.9 ? 0.25 : 0))
      const seated = ease(-0.05, 0.4, t) * ease(1, 0.9, Math.abs(s)) * 0.75 + 0.25
      const body = mix(mix(cast, shade, 0.62 - 0.3 * clamp(p.gain - 1)), red, clamp(p.red * 1.15))
      const veined = mix(body, mix(cast, pale, 0.3 + 0.4 * noise(p.seed)), line * (0.85 - 0.1 * p.red))
      return [h, veined.map((v) => Math.min(0.9, v * light * seated))]
    })
  } else if (p.kind === 'bead') {
    const r = Math.max(p.length, p.width)
    patch(
      main,
      p.u,
      y0,
      1.5 * r,
      1.5 * r,
      true,
      (u, y) => {
        const a = ((u - p.u) * p.du + (y - y0) * p.dy) / p.length,
          b = (-(u - p.u) * p.dy + (y - y0) * p.du) / p.width,
          d = a * a + b * b
        if (d > 1) return null
        const dome = Math.sqrt(1 - d)
        return [
          p.seat + p.rise * dome,
          mix(shade, mix(gilt, pale, 0.35 + 0.65 * noise(p.seed)), ease(0, 0.42, dome)),
        ]
      },
      (u, y) => {
        const d = Math.hypot(
          ((u - p.u) * p.du + (y - y0) * p.dy) / p.length,
          (-(u - p.u) * p.dy + (y - y0) * p.du) / p.width,
        )
        return 0.3 + 0.7 * ease(1, 1.5, d)
      },
    )
  }
}
// Stems last, as unbroken ribbons with a groove cut on either side.
{
  const stems = pieces().filter((p) => p.kind === 'stem')
  for (let i = 1; i < stems.length; i++) {
    const p = stems[i - 1],
      q = stems[i]
    if (q.length <= p.length) continue
    const l = Math.hypot(q.u - p.u, q.y - p.y),
      r = l / 2 + 0.03
    patch(main, (p.u + q.u) / 2, (p.y + q.y) / 2 - field.low, r, r, true, (u, y) => {
      const v = y + field.low
      const t = clamp(((u - p.u) * (q.u - p.u) + (v - p.y) * (q.y - p.y)) / (l * l))
      const d = Math.hypot(u - p.u - (q.u - p.u) * t, v - p.y - (q.y - p.y) * t) / p.width
      if (d > 1) return null
      if (
        v > tie.low &&
        v < tie.high &&
        (p.y > tie.high || q.y > tie.high || p.y < tie.low || q.y < tie.low)
      )
        return null
      return [p.rise * (0.55 + 0.45 * Math.sqrt(1 - d * d)), mix(shade, pale, ease(1, 0.6, d))]
    })
  }
}
// The trellis above each spray, and the small gold square on the ceiling with
// four volutes in low relief. The square's drawing is known only from the text.
const strip = atlas.strip
lattice(strip, strip[2] / strip[4], strip[3] / strip[4], false)
const sq = atlas.square,
  side = sq[2] / sq[4]
patch(sq, side / 2, side / 2, side / 2, side / 2, false, (u, y) => {
  const a = Math.abs(u / side - 0.5) * 2,
    b = Math.abs(y / side - 0.5) * 2,
    e = Math.max(a, b)
  if (e > 0.9) return [0.012, mix(gilt, shade, 0.2)]
  if (e > 0.84) return [0.002, shade]
  const x = a - 0.42,
    z = b - 0.42,
    r = Math.hypot(x, z),
    th = Math.atan2(z, x) / (2 * Math.PI)
  const c = r / 0.13 - th,
    f = Math.abs(c - Math.round(c)) * 2
  const on = r < 0.4 ? ease(0.75, 0.3, f) : 0
  return [0.004 + 0.008 * on, mix(mix(gilt, shade, 0.55), pale, on)]
})
// White grounds: flat, and fluted along the length of a petal.
const flat = atlas.plain.map((v) => v * over)
for (let j = -12; j < flat[3] + 12; j++)
  for (let i = -12; i < flat[2] + 12; i++) {
    const q = (flat[1] + j) * W + flat[0] + i
    height[q] = 0.02
    tone.set([1, 1, 1], q * 3)
  }
{
  const [px, py, pw, ph] = atlas.petal.map((v) => v * over)
  for (let j = -8; j < ph + 8; j++)
    for (let i = -8; i < pw + 8; i++) {
      const a = (i / pw) * 2 - 1,
        t = clamp(1 - j / ph)
      // Ribs fan from the root and fade toward the lip.
      const rib = Math.cos((a / (0.35 + 0.65 * t)) * 13)
      const q = (py + j) * W + px + i
      const mid = ease(0.09, 0.02, Math.abs(a))
      height[q] = 0.02 + 0.0016 * rib * (1 - 0.5 * t) + 0.002 * mid
      const v = 0.86 + 0.14 * ease(-1, 0.3, rib) - 0.12 * (1 - t) ** 2
      tone.set([v, v, v], q * 3)
    }
}
// Gentil and Bourdet's floor, from the description alone: large and small blue
// crowns with brown-red rays on cream, all extremely pale.
{
  const [mx, my, mw, mh, ms] = atlas.mosaic
  const n = mw * over,
    size = mw / ms,
    chip = size / 88
  const at = (u, y) => {
    let c = [0.8, 0.74, 0.62]
    for (const [cx, cy, r] of [
      [0.5, 0.5, 0.3],
      [0, 0, 0.15],
      [1, 0, 0.15],
      [0, 1, 0.15],
      [1, 1, 0.15],
    ]) {
      const dx = u / size - cx,
        dy = y / size - cy,
        d = Math.hypot(dx, dy) / r,
        a = Math.atan2(dy, dx)
      if (d < 1 && d > 0.52) c = [0.47, 0.56, 0.66]
      if (d < 0.52 && d > 0.12 && Math.abs((((a / Math.PI) * 8 + 16) % 1) - 0.5) < 0.17)
        c = [0.56, 0.36, 0.27]
      if (d >= 1.04 && d < 1.28 && Math.abs((((a / Math.PI) * 12 + 24) % 1) - 0.5) < 0.16)
        c = [0.6, 0.41, 0.31]
    }
    return c
  }
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const u = ((i + 0.5) / n) * size,
        y = ((j + 0.5) / n) * size
      const a = Math.floor(u / chip),
        b = Math.floor(y / chip),
        e = Math.min(u / chip - a, a + 1 - u / chip, y / chip - b, b + 1 - y / chip)
      const v = 0.9 + 0.2 * noise(a * 7.3 + b * 131.7),
        c = at((a + 0.5) * chip, (b + 0.5) * chip)
      const q = (my * over + j) * W + mx * over + i
      const g = ease(0.03, 0.14, e)
      height[q] = 0.02 + 0.0007 * g
      tone.set(
        mix(
          [0.5, 0.46, 0.39],
          c.map((x) => x * v),
          g,
        ),
        q * 3,
      )
    }
}
// Depth of shade from how far a point lies below its surroundings.
function blur(src, r) {
  let a = src
  for (const [n, m, sx, sy] of [
    [H, W, 1, W],
    [W, H, W, 1],
  ]) {
    const b = new Float32Array(W * H)
    for (let j = 0; j < n; j++) {
      let sum = 0
      const at = (i) => a[j * sy + clamp(i, 0, m - 1) * sx]
      for (let i = -r; i <= r; i++) sum += at(i)
      for (let i = 0; i < m; i++) {
        b[j * sy + i * sx] = sum / (2 * r + 1)
        sum += at(i + r + 1) - at(i - r)
      }
    }
    a = b
  }
  return a
}
const near = blur(blur(height, 7), 7),
  wide = blur(blur(height, 22), 22)
const w = atlas.width,
  h = atlas.height,
  out = new Uint8Array(w * h * 6)
const srgb = (x) => 255 * (x < 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055)
for (let j = 0; j < h; j++)
  for (let i = 0; i < w; i++) {
    const c = [0, 0, 0]
    let nx = 0,
      ny = 0
    for (let b = 0; b < over; b++)
      for (let a = 0; a < over; a++) {
        const x = i * over + a,
          y = j * over + b,
          q = y * W + x
        const ao =
          clamp(1 - 34 * Math.max(0, near[q] - height[q])) *
          clamp(1 - 16 * Math.max(0, wide[q] - height[q]), 0.35)
        for (let n = 0; n < 3; n++) c[n] += (tone[q * 3 + n] * (0.12 + 0.88 * ao) * soot[q]) / over ** 2
        const row = y * W,
          l = i * over + a - 1 < 0 ? row : q - 1,
          r = x + 1 >= W ? q : q + 1
        nx += (height[l] - height[r]) * k * 0.5
        ny += (height[Math.min(H - 1, y + 1) * W + x] - height[Math.max(0, y - 1) * W + x]) * k * 0.5
      }
    // Slopes of two thirds keep the highlights from breaking into sparks.
    const s = 0.66 / over ** 2
    nx *= s
    ny *= s
    const l = Math.hypot(nx, ny, 1)
    const o = (j * w + i) * 6
    for (let n = 0; n < 3; n++) out[o + n] = srgb(c[n]) + 0.5
    out[o + 3] = (nx / l) * 127 + 128
    out[o + 4] = (ny / l) * 127 + 128
    out[o + 5] = (1 / l) * 127 + 128
  }
const run = spawnSync(
  process.env.PYTHON || 'python3',
  [
    '-c',
    `
import sys,numpy as np
from PIL import Image
a=np.frombuffer(sys.stdin.buffer.read(),'u1').reshape(${h},${w},6)
Image.fromarray(a[...,:3].copy()).save('src/galerie/fascia.webp',quality=88,method=6)
Image.fromarray(a[...,3:].copy()).save('src/galerie/fascia-relief.webp',quality=86,method=6)
`,
  ],
  { input: out },
)
if (run.status !== 0) throw new Error(run.stderr.toString())
