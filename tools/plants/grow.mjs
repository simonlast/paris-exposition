// Grow the street trees offline and write src/plants/trees.bin.
//   node tools/plants/grow.mjs [--check]
//
// Buds compete for light and for space (Palubicki et al. 2009, "Self-organizing
// tree models for image synthesis"). Shade is a voxel field that every leafy
// shoot casts below itself. Each year the light that a branch gathered buys
// its next growth, shared between leader and side shoots by apical control,
// and branches that live beyond their means are shed. That leaves a clear
// bole, few limbs, layered boughs and holes, none of which is drawn by hand.
// Every leaf is stored. Leaf order spreads any prefix evenly over the crown,
// so a distant tree can draw the first few and enlarge them (Cook et al. 2007).
import { availableParallelism } from 'node:os'
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads'
import { readFileSync, writeFileSync } from 'node:fs'
import { gunzipSync, gzipSync } from 'node:zlib'
import { hangingElm } from './hangingElm.mjs'
import { alsaceChestnut } from './alsaceChestnut.mjs'
import { oratoryChestnut } from './oratoryChestnut.mjs'
import { greekChestnut } from './greekChestnut.mjs'
import { provenceTrees } from './provenceTrees.mjs'
import { tracedTrees } from './tracedTrees.mjs'

// Two natural horse chestnuts, an elm with a few forked limbs that rise to
// uneven heads (A46334S, A45560S), and a chestnut sheared into a wall
// along the avenue, as in A45526. Its row runs along x. Last, the airy tree
// with feathered leaves beside the main gate (A46137S), read as a locust.
const forms = [
  { seed: 5, radius: 4.75, lobes: 0.16, lean: 0.03, hang: true, tiers: 1.15, thick: 0.3 },
  { seed: 23, radius: 4.55, lobes: 0.2, lean: -0.02, hang: true, tiers: 1.25, thick: 0.4 },
  { seed: 72, radius: 3.9, lobes: 0.42, lean: 0.07, broad: 8, loose: true, sprays: true },
  { seed: 83, radius: 4.2, lobes: 0, lean: 0.01, fine: 0.8, wall: { along: 4, half: 2.2, base: 2 } },
  { seed: 19, radius: 5.1, lobes: 0.3, lean: 0.02, broad: 5.4, airy: true },
  // Drawn, not grown: the old cedar outside the gate (696), and a yew clipped
  // into a column (A47957S).
  { seed: 7, habit: 'cedar', cell: 0.5 },
  { seed: 3, habit: 'yew' },
  // A young feathery conifer against a wall (A47095).
  { seed: 11, habit: 'fir' },
  // A young poplar, feathered nearly to the ground (A46139S, A46203S).
  { seed: 29, habit: 'poplar' },
  // The chestnut on the terrace of the architects' club, limb by limb (A45607S).
  { seed: 41, habit: 'forked', tall: 10.5 },
  // A chestnut with room around it, rounded off all over: behind the main gate
  // (A46137S), and by itself on the skyline.
  { seed: 61, radius: 4.5, lobes: 0.12, lean: 0.02, heads: { wide: 4.75, middle: 6.9, base: 3.1 } },
  // Three before Monaco, limb by limb from two plates (A45403, A46149), and the one whose
  // bough hangs in beside the Spanish pavilion (A45638S).
  ...tracedTrees.map((traced, i) => ({ seed: 67 + i, habit: 'traced', tall: 14.6, traced })),
  // The old elm at the garden of the birds, whose boughs hang before the pavilion (A45409S).
  { seed: 71, habit: 'traced', tall: 14.2, cell: 0.42, traced: hangingElm, sprays: { droop: 1.7, low: 2.4, leaf: 0.1, share: 0.75 } },
  // A chestnut of the closed avenue behind the garden of the birds (A45409S).
  { seed: 63, fine: 0.92, radius: 3.6, lobes: 0.1, lean: 0.01, heads: { wide: 3.5, middle: 7.2, base: 2.7, candles: 64 } },
  // The three young chestnuts before the court of Provence (A46192S): open hands, closed crowns.
  ...provenceTrees.map((traced, i) => ({ seed: 72 + i, habit: 'traced', tall: 13.4, fine: 0.66, level: 0.45, traced })),
  // The one whose rim hangs before the Greek house (A45553).
  { seed: 77, habit: 'traced', tall: 13.4, traced: greekChestnut },
  // The young one before the house of Alsace (A48012).
  { seed: 79, habit: 'traced', tall: 13.4, fine: 0.6, traced: alsaceChestnut },
  // Two slim ones for close rows and narrow places: grown so, never a wide one pressed together.
  // Their shelves lie closer, or a slim crown falls into plates (A48012, A45534).
  { seed: 31, radius: 2.8, lobes: 0.2, lean: 0.03, hang: true, tiers: 0.8, thick: 0.45 },
  { seed: 44, radius: 2.9, lobes: 0.3, lean: 0.04, hang: true, tiers: 0.7, thick: 0.5 },
  // The old one before the Alsatian oratory, whose limb crosses the gable (A47139).
  { seed: 81, habit: 'traced', tall: 14.6, fine: 0.8, level: 0.45, traced: oratoryChestnut },
]
const height = 13.3
// Every form ends at the same height. Heights in the scene were read from
// photographs against it.
const crest = 12.9
const elevation = 0.8

