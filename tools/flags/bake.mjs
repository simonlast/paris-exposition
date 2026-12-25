// node tools/flags/bake.mjs [kind ...]
//
// Works out how every kind of flag moves, and writes src/kit/flags/cloth.bin. A kind is
// run for two minutes or more, and half a minute of it is closed into a loop. Every
// moment is kept, ten to the second, packed by src/kit/flags/squeeze.ts to within 3 mm.
// Give kinds by name to redo only those. Each keeps its run in .test/flags.
// RUN=1 stops after the runs, so that several can go side by side.
// CLOSE=1 closes the loops again without running the cloth.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { squeeze, unsqueeze } from '../../src/kit/flags/squeeze.ts'
import { hang } from './cloth.mjs'
import { kinds, look, shake } from './kinds.mjs'
import { tangles } from './tangle.mjs'

const root = new URL('../../', import.meta.url)
const cache = new URL('.test/flags/', root)
mkdirSync(cache, { recursive: true })
const redo = process.argv.slice(2)

// How long the cloth is led back at the end of a loop, in moments, and how hard: the pull
// grows with this power of the time, so that it is felt only at the very end.
const back = 120,
  pull = 4,
  power = 6
// How finely places are kept, in metres, and the light that reaches them.
const step = 0.003,
  shadeStep = 0.04
// Light is worked out for every fourth point and every third moment.
const apart = 4,
  pause = 3

const kept = (file, count) => {
  const all = new Float32Array(readFileSync(new URL(file, cache)).buffer.slice(0))
  return Array.from({ length: count }, (_, k) =>
    all.subarray((k * all.length) / count, ((k + 1) * all.length) / count),
  )
}
function keep(file, frames) {
  const all = new Float32Array(frames.length * frames[0].length)
  frames.forEach((f, k) => all.set(f, k * f.length))
  writeFileSync(new URL(file, cache), new Uint8Array(all.buffer))
}
function run(name) {
  const at = new URL(name + '.json', cache),
    closed = new URL(name + '-loop.f32', cache)
  const spec = kinds[name]
  const fresh = !existsSync(at) || (redo.includes(name) && !process.env.CLOSE)
  if (fresh) {
    const { frames, nx, ny, fps } = hang({
      ...spec,
      shake,
      loop: spec.seconds,
      seconds: spec.seconds + look,
    })
    keep(name + '.f32', frames)
    writeFileSync(at, JSON.stringify({ nx, ny, fps, count: frames.length }))
  }
  const { count, ...rest } = JSON.parse(readFileSync(at))
  const length = Math.round(spec.seconds * rest.fps)
  if (fresh || process.env.CLOSE || !existsSync(closed))
    keep(name + '-loop.f32', close(kept(name + '.f32', count), spec, length, rest))
  return { ...rest, frames: kept(name + '-loop.f32', length) }
}

