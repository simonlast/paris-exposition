import { Vector3 } from 'three'
import { Form, letters, type XYZ } from '../cours/form.ts'
import { chair } from './autricheGarden.ts'
import { shrub } from './shrub.ts'
import { flowers, rosette, type P } from './turquieTiles.ts'
import { band, block, boxes, corners, deep, dome, eave, gate, long, mast, panels, piers, plinth, porch, spring, tent, tents, wall } from './turquiePlan.ts'

// The Turkish pavilion by Maurice Fildier, with tiles after Alexandre Raymond: white walls with
// sunk panels, a front of three pointed arches in a field of tiles, saw-toothed parapets and a
// cream dome on eight sides. The front to the garden and the dome follow a postcard by A. Noyer.
// The other fronts are only on the plan, so they use the same piers, panels and arch, without
// tiles.
const lime = 0xf1ece0
const shade = 0xe6dfd0
const timber = 0x7d5f42
// The colour plate A45418 shows the dome cream, not grey.
const cream = 0xddcdb2
const ochre = 0x927453

export function turquie() {
  const f = new Form(78)
  // Each front in its own frame: x from its left end as seen from outside, z towards the viewer.
  f.at(long, 0, deep, -90, () => gardenFront(f))
  const middle = (porch.a + porch.b) / 2
  f.at(long, 0, 0, 180, () => longFront(f, (x) => long - x, middle))
  f.at(0, 0, deep, 0, () => longFront(f, (x) => x, middle))
  f.at(0, 0, 0, 90, () => backFront(f))
  roofs(f)
  drum(f)
  inside(f)
  garden(f)
  return f
}

// One side of a pointed arch, from its foot to the point. Both arcs leave the uprights smoothly.
const pointed = (half: number, rise: number, n = 14): P[] => {
  const c = (rise * rise - half * half) / (2 * half)
  const end = Math.acos(c / (half + c))
  return Array.from({ length: n + 1 }, (_, i): P => {
    const a = (i / n) * end
    return [(half + c) * Math.cos(a) - c, (half + c) * Math.sin(a)]
  })
}
function arch(x: number, half: number, foot: number, from: number, rise: number): P[] {
  const side = pointed(half, rise)
  return [
    [x + half, foot],
    ...side.map(([a, b]): P => [x + a, from + b]),
    ...side.slice(0, -1).reverse().map(([a, b]): P => [x - a, from + b]),
    [x - half, foot],
  ]
}
const rect = (l: number, r: number, b: number, t: number): P[] => [[l, b], [r, b], [r, t], [l, t]]

interface Opening { x: number; half: number; rise: number; foot: number; door?: boolean; outer?: number }
// A wall in two skins, so that panels and arches are sunk into it.
function skins(f: Form, w: number, top: number, sunk: P[][], openings: Opening[], base = 0) {
  const holes = openings.map((o) => arch(o.x, o.half, o.foot, spring, o.rise))
  f.use('plaster', lime)
  f.slab(rect(0, w, base, top), -0.07, 0.07, [...sunk, ...holes])
  f.use('plaster', shade)
  f.slab(rect(0, w, base, top), -wall, wall - 0.07, holes)
}
// The white border of an arch, raised from the wall, with its band to both sides.
function border(f: Form, { x, half, rise, outer = 0.94 }: Opening) {
  f.use('plaster', 0xf5f1e6)
  const out = arch(x, outer, band.y + band.h, spring, rise + 0.28)
  f.slab([...out, ...arch(x, half, band.y + band.h, spring, rise).reverse()], 0, 0.045)
}
const pier = (f: Form, a: number, b: number, top: number, base = 0) => {
  f.use('plaster', lime)
  f.box((a + b) / 2, base, 0.025, b - a, top - base, 0.05, 0.008)
}
const bandOf = (f: Form, a: number, b: number) => {
  f.use('plaster', lime)
  f.box((a + b) / 2, band.y, 0.02, b - a, band.h, 0.07, 0.008)
}