function random(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = (a) => {
  const l = Math.hypot(...a) || 1
  return [a[0] / l, a[1] / l, a[2] / l]
}
const turn = (v, k, a) => {
  const c = Math.cos(a), s = Math.sin(a), d = dot(k, v) * (1 - c), x = cross(k, v)
  return [0, 1, 2].map((i) => v[i] * c + x[i] * s + k[i] * d)
}

let cell = 0.3
const nx = 48, ny = 48
const slot = (x, y, z) => {
  const i = Math.floor(x / cell) + nx / 2, j = Math.floor(y / cell), k = Math.floor(z / cell) + nx / 2
  return i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nx ? -1 : (j * nx + k) * nx + i
}

// Every limb carries the wood of its twigs.
function girth(live, thin, power, base) {
  const area = new Float64Array(live.length)
  const tips = new Uint8Array(live.length).fill(1)
  for (let i = live.length - 1; i >= 0; i--) {
    if (tips[i]) area[i] = thin ** power
    if (i) {
      area[live[i].parent] += area[i]
      tips[live[i].parent] = 0
    }
  }
  const fit = (base / area[6] ** (1 / power))
  live.forEach((n, i) => {
    const r = area[i] ** (1 / power)
    n.r = r * (1 + (fit - 1) * Math.min(1, r / 0.06))
    n.tip = tips[i]
    if (n.p[1] < 1) n.r *= 1 + 0.3 * (1 - n.p[1]) ** 2
  })
}

function growWood({ seed, radius, lobes, lean, broad = 6.6, wall, airy, loose }) {
  const rnd = random(seed)
  const [pa, pb, pc] = [rnd() * 6.28, rnd() * 6.28, rnd() * 6.28]
  // Room between the neighbours of the row, broadest at mid height. Limbs
  // that reach past it meet the next crown and find less and less light.
  const room = (p) => {
    if (wall) return Math.max(Math.abs(p[0]) / wall.along, Math.abs(p[2]) / wall.half, p[1] < wall.base ? 1.2 : 0)
    const a = Math.atan2(p[2], p[0])
    const t = (p[1] - broad) / (p[1] > broad ? height + 0.4 - broad : broad - 1.6)
    const r = radius * (1 + lobes * Math.sin(2 * a + pa + 0.4 * p[1]) * 0.7 + lobes * Math.sin(3 * a + pb - 0.7 * p[1]) * 0.6 + 0.07 * Math.sin(7 * a + 2.1 * p[1] + pc))
    return Math.hypot(p[0], p[2]) / (r * Math.sqrt(Math.max(0.02, 1 - Math.min(1, Math.abs(t)) ** (airy && t > 0 ? 1.7 : 2.4))))
  }
  const nodes = [{ p: [0, 0, 0], d: [lean, 1, 0], parent: -1, kids: [], order: 0, born: 0 }]
  // A nursery tree arrives as a clean pole.
  for (let i = 1; i <= (airy ? 7 : 9); i++) {
    const last = nodes[i - 1]
    const d = unit(add(last.d, [rnd() - 0.5, 1.2, rnd() - 0.5], 0.12))
    last.next = i
    nodes.push({ p: add(last.p, d, 0.3), d, parent: i - 1, kids: [], order: 0, born: 0 })
  }
  const step = 0.3
  const shade = new Float32Array(nx * nx * ny)
  const cast = () => {
    shade.fill(0)
    for (const n of nodes) {
      if (n.dead || !n.leafy) continue
      for (let q = 0; q <= 5; q++) {
        const s = (airy ? 0.066 : loose ? 0.1 : 0.115) * 1.9 ** -q
        for (let u = -q; u <= q; u++)
          for (let w = -q; w <= q; w++) {
            const k = slot(n.p[0] + u * cell, n.p[1] - q * cell, n.p[2] + w * cell)
            if (k >= 0) shade[k] += s
          }
      }
    }
  }
  const lightAt = (p) => {
    const k = slot(...p)
    const s = k < 0 ? 1 : shade[k]
    const past = room(p)
    return Math.max(0, 1.0 - s + 0.15) * Math.max(0, Math.min(1, (1.13 - past) * 5)) * (p[1] > (airy || loose ? 2 : 2.6) ? 1 : 0)
  }
  // Brightest direction around a bud.
  const seek = (p, d) => {
    let best = [0, 0, 0]
    const here = lightAt(p)
    for (let i = 0; i < 14; i++) {
      const v = unit([rnd() * 2 - 1, rnd() * 1.8 - 0.8, rnd() * 2 - 1])
      if (dot(v, d) < 0.1) continue
      best = add(best, v, lightAt(add(p, v, 0.65)) - here * 0.4)
    }
    return unit(best)
  }
  const years = 20
  for (let year = 1; year <= years; year++) {
    for (const n of nodes) n.leafy = !n.dead && year - n.born <= 2 && n.born > 0 || (!n.dead && n.next === undefined)
    cast()
    // Light gathered, from the tips down.
    for (let i = nodes.length - 1; i >= 0; i--) {
      const n = nodes[i]
      if (n.dead) continue
      n.side = 0
      n.sum = 0
      n.count = 1
      if (n.next === undefined) n.sum += lightAt(n.p)
      else if (!nodes[n.next].dead) {
        n.sum += nodes[n.next].sum
        n.count += nodes[n.next].count
      }
      // One dormant side bud per joint for three years.
      n.bud = i > 6 && !n.kids.length && year - n.born <= (airy ? 5 : 3) && n.next !== undefined ? lightAt(n.p) * 0.8 : 0
      for (const k of n.kids)
        if (!nodes[k].dead) {
          n.side += nodes[k].sum
          n.count += nodes[k].count
        }
      n.sum += n.side + n.bud
    }
    const kill = (i) => {
      const n = nodes[i]
      n.dead = true
      if (n.next !== undefined) kill(n.next)
      n.kids.forEach(kill)
    }
    // Apical control fades as the tree matures and the leader dissolves.
    const control = airy ? 0.64 : loose ? (year < 7 ? 0.54 : 0.41) : year < 9 ? 0.56 : 0.47
    nodes[0].v = (airy ? 2.3 : loose ? 2.5 : 2.6) * nodes[0].sum
    const live = nodes.length
    for (let i = 0; i < live; i++) {
      const n = nodes[i]
      if (n.dead) continue
      if (n.order && n.v !== undefined && nodes[n.parent].next !== i && n.count > 5 && n.sum / n.count < 0.06 + 0.005 * year) {
        kill(i)
        continue
      }
      const main = n.next === undefined ? 0 : nodes[n.next].dead ? 0 : nodes[n.next].sum
      const other = n.side + n.bud
      const total = control * main + (1 - control) * other || 1
      let grown = []
      if (n.next !== undefined && !nodes[n.next].dead) nodes[n.next].v = (n.v * control * main) / total
      for (const k of n.kids) if (!nodes[k].dead) nodes[k].v = (n.v * (1 - control) * nodes[k].sum) / total
      if (n.next === undefined) grown.push([n.d, n.v, false])
      if (n.bud) {
        const flat = unit(cross(n.d, Math.abs(n.d[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0]))
        // Side buds sit in pairs that turn along the shoot. Boughs keep to
        // their own level, which layers the crown.
        const roll = n.order && Math.abs(n.d[1]) < 0.75 ? (i % 2 ? 0 : Math.PI) + (rnd() - 0.5) * 0.9 : i * 2.4
        const out = turn(flat, n.d, roll)
        grown.push([unit(add(n.d, out, n.order ? 0.85 + 0.4 * rnd() : (airy ? 1.5 : 1.0) + 0.5 * rnd())), (n.v * (1 - control) * n.bud) / total, true])
      }
      for (const [d0, v, lateral] of grown) {
        const many = Math.min(3, Math.floor(v))
        let d = d0, p = n.p, parent = i
        const order = n.order + (lateral ? 1 : 0)
        for (let m = 0; m < many; m++) {
          const to = seek(p, d)
          d = unit(add(add(add(d, to, airy ? 0.2 : 0.32), [0, 1, 0], order ? (airy ? 0.03 : 0.06) : airy ? 0.6 : 0.3), [rnd() - 0.5, rnd() - 0.5, rnd() - 0.5], airy ? 0.6 : loose ? 0.55 : 0.42))
          // A bough does not double back towards the trunk.
          const r = Math.hypot(p[0], p[2]) || 1
          const back = (d[0] * p[0] + d[2] * p[2]) / r
          if (order && order < 3 && r > 0.5 && back < 0.15) d = unit(add(d, [p[0] / r, 0, p[2] / r], (0.15 - back) * (order > 1 ? 0.5 : 0.9)))
          p = add(p, d, step * (0.8 + 0.35 * rnd()))
          if (p[1] > height + 0.3 * Math.sin(i) || room(p) > 1.16) break
          const id = nodes.length
          nodes.push({ p, d, parent, kids: [], order, born: year })
          if (lateral && !m) nodes[parent].kids.push(id)
          else nodes[parent].next = id
          parent = id
        }
      }
    }
  }
  // Keep the living wood, thick limb first.
  const index = new Map()
  const live = []
  nodes.forEach((n, i) => {
    if (n.dead) return
    index.set(i, live.length)
    live.push({ ...n, parent: n.parent < 0 ? -1 : index.get(n.parent) })
  })
  const thin = airy ? 0.0044 : 0.0068, power = airy ? 2.15 : 2.32
  girth(live, thin, power, airy ? 0.2 : 0.225)
  // Leaves weigh on long limbs. They bend down and their ends turn up again.
  const shift = live.map(() => 0)
  live.forEach((n, i) => {
    if (!i) return
    const reach = Math.hypot(n.p[0], n.p[2])
    const q = live[n.parent].p
    const out = reach - Math.hypot(q[0], q[2])
    shift[i] = shift[n.parent] - Math.max(0, out) * 0.42 * Math.min(1, reach / 3.4) ** 1.5 * (n.r < 0.011 ? -0.35 : 1) * (n.p[1] > 9.5 ? 0.35 : 1)
  })
  live.forEach((n, i) => (n.at = [n.p[0], n.p[1] + shift[i], n.p[2]]))
  // Each limb is a smooth sweep, not a chain of yearly corrections.
  for (let k = 0; k < (airy ? 1 : 3); k++) {
    const mean = live.map((n) => [...n.at, 1])
    live.forEach((n, i) => {
      if (!i) return
      for (let c = 0; c < 3; c++) {
        mean[i][c] += live[n.parent].at[c]
        if (n.r > 0.55 * live[n.parent].r) mean[n.parent][c] += n.at[c]
      }
      mean[i][3]++
      if (n.r > 0.55 * live[n.parent].r) mean[n.parent][3]++
    })
    live.forEach((n, i) => { if (i && !n.tip) n.at = mean[i].slice(0, 3).map((v) => v / mean[i][3]) })
  }
  return { live, rnd }
}

// A limb of `n` joints. `turnTo` bends the heading at each joint.
function sweep(live, parent, d, length, n, order, turnTo) {
  const made = []
  let p = live[parent].p
  for (let i = 1; i <= n; i++) {
    d = unit(turnTo(d, i / n))
    p = add(p, d, length / n)
    live.push({ p, d, parent, order })
    made.push((parent = live.length - 1))
  }
  return made
}
const sprig = (leaves, rnd, p, blade, sky, span, tone) => {
  blade = unit(blade)
  const up = unit(add(sky, blade, -dot(sky, blade)))
  leaves.push({ p, blade, up, span, tone })
}
const jitter = (rnd, k) => [(rnd() - 0.5) * k, (rnd() - 0.5) * k, (rnd() - 0.5) * k]

// Limbs leave the trunk rising, level out and hang at the ends. Boughs lie
// in flat fans, each like a hand with drooping fingers.
function cedar(rnd) {
  const live = [{ p: [0, 0, 0], d: [0, 1, 0], parent: -1, order: 0 }]
  const leaves = []
  const trunk = sweep(live, 0, [0.02, 1, 0], 12.4, 34, 0, (d) => add(d, [rnd() - 0.5, 0.6, rnd() - 0.5], 0.09))
  for (let k = 0; k < 34; k++) {
    const t = (k + 0.6 * rnd()) / 34
    const from = trunk[Math.min(33, Math.floor(4 + 29 * t))]
    const a = k * 2.39996 + 0.6 * (rnd() - 0.5)
    const out = [Math.cos(a), 0, Math.sin(a)], side = [-out[2], 0, out[0]]
    const reach = (1.1 + 10.4 * (1 - t) ** 0.8) * (0.72 + 0.36 * rnd())
    const rise = 0.75 - 0.3 * t + 0.25 * rnd()
    const n = Math.max(4, Math.round(reach / 0.42))
    const limb = sweep(live, from, add(out, [0, rise, 0]), reach, n, 1, (d, u) => add(add(out, jitter(rnd, 0.3)), [0, rise - (rise + 0.38) * u ** 0.75, 0]))
    limb.forEach((at, i) => {
      const u = (i + 1) / n
      if (u < 0.24) return
      for (const hand of i % 3 ? [1, -1] : [i % 2 ? 1 : -1]) {
        const long = (0.32 + 0.3 * reach * Math.sin(Math.PI * Math.min(0.94, 0.12 + 0.82 * u))) * (0.6 + 0.6 * rnd())
        const m = Math.max(2, Math.round(long / 0.42))
        const lead = add(add(live[at].d, side, hand * (1.15 - 0.55 * u)), [0, 0.1, 0])
        const bough = sweep(live, at, lead, long, m, 2, (d, v) => add(add(d, jitter(rnd, 0.28)), [0, -0.12 - 0.12 * v, 0]))
        bough.forEach((q, j) => {
          const w = live[q]
          const across = unit(cross(w.d, [0, 1, 0]))
          for (const s of [1, -1]) {
            if (rnd() < 0.12) continue
            const [twig] = sweep(live, q, add(w.d, across, 0.9 * s), 0.3 + 0.25 * rnd(), 1, 3, (d) => add(d, [0, -0.15, 0]))
            for (const f of [0.15, 0.4, 0.6, 0.8, 1])
              sprig(leaves, rnd, add(w.p, add(live[twig].p, w.p, -1), f), add(live[twig].d, jitter(rnd, 0.9)), add([0, 1, 0], jitter(rnd, 0.7)), 0.36 + 0.18 * rnd(), 0.02 + 0.3 * rnd())
          }
          if (j) sprig(leaves, rnd, w.p, add(w.d, jitter(rnd, 0.7)), add([0, 1, 0], jitter(rnd, 0.6)), 0.42 + 0.16 * rnd(), 0.05 + 0.3 * rnd())
        })
      }
    })
  }
  return { live, leaves }
}

// Steep shoots cut to a tall cone, long since grown out: straight sides that end
// in a blunt tip, lumps and clefts all over, and broad leaves that glint (A45522S).
export const yewRadius = 2.3
function yew(rnd) {
  const live = [{ p: [0, 0, 0], d: [0, 1, 0], parent: -1, order: 0 }]
  const leaves = []
  const trunk = sweep(live, 0, [0, 1, 0], 12, 40, 0, (d) => add(d, [rnd() - 0.5, 0.8, rnd() - 0.5], 0.06))
  const face = (y, a) => {
    const t = Math.max(0, Math.min(1, y / 12.9))
    const lump = 1 + 0.07 * Math.sin(2 * a + 0.9 * y) + 0.07 * Math.sin(5 * a - 1.7 * y) + 0.06 * Math.sin(7 * a + 3.1 * y) + 0.05 * Math.sin(3 * a + 5.3 * y)
    return yewRadius * lump * (0.88 + 0.12 * Math.min(1, t * 8)) * (0.17 + 0.83 * (1 - t) ** 1.35) * Math.sqrt(Math.max(0.02, 1 - t ** 14))
  }
  for (let k = 0; k < 620; k++) {
    const y = 0.25 + 12.45 * ((k + rnd()) / 620)
    const a = k * 2.39996 + 0.5 * rnd()
    const r = face(y, a)
    const goal = [r * Math.cos(a), y, r * Math.sin(a)]
    const root = trunk[Math.max(0, Math.min(39, Math.floor(((y - 0.9 * r) / 12) * 40)))]
    const way = add(goal, live[root].p, -1), far = Math.hypot(...way)
    const limb = sweep(live, root, way, Math.max(0.2, far - 0.25), Math.max(2, Math.ceil(far / 0.5)), 1, (d, u) => add(add(add(way, [0, 1, 0], (u - 0.5) * 0.4 * far), [0, 0, 0]), jitter(rnd, 0.06 * far)))
    const tip = live[limb.at(-1)]
    for (let j = 0; j < 26; j++) {
      // Sprigs share out the face around the end of their shoot.
      const h = Math.min(12.85, Math.max(0.08, tip.p[1] + (rnd() - 0.5) * 1.3))
      const b = Math.atan2(tip.p[2], tip.p[0]) + ((rnd() - 0.5) * 1.1) / Math.max(0.5, r)
      const deep = j % 3 ? 0.22 * rnd() : 0.7 * rnd()
      const q = Math.max(0.02, face(h, b) - deep + (rnd() < 0.09 ? 0.45 * rnd() : 0))
      const out = [Math.cos(b), 0.12 + 1.4 * (h / 12.9) ** 5, Math.sin(b)]
      sprig(leaves, rnd, [q * Math.cos(b), h, q * Math.sin(b)], add(add(out, [0, 0.9, 0]), jitter(rnd, 1.3)), add(out, jitter(rnd, 0.9)), 0.36 + 0.14 * rnd(), 0.12 + 0.3 * rnd() + (deep < 0.05 ? 0.15 : 0))
    }
  }
  return { live, leaves }
}

// Short uneven limbs with drooping ends, in feathery sprays that all point out.
// The trunk shows only here and there.
export const firRadius = 2.6
function fir(rnd) {
  const live = [{ p: [0, 0, 0], d: [0, 1, 0], parent: -1, order: 0 }]
  const leaves = []
  const trunk = sweep(live, 0, [0, 1, 0], 12.6, 44, 0, (d) => add(d, [rnd() - 0.5, 0.8, rnd() - 0.5], 0.07))
  for (let k = 0; k < 230; k++) {
    const t = (k + rnd()) / 230
    const from = trunk[Math.min(43, Math.floor(2 + 42 * t))]
    const a = k * 2.39996 + rnd()
    const out = [Math.cos(a), 0, Math.sin(a)], side = [-out[2], 0, out[0]]
    const reach = (0.3 + 2.6 * (1 - t) ** 0.85 * Math.min(1, 0.55 + 4 * t)) * (0.5 + 0.6 * rnd())
    const n = Math.max(2, Math.round(reach / 0.3))
    const limb = sweep(live, from, add(out, [0, 0.7, 0]), reach, n, 1, (d, u) => add(add(out, jitter(rnd, 0.35)), [0, 0.55 + 0.7 * t - 0.75 * u, 0]))
    limb.forEach((at, i) => {
      const u = (i + 1) / n
      for (const hand of [1, -1]) {
        if (rnd() < 0.12) continue
        const long = (0.25 + 0.42 * reach * (1 - 0.65 * u)) * (0.6 + 0.6 * rnd())
        const twig = sweep(live, at, add(live[at].d, side, hand * (1.1 - 0.4 * u)), long, Math.max(1, Math.round(long / 0.3)), 2, (d) => add(add(d, jitter(rnd, 0.3)), [0, -0.12, 0]))
        for (const q of twig)
          for (let j = 0; j < 8; j++)
            sprig(leaves, rnd, add(live[q].p, add(live[live[q].parent].p, live[q].p, -1), rnd() * 0.9), add(add(live[q].d, out, 0.5), jitter(rnd, 1)), add([0, 1, 0], jitter(rnd, 0.9)), 0.26 + 0.16 * rnd(), 0.02 + 0.3 * rnd())
      }
      sprig(leaves, rnd, live[at].p, add(live[at].d, jitter(rnd, 0.8)), [0, 1, 0], 0.32 + 0.12 * rnd(), 0.2 + 0.3 * rnd())
    })
  }
  return { live, leaves }
}

// Limbs rise steeply all the way up one straight leader. Long and short ones
// alternate, so the outline is ragged and the sky shows through near the top.
function poplar(rnd) {
  const live = [{ p: [0, 0, 0], d: [0, 1, 0], parent: -1, order: 0 }]
  const leaves = []
  const trunk = sweep(live, 0, [0, 1, 0], 12.5, 46, 0, (d) => add(d, [rnd() - 0.5, 0.7, rnd() - 0.5], 0.09))
  const spray = (at, thick) => {
    const from = live[live[at].parent].p
    for (let j = 0; j < thick; j++) {
      const a = rnd() * 6.28
      const out = unit([Math.cos(a) + 0.9 * live[at].d[0], 0.5 * rnd() - 0.25, Math.sin(a) + 0.9 * live[at].d[2]])
      const p = add(add(from, add(live[at].p, from, -1), rnd()), out, 0.08 + 0.13 * rnd())
      // Blades hang from long stalks and turn a face to the light.
      sprig(leaves, rnd, p, add(add(out, [0, -0.45, 0]), jitter(rnd, 0.6)), add(add(out, [0, 0.9, 0]), jitter(rnd, 0.9)), 0.19 + 0.11 * rnd(), 0.3 + 0.4 * rnd() + 0.2 * Math.sin(at * 1.7))
    }
  }
  const limbs = 78
  const [pa, pb] = [rnd() * 6.28, rnd() * 6.28]
  for (let k = 0; k < limbs; k++) {
    const t = (k + rnd()) / limbs
    const at = trunk[Math.min(45, Math.floor(2 + 43.5 * t))]
    const a = k * 2.39996 + 0.7 * (rnd() - 0.5)
    const out = [Math.cos(a), 0, Math.sin(a)], side = [-out[2], 0, out[0]]
    // Broadest a third of the way up, then a long blunt cone.
    const full = Math.min(1, 0.62 + 1.5 * t) * (1 - t) ** 0.62 * 1.22
    const reach = 2.95 * full * (0.62 + 0.42 * rnd()) * (1 + 0.16 * Math.sin(3 * a + pa + 5 * t) + 0.12 * Math.sin(2 * a + pb - 9 * t)) + 0.3
    const long = reach * 1.28
    const n = Math.max(3, Math.round(long / 0.28))
    const rise = 0.75 + 0.75 * t
    const limb = sweep(live, at, add(out, [0, rise, 0]), long, n, 1, (d, u) => add(add(out, jitter(rnd, 0.5)), [0, rise + 0.45 * u - 0.35 * (1 - t) * u, 0]))
    limb.forEach((q, i) => {
      const u = (i + 1) / n
      if (u < 0.16) return
      for (const hand of [1, -1]) {
        if (rnd() < 0.2) continue
        const span = (0.3 + 0.3 * reach * (1 - 0.7 * u)) * (0.55 + 0.75 * rnd())
        const twig = sweep(live, q, add(live[q].d, add(side, [0, 0.5 * rnd() - 0.1, 0]), hand * (1.15 - 0.4 * u)), span, Math.max(1, Math.round(span / 0.26)), 2, (d) => add(add(d, jitter(rnd, 0.45)), [0, 0.12, 0]))
        for (const w of twig) spray(w, 8)
      }
      spray(q, 6)
    })
  }
  for (const q of trunk.slice(36)) spray(q, 14)
  return { live, leaves }
}

// Trunk and limbs were read off the plate in metres, with the foot at the origin and z
// towards the camera. Twigs then grow into the room that the leaves fill there, each
// towards the nearest free spots (Runions et al. 2007).
const forkedLimbs = [
  [[[0.09, -0.05, 0], [0.03, 0.25, 0], [-0.06, 0.88, 0.02], [-0.15, 1.45, 0.02], [-0.26, 2.03, 0], [-0.47, 2.46, 0], [-0.68, 2.62, 0.02], [-1.1, 2.98, 0.05], [-1.59, 3.44, 0.06], [-2.03, 3.86, 0.02], [-2.4, 4.28, -0.02], [-2.7, 4.8, -0.04], [-2.75, 5.31, -0.02], [-2.6, 5.75, 0], [-2.59, 6.4, 0], [-2.8, 7.1, 0.1], [-2.7, 7.9, 0.05]], [0.24, 0.185, 0.16, 0.156, 0.155, 0.15, 0.118, 0.108, 0.1, 0.092, 0.086, 0.08, 0.074, 0.068, 0.058, 0.045, 0.03]],
  [[[-0.26, 2.03, 0], [-0.36, 2.75, -0.05], [-0.45, 3.3, -0.09], [-0.51, 3.75, -0.08], [-0.4, 4.3, -0.05], [-0.43, 4.75, 0], [-0.57, 5.2, 0.02], [-0.62, 5.7, 0.03], [-0.8, 6.4, -0.1], [-0.75, 7.2, -0.2], [-1, 8, -0.2]], [0.15, 0.092, 0.086, 0.08, 0.074, 0.068, 0.062, 0.055, 0.046, 0.036, 0.025]],
  [[[-2.03, 3.86, 0.02], [-2.55, 4.12, 0.04], [-3.05, 4.22, 0.08], [-3.37, 4.5, 0.1], [-3.5, 5.05, 0.1], [-3.8, 5.7, 0.2], [-4.2, 6.3, 0.2]], [0.09, 0.06, 0.054, 0.048, 0.042, 0.034, 0.024]],
  [[[-3.05, 4.22, 0.08], [-3.75, 4.2, 0.3], [-4.35, 4.32, 0.46], [-4.7, 4.6, 0.5]], [0.05, 0.034, 0.027, 0.018]],
  [[[-2.7, 4.8, -0.04], [-2.35, 5.45, -0.3], [-2.05, 6.1, -0.7], [-1.9, 6.9, -1.1]], [0.08, 0.042, 0.036, 0.025]],
  [[[-2.75, 5.31, -0.02], [-2.95, 5.8, 0.5], [-3.1, 6.4, 1], [-3, 7.1, 1.4]], [0.07, 0.04, 0.034, 0.024]],
  [[[-0.43, 4.75, 0], [-0.1, 5.2, 0.2], [0.25, 5.7, 0.4], [0.3, 6.4, 0.5]], [0.06, 0.042, 0.034, 0.024]],
  [[[-0.62, 5.7, 0.03], [-0.9, 6.2, 0.5], [-1.3, 6.8, 0.9], [-1.5, 7.5, 1.1]], [0.05, 0.038, 0.032, 0.022]],
]
function forked(rnd) {
  const live = []
  const apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
  forkedLimbs.forEach(([points, radii], k) => {
    let parent = -1
    points.forEach((p, i) => {
      if (!i && k) {
        parent = live.findIndex((n) => apart(n.p, p) < 1e-6)
        return
      }
      const d = parent < 0 ? [0, 1, 0] : unit(add(p, live[parent].p, -1))
      live.push({ p, d, parent, order: k ? 1 : 0, own: radii[i], born: 0 })
      parent = live.length - 1
    })
  })
  // Room of the leaves: a broad crown in loose tiers, a spray that hangs before the middle
  // arch, one by the upright limb, and thin air before the high window.
  const rooms = [
    [[-3.1, 7.6, 0], [4.1, 2.6, 2.9], 6400],
    [[-4.55, 4.5, 0.45], [0.75, 0.75, 0.6], 150],
    [[-3.4, 4.95, 0.1], [0.7, 0.5, 0.6], 100],
    [[-0.1, 6.0, 0.2], [0.95, 0.7, 0.9], 230],
    [[-5.9, 6.2, 0.2], [1.5, 0.95, 1.3], 520],
  ]
  let spots = []
  for (const [c, r, n] of rooms)
    for (let i = 0; i < n; ) {
      const q = [rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1]
      const a = Math.atan2(q[1], q[0])
      if (Math.hypot(...q) > 0.86 + 0.09 * Math.sin(3 * a + 1) + 0.07 * Math.sin(7 * a + 4 * q[2])) continue
      i++
      const p = c.map((v, j) => v + r[j] * q[j])
      const tier = Math.sin(5.6 * p[1] + 1.3 * Math.sin(1.3 * p[0] + 0.7) + 1.2 * Math.sin(1.5 * p[2] + 2) + 0.9 * Math.hypot(p[0] + 3.1, p[2]))
      if (tier < -0.25 + 0.5 * (rnd() - 0.5)) continue
      if (Math.hypot((p[0] + 3.35) / 1.05, (p[1] - 6) / 0.75) < 1 && rnd() < 0.8) continue
      spots.push(p)
    }
  const step = 0.13
  for (let round = 0; round < 110 && spots.length; round++) {
    const pull = new Map()
    for (const s of spots) {
      let best = -1, near = round < 40 ? 2.2 : 3.5
      live.forEach((n, i) => {
        if (n.own > 0.075 || (n.own && n.p[1] < 4.1)) return
        const d = apart(n.p, s)
        if (d < near) [near, best] = [d, i]
      })
      if (best >= 0) pull.set(best, add(pull.get(best) ?? [0, 0, 0], unit(add(s, live[best].p, -1))))
    }
    for (const [i, way] of pull) {
      const n = live[i]
      const d = unit(add(add(add(unit(way), n.d, 0.45), [0, 0.1, 0]), jitter(rnd, 0.5)))
      live.push({ p: add(n.p, d, step * (0.85 + 0.3 * rnd())), d, parent: i, order: 2, born: rnd() < 0.3 ? 20 : 0 })
    }
    spots = spots.filter((s) => !live.some((n) => !n.own && apart(n.p, s) < 0.2))
  }
  // Joints no further apart than on the grown trees.
  const dense = [],
    index = []
  live.forEach((n, i) => {
    let parent = n.parent < 0 ? -1 : index[n.parent]
    const from = live[n.parent]
    if (from && apart(from.p, n.p) > 0.6) {
      dense.push({ ...n, p: from.p.map((v, k) => (v + n.p[k]) / 2), own: n.own && Math.min((n.own + from.own) / 2, from.own), parent })
      parent = dense.length - 1
    }
    dense.push({ ...n, parent })
    index[i] = dense.length - 1
  })
  return { live: dense, leaves: [] }
}

// Whether a place lies above the lower rim of the leaves in a plate, and under the upper
// one where the plate shows sky over a bough.
function clearOf({ eye, right, ahead, edge, over, tufts, frame }, p, hang = 0.28) {
  const d = add(p, eye, -1)
  const z = dot(d, ahead)
  // Beside and behind the camera nothing hangs into the picture.
  if (z < 0.5) return p[1] > 3
  const across = dot(d, right) / z,
    rise = dot(d, cross(right, ahead)) / z
  // Where the bunches of leaves were read one by one, the rest of the picture is open.
  if (tufts)
    return (
      rise > frame[2] + (0.4 * hang) / z ||
      across < frame[0] ||
      across > frame[1] ||
      tufts.some(([x, y, r]) => Math.hypot(across - x, rise - y) < r - (0.03 + 0.15 * hang) / z)
    )
  const at = (rim) => {
    const i = rim.findIndex(([x]) => x > across)
    if (i < 1) return
    const [a, b] = [rim[i - 1], rim[i]]
    return a[1] + ((b[1] - a[1]) * (across - a[0])) / (b[0] - a[0])
  }
  // A hand of leaves hangs a quarter of a metre below its twig.
  return !(rise <= at(edge) + hang / z) && !(over && rise >= at(over))
}

// A tree whose limbs were traced, with leaves only where the plate has them. As in forked(),
// twigs grow towards free spots, here in a shell round an inside that is bare.
function traced(rnd, { limbs, rooms, seen, low = 2.9, broken = 0 }) {
  const live = []
  const apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
  limbs.forEach(([points, radii], k) => {
    let parent = -1
    points.forEach((p, i) => {
      if (!i && k) {
        parent = live.findIndex((n) => apart(n.p, p) < 0.02)
        if (parent < 0) throw Error('Limb ' + k + ' starts in the air')
        return
      }
      // Joints close enough together for twigs all along.
      const from = live[parent]
      const steps = from ? Math.ceil(apart(from.p, p) / 0.45) : 1
      const was = from?.own ?? radii[i]
      const start = i === 1 && k ? Math.min(was, radii[i] * 1.25) : was
      for (let j = 1; j <= steps; j++) {
        const at = from ? from.p.map((v, c) => v + ((p[c] - v) * j) / steps) : p
        live.push({
          p: at,
          d: from ? unit(add(p, from.p, -1)) : [0, 1, 0],
          parent,
          order: k ? 1 : 0,
          own: Math.min(was, start + ((radii[i] - start) * j) / steps),
          born: 0,
        })
        parent = live.length - 1
      }
    })
  })
  const wave = [rnd() * 9, rnd() * 9, rnd() * 9]
  const hangsClear = (p) => clearOf(seen, p)
  let spots = []
  for (const [c, r, n] of rooms)
    for (let i = 0; i < n; i++) {
      const q = [rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1]
      const a = Math.atan2(q[2], q[0]),
        out = Math.hypot(...q)
      if (out > 0.86 + 0.09 * Math.sin(3 * a + wave[0]) + 0.07 * Math.sin(5 * a + 4 * q[1])) {
        i--
        continue
      }
      const p = c.map((v, j) => v + r[j] * q[j])
      const tier = Math.sin(
        5 * p[1] +
          (1.3 + broken) * Math.sin(1.3 * p[0] + wave[1]) +
          (1.2 + broken) * Math.sin(1.5 * p[2] + wave[2]) +
          0.9 * Math.hypot(p[0], p[2]),
      )
      if (tier < -0.25 - 0.3 * broken + 0.5 * (rnd() - 0.5)) continue
      if (r[0] > 3 && out < 0.6 && rnd() < 0.93) continue
      if (p[1] < low || !hangsClear(p)) continue
      spots.push(p)
    }
  // Joints by the metre cube they lie in.
  const box = (p) => p.map(Math.floor)
  const cells = new Map(),
    bare = new Map()
  const file = (n, i) => {
    const k = box(n.p).join()
    const to = n.own ? bare : cells
    if (!to.has(k)) to.set(k, [])
    to.get(k).push(i)
  }
  live.forEach((n, i) => file(n, i))
  const around = (from, p, reach, visit) => {
    const [x, y, z] = box(p),
      w = Math.ceil(reach)
    for (let i = x - w; i <= x + w; i++)
      for (let j = y - w; j <= y + w; j++)
        for (let k = z - w; k <= z + w; k++)
          for (const n of from.get(i + ',' + j + ',' + k) ?? []) visit(n)
  }
  const step = 0.13
  // The nearest joint of each spot. Only new joints can come nearer.
  const nearest = spots
    .map((s) => {
      let best = -1,
        near = 3
      around(bare, s, 3, (i) => {
        if (live[i].own > 0.1) return
        const d = apart(live[i].p, s)
        if (d < near) [near, best] = [d, i]
      })
      return { s, best, near }
    })
    .filter((o) => o.best >= 0)
  let open = nearest
  for (let round = 0; round < 60 && open.length; round++) {
    const pull = new Map()
    for (const o of open)
      pull.set(o.best, add(pull.get(o.best) ?? [0, 0, 0], unit(add(o.s, live[o.best].p, -1))))
    const fresh = new Map()
    for (const [i, way] of pull) {
      const n = live[i]
      const d = unit(add(add(add(unit(way), n.d, 0.45), [0, 0.1, 0]), jitter(rnd, 0.5)))
      const shoot = {
        p: add(n.p, d, step * (0.85 + 0.3 * rnd())),
        d,
        parent: i,
        order: 2,
        born: rnd() < 0.3 ? 20 : 0,
      }
      live.push(shoot)
      const k = box(shoot.p).join()
      if (!fresh.has(k)) fresh.set(k, [])
      fresh.get(k).push(live.length - 1)
    }
    open = open.filter((o) => {
      around(fresh, o.s, Math.min(o.near, 1), (i) => {
        const d = apart(live[i].p, o.s)
        if (d < o.near) [o.near, o.best] = [d, i]
      })
      return o.near >= 0.2 || live[o.best].own
    })
  }
  return { live, leaves: [] }
}

function shaped({ seed, habit, traced: plan }) {
  const rnd = random(seed)
  const { live, leaves } = { cedar, yew, fir, poplar, forked, traced }[habit](rnd, plan)
  if (habit === 'forked' || habit === 'traced') {
    girth(live, 0.0042, 2.25, 0.2)
    live.forEach((n) => (n.r = n.own ?? Math.min(n.r, 0.8 * live[n.parent].r)))
    for (const n of live) n.at = [...n.p]
    return { live, rnd, leaves }
  }
  girth(live, habit === 'cedar' ? 0.008 : 0.006, 2.2, { cedar: 0.34, yew: 0.16, fir: 0.12, poplar: 0.15 }[habit])
  for (const n of live) n.at = [...n.p]
  return { live, rnd, leaves }
}

// The last two metres of a chestnut's boughs. Long shoots leave the limb, sink
// under their own leaves and turn up again at the end, with shorter ones in
// pairs along them (A48013). Each ends in one loose tuft, and little grows on
// the wood between, so the bare twigs show against the sky.
function hang(live, rnd, tiers, thick = 0.24) {
  const thin = 0.0125
  const kept = [], index = new Map()
  live.forEach((n, i) => {
    if (n.parent >= 0 && !index.has(n.parent)) return
    if (i > 9 && n.r < thin) return
    index.set(i, kept.length)
    kept.push({ ...n, parent: n.parent < 0 ? -1 : index.get(n.parent), tip: 0 })
  })
  // Where finer wood was taken off, new shoots start.
  const starts = []
  live.forEach((n, i) => {
    if (index.has(i) || !index.has(n.parent)) return
    starts.push([index.get(n.parent), unit(add(n.at, live[n.parent].at, -1))])
  })
  // Boughs hold their leaves in level sheets that sink towards the rim. The light that one lets
  // by feeds the next. Every bough has its own, at its own height and an arm or two wide, so they
  // overlap like shingles and never run round the crown as one shelf (A48012).
  const [ta, tb, tc] = [rnd() * 9, rnd() * 9, rnd() * 9]
  const sheet = ([x, y, z]) => {
    const out = Math.hypot(x, z), ring = Math.floor(out / 1.7 + 0.3 * Math.sin(1.3 * y + tc))
    const part = Math.floor(((Math.atan2(z, x) + 0.35 * Math.sin(1.1 * y + ta) + 0.7 * ring) / 6.2832) * (3 + 3 * ring))
    const own = Math.abs(Math.sin(part * 127.1 + ring * 311.7 + ta) * 43758.5) % 1
    const wave = own * tiers + 0.15 * Math.sin(1.9 * x + ta) + 0.15 * Math.sin(2.1 * z + tb) - 0.03 * out * out - 0.1 * Math.max(0, out - 2.6) ** 2
    const k = Math.round((y - wave) / tiers)
    return k * tiers + wave - y
  }
  // Dark rooms between one bough and the next.
  const hollow = ([x, y, z]) => Math.sin(1.5 * x + 1.1 * Math.sin(1.1 * z + ta) + tb) + 0.7 * Math.sin(1.7 * y + Math.sin(1.1 * x + tc)) + Math.sin(1.5 * z + 1.1 * Math.sin(1.2 * x + tb) + ta)
  const shoot = (from, d, length, r, order, weight) => {
    const n = Math.max(2, Math.round(length / 0.12))
    const level = tiers && kept[from].at[1] > 4.6 + 0.8 * Math.sin(2.3 * kept[from].at[0] + ta)
    let p = kept[from].at, parent = from
    const step = length / n
    const spin = rnd() * 3.14
    const rise = 0.25 + 0.75 * rnd()
    let side = 1 + Math.floor(rnd() * 2)
    for (let i = 1; i <= n; i++) {
      const u = i / n
      // The load that hangs beyond this point bends it, the bud at the end seeks
      // the light.
      const sink = weight * (1 - u) * 2.1 * step * (1 + 1.2 * length)
      const lift = u > 0.55 ? rise * (u - 0.55) * 5.2 * step * (d[1] < 0.5 ? 1 : 0) * (0.6 + 1.4 * weight) : 0
      d = unit(add(add(d, [0, lift * 2.4 - sink, 0]), jitter(rnd, 0.24)))
      if (level) d = unit([d[0], d[1] * 0.7 + Math.max(-0.6, Math.min(0.6, (0.48 / thick) * sheet(p))), d[2]])
      // People and carts pass under it.
      if (p[1] < 3.7 && d[1] < 0) d = unit([d[0], d[1] * Math.max(0, (p[1] - 3) / 0.7), d[2]])
      p = add(p, d, step)
      kept.push({ p, at: p, d, parent, order, r: r * (1 - 0.55 * u) + 0.0012, tip: i === n ? 1 : 0, shoot: level && p[1] < 10.6 ? Math.abs(sheet(p)) + 0.01 + (hollow(p) < -1.6 ? 1 : 0) : 0.01, born: 20 })
      parent = kept.length - 1
      if (order < 7 && i >= side && i < n - 1 && length > 0.3) {
        side = i + 2 + Math.floor(rnd() * 2)
        const flat = unit(cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]))
        const roll = level ? 0.7 * (rnd() - 0.5) : spin + (Math.floor(i / 2) % 2) * 1.3
        for (const hand of [0, Math.PI]) {
          if (rnd() < 0.42) continue
          const out = turn(flat, d, roll + hand + 0.5 * (rnd() - 0.5))
          const long = (0.22 + 0.62 * (1 - u) * length) * (0.45 + 0.75 * rnd())
          shoot(parent, unit(add(d, out, 0.75 + 0.6 * rnd())), Math.min(long, 0.75 * length), r * 0.68, order + (long > 0.4 ? 1 : 9), weight)
        }
      }
    }
  }
  for (const [from, d] of starts) {
    const { at } = kept[from]
    if (rnd() > (tiers && at[1] > 4.8 ? 0.95 : 0.42)) continue
    const out = Math.hypot(at[0], at[2])
    // The skirt trails and the top stands up.
    const weight = Math.max(0.06, 1 - at[1] / 11) * Math.min(1, 0.35 + out / 4)
    shoot(from, unit(add(d, [at[0] / (out + 0.1), 0, at[2] / (out + 0.1)], 0.35)), (0.5 + 0.85 * rnd()) * (tiers ? 1.15 : 1) * (0.75 + 0.6 * weight), 0.0085, 1, weight)
  }
  // Wood that bends at every joint looks like wire. The joints settle into sweeps.
  for (let k = 0; k < 2; k++) {
    const after = kept.map(() => -1)
    kept.forEach((n, i) => { if (n.born === 20 && kept[n.parent].order === n.order) after[n.parent] = i })
    const eased = kept.map((n, i) => n.born === 20 && after[i] > 0 ? n.at.map((v, c) => 0.5 * v + 0.25 * (kept[n.parent].at[c] + kept[after[i]].at[c])) : n.at)
    kept.forEach((n, i) => (n.at = eased[i]))
  }
  // A twig without a leaf at its end would show as a bare stick.
  const leafy = kept.map((n) => !n.shoot || (n.tip && n.shoot <= thick))
  for (let i = kept.length - 1; i > 0; i--) if (leafy[i]) leafy[kept[i].parent] = true
  const place = new Map([[-1, -1]])
  live.length = 0
  kept.forEach((n, i) => {
    if (!leafy[i]) return
    place.set(i, live.length)
    live.push({ ...n, parent: place.get(n.parent) })
  })
}

