import { PlaneGeometry } from 'three'

// Silhouette landmarks on the rectified 716 × 182 strip of A47136S.
// Each row follows a continuous volume from one centre to the next.
// Depth and the continuation below the projected cornice are estimates.
// The two groups are deliberately separate at the raised arm near x390.
type Stroke = [number, number, number, number, number, number, number]
const front: Stroke[] = [
  [35, 145, 330, 143, 23, 28, 69],
  [414, 141, 670, 141, 31, 21, 69],
  [79, 39, 81, 50, 15, 15, 131],
  [40, 74, 74, 51, 10, 16, 95],
  [66, 69, 82, 116, 27, 34, 118],
  [87, 66, 125, 116, 8, 5, 136],
  [29, 53, 33, 92, 6, 6, 110],
  [27, 91, 134, 116, 5, 6, 163],
  [150, 48, 159, 60, 14, 13, 159],
  [184, 53, 192, 63, 11, 11, 102],
  [166, 84, 205, 118, 23, 30, 125],
  [142, 116, 158, 79, 6, 10, 139],
  [188, 112, 275, 138, 14, 19, 123],
  [263, 28, 271, 40, 14, 15, 142],
  [271, 59, 283, 102, 23, 27, 108],
  [260, 54, 199, 80, 12, 6, 100],
  [242, 120, 281, 103, 14, 22, 133],
  [327, 23, 338, 35, 15, 15, 160],
  [338, 70, 349, 121, 28, 34, 144],
  [330, 56, 299, 96, 11, 7, 128],
  [356, 59, 375, 120, 11, 9, 101],
  [415, 42, 426, 33, 14, 14, 158],
  [413, 69, 423, 126, 21, 29, 128],
  [407, 66, 383, 9, 10, 5, 165],
  [419, 62, 474, 87, 10, 5, 167],
  [477, 53, 482, 64, 12, 12, 143],
  [494, 78, 512, 116, 16, 23, 113],
  [417, 108, 485, 146, 11, 16, 149],
  [593, 49, 583, 60, 15, 15, 149],
  [564, 79, 554, 128, 26, 32, 133],
  [563, 62, 516, 119, 11, 7, 118],
  [592, 71, 596, 112, 12, 7, 102],
  [653, 40, 660, 49, 14, 14, 141],
  [679, 72, 687, 124, 23, 26, 125],
  [661, 57, 639, 115, 9, 6, 114],
  [631, 99, 642, 137, 12, 24, 155],
]
export function belgianRelief() {
  const w = 108,
    h = 24
  const g = new PlaneGeometry(1, 1, w, h)
  const p = g.getAttribute('position')
  for (const [x, y, u, v, r, s, height] of front) {
    const dx = u - x,
      dy = v - y
    const radius = Math.max(r, s)
    const right = Math.min(w, Math.ceil(((Math.max(x, u) + radius) * w) / 716))
    for (let i = Math.max(0, Math.floor(((Math.min(x, u) - radius) * w) / 716)); i <= right; i++) {
      for (let j = 1; j < h; j++) {
        const a = (i * 716) / w - x,
          b = (j * 182) / h - y
        const t = Math.min(1, Math.max(0, (a * dx + b * dy) / (dx * dx + dy * dy)))
        const d = ((a - dx * t) ** 2 + (b - dy * t) ** 2) / (r + (s - r) * t) ** 2
        if (d >= 1) continue
        const index = j * (w + 1) + i
        p.setZ(index, Math.max(p.getZ(index), 0.001 * height * (1 - d) ** 0.38))
      }
    }
  }
  g.computeVertexNormals()
  return g
}
