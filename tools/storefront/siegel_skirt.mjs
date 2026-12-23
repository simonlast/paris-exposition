// The skirt of Siégel's reclining figure (Maciet 309-20-39) as real cloth. It is
// gathered on her low waist, lies over both thighs and falls over the edge of the couch
// to the floor. place(px, py, z) is the plate's camera in siegel.mjs.
import { fall, flatten, ground, sampled, skin, solid, stuffs, tangles } from './drape.mjs'
import { V } from './cloth.mjs'
import { dress } from './thin.mjs'
import { blend, capsule } from './figure.mjs'

const mix = (a, b, t) => a + (b - a) * t
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x))
const ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))

// A value between the rows and columns of a table: a number, or a list of them.
function table(t, s, w) {
  const [m, k] = [t.length - 1, t[0].length - 1]
  const [a, b] = [Math.min(m - 1, Math.floor(s * m)), Math.min(k - 1, Math.floor(w * k))]
  const [u, v] = [s * m - a, w * k - b]
  const f = (g) => mix(mix(g(a, b), g(a, b + 1), v), mix(g(a + 1, b), g(a + 1, b + 1), v), u)
  return Array.isArray(t[0][0]) ? t[0][0].map((_, c) => f((i, j) => t[i][j][c])) : f((i, j) => t[i][j]) // prettier-ignore
}