function gardenFront(f: Form) {
  const w = deep
  const m = (a: number, b: number, fn: (a: number, b: number) => void) => (fn(a, b), fn(w - b, w - a))
  const side = 0.645
  const niches: Opening[] = [3.72, w - 3.72].map((x) => ({ x, half: side, rise: 1.15, foot: 1.1 }))
  const door: Opening = { x: w / 2, half: 0.63, rise: 1.15, foot: 0, door: true }
  const sunk: P[][] = []
  m(0.57, 1.45, (a, b) => sunk.push(rect(a, b, 0.05, band.y), rect(a, b, band.y + band.h, 5.3)))
  const field = [2.2, w - 2.2, 2.92, 4.93]
  skins(f, w, eave, sunk, [...niches, door])
  // Tiles in a sunk frame between the band and a plain frieze.
  f.use('glaze', 0xc3c4b2)
  const notches = [niches[0], door, niches[1]].flatMap((o) => arch(o.x, 0.8, field[2], spring, o.rise + 0.15).reverse())
  f.slab([[field[0], field[2]], ...notches, [field[1], field[2]], [field[1], field[3]], [field[0], field[3]]], 0.001, 0.006)
  const pitch = (field[1] - field[0]) / 27
  const rows = Math.round((field[3] - field[2]) / pitch)
  const high = (field[3] - field[2]) / rows
  const under = (o: Opening, x: number, y: number) => {
    const half = o.half + 0.17
    const rise = o.rise + 0.17
    const c = (rise * rise - half * half) / (2 * half)
    const d = Math.abs(x - o.x)
    return y < spring ? d < half : (d + c) ** 2 + (y - spring) ** 2 < (half + c) ** 2
  }
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < 27; i++) {
      const [x, y] = [field[0] + (i + 0.5) * pitch, field[2] + (j + 0.5) * high]
      if ([...niches, door].some((o) => under(o, x, y))) continue
      rosette(f, x, y, 0.008, pitch, high)
    }
  f.use('plaster', lime)
  f.box(w / 2, field[3], 0.02, field[1] - field[0] + 0.1, 0.62, 0.05, 0.006)
  for (const x of [field[0] - 0.045, field[1] + 0.045]) f.box(x, field[2], 0.02, 0.09, field[3] - field[2], 0.05, 0.006)
  // The white bed on which the arches stand.
  const edges = [2.06, 3.72 - side, 3.72 + side, w / 2 - 0.63, w / 2 + 0.63, w - 3.72 - side, w - 3.72 + side, w - 2.06]
  for (let i = 0; i < edges.length; i += 2) {
    bandOf(f, edges[i], edges[i + 1])
    f.box((edges[i] + edges[i + 1]) / 2, band.y + band.h, 0.01, edges[i + 1] - edges[i], field[2] - band.y - band.h, 0.05)
    // The plinth line below.
    if (i < edges.length) f.box((edges[i] + edges[i + 1]) / 2, plinth, 0.015, edges[i + 1] - edges[i], 0.07, 0.05, 0.006)
  }
  for (const o of niches) f.box(o.x, plinth, 0.015, 2 * side, 0.07, 0.05, 0.006)
  for (const o of [...niches, door]) border(f, o)
  m(0, 0.57, (a, b) => pier(f, a, b, eave))
  m(1.45, 2.06, (a, b) => pier(f, a, b, eave))
  m(0.57, 1.45, (a, b) => bandOf(f, a, b))
  // The upper panels are darker on the postcard. Their colour is a guess.
  f.use('plaster', 0xaea08a)
  m(0.57, 1.45, (a, b) => f.box((a + b) / 2, band.y + band.h, -0.066, b - a, 5.3 - band.y - band.h, 0.012))
  for (const o of niches) {
    f.use('glaze', 0xf4f1e8)
    f.slab(arch(o.x, o.half + 0.02, o.foot, spring, o.rise + 0.02), -0.27, 0.02)
    f.at(o.x, 0, -0.247, 0, () => flowers(f))
    // Stones of two colours, set like teeth round the edge of the panel.
    const line = pointed(o.half, o.rise, 13)
    const run: P[] = [[o.half, 2.42], [o.half, 2.68], ...line]
    for (const e of [-1, 1])
      for (let i = 0; i + 1 < run.length; i++) {
        const [p, q] = [run[i], run[i + 1]]
        const reach = i % 2 ? 0.115 : 0.075
        const inward = (a: P): P => {
          const c = [0, Math.min(a[1], 0.35)]
          const d = Math.hypot(a[0] - c[0], a[1] - c[1]) || 1
          return i < 2 ? [a[0] - reach, a[1]] : [a[0] - (reach * (a[0] - c[0])) / d, a[1] - (reach * (a[1] - c[1])) / d]
        }
        const y = (a: P, k: number) => (k < 2 ? a[1] : a[1] + spring)
        const [P0, Q0] = [inward(p), inward(q)]
        const k1 = i + 1
        const at = (a: P, k: number, z: number): XYZ => [o.x + e * a[0], y(a, k), z]
        f.use('stone', i % 2 ? ochre : 0xf1ece0)
        const face: XYZ[] = [at(p, i, -0.2), at(q, k1, -0.2), at(Q0, k1, -0.2), at(P0, i, -0.2)]
        const back: XYZ[] = [at(P0, i, -0.2), at(Q0, k1, -0.2), at(Q0, k1, -0.25), at(P0, i, -0.25)]
        if (e < 0) { face.reverse(); back.reverse() }
        f.quad(face[0], face[1], face[2], face[3])
        f.quad(back[0], back[1], back[2], back[3])
      }
  }
  doorway(f, door, true)
  // The card that says this door is the way out.
  f.at(5.4, 1.9, 0.01, 0, () => {
    f.use('plaster', 0xf7f4ea)
    f.box(0, -0.18, 0.012, 0.49, 0.36, 0.024, 0.002)
    f.use('plaster', 0x38342f)
    letters(f, 'S', -0.152, -0.1, 0.0255, 0.1, 0.2, 0.026, 0.003)
    letters(f, 'ORTIE', 0.045, -0.09, 0.0255, 0.295, 0.165, 0.02, 0.003)
  })
}

