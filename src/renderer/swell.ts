// Waves that cross a whole basin, thrown back by its rim and by the stones that stand in it.
//
// Jets that never rest keep a basin in a steady swell. It is a sum of a few wavelengths, and each
// swings at the one pace that weight and surface tension give it. So the water never has to be
// worked out again: for every wavelength two still pictures say how far each place swings in time
// with a clock and a quarter turn later, and all times in between follow from these. Nothing
// repeats, because the paces have no common round.
//
// The pictures come from the wave equation on a grid. The jets drive it until as much dies as
// comes in. Where a neighbour is stone the water meets a wall, which gives the echoes.

export type Swell = {
  // Dots along a side, a power of two, and the side in metres, about the middle of the basin.
  size: number
  wide: number
  // The basin's edge and the stones in it, each convex and turning the same way.
  rim: [number, number][]
  stones: [number, number][][]
  // Where water lands. Those of one `place` swing nearly together, as rings start from a place
  // and not from each drop.
  falls: { x: number; z: number; place: number }[]
  // Wavelengths in metres, and the mean steepness each has over the basin.
  waves: { long: number; steep: number }[]
  // How far waves run until a third is left, in wavelengths.
  runs: number
}
const roll = (n: number) => {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return v - Math.floor(v)
}
const within = (line: [number, number][], x: number, z: number) => {
  let side = 0
  for (let i = 0; i < line.length; i++) {
    const [a, b] = line[i],
      [c, d] = line[(i + 1) % line.length],
      s = Math.sign((c - a) * (z - b) - (d - b) * (x - a))
    if (side && s && s !== side) return false
    side ||= s
  }
  return true
}
/** Turns a second, as an angle, of a wave so long. */
export const pace = (long: number) => {
  const k = (2 * Math.PI) / long
  return Math.sqrt(9.81 * k + 7.3e-5 * k ** 3)
}

// Heights of one wavelength in time with the clock and a quarter turn later, on a grid of n x n.
export function swing(o: Swell, w: number, n: number) {
  const { long } = o.waves[w],
    dot = o.wide / n,
    all = n * n
  const wet = new Uint8Array(all),
    own: number[] = []
  for (let j = 1; j < n - 1; j++)
    for (let i = 1; i < n - 1; i++) {
      const x = (i + 0.5) * dot - o.wide / 2,
        z = (j + 0.5) * dot - o.wide / 2
      if (!within(o.rim, x, z) || o.stones.some((s) => within(s, x, z))) continue
      wet[j * n + i] = 1
      own.push(j * n + i)
    }
  const cells = Int32Array.from(own),
    beside = new Int32Array(cells.length * 4)
  cells.forEach((q, c) =>
    [q - 1, q + 1, q - n, q + n].forEach((p, e) => (beside[4 * c + e] = wet[p] ? p : q)),
  )
  // Steps in one swing, a multiple of four, and dots a wave runs in one step.
  const steps = 4 * Math.ceil(long / dot / 0.62 / 4),
    run = long / dot / steps,
    much = run * run,
    fade = Math.exp((-2 * run * dot) / (o.runs * long)),
    turns = Math.ceil((2.6 * o.runs + 6) / 1)
  // Every fall presses on a round patch a good third of a wave wide.
  const reach = Math.max(1, (0.2 * long) / dot),
    press: { q: number; re: number; im: number }[] = []
  o.falls.forEach(({ x, z, place }, f) => {
    const cx = (x + o.wide / 2) / dot - 0.5,
      cz = (z + o.wide / 2) / dot - 0.5,
      at = 2 * Math.PI * (roll(place * 17 + w * 5.3) + 0.16 * roll(f * 3.1 + w)),
      hits = 0.6 + 0.8 * roll(f + 0.5 + w)
    for (let j = Math.ceil(cz - 2 * reach); j <= cz + 2 * reach; j++)
      for (let i = Math.ceil(cx - 2 * reach); i <= cx + 2 * reach; i++) {
        const q = j * n + i
        if (!wet[q]) continue
        const much = hits * Math.exp(-((i - cx) ** 2 + (j - cz) ** 2) / (reach * reach))
        press.push({ q, re: much * Math.cos(at), im: much * Math.sin(at) })
      }
  })
  let now = new Float32Array(all),
    last = new Float32Array(all)
  const go = (t: number) => {
    const c = Math.cos((2 * Math.PI * t) / steps),
      s = Math.sin((2 * Math.PI * t) / steps)
    for (let c_ = 0, b = 0; c_ < cells.length; c_++, b += 4) {
      const q = cells[c_],
        u = now[q]
      last[q] =
        u +
        fade * (u - last[q]) +
        much * (now[beside[b]] + now[beside[b + 1]] + now[beside[b + 2]] + now[beside[b + 3]] - 4 * u)
    }
    for (const { q, re, im } of press) last[q] += re * c + im * s
    ;[now, last] = [last, now]
  }
  for (let t = 0; t < turns * steps; t++) go(t)
  const first = now.slice()
  for (let t = 0; t < steps / 4; t++) go(t)
  // A push that never quite balances lifts the whole basin a little.
  const pair = [first, now.slice()]
  for (const u of pair) {
    let mean = 0
    for (const q of cells) mean += u[q] / cells.length
    for (const q of cells) u[q] -= mean
  }
  // Under the stones the water goes on, so that nothing dark seeps out when it is seen small.
  for (let round = 0; round < 6; round++) {
    const edge: number[] = []
    for (let q = n; q < all - n; q++)
      if (!wet[q] && (wet[q - 1] || wet[q + 1] || wet[q - n] || wet[q + n])) edge.push(q)
    for (const u of pair)
      for (const q of edge) {
        let sum = 0,
          many = 0
        for (const p of [q - 1, q + 1, q - n, q + n]) if (wet[p]) ((sum += u[p]), many++)
        u[q] = sum / many
      }
    for (const q of edge) wet[q] = 1
  }
  return { pair, cells }
}

