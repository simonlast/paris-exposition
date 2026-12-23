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

// The air of a still summer day: hardly any for a while, then a breath of it that
// comes and goes. `breaths` lists the middle, the length and the strength of each,
// in seconds and metres a second. Eddies of every size from a hand to a house
// drift along with it, so that a push runs down the cloth instead of moving all
// of it. Everything repeats after `loop` seconds.
function air({ still = 0.3, breaths = [], turn = 0, rough = 0.4, seed }, loop) {
  const roll = dice(seed)
  const phase = Array.from({ length: 6 }, () => 2 * PI * roll())
  const speedAt = (t) => {
    let v =
      still *
      (1 +
        0.35 * sin((2 * PI * 3 * t) / loop + phase[0]) +
        0.25 * sin((2 * PI * 7 * t) / loop + phase[1]))
    for (const [middle, long, strong] of breaths) {
      const far = ((((t - middle) / loop + 0.5) % 1) + 1) % 1
      const x = ((far - 0.5) * loop) / long
      // It comes a little faster than it dies away.
      if (x > -0.4 && x < 0.6) v += strong * sin((PI * (x + 0.4) ** 0.8) / 1) ** 2
    }
    return max(0, v)
  }
  let whole = 0
  const ticks = Math.round(loop * 60)
  const way = new Float64Array(ticks + 1)
  for (let k = 0; k < ticks; k++) way[k + 1] = way[k] + speedAt((k + 0.5) / 60) / 60
  const driftAt = (t) => {
    const k = (t * 60) / ticks,
      turns = floor(k),
      at = (k - turns) * ticks
    const i = min(ticks - 1, floor(at))
    return turns * way[ticks] + way[i] + (at - i) * (way[i + 1] - way[i])
  }
  const count = 14
  const eddies = new Float64Array(count * 8)
  for (let k = 0; k < count; k++) {
    const size = 0.45 * (4.2 / 0.45) ** ((k + roll()) / count)
    // Large eddies are stronger, as in any wind.
    const strong = size ** (1 / 3)
    whole += strong * strong * 0.5
    const wave = (2 * PI) / size
    const lift = PI * (roll() - 0.5),
      side = PI * (roll() - 0.5) * 0.7
    const d = [cos(lift) * cos(side), sin(lift) * cos(side), sin(side)]
    // Air cannot pile up, so it moves across the direction in which it changes.
    const pick = [roll() - 0.5, roll() - 0.5, roll() - 0.5]
    const m = pick[0] * d[0] + pick[1] * d[1] + pick[2] * d[2]
    const c = pick.map((v, e) => v - m * d[e])
    const l = hypot(...c)
    // They also change by themselves, by a whole number of turns in a loop.
    const passed = (wave * d[0] * way[ticks]) / (2 * PI)
    const turns = Math.round(passed + ((roll() - 0.5) * loop * 0.2) / size) - passed
    eddies.set(
      [
        wave * d[0],
        wave * d[1],
        wave * d[2],
        ...c.map((v) => (strong * v) / l),
        2 * PI * roll(),
        (2 * PI * turns) / loop,
      ],
      8 * k,
    )
  }
  const even = sqrt(3 / whole)
  let speed = 0,
    veer = 0,
    drift = 0,
    now = 0
  return {
    get speed() {
      return speed
    },
    at(t, gust = 1) {
      speed = gust * speedAt(t)
      veer =
        turn +
        0.3 * sin((2 * PI * 2 * t) / loop + phase[2]) +
        0.2 * sin((2 * PI * 5 * t) / loop + phase[3])
      drift = driftAt(t)
      now = t
    },
    // Writes the wind at a point.
    read(x, y, z, out) {
      let u = 0,
        v = 0,
        w = 0
      for (let k = 0; k < count * 8; k += 8) {
        const s = sin(
          eddies[k] * (x - drift) +
            eddies[k + 1] * y +
            eddies[k + 2] * z +
            eddies[k + 6] +
            eddies[k + 7] * now,
        )
        u += s * eddies[k + 3]
        v += s * eddies[k + 4]
        w += s * eddies[k + 5]
      }
      // No wind, no eddies.
      const stir = rough * (min(0.2, speed) + speed) * even
      out[0] = speed * cos(veer) + stir * u
      out[1] = stir * v
      out[2] = speed * sin(veer) + stir * w
    },
  }
}

