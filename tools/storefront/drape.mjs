// Real cloth, let down once and kept. A garment is cut flat in panels, sewn,
// held where the photograph shows it held, and falls over a body until it lies
// still. Everything is in metres, kilograms and seconds, so that each stuff
// behaves by its own weight and stiffness.
//
// Method: extended position-based dynamics with many short steps (Macklin 2019).
// Threads hardly stretch, the weave shears easily, and bending has its true
// rigidity. The piece is solved coarse first, then finer, and at every stage it
// keeps clear of the body, the floor and itself.

// weight kg/m2, bend N m (Kawabata's figures for such cloth), shear N/m,
// thick m, grip: friction against wood or a body.
export const stuffs = {
  silk: { weight: 0.06, bend: 3e-6, shear: 6, thick: 0.0004, grip: 0.25 },
  crepe: { weight: 0.09, bend: 2e-6, shear: 4, thick: 0.0006, grip: 0.35 },
  cotton: { weight: 0.15, bend: 1.1e-5, shear: 30, thick: 0.0006, grip: 0.4 },
  cretonne: { weight: 0.22, bend: 2.6e-5, shear: 45, thick: 0.0009, grip: 0.45 },
  velvet: { weight: 0.3, bend: 2.2e-5, shear: 18, thick: 0.002, grip: 0.5 },
  wool: { weight: 0.3, bend: 3.5e-5, shear: 25, thick: 0.002, grip: 0.5 },
  canvas: { weight: 0.45, bend: 2.5e-4, shear: 220, thick: 0.0012, grip: 0.5 },
}

// A panel is a sheet of nx by ny threads. cut(u, v) gives the place of a point in
// the flat pattern, in metres, and start(u, v) where it is before it falls.
// seams join [panel, side, from, to] with another; a side is named left, right,
// top or bottom and runs in the panel's own direction, backwards with from > to.
export function garment({ panels, seams = [], stuff }) {
  return { panels, seams, stuff }
}

function lay({ panels, seams = [] }, scale, last) {
  const grids = panels.map((p) => ({ nx: p.nx * scale, ny: p.ny * scale, p }))
  let count = 0
  for (const g of grids) {
    g.ids = new Int32Array((g.nx + 1) * (g.ny + 1)).map(() => count++)
    g.at = (i, j) => j * (g.nx + 1) + i
  }
  // Sewn points become one.
  const root = Int32Array.from({ length: count }, (_, i) => i)
  const find = (a) => {
    while (root[a] !== a) a = root[a] = root[root[a]]
    return a
  }
  const run = ([k, side, a = 0, b = 1]) => {
    const g = grids[k],
      across = side === 'top' || side === 'bottom',
      n = across ? g.nx : g.ny
    const [p, q] = [Math.round(a * n), Math.round(b * n)],
      step = Math.sign(q - p) || 1
    const ids = [],
      inner = []
    for (let i = p; step > 0 ? i <= q : i >= q; i += step) {
      const [x, y] = across ? [i, side === 'top' ? 0 : g.ny] : [side === 'left' ? 0 : g.nx, i]
      ids.push(g.ids[g.at(x, y)])
      const [X, Y] = across ? [i, side === 'top' ? 1 : g.ny - 1] : [side === 'left' ? 1 : g.nx - 1, i]
      inner.push(g.ids[g.at(X, Y)])
    }
    return { ids, inner }
  }
  const sewn = []
  for (const [a, b] of seams) {
    const [p, q] = [run(a), run(b)]
    // Sides of unlike count are eased together.
    p.ids.forEach((id, i) => {
      const j = Math.round((i * (q.ids.length - 1)) / (p.ids.length - 1))
      root[find(id)] = find(q.ids[j])
      sewn.push([p.inner[i], id, q.inner[j]])
    })
  }
  const name = new Int32Array(count).fill(-1)
  let n = 0
  for (let i = 0; i < count; i++) {
    const r = find(i)
    if (name[r] < 0) name[r] = n++
    name[i] = name[r]
  }
  for (const g of grids) g.ids = g.ids.map((i) => name[i])
  // Where each point starts: from the panel, or from the coarser piece.
  const P = new Float64Array(3 * n),
    hits = new Float64Array(n)
  grids.forEach((g, k) => {
    for (let j = 0; j <= g.ny; j++)
      for (let i = 0; i <= g.nx; i++) {
        let q
        if (last) q = finer(last, k, i / 2, j / 2)
        else q = g.p.start(i / g.nx, j / g.ny)
        const id = g.ids[g.at(i, j)]
        for (let a = 0; a < 3; a++) P[3 * id + a] += q[a]
        hits[id]++
      }
  })
  for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) P[3 * i + a] /= hits[i]
  return { grids, sewn: sewn.map((t) => t.map((i) => name[i])), P, n }
}
// A point between those of the coarse piece, on a smooth curve through them.
function finer(last, k, x, y) {
  const g = last.grids[k]
  const read = (i, j) => {
    const id = g.ids[g.at(Math.max(0, Math.min(g.nx, i)), Math.max(0, Math.min(g.ny, j)))]
    return [last.P[3 * id], last.P[3 * id + 1], last.P[3 * id + 2]]
  }
  const mid = (a, b, c, d) => b.map((_, q) => 0.5625 * (b[q] + c[q]) - 0.0625 * (a[q] + d[q]))
  const [i, j] = [Math.floor(x), Math.floor(y)]
  const row = (j) =>
    x === i ? read(i, j) : mid(read(i - 1, j), read(i, j), read(i + 1, j), read(i + 2, j))
  return y === j ? row(j) : mid(row(j - 1), row(j), row(j + 1), row(j + 2))
}

