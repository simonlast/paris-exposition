// node tools/flags/bake.mjs [kind ...]
//
// Works out how every kind of flag moves, and writes src/flags/cloth.bin. A kind
// is run for half a minute, closed into a loop, and boiled down to its mean
// shape and the few shapes that are added to it (principal components). The
// page then needs only a handful of numbers for each flag and frame.
// Give kinds by name to redo only those. Each keeps its run in .test/flags.
// RUN=1 stops after the runs, so that several can go side by side.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { hang } from './cloth.mjs'
import { kinds } from './kinds.mjs'

const root = new URL('../../', import.meta.url)
const cache = new URL('.test/flags/', root)
mkdirSync(cache, { recursive: true })
const redo = process.argv.slice(2)

const shapes = 14
const overlap = 4

function run(name) {
  const at = new URL(name + '.json', cache)
  if (existsSync(at) && !redo.includes(name)) {
    const { count, ...rest } = JSON.parse(readFileSync(at))
    const all = new Float32Array(readFileSync(new URL(name + '.f32', cache)).buffer.slice(0))
    return { ...rest, frames: Array.from({ length: count }, (_, k) => all.subarray((k * all.length) / count, ((k + 1) * all.length) / count)) }
  }
  const spec = kinds[name]
  const { frames, nx, ny, fps } = hang({ stiff: 0.003, bias: 0.005, ...spec, seconds: spec.seconds + overlap })
  const all = new Float32Array(frames.length * frames[0].length)
  frames.forEach((f, k) => all.set(f, k * f.length))
  writeFileSync(new URL(name + '.f32', cache), new Uint8Array(all.buffer))
  writeFileSync(at, JSON.stringify({ nx, ny, fps, count: frames.length }))
  return { frames, nx, ny, fps }
}

// The contacts leave the net a little rough. Take that out, but not the folds.
function eased(p, nx, ny) {
  const out = Float32Array.from(p)
  const id = (i, j) => 3 * (j * (nx + 1) + i)
  for (let pass = 0; pass < 2; pass++) {
    const now = Float32Array.from(out)
    for (let j = 0; j <= ny; j++)
      for (let i = 1; i <= nx; i++)
        for (let e = 0; e < 3; e++) {
          const c = now[id(i, j) + e]
          let sum = 0,
            w = 0
          if (i < nx) (sum += now[id(i + 1, j) + e] + now[id(i - 1, j) + e]), (w += 2)
          if (j > 0 && j < ny) (sum += now[id(i, j + 1) + e] + now[id(i, j - 1) + e]), (w += 2)
          if (w) out[id(i, j) + e] = c + 0.4 * (sum / w - c)
        }
  }
  return out
}

function normals(p, nx, ny) {
  const out = new Float32Array(p.length)
  const id = (i, j) => 3 * (j * (nx + 1) + i)
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      const [a, b, c, d] = [id(Math.max(0, i - 1), j), id(Math.min(nx, i + 1), j), id(i, Math.max(0, j - 1)), id(i, Math.min(ny, j + 1))]
      const u = [0, 1, 2].map((e) => p[b + e] - p[a + e]),
        v = [0, 1, 2].map((e) => p[d + e] - p[c + e])
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
      const l = Math.hypot(...n) || 1
      for (let e = 0; e < 3; e++) out[id(i, j) + e] = n[e] / l
    }
  return out
}