// The open door under its beam, and the light above with turned bars.
function doorway(f: Form, o: Opening, open: boolean) {
  f.use('wood', timber)
  f.box(o.x, band.y, -0.12, 2 * o.half, 0.2, 0.2, 0.012)
  f.use('glass', 0x353c3b)
  f.slab(arch(o.x, o.half + 0.02, band.y + 0.19, spring, o.rise + 0.02), -0.2, 0.01)
  f.use('wood', timber, 0.85)
  const n = Math.round(o.half / 0.16)
  for (let i = -n; i <= n; i++) {
    const x = (i * o.half) / (n + 0.5)
    const line = pointed(o.half, o.rise)
    const k = line.findIndex(([a]) => a < Math.abs(x))
    const top = spring + (k < 0 ? o.rise : line[k][1]) - 0.02
    f.tube([[o.x + x, band.y + 0.2, -0.14], [o.x + x, top, -0.14]], 0.014, 6)
  }
  f.tube([[o.x - o.half, spring + 0.1, -0.14], [o.x + o.half, spring + 0.1, -0.14]], 0.016, 6)
  for (const e of [-1, 1]) {
    f.use('wood', timber)
    f.box(o.x + e * (o.half - 0.03), 0.1, -0.12, 0.06, band.y - 0.1, 0.16, 0.006)
    // Leaves folded back into the hall, or shut.
    const leaf = () => {
      f.use('wood', timber, 1.1)
      f.box(o.half / 2, 0.12, 0, o.half - 0.03, band.y - 0.14, 0.045, 0.004)
      f.use('wood', timber, 0.9)
      for (const [y, h] of [[0.28, 0.62], [1.02, 0.62], [1.76, 0.7]]) for (const s of [-1, 1]) f.box(o.half / 2, y, s * 0.026, o.half - 0.22, h, 0.014, 0.006)
    }
    if (open) f.at(o.x + e * (o.half - 0.05), 0, -0.24, e < 0 ? -84 : -96, leaf)
    else f.at(e < 0 ? o.x - o.half : o.x + 0.01, 0, -0.16, 0, leaf)
  }
  f.use('stone', 0xcfc5b2)
  f.box(o.x, 0.005, -0.12, 2 * o.half, 0.1, 0.5, 0.012)
}

// The sides to the avenue and to the river, alike: a porch below the dome, then blind panels.
function longFront(f: Form, m: (x: number) => number, middle: number) {
  const span = (a: number, b: number): [number, number] => (m(a) < m(b) ? [m(a), m(b)] : [m(b), m(a)])
  const door: Opening = { x: m(middle), half: 0.8, rise: 1.35, foot: 0, outer: 1.12 }
  const sunk = panels.flatMap(([a, b]) => {
    const [l, r] = span(a, b)
    return [rect(l, r, 0.05, band.y), rect(l, r, band.y + band.h, 5.3)]
  })
  skins(f, long, eave, sunk, [door])
  border(f, door)
  const cuts = [0, middle - 0.8, middle + 0.8, long]
  for (let i = 0; i < 4; i += 2) {
    const [l, r] = span(cuts[i], cuts[i + 1])
    bandOf(f, l, r)
    if (i) continue
    f.box((l + r) / 2, plinth, 0.015, r - l, 0.07, 0.05, 0.006)
  }
  // Broad piers beside each panel.
  for (const [a, b] of [[0, 0.6], [porch.b + 0.35, porch.b + 0.95], [7.75, 8.35], [10.2, 10.8], [11.2, 11.8], [13.5, 14.1], [15, 15.6], [17.1, long]] as const) {
    const [l, r] = span(a, b)
    pier(f, l, r, eave)
  }
  doorway(f, door, true)
  // Two steps between low cheeks, as on the plan.
  f.use('stone', 0xd8cfbd)
  f.box(m(middle), 0, 0.36, 2.5, 0.05, 0.72, 0.012)
  f.box(m(middle), 0.03, 0.2, 2.1, 0.06, 0.4, 0.012)
  for (const e of [-1, 1]) f.box(m(middle) + e * 1.36, 0, porch.out / 2, 0.24, 0.5, porch.out, 0.015)
}