// solids: functions (x, y, z, out) that give the distance to a surface, negative
// inside, and write the direction away from it to out.
// hold(panel, u, v): [x, y, z] for a point that is fixed, else nothing.
// crowd(panel, u, v): from 0 to 1, how much room a point needs. Less where cloth is
// gathered closer than its threads are drawn.
// push(panel, u, v): a steady force in N/kg that works during `coax` of each stage.
export function fall(
  piece,
  {
    solids = [],
    hold = () => null,
    push,
    crowd = () => 1,
    stages = [],
    seed = 1925,
    untie = true,
    log = false,
  },
) {
  const { stuff } = piece
  let random = seed
  const dice = () => (random = (random * 16807) % 2147483647) / 2147483647 - 0.5
  let state
  stages.forEach((stage, level) => {
    const { seconds = 1.6, coax = 0.5, sub = 24, drag = 1.2 } = stage
    const scale = 2 ** level
    const t0 = Date.now()
    state = lay(piece, scale, state)
    const { grids, sewn, P, n } = state
    const fixed = new Float64Array(3 * n),
      w = new Float64Array(n),
      mass = new Float64Array(n),
      force = push && new Float64Array(3 * n),
      forced = new Float64Array(n),
      room = new Float64Array(n).fill(1)
    // Links are solved in groups that share no point. Solved row by row they would
    // carry every fold slowly toward one side.
    const links = Array.from({ length: 8 }, () => []),
      bends = Array.from({ length: 7 }, () => [])
    const link = (group, a, b, l, k) => a !== b && links[group].push([a, b, l, 1 / k])
    const sized = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
    let mean = 0,
      cells = 0
    grids.forEach((g, k) => {
      const { nx, ny } = g
      const flat = []
      for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) flat.push(g.p.cut(i / nx, j / ny))
      g.flat = flat
      const id = (i, j) => g.ids[g.at(i, j)],
        f = (i, j) => flat[g.at(i, j)]
      for (let j = 0; j <= ny; j++)
        for (let i = 0; i <= nx; i++) {
          if (i < nx) link(i & 1, id(i, j), id(i + 1, j), sized(f(i, j), f(i + 1, j)), 4e3)
          if (j < ny) link(2 + (j & 1), id(i, j), id(i, j + 1), sized(f(i, j), f(i, j + 1)), 4e3)
          if (i < nx && j < ny) {
            link(4 + (j & 1), id(i, j), id(i + 1, j + 1), sized(f(i, j), f(i + 1, j + 1)), stuff.shear)
            link(6 + (j & 1), id(i + 1, j), id(i, j + 1), sized(f(i + 1, j), f(i, j + 1)), stuff.shear)
            const [a, b, c, d] = [f(i, j), f(i + 1, j), f(i + 1, j + 1), f(i, j + 1)]
            const area = Math.abs((c[0] - a[0]) * (d[1] - b[1]) - (d[0] - b[0]) * (c[1] - a[1])) / 2
            mean += Math.sqrt(area)
            cells++
            for (const q of [id(i, j), id(i + 1, j), id(i + 1, j + 1), id(i, j + 1)])
              mass[q] += (area * stuff.weight) / 4
          }
          const curl = (group, a, b, c, p, q, r) => {
            const l = (sized(p, q) + sized(q, r)) / 2
            bends[group].push([a, b, c, (l * l) / stuff.bend])
          }
          if (i > 0 && i < nx)
            curl(i % 3, id(i - 1, j), id(i, j), id(i + 1, j), f(i - 1, j), f(i, j), f(i + 1, j))
          if (j > 0 && j < ny)
            curl(3 + (j % 3), id(i, j - 1), id(i, j), id(i, j + 1), f(i, j - 1), f(i, j), f(i, j + 1))
          const h = hold(k, i / nx, j / ny, scale)
          if (h) {
            w[id(i, j)] = -1
            fixed.set(h, 3 * id(i, j))
          }
          room[id(i, j)] = Math.min(room[id(i, j)], crowd(k, i / nx, j / ny))
          if (push) {
            const h = push(k, i / nx, j / ny)
            if (h) {
              for (let a = 0; a < 3; a++) force[3 * id(i, j) + a] += h[a]
              forced[id(i, j)]++
            }
          }
        }
    })
    const h = mean / cells
    // A seam is three or four layers thick and bends less.
    for (const [a, b, c] of sewn) bends[6].push([a, b, c, (h * h) / (stuff.bend * 5)])
    for (let i = 0; i < n; i++) {
      w[i] = w[i] < 0 ? 0 : 1 / Math.max(mass[i], 1e-9)
      if (forced[i]) for (let a = 0; a < 3; a++) force[3 * i + a] /= forced[i]
      if (level === 0 && w[i]) for (let a = 0; a < 3; a++) P[3 * i + a] += 0.002 * dice()
    }
    const all = links.flat(),
      curls = bends.flat()
    const ends = Int32Array.from(all.flatMap((l) => l.slice(0, 2))),
      rest = Float64Array.from(all, (l) => l[2]),
      soft = Float64Array.from(all, (l) => l[3]),
      triples = Int32Array.from(curls.flatMap((l) => l.slice(0, 3))),
      limp = Float64Array.from(curls, (l) => l[3])
    const m = rest.length,
      nb = limp.length
    // Points nearer in the cloth than this are never pushed apart.
    const apart = Math.max(stuff.thick, 0.88 * h)
    const near = new Set()
    const ring = Array.from({ length: n }, () => [])
    for (let c = 0; c < m; c++) {
      ring[ends[2 * c]].push(ends[2 * c + 1])
      ring[ends[2 * c + 1]].push(ends[2 * c])
    }
    for (let a = 0; a < n; a++)
      for (const b of ring[a]) {
        near.add(a * n + b)
        for (const c of ring[b]) near.add(a * n + c)
      }
    const V = new Float64Array(3 * n),
      Q = new Float64Array(3 * n)
    const frame = 1 / 60,
      dt = frame / sub,
      frames = Math.round(seconds * 60)
    const size = 1 << 17,
      head = new Int32Array(size),
      next = new Int32Array(n)
    const cell = apart
    const hash = (i, j, k) => ((i * 73856093) ^ (j * 19349663) ^ (k * 83492791)) & (size - 1)
    let pairs = new Int32Array(1 << 16),
      np = 0
    const reach = apart * 1.5
    const search = () => {
      np = 0
      head.fill(-1)
      for (let a = 0; a < n; a++) {
        const k = hash(
          Math.floor(P[3 * a] / reach),
          Math.floor(P[3 * a + 1] / reach),
          Math.floor(P[3 * a + 2] / reach),
        )
        next[a] = head[k]
        head[k] = a
      }
      for (let a = 0; a < n; a++) {
        const [x, y, z] = [
          Math.floor(P[3 * a] / reach),
          Math.floor(P[3 * a + 1] / reach),
          Math.floor(P[3 * a + 2] / reach),
        ]
        for (let i = -1; i <= 1; i++)
          for (let j = -1; j <= 1; j++)
            for (let k = -1; k <= 1; k++)
              for (let b = head[hash(x + i, y + j, z + k)]; b >= 0; b = next[b]) {
                if (b <= a) continue
                const d =
                  (P[3 * a] - P[3 * b]) ** 2 +
                  (P[3 * a + 1] - P[3 * b + 1]) ** 2 +
                  (P[3 * a + 2] - P[3 * b + 2]) ** 2
                if (d > reach * reach || near.has(a * n + b)) continue
                if (2 * np + 2 > pairs.length) {
                  const more = new Int32Array(pairs.length * 2)
                  more.set(pairs)
                  pairs = more
                }
                pairs[2 * np] = a
                pairs[2 * np++ + 1] = b
              }
      }
    }
    const out = [0, 0, 0],
      dt2 = dt * dt
    const from = level ? null : P.slice()
    // Folds that have got through each other are drawn back the way they came: each
    // crossing thread moves so that the line where the two sheets meet grows shorter
    // (Volino and Magnenat-Thalmann 2006).
    const tri = Int32Array.from(grids.flatMap((g) => {
      const out = []
      for (let j = 0; j < g.ny; j++)
        for (let i = 0; i < g.nx; i++) {
          const [a, b, c, d] = [g.ids[g.at(i, j)], g.ids[g.at(i, j + 1)], g.ids[g.at(i + 1, j + 1)], g.ids[g.at(i + 1, j)]]
          out.push(a, b, c, a, c, d)
        }
      return out
    })) // prettier-ignore
    const cross = crossings(P, tri),
      shift = new Float64Array(3 * n),
      times = new Float64Array(n)
    let caught = 0
    const untangle = () => {
      shift.fill(0)
      times.fill(0)
      caught = 0
      const v = (i, j) => [P[3 * i] - P[3 * j], P[3 * i + 1] - P[3 * j + 1], P[3 * i + 2] - P[3 * j + 2]]
      const x = (a, b) => [
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0],
      ]
      const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
      const unit = (a) => {
        const l = Math.hypot(...a) || 1
        return a.map((q) => q / l)
      }
      cross((a, b, t, sides, w0) => {
        caught++
        const [i, j, k] = [tri[3 * t], tri[3 * t + 1], tri[3 * t + 2]]
        const N = unit(x(v(j, i), v(k, i))),
          E = unit(v(b, a)),
          en = dot(E, N)
        const G = [0, 0, 0]
        for (const c of sides) {
          let r = unit(x(N, x(E, v(c, a))))
          const inward = x(x(E, v(c, a)), E)
          if (dot(r, inward) < 0) r = r.map((q) => -q)
          const m = (2 * dot(E, r) * Math.sign(en)) / Math.max(0.15, Math.abs(en))
          for (let q = 0; q < 3; q++) G[q] += r[q] - m * N[q]
        }
        const g = unit(G)
        for (const [p, s, f] of [
          [a, 1, 1 - w0],
          [b, 1, w0],
          [i, -1, 0.33],
          [j, -1, 0.33],
          [k, -1, 0.33],
        ]) {
          // prettier-ignore
          if (!w[p]) continue
          for (let q = 0; q < 3; q++) shift[3 * p + q] += s * g[q] * f
          times[p] += f
        }
      })
      for (let i = 0; i < n; i++)
        if (times[i])
          for (let q = 0; q < 3; q++)
            P[3 * i + q] += (0.35 * h * shift[3 * i + q]) / Math.max(1, times[i])
    }
    for (let t = 0; t < frames; t++) {
      const on = push && t < frames * coax ? 1 : 0
      const ramp = level ? 1 : Math.min(1, t / (frames * 0.25))
      if (untie && t > frames * (level ? 0 : 0.2)) untangle()
      search()
      const slow = Math.exp(-dt * (t > frames * 0.75 ? 8 : drag))
      for (let s = 0; s < sub; s++) {
        for (let i = 0; i < n; i++) {
          const a = 3 * i
          Q[a] = P[a]
          Q[a + 1] = P[a + 1]
          Q[a + 2] = P[a + 2]
          if (!w[i]) {
            for (let q = 0; q < 3; q++)
              P[a + q] = from ? from[a + q] + (fixed[a + q] - from[a + q]) * ramp : fixed[a + q]
            continue
          }
          V[a + 1] -= 9.81 * dt
          if (on) for (let q = 0; q < 3; q++) V[a + q] += force[a + q] * dt
          const l = Math.hypot(V[a], V[a + 1], V[a + 2]),
            k = (l > 2.5 ? 2.5 / l : 1) * slow
          for (let q = 0; q < 3; q++) P[a + q] += (V[a + q] *= k) * dt
        }
        // Never turn this order round from step to step: that feeds the piece with speed.
        for (let c = 0; c < m; c++) {
          const a = ends[2 * c],
            b = ends[2 * c + 1],
            i = 3 * a,
            j = 3 * b,
            sum = w[a] + w[b]
          if (!sum) continue
          const x = P[j] - P[i],
            y = P[j + 1] - P[i + 1],
            z = P[j + 2] - P[i + 2]
          const d = Math.sqrt(x * x + y * y + z * z) || 1e-9
          const k = (d - rest[c]) / d / (sum + soft[c] / dt2)
          P[i] += x * k * w[a]
          P[i + 1] += y * k * w[a]
          P[i + 2] += z * k * w[a]
          P[j] -= x * k * w[b]
          P[j + 1] -= y * k * w[b]
          P[j + 2] -= z * k * w[b]
        }
        for (let c = 0; c < nb; c++) {
          const a = triples[3 * c],
            b = triples[3 * c + 1],
            d = triples[3 * c + 2]
          const k = 1 / (w[a] + 4 * w[b] + w[d] + limp[c] / dt2)
          for (let q = 0; q < 3; q++) {
            const l = (P[3 * a + q] - 2 * P[3 * b + q] + P[3 * d + q]) * k
            P[3 * a + q] -= l * w[a]
            P[3 * b + q] += 2 * l * w[b]
            P[3 * d + q] -= l * w[d]
          }
        }
        for (let c = 0; c < np; c++) {
          const a = pairs[2 * c],
            b = pairs[2 * c + 1],
            i = 3 * a,
            j = 3 * b,
            sum = w[a] + w[b]
          const x = P[j] - P[i],
            y = P[j + 1] - P[i + 1],
            z = P[j + 2] - P[i + 2]
          const d2 = x * x + y * y + z * z
          const gap = apart * Math.min(room[a], room[b])
          // Caught threads are let through, or they would be held on the wrong side.
          if (d2 >= gap * gap || !sum || (times[a] && times[b])) continue
          const d = Math.sqrt(d2) || 1e-6,
            k = ((d - gap) / d / sum) * 0.3
          // The way back is moved as well, so that contact gives no speed, and the two
          // rub: a fifth of what one slides along the other is lost at each step.
          for (let q = 0; q < 3; q++) {
            const e = (q === 0 ? x : q === 1 ? y : z) * k
            P[i + q] += e * w[a]
            Q[i + q] += e * w[a]
            P[j + q] -= e * w[b]
            Q[j + q] -= e * w[b]
            const slide = ((P[j + q] - Q[j + q] - P[i + q] + Q[i + q]) * 0.2) / sum
            P[i + q] += slide * w[a]
            P[j + q] -= slide * w[b]
          }
        }
        for (let i = 0; i < n; i++) {
          if (!w[i]) continue
          const a = 3 * i
          for (const f of solids) {
            const d = f(P[a], P[a + 1], P[a + 2], out) - stuff.thick
            if (d >= 0) continue
            for (let q = 0; q < 3; q++) P[a + q] -= d * out[q]
            // Friction holds back what slides along, up to its share of the push.
            const mx = P[a] - Q[a],
              my = P[a + 1] - Q[a + 1],
              mz = P[a + 2] - Q[a + 2]
            const dn = mx * out[0] + my * out[1] + mz * out[2]
            // It lands without a bounce.
            if (dn > 0) for (let q = 0; q < 3; q++) Q[a + q] += dn * out[q]
            const tx = mx - dn * out[0],
              ty = my - dn * out[1],
              tz = mz - dn * out[2]
            const l = Math.hypot(tx, ty, tz),
              g = l < 1e-9 ? 0 : Math.min(1, (stuff.grip * -d) / l)
            P[a] -= tx * g
            P[a + 1] -= ty * g
            P[a + 2] -= tz * g
          }
        }
        for (let i = 0; i < 3 * n; i++) V[i] = (P[i] - Q[i]) / dt
      }
    }
    if (log) {
      let v = 0,
        worst = 0,
        where
      for (let i = 0; i < n; i++) v += Math.hypot(V[3 * i], V[3 * i + 1], V[3 * i + 2]) / n
      for (let c = 0; c < m; c++)
        if (soft[c] < 1e-3) {
          const [i, j] = [3 * ends[2 * c], 3 * ends[2 * c + 1]]
          const l = Math.hypot(P[i] - P[j], P[i + 1] - P[j + 1], P[i + 2] - P[j + 2]) / rest[c]
          if (l > worst) [worst, where] = [l, [...P.slice(i, i + 3), rest[c]].map((x) => +x.toFixed(3))]
        }
      console.log(`${n} points, ${(h * 1e3).toFixed(1)} mm, still moving ${(v * 1e3).toFixed(1)} mm/s, stretch ${worst.toFixed(3)} at ${where}, contacts ${np}, crossings ${caught}, ${((Date.now() - t0) / 1e3).toFixed(1)} s`) // prettier-ignore
    }
  })
  return state
}