// Closes the loop. Mixing the last moments with the first would pass the layers of the cloth
// through each other wherever it is folded another way. Instead the cloth itself is led,
// more and more, along the way it hung a whole loop before, with its folds kept apart. The
// loop is the stretch of a long run that needs the least of this and has the fewest tangles.
function close(frames, spec, length, { nx, ny, fps }) {
  const width = frames[0].length
  const apart = (a, b) => {
    let sum = 0
    for (let i = 0; i < width; i++) sum += (a[i] - b[i]) ** 2
    return (3 * sum) / width
  }
  const pause = 12
  const caught = Array.from({ length: Math.ceil(frames.length / pause) }, (_, k) =>
    tangles(frames[k * pause], nx, ny, 3),
  )
  // Ten threads through the cloth look as bad as a centimetre of leading.
  const cost = (from) => {
    let sum = 0,
      threads = 0,
      count = 0
    for (let m = from - back; m <= from; m += 6) sum += apart(frames[m], frames[m + length])
    for (let k = Math.ceil((from - back) / pause); k * pause < from + length; k++, count++)
      threads += caught[k]
    return 100 * Math.sqrt(sum / (back / 6 + 1)) + threads / count / 10
  }
  const starts = []
  // A loop begins at rest, so it is a whole number of breezes that lie past the shaking.
  for (let from = Math.round(shake * fps); from + length < frames.length; from += length)
    starts.push([cost(from), from])
  starts.sort((a, b) => a[0] - b[0])
  // The best three that lie apart are tried.
  const tries = []
  for (const [, from] of starts)
    if (tries.length < 3 && tries.every((t) => Math.abs(t - from) > 30)) tries.push(from)
  let best
  for (const from of tries) {
    const loop = lead(from)
    let threads = 0
    for (let k = 0; k < length; k += pause) threads += tangles(loop[k], nx, ny, 3)
    console.log(`from ${from}: ${((threads * pause) / length).toFixed(0)} threads caught`)
    if (!best || threads < best.threads) best = { loop, threads }
  }
  return best.loop

  function lead(from) {
    const start = from + length - back,
      goal = new Float32Array(width)
    const { frames: led } = hang({
      ...spec,
      loop: spec.seconds,
      lead: {
        from: start / fps,
        to: (from + length + 1) / fps,
        now: frames[start],
        before: frames[start - 1],
        at(t) {
          const k = Math.max(0, t * fps - start),
            m = Math.min(back, Math.floor(k)),
            w = Math.min(1, k - m)
          const [a, b] = [frames[from - back + m], frames[from - back + m + 1]]
          for (let i = 0; i < width; i++) goal[i] = a[i] + w * (b[i] - a[i])
          return { goal, rate: pull * Math.min(1, k / back) ** power }
        },
      },
    })
    const end = led[back],
      left = Math.sqrt(apart(end, frames[from]))
    console.log(`led to ${(100 * left).toFixed(1)} cm`)
    // What little is left goes over the last second.
    return Array.from({ length }, (_, k) => {
      const m = k - (length - back)
      if (m <= 0) return frames[from + k]
      const w = Math.max(0, (m - back + fps) / fps)
      return led[m].map((v, i) => v + w * (frames[from][i] - end[i]))
    })
  }
}

// The contacts leave the net a little rough. Take that out, but not the folds, and
// keep layers that lie together from sinking into each other on the way.
function eased(p, nx, ny) {
  const out = Float32Array.from(p)
  for (let round = 0; round < 3; round++) {
    soften(out, nx, ny, 3)
    for (let k = 0; k < 3; k++) separate(out, nx, ny)
  }
  soften(out, nx, ny, 1)
  return out
}
function soften(out, nx, ny, passes) {
  const id = (i, j) => 3 * (j * (nx + 1) + i)
  for (let pass = 0; pass < passes; pass++) {
    const now = Float32Array.from(out)
    for (let j = 0; j <= ny; j++)
      for (let i = 1; i <= nx; i++)
        for (let e = 0; e < 3; e++) {
          const c = now[id(i, j) + e]
          let sum = 0,
            w = 0
          if (i < nx) ((sum += now[id(i + 1, j) + e] + now[id(i - 1, j) + e]), (w += 2))
          if (j > 0 && j < ny) ((sum += now[id(i, j + 1) + e] + now[id(i, j - 1) + e]), (w += 2))
          if (w) out[id(i, j) + e] = c + 0.4 * (sum / w - c)
        }
  }
}
// Pushes points of separate folds apart until a corner of one can't lie in a mesh of
// the other. Points up to two steps apart in the net are neighbours, not folds.
function separate(p, nx, ny) {
  const across = nx + 1,
    n = across * (ny + 1)
  // The longer side of a mesh.
  const side = (k) => Math.hypot(p[3 * k] - p[0], p[3 * k + 1] - p[1], p[3 * k + 2] - p[2])
  const wide = 0.78 * Math.max(side(across), side(1))
  const cells = new Int32Array(1 << 14).fill(-1),
    next = new Int32Array(n)
  const key = (x, y, z) => ((x * 73856093) ^ (y * 19349663) ^ (z * 83492791)) & (cells.length - 1)
  const cell = (k, e) => Math.floor(p[3 * k + e] / wide)
  for (let k = 0; k < n; k++) {
    const c = key(cell(k, 0), cell(k, 1), cell(k, 2))
    next[k] = cells[c]
    cells[c] = k
  }
  for (let k = 0; k < n; k++) {
    if (k % across === 0) continue
    const x = cell(k, 0),
      y = cell(k, 1),
      z = cell(k, 2)
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++)
        for (let c = -1; c <= 1; c++)
          for (let m = cells[key(x + a, y + b, z + c)]; m >= 0; m = next[m]) {
            if (m <= k || m % across === 0) continue
            const near = Math.abs((m % across) - (k % across)) <= 2
            if (near && Math.abs(Math.floor(m / across) - Math.floor(k / across)) <= 2) continue
            const dx = p[3 * k] - p[3 * m],
              dy = p[3 * k + 1] - p[3 * m + 1],
              dz = p[3 * k + 2] - p[3 * m + 2]
            const far = Math.sqrt(dx * dx + dy * dy + dz * dz)
            if (far >= wide || far < 1e-6) continue
            const push = (0.5 * (wide - far)) / far
            p[3 * k] += push * dx
            p[3 * k + 1] += push * dy
            p[3 * k + 2] += push * dz
            p[3 * m] -= push * dx
            p[3 * m + 1] -= push * dy
            p[3 * m + 2] -= push * dz
          }
  }
}