export function siegelSkirt({
  place,
  seen,
  trunk,
  T,
  B,
  couch,
  floor,
  pane,
  stages = 2,
  seed = 1,
  log,
}) {
  // Both thighs, which the skirt hides. The nearer leg hangs over the edge of the couch.
  const at = (px, py, z) => place(px, py, z)
  const legs = blend(
    0.03,
    trunk,
    capsule(at(560, 790, -1.8), at(1110, 832, -1.74), 0.092, 0.056),
    capsule(at(560, 790, -1.73), at(1030, 875, -1.6), 0.092, 0.062),
    capsule(at(1110, 832, -1.74), at(1262, 868, -1.645), 0.054, 0.04),
    capsule(at(1030, 875, -1.6), at(1205, 1108, -1.6), 0.058, 0.034),
  )
  const low = [-0.75, floor - 0.05, -2.2],
    high = [0.75, 1.35, -1.35]
  const v3 = V(0, 0, 0)
  const flesh = sampled((x, y, z) => legs(v3.set(x, y, z)), low, high, 0.012)
  const { x0, x1, top, bottom, front, rear } = couch
  const block = (x, y, z) => {
    const q = [Math.abs(x - (x0 + x1) / 2) - (x1 - x0) / 2 + 0.02, Math.abs(y - (top + bottom) / 2) - (top - bottom) / 2 + 0.02, Math.abs(z - (front + rear) / 2) - (front - rear) / 2 + 0.02] // prettier-ignore
    return Math.hypot(...q.map((e) => Math.max(0, e))) + Math.min(0, Math.max(...q)) - 0.02
  }
  const solids = [
    solid((x, y, z) => flesh(x, y, z) - 0.006),
    solid((x, y, z) => block(x, y, z) - 0.005),
    ground(floor),
    (_x, _y, z, n) => {
      n[0] = n[1] = 0
      n[2] = -1
      return pane - 0.012 - z
    },
  ]
  // Where it starts. The skirt is a tube round both thighs that has slipped off the couch:
  // from the farther thigh (w = 0) it comes over the nearer one, hangs down in front of
  // the couch, turns on the floor and goes back up behind to the edge of the seat (w = 1).
  // Behind that nobody sees it. s runs from the waist to the hem.
  const [m, k] = [28, 80]
  const [turn, fold] = [0.06, 0.72]
  const net = []
  for (let i = 0; i <= m; i++) {
    const s = i / m
    const [a, b] = [T(s), B(s)]
    net.push([])
    for (let j = 0; j <= k; j++) {
      const v = clamp((j / k - turn) / (fold - turn))
      const px = mix(a[0], b[0], v) + 32 * Math.sin(Math.PI * v) * s * s,
        py = mix(a[1], b[1], v) - 10 * Math.sin(Math.PI * v) * (1 - s)
      // In front of all that lies under it, seen from the street.
      let z = pane - 0.03
      const out = [0, 0, 0]
      const near = () => {
        const p = place(px, py, z)
        return Math.min(flesh(p.x, p.y, p.z, out), block(p.x, p.y, p.z))
      }
      while (z > mix(-1.78, -1.56, ease(s * 5) * ease(v * 7)) && near() > 0.014) z -= 0.004
      net[i].push([px, py, z, v])
    }
  }
  // At the waist it lies on her; from there a smooth surface, no lower than those.
  const least = net.map((row) => row.map((q) => q[2]))
  for (let r = 0; r < 60; r++) {
    const z = net.map((row) => row.map((q) => q[2]))
    for (let i = 1; i <= m; i++)
      for (let j = 0; j <= k; j++) {
        const [u, d] = [z[i - 1][j], z[Math.min(m, i + 1)][j]]
        const [l, h] = [z[i][Math.max(0, j - 1)], z[i][Math.min(k, j + 1)]]
        net[i][j][2] = Math.max(least[i][j], (u + d + l + h) / 4)
      }
  }
  for (let i = 0; i <= m; i++) {
    const s = i / m
    for (let j = 0; j <= k; j++) {
      const [w, [px, py, z]] = [j / k, net[i][j]]
      // Low at her hip it comes forward of the edge of the seat.
      const free = 0.05 * ease((w - 0.3) / 0.25) * ease(s * 8 + 0.5) * (1 - ease((s - 0.5) / 0.4))
      const p = place(px, py, Math.min(z + free, pane - 0.03))
      if (w < turn) p.add(V(0, -0.05 * (1 - w / turn) ** 2, -0.075 * (1 - w / turn)))
      if (w > fold) {
        // Up the front of the couch and back over the seat, where she sits on it. Near the
        // hem it lies back along the floor instead.
        const t = (w - fold) / (1 - fold)
        const lie = ease((s - 0.5) / 0.25)
        const rise = Math.max(0, top + 0.012 - p.y)
        const way = t * mix(rise + 0.05, 0.2, lie)
        const [z, y] = [Math.max(front + 0.014, p.z - Math.min(0.08, 2 * way)), p.y]
        const over = Math.max(0, way - rise)
        p.y = mix(y + Math.min(way, rise), y, lie)
        p.z = mix(z - over, z - way, lie)
      }
      // Never lower than the seat until it has passed the edge.
      const under = p.z < front + 0.013 && p.y > (top + bottom) / 2 ? top + 0.013 : floor + 0.012
      net[i][j] = [p.x, Math.max(p.y, under), p.z]
    }
  }
  // The pattern. A long seam runs from the top of her hip to the hem on the floor. The
  // gore beyond it is cut to measure and lies smooth. This side of it the cloth is
  // gathered into the waist and hangs in folds.
  const seam = (s) => 0.26 + 0.5 * s ** 0.7
  const snug = 0.94
  const full = (s, w) =>
    snug + ease((w - seam(s)) / 0.1) * ease((fold + 0.01 - w) / 0.07) * mix(0.8, 0.4, ease(s * 1.4))
  const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
  const run = net.map((row, i) => {
    const sum = [0]
    for (let j = 1; j <= k; j++) sum.push(sum[j - 1] + far(row[j], row[j - 1]) * full(i / m, (j - 0.5) / k)) // prettier-ignore
    return sum
  })
  const down = net.map((row) => row.map(() => 0))
  for (let j = 0; j <= k; j++)
    for (let i = 1; i <= m; i++)
      down[i][j] =
        down[i - 1][j] +
        far(net[i][j], net[i - 1][j]) *
          mix(1.005, 1.07, ease((j / k - 0.4) / 0.3) * ease((0.85 - j / k) / 0.13))
  const flat = flatten(net, run, down, log)
  const across = Math.max(...run.map((r) => r.at(-1))),
    long = Math.max(...down.at(-1)),
    n = (l) => 2 * Math.round(l / 0.023)
  // Loose cloth starts as even waves, deep enough to take it up.
  const plies = 5
  const wave = (s, w) => {
    const loose = full(s, w) - 1
    if (loose <= 0.001 || s === 0 || w > fold) return 0
    const u = clamp((w - seam(s)) / (fold - seam(s)))
    const wide = far(table(net, s, Math.min(seam(s), fold)), table(net, s, fold)) / plies
    return ease((1 - u) * 6) * (wide / Math.PI) * Math.sqrt(loose) * Math.min(1, s * 12) * (1 - Math.cos(2 * Math.PI * plies * u)) // prettier-ignore
  }
  const state = fall(
    {
      stuff: stuffs.silk,
      panels: [
        {
          nx: n(across),
          ny: n(long),
          cut: (w, s) => table(flat, s, w),
          start: (w, s) => {
            const p = table(net, s, w)
            p[2] = Math.min(pane - 0.016, p[2] + wave(s, w))
            return p
          },
        },
      ],
    },
    {
      solids,
      // The dresser drew its end out and tacked it to the floor.
      hold: (_k, w, s) =>
        s === 0 || w === 0 || w === 1 || s === 1 || (s > 0.75 && Math.abs(w - fold) < 0.008)
          ? table(net, s, w)
          : null,
      crowd: (_k, _w, s) => mix(0.65, 1, clamp(s * 6)),
      stages: [
        { seconds: 1.6, sub: 16 },
        { seconds: 0.9, sub: 20 },
        { seconds: 0.5, sub: 26 },
      ].slice(0, stages),
      seed: 1925 + seed,
      log,
    },
  )
  const mesh = skin(state)
  const panel = satin({ place, seen, mesh, flesh, pane, stages, seed, log })
  if (log) console.log(`${tangles(mesh).length} points caught, ${across.toFixed(2)} by ${long.toFixed(2)} m`) // prettier-ignore
  return { ...dress(mesh, 42000), legs, satin: panel }
}