// ---- Solids --------------------------------------------------------------------------
export const ground = (y) => (_x, Y, _z, n) => {
  n[0] = n[2] = 0
  n[1] = 1
  return Y - y
}
// Any distance function; its slope is taken by small steps.
export function solid(f) {
  const e = 5e-4
  return (x, y, z, n) => {
    const d = f(x, y, z)
    if (d > 0.01) return d
    n[0] = f(x + e, y, z) - d
    n[1] = f(x, y + e, z) - d
    n[2] = f(x, y, z + e) - d
    const l = Math.hypot(n[0], n[1], n[2]) || 1
    n[0] /= l
    n[1] /= l
    n[2] /= l
    return d
  }
}

// A slow distance function, read once on a grid and then between its points.
export function sampled(f, low, high, step = 0.01) {
  const n = low.map((l, i) => Math.ceil((high[i] - l) / step) + 1)
  const g = new Float32Array(n[0] * n[1] * n[2])
  for (let k = 0, o = 0; k < n[2]; k++)
    for (let j = 0; j < n[1]; j++)
      for (let i = 0; i < n[0]; i++) g[o++] = f(low[0] + i * step, low[1] + j * step, low[2] + k * step)
  return (x, y, z) => {
    const p = [x, y, z].map((v, i) => Math.max(0, Math.min(n[i] - 1.001, (v - low[i]) / step)))
    const [i, j, k] = p.map(Math.floor),
      [u, v, w] = [p[0] - i, p[1] - j, p[2] - k]
    const at = (a, b, c) => g[((k + c) * n[1] + j + b) * n[0] + i + a]
    const row = (b, c) => at(0, b, c) + (at(1, b, c) - at(0, b, c)) * u
    const sheet = (c) => row(0, c) + (row(1, c) - row(0, c)) * v
    return sheet(0) + (sheet(1) - sheet(0)) * w
  }
}