// The ends of an elm. Slender twigs arch out of the last wood and nod, with side
// twigs in one plane and leaves in two ranks all along them. They gather into
// round heads two or three metres across, and the limbs show between the heads
// (A46334S, A45560S).
function sprays(live, rnd, { droop = 1, low = 3.4, share = 0.55 } = {}, seen) {
  const [a, b, c] = [rnd() * 9, rnd() * 9, rnd() * 9]
  const head = ([x, y, z]) => Math.sin(1.35 * x + 0.8 * Math.sin(0.9 * z + a) + b) + Math.sin(1.5 * y + 0.8 * Math.sin(1.1 * x + c)) + Math.sin(1.35 * z + 0.8 * Math.sin(1.2 * y + b) + a)
  const twig = (from, d, length, r, order, side) => {
    // Some twigs stop short of the rim in the plate, so it stays loose.
    const shy = seen ? 0.03 + 0.25 * rnd() ** 2 : 0
    const id = order === 1 ? live.length : live[from].twig
    const n = Math.max(2, Math.round(length / 0.13)), step = length / n
    let p = live[from].at, parent = from
    for (let i = 1; i <= n; i++) {
      const u = i / n
      d = unit(add(add(d, [0, -droop * (0.2 + 0.32 * u), 0], step * 2.2), jitter(rnd, 0.16)))
      if (p[1] < low && d[1] < 0) d = unit([d[0], 0, d[2]])
      const next = add(p, d, step)
      // It ends where the plate has no leaves, but for a bare one here and there.
      if (seen && !clearOf(seen, next, shy) && (!clearOf({ ...seen, over: undefined }, next, shy) || rnd() < 0.93)) return
      p = next
      live.push({ p, at: p, d, parent, order, r: r * (1 - 0.6 * u) + 0.001, tip: i === n ? 1 : 0, spray: side, born: 20, twig: id, side: order === 6 ? from : -1 })
      parent = live.length - 1
      if (order < 6 && i < n - 1 && rnd() < 0.72) {
        const hand = i % 2 ? 1 : -1
        const out = unit(add(add(d, side, hand * (0.75 + 0.5 * rnd())), jitter(rnd, 0.3)))
        twig(parent, out, (0.2 + 0.5 * (1 - u) * length) * (0.7 + 0.6 * rnd()), 0.65 * r, 6, unit(cross(out, [0, 1, 0])))
      }
    }
  }
  const count = live.length
  for (let i = 10; i < count; i++) {
    const n = live[i]
    if (n.r > 0.016 || (!n.tip && rnd() < 1 - share)) continue
    if (head(n.at) + 0.5 * (rnd() - 0.5) < (seen ? -1.7 : -0.4)) continue
    const reach = Math.hypot(n.at[0], n.at[2]) + 0.1
    const to = seen?.close !== undefined ? add(n.at, seen.eye, -1) : undefined
    const thrice = to && dot(to, seen.ahead) > 0.5 && dot(to, seen.right) / dot(to, seen.ahead) > seen.close
    for (let k = thrice ? 3 : 1; k > 0; k--) {
      const d = unit(add(add(unit(add(n.at, live[n.parent].at, -1)), [n.at[0] / reach, 0.25, n.at[2] / reach], 0.55), jitter(rnd, thrice ? 1.5 : 0.9)))
      twig(i, d, 0.45 + 0.65 * rnd(), 0.0065, 1, unit(cross(d, Math.abs(d[1]) > 0.93 ? [1, 0, 0] : [0, 1, 0])))
    }
  }
}