// How much of the sky and sun the rest of the cloth leaves open to each point:
// a mean over all directions, and which way it opens. Looked up for any sun.
const looks = Array.from({ length: 64 }, (_, i) => {
  const y = 1 - (2 * i + 1) / 64,
    r = Math.sqrt(1 - y * y),
    a = i * 2.399963
  return [r * Math.cos(a), y, r * Math.sin(a)]
})
function openings(p, nx, ny) {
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
    (Math.floor((z - low[2]) / cell) + 1) * w * h + (Math.floor((y - low[1]) / cell) + 1) * w + Math.floor((x - low[0]) / cell) + 1
  const id = (i, j) => 3 * (j * (nx + 1) + i)
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++)
      for (let s = 0; s < 1; s += 0.34)
        for (let t = 0; t < 1; t += 0.34) {
          const [a, b, c, e] = [id(i, j), id(i + 1, j), id(i, j + 1), id(i + 1, j + 1)]
          const at = (k) => (1 - t) * ((1 - s) * p[a + k] + s * p[b + k]) + t * ((1 - s) * p[c + k] + s * p[e + k])
          full[slot(at(0), at(1), at(2))] = 1
        }
  const out = new Float32Array((p.length / 3) * 4)
  for (let v = 0; v < p.length / 3; v++) {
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
    out.set([...lean, mean], 4 * v)
  }
  return out
}

// Eigenvectors of a symmetric table, by turning it bit by bit (Jacobi).
function turnings(a, n) {
  const v = new Float64Array(n * n)
  for (let i = 0; i < n; i++) v[i * n + i] = 1
  for (let sweep = 0; sweep < 12; sweep++) {
    let off = 0
    for (let p = 0; p < n; p++)
      for (let q = p + 1; q < n; q++) {
        const x = a[p * n + q]
        off += x * x
        if (Math.abs(x) < 1e-12) continue
        const h = (a[q * n + q] - a[p * n + p]) / (2 * x)
        const t = Math.sign(h || 1) / (Math.abs(h) + Math.sqrt(h * h + 1))
        const c = 1 / Math.sqrt(t * t + 1),
          s = t * c
        for (let k = 0; k < n; k++) {
          const y = a[k * n + p],
            z = a[k * n + q]
          a[k * n + p] = c * y - s * z
          a[k * n + q] = s * y + c * z
        }
        for (let k = 0; k < n; k++) {
          const y = a[p * n + k],
            z = a[q * n + k]
          a[p * n + k] = c * y - s * z
          a[q * n + k] = s * y + c * z
          const l = v[p * n + k],
            m = v[q * n + k]
          v[p * n + k] = c * l - s * m
          v[q * n + k] = s * l + c * m
        }
      }
    if (off < 1e-9) break
  }
  return Array.from({ length: n }, (_, i) => ({ size: a[i * n + i], row: v.subarray(i * n, i * n + n) })).sort((x, y) => y.size - x.size)
}

if (process.env.RUN) {
  redo.forEach(run)
  process.exit()
}

const parts = [],
  header = { shapes, kinds: {} }
let place = 0
const store = (list) => {
  const bytes = new Uint8Array(list.buffer, list.byteOffset, list.byteLength)
  const at = place
  parts.push(bytes)
  place += bytes.length
  const pad = (4 - (place % 4)) % 4
  if (pad) parts.push(new Uint8Array(pad))
  place += pad
  return at
}
// Whole numbers of 16 or 8 bits, and what one of them is worth.
const small = (list, Kind = Int16Array) => {
  const full = Kind === Int8Array ? 127 : 32767
  let most = 1e-9
  for (const v of list) most = Math.max(most, Math.abs(v))
  return { at: store(Kind.from(list, (v) => Math.round((v / most) * full))), length: list.length, scale: most / full, bytes: Kind.BYTES_PER_ELEMENT }
}