// ---- What comes out --------------------------------------------------------------------
// One mesh with its own normals. flat holds each point's place in the pattern as
// [panel, across, down], in metres. Panels named in `turn` are seen from the far side.
export function skin(state, turn = []) {
  const { grids, P } = state
  const faces = [],
    flat = []
  grids.forEach((g, k) => {
    const at = flat.length
    for (let j = 0; j <= g.ny; j++)
      for (let i = 0; i <= g.nx; i++)
        flat.push({ id: g.ids[g.at(i, j)], panel: k, at: g.flat[g.at(i, j)] })
    for (let j = 0; j < g.ny; j++)
      for (let i = 0; i < g.nx; i++) {
        const [a, b, c, d] = [g.at(i, j), g.at(i, j + 1), g.at(i + 1, j + 1), g.at(i + 1, j)].map((q) => q + at) // prettier-ignore
        // The shorter diagonal lies better along a fold.
        const far = (p, q) => {
          const [m, n] = [3 * flat[p].id, 3 * flat[q].id]
          return Math.hypot(P[m] - P[n], P[m + 1] - P[n + 1], P[m + 2] - P[n + 2])
        }
        for (const t of far(a, c) < far(b, d)
          ? [
              [a, b, c],
              [a, c, d],
            ]
          : [
              [a, b, d],
              [b, c, d],
            ])
          // prettier-ignore
          faces.push(turn.includes(k) ? [t[0], t[2], t[1]] : t)
      }
  })
  const N = new Float64Array(P.length)
  for (const t of faces) {
    const [a, b, c] = t.map((q) => 3 * flat[q].id)
    const [x, y, z, X, Y, Z] = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2], P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]] // prettier-ignore
    const n = [y * Z - z * Y, z * X - x * Z, x * Y - y * X]
    for (const q of [a, b, c]) for (let i = 0; i < 3; i++) N[q + i] += n[i]
  }
  for (let i = 0; i < N.length; i += 3) {
    const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1
    for (let a = 0; a < 3; a++) N[i + a] /= l
  }
  return { P, N, faces, flat }
}
// Where the cloth runs through itself: the points of every thread that crosses a face it
// is not part of. An honest garment has none.
export function tangles({ P, faces, flat }) {
  const found = new Set()
  crossings(
    P,
    Int32Array.from(faces.flatMap((f) => f.map((q) => flat[q].id))),
  )((a, b) => found.add(a).add(b))
  return [...found]
}
// Every thread of the mesh that goes through a face, as told to hit(a, b, face, sides,
// share): its ends, the face, the far corners of its own faces, and how far along it
// lies. The threads are listed once and may be asked again when P has moved.
function crossings(P, tri) {
  const nt = tri.length / 3,
    edges = new Map()
  let long = 0
  for (let t = 0; t < nt; t++)
    for (let k = 0; k < 3; k++) {
      const [a, b, c] = [tri[3 * t + k], tri[3 * t + ((k + 1) % 3)], tri[3 * t + ((k + 2) % 3)]]
      if (a === b || b === c || a === c) continue
      const key = Math.min(a, b) * 1e7 + Math.max(a, b)
      if (edges.has(key)) edges.get(key)[2].push(c)
      else edges.set(key, [a, b, [c]])
      long += Math.hypot(P[3 * a] - P[3 * b], P[3 * a + 1] - P[3 * b + 1], P[3 * a + 2] - P[3 * b + 2]) / (3 * nt) // prettier-ignore
    }
  const list = [...edges.values()],
    size = 1 << 17,
    head = new Int32Array(size),
    lo = [0, 0, 0],
    hi = [0, 0, 0]
  let next = new Int32Array(1 << 18),
    face = new Int32Array(1 << 18)
  const seen = new Int32Array(nt)
  const hash = (i, j, k) => ((i * 73856093) ^ (j * 19349663) ^ (k * 83492791)) & (size - 1)
  return (hit) => {
    const cell = 1.6 * long
    const span = (q) => {
      for (let i = 0; i < 3; i++) {
        lo[i] = Infinity
        hi[i] = -Infinity
        for (const p of q) {
          lo[i] = Math.min(lo[i], P[3 * p + i])
          hi[i] = Math.max(hi[i], P[3 * p + i])
        }
        lo[i] = Math.floor(lo[i] / cell)
        hi[i] = Math.floor(hi[i] / cell)
      }
    }
    head.fill(-1)
    let n = 0
    for (let t = 0; t < nt; t++) {
      span([tri[3 * t], tri[3 * t + 1], tri[3 * t + 2]])
      for (let x = lo[0]; x <= hi[0]; x++)
        for (let y = lo[1]; y <= hi[1]; y++)
          for (let z = lo[2]; z <= hi[2]; z++) {
            if (n === next.length) {
              const more = [new Int32Array(2 * n), new Int32Array(2 * n)]
              more[0].set(next)
              more[1].set(face)
              ;[next, face] = more
            }
            const h = hash(x, y, z)
            face[n] = t
            next[n] = head[h]
            head[h] = n++
          }
    }
    seen.fill(-1)
    list.forEach(([a, b, sides], turn) => {
      span([a, b])
      const [px, py, pz] = [P[3 * a], P[3 * a + 1], P[3 * a + 2]]
      const [dx, dy, dz] = [P[3 * b] - px, P[3 * b + 1] - py, P[3 * b + 2] - pz]
      for (let x = lo[0]; x <= hi[0]; x++)
        for (let y = lo[1]; y <= hi[1]; y++)
          for (let z = lo[2]; z <= hi[2]; z++)
            for (let e = head[hash(x, y, z)]; e >= 0; e = next[e]) {
              const t = face[e]
              if (seen[t] === turn) continue
              seen[t] = turn
              const [i, j, k] = [tri[3 * t], tri[3 * t + 1], tri[3 * t + 2]]
              if (i === a || j === a || k === a || i === b || j === b || k === b) continue
              const [ox, oy, oz] = [P[3 * i], P[3 * i + 1], P[3 * i + 2]]
              const [ux, uy, uz] = [P[3 * j] - ox, P[3 * j + 1] - oy, P[3 * j + 2] - oz]
              const [vx, vy, vz] = [P[3 * k] - ox, P[3 * k + 1] - oy, P[3 * k + 2] - oz]
              const [hx, hy, hz] = [dy * vz - dz * vy, dz * vx - dx * vz, dx * vy - dy * vx]
              const det = ux * hx + uy * hy + uz * hz
              if (Math.abs(det) < 1e-14) continue
              const [sx, sy, sz] = [px - ox, py - oy, pz - oz]
              const p = (sx * hx + sy * hy + sz * hz) / det
              if (p < 0 || p > 1) continue
              const [gx, gy, gz] = [sy * uz - sz * uy, sz * ux - sx * uz, sx * uy - sy * ux]
              const q = (dx * gx + dy * gy + dz * gz) / det
              if (q < 0 || p + q > 1) continue
              const w = (vx * gx + vy * gy + vz * gz) / det
              if (w > 0 && w < 1) hit(a, b, t, sides, w)
            }
    })
  }
}
// How open each point is to the room, from 0 to 1: pictures of the piece alone, taken
// from many sides, tell which of its points each side can see. This keeps the narrow
// shade in a fold, which the coarser pass over the whole display cannot.
export function openness({ P, N, faces, flat }, { step = 0.004, sides = 80 } = {}) {
  const n = P.length / 3,
    low = [Infinity, Infinity, Infinity],
    high = [-Infinity, -Infinity, -Infinity]
  P.forEach((x, i) => {
    low[i % 3] = Math.min(low[i % 3], x)
    high[i % 3] = Math.max(high[i % 3], x)
  })
  const mid = low.map((l, i) => (l + high[i]) / 2),
    R = Math.hypot(...low.map((l, i) => high[i] - l)) / 2 + 0.02,
    size = Math.ceil((2 * R) / step)
  const sum = [new Float64Array(n), new Float64Array(n)],
    all = [new Float64Array(n), new Float64Array(n)]
  const S = new Float32Array(3 * n)
  for (let r = 0; r < sides; r++) {
    const y = 1 - (2 * (r + 0.5)) / sides
    if (y < -0.3) break
    const q = Math.sqrt(1 - y * y),
      d = [q * Math.cos(r * 2.39996), y, q * Math.sin(r * 2.39996)]
    let u = Math.abs(y) > 0.9 ? [0, -d[2], d[1]] : [d[2], 0, -d[0]]
    const l = Math.hypot(...u)
    u = u.map((x) => x / l)
    const v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]]
    const see = (x, y, z) => {
      const p = [x - mid[0], y - mid[1], z - mid[2]]
      const dot = (e) => p[0] * e[0] + p[1] * e[1] + p[2] * e[2]
      return [(dot(u) + R) / step, (dot(v) + R) / step, dot(d)]
    }
    for (let i = 0; i < n; i++) S.set(see(P[3 * i], P[3 * i + 1], P[3 * i + 2]), 3 * i)
    const Z = new Float32Array(size * size).fill(-1e9)
    for (const t of faces) {
      const [a, b, c] = t.map((q) => 3 * flat[q].id)
      const [x0, y0, x1, y1, x2, y2] = [S[a], S[a + 1], S[b], S[b + 1], S[c], S[c + 1]]
      const area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0)
      if (Math.abs(area) < 1e-9) continue
      const right = Math.floor(Math.max(x0, x1, x2) - 0.5),
        down = Math.floor(Math.max(y0, y1, y2) - 0.5)
      for (let y = Math.ceil(Math.min(y0, y1, y2) - 0.5); y <= down; y++)
        for (let x = Math.ceil(Math.min(x0, x1, x2) - 0.5); x <= right; x++) {
          const e = ((x + 0.5 - x0) * (y2 - y0) - (x2 - x0) * (y + 0.5 - y0)) / area,
            f = ((x1 - x0) * (y + 0.5 - y0) - (x + 0.5 - x0) * (y1 - y0)) / area
          if (e < 0 || f < 0 || e + f > 1) continue
          const z = (1 - e - f) * S[a + 2] + e * S[b + 2] + f * S[c + 2]
          if (z > Z[y * size + x]) Z[y * size + x] = z
        }
    }
    for (let i = 0; i < n; i++) {
      const j = 3 * i,
        turn = N[j] * d[0] + N[j + 1] * d[1] + N[j + 2] * d[2],
        side = turn > 0 ? 0 : 1,
        k = Math.abs(turn) * (y > 0 ? 1 : 0.4)
      const s = (side ? -1 : 1) * 1.5 * step
      const p = see(P[j] + N[j] * s, P[j + 1] + N[j + 1] * s, P[j + 2] + N[j + 2] * s)
      all[side][i] += k
      if (Z[Math.floor(p[1]) * size + Math.floor(p[0])] < p[2] + step) sum[side][i] += k
    }
  }
  // A layer that lies wrong side out in a fold is lit on the side that is seen.
  return Float64Array.from({ length: n }, (_, i) => Math.max(...[0, 1].map((s) => (all[s][i] ? sum[s][i] / all[s][i] : 0)))) // prettier-ignore
}