// How much of the sky and sun the rest of the cloth leaves open to each point:
// a mean over all directions, and which way it opens. Looked up for any sun.
const looks = Array.from({ length: 64 }, (_, i) => {
  const y = 1 - (2 * i + 1) / 64,
    r = Math.sqrt(1 - y * y),
    a = i * 2.399963
  return [r * Math.cos(a), y, r * Math.sin(a)]
})
function openings(p, nx, ny, points) {
  const cell = 0.035
  const low = [1e9, 1e9, 1e9],
    high = [-1e9, -1e9, -1e9]
  for (let i = 0; i < p.length; i++) {
    low[i % 3] = Math.min(low[i % 3], p[i])
    high[i % 3] = Math.max(high[i % 3], p[i])
  }
  const [w, h, d] = [0, 1, 2].map((e) => Math.ceil((high[e] - low[e]) / cell) + 3)
  const full = new Uint8Array(w * h * d)
  const slot = (x, y, z) =>
    (Math.floor((z - low[2]) / cell) + 1) * w * h +
    (Math.floor((y - low[1]) / cell) + 1) * w +
    Math.floor((x - low[0]) / cell) +
    1
  const id = (i, j) => 3 * (j * (nx + 1) + i)
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++)
      for (let s = 0; s < 1; s += 0.34)
        for (let t = 0; t < 1; t += 0.34) {
          const [a, b, c, e] = [id(i, j), id(i + 1, j), id(i, j + 1), id(i + 1, j + 1)]
          const at = (k) =>
            (1 - t) * ((1 - s) * p[a + k] + s * p[b + k]) + t * ((1 - s) * p[c + k] + s * p[e + k])
          full[slot(at(0), at(1), at(2))] = 1
        }
  const out = new Float32Array(points.length * 4)
  points.forEach((v, at) => {
    let mean = 0
    const lean = [0, 0, 0]
    for (const [x, y, z] of looks) {
      let open = 1
      for (let r = 0.1; r < 2.4; r += cell) {
        const q = [p[3 * v] + x * r, p[3 * v + 1] + y * r, p[3 * v + 2] + z * r]
        if (q.some((c, e) => c < low[e] || c > high[e])) break
        if (full[slot(...q)]) {
          open = 0
          break
        }
      }
      mean += open / looks.length
      lean[0] += (3 * open * x) / looks.length
      lean[1] += (3 * open * y) / looks.length
      lean[2] += (3 * open * z) / looks.length
    }
    out.set([...lean, mean], 4 * at)
  })
  return out
}

