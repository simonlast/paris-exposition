// A sheet of wool bunting in light air, worked out ahead of time.
//
// Lengths are metres and times seconds. The pole stands on y, the wind blows
// towards +x. The cloth is a net of points joined by threads (extended position
// based dynamics), with its own weight, the push of the air on every face, a
// pole it cannot pass through, and folds that cannot pass through each other.
const { abs, cos, floor, hypot, min, max, PI, sin, sqrt } = Math

// Small numbers that repeat from run to run.
export function dice(seed) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Slow gusts, and eddies that drift downwind.
function air({ mean, gust, turn = 0, seed }) {
  const roll = dice(seed)
  const slow = [0.071, 0.113, 0.19, 0.31].map((f) => [2 * PI * f, 2 * PI * roll()])
  const eddies = Array.from({ length: 7 }, () => {
    const size = 0.7 + 2.6 * roll()
    const k = (2 * PI) / size
    const tilt = PI * (roll() - 0.5)
    return [k * cos(tilt), k * sin(tilt), k * 0.6 * (roll() - 0.5), 2 * PI * roll(), 2 * PI * roll(), 2 * PI * roll()]
  })
  let speed = 0,
    veer = 0,
    drift = 0
  return {
    at(t) {
      const wave = slow.reduce((s, [w, p], i) => s + sin(w * t + p) / (1 + 0.4 * i), 0) / 2.3
      speed = max(0.08, mean + gust * (wave > 0 ? wave * (0.6 + wave) : 0.7 * wave))
      veer = turn + 0.5 * sin(0.37 * t + slow[0][1]) + 0.3 * sin(0.83 * t + slow[1][1])
      drift = (mean + 0.35 * gust) * t
    },
    // Writes the wind at a point.
    read(x, y, z, out) {
      let u = 0,
        v = 0,
        w = 0
      for (const [kx, ky, kz, a, b, c] of eddies) {
        const p = kx * (x - drift) + ky * y + kz * z
        u += sin(p + a)
        v += sin(p + b)
        w += sin(p + c)
      }
      const rough = 0.2 * (0.25 + speed)
      out[0] = speed * cos(veer) + rough * u
      out[1] = 0.6 * rough * v
      out[2] = speed * sin(veer) + 1.15 * rough * w
    },
  }
}