// How much of the sky or the wall behind it a crown covers in a plate, read by eye at some
// `cover` points: [across, rise, share]. Twigs are taken out whole until no more is covered,
// so the gaps have ragged edges like those in the plate.
function carve(live, leaves, rnd, { eye, right, ahead, cover }) {
  const up = cross(right, ahead)
  const cell = 0.0075
  const placed = leaves.map((l) => {
    const d = add(l.p, eye, -1), z = dot(d, ahead)
    const [x, y] = [dot(d, right) / z, dot(d, up) / z]
    if (z < 0.5 || Math.abs(x) > 0.44 || y > 0.4) return
    // Seen at every slant, a leaf shows half its face. Leaves of one twig hide each other, so
    // half as much again is wanted than if they were strewn.
    return { key: Math.floor(x / cell) + ',' + Math.floor(y / cell), x, y, deep: (0.5 * 0.27 * l.span ** 2) / (cell * z) ** 2 }
  })
  const cells = new Map()
  for (const q of placed) {
    if (!q) continue
    let c = cells.get(q.key)
    if (!c) {
      let sum = 0, all = 1e-9
      for (const [x, y, share] of cover) {
        const near = 1 / ((q.x - x) ** 2 + (q.y - y) ** 2 + 2e-4) ** 2
        sum += near * share
        all += near
      }
      c = { deep: 0, want: -1.6 * Math.log(1 - Math.min(0.985, sum / all)) }
      cells.set(q.key, c)
    }
    c.deep += q.deep
  }
  const gone = new Set()
  // First whole twigs, then their side twigs, then single leaves.
  for (const [unit, slack] of [[(n) => n.twig, 1.25], [(n) => (n.side >= 0 ? n.side + ',' + n.twig : undefined), 1.1], [(n, i) => 'leaf' + i, 1]]) {
    const groups = new Map()
    leaves.forEach((l, i) => {
      if (gone.has(i) || !placed[i]) return
      const k = unit(live[l.from], i)
      if (k === undefined) return
      if (!groups.has(k)) groups.set(k, [])
      groups.get(k).push(i)
    })
    const queue = [...groups.values()].map((list) => [rnd(), list]).sort((a, b) => a[0] - b[0])
    for (const [, list] of queue) {
      let over = 0
      for (const i of list) {
        const c = cells.get(placed[i].key)
        over += c.deep - slack * c.want
      }
      if (over <= 0) continue
      for (const i of list) {
        cells.get(placed[i].key).deep -= placed[i].deep
        gone.add(i)
      }
    }
  }
  const kept = leaves.filter((_, i) => !gone.has(i))
  // A twig goes with its last leaf.
  const holds = live.map((n) => !n.spray)
  for (const l of kept) holds[l.from] = true
  for (let i = live.length - 1; i > 0; i--) if (holds[i]) holds[live[i].parent] = true
  const place = new Map([[-1, -1]])
  const wood = live.filter((n, i) => holds[i] && place.set(i, place.size - 1))
  wood.forEach((n) => (n.parent = place.get(n.parent)))
  live.splice(0, live.length)
  for (const n of wood) live.push(n)
  leaves.splice(0, leaves.length)
  for (const l of kept) leaves.push(l)
}