// A gore of satin is let into the skirt from her lap to the hem. It opens like a fan, so
// it breaks into short folds that run to its end, and shines where they turn.
function satin({ place, seen, mesh, flesh, pane, stages, seed, log }) {
  // How far forward the skirt reaches at every pixel of the plate.
  const [x0, y0, wide, high] = [820, 700, 480, 380]
  const depth = new Float32Array(wide * high).fill(-9)
  const q = Array.from({ length: mesh.P.length / 3 }, (_, i) => {
    const p = V(mesh.P[3 * i], mesh.P[3 * i + 1], mesh.P[3 * i + 2])
    return [...seen(p), p.z]
  })
  for (const f of mesh.faces)
    for (const [a, b, c] of f.length === 4
      ? [
          [f[0], f[1], f[2]],
          [f[0], f[2], f[3]],
        ]
      : [f]) {
      const [A, B, C] = [q[a], q[b], q[c]] // prettier-ignore
      const area = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1])
      if (Math.abs(area) < 1e-6) continue
      for (
        let y = Math.max(0, Math.floor(Math.min(A[1], B[1], C[1]) - y0));
        y <= Math.min(high - 1, Math.max(A[1], B[1], C[1]) - y0);
        y++
      )
        // prettier-ignore
        for (let x = Math.max(0, Math.floor(Math.min(A[0], B[0], C[0]) - x0)); x <= Math.min(wide - 1, Math.max(A[0], B[0], C[0]) - x0); x++) { // prettier-ignore
          const [u, v] = [x + x0, y + y0]
          const s = ((u - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (v - A[1])) / area
          const t = ((B[0] - A[0]) * (v - A[1]) - (u - A[0]) * (B[1] - A[1])) / area
          if (s < -0.01 || t < -0.01 || s + t > 1.01) continue
          const z = A[2] + s * (B[2] - A[2]) + t * (C[2] - A[2])
          depth[y * wide + x] = Math.max(depth[y * wide + x], z)
        }
    }
  // Beyond its edge the surface goes on as it was.
  for (let r = 0; r < 60; r++) {
    const old = depth.slice()
    for (let y = 1; y < high - 1; y++)
      for (let x = 1; x < wide - 1; x++)
        if (old[y * wide + x] < -5) {
          const near = [y * wide + x - 1, y * wide + x + 1, (y - 1) * wide + x, (y + 1) * wide + x].map((i) => old[i]).filter((z) => z > -5) // prettier-ignore
          if (near.length) depth[y * wide + x] = near.reduce((a, b) => a + b) / near.length - 0.0008
        }
  }
  const lies = (px, py) => {
    const [x, y] = [clamp(px - x0, 0, wide - 1.01), clamp(py - y0, 0, high - 1.01)]
    const [i, j] = [Math.floor(x), Math.floor(y)]
    const at = (a, b) => Math.max(-1.9, depth[(j + b) * wide + i + a])
    return mix(mix(at(0, 0), at(1, 0), x - i), mix(at(0, 1), at(1, 1), x - i), y - j)
  }
  const [upper, lower] = [
    [[880, 757], [945, 772], [1000, 780], [1070, 782], [1140, 789], [1200, 816], [1252, 842]],
    [[880, 761], [932, 826], [990, 908], [1042, 962], [1090, 990], [1140, 1010], [1188, 1022]],
  ] // prettier-ignore
  const along = (way, t) => {
    const k = Math.min(way.length - 2, Math.floor(t * (way.length - 1)))
    const f = t * (way.length - 1) - k
    return [0, 1].map((c) => mix(way[k][c], way[k + 1][c], f))
  }
  const rest = (u, t, off = 0.005) => {
    const [a, b] = [along(upper, t), along(lower, t)]
    const [x, y] = [mix(a[0], b[0], u) + 14 * Math.sin(Math.PI * u) * t, mix(a[1], b[1], u)]
    const p = place(x, y, lies(x, y) + off)
    return [p.x, p.y, Math.min(p.z, pane - 0.012)]
  }
  const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
  const start = 0.12
  const s = (v) => mix(start, 1, v)
  const [m, k] = [24, 30]
  const net = Array.from({ length: m + 1 }, (_, i) => Array.from({ length: k + 1 }, (_, j) => rest(j / k, s(i / m)))) // prettier-ignore
  const run = net.map((row, i) => {
    const sum = [0]
    for (let j = 1; j <= k; j++) sum.push(sum[j - 1] + far(row[j], row[j - 1]) * mix(1.12, 1.5, i / m)) // prettier-ignore
    return sum
  })
  const down = net.map((row) => row.map(() => 0))
  for (let j = 0; j <= k; j++)
    for (let i = 1; i <= m; i++) down[i][j] = down[i - 1][j] + far(net[i][j], net[i - 1][j]) * 1.02
  const flat = flatten(net, run, down, log)
  const broad = (v) => run[Math.round(v * m)][k]
  const long = down[m][k >> 1]
  // Five folds open towards the hem, where its petals are sewn on.
  const folds = 5
  const laid = (u, v) =>
    rest(
      u,
      s(v),
      0.006 +
        (broad(1) / folds / 6.5) *
          v *
          ease(5 * Math.min(u, 1 - u)) *
          (1 - Math.cos(2 * Math.PI * folds * u + 0.4 * Math.sin(5 * v))),
    )
  const state = fall(
    {
      stuff: stuffs.silk,
      panels: [
        {
          nx: 2 * Math.round(broad(1) / 0.022),
          ny: 2 * Math.round(long / 0.022),
          cut: (u, v) => table(flat, v, u),
          start: laid,
        },
      ],
    },
    {
      solids: [
        solid((x, y, z) => {
          const [px, py] = seen({ x, y, z })
          return 0.8 * (z - lies(px, py) - 0.003)
        }),
        solid((x, y, z) => flesh(x, y, z) - 0.006),
        (_x, _y, z, n) => {
          n[0] = n[1] = 0
          n[2] = -1
          return pane - 0.008 - z
        },
      ],
      hold: (_k, u, v) => (v === 1 ? laid(u, v) : u === 0 || u === 1 || v === 0 ? rest(u, s(v)) : null),
      crowd: () => 0.8,
      stages: [
        { seconds: 1, sub: 16 },
        { seconds: 0.6, sub: 20 },
      ].slice(0, stages),
      seed: 25 + seed,
      log,
    },
  )
  const out = skin(state)
  if (log) console.log(`satin: ${tangles(out).length} points caught`)
  // The end is cut in long petals that curl and lie over each other. Each is a function
  // of its length and its width, both from 0 to 1.
  const g = state.grids[0]
  const point = (u, up) => {
    const id = g.ids[g.at(Math.round(u * g.nx), g.ny - up)]
    return V(state.P[3 * id], state.P[3 * id + 1], state.P[3 * id + 2])
  }
  const petals = Array.from({ length: 15 }, (_, i) => {
    const t = (i + 0.5) / 15
    const [foot, side] = [point(t, 0), point(Math.min(1, t + 0.04), 0).sub(point(Math.max(0, t - 0.04), 0)).normalize()] // prettier-ignore
    const way = foot
      .clone()
      .sub(point(t, Math.round(g.ny * 0.12)))
      .normalize()
    way.lerp(V(1, -0.15, 0.1), 0.45).normalize()
    side.addScaledVector(way, -side.dot(way)).normalize()
    const face = side.clone().cross(way)
    if (face.z < 0) face.negate()
    const turn = 0.3 * Math.sin(i * 3.1)
    const [length, wide] = [0.064 + 0.014 * Math.sin(i * 2.3), 0.017 + 0.003 * Math.sin(i * 1.7)]
    return (a, b) => {
      const q = 2 * b - 1
      const half = wide * Math.sin(Math.PI * (0.3 + 0.7 * a)) ** 0.7
      const p = foot.clone().addScaledVector(way, length * a - 0.008)
      p.addScaledVector(side, half * q + turn * length * a * a)
      p.addScaledVector(face, 0.004 * (i % 2) + 0.005 * q * q * (1 - a) + 0.018 * a * a * Math.sin(i * 2.1)) // prettier-ignore
      p.y -= 0.022 * a * a
      p.z = Math.min(p.z, pane - 0.008)
      return [...p.toArray(), 1 - 0.5 * Math.exp(-((q / 0.35) ** 2)) * (1 - a) - 0.25 * (1 - a) ** 2]
    }
  })
  return { ...dress(out, 14000), petals }
}