// spec.rest(u, v) lays the cloth out flat, in metres. spec.start(u, v) hangs it.
// spec.held(i, j) says which points the rope or the bar keeps in place.
export function hang(spec) {
  const {
    nx,
    ny,
    rest,
    start,
    held,
    weight = 0.17,
    pole,
    seconds,
    settle = 8,
    shake = 0,
    fps = 10,
  } = spec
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
      abs(
        (flat[b] - flat[a]) * (flat[c + 1] - flat[a + 1]) -
          (flat[c] - flat[a]) * (flat[b + 1] - flat[a + 1]),
      ) / 2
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
  // Wool bunting: `shear` in newtons a metre on the bias, `bend` in newton metres.
  // It bends far more easily than one expects. Ten times these and it looks like
  // oilcloth.
  const { stretch = 2e-6, shear = 25, bend = 1.5e-4 } = spec
  const bias = 1 / shear
  const long = (a, b) => hypot(flat[2 * a] - flat[2 * b], flat[2 * a + 1] - flat[2 * b + 1])
  const tie = (a, b, c, part = 1) => {
    const d = part * long(a, b)
    if (d < 1e-5) return
    from.push(a)
    to.push(b)
    span.push(d)
    give.push(c)
  }
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      const a = id(i, j)
      const edge = i === nx || j === 0 || j === ny ? 0.2 : 1
      if (i < nx) tie(a, id(i + 1, j), stretch)
      // A cord through the hem at the free end draws it together.
      if (j < ny) tie(a, id(i, j + 1), stretch, i === nx ? (spec.cord ?? 1) : 1)
      if (i < nx && j < ny) {
        tie(a, id(i + 1, j + 1), bias)
        tie(id(i + 1, j), id(i, j + 1), bias)
      }
      const wide = long(id(0, 0), id(1, 0)),
        tall = long(id(0, 0), id(0, 1))
      if (i + 2 <= nx) tie(a, id(i + 2, j), (wide ** 3 / (36 * bend * tall)) * edge)
      if (j + 2 <= ny && !(spec.cord && i === nx))
        tie(a, id(i, j + 2), (tall ** 3 / (36 * bend * wide)) * edge)
    }
  // Folds that a tie holds in the cloth: two pleats side by side, each this share of its
  // width across, for every step along the flag.
  if (spec.pleats)
    for (let i = 1; i < nx; i++) {
      const share = spec.pleats(i / nx),
        middle = Math.round(0.46 * ny)
      if (share >= 1) continue
      tie(id(i, 0), id(i, middle), 1e-4, share)
      tie(id(i, middle), id(i, ny), 1e-4, share)
    }
  // No point can be farther from the rope than the cloth is long.
  const leash =
    spec.leash === false ? null : Float64Array.from({ length: n }, (_, k) => 1.004 * flat[2 * k])
  const steps = spec.steps ?? 12
  const dt = 1 / (60 * steps)
  const count = from.length
  const A = Int32Array.from(from),
    B = Int32Array.from(to),
    D = Float64Array.from(span),
    G = Float64Array.from(give, (g) => g / (dt * dt))
  const wind = air(spec.wind, spec.loop ?? seconds)
  const push = new Float64Array(3 * n),
    gale = [0, 0, 0]
  const grip = spec.grip ?? 0.015
  const thick = spec.thick ?? 0.8 * (span[0] ?? 0.04)
  const cells = new Int32Array(1 << 14),
    next = new Int32Array(n)
  const bucket = (x, y, z) => ((x * 73856093) ^ (y * 19349663) ^ (z * 83492791)) & (cells.length - 1)
  const speeds = new Float64Array(3 * n)
  // The air's push, from how fast it meets each face.
  function blow(t) {
    // The first minute blows harder, to shake out the folds it was hung with.
    wind.at(t, t < settle + shake ? 2 : 1)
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
      wind.read(
        (p[a] + p[b] + p[c]) / 3,
        (p[a + 1] + p[b + 1] + p[c + 1]) / 3,
        (p[a + 2] + p[b + 2] + p[c + 2]) / 3,
        gale,
      )
      const rx = gale[0] - (speeds[a] + speeds[b] + speeds[c]) / 3
      const ry = gale[1] - (speeds[a + 1] + speeds[b + 1] + speeds[c + 1]) / 3
      const rz = gale[2] - (speeds[a + 2] + speeds[b + 2] + speeds[c + 2]) / 3
      const into = rx * x + ry * y + rz * z
      const size = hypot(rx, ry, rz)
      // 1.2 kg of air to the cubic metre. A little drag along the face as well.
      // A plate held nearly along the wind is pushed harder than its slant.
      const slant = abs(into) / (size + 1e-9)
      const press = 0.5 * 1.2 * ((2 * PI) / (4 + PI * slant)) * areas[f] * size * into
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
                const slip = grip * (p[3 * k + e] - q[3 * k + e] - (p[3 * m + e] - q[3 * m + e]))
                if (inverse[k]) p[3 * k + e] -= slip / 2
                if (inverse[m]) p[3 * m + e] += slip / 2
              }
            }
    }
  }
  function step(t, k) {
    if (k % 4 === 0) blow(t)
    q.set(p)
    // Wool rubs on wool. In still air this brings a cloth to rest within seconds.
    const lost = 0.25 + 4 * max(0, 1 - wind.speed / 0.1)
    for (let i = 0; i < n; i++) {
      if (!inverse[i]) continue
      const slow = 1 - lost * dt
      for (let e = 0; e < 3; e++) {
        speeds[3 * i + e] =
          (speeds[3 * i + e] + dt * (push[3 * i + e] * inverse[i] - (e === 1 ? 9.81 : 0))) * slow
        p[3 * i + e] += dt * speeds[3 * i + e]
      }
    }
    for (let c = 0; c < count; c++) {
      const a = A[c],
        b = B[c]
      const w = inverse[a] + inverse[b]
      if (!w) continue
      const dx = p[3 * a] - p[3 * b],
        dy = p[3 * a + 1] - p[3 * b + 1],
        dz = p[3 * a + 2] - p[3 * b + 2]
      const d = sqrt(dx * dx + dy * dy + dz * dz) || 1e-9
      const r = (d - D[c]) / (w + G[c]) / d
      const fa = -r * inverse[a],
        fb = r * inverse[b]
      p[3 * a] += fa * dx
      p[3 * a + 1] += fa * dy
      p[3 * a + 2] += fa * dz
      p[3 * b] += fb * dx
      p[3 * b + 1] += fb * dy
      p[3 * b + 2] += fb * dz
    }
    if (leash)
      for (let j = 0; j <= ny; j++)
        for (let i = 1; i <= nx; i++) {
          const a = 3 * id(i, j),
            b = 3 * id(0, j)
          const dx = p[a] - p[b],
            dy = p[a + 1] - p[b + 1],
            dz = p[a + 2] - p[b + 2]
          const d = sqrt(dx * dx + dy * dy + dz * dz),
            r = hypot(leash[id(i, j)], flat[2 * id(i, j) + 1] - flat[2 * id(0, j) + 1])
          if (d <= r) continue
          p[a] = p[b] + (dx * r) / d
          p[a + 1] = p[b + 1] + (dy * r) / d
          p[a + 2] = p[b + 2] + (dz * r) / d
        }
    // Led towards the way it hung before, so that a loop can close. Folds still keep apart.
    if (lead) {
      const { goal, rate } = lead.at(t - settle),
        share = 1 - Math.exp(-rate * dt)
      for (let i = 0; i < n; i++)
        if (inverse[i]) for (let e = 3 * i; e < 3 * i + 3; e++) p[e] += share * (goal[e] - p[e])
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
  // A run can take up another at one of its moments.
  const { lead } = spec
  if (lead) {
    p.set(lead.now)
    for (let i = 0; i < 3 * n; i++) speeds[i] = (lead.now[i] - lead.before[i]) * fps
  }
  const first = Math.round((settle + (lead?.from ?? 0)) * 60),
    last = Math.round((settle + (lead?.to ?? seconds)) * 60)
  for (let f = lead ? first : 0; f < last; f++) {
    for (let k = 0; k < steps; k++) step(f / 60 + k * dt, k)
    if (f >= first && (f - first) % (60 / fps) === 0) frames.push(Float32Array.from(p))
  }
  return { frames, faces: Uint32Array.from(faces), flat, nx, ny, fps }
}
