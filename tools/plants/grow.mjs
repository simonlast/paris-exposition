// Grow the mature street trees offline and write src/trees.bin.
//   node tools/plants/grow.mjs [--check]
//
// Autochromes A45403, A45415 and A45677 show dense, dark chestnut rows with
// a clear bole, a few heavy limbs and foliage gathered in overlapping domes.
// Grow the wood by space colonisation (Runions et al. 2007) towards points
// scattered in those domes. Radii follow the pipe model. Every form is
// authored at 12 m, the nominal height used by the planting plan.
import { readFileSync, writeFileSync } from 'node:fs'
import { gzipSync, gunzipSync } from 'node:zlib'

export const forms = [
  { species: 0, seed: 11, radius: 4.35, base: 2.75, bole: 2.5, domes: 58, twigs: 1750, shape: 0.62 },
  { species: 0, seed: 29, radius: 4.05, base: 3.05, bole: 2.9, domes: 52, twigs: 1650, shape: 0.54 },
  { species: 1, seed: 47, radius: 3.85, base: 3.0, bole: 3.1, domes: 56, twigs: 1750, shape: 0.44 },
  // Sheared into a wall along the avenue, as in A45526. The row runs along x.
  { species: 0, seed: 83, radius: 3.7, base: 2.5, bole: 2.6, domes: 84, twigs: 1800, shape: 0.6, wall: { along: 3.5, half: 2.05, top: 11.7 } },
]

function random(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s]
const len = (a) => Math.hypot(a[0], a[1], a[2])
const unit = (a) => {
  const l = len(a) || 1
  return [a[0] / l, a[1] / l, a[2] / l]
}