// The flat pattern of a surface that is drawn in space. `net` holds its points in rows,
// `run` how long each row is up to a point, `down` the same along the columns. Longer
// than on the surface, there is cloth to spare. Every thread and slant comes as near its
// length as a plane allows. Without this, cloth cut by rows and columns alone pulls into
// hard creases across the slant.
export function flatten(net, run, down, log) {
  const [m, k] = [net.length - 1, net[0].length - 1]
  const middle = Math.round(k / 2)
  const flat = net.map((row, i) => row.map((_, j) => [run[i][j] - run[i][middle], down[i][j]]))
  const ties = []
  for (let i = 0; i <= m; i++)
    for (let j = 0; j <= k; j++) {
      const wide = j < k ? run[i][j + 1] - run[i][j] : 0,
        deep = i < m ? down[i + 1][j] - down[i][j] : 0
      if (wide) ties.push([flat[i][j], flat[i][j + 1], wide])
      if (deep) ties.push([flat[i][j], flat[i + 1][j], deep])
      if (!wide || !deep) continue
      // The slant between two threads keeps the angle that they have in space.
      const [u, v] = [net[i][j + 1], net[i + 1][j]].map((q) => q.map((e, c) => e - net[i][j][c]))
      const dot = u[0] * v[0] + u[1] * v[1] + u[2] * v[2]
      const lean = Math.max(-0.9, Math.min(0.9, dot / (Math.hypot(...u) * Math.hypot(...v) || 1)))
      const slant = (sign) => Math.sqrt(wide ** 2 + deep ** 2 + sign * 2 * wide * deep * lean)
      ties.push([flat[i][j], flat[i + 1][j + 1], slant(1)])
      ties.push([flat[i][j + 1], flat[i + 1][j], slant(-1)])
    }
  const back = ties.toReversed()
  for (let r = 0; r < 4000; r++)
    for (const [a, b, l] of r % 2 ? ties : back) {
      const [x, y] = [b[0] - a[0], b[1] - a[1]]
      const now = Math.hypot(x, y) || 1e-9
      const e = (0.4 * (now - l)) / now
      a[0] += e * x
      a[1] += e * y
      b[0] -= e * x
      b[1] -= e * y
    }
  if (log) {
    const off = ties.map(([a, b, l]) => Math.abs(Math.hypot(a[0] - b[0], a[1] - b[1]) / l - 1))
    off.sort((a, b) => a - b)
    console.log(`flat pattern: half of it within ${(100 * off[off.length >> 1]).toFixed(1)} %, all but a twentieth within ${(100 * off[Math.floor(off.length * 0.95)]).toFixed(1)} %`) // prettier-ignore
  }
  return flat
}