// The side to Denmark: a wide shut gate between piers.
function backFront(f: Form) {
  const w = deep
  const x = (gate.a + gate.b) / 2
  const o: Opening = { x, half: 1.25, rise: 1.7, foot: 0, outer: 1.62 }
  const sunk = [[1.3, 2.8], [9.5, 11.2]].flatMap(([a, b]) => [rect(a, b, 0.05, band.y), rect(a, b, band.y + band.h, 5.3)])
  skins(f, w, eave, sunk, [o])
  border(f, o)
  for (const [a, b] of [[0, x - 1.25], [x + 1.25, w]]) bandOf(f, a, b)
  for (const [a, b] of [[0, 0.6], [0.75, 1.3], [2.8, 3.4], [8.9, 9.5], [11.2, 11.7], [11.75, w]]) pier(f, a, b, eave)
  doorway(f, o, false)
}

// Eaves that slope out over boards on small brackets, with a white face.
function eaves(f: Form, l: number, r: number, n: number, s: number, y: number, out: number, sides = [0, 90, 180, -90]) {
  const [w, d] = [r - l, s - n]
  const run = (x: number, z: number, turn: number, span: number) => {
    if (!sides.includes(turn)) return
    f.at(x, y, z, turn, () => {
      f.use('plaster', 0xf3efe4)
      f.quad([-out, 0.12, out], [span + out, 0.12, out], [span, 0.36, 0], [0, 0.36, 0])
      f.quad([-out, 0, out], [span + out, 0, out], [span + out, 0.12, out], [-out, 0.12, out])
      f.use('wood', 0xb39c78)
      f.quad([0, 0, 0], [span, 0, 0], [span + out, 0, out], [-out, 0, out])
      const count = Math.round(span / 0.52)
      for (let i = 0; i <= count; i++) {
        f.use('wood', timber)
        const e = 0.04 + (i * (span - 0.08)) / count
        f.box(e, -0.13, out * 0.42, 0.075, 0.13, out * 0.84, 0.01)
      }
    })
  }
  run(l, s, 0, w)
  run(r, n, 180, w)
  run(l, n, 90, d)
  run(r, s, -90, d)
}

// Saw-toothed parapet: a tall point at each corner between two small ones, then wide points.
function parapet(f: Form, x: number, z: number, turn: number, span: number, y: number) {
  f.at(x, y, z, turn, () => {
    const corner: P[] = [[0, 0.55], [0.27, 0.74], [0.6, 0.55], [1.16, 1.12], [1.6, 0.54], [1.78, 0.72], [2.12, 0.48]]
    const gap = span - 4.24
    const n = Math.max(1, Math.round(gap / 2.5))
    const step = gap / n
    const line: P[] = [[span, 0], [0, 0], ...corner]
    for (let i = 0; i < n; i++) {
      const a = 2.12 + i * step
      line.push([a + 0.1 * step, 0.47], [a + 0.5 * step, 0.9], [a + 0.9 * step, 0.49])
      if (i + 1 < n) line.push([a + step, 0.72])
    }
    line.push(...corner.map(([a, b]): P => [span - a, b]).reverse())
    f.use('plaster', lime)
    f.slab(line, -0.2, 0.2, [], true)
  })
}
function crown(f: Form, l: number, r: number, n: number, s: number, y: number, sides = [0, 90, 180, -90]) {
  if (sides.includes(0)) parapet(f, l, s, 0, r - l, y)
  if (sides.includes(180)) parapet(f, r, n, 180, r - l, y)
  if (sides.includes(90)) parapet(f, l, n, 90, s - n, y)
  if (sides.includes(-90)) parapet(f, r, s, -90, s - n, y)
}

function roofs(f: Form) {
  const { r, top } = block
  f.use('zinc', 0xa3a59f)
  f.box((r + long) / 2, eave + 0.2, deep / 2, long - r, 0.1, deep - 0.1)
  f.box(r / 2, top + 0.15, deep / 2, r, 0.1, deep)
  // The upper wall of the block that carries the dome.
  f.use('plaster', lime)
  f.box(r / 2, eave - 0.05, deep - wall / 2, r, top - eave + 0.1, wall)
  f.box(r / 2, eave - 0.05, wall / 2, r, top - eave + 0.1, wall)
  for (const x of [wall / 2, r - wall / 2]) f.box(x, eave - 0.05, deep / 2, wall, top - eave + 0.1, deep)
  eaves(f, 0, long, 0, deep, eave, 0.62)
  crown(f, r, long, 0, deep, eave + 0.33, [0, 180, -90])
  eaves(f, 0, r, 0, deep, top, 0.4)
  crown(f, 0, r, 0, deep, top + 0.33)
}