// Long bare strings that hang out of the leaves, each with a leaf or two at its end.
function strings(live, rnd, { eye, right, ahead, strings: [x0, x1, y0, y1, many] }) {
  const up = cross(right, ahead)
  const ends = live.map((n, i) => i).filter((i) => {
    const d = add(live[i].at, eye, -1), z = dot(d, ahead)
    const [x, y] = [dot(d, right) / z, dot(d, up) / z]
    return live[i].spray && z > 0.5 && x > x0 && x < x1 && y > y0 && y < y1
  })
  for (let k = 0; k < many && ends.length; k++) {
    let parent = ends[Math.floor(rnd() * ends.length)], p = live[parent].at
    // Each swings out in a bow of its own before it hangs.
    let d = unit([2 * (rnd() - 0.5), -0.5, 2 * (rnd() - 0.5)])
    const bow = 0.9 * (rnd() - 0.5), n = 6 + Math.floor(8 * rnd()), way = unit(cross(d, [0, 1, 0]))
    for (let i = 1; i <= n; i++) {
      d = unit(add(add(add(d, [0, -0.13, 0]), way, 0.5 * bow * Math.sin(0.7 * i)), jitter(rnd, 0.32)))
      p = add(p, d, 0.1)
      const leafy = i === n || rnd() < 0.12
      live.push({ p, at: p, d, parent, order: 6, r: Math.min(live[parent].r, 0.0032 - 0.0016 * (i / n)), tip: i === n ? 1 : 0, spray: leafy ? unit(cross(d, [1, 0, 0])) : undefined, born: 20 })
      parent = live.length - 1
    }
  }
}