// The greatest slope the pictures hold, and the greatest bend for a wave of length 1.
export const steepest = 0.3
/** One picture of slopes for every wave, then one of heights for every two. */
export function swellPictures(o: Swell) {
  const { size: n, waves } = o,
    all = n * n,
    layers = waves.length + Math.ceil(waves.length / 2),
    bytes = new Uint8Array(all * 4 * layers).fill(128)
  const byte = (v: number) => Math.max(0, Math.min(255, Math.round(128 + 127 * v)))
  waves.forEach(({ long, steep }, w) => {
    // Long waves need fewer dots.
    let m = n
    while (m > 128 && (long * m) / 2 / o.wide > 8) m /= 2
    const { pair, cells } = swing(o, w, m),
      k = (2 * Math.PI) / long
    // Mean steepness of water that swings by (a, b), from its height.
    let sum = 0
    for (const u of pair) for (const q of cells) sum += (u[q] * k) ** 2 / 2
    const scale = steep / Math.sqrt(sum / cells.length)
    const slopeX = [0, 1].map(() => new Float32Array(m * m)),
      slopeZ = [0, 1].map(() => new Float32Array(m * m)),
      by = (scale * m) / (2 * o.wide)
    pair.forEach((u, e) => {
      for (let q = m; q < m * m - m; q++) {
        slopeX[e][q] = (u[q + 1] - u[q - 1]) * by
        slopeZ[e][q] = (u[q + m] - u[q - m]) * by
      }
    })
    const from = [slopeX[0], slopeX[1], slopeZ[0], slopeZ[1]]
    for (let j = 0, q = 0; j < n; j++)
      for (let i = 0; i < n; i++, q++) {
        const x = Math.max(0, Math.min(m - 1.001, ((i + 0.5) * m) / n - 0.5)),
          z = Math.max(0, Math.min(m - 1.001, ((j + 0.5) * m) / n - 0.5)),
          x0 = Math.floor(x),
          z0 = Math.floor(z),
          a = x - x0,
          b = z - z0,
          p = z0 * m + x0
        const at = (u: Float32Array) =>
          (u[p] * (1 - a) + u[p + 1] * a) * (1 - b) + (u[p + m] * (1 - a) + u[p + m + 1] * a) * b
        for (let e = 0; e < 4; e++) bytes[(w * all + q) * 4 + e] = byte(at(from[e]) / steepest)
        const t = ((waves.length + (w >> 1)) * all + q) * 4 + 2 * (w & 1)
        bytes[t] = byte((at(pair[0]) * scale * k) / steepest)
        bytes[t + 1] = byte((at(pair[1]) * scale * k) / steepest)
      }
  })
  return bytes
}