export function grow({ seed, radius, base, bole, domes, twigs, shape, wall }) {
  const rnd = random(seed)
  const top = 12
  const middle = base + (top - base) * shape * 0.62
  // Half-widths of the crown above and below its broadest level.
  const envelope = (y) => {
    const t = y > middle ? (y - middle) / (top - middle) : (middle - y) / (middle - base)
    const power = y > middle ? 2.15 : 2.7
    return radius * Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, t), power)), 1 / power)
  }
  // Foliage domes over the outside, plus a few inside the leading shoots.
  // No two sides of a crown grow alike: broad lobes, gaps where a bough was
  // lost and a skirt that hangs lower on one side. A45403 and A45526.
  const clumps = []
  const [pa, pb, pc] = [rnd() * 6.28, rnd() * 6.28, rnd() * 6.28]
  const lobe = (a, y) => 1 + 0.13 * Math.sin(2 * a + pa + 0.25 * y) + 0.1 * Math.sin(3 * a + pb - 0.5 * y)
  const skirt = (a) => 0.55 * Math.sin(a + pc) + 0.3 * Math.sin(3 * a + pa)
  for (let i = 0; i < domes; i++) {
    const t = (i + 0.5) / domes
    const a = i * 2.39996 + (rnd() - 0.5) * 0.8
    const y = base + 0.75 + (top - base - 1.5) * Math.pow(t, 0.86) + skirt(a) * Math.pow(1 - t, 3)
    const size = 0.72 + 0.86 * rnd()
    if (wall) {
      // Even cover over both long faces, the ends and the top.
      const end = i % 7 === 0,
        side = i % 2 ? 1 : -1,
        r = 0.62 + 0.3 * rnd(),
        u = ((i * 0.618034) % 1) * 2 - 1
      const over = t > 0.86
      clumps.push({
        p: [
          end ? side * (wall.along - r * 0.5) : u * (wall.along - 0.3),
          over ? wall.top - r * 0.75 : base + 0.55 + (wall.top - base - 1.1) * (t / 0.86) + 0.35 * (rnd() - 0.5),
          over || end ? (rnd() * 2 - 1) * (wall.half - 0.4) : side * (wall.half - r * 0.62),
        ],
        r,
      })
      continue
    }
    const lost = rnd() < 0.09 && t < 0.85
    const reach = Math.max(0, envelope(Math.max(base + 0.5, y)) - size * 0.72) * lobe(a, y) * (0.82 + 0.28 * rnd())
    if (lost) continue
    clumps.push({ p: [Math.cos(a) * reach, y + (rnd() - 0.5) * 0.5, Math.sin(a) * reach], r: size })
  }
  // Attraction points.
  let points = []
  for (const c of clumps)
    for (let j = 0; j < 26; j++) {
      const d = unit([rnd() - 0.5, rnd() - 0.42, rnd() - 0.5])
      points.push(add(c.p, d, c.r * Math.cbrt(rnd()) * 0.92))
    }
  // Bole with a slow bend, then a colonising frontier.
  const nodes = [{ p: [0, -0.15, 0], parent: -1 }]
  const step = 0.26
  const lean = rnd() * 6.28
  while (nodes.at(-1).p[1] < bole) {
    const y = nodes.at(-1).p[1] + step
    const b = 0.09 * Math.sin(y * 0.9 + seed)
    nodes.push({ p: [Math.cos(lean) * b, y, Math.sin(lean) * b], parent: nodes.length - 1 })
  }
  const kill = 0.42
  for (let pass = 0; pass < 90 && points.length; pass++) {
    const pull = new Map()
    for (const q of points) {
      let best = Infinity,
        id = -1
      for (let i = Math.max(0, 6); i < nodes.length; i++) {
        const p = nodes[i].p
        const d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2
        if (d < best) {
          best = d
          id = i
        }
      }
      const d = unit(sub(q, nodes[id].p))
      const sum = pull.get(id)
      pull.set(id, sum ? add(sum, d) : d)
    }
    const start = nodes.length
    for (const [id, sum] of pull) {
      const from = nodes[id]
      const old = from.parent < 0 ? [0, 1, 0] : unit(sub(from.p, nodes[from.parent].p))
      // Momentum and light seeking avoid the wiry zigzag of the raw method.
      let d = unit(add(add(unit(sum), old, 0.62), [0, 1, 0], 0.1))
      d = unit(add(d, [rnd() - 0.5, rnd() - 0.5, rnd() - 0.5], 0.34))
      const p = add(from.p, d, step)
      if (from.last && len(sub(from.last, p)) < 0.05) continue
      from.last = p
      nodes.push({ p, parent: id })
    }
    if (nodes.length === start) break
    points = points.filter((q) => {
      for (let i = start; i < nodes.length; i++) if (len(sub(nodes[i].p, q)) < kill) return false
      return true
    })
  }
  // Pipe model. Children always follow their parent in the list.
  const exponent = 2.25
  for (const n of nodes) n.sum = 0
  for (let i = nodes.length - 1; i >= 0; i--) {
    const n = nodes[i]
    n.r = n.sum ? Math.pow(n.sum, 1 / exponent) : 0.0085
    if (n.parent >= 0) nodes[n.parent].sum += Math.pow(n.r, exponent)
  }
  const bore = 0.3 / nodes[6].r
  for (const n of nodes) {
    n.r = 0.0085 + (n.r - 0.0085) * bore
    const y = n.p[1]
    if (y < 1.5) n.r *= 1 + 0.55 * Math.pow(1 - Math.max(0, y) / 1.5, 3.2)
  }
  // Leafy shoots. Favour the lit skin of each dome and seat every shoot
  // on its closest slender branch so that nothing floats.
  const thin = nodes.filter((n) => n.r < 0.05 && n.p[1] > bole)
  const shoots = []
  let guard = 0
  while (shoots.length < twigs && guard++ < twigs * 30) {
    const c = clumps[Math.floor(rnd() * clumps.length)]
    const out = unit(sub(c.p, [0, middle - 1.4, 0]))
    const d = unit(add([rnd() - 0.5, rnd() - 0.5, rnd() - 0.5].map((v) => v * 2), out, 0.55))
    const p = add(c.p, d, c.r * (0.62 + 0.42 * Math.sqrt(rnd())))
    if (wall) {
      // The shears leave a flat face that has grown out a little since.
      const grown = 0.1 * Math.sin(1.9 * p[0] + 1.3 * p[1]) + 0.16 * rnd() ** 3
      const q = [wall.along + 0.4, wall.top, wall.half]
      for (const k of [0, 1, 2]) if (Math.abs(p[k]) > q[k] + grown) p[k] = Math.sign(p[k]) * (q[k] + grown - 0.12 * rnd())
    }
    // Room to walk beneath the lowest boughs.
    if (p[1] < 2.3) continue
    let near = Infinity,
      seat
    for (const n of thin) {
      const l = len(sub(n.p, p))
      if (l < near) {
        near = l
        seat = n
      }
    }
    if (near > 0.95) continue
    if (shoots.some((s) => len(sub(s.p, p)) < 0.17)) continue
    // Outer shoots bow under their leaves, most of all along the skirt.
    const low = Math.max(0, 1 - (p[1] - base) / (0.55 * (top - base)))
    const axis = unit(add(add(unit(sub(p, seat.p)), d, 0.9), [0, 1, 0], 0.12 - 0.85 * low * (0.4 + rnd())))
    const p0 = add(p, axis, -0.34)
    shoots.push({ p, root: p0, axis, up: unit(add(d, [0, 1, 0], 0.65)), size: 0.84 + 0.36 * rnd(), tone: rnd() })
  }
  // Light reaching each shoot through the others, for skylight. A shoot
  // is a porous ball. March the density grid instead of tracing leaves.
  const cell = 0.4,
    n = 32
  const grid = new Float32Array(n * n * n)
  const at = (p) => {
    const i = Math.floor(p[0] / cell + n / 2),
      j = Math.floor(p[1] / cell),
      k = Math.floor(p[2] / cell + n / 2)
    return i < 0 || j < 0 || k < 0 || i >= n || j >= n || k >= n ? -1 : i + n * (j + n * k)
  }
  for (const s of shoots) {
    const id = at(s.p)
    if (id >= 0) grid[id] += s.size * s.size
  }
  const extinction = 0.105 / cell ** 3
  const sight = (p, d) => {
    let depth = 0
    for (let t = 0.45; t < 9; t += 0.3) {
      const id = at(add(p, d, t))
      if (id >= 0) depth += grid[id] * extinction * 0.3
    }
    return Math.exp(-depth)
  }
  const access = (p) => {
    let sky = 0,
      ground = 0
    for (let i = 0; i < 48; i++) {
      const y = (i + 0.5) / 48,
        r = Math.sqrt(1 - y * y),
        a = i * 2.39996
      sky += sight(p, [Math.cos(a) * r, y, Math.sin(a) * r])
      ground += sight(p, [Math.cos(a) * r, -y, Math.sin(a) * r])
    }
    return Math.min(1, sky / 48 + (0.22 * ground) / 48)
  }
  for (const s of shoots) s.light = access(s.p)
  for (const node of nodes) node.light = access(node.p)
  // Sparse boughs stand in for groups of shoots from a distance. Greedy
  // clustering keeps the same silhouette and mean light.
  const boughs = []
  const left = new Set(shoots)
  for (const s of shoots) {
    if (!left.has(s)) continue
    const group = [...left].filter((q) => len(sub(q.p, s.p)) < 0.78)
    for (const q of group) left.delete(q)
    const mean = (key) => group.reduce((a, q) => add(a, q[key]), [0, 0, 0]).map((v) => v / group.length)
    const p = mean('p')
    const spread = Math.max(...group.map((q) => len(sub(q.p, p))))
    boughs.push({
      p,
      axis: unit(mean('axis')),
      up: unit(mean('up')),
      size: Math.min(1.5, 0.62 + spread * 0.86),
      tone: s.tone,
      light: group.reduce((a, q) => a + q.light, 0) / group.length,
    })
  }
  return { nodes, shoots, boughs, middle, radius, base }
}