// A sheared wall answers the shears with a crust of short twigs, each with a
// small rosette, so its face is close, dark and finely broken (A45526).
function shear(live, rnd, { along, half }) {
  const count = live.length
  for (let i = 10; i < count; i++) {
    const n = live[i]
    if (n.r > 0.02) continue
    const side = Math.sign(n.at[2]) || 1, deep = Math.abs(n.at[2]) / half
    for (let k = deep > 0.6 ? 2 : 1; k > 0; k--) {
      let d = unit(add([rnd() - 0.5, 0.15 + 0.5 * (rnd() - 0.4), side * (0.4 + deep)], jitter(rnd, 0.9)))
      let p = n.at, parent = i
      const long = 0.2 + 0.4 * rnd()
      for (let q = 1; q <= 2; q++) {
        d = unit(add(d, [0, 0.25, 0]))
        p = add(p, d, long / 2)
        live.push({ p, at: p, d, parent, order: 3, r: 0.006 - 0.002 * q, tip: q === 2 ? 1 : 0, shoot: 0.01, born: 20 })
        parent = live.length - 1
      }
    }
  }
  // Every hand's breadth of the face has its rosette, or limbs would show through.
  const woods = live.slice(10, count).map((n, i) => [n, i + 10]).filter(([n]) => n.r < 0.06)
  for (const side of [-1, 1])
    for (let y = 2.5; y < 12.4; y += 0.38)
      for (let x = -along; x <= along; x += 0.38) {
        const to = [x + 0.3 * (rnd() - 0.5), y + 0.3 * (rnd() - 0.5) + 0.25 * Math.sin(1.7 * x + side), side * (half - 0.3 * rnd() ** 2)]
        let from = -1, best = 1.7
        for (const [n, i] of woods) {
          const far = Math.hypot(n.at[0] - to[0], n.at[1] - to[1], n.at[2] - to[2])
          if (far < best) [from, best] = [i, far]
        }
        if (from < 0) continue
        const p0 = live[from].at
        let parent = from
        for (const u of [0.35, 0.7, 1]) {
          const p = p0.map((v, k) => v + (to[k] - v) * u + (k === 1 ? 0.12 * best * u * (1 - u) * 4 : 0))
          live.push({ p, at: p, d: [0, 0, side], parent, order: 3, r: 0.006 - 0.003 * u, tip: u === 1 ? 1 : 0, shoot: 0.01, born: 20 })
          parent = live.length - 1
        }
      }
  // No wood stands out of the face.
  for (const n of live)
    for (const [k, most] of [[0, along + 0.2], [2, half + 0.05]])
      if (Math.abs(n.at[k]) > most) n.at = n.at.map((v, j) => (j === k ? Math.sign(v) * most : v))
}

// A crown that is closed all round. Each bough ends in a round head of leaves,
// one and a half metres across or more, the heads crowd together into a dome, and
// between them it is dark. Sky shows only in small holes (A46137S).
// With `candles` the heads are tufts instead, about as wide as they are high, each a stack of
// parasols that is broadest below its middle and rounds off to its leading shoot. Between the tufts and
// under every parasol one looks into the dark (A45409S, behind the garden of the birds).
function heads(live, rnd, { wide, middle, base, candles = 0 }) {
  const top = crest - 0.25
  // The heads sit just inside the outline, close enough to run together.
  const balls = []
  const want = candles || 36
  for (let i = 0; i < want; i++) {
    const y = 1 - (2 * i + 1) / want, a = i * 2.39996 + 0.5 * (rnd() - 0.5)
    if (y < -0.86) continue
    const r = candles ? 0.8 + 0.55 * rnd() : 1.05 + 0.95 * rnd()
    // Some reach well past their neighbours, or the crown is a ball on a stick.
    const s = Math.sqrt(1 - y * y), out = (wide - r) * (candles ? (i % 4 === 1 ? 0.5 : 0.72 + 0.6 * rnd()) : 0.78 + 0.42 * rnd())
    // A dome above, drawn in more slowly below, where the boughs hang.
    const full = y > 0 ? s ** (candles ? 0.75 : 1.15) : s ** 0.6
    balls.push({ c: [out * full * Math.cos(a), middle + y * (y > 0 ? top - r - middle : middle - base - r) + (candles ? 0.9 : 1.3) * (rnd() - 0.6), out * full * Math.sin(a)], r })
  }
  const inside = (p, but, slack = 0) => balls.some((b, i) => i !== but && Math.hypot(p[0] - b.c[0], (p[1] - b.c[1]) * (candles ? 0.95 : 1.1), p[2] - b.c[2]) < b.r - slack)
  // The limbs, as far as they stay within the crown.
  const kept = [], index = new Map([[-1, -1]])
  live.forEach((n, i) => {
    if (!index.has(n.parent)) return
    if (i > 9 && (n.r < 0.018 || Math.hypot(n.at[0], n.at[2]) > wide - (candles ? 2.2 : 1.1) || n.at[1] > top - (candles ? 2.6 : 1))) return
    index.set(i, kept.length)
    kept.push({ ...n, parent: index.get(n.parent), tip: 0 })
  })
  live.length = 0
  live.push(...kept)
  const limbs = live.length
  const reach = (from, to, r0, r1, steps, sag) => {
    const p0 = live[from].at, far = Math.hypot(...add(to, p0, -1))
    let parent = from
    steps = Math.max(steps, Math.ceil(far / 0.6))
    for (let k = 1; k <= steps; k++) {
      const u = k / steps
      const p = add(p0.map((v, c) => v + (to[c] - v) * u + (c === 1 ? sag * far * 4 * u * (1 - u) : 0)), jitter(rnd, k < steps ? 0.12 : 0), 0.5)
      live.push({ p, at: p, d: unit(add(p, live[parent].at, -1)), parent, order: 3, r: r0 + (r1 - r0) * u, tip: 0, shoot: 0.01, born: 20 })
      parent = live.length - 1
    }
    return parent
  }
  const nearest = (to, from, until) => {
    let best = Infinity, found = from
    for (let i = from; i < until; i++) {
      // Boughs rise from below towards their head.
      const d = Math.hypot(...add(live[i].at, to, -1)) + 0.8 * Math.max(0, live[i].at[1] - to[1])
      if (d < best) [best, found] = [d, i]
    }
    return found
  }
  balls.forEach(({ c, r }, b) => {
    const heart = reach(nearest(c, 9, limbs), c, candles ? 0.022 : 0.034, candles ? 0.014 : 0.02, 5, 0.06)
    const first = live.length
    for (let i = 0; i < 13; i++) {
      const y = 1 - (2 * i + 1) / 13, s = Math.sqrt(1 - y * y), a = i * 2.39996 + b
      const to = add(c, [s * Math.cos(a), y, s * Math.sin(a)], 0.58 * r)
      if (!inside(to, b, 0.45)) reach(heart, to, 0.012, 0.008, 2, 0.05)
    }
    const until = live.length > first ? live.length : first
    if (candles) {
      const tiers = Math.round((1.9 * r) / 0.28), high = 1.9 * r, spin = 6.28 * rnd()
      const way = Math.hypot(c[0], c[2]) + 1e-6
      // Tufts lean out a little over the ones below.
      const lean = [(0.25 * c[0]) / way, 0, (0.25 * c[2]) / way]
      for (let t = 0; t <= tiers; t++) {
        const u = t / tiers, wide = r * (0.72 + 1.1 * u - 1.62 * u * u) * (0.9 + 0.2 * rnd())
        const around = t === tiers ? 1 : Math.max(3, Math.round((6.28 * wide) / 0.2))
        for (let i = 0; i < around; i++) {
          const a = spin + t + (6.28 * i) / around + 0.35 * (rnd() - 0.5)
          const [x, z] = [Math.cos(a), Math.sin(a)]
          if (rnd() < 0.05 || (t < tiers && way > 1 && (x * c[0] + z * c[2]) / way < -0.45)) continue
          const far = t === tiers ? 0.05 : wide * (0.8 + 0.3 * rnd())
          const to = [c[0] + lean[0] * u + far * x, c[1] + high * (u - 0.45) + 0.26 * (rnd() - 0.5) - 0.42 * far, c[2] + lean[2] * u + far * z]
          if (inside(to, b, 0.15) || to[1] < base - 0.3 || to[1] > crest + 0.1) continue
          const end = reach(until > first ? nearest(to, first, until) : heart, to, 0.0065, 0.004, 2, 0.08)
          live[end].tip = 1
        }
      }
      return
    }
    const many = Math.round((4 * Math.PI * r * r) / 0.29 ** 2)
    for (let i = 0; i < many; i++) {
      const y = 1 - (2 * i + 1) / many, s = Math.sqrt(1 - y * y), a = i * 2.39996 + 2 * b + 0.4 * (rnd() - 0.5)
      const d = [s * Math.cos(a), y, s * Math.sin(a)]
      // Uneven like any crown: some shoots have run on, a few are missing.
      const long = r * (0.88 + 0.16 * rnd() + (rnd() < 0.13 ? 0.45 * rnd() : 0))
      const to = add(c, [d[0], d[1] * (d[1] > 0 ? 0.95 : 0.8), d[2]], long)
      if (rnd() < 0.06 || inside(to, b, 0.12) || to[1] < base - 0.3) continue
      // Nothing grows on the side towards the trunk.
      const way = Math.hypot(c[0], c[2])
      if (way > 1 && (d[0] * c[0] + d[2] * c[2]) / way < -0.55 && to[1] < top - 2) continue
      const end = reach(until > first ? nearest(to, first, until) : heart, to, 0.0065, 0.004, 2, d[1] < 0.2 ? 0.1 : 0)
      live[end].tip = 1
    }
  })
  // A limb that leads to no head would stick out bare.
  const leads = live.map((n) => n.tip === 1)
  for (let i = live.length - 1; i > 0; i--) if (leads[i]) leads[live[i].parent] = true
  // No bough is thicker than the limb it grows from.
  for (let i = live.length - 1; i > 0; i--) if (leads[i]) live[live[i].parent].r = Math.max(live[live[i].parent].r, live[i].r)
  const place = new Map([[-1, -1]]), all = [...live]
  live.length = 0
  all.forEach((n, i) => {
    if (i > 9 && !leads[i]) return
    place.set(i, live.length)
    live.push({ ...n, parent: place.get(n.parent) })
  })
}