// Eight sides, four wide and four narrow, under a cornice and the dome.
function drum(f: Form) {
  const { x, z, half, side, line, eave: lip, foot, top } = dome
  const slant = (half + side) / Math.SQRT2
  const short = (half - side) / Math.SQRT2
  const grow = Math.tan(Math.PI / 8)
  f.at(x, 0, z, 0, () => {
    for (let k = 0; k < 8; k++) {
      const wide = k % 2 === 0
      const [d, h] = wide ? [half, side] : [slant, short]
      f.at(0, 0, 0, k * 45, () => {
        const base = block.top
        const slots = wide ? [-2, -1, 0, 1, 2].map((i) => i * 0.515) : []
        const cut = slots.map((c): P[] => [[c - 0.165, base + 1.15], [c + 0.165, base + 1.15], [c + 0.165, 10.34], [c + 0.1, 10.48], [c, 10.6], [c - 0.1, 10.48], [c - 0.165, 10.34]])
        f.use('plaster', lime)
        f.slab(rect(-h, h, base, lip + 0.05), d - 0.24, 0.24, cut)
        f.use('glass', 0x474c49)
        for (const c of slots) f.box(c, base + 1.1, d - 0.2, 0.36, 1.55, 0.02)
        f.use('wood', timber, 0.8)
        for (const c of slots) f.box(c, base + 1.15, d - 0.17, 0.02, 1.4, 0.02)
        // A moulding that rises in a point over each window.
        const run: P[] = [[-h, line]]
        for (const c of slots) run.push([c - 0.257, line], [c, line + 0.3])
        if (wide) run.push([slots[4] + 0.257, line])
        run.push([h, line])
        for (let i = 0; i + 1 < run.length; i++) {
          const [p, q] = [run[i], run[i + 1]]
          f.use('plaster', 0xf6f2e8)
          f.bar([p[0], p[1] + 0.05, d + 0.02], [q[0], q[1] + 0.05, d + 0.02], 0.05, 0.08)
          f.use('stone', 0x8a6f52)
          f.bar([p[0], p[1], d + 0.008], [q[0], q[1], d + 0.008], 0.03, 0.05)
        }
        // Painted tiles below the cornice.
        const [low, high] = [line + 0.38, line + 0.84]
        f.use('glaze', 0xe9e4d5)
        f.box(0, low - 0.02, d + 0.004, 2 * h, high - low + 0.04, 0.012)
        const n = wide ? 8 : 5
        for (let i = 0; i < n; i++) {
          const c = -h + ((i + 0.5) * 2 * h) / n
          rosette(f, c, (low + high) / 2, d + 0.012, (2 * h) / n - 0.04, high - low, wide && i > 1 && i < 6)
        }
        // The cornice on its brackets.
        const out = 0.9
        const [a, b] = [h, h + out * grow]
        f.use('wood', 0xb39c78)
        f.quad([-a, lip - 0.06, d], [a, lip - 0.06, d], [b, lip, d + out], [-b, lip, d + out])
        const count = wide ? 9 : 6
        f.use('wood', timber)
        for (let i = 0; i <= count; i++) {
          const e = -a + 0.05 + (i * (2 * a - 0.1)) / count
          f.box(e, lip - 0.16, d + 0.36, 0.07, 0.13, 0.72, 0.01)
        }
        f.use('plaster', 0xf3efe4)
        f.quad([-b, lip, d + out], [b, lip, d + out], [b, lip + 0.16, d + out], [-b, lip + 0.16, d + out])
        const t = (2.95 / half) * (wide ? 1 : 1)
        const [da, ha] = [d * t, h * t]
        f.quad([-b, lip + 0.16, d + out], [b, lip + 0.16, d + out], [ha, foot, da], [-ha, foot, da])
        // Painted sheets with low seams, and rolls at the corners.
        const shape: P[] = [[1, foot], [0.99, 12.8], [0.955, 13.4], [0.885, 13.95], [0.775, 14.45], [0.62, 14.9], [0.43, 15.28], [0.22, 15.55], [0.03, top]]
        for (let i = 1; i < shape.length; i++) {
          const [[p, y0], [q, y1]] = [shape[i - 1], shape[i]]
          const sheets = 4
          for (let j = 0; j < sheets; j++) {
            const [u, v] = [-1 + (2 * j) / sheets, -1 + (2 * (j + 1)) / sheets]
            f.use('plaster', cream, f.vary(0.035))
            f.quad([u * ha * p, y0, da * p], [v * ha * p, y0, da * p], [v * ha * q, y1, da * q], [u * ha * q, y1, da * q])
            f.use('plaster', cream, 1.03)
            f.bar([u * ha * p, y0, da * p + 0.004], [u * ha * q, y1, da * q + 0.004], j ? 0.014 : 0.045, j ? 0.01 : 0.04)
          }
          if (i % 2) f.bar([-ha * p, y0, da * p + 0.002], [ha * p, y0, da * p + 0.002], 0.016, 0.012)
        }
      })
    }
    f.use('metal', 0x4b4535)
    f.lathe(0, 0, [[top - 0.05, 0.14], [top + 0.06, 0.12], [top + 0.1, 0.05], [top + 0.2, 0.045], [top + 0.27, 0.1], [top + 0.34, 0.11], [top + 0.41, 0.06], [top + 0.5, 0.03], [top + 0.55, 0.055], [top + 0.62, 0.03], [top + 0.86, 0.004]], 16)
  })
}