// Little-endian: counts, then nodes (5 floats: xyz, r, light + parent) and
// two lists of shoots (xyz, axis, up, size, light, tone).
export function pack(trees) {
  const words = []
  words.push(trees.length)
  for (const t of trees) {
    words.push(t.nodes.length, t.shoots.length, t.boughs.length, t.middle, t.radius, t.base)
    for (const n of t.nodes) words.push(...n.p, n.r, n.light, n.parent)
    for (const list of [t.shoots, t.boughs])
      for (const s of list) words.push(...s.p, ...s.axis, ...s.up, s.size, s.light, s.tone)
  }
  // Round to a tenth of a millimetre so the stream compresses.
  return Buffer.from(Float32Array.from(words, (v) => Math.round(v * 8192) / 8192).buffer)
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const trees = forms.map(grow)
  const raw = pack(trees)
  const file = new URL('../../src/trees.bin', import.meta.url)
  for (const t of trees) console.log(t.nodes.length, 'nodes', t.shoots.length, 'shoots', t.boughs.length, 'boughs', 'light', (t.shoots.reduce((a, s) => a + s.light, 0) / t.shoots.length).toFixed(2), Math.min(...t.shoots.map(s=>s.light)).toFixed(3))
  if (process.argv.includes('--check')) {
    if (!gunzipSync(readFileSync(file)).equals(raw)) throw Error('Regrow the trees with node tools/plants/grow.mjs')
  } else {
    writeFileSync(file, gzipSync(raw, { level: 9 }))
    console.log(readFileSync(file).length, 'bytes')
  }
}