export function grow(form) {
  cell = form.cell ?? 0.3
  const { live, rnd, leaves = [] } = form.habit ? shaped(form) : growWood(form)
  const forked = form.habit === 'forked' || form.habit === 'traced'
  const chestnut = !form.sprays && (forked || (!form.airy && !form.loose && !form.habit))
  if (form.hang) hang(live, rnd, form.tiers, form.thick)
  if (form.sprays) sprays(live, rnd, form.sprays, form.traced?.seen)
  if (form.sprays && form.traced?.seen.strings) strings(live, rnd, form.traced.seen)
  if (form.heads) heads(live, rnd, form.heads)
  if (form.wall) shear(live, rnd, form.wall)
  const kids = live.map(() => 0)
  live.forEach((n) => n.parent >= 0 && kids[n.parent]++)
  live.forEach((n, i) => {
    if (i < 10 || (form.habit && !forked)) return
    const last = 20 - n.born
    if (form.sprays) {
      if (!n.spray) return
      // One leaf after another, left and right, and one at the end.
      const axis = unit(add(n.at, live[n.parent].at, -1))
      for (const hand of n.tip ? [0, 1, -1] : [i % 2 ? 1 : -1]) {
        const blade = unit(add(add(axis, n.spray, 0.8 * hand), [0, -0.12 - 0.4 * rnd(), 0]))
        let up = unit([0.7 * (rnd() - 0.5), 1, 0.7 * (rnd() - 0.5)])
        up = unit(add(up, blade, -dot(up, blade)))
        leaves.push({ from: i, p: add(n.at, blade, 0.01), blade, up, span: form.sprays.leaf ? form.sprays.leaf + 0.06 * rnd() : 0.15 + 0.1 * rnd(), tone: 0.5 + 0.35 * (rnd() - 0.5) + 0.15 * Math.sin(i * 0.05) })
      }
      return
    }
    // A chestnut shoot ends in a rosette of four or five pairs at right
    // angles. The lowest pair has the longest stalks and the largest leaves, so
    // each tier reaches out from under the one above it like a parasol. The
    // joints of the last summers still carry a leaf or two.
    const count = n.shoot > (form.thick ?? 0.24) ? 0 : n.shoot ? (n.tip ? 3 + 2 * Math.floor(rnd() * 2.6) : rnd() < 0.07 ? 1 : 0) : form.hang || form.heads ? 0 : chestnut ? (n.tip ? 8 + 2 * Math.floor(rnd() * 2) : last < 6 && n.r < 0.02 ? 2 : 0) : n.tip ? (form.airy ? 11 : 7) : last < (form.airy ? 12 : 9) && n.r < 0.02 ? (form.airy ? 7 : 4) : 0
    if (!count) return
    const from = live[n.parent].at
    const axis = unit(add(n.at, from, -1))
    const flat = unit(cross(axis, Math.abs(axis[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]))
    const spin = rnd() * 6.28
    for (let j = 0; j < count; j++) {
      const around = spin + (j % 2) * Math.PI + Math.floor(j / 2) * 1.57 + (rnd() - 0.5) * 0.5
      let out = turn(flat, axis, around)
      // Stalks turn until the blade finds the sky, so the leaves of a shoot
      // settle in one loose layer.
      out = unit([out[0] + axis[0] * 0.55, out[1] * 0.45 + axis[1] * 0.3 - 0.05, out[2] + axis[2] * 0.55])
      const tier = Math.floor(j / 2) / Math.max(3, count / 2 - 1)
      const stalk = chestnut ? (n.tip ? 0.05 + 0.23 * tier : 0.14) + 0.06 * rnd() : 0.07 + 0.15 * rnd() + 0.018 * Math.floor(j / 2)
      const size = n.shoot ? 0.19 + 0.14 * tier + 0.09 * rnd() : chestnut ? (n.tip ? 0.17 + 0.1 * tier : 0.2) + 0.07 * rnd() : (form.airy ? 0.21 : 0.17) + 0.095 * rnd()
      const span = size * (form.fine ?? 1)
      const node = add(n.at, axis, -0.035 * Math.floor(j / 2))
      let p = add(node, out, stalk)
      // Chestnut leaves hang, the outer tiers most, so a crown shows its lit
      // upper faces to someone in the street. Those of a tuft lie nearly level.
      const blade = unit([out[0], out[1] - (form.level ?? 1) * (n.shoot ? (form.heads?.candles ? 0.04 + 0.2 * tier + 0.16 * rnd() : 0.26 + 0.6 * tier + 0.7 * rnd()) : chestnut ? 0.25 + 0.55 * tier + 0.5 * rnd() : 0.18 + 0.4 * rnd()), out[2]])
      // The hands of one shoot lie over each other like tiles and face out, so whole
      // boughs catch the light together (A45538).
      const tuft = form.heads?.candles
      const loose = n.shoot ? (tuft ? 0.6 : 0.8) : 0.75, open = n.shoot ? (tuft ? 0.32 : 0.5) : 0.3
      let up = unit([loose * (rnd() - 0.5) + out[0] * open, 1, loose * (rnd() - 0.5) + out[2] * open])
      up = unit(add(up, blade, -dot(up, blade)))
      // The stalk drawn in treeCrown.ts then ends on the twig.
      if (chestnut) p = add(add(node, blade, 0.88 * span), up, 0.366 * span)
      leaves.push({ p, blade, up, span, tone: 0.5 + 0.35 * (rnd() - 0.5) + 0.3 * Math.sin(i * 1.7) * (n.tip ? 1 : 0.5) })
    }
  })
  if (chestnut && !form.wall && !form.hang && !form.heads && !forked) {
    // Sprays part from each other. Air stands between the tiers of a bough and
    // the next, which shows as holes and dark bands from across the street.
    const [a, b, c] = [rnd() * 9, rnd() * 9, rnd() * 9]
    const air = ([x, y, z]) => Math.sin(1.9 * x + 1.1 * Math.sin(1.3 * z + a) + a) + Math.sin(3.1 * y + 1.2 * Math.sin(1.1 * x + b) + 0.8 * Math.sin(1.2 * z + c)) + Math.sin(1.9 * z + 1.1 * Math.sin(1.4 * x + c) + b)
    const kept = leaves.filter((l) => air(l.p) + 0.5 * (rnd() - 0.5) > -0.95)
    leaves.length = 0
    leaves.push(...kept)
  }
  if (form.airy || form.sprays || form.wall) {
    // People walk under it, so its lowest sprays are cut (A46137S).
    const kept = leaves.filter((l) => l.p[1] > 2.45 && (!form.traced || clearOf(form.traced.seen, l.p, 0.05)))
    leaves.length = 0
    leaves.push(...kept)
  }
  if (form.traced?.seen.cover) carve(live, leaves, rnd, form.traced.seen)
  if (form.traced?.seen.tufts) {
    // Bunches of level leaves end raggedly: single hands stand out of them against the sky (A46192S).
    const { seen } = form.traced
    const about = () => (form.level ? { ...seen, tufts: seen.tufts.map(([x, y, r]) => [x, y, r * (0.8 + 0.55 * rnd())]) } : seen)
    const kept = leaves.filter((l) => clearOf(about(), l.p, 0))
    leaves.length = 0
    leaves.push(...kept)
  }
  if (chestnut && !form.sprays && (form.traced || forked)) {
    // Many shoots can end in one spot. The first find room there; more would hang as a black ball,
    // up to 460 leaves in a cube of 30 cm (A46192S).
    const held = new Map()
    const kept = leaves.filter(({ p }) => {
      const k = p.map((v) => Math.floor(v / 0.3)).join()
      held.set(k, (held.get(k) ?? 0) + 1)
      return held.get(k) <= 11
    })
    leaves.length = 0
    leaves.push(...kept)
  }
  if (form.wall) {
    // The shears leave a flat face that has grown out a little since.
    const { along, half } = form.wall
    for (const l of leaves) {
      const out = 0.12 * Math.sin(1.9 * l.p[0] + 1.3 * l.p[1]) + 0.3 * rnd() ** 3
      for (const [k, most] of [[0, along + 0.35], [2, half + 0.15]])
        if (Math.abs(l.p[k]) > most + out) l.p[k] = Math.sign(l.p[k]) * (most + out - 0.25 * rnd())
      l.p[1] = Math.min(l.p[1], height - 0.35 + out)
    }
  }
  // Leaf area per cubic metre, for the light that reaches each blade.
  const density = new Float32Array(nx * nx * ny)
  let total = 0
  const measure = () => {
    density.fill(0)
    total = 0
    for (const l of leaves) {
      l.area = (form.airy || (form.habit && !forked && form.habit !== 'poplar') ? 0.16 : form.loose || form.habit === 'poplar' ? 0.33 : 0.44) * l.span ** 2
      total += l.area
      const k = slot(...l.p)
      if (k >= 0) density[k] += l.area / cell ** 3
    }
  }
  measure()
  const through = (p, d, skip = 0.12, alone = false) => {
    let depth = 0
    for (let t = skip; t < 9; t += 0.2) {
      const q = add(p, d, t)
      const k = slot(...q)
      if (k >= 0) depth += density[k] * 0.2
      // The neighbours in the row, as a loose hedge around the crown.
      const r = Math.hypot(q[0], q[2])
      if (!alone && !form.airy && !form.habit && r > 5 && r < 9 && q[1] > 3 && q[1] < 10.5) depth += 0.09
    }
    return depth
  }
  const domeRays = []
  for (let i = 0; i < 36; i++) {
    const y = Math.sqrt((i + 0.5) / 36), s = Math.sqrt(1 - y * y), a = i * 2.39996
    domeRays.push([s * Math.cos(a), y, s * Math.sin(a)])
  }
  // Within a metre the leaves themselves cast the shade, one by one. A leaf is
  // a disc of its area, listed in every cell it reaches into. This gives each
  // cluster its bright top leaves and the dark hollow under them.
  let discs, cells
  const wide = 0.3, span3 = 80
  const cellOf = (x, y, z) => (Math.floor(y / wide) * span3 + Math.floor(z / wide) + span3 / 2) * span3 + Math.floor(x / wide) + span3 / 2
  const settle = () => {
    cells = new Map()
    discs = new Float64Array(7 * leaves.length)
    leaves.forEach((l, i) => {
      const c = add(l.p, l.blade, 0.42 * l.span), r = Math.sqrt(l.area / Math.PI)
      discs.set([...c, ...l.up, r * r], 7 * i)
      const from = c.map((v) => Math.floor((v - r) / wide)), to = c.map((v) => Math.floor((v + r) / wide))
      for (let y = from[1]; y <= to[1]; y++)
        for (let z = from[2]; z <= to[2]; z++)
          for (let x = from[0]; x <= to[0]; x++) {
            const k = (y * span3 + z + span3 / 2) * span3 + x + span3 / 2
            if (cells.has(k)) cells.get(k).push(i)
            else cells.set(k, [i])
          }
    })
  }
  const reach = 1
  const passes = (l, d) => {
    const [ox, oy, oz] = add(l.p, l.blade, 0.42 * l.span)
    let hits = 0, seen = -1
    const met = []
    for (let t = 0.05; t < reach; t += 0.1) {
      const k = cellOf(ox + d[0] * t, oy + d[1] * t, oz + d[2] * t)
      if (k === seen) continue
      seen = k
      for (const i of cells.get(k) ?? []) {
        const o = 7 * i
        const a = d[0] * discs[o + 3] + d[1] * discs[o + 4] + d[2] * discs[o + 5]
        const x = discs[o] - ox, y = discs[o + 1] - oy, z = discs[o + 2] - oz
        const s = (x * discs[o + 3] + y * discs[o + 4] + z * discs[o + 5]) / (Math.abs(a) < 0.02 ? 0.02 : a)
        if (s < 0.015 || s > reach) continue
        const u = d[0] * s - x, v = d[1] * s - y, w = d[2] * s - z
        if (u * u + v * v + w * w > discs[o + 6] || leaves[i] === l || met.includes(i)) continue
        met.push(i)
        if (++hits > 3) return 0
      }
    }
    // A leaf lets about a seventh of the light through.
    return 0.14 ** hits
  }
  const sky = (p) => domeRays.reduce((s, d) => s + Math.exp(-0.62 * through(p, d)), 0) / domeRays.length
  // A leaf that cannot pay for itself falls early, so the inside is bare.
  // One sees through a honey locust everywhere (A46137S).
  const wanted = form.wall
    ? 32000
    : form.sprays
      ? form.traced
        ? 32000
        : 27000
      : form.airy
        ? 18000
        : form.hang || form.heads || form.traced
          ? 23000
          : 24000
  console.log(leaves.length, 'grown', live.length, 'joints')
  for (const l of leaves) l.worth = Math.min(0.22, sky(l.p)) + 0.2 * rnd()
  // The boughs in the plate keep more of their inner leaves than the rest of the crown.
  if (form.sprays && form.traced) {
    const { eye, right, ahead } = form.traced.seen
    for (const l of leaves) {
      const d = add(l.p, eye, -1), z = dot(d, ahead)
      if (z > 0.5 && Math.abs(dot(d, right) / z) < 0.45 && l.p[1] < 7) l.worth += form.traced.seen.cover ? 0.5 : 0.17
    }
  }
  leaves.sort((a, b) => b.worth - a.worth)
  leaves.length = Math.min(leaves.length, wanted)
  measure()
  settle()
  const aims = [[0, 0, 0], [0.08, 0.02, 0], [-0.05, 0.03, 0.06], [0.01, -0.04, -0.08], [-0.06, -0.02, -0.03]]
  for (const l of leaves) {
    l.light = domeRays.reduce((s, d) => s + passes(l, d) * Math.exp(-0.62 * through(l.p, d, reach)), 0) / domeRays.length
    l.sun = [0, 1, 2, 3].map((q) => {
      const a = (q * Math.PI) / 2, c = Math.cos(elevation)
      const d = [c * Math.cos(a), Math.sin(elevation), c * Math.sin(a)]
      // Four baked bearings serve every hour, so each is a small cone.
      const near = aims.reduce((s, o) => s + passes(l, unit(add(d, o))), 0) / aims.length
      // The map of the sun holds the neighbours.
      return near * Math.exp(-0.62 * through(l.p, d, reach, true))
    })
  }
  // Morton order read in bit-reversed steps: every prefix covers the crown.
  const code = ({ p }) => {
    let c = 0
    const wide = (14 * cell) / 0.3
    const v = [p[0] + wide / 2, p[1], p[2] + wide / 2].map((x) => Math.min(63, Math.max(0, Math.floor((x / wide) * 64))))
    for (let b = 5; b >= 0; b--) for (const x of v) c = c * 2 + ((x >> b) & 1)
    return c
  }
  leaves.sort((a, b) => code(a) - code(b))
  const n = leaves.length
  // Leaves that nobody sees from outside are drawn only up close.
  const views = []
  for (let i = 0; i < 20; i++) {
    const y = 1 - (2 * i + 1) / 20, s = Math.sqrt(1 - y * y), a = i * 2.39996
    views.push([s * Math.cos(a), y, s * Math.sin(a)])
  }
  const seen = leaves.map((l) => views.reduce((m, d) => Math.max(m, Math.exp(-0.62 * through(l.p, d))), 0))
  const order = [...seen].sort((a, b) => a - b)
  const hidden = (v) => 1 - order.findIndex((o) => o >= v) / n
  const spread = leaves.map((l, i) => ({ l, k: ((i * 0.6180339887498949) % 1) + 0.8 * Math.max(0, hidden(seen[i]) - 0.45) })).sort((a, b) => a.k - b.k).map(({ l }) => l)
  const radii = leaves.map((l) => Math.hypot(l.p[0], l.p[2])).sort((a, b) => a - b)
  const ys = leaves.map((l) => l.p[1]).sort((a, b) => a - b)
  const fit = crest / (form.tall ?? ys[n - 1])
  const stats = { leaves: n, wood: live.length, area: total, r98: fit * radii[Math.floor(n * 0.98)], base: fit * ys[Math.floor(n * 0.01)], top: crest }
  // Seat the foot below uneven ground.
  live[0].at[1] = -0.15
  const wood = new Float32Array(6 * live.length)
  // No twig is thicker than the bough it leaves.
  if (form.traced?.seen.cover || form.heads?.candles) for (const w of live) if (w.parent >= 0) w.r = Math.min(w.r, live[w.parent].r)
  live.forEach((w, i) => wood.set([...w.at.map((v) => v * fit), w.r * fit, Math.min(1, 0.25 + 1.2 * sky(add(w.at, [0, w.r, 0]))), w.parent], 6 * i))
  for (const l of leaves) {
    l.p = l.p.map((v) => v * fit)
    l.span *= fit
  }
  return { wood, leaves: spread, stats }
}

export function pack(trees) {
  const parts = [new Uint32Array([trees.length])]
  for (const { wood, leaves, stats } of trees) {
    parts.push(new Uint32Array([wood.length / 6, leaves.length]), new Float32Array([stats.r98, stats.base, stats.top]), wood)
    const bytes = new DataView(new ArrayBuffer(20 * leaves.length))
    leaves.forEach((l, i) => {
      const o = 20 * i
      l.p.forEach((v, k) => bytes.setInt16(o + 2 * k, Math.round(v * 2000), true))
      bytes.setUint16(o + 6, Math.round(l.span * 10000), true)
      l.blade.forEach((v, k) => bytes.setInt8(o + 8 + k, Math.round(v * 127)))
      bytes.setUint8(o + 11, Math.round(255 * l.light))
      l.up.forEach((v, k) => bytes.setInt8(o + 12 + k, Math.round(v * 127)))
      bytes.setUint8(o + 15, Math.round(255 * Math.max(0, Math.min(1, l.tone))))
      l.sun.forEach((v, k) => bytes.setUint8(o + 16 + k, Math.round(255 * v)))
    })
    parts.push(bytes)
  }
  return Buffer.concat(parts.map((p) => Buffer.from(p.buffer, p.byteOffset, p.byteLength)))
}

if (!isMainThread && Number.isInteger(workerData)) parentPort.postMessage(grow(forms[workerData]))
else if (isMainThread && process.argv[1] === new URL(import.meta.url).pathname) {
  const only = process.argv.find((a) => a.startsWith('--only='))
  if (only) {
    // Try one form without waiting for the others. It writes nothing.
    console.log(JSON.stringify(grow(forms[only.slice(7)]).stats))
    process.exit()
  }
  // Each form grows on a core of its own.
  const queue = forms.map((_, i) => i)
  const trees = []
  const hand = async () => {
    for (let i = queue.shift(); i !== undefined; i = queue.shift())
      trees[i] = await new Promise((done, fail) => new Worker(new URL(import.meta.url), { workerData: i }).once('message', done).once('error', fail))
  }
  await Promise.all(Array.from({ length: Math.min(availableParallelism(), forms.length) }, hand))
  const raw = pack(trees)
  const file = new URL('../../src/plants/trees.bin', import.meta.url)
  for (const { stats } of trees) console.log(JSON.stringify(stats))
  if (process.argv.includes('--check')) {
    if (!gunzipSync(readFileSync(file)).equals(raw)) throw Error('Regrow the trees with node tools/plants/grow.mjs')
  } else {
    writeFileSync(file, gzipSync(raw, { level: 9 }))
    console.log(readFileSync(file).length, 'bytes')
  }
}