// A hall in three aisles behind an eight-sided room under the dome. No picture shows it, so it is
// plain.
function inside(f: Form) {
  f.use('stone', 0xb8ab95)
  f.box(long / 2, 0.02, deep / 2, long - 2 * wall + 0.2, 0.08, deep - 2 * wall + 0.2)
  for (let x = wall + 0.45; x < long - wall; x += 0.45) {
    f.use('stone', 0x8f836f)
    f.box(x, 0.1, deep / 2, 0.008, 0.001, deep - 2 * wall)
  }
  for (let z = wall + 0.45; z < deep - wall; z += 0.45) f.box(long / 2, 0.1, z, long - 2 * wall, 0.001, 0.008)
  f.use('plaster', shade)
  const [w, d] = [long - 2 * wall, deep - 2 * wall]
  // Walls seen from the rooms, cut at the doors.
  const inner = (x: number, z: number, turn: number, span: number, door?: P) =>
    f.at(x, 0, z, turn, () => f.slab(rect(0, span, 0.1, 5.3), -0.02, 0.02, door ? [rect(door[0], door[1], 0.1001, band.y)] : []))
  const middle = (porch.a + porch.b) / 2
  inner(wall, wall, 0, w, [middle - 0.8 - wall, middle + 0.8 - wall])
  inner(long - wall, deep - wall, 180, w, [long - wall - middle - 0.8, long - wall - middle + 0.8])
  f.at(wall, 0, deep - wall, -90, () => f.slab(rect(0, d, 0.1, 5.3), -0.02, 0.02))
  f.at(long - wall, 0, wall, 90, () => f.slab(rect(0, d, 0.1, 5.3), -0.02, 0.02, [rect(d / 2 - 0.63, d / 2 + 0.63, 0.1001, band.y)]))
  // Skirting of stone, open at the doors.
  f.use('stone', 0xa99a80)
  for (const z of [wall, deep - wall])
    for (const [a, b] of [[wall, middle - 0.8], [middle + 0.8, long - wall]]) f.box((a + b) / 2, 0.1, z, b - a, 0.22, 0.08, 0.008)
  f.box(wall, 0.1, deep / 2, 0.08, 0.22, d, 0.008)
  for (const [a, b] of [[wall, deep / 2 - 0.63], [deep / 2 + 0.63, deep - wall]]) f.box(long - wall, 0.1, (a + b) / 2, 0.08, 0.22, b - a, 0.008)
  // Ceiling round the opening of the dome.
  const [l, r, n, s] = [dome.x - 2.6, dome.x + 2.6, dome.z - 2.6, dome.z + 2.6]
  f.use('plaster', 0xefe9db)
  f.box((r + long) / 2, 5.3, deep / 2, long - r, 0.1, deep - 0.2)
  f.box(l / 2, 5.3, deep / 2, l, 0.1, deep - 0.2)
  f.box((l + r) / 2, 5.3, n / 2, r - l, 0.1, n)
  f.box((l + r) / 2, 5.3, (s + deep) / 2, r - l, 0.1, deep - s)
  f.lathe(dome.x, dome.z, [[13.4, 0], [13.2, 1.4], [12.4, 2.5], [11.2, 3], [5.3, 3.25]], 32)
  const post = (x: number, z: number, a: number, b: number, turn: number) =>
    f.at(x, 0, z, turn, () => {
      f.use('plaster', shade)
      f.box(0, 0.1, 0, a, 5.2, b, 0.015)
      f.use('stone', 0xa99a80)
      f.box(0, 0.1, 0, a + 0.05, 0.22, b + 0.05, 0.01)
      f.box(0, 4.1, 0, a + 0.08, 0.12, b + 0.08, 0.015)
    })
  for (const [x, z, a, b] of piers) post(x, z, a, b, 0)
  corners.forEach(([x, z], i) => post(x, z, 1.1, 0.34, i === 0 || i === 3 ? -45 : 45))
}

