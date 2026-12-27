// What a visitor sees arriving: a fast flight and a fast walk, always the same, and leaps to
// places far apart. `node tools/proof.mjs arriving` draws them, page.js compares each picture
// with the same one once everything is there.

// Seconds, then x, z, height, yaw and pitch. Yaw 0 looks north, 180 south, 90 east.
export const ways = {
  // From the gate over the bridge and down the esplanade at 40 m a second, round in a second,
  // back over the bridge and along the Cours both ways, and down to eye level.
  flight: [
    [0, 0, -190, 12, 180, -6],
    [4, 0, -40, 25, 180, -12],
    [15, 0, 400, 55, 180, -12],
    [16.5, 0, 420, 55, 360, -10],
    [27, 0, -20, 40, 360, -12],
    [31, 60, -130, 25, 440, -10],
    [36, 220, -150, 18, 450, -8],
    [37.5, 230, -150, 18, 630, -8],
    [48, -190, -150, 16, 630, -8],
    [52, -150, -184, 3, 450, 2],
  ],
  // The Cours and Moser's garden at 8 m a second, looking round on the way.
  walk: [
    [0, 60, -170, 1.62, 90, 3],
    [5, 100, -170, 1.62, 40, 3],
    [10, 140, -170, 1.62, 140, 3],
    [15, 180, -172, 1.62, 90, 3],
    [17, 184, -176, 1.62, 268, 3],
    [22, 150, -170, 1.62, 200, 3],
    [30, 90, -170, 1.62, 330, 3],
  ],
}

// Where a leap ends. Each begins from the one before, with everything there.
export const leaps = [
  ['esplanade', 0, 150, 1.62, 180, 3],
  ['Moser', 183.6, -182.9, 1.62, 268, -6],
  ['roofs', 0, 560, 80, 0, -17],
  ['Cours', 153.4, -114, 1.62, 0, 3],
  ['bridge', 0, 14, 1.72, 0, 4],
  ['skyline', 0, 0, 120, 180, -5],
  ['walled garden', 0, 94, 1.72, 176, 6],
  ['west Cours', -150, -184, 1.72, 90, 5],
].map(([name, x, z, y, yaw, pitch]) => ({ name, view: { x, z, y, yaw, pitch } }))

const ease = (t) => t * t * (3 - 2 * t)

/** The way as a view for each `each` milliseconds. Between two points it starts and ends gently. */
export function views(points, each = 10) {
  const list = []
  const end = points.at(-1)[0] * 1000
  for (let ms = 0, k = 1; ms <= end; ms += each) {
    while (k < points.length - 1 && points[k][0] * 1000 < ms) k++
    const a = points[k - 1],
      b = points[k]
    const t = Math.min(1, Math.max(0, (ms / 1000 - a[0]) / (b[0] - a[0])))
    const [x, z, y, yaw, pitch] = a.slice(1).map((v, i) => v + (b[i + 1] - v) * (i > 2 ? ease(t) : t))
    list.push({ x, z, y, yaw, pitch })
  }
  return list
}

/** Middle, 95 % and worst of a list of shares, in per cent. */
export function sums(list) {
  const s = [...list].sort((a, b) => a - b)
  const at = (q) => +(100 * (s[Math.min(s.length - 1, Math.floor(s.length * q))] ?? 0)).toFixed(2)
  return {
    mean: +((100 * s.reduce((n, v) => n + v, 0)) / (s.length || 1)).toFixed(2),
    middle: at(0.5),
    late: at(0.95),
    worst: at(1),
  }
}