if (process.env.RUN || process.env.CLOSE) {
  redo.forEach(run)
  process.exit()
}

// Small numbers in the first half, so that it zips well.
const parts = [],
  header = { step, shadeStep, kinds: {} }
let place = 0
function store(data, sizes, by) {
  const packed = squeeze(data, sizes, by)
  const bytes = new Uint8Array(2 * packed.length)
  packed.forEach((v, i) => {
    const z = v >= 0 ? 2 * v : -2 * v - 1
    if (z > 65535) throw Error('A step is too large to keep')
    bytes[i] = z & 255
    bytes[packed.length + i] = z >> 8
  })
  parts.push(bytes)
  place += bytes.length
  return { at: place - bytes.length, sizes }
}

for (const name of Object.keys(kinds)) {
  const { frames: raw, nx, ny, fps } = run(name)
  const loop = raw.map((p) => eased(p, nx, ny)),
    count = loop.length
  const across = nx + 1,
    all = across * (ny + 1)
  const low = [1e9, 1e9, 1e9],
    high = [-1e9, -1e9, -1e9]
  const mean = new Float64Array(3 * all)
  for (const p of loop)
    p.forEach((v, i) => {
      mean[i] += v / count
      low[i % 3] = Math.min(low[i % 3], v)
      high[i % 3] = Math.max(high[i % 3], v)
    })
  // One list for each of x, y and z.
  const places = [0, 1, 2].map((e) => {
    const list = new Float32Array(count * all)
    loop.forEach((p, f) => {
      for (let i = 0; i < all; i++) list[f * all + i] = p[3 * i + e] - mean[3 * i + e]
    })
    return list
  })
  const sizes = [across, ny + 1, count]
  let sum = 0
  for (const list of places)
    unsqueeze(squeeze(list, sizes, step), sizes, step).forEach((v, i) => (sum += (v - list[i]) ** 2))
  const wide = Math.ceil(nx / apart) + 1,
    tall = Math.ceil(ny / apart) + 1
  const points = []
  for (let j = 0; j < tall; j++)
    for (let i = 0; i < wide; i++)
      points.push(Math.round((j * ny) / (tall - 1)) * across + Math.round((i * nx) / (wide - 1)))
  const looked = count / pause
  const light = Array.from({ length: 4 }, () => new Float32Array(looked * points.length))
  for (let f = 0; f < looked; f++) {
    const o = openings(loop[f * pause], nx, ny, points)
    for (let i = 0; i < points.length; i++)
      for (let e = 0; e < 4; e++) light[e][f * points.length + i] = o[4 * i + e]
  }
  const before = place
  header.kinds[name] = {
    nx,
    ny,
    fps,
    count,
    low: low.map((v) => +(v - 0.05).toFixed(3)),
    high: high.map((v) => +(v + 0.05).toFixed(3)),
    mean: Array.from(mean, (v) => Math.round(v * 2000)),
    places: places.map((list) => store(list, sizes, step)),
    light: light.map((list) => store(list, [wide, tall, looked], shadeStep)),
  }
  const zipped = gzipSync(Buffer.concat(parts.slice(-7))).length
  console.log(
    name,
    nx,
    ny,
    count,
    'off by',
    (1000 * Math.sqrt(sum / (count * all))).toFixed(1),
    'mm,',
    (zipped / 1e6).toFixed(2),
    'of',
    ((place - before) / 1e6).toFixed(1),
    'MB',
  )
}
const top = new TextEncoder().encode(JSON.stringify(header))
const out = gzipSync(Buffer.concat([Buffer.from(new Uint32Array([top.length]).buffer), top, ...parts]), {
  level: 9,
})
writeFileSync(new URL('src/kit/flags/cloth.bin', root), out)
console.log((out.length / 1e6).toFixed(2), 'MB')