function garden(f: Form) {
  for (const [x, z] of boxes) {
    f.use('wood', 0x9a8767)
    for (const y of [0.04, 0.17, 0.3]) f.box(x, y, z, 0.62, 0.115, 1.8, 0.008)
    f.use('wood', 0x3d2f24)
    f.box(x, 0.4, z, 0.54, 0.015, 1.7)
    for (const [dz, h, r] of [[-0.55, 1.15, 0.44], [0.02, 1.4, 0.5], [0.58, 1.05, 0.42]])
      shrub(f, { x, z: z + dz, y: 0.4, rx: r * 0.85, rz: r, h, square: 2, crown: 0.8, foot: 0.6, leaf: 0.075, density: 420, colours: [0x2d4125, 0x3a5230, 0x4b663b, 0x5f7a49] })
  }
  chair(f, long + 0.35, 0, deep - 1.75, 80)
  // The mast, wound with a dark band.
  const [x, z] = mast
  const [r, high, turns] = [0.115, 18.2, 34]
  const parts = 24
  f.use('metal', 0x8d2f2a)
  for (let j = 0; j < turns * 2; j++)
    for (let i = 0; i < parts; i++) {
      const y = (e: number, k: number) => Math.min(high, Math.max(0, ((j + k + (e / parts) * 2 - 2) * high) / (turns * 2)))
      const p = (e: number, k: number): XYZ => {
        const h = y(e, k)
        const w = r * (1 - 0.35 * (h / high))
        const a = (-e / parts) * 2 * Math.PI
        return [x + w * Math.sin(a), h, z + w * Math.cos(a)]
      }
      f.paint(j % 2 ? 0xf2eee4 : 0x8d2f2a)
      f.quad(p(i + 1, 0), p(i, 0), p(i, 1), p(i + 1, 1))
    }
  f.use('metal', 0xc3a14d)
  f.lathe(x, z, [[high - 0.02, 0.08], [high + 0.06, 0.1], [high + 0.15, 0.06], [high + 0.3, 0]], 14)
  flag(f, x, high - 0.9, z)
  for (const [a, b] of tents) awning(f, a, b)
}

// The red flag with its white moon and star, hanging in folds beside the mast as on A45418.
function flag(f: Form, x: number, y: number, z: number) {
  const [fly, hoist] = [4.2, 2.8]
  const at = (s: number, t: number, lift = 0): XYZ => {
    const free = Math.min(1, s / 1.4)
    const fold = 0.15 * free * Math.sin((2 * Math.PI * (s - t * 0.8)) / 0.95 + 0.5 * Math.sin(s * 1.3))
    const point: XYZ = [x - 0.11 - s * 0.33, y - t - s * (0.93 - 0.05 * Math.sin(t * 2)), z + fold + 0.1 * s * 0.4]
    if (!lift) return point
    const n = normal(s, t)
    return [point[0] + n[0] * lift, point[1] + n[1] * lift, point[2] + n[2] * lift]
  }
  const normal = (s: number, t: number): XYZ => {
    const e = 0.01
    const [a, b, c, d] = [at(s + e, t), at(s - e, t), at(s, t + e), at(s, t - e)]
    const [p, q] = [a.map((v, i) => v - b[i]), c.map((v, i) => v - d[i])]
    const n = [q[1] * p[2] - q[2] * p[1], q[2] * p[0] - q[0] * p[2], q[0] * p[1] - q[1] * p[0]]
    const l = Math.hypot(n[0], n[1], n[2]) || 1
    return [n[0] / l, n[1] / l, n[2] / l]
  }
  const sheet = (colour: number, cells: [P, P, P][], lift: number) => {
    f.use('leaf', colour)
    for (const [a, b, c] of cells) f.tri(at(...a, lift), at(...b, lift), at(...c, lift), [a, b, c].map((p) => new Vector3(...normal(...p))))
  }
  const cells: [P, P, P][] = []
  const [n, m] = [48, 32]
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      const [a, b, c, d] = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([u, v]): P => [(u * fly) / n, (v * hoist) / m])
      cells.push([a, c, b], [a, d, c])
    }
  sheet(0xb3282a, cells, 0)
  const white: [P, P, P][] = []
  const [cx, cy, r] = [1.4, hoist / 2, hoist / 4]
  // Points of the outer and the inner round of the moon, from horn to horn.
  const [shift, q] = [hoist / 16, hoist / 5]
  const horn = Math.acos((r * r + shift * shift - q * q) / (2 * r * shift))
  const horn2 = Math.acos((r * r - shift * shift - q * q) / (2 * q * shift))
  const parts = 40
  const rim = (k: number, w: number): P => {
    const e = (2 * k) / parts - 1
    const [a, b] = [Math.PI - e * (Math.PI - horn), Math.PI - e * (Math.PI - horn2)]
    const [u, v] = [[cx + r * Math.cos(a), cy + r * Math.sin(a)], [cx + shift + q * Math.cos(b), cy + q * Math.sin(b)]]
    return [u[0] + (v[0] - u[0]) * w, u[1] + (v[1] - u[1]) * w]
  }
  for (let k = 0; k < parts; k++)
    for (let w = 0; w < 4; w++) {
      const [a, b, c, d] = [rim(k, w / 4), rim(k + 1, w / 4), rim(k + 1, (w + 1) / 4), rim(k, (w + 1) / 4)]
      white.push([a, b, c], [a, c, d])
    }
  const star: P[] = Array.from({ length: 10 }, (_, k): P => {
    const a = Math.PI + (k * Math.PI) / 5
    const l = (hoist / 8) * (k % 2 ? 0.382 : 1)
    return [cx + hoist / 3.05 + l * Math.cos(a), cy + l * Math.sin(a)]
  })
  const heart: P = [cx + hoist / 3.05, cy]
  star.forEach((a, k) => white.push([heart, a, star[(k + 1) % 10]]))
  for (const lift of [0.012, -0.012]) sheet(0xf1ece2, white, lift)
}