// spec.rest(u, v) lays the cloth out flat, in metres. spec.start(u, v) hangs it.
// spec.held(i, j) says which points the rope or the bar keeps in place.
export function hang(spec) {
  const { nx, ny, rest, start, held, weight = 0.17, pole, seconds, settle = 7, fps = 15 } = spec
  const n = (nx + 1) * (ny + 1)
  const id = (i, j) => j * (nx + 1) + i
  const p = new Float64Array(3 * n),
    q = new Float64Array(3 * n),
    s = new Float64Array(3 * n)
  const flat = new Float64Array(2 * n)
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      flat.set(rest(i / nx, j / ny), 2 * id(i, j))
      p.set(start(i / nx, j / ny), 3 * id(i, j))
    }
  const faces = []
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const [a, b, c, d] = [id(i, j), id(i + 1, j), id(i + 1, j + 1), id(i, j + 1)]
      if ((i + j) % 2) faces.push(a, b, d, b, c, d)
      else faces.push(a, b, c, a, c, d)
    }
  const mass = new Float64Array(n)
  const areas = []
  for (let k = 0; k < faces.length; k += 3) {
    const [a, b, c] = [0, 1, 2].map((e) => 2 * faces[k + e])
    const area =
      abs((flat[b] - flat[a]) * (flat[c + 1] - flat[a + 1]) - (flat[c] - flat[a]) * (flat[b + 1] - flat[a + 1])) / 2
    areas.push(area)
    for (let e = 0; e < 3; e++) mass[faces[k + e]] += (area * weight) / 3
  }
  // Hems and the canvas at the rope weigh more than the field.
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) if (i === nx || j === 0 || j === ny || i === 0) mass[id(i, j)] *= 1.8
  const inverse = Float64Array.from(mass, (m) => 1 / m)
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) if (held(i, j)) inverse[id(i, j)] = 0
  // Threads: along and across, on the bias, and past the next one for stiffness.
  const from = [],
    to = [],
    span = [],
    give = []
  const { stretch = 2e-6, bias = 2e-4, stiff = 6e-2 } = spec
  const tie = (a, b, c) => {
    const d = hypot(flat[2 * a] - flat[2 * b], flat[2 * a + 1] - flat[2 * b + 1])
    if (d < 1e-5) return
    from.push(a)
    to.push(b)
    span.push(d)
    give.push(c)
  }
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      const a = id(i, j)
      const edge = i === nx || j === 0 || j === ny ? 0.25 : 1
      if (i < nx) tie(a, id(i + 1, j), stretch)
      if (j < ny) tie(a, id(i, j + 1), stretch)
      if (i < nx && j < ny) {
        tie(a, id(i + 1, j + 1), bias)
        tie(id(i + 1, j), id(i, j + 1), bias)
      }
      if (i + 2 <= nx) tie(a, id(i + 2, j), stiff * edge)
      if (j + 2 <= ny) tie(a, id(i, j + 2), stiff * edge)
    }
  const steps = spec.steps ?? 14
  const dt = 1 / (60 * steps)
  const count = from.length
  const wind = air(spec.wind)
  const push = new Float64Array(3 * n),
    gale = [0, 0, 0]
  const thick = spec.thick ?? 0.55 * (span[0] ?? 0.04)
  const cells = new Int32Array(1 << 14),
    next = new Int32Array(n)
  const bucket = (x, y, z) => ((x * 73856093) ^ (y * 19349663) ^ (z * 83492791)) & (cells.length - 1)
  const speeds = new Float64Array(3 * n)
  // The air's push, from how fast it meets each face.
  function blow(t) {
    wind.at(t)
    push.fill(0)
    for (let k = 0, f = 0; k < faces.length; k += 3, f++) {
      const a = 3 * faces[k],
        b = 3 * faces[k + 1],
        c = 3 * faces[k + 2]
      const ux = p[b] - p[a],
        uy = p[b + 1] - p[a + 1],
        uz = p[b + 2] - p[a + 2]
      const vx = p[c] - p[a],
        vy = p[c + 1] - p[a + 1],
        vz = p[c + 2] - p[a + 2]
      let x = uy * vz - uz * vy,
        y = uz * vx - ux * vz,
        z = ux * vy - uy * vx
      const l = hypot(x, y, z) || 1
      x /= l
      y /= l
      z /= l
      wind.read((p[a] + p[b] + p[c]) / 3, (p[a + 1] + p[b + 1] + p[c + 1]) / 3, (p[a + 2] + p[b + 2] + p[c + 2]) / 3, gale)
      const rx = gale[0] - (speeds[a] + speeds[b] + speeds[c]) / 3
      const ry = gale[1] - (speeds[a + 1] + speeds[b + 1] + speeds[c + 1]) / 3
      const rz = gale[2] - (speeds[a + 2] + speeds[b + 2] + speeds[c + 2]) / 3
      const into = rx * x + ry * y + rz * z
      const size = hypot(rx, ry, rz)
      // 1.2 kg of air to the cubic metre. A little drag along the face as well.
      const press = 0.5 * 1.2 * 1.25 * areas[f] * size * into
      const rub = 0.5 * 1.2 * 0.06 * areas[f] * size
      for (const e of [a, b, c]) {
        push[e] += (press * x + rub * rx) / 3
        push[e + 1] += (press * y + rub * ry) / 3
        push[e + 2] += (press * z + rub * rz) / 3
      }
    }
  }
  // Keep separate folds apart.
  function part() {
    cells.fill(-1)
    const g = 1 / thick
    for (let k = 0; k < n; k++) {
      const h = bucket(floor(p[3 * k] * g), floor(p[3 * k + 1] * g), floor(p[3 * k + 2] * g))
      next[k] = cells[h]
      cells[h] = k
    }
    for (let k = 0; k < n; k++) {
      const x = floor(p[3 * k] * g),
        y = floor(p[3 * k + 1] * g),
        z = floor(p[3 * k + 2] * g)
      for (let a = -1; a <= 1; a++)
        for (let b = -1; b <= 1; b++)
          for (let c = -1; c <= 1; c++)
            for (let m = cells[bucket(x + a, y + b, z + c)]; m >= 0; m = next[m]) {
              if (m <= k) continue
              const dx = p[3 * k] - p[3 * m],
                dy = p[3 * k + 1] - p[3 * m + 1],
                dz = p[3 * k + 2] - p[3 * m + 2]
              const d2 = dx * dx + dy * dy + dz * dz
              if (d2 >= thick * thick || d2 < 1e-12) continue
              const own = hypot(flat[2 * k] - flat[2 * m], flat[2 * k + 1] - flat[2 * m + 1])
              const keep = min(thick, own)
              const d = sqrt(d2)
              if (d >= keep) continue
              const w = inverse[k] + inverse[m]
              if (!w) continue
              const r = (0.5 * (keep - d)) / (d * w)
              for (const [e, side] of [
                [k, 1],
                [m, -1],
              ]) {
                const f = side * r * inverse[e]
                p[3 * e] += f * dx
                p[3 * e + 1] += f * dy
                p[3 * e + 2] += f * dz
                // Cloth on cloth hardly slides.
              }
              for (let e = 0; e < 3; e++) {
                const slip = 0.12 * (p[3 * k + e] - q[3 * k + e] - (p[3 * m + e] - q[3 * m + e]))
                if (inverse[k]) p[3 * k + e] -= slip / 2
                if (inverse[m]) p[3 * m + e] += slip / 2
              }
            }
    }
  }
  function step(t, k) {
    if (k % 4 === 0) blow(t)
    q.set(p)
    for (let i = 0; i < n; i++) {
      if (!inverse[i]) continue
      const slow = 1 - 0.25 * dt
      for (let e = 0; e < 3; e++) {
        speeds[3 * i + e] = (speeds[3 * i + e] + dt * (push[3 * i + e] * inverse[i] - (e === 1 ? 9.81 : 0))) * slow
        p[3 * i + e] += dt * speeds[3 * i + e]
      }
    }
    for (let c = 0; c < count; c++) {
      const a = from[c],
        b = to[c]
      const w = inverse[a] + inverse[b]
      if (!w) continue
      const dx = p[3 * a] - p[3 * b],
        dy = p[3 * a + 1] - p[3 * b + 1],
        dz = p[3 * a + 2] - p[3 * b + 2]
      const d = sqrt(dx * dx + dy * dy + dz * dz) || 1e-9
      const r = (d - span[c]) / (w + give[c] / (dt * dt)) / d
      const fa = -r * inverse[a],
        fb = r * inverse[b]
      p[3 * a] += fa * dx
      p[3 * a + 1] += fa * dy
      p[3 * a + 2] += fa * dz
      p[3 * b] += fb * dx
      p[3 * b + 1] += fb * dy
      p[3 * b + 2] += fb * dz
    }
    if (k % 2 === 0) part()
    if (pole)
      for (let i = 0; i < n; i++) {
        if (!inverse[i]) continue
        const x = p[3 * i] - (pole.x ?? 0),
          z = p[3 * i + 2] - (pole.z ?? 0)
        const d = hypot(x, z)
        if (d < pole.r && p[3 * i + 1] < (pole.top ?? 1e9)) {
          p[3 * i] += (x / (d || 1)) * (pole.r - d)
          p[3 * i + 2] += (z / (d || 1)) * (pole.r - d)
          // It rubs on the pole.
          p[3 * i + 1] += 0.3 * (q[3 * i + 1] - p[3 * i + 1])
        }
      }
    for (let i = 0; i < 3 * n; i++) speeds[i] = (p[i] - q[i]) / dt
  }
  const frames = []
  const first = settle * 60,
    last = (settle + seconds) * 60
  for (let f = 0; f < last; f++) {
    for (let k = 0; k < steps; k++) step(f / 60 + k * dt, k)
    if (f >= first && (f - first) % (60 / fps) === 0) frames.push(Float32Array.from(p))
  }
  return { frames, faces: Uint32Array.from(faces), flat, nx, ny, fps }
}
