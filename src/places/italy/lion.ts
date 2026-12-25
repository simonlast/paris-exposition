import * as T from 'three'
import { uvSpan } from '../cours/form.ts'

// The lion masks under the eaves. A45523S and A47919S agree on the shape: a mane
// as wide as the square behind it, a face that narrows to the chin, a muzzle
// that stands about 20 cm out with its underside in shade, and dark eyes. The
// locks are finer than the plates resolve, so their number is inferred.
const wide = 0.232,
  tall = 0.262,
  unit = 1 / 60000

const bump = (x: number, y: number, a: number, b: number, w: number, h: number) =>
  Math.exp(-(((x - a) / w) ** 2) - ((y - b) / h) ** 2)
const ease = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
// Half width of the mask at each height, both from -1 to 1.
const outline: [number, number][] = [
  [-1, 0.02],
  [-0.94, 0.16],
  [-0.8, 0.34],
  [-0.55, 0.56],
  [-0.25, 0.8],
  [0.1, 0.95],
  [0.45, 0.98],
  [0.72, 0.86],
  [0.9, 0.58],
  [1, 0.05],
]
function span(v: number) {
  const i = Math.max(
    1,
    outline.findIndex(([y]) => y >= v),
  )
  const [a, p] = outline[i - 1],
    [b, q] = outline[i]
  // Eased through the points, so that no corner shows.
  const o = outline[Math.max(0, i - 2)],
    e = outline[Math.min(outline.length - 1, i + 1)]
  const m = ((q - o[1]) / (b - o[0])) * (b - a),
    n = ((e[1] - p) / (e[0] - a)) * (b - a),
    t = (v - a) / (b - a)
  return Math.max(0.01, p + t * (m + t * (3 * (q - p) - 2 * m - n + t * (2 * (p - q) + m + n))))
}
// Relief in metres. u and v run from -1 to 1 across and up the mask.
function relief(u: number, v: number) {
  const s = Math.abs(u),
    edge = Math.min(1, s / Math.max(0.02, span(v)))
  // Distance from the face, which is an egg with its tip at the chin.
  const face = Math.hypot(s / (0.57 + 0.16 * v), (v + 0.14) / (v > -0.14 ? 0.6 : 0.62))
  const mane = ease(0.86, 1.08, face)
  let z = 0.105 * Math.sqrt(Math.max(0, 1 - edge ** 2.6))
  // Two rows of locks that sweep back from the face and overlap.
  const turn = Math.atan2(s, v + 0.1)
  const lock = (n: number, swirl: number, at: number) => {
    const p = turn * n + swirl * (face - 1) + at
    return Math.abs(Math.sin(p)) ** 0.6
  }
  z += mane * 0.036 * lock(7.5, 2.4, 0.2) * ease(0.9, 1.12, face)
  z += mane * 0.026 * lock(11, -2.6, 0.9) * ease(1.22, 1.42, face)
  const inner = 1 - ease(0.9, 1.06, face)
  z += inner * 0.034
  // Low forehead with its furrow, heavy brows that slope to the nose, a long
  // broad bridge and full cheeks.
  z += inner * (0.02 * bump(s, v, 0.16, 0.34, 0.15, 0.13) - 0.009 * bump(s, v, 0, 0.42, 0.035, 0.16))
  z += inner * 0.026 * bump(s, v - 0.4 * (s - 0.26), 0.27, 0.16, 0.13, 0.045)
  z += 0.04 * bump(s, v, 0, -0.02, 0.16, 0.25)
  z += inner * 0.02 * bump(s, v, 0.36, -0.14, 0.13, 0.14)
  // Small deep eyes close to the bridge.
  z -= 0.024 * bump(s, v - 0.4 * (s - 0.26), 0.275, 0.06, 0.07, 0.034)
  z += 0.012 * bump(s, v, 0.27, 0.055, 0.034, 0.02)
  // The muzzle: two whiskered pads, a wide nose, a closed mouth and the chin.
  z += 0.052 * bump(s, v, 0, -0.32, 0.33, 0.18)
  z += 0.034 * bump(s, v, 0.16, -0.335, 0.13, 0.1)
  z += 0.034 * bump(s, v, 0, -0.18, 0.17, 0.055)
  z -= 0.01 * bump(s, v, 0.09, -0.21, 0.035, 0.018)
  z -= 0.012 * bump(s, v, 0, -0.33, 0.02, 0.07)
  const lip = -0.44 - 0.6 * s * s
  z -= 0.016 * Math.exp(-(((v - lip) / 0.03) ** 2)) * (1 - ease(0.28, 0.4, s))
  z += 0.026 * bump(s, v, 0, -0.56, 0.16, 0.09)
  // A short beard under the chin, round ears in the mane.
  z += 0.012 * bump(s, v, 0, -0.78, 0.16, 0.12) * (0.6 + 0.4 * Math.sin(38 * s))
  z += 0.022 * bump(s, v, 0.56, 0.5, 0.12, 0.11) - 0.022 * bump(s, v, 0.55, 0.47, 0.055, 0.055)
  return Math.max(0, z)
}

export function lionMask(paint: number) {
  const nx = 64,
    ny = 72,
    row = nx + 1
  const count = row * (ny + 1)
  const site = new Int16Array(count * 3),
    normal = new Int8Array(count * 3),
    tint = new Uint8Array(count * 3),
    uv = new Float32Array(count * 2),
    index: number[] = []
  const stone = new T.Color(paint).toArray(),
    n = new T.Vector3()
  const place = (i: number, j: number) => {
    const v = -1 + (2 * j) / ny
    return [(-1 + (2 * i) / nx) * span(v), v] as const
  }
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      const k = j * row + i,
        [u, v] = place(i, j),
        z = relief(u, v),
        e = 0.012
      const [x, y] = [u * wide, v * tall]
      site.set([x / unit, y / unit, z / unit], 3 * k)
      n.set(
        -(relief(u + e, v) - relief(u - e, v)) / (2 * e * wide),
        -(relief(u, v + e) - relief(u, v - e)) / (2 * e * tall),
        1,
      ).normalize()
      normal.set([127 * n.x, 127 * n.y, 127 * n.z], 3 * k)
      uv.set([x / uvSpan, y / uvSpan], 2 * k)
      // Hollows lie lower than the ground around them, and see less sky.
      let around = 0
      for (let q = 0; q < 8; q++) {
        const a = (q * Math.PI) / 4
        around += relief(u + 0.09 * Math.cos(a), v + 0.08 * Math.sin(a)) / 8
      }
      const open = Math.min(1, Math.max(0.5, 1 - 16 * Math.max(0, around - z)))
      for (let c = 0; c < 3; c++) tint[3 * k + c] = Math.round(255 * Math.sqrt(stone[c] * open))
      if (i < nx && j < ny) index.push(k, k + 1, k + row + 1, k, k + row + 1, k + row)
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(site, 3))
  g.setAttribute('normal', new T.BufferAttribute(normal, 3, true))
  g.setAttribute('uv', new T.BufferAttribute(uv, 2))
  g.setAttribute('color', new T.BufferAttribute(tint, 3, true))
  g.setIndex(index)
  return { geometry: g, matrix: new T.Matrix4().makeScale(unit, unit, unit) }
}