// A white tent on six pairs of posts that make a star on the plan. From the air it is a round
// white flower. The postcard shows its sagging edge.
function awning(f: Form, x: number, z: number) {
  f.at(x, 0, z, 6, () => {
    const lobes = 12
    const parts = 6
    const [out, rim, top] = [tent.r, 3.35, 4.9]
    const at = (e: number, t: number): XYZ => {
      const s = (((e * lobes) / (2 * Math.PI)) % 1 + 1) % 1
      const sag = Math.sin(Math.PI * s)
      const q = out * t * (1 - 0.05 * sag * t)
      return [q * Math.sin(e), rim + (top - rim) * (1 - t) ** 1.45 - 0.05 * sag * t, q * Math.cos(e)]
    }
    const n = lobes * parts
    for (let i = 0; i < n; i++) {
      const [a, b] = [(i * 2 * Math.PI) / n, ((i + 1) * 2 * Math.PI) / n]
      f.use('leaf', 0xf4f0e6)
      for (let k = 0; k < 8; k++) {
        const [t, u] = [Math.max(k, 0.002) / 8, (k + 1) / 8]
        const n = (e: number, k: number) => new Vector3(0.9 * Math.sin(e), 1.1 + 0.9 * k, 0.9 * Math.cos(e)).normalize()
        f.tri(at(a, u), at(b, u), at(b, t), [n(a, u), n(b, u), n(b, t)])
        f.tri(at(a, u), at(b, t), at(a, t), [n(a, u), n(b, t), n(a, t)])
      }
      const hang = (e: number, s: number): XYZ => {
        const p = at(e, 1)
        return [p[0] * 1.004, p[1] - 0.16 - 0.1 * Math.sin(Math.PI * s), p[2] * 1.004]
      }
      const s = (i % parts) / parts
      const [m, o] = [a, b].map((e) => new Vector3(Math.sin(e), 0.12, Math.cos(e)))
      f.tri(hang(a, s), hang(b, s + 1 / parts), at(b, 1), [m, o, o])
      f.tri(hang(a, s), at(b, 1), at(a, 1), [m, o, m])
    }
    f.use('wood', 0xd9d2c1)
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3
      const foot: XYZ = [tent.legs * Math.sin(a), 0, tent.legs * Math.cos(a)]
      f.tube([foot, [foot[0], 3.6, foot[2]]], 0.05, 9)
      f.tube([[foot[0], 2.6, foot[2]], [foot[0] * 1.6, 3.33, foot[2] * 1.6]], 0.028, 7)
      const under = (t: number): XYZ => {
        const p = at(a, t)
        return [p[0], p[1] - 0.045, p[2]]
      }
      f.tube([0.98, 0.8, 0.6, 0.4, 0.2, 0.03].map(under), 0.028, 7)
    }
    f.use('metal', 0xc3a14d)
    f.lathe(0, 0, [[top - 0.03, 0.05], [top + 0.02, 0.09], [top + 0.09, 0.1], [top + 0.16, 0.06], [top + 0.3, 0]], 14)
  })
}