for (const name of Object.keys(kinds)) {
  const { frames: raw, nx, ny, fps } = run(name)
  const smooth = raw.map((p) => eased(p, nx, ny))
  // Close the loop: the end runs on into the beginning.
  const extra = overlap * fps,
    count = smooth.length - extra
  const loop = Array.from({ length: count }, (_, k) => {
    if (k >= extra) return smooth[k]
    const t = k / extra,
      w = t * t * (3 - 2 * t)
    return smooth[k].map((v, i) => v * w + smooth[k + count][i] * (1 - w))
  })
  const facing = loop.map((p) => normals(p, nx, ny))
  const size = loop[0].length
  const mean = new Float32Array(size),
    lean = new Float32Array(size)
  for (const p of loop) for (let i = 0; i < size; i++) mean[i] += p[i] / count
  for (const p of facing) for (let i = 0; i < size; i++) lean[i] += p[i] / count
  const away = loop.map((p) => p.map((v, i) => v - mean[i]))
  const table = new Float64Array(count * count)
  for (let a = 0; a < count; a++)
    for (let b = a; b < count; b++) {
      let sum = 0
      const x = away[a],
        y = away[b]
      for (let i = 0; i < size; i++) sum += x[i] * y[i]
      table[a * count + b] = table[b * count + a] = sum
    }
  const found = turnings(table, count).slice(0, shapes)
  const moves = new Float32Array(shapes * size),
    turns = new Float32Array(shapes * size),
    weights = new Float32Array(count * shapes)
  found.forEach(({ row }, k) => {
    // A weight of 1 is the usual reach of that shape.
    const scale = Math.sqrt(count)
    for (let f = 0; f < count; f++) {
      const w = row[f]
      weights[f * shapes + k] = w * scale
      for (let i = 0; i < size; i++) {
        moves[k * size + i] += (w / scale) * away[f][i]
        turns[k * size + i] += (w / scale) * (facing[f][i] - lean[i])
      }
    }
  })
  // The openings change slowly, so every third moment will do.
  const seen = loop.map((p, f) => (f % 3 ? null : openings(p, nx, ny)))
  const wide = (size / 3) * 4
  const open = new Float32Array(wide),
    shades = new Float32Array(shapes * wide)
  const some = seen.filter(Boolean).length
  for (const o of seen) if (o) for (let i = 0; i < wide; i++) open[i] += o[i] / some
  seen.forEach((o, f) => {
    if (!o) return
    for (let k = 0; k < shapes; k++) {
      const w = weights[f * shapes + k] / some
      for (let i = 0; i < wide; i++) shades[k * wide + i] += w * (o[i] - open[i])
    }
  })
  let worst = 0,
    sum = 0
  const low = [1e9, 1e9, 1e9],
    high = [-1e9, -1e9, -1e9]
  for (let f = 0; f < count; f += 3)
    for (let i = 0; i < size; i += 3) {
      let d = 0
      for (let e = 0; e < 3; e++) {
        let v = away[f][i + e]
        for (let k = 0; k < shapes; k++) v -= weights[f * shapes + k] * moves[k * size + i + e]
        d += v * v
        low[e] = Math.min(low[e], loop[f][i + e])
        high[e] = Math.max(high[e], loop[f][i + e])
      }
      worst = Math.max(worst, Math.sqrt(d))
      sum += d
    }
  console.log(name, nx, ny, count, 'left out', Math.sqrt(sum / ((count / 3) * (size / 3))).toFixed(4), 'm, at worst', worst.toFixed(3))
  header.kinds[name] = {
    nx,
    ny,
    fps,
    count,
    low: low.map((v) => +(v - 0.05).toFixed(3)),
    high: high.map((v) => +(v + 0.05).toFixed(3)),
    mean: small(mean),
    lean: small(lean, Int8Array),
    moves: small(moves),
    turns: small(turns, Int8Array),
    open: small(open, Int8Array),
    shades: small(shades, Int8Array),
    weights: small(weights),
  }
}
let top = new TextEncoder().encode(JSON.stringify(header))
top = new Uint8Array([...top, ...new Uint8Array((4 - (top.length % 4)) % 4).fill(32)])
const out = Buffer.concat([Buffer.from(new Uint32Array([top.length]).buffer), top, ...parts])
mkdirSync(new URL('src/flags/', root), { recursive: true })
writeFileSync(new URL('src/flags/cloth.bin', root), out)
console.log((out.length / 1e6).toFixed(2), 'MB')
