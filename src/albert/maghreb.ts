import { Matrix4, Vector3 as Vector } from 'three'
import { Form, letters, raised, type XYZ } from '../cours/form.ts'
import { block } from '../signs/block.ts'
import { painting, paper } from '../paintings.ts'
import { arcade, columns, crown, dome, doorway, lancets, maghreb, patio, porch, porchEnds } from './maghrebPlan.ts'

// Algeria, Tunisia and Morocco (A142 on plate XI). The river front follows
// A48005S, A48006S, A45694S, A45444S, A47100 and A47101S. No photograph is
// known of the other three sides: they are plain walls with the plan's openings.
type P2 = readonly [number, number]
const lime = 0xe9e5da
const blue = 0x7b929d
const both = [-1, 1]
const { south, north, west, east, thick } = maghreb

// Outline of an arched opening, foot left, over the top and down.
function arch(x: number, half: number, foot: number, spring: number, peak: number, point = 0, n = 18) {
  const line: number[][] = [[x + half, foot], [x + half, spring]]
  for (let i = 1; i < n; i++) {
    const a = (i / n) * Math.PI,
      s = Math.sin(a)
    // A pointed arch keeps its shoulders and draws up in the middle.
    line.push([x + half * Math.cos(a), spring + (peak - spring) * (point ? (1 - point) * s + point * (1 - Math.abs(Math.cos(a)) ** 1.6) : s)])
  }
  line.push([x - half, spring], [x - half, foot])
  return line
}
const rect = (x: number, w: number, y0: number, y1: number) => [[x - w / 2, y0], [x + w / 2, y0], [x + w / 2, y1], [x - w / 2, y1]]
const slotLine = (x: number, w: number, y0: number, y1: number) => [[x - w, y0], [x + w, y0], [x + w, y1 - 0.12], [x + 0.45 * w, y1 - 0.03], [x, y1 + 0.05], [x - 0.45 * w, y1 - 0.03], [x - w, y1 - 0.12]]

// Casement of dark wood with lozenges, standing back in the wall.
function casement(f: Form, x: number, y: number, w: number, h: number, z: number, leaves = 2, wood = 0x4a3022) {
  f.use('pane', 0x8f9ba6)
  f.quad([x - w / 2, y, z - 0.02], [x + w / 2, y, z - 0.02], [x + w / 2, y + h, z - 0.02], [x - w / 2, y + h, z - 0.02])
  f.use('plaster', 0x3d4148)
  f.quad([x - w / 2, y, z - 0.35], [x + w / 2, y, z - 0.35], [x + w / 2, y + h, z - 0.35], [x - w / 2, y + h, z - 0.35])
  const leaf = w / leaves
  for (let i = 0; i < leaves; i++) {
    const c = x - w / 2 + leaf * (i + 0.5),
      iw = leaf - 0.11
    f.use('wood', wood, f.vary(0.08))
    for (const e of both) f.box(c + e * (leaf / 2 - 0.03), y, z, 0.055, h, 0.05, 0.005)
    f.box(c, y, z, iw, 0.075, 0.048, 0.005)
    f.box(c, y + h - 0.06, z, iw, 0.06, 0.048, 0.005)
    // Lozenge bars run on through the whole leaf.
    const tall = h - 0.135,
      n = Math.max(2, Math.round(tall / (iw * 1.02))),
      step = tall / n
    f.use('wood', wood, 0.85)
    for (let k = 0; k <= 2 * n; k++) {
      for (const e of both) {
        const y0 = y + 0.075 + (k - 1) * (step / 1) * 0.5,
          a: P2 = [c - (e * iw) / 2, y0],
          b: P2 = [c + (e * iw) / 2, y0 + step]
        const low = y + 0.075,
          top = low + tall
        const cut = (p: P2, q: P2): P2 | undefined => {
          const t = p[1] < low ? (low - p[1]) / (q[1] - p[1]) : p[1] > top ? (top - p[1]) / (q[1] - p[1]) : 0
          return t > 1 || t < 0 ? undefined : [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]
        }
        const p = cut(a, b),
          q = cut(b, a)
        if (p && q && q[1] - p[1] > 0.02) f.bar([p[0], p[1], z + 0.004 * e], [q[0], q[1], z + 0.004 * e], 0.02, 0.016)
      }
    }
  }
}

const T = maghreb.tunisia,
  A = maghreb.algeria,
  M = maghreb.morocco
// Windows of Tunisia sit in a frame of tiles, [left, right] from its middle.
const tiled = { out: 5.7, w: 2.8, h: 2.01, y: 1.15, holes: [[-1.155, -0.15], [0.118, 1.137]], low: 0.265, high: 1.745 }
const plainPair = { out: 5.4, y: 1.5, h: 1.52, w: 0.72, gap: 0.3 }
const halls = [78.95, 97.37] // Algeria's own windows
const hallWindow = { w: 1.12, y: 1.52, h: 1.5 }
const inner = { step: 2.4, w: 1.78, top: 3.2 } // doors under the porch

function frontWall(f: Form) {
  const top: number[][] = []
  for (let u = east; u > west; u -= u < 81.2 && u > 79.5 ? 0.09 : u < 96.3 && u > 94.7 ? 0.09 : 0.8) top.push([u, crown(u)])
  const outline = [[west, -0.15], [east, -0.15], ...top, [west, crown(west)]]
  const holes: number[][][] = []
  holes.push(rect(T, 2 * doorway.half, 0.03, doorway.top + 0.04))
  for (const k of [-1, 0, 1]) {
    holes.push(arch(T + k * arcade.step, arcade.half, arcade.sill, arcade.spring, arcade.peak))
    holes.push(arch(M + k * lancets.step, lancets.half, lancets.sill, lancets.spring, lancets.peak, 0.55))
  }
  for (const e of both) {
    holes.push(slotLine(T + e * 5.75, 0.11, 5.27, 5.9), slotLine(M + e * 5.0, 0.1, 5.55, 6.35))
    for (const [a, b] of tiled.holes) holes.push([[a, tiled.low], [b, tiled.low], [b, tiled.high], [a, tiled.high]].map(([u, v]) => [T + e * tiled.out + u, tiled.y + v]))
    for (const s of both) holes.push(rect(M + e * plainPair.out + (s * (plainPair.w + plainPair.gap)) / 2, plainPair.w, plainPair.y, plainPair.y + plainPair.h))
  }
  for (const u of halls) holes.push(rect(u, hallWindow.w, hallWindow.y, hallWindow.y + hallWindow.h))
  for (const k of [-1, 0, 1]) holes.push(rect(A + k * inner.step, inner.w, 0.12, inner.top))
  holes.push(rect(M, 2.12, 0.03, 3.33))
  f.use('plaster', lime)
  f.slab(outline, south - thick, thick, holes, true)
  // The coping turns over in a soft edge.
  f.use('plaster', lime, 0.97)
  for (let i = 1; i < top.length; i++) {
    const [a, b] = [top[i], top[i - 1]]
    f.bar([a[0], a[1] - 0.01, south - thick / 2], [b[0], b[1] - 0.01, south - thick / 2], thick + 0.035, 0.05)
  }
  // Slits are closed a hand behind the front.
  f.use('plaster', 0x4c4a48)
  for (const e of both) {
    f.box(T + e * 5.75, 5.2, south - 0.3, 0.24, 0.85, 0.02)
    f.box(M + e * 5, 5.5, south - 0.3, 0.24, 0.95, 0.02)
  }
}
// The other walls, plain, with the openings of plate XI.
function plainWalls(f: Form) {
  const openings = [62.65, 67.85, 73.15, 79, 97.6, 102.9, 108.6, 113.6]
  f.at(0, 0, north, 180, () => {
    const holes = openings.map((u) => rect(-u, u === 67.85 ? 1.7 : 1.1, 1.52, 3.02))
    f.use('plaster', lime)
    f.slab([[-east, -0.15], [-west, -0.15], [-west, 7.7], [-east, 7.7]], -thick, thick, holes, true)
    for (const u of openings) casement(f, -u, 1.52, u === 67.85 ? 1.7 : 1.1, 1.5, -0.24)
    f.use('plaster', lime, 0.97)
    f.box(-(west + east) / 2, 7.66, -thick / 2, east - west + 0.03, 0.06, thick + 0.035, 0.015)
    f.use('stone', 0xc9c4b8)
    for (const u of openings) f.box(-u, 1.46, 0.03, u === 67.85 ? 1.86 : 1.26, 0.06, 0.14, 0.01)
  })
  for (const [x, turn, top] of [[west, 90, 7.7], [east, 270, 8.18]] as const)
    f.at(x, 0, (south + north) / 2, turn, () => {
      const w = (south - north) / 2 - thick,
        holes = [-3.2, 1.2].map((u) => rect(turn === 90 ? u : -u, 1.1, 1.52, 3.02))
      f.use('plaster', lime)
      f.slab([[-w, -0.15], [w, -0.15], [w, top], [-w, top]], -thick, thick, holes, true)
      for (const u of [-3.2, 1.2]) casement(f, turn === 90 ? u : -u, 1.52, 1.1, 1.5, -0.24)
      f.use('plaster', lime, 0.97)
      f.box(0, top - 0.04, -thick / 2, 2 * w + 0.03, 0.06, thick + 0.035, 0.015)
    })
}
// Flat lead roofs behind the walls, with the open court of Tunisia.
function roofs(f: Form) {
  const y = maghreb.roof
  f.use('zinc', 0x8d8b84)
  const [x0, x1, z0, z1] = [west + 0.3, east - 0.3, north + 0.3, south - 0.3]
  const lid = (a: number, b: number, c: number, d: number, h = y) => f.quad([a, h, d], [b, h, d], [b, h, c], [a, h, c])
  lid(patio.x1, x1, z0, z1)
  lid(x0, patio.x0, z0, z1)
  lid(patio.x0, patio.x1, z0, patio.z0)
  // The dome stands on a low ring over the middle of Algeria's hall.
  f.use('plaster', lime, 1.02)
  const { x, z, r, y: c } = dome
  const line: number[][] = [[y, r + 0.05], [c - 0.3, r]]
  for (let i = 0; i <= 14; i++) {
    const a = (i / 14) * (Math.PI / 2)
    line.push([c + r * Math.sin(a) * 1.02, Math.max(0.001, r * Math.cos(a))])
  }
  f.lathe(x, z, line, 56)
  f.use('plaster', lime)
  f.box(x, y - 0.05, z, 2 * r + 0.7, 1.9, 2 * r + 0.7, 0.03)
}

// One shelf runs the whole front and bows out over the door.
function shelf(f: Form, c: number, from: number, to: number, y: number, h: number, depth: number, bow: number, half: number) {
  const edge: P2[] = []
  const n = 14
  edge.push([from, depth], [c - half, depth])
  for (let i = 0; i <= n; i++) {
    const t = -1 + (2 * i) / n
    edge.push([c + half * t, depth + 0.05 + (bow - depth) * Math.sqrt(Math.max(0, 1 - 0.8 * t * t))])
  }
  edge.push([c + half, depth], [to, depth])
  f.use('plaster', lime)
  const at = ([x, d]: P2, v: number): XYZ => [x, v, south + d]
  const wall = ([x]: P2, v: number): XYZ => [x, v, south - 0.02]
  for (let i = 1; i < edge.length; i++) {
    const [a, b] = [edge[i - 1], edge[i]]
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-4) continue
    f.quad(at(a, y), at(b, y), at(b, y + h), at(a, y + h))
    if (b[0] - a[0] > 1e-4) {
      f.quad(at(a, y + h), at(b, y + h), wall(b, y + h + 0.03), wall(a, y + h + 0.03))
      // The underside slopes down to the wall.
      f.quad(wall(a, y - 0.1), wall(b, y - 0.1), at(b, y), at(a, y))
    }
  }
  for (const [p, s] of [[edge[0], 1], [edge.at(-1)!, -1]] as const) {
    const q: XYZ[] = [wall(p, y - 0.1), at(p, y), at(p, y + h), wall(p, y + h + 0.03)]
    s > 0 ? f.quad(q[0], q[1], q[2], q[3]) : f.quad(q[3], q[2], q[1], q[0])
  }
}

function tunisia(f: Form) {
  shelf(f, T, T - 7.45, T + 7.75, 4.02, 0.22, 0.78, 1.15, 1.75)
  // Front of the trough that stands on the shelf, under the three arches.
  f.use('plaster', lime)
  f.box(T, 4.24, south + 0.05, 6.1, 0.3, 0.1, 0.02)
  for (const k of [-1, 0, 1])
    for (const e of both) {
      // Mouldings where each arch springs.
      const x = T + k * arcade.step + e * (arcade.half - 0.02)
      f.box(x, arcade.spring - 0.16, south - thick / 2, 0.07, 0.05, thick + 0.03, 0.01)
      f.box(x, arcade.spring - 0.07, south - thick / 2, 0.06, 0.035, thick + 0.02, 0.008)
    }
  // Terrace behind the arches: a white wall, a dark door and a blue pergola.
  const [a, b, back] = [T - 3.9, T + 3.9, -1.75]
  f.use('tile', 0xb9ab98)
  f.quad([a, 4.4, south - thick], [b, 4.4, south - thick], [b, 4.4, back], [a, 4.4, back])
  f.use('plaster', lime)
  f.slab([[a, 4.2], [b, 4.2], [b, 6.75], [a, 6.75]], back - 0.2, 0.2, [rect(T - 2.55, 0.9, 4.42, 6.35)], true)
  f.box(T - 3.95, 4.2, (back + south) / 2 - 0.2, 0.2, 2.55, south - back - 0.2)
  f.box(T + 3.95, 4.2, (back + south) / 2 - 0.2, 0.2, 2.55, south - back - 0.2)
  f.use('wood', 0x2d211a)
  f.box(T - 2.55, 4.42, back - 0.12, 0.88, 1.92, 0.05, 0.004)
  f.use('wood', blue, 0.75)
  for (const z of [0.85, -0.55]) f.box(T, 6.66, z, 7.7, 0.11, 0.075, 0.006)
  for (let u = a + 0.15; u < b; u += 0.29) {
    f.use('wood', blue, 0.8 * f.vary(0.1))
    f.box(u, 6.77, -0.25, 0.055, 0.08, 2.8, 0.005)
  }
  for (const u of [T - 2.9, T - 1, T + 1.05, T + 2.9]) {
    f.use('wood', blue, 0.6)
    f.box(u, 4.4, 0.62, 0.1, 2.27, 0.1, 0.008)
    f.use('wood', 0x3f4448)
    f.box(u, 4.42, 0.62, 0.42, 0.34, 0.36, 0.01)
  }
  f.use('wood', blue, 0.85)
  f.box(T, 5.3, south - 0.13, 6.1, 0.075, 0.06, 0.008)
  // Two glazed jars at the right.
  for (const [u, z, k, c] of [[T + 1.62, 0.85, 1, 0x6d7a72], [T + 2.12, 0.6, 1.05, 0x4c4a44]] as const) {
    f.use('tile', c)
    f.lathe(u, z, [[4.4, 0.1], [4.46, 0.11], [4.7, 0.2], [4.92, 0.255], [5.06, 0.25], [5.2, 0.17], [5.27, 0.115], [5.36, 0.11], [5.4, 0.15], [5.41, 0.13], [5.36, 0.09]].map(([y, r]) => [4.4 + (y - 4.4) * k, r * k]), 26)
    for (const e of both) f.tube([[u + e * 0.11, 4.4 + 0.92 * k, z], [u + e * 0.24, 4.4 + 0.94 * k, z], [u + e * 0.29, 4.4 + 0.84 * k, z], [u + e * 0.22, 4.4 + 0.68 * k, z]], 0.022, 7)
  }
  // Windows in their tile frames.
  for (const e of both)
    for (const [l, r] of tiled.holes) {
      const c = T + e * tiled.out + (l + r) / 2,
        w = r - l
      casement(f, c, tiled.y + tiled.low + 0.06, w - 0.02, tiled.high - tiled.low - 0.08, south - 0.22)
      f.use('plaster', lime)
      f.box(c, tiled.y + tiled.low - 0.03, south - 0.1, w + 0.02, 0.07, 0.26, 0.01)
      for (const s of both) f.box(c + s * (w / 2 + 0.004), tiled.y + tiled.low, south + 0.008, 0.035, tiled.high - tiled.low, 0.03, 0.006)
      f.box(c, tiled.y + tiled.high - 0.012, south + 0.008, w + 0.04, 0.035, 0.03, 0.006)
    }
  porchOfTunisia(f)
}
// The entrance, a passage with a horseshoe arch, and the court behind it.
function porchOfTunisia(f: Form) {
  const [l, r] = [T - 1.75, T + 1.75],
    back = patio.z1 + 0.2
  f.use('stone', 0xb7b0a4)
  f.box(T, -0.06, south + 0.5, 3.5, 0.15, 1.3, 0.03)
  f.quad([l, 0.07, south - 0.05], [r, 0.07, south - 0.05], [r, 0.07, back], [l, 0.07, back])
  f.use('plaster', lime)
  const inside = south - thick
  f.quad([l, 0, inside], [l, 0, back], [l, 4.3, back], [l, 4.3, inside])
  f.quad([r, 0, back], [r, 0, inside], [r, 4.3, inside], [r, 4.3, back])
  f.quad([l, 4.25, back], [r, 4.25, back], [r, 4.25, inside], [l, 4.25, inside])
  // Horseshoe: the ring runs on below its middle.
  const hole: number[][] = [[T + 1.03, 0.02], [T + 1.03, 2.22], [T + 0.93, 2.24]]
  for (let i = 0; i <= 30; i++) {
    const a = -0.4 + (i / 30) * (Math.PI + 0.8)
    hole.push([T + 1.01 * Math.cos(a), 2.64 + 1.01 * Math.sin(a)])
  }
  hole.push([T - 0.93, 2.24], [T - 1.03, 2.22], [T - 1.03, 0.02])
  f.slab([[l, 0], [r, 0], [r, 4.3], [l, 4.3]], back - 0.22, 0.22, [hole], true)
  // Small checks up the walls of the passage, under a dark leafy border.
  const dado = (a: XYZ, b: XYZ) => {
    const long = Math.hypot(b[0] - a[0], b[2] - a[2]),
      n = Math.max(2, Math.round(long / 0.052)),
      m = 18
    const p = (u: number, y: number): XYZ => [a[0] + ((b[0] - a[0]) * u) / n, y, a[2] + ((b[2] - a[2]) * u) / n]
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++) {
        f.use('tile', (i + j) % 2 ? 0xc3c1b6 : 0x586061, f.vary(0.08))
        f.quad(p(i, 0.1 + 0.052 * j), p(i + 1, 0.1 + 0.052 * j), p(i + 1, 0.1 + 0.052 * (j + 1)), p(i, 0.1 + 0.052 * (j + 1)))
      }
    const strip = (y0: number, y1: number, c: number) => {
      f.use('tile', c)
      f.quad(p(0, y0), p(n, y0), p(n, y1), p(0, y1))
    }
    strip(1.036, 1.06, 0x23272b)
    strip(1.06, 1.2, 0x5d6c62)
    strip(1.2, 1.235, 0x23272b)
    strip(0.07, 0.1, 0x23272b)
  }
  dado([l + 0.012, 0, inside], [l + 0.012, 0, back])
  dado([r - 0.012, 0, back], [r - 0.012, 0, inside])
  dado([l, 0, back + 0.012], [T - 1.035, 0, back + 0.012])
  dado([T + 1.035, 0, back + 0.012], [r, 0, back + 0.012])
  // Brown posts of the open door.
  f.use('wood', 0x3b271c)
  for (const e of both) f.box(T + e * (doorway.half - 0.045), 0.05, south - 0.24, 0.08, doorway.top - 0.03, 0.12, 0.008)
  f.box(T, doorway.top - 0.04, south - 0.24, 2 * doorway.half, 0.07, 0.12, 0.008)
  // Door boards, folded back against the passage.
  for (const e of both) f.box(T + e * 1.12, 0.09, south - 0.85, 0.05, 3.05, 1, 0.006)
  // Court.
  const { x0, x1, z0, z1 } = patio,
    top = maghreb.roof + 0.25
  f.use('tile', 0xb4aa9a)
  f.quad([x0, 0.07, z1], [x1, 0.07, z1], [x1, 0.07, z0], [x0, 0.07, z0])
  f.use('plaster', lime)
  f.quad([x0, 0, z1], [x0, 0, z0], [x0, top, z0], [x0, top, z1])
  f.quad([x1, 0, z0], [x1, 0, z1], [x1, top, z1], [x1, top, z0])
  f.quad([x0, 0, z0], [x1, 0, z0], [x1, top, z0], [x0, top, z0])
  f.quad([x1, 0, z1 - 0.03], [T + 1.75, 0, z1 - 0.03], [T + 1.75, 4.4, z1 - 0.03], [x1, 4.4, z1 - 0.03])
  f.quad([T - 1.75, 0, z1 - 0.03], [x0, 0, z1 - 0.03], [x0, 4.4, z1 - 0.03], [T - 1.75, 4.4, z1 - 0.03])
  for (const [x, w, z, d] of [[(x0 + x1) / 2, x1 - x0 + 0.4, z0 - 0.1, 0.2], [x0 - 0.1, 0.2, (z0 + z1) / 2, z1 - z0], [x1 + 0.1, 0.2, (z0 + z1) / 2, z1 - z0]]) f.box(x, maghreb.roof - 0.1, z, w, 0.4, d, 0.01)
  // Bench across the court with a band of rosettes.
  const front = z1 - 1.15
  f.use('plaster', lime)
  f.box(T, 0, front - 0.6, 3.9, 0.24, 1.18)
  f.use('tile', 0x20262d)
  f.box(T, 0.24, front - 0.6, 3.9, 0.35, 1.19)
  f.use('stone', 0xd6d2c6)
  f.box(T, 0.59, front - 0.6, 3.96, 0.05, 1.25, 0.01)
  for (let i = 0; i < 13; i++) {
    const c = T - 1.8 + 0.3 * i
    f.use('tile', 0xcfcbbd)
    f.quad([c - 0.142, 0.27, front], [c + 0.142, 0.27, front], [c + 0.142, 0.56, front], [c - 0.142, 0.56, front])
    for (let k = 0; k < 16; k++) {
      const a = (k * Math.PI) / 8,
        p = (r: number, t: number): XYZ => [c + r * Math.sin(t), 0.415 + r * Math.cos(t), front + 0.003]
      f.use('tile', k % 2 ? 0x2a3742 : 0x7c6a43)
      f.quad(p(0.045, a), p(0.1, a - 0.13), p(0.128, a), p(0.1, a + 0.13))
    }
    f.use('tile', 0x31414b)
    f.lathe(c, front, [[0.415, 0.02], [0.4151, 0.001]], 8)
  }
}
// Blue rails before the entrance, and one that parts those who come and go.
function barriers(f: Form) {
  const rail = (a: P2, b: P2) => {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]),
      bearing = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI
    f.at(a[0], 0, a[1], bearing, () => {
      f.use('wood', blue, 0.72 * f.vary(0.05))
      for (const x of [0, long]) {
        f.box(x, 0, 0, 0.1, 1.03, 0.1, 0.008)
        f.box(x, 1.03, 0, 0.115, 0.03, 0.115, 0.01)
      }
      f.box(long / 2, 0.88, 0, long - 0.1, 0.09, 0.05, 0.006)
      f.box(long / 2, 0.12, 0, long - 0.1, 0.09, 0.05, 0.006)
      const n = Math.round(long / 0.26)
      for (let i = 1; i < n; i++) {
        f.use('wood', blue, 0.72 * f.vary(0.07))
        f.box((long * i) / n, 0.21, 0, 0.075, 0.67, 0.028, 0.004)
      }
    })
  }
  for (const e of both) {
    const x = T + e * 1.6
    e < 0 ? rail([x, south + 0.12], [x, south + 1.15]) : rail([x, south + 1.15], [x, south + 0.12])
    e < 0 ? rail([x - 1.75, south + 1.15], [x, south + 1.15]) : rail([x, south + 1.15], [x + 1.75, south + 1.15])
  }
  f.at(T + 0.08, 0.08, south - 0.05, 90, () => {
    f.use('wood', blue, 0.72)
    for (const x of [-0.75, 0.75]) {
      f.box(x, 0, 0, 0.09, 1.1, 0.07, 0.006)
      f.box(x, 0, 0, 0.09, 0.06, 0.46, 0.012)
      for (const e of both) f.bar([x, 0.3, e * 0.03], [x, 0.05, e * 0.2], 0.05, 0.05)
    }
    f.box(0, 1.06, 0, 1.7, 0.07, 0.085, 0.01)
    f.box(0, 0.2, 0, 1.45, 0.07, 0.045, 0.006)
    for (let i = 0; i < 12; i++) f.box(-0.66 + 0.12 * i, 0.27, 0, 0.035, 0.79, 0.028, 0.004)
  })
  // Rubber mat, and the two small plates on the door posts.
  f.use('weave', 0x8f8c84)
  f.box(T + 0.72, 0.09, south + 0.25, 0.62, 0.018, 0.42, 0.004)
  for (const [x, y, text] of [[T - 1.03, 1.66, 'SORTIE'], [T + 0.98, 1.78, 'ENTRÉE']] as const) {
    f.use('plaster', 0xe4e3dc)
    f.box(x, y, south + 0.045, 0.16, 0.17, 0.012, 0.004)
    f.use('plaster', 0x2c2c30)
    letters(f, text, x, y + 0.055, south + 0.053, 0.11, 0.05, 0.0065, 0.002)
  }
}

// Round shaft on a moulded foot, with the leafy capital of Algiers.
function column(f: Form, x: number, z: number) {
  const white = 0xe6e1d4
  f.use('stone', white, f.vary(0.02))
  f.box(x, porch.floor, z, 0.56, 0.09, 0.56, 0.01)
  const y = porch.floor + 0.09
  f.lathe(x, z, [[y, 0.265], [y + 0.03, 0.275], [y + 0.07, 0.265], [y + 0.085, 0.235], [y + 0.12, 0.215], [y + 0.16, 0.225], [y + 0.19, 0.2], [y + 0.21, 0.18], [y + 0.26, 0.166], [y + 0.6, 0.163], [1.4, 0.158], [porch.neck - 0.06, 0.145], [porch.neck - 0.05, 0.17], [porch.neck - 0.03, 0.178], [porch.neck - 0.01, 0.17], [porch.neck, 0.148]], 32)
  // Two rows: upright flutes, then broad curled leaves under a square slab.
  const [n0, n1] = [porch.neck, porch.impost]
  f.lathe(x, z, [[n0, 0.142], [n0 + 0.13, 0.15], [n0 + 0.17, 0.19], [n1 - 0.05, 0.235], [n1 - 0.03, 0.235]], 32)
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6,
      s = Math.sin(a),
      c = Math.cos(a)
    f.tube([[x + 0.146 * s, n0, z + 0.146 * c], [x + 0.154 * s, n0 + 0.11, z + 0.154 * c], [x + 0.176 * s, n0 + 0.145, z + 0.176 * c], [x + 0.168 * s, n0 + 0.155, z + 0.168 * c]], (t) => 0.02 + 0.008 * t, 7)
  }
  for (let i = 0; i < 4; i++)
    f.at(x, 0, z, i * 90, () => {
      const slope = (y: number) => 0.19 + ((y - n0 - 0.14) / (n1 - n0 - 0.17)) * 0.09
      const line = (pts: number[][], r: number) => f.tube(pts.map(([u, v]) => [u, n0 + v, slope(n0 + v) + 0.006] as XYZ), r, 6)
      // A heart between two scrolls on each face, cut in outline.
      line([[0, 0.14], [0.05, 0.17], [0.072, 0.215], [0.045, 0.255], [0, 0.275], [-0.045, 0.255], [-0.072, 0.215], [-0.05, 0.17], [0, 0.14]], 0.01)
      line([[0, 0.17], [0.022, 0.2], [0, 0.235], [-0.022, 0.2], [0, 0.17]], 0.012)
      for (const e of both) line([[e * 0.06, 0.145], [e * 0.11, 0.17], [e * 0.13, 0.215], [e * 0.115, 0.25], [e * 0.09, 0.235], [e * 0.1, 0.21]], 0.011)
    })
  for (let i = 0; i < 4; i++) {
    // Corner leaves fill the turn from round to square.
    const a = Math.PI / 4 + (i * Math.PI) / 2,
      s = Math.sin(a),
      c = Math.cos(a)
    f.tube([[x + 0.15 * s, n0 + 0.13, z + 0.15 * c], [x + 0.24 * s, n0 + 0.2, z + 0.24 * c], [x + 0.31 * s, n0 + 0.26, z + 0.31 * c], [x + 0.32 * s, n0 + 0.285, z + 0.32 * c]], (t) => 0.045 + 0.012 * Math.sin(3 * t), 9)
  }
  f.use('stone', white, 1.02)
  f.box(x, n1 - 0.035, z, 0.53, 0.045, 0.53, 0.008)
  f.use('plaster', lime)
  f.box(x, n1 + 0.01, z, 0.59, 0.05, 0.59, 0.01)
  f.box(x, n1 + 0.055, z, 0.62, 0.05, 0.62, 0.012)
  f.box(x, n1 + 0.1, z, 0.57, porch.foot - n1 - 0.1, 0.57, 0.004)
}
const tilePitch = 0.26
function algeria(f: Form) {
  const { half, z, foot, band, eave, floor } = porch,
    [x0, x1] = porchEnds,
    front = z + half,
    upper = eave - 0.05
  // Marble floor and its step.
  f.use('stone', 0xd9d4c8)
  f.box(A, -0.12, (south + 3.85) / 2, x1 - x0 + 0.72, 0.12 + floor, 3.85 - south, 0.012)
  for (const x of columns) column(f, x, z)
  // River wall over the columns, and the two short ends.
  const { arch: big, side } = porch
  f.use('plaster', lime)
  const holes = [-2, -1, 0, 1, 2].map((k) => arch(A + k * porch.bay, big.half, foot - 0.3, big.spring, big.peak, 0.35, 24))
  const cut = (line: number[][], y: number) => line.map(([a, b]) => [a, Math.max(b, y)])
  // One outline that dips to the imposts, so no hole touches an edge.
  const river: number[][] = [[x1, foot], [x1, upper], [x0, upper], [x0, foot]]
  for (let k = 0; k < 5; k++) river.push(...cut(holes[k], foot).reverse())
  f.slab(river, front - 2 * half, 2 * half, [], true)
  const depth = front - south
  for (const [x, turn] of [[x0, 90], [x1, 270]] as const)
    f.at(x, 0, (front + south) / 2, turn, () => {
      const w = depth / 2,
        s = turn === 90 ? 1 : -1,
        c = s * (side.z - (front + south) / 2)
      // The arch stands from the column's block to a bracket on the house.
      const opening = arch(c, side.half, foot, side.spring, side.peak, 0.35, 24)
      f.use('plaster', lime)
      const wallSide = -s * w,
        columnSide = s * (w - 2 * half)
      const lo = Math.min(wallSide, columnSide),
        hi = Math.max(wallSide, columnSide)
      f.slab([[lo, foot], ...opening.slice().reverse(), [hi, foot], [hi, upper], [lo, upper]], -2 * half, 2 * half, [], true)
      f.box(s * (w - half), foot, -0.004, 2 * half, upper - foot, 0.01)
      f.box(wallSide + s * 0.1, foot - 0.08, -half, 0.2, 0.08, 2 * half + 0.05, 0.012)
      f.box(wallSide + s * 0.07, foot - 0.15, -half, 0.14, 0.07, 2 * half, 0.012)
    })
  // White strips frame a sunk field round every arch.
  const relief = (from: number, to: number, y0: number, y1: number, d: number, at: number) => {
    const w = 0.055
    f.box((from + to) / 2, y1 - w, at, to - from, w, d, 0.008)
    f.box(from + w / 2, y0, at, w, y1 - y0 - w, d, 0.008)
    f.box(to - w / 2, y0, at, w, y1 - y0 - w, d, 0.008)
  }
  f.use('plaster', lime, 1.02)
  for (let k = 0; k < 5; k++) relief(columns[k] + tilePitch / 2 + 0.03, columns[k + 1] - tilePitch / 2 - 0.03, foot + 0.02, band[0] - 0.015, 0.05, front + 0.012)
  // Cornice: two fine beads, then a plain cove under the tiles.
  const run = (y: number, h: number, out: number, tone = 1) => {
    f.use('plaster', lime, tone)
    f.box(A, y, (front + out + south) / 2, x1 - x0 + 2 * out, h, front + out - south, 0.008)
  }
  run(band[1] + 0.015, 0.05, 0.035)
  run(band[1] + 0.27, 0.025, 0.025)
  run(band[1] + 0.4, 0.025, 0.03)
    run(upper - 0.03, 0.05, 0.1)
  // Ceiling of the porch.
  f.use('plaster', lime)
  f.quad([x0, 5, south], [x1, 5, south], [x1, 5, front - 2 * half], [x0, 5, front - 2 * half])
  pantiles(f)
  innerFront(f)
}
// Green glazed pantiles: a hipped lean-to against the house.
function pantiles(f: Form) {
  const { eave, ridge, half, z } = porch,
    [x0, x1] = porchEnds,
    out = 0.32,
    zf = z + half + out,
    [l, r] = [x0 - out, x1 + out],
    rise = ridge - eave,
    run = zf - south
  const green = () => f.use('tile', [0x68776d, 0x74806f, 0x5c6b63, 0x7c8778, 0x647571][Math.floor(f.random() * 5)], f.vary(0.13))
  // Two slopes meet on each hip, so the hip falls at 45 degrees on plan.
  const pitch = 0.17,
    course = 0.27
  const slope = Math.hypot(run, rise)
  const bed = (a: XYZ, b: XYZ, c: XYZ, d: XYZ) => {
    f.use('tile', 0x363c37)
    f.quad(a, b, c, d)
  }
  bed([l, eave, zf], [r, eave, zf], [r - run, ridge, south], [l + run, ridge, south])
  f.use('tile', 0x363c37)
  f.tri([l, eave, south], [l, eave, zf], [l + run, ridge, south])
  f.tri([r, eave, zf], [r, eave, south], [r - run, ridge, south])
  // A row of round tiles up one slope, `across` from its left end.
  const row = (across: number, long: number) => {
    const n = Math.ceil(long / course)
    for (let i = 0; i < n; i++) {
      const s0 = i * course,
        s1 = Math.min(long + 0.02, s0 + course + 0.05)
      if (s1 - s0 < 0.06) continue
      green()
      const j = 0.008 * (f.random() - 0.5)
      const p = (s: number, k: number, wide: number, up: number): XYZ => {
        const a = (k / 6) * Math.PI
        return [across + j + wide * Math.cos(a), up + wide * 0.95 * Math.sin(a), -s]
      }
      const lift = i === 0 ? 0.02 : 0.03
      for (let k = 0; k < 6; k++) f.quad(p(s0, k, 0.07, lift), p(s0, k + 1, 0.07, lift), p(s1, k + 1, 0.056, 0.012), p(s1, k, 0.056, 0.012))
      // The open end shows its thickness and the mortar in it.
      if (i === 0) f.use('plaster', 0xc9c4b6, f.vary(0.08))
      else f.use('tile', 0x3a4a41)
      for (let k = 1; k < 5; k++) f.tri(p(s0, 0, 0.07, lift), p(s0, k + 1, 0.07, lift), p(s0, k, 0.07, lift))
      for (let k = 1; k < 5; k++) f.tri(p(s0, 0, 0.07, lift), p(s0, k, 0.07, lift), p(s0, k + 1, 0.07, lift))
    }
    // Channel between the rows, its lip over the eave.
    f.use('tile', 0x65736a, f.vary(0.15))
    f.quad([across + 0.05, 0.012, 0.05], [across + pitch - 0.05, 0.012, 0.05], [across + pitch - 0.05, 0.012, -long], [across + 0.05, 0.012, -long])
  }
  const tilt = Math.atan2(rise, run)
  f.at(0, eave, zf, 0, () => {
    const n = Math.floor((r - l) / pitch)
    for (let i = 0; i <= n; i++) {
      const u = l + (i + 0.5) * ((r - l) / (n + 1)),
        d = Math.min(run, u - l, r - u)
      row(u, (d / run) * slope)
    }
  }, tilt)
  for (const [x, turn] of [[l, 90], [r, 270]] as const)
    f.at(x, eave, south, turn, () => {
      const n = Math.floor(run / pitch)
      for (let i = 0; i <= n; i++) {
        const u = (i + 0.5) * (run / (n + 1))
        row(turn === 90 ? u : -u, ((run - u) / run) * slope)
      }
    }, tilt)
  // Hips, ridge and the joint with the wall.
  const cap = (a: XYZ, b: XYZ, wide: number) => {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
      n = Math.round(long / 0.29)
    for (let i = 0; i < n; i++) {
      green()
      const at = (t: number, up: number): XYZ => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + up, a[2] + (b[2] - a[2]) * t]
      f.tube([at(i / n - 0.012, 0.055), at(i / n - 0.01, 0.055), at((i + 1) / n, 0.035)], (t) => (t < 0.1 ? wide * 0.7 : wide * (1.12 - 0.26 * t)), 10)
    }
  }
  cap([l - 0.02, eave + 0.02, zf + 0.02], [l + run, ridge, south], 0.095)
  cap([r + 0.02, eave + 0.02, zf + 0.02], [r - run, ridge, south], 0.095)
  cap([l + run, ridge + 0.02, south + 0.05], [r - run, ridge + 0.02, south + 0.05], 0.085)
}
// Doors, name and dadoes under the porch, set in small square tiles.
const cell = 0.066
function innerFront(f: Form) {
  const z = south
  const put = (x: number, y: number, w: number, h: number, c: number, up = 0.008) => {
    f.use('tile', c, f.vary(0.1))
    f.quad([x, y, z + up], [x + w, y, z + up], [x + w, y + h, z + up], [x, y + h, z + up])
  }
  const brown = 0x4a3528,
    cream = 0xb0a68f,
    grey = 0x7b7c76
  const row = (x0: number, x1: number, y: number, h: number, c: number) => {
    const n = Math.round((x1 - x0) / 0.13)
    for (let i = 0; i < n; i++) put(x0 + ((x1 - x0) * i) / n + 0.002, y, (x1 - x0) / n - 0.004, h, c, 0.011)
  }
  // Board of tiles over the three doors, laid flat from A48006S. Its right end,
  // the last four letters and the links show through three arches. The rest is
  // hidden by the piers and follows them.
  const [b0, b1] = [A - 4.31, A + 4.31],
    [y0, y1] = [3.41, 4.12]
  put(b0, y0, b1 - b0, y1 - y0, cream, 0.006)
  for (const y of [3.42, 3.538, 3.957, 4.067]) row(b0, b1, y, 0.045, brown)
  for (const e of both) for (const o of [4.285, 4.18]) for (let k = 0; k < 7; k++) put(A + e * o - 0.02, 3.6 + k * 0.05, 0.04, 0.045, brown, 0.011)
  // Long and short six-sided links in turn, each side of the name.
  const mid = 3.77,
    c = 0.036
  const dash = (x: number, n: number) => {
    for (let i = 0; i < n; i++) for (const s of both) put(x + (i - n / 2) * c, mid + s * 0.108 - c / 2, c - 0.003, c - 0.001, brown, 0.011)
  }
  const link = (x: number) => {
    dash(x, 7)
    for (const e of both) for (const [u, v] of [[0.153, 0.076], [0.181, 0.038], [0.21, 0], [0.239, 0.038], [0.267, 0.076]]) for (const s of v ? both : [1]) put(x + e * u - c / 2, mid + s * v - c / 2, c - 0.003, c - 0.003, brown, 0.011)
  }
  const links = [85.86, 86.6, 85.12, 84.38]
  for (const x of [...links, 87.34, ...links.map((x) => 2 * A - x)]) link(x)
  for (const x of [84.75, 85.49, 86.23, 86.97]) for (const at of [x, 2 * A - x]) if (Math.abs(at - 89.35) > 0.4) dash(at, 4)
  f.use('plaster', 0x3a2a22)
  const name: [string, number, number][] = [['A', 87.79, 88.03], ['L', 88.1, 88.27], ['G', 88.34, 88.57], ['É', 88.66, 88.87], ['R', 88.97, 89.17], ['I', 89.24, 89.29], ['E', 89.34, 89.5]]
  raised(f, name.flatMap(([l, x0, x1]) => block(l, x0, x1, 3.635, 0.245, { s: 0.046, t: 0.04 })), z + 0.01, z + 0.017)
  // Doors: a dark band of tile on each jamb and a brown frame.
  for (const k of [-1, 0, 1]) {
    const x = A + k * inner.step
    for (const e of both) {
      const n = 24
      for (let i = 0; i < n; i++) put(x + e * (inner.w / 2 + 0.06) - 0.05, 0.12 + (i * (inner.top - 0.04)) / n, 0.1, (inner.top - 0.04) / n - 0.004, i % 2 ? brown : 0x5b4434, 0.01)
      f.use('wood', 0x3a2a20)
      f.box(x + e * (inner.w / 2 - 0.05), 0.12, z - 0.2, 0.1, inner.top - 0.12, 0.14, 0.008)
      // Leaves folded back inside.
      f.box(x + e * (inner.w / 2 - 0.12), 0.14, z - 0.85, 0.045, inner.top - 0.25, 0.85, 0.005)
    }
    f.use('wood', 0x3a2a20)
    f.box(x, inner.top - 0.14, z - 0.2, inner.w, 0.14, 0.14, 0.008)
    // Two steps up into the hall.
    f.use('stone', 0xc9c3b5)
    f.box(x, 0.1, z - 0.2, inner.w, 0.11, 0.42, 0.01)
    f.box(x, 0.1, z - 0.55, inner.w, 0.22, 0.4, 0.01)
  }
  // Dado: stepped trees between posts that swell, brown on cream.
  const dado = (from: number, to: number) => {
    const [d0, d1] = [0.12, 1.27],
      n = Math.round((to - from) / 0.76),
      w = (to - from) / n
    put(from, d0, to - from, d1 - d0, cream, 0.005)
    row(from, to, d1 - 0.055, 0.055, brown)
    row(from, to, d0, 0.09, grey)
    for (let k = 0; k < n; k++) {
      const x = from + (k + 0.5) * w,
        at = (i: number, j: number, col: number) => put(x + i * cell - cell / 2 + 0.002, d0 + 0.1 + j * cell, cell - 0.004, cell - 0.004, col, 0.01)
      // The tree: seven squares wide, checked with cream in its middle.
      const widths = [3, 3, 3, 3, 3, 3, 2, 2, 1, 1, 0, 0]
      widths.forEach((h, j) => {
        for (let i = -h; i <= h; i++) at(i, j, j > 2 && j < 8 && (i + j) % 2 ? 0xd3c9ac : j < 3 ? grey : brown)
      })
      for (const e of both) {
        for (let j = 0; j < 13; j++) at(e * 5, j, brown)
        for (let i = 0; i < 2; i++) at(e * (4 - i), 13, brown)
      }
      for (let i = -2; i <= 2; i++) at(i, 13, brown)
      at(-5.6, 14, brown)
      at(5.6, 14, brown)
    }
  }
  dado(porchEnds[0] + 0.1, b0 - 0.05)
  dado(b1 + 0.05, porchEnds[1] - 0.1)
}
// The hall of Algeria as far as the doors show it (A47660): dark hangings to
// head height, white above, four groups of white columns under the dome.
function hall(f: Form) {
  const [l, r, b, t] = [76.25, 100.3, north + thick, south - thick],
    top = 6.4,
    y = 0.32
  f.use('tile', 0x6f6961)
  f.quad([l, y, t], [r, y, t], [r, y, b], [l, y, b])
  const wall = (a: XYZ, c: XYZ) => {
    const up = (p: XYZ, h: number): XYZ => [p[0], h, p[2]]
    f.use('weave', 0x2a201c)
    f.quad(up(a, y), up(c, y), up(c, 3.3), up(a, 3.3))
    f.use('plaster', 0xbdb6a6)
    f.quad(up(a, 3.3), up(c, 3.3), up(c, top), up(a, top))
  }
  wall([l, 0, b], [r, 0, b])
  wall([r, 0, b], [r, 0, t])
  wall([l, 0, t], [l, 0, b])
  f.use('plaster', 0xbdb6a6)
  f.quad([l, top, b], [r, top, b], [r, top, t], [l, top, t])
  for (const x of [84.95, 91.65])
    for (const z of [-8.55, -2.05]) {
      f.use('plaster', lime)
      f.box(x, y, z, 0.62, top - y, 0.62, 0.02)
      for (const [dx, dz] of [[0.52, 0], [-0.52, 0], [0, 0.52], [0, -0.52]]) {
        f.lathe(x + dx, z + dz, [[y, 0.2], [y + 0.12, 0.2], [y + 0.2, 0.13], [2.6, 0.12], [2.62, 0.15], [2.9, 0.22], [3, 0.24]], 14)
        f.box(x + dx, 3, z + dz, 0.5, 0.35, 0.5, 0.01)
      }
    }
}
// Windows either side of the porch, under a curved hood.
function hallWindows(f: Form) {
  for (const u of halls) {
    const { w, y, h } = hallWindow
    casement(f, u, y + 0.04, w - 0.02, h - 0.06, south - 0.2, 2, 0x4a3324)
    f.use('plaster', lime)
    f.box(u, y - 0.03, south - 0.08, w + 0.02, 0.07, 0.24, 0.01)
    // A bead over the window and down its sides.
    f.box(u, y + h + 0.12, south + 0.008, w + 0.5, 0.025, 0.03, 0.006)
    // Hood: thin in front, with a bracket's curve at either end.
    const long = 2.5,
      n = 8
    for (let i = 0; i < n; i++) {
      const s = (t: number): P2 => [0.52 * Math.sin((t * Math.PI) / 2), 4.02 + 0.3 * (1 - Math.cos((t * Math.PI) / 2))],
        [a, b] = [s(i / n), s((i + 1) / n)]
      f.quad([u - long / 2, a[1] - 0.12, south + a[0] * 0.96], [u + long / 2, a[1] - 0.12, south + a[0] * 0.96], [u + long / 2, b[1] - 0.12, south + b[0] * 0.96], [u - long / 2, b[1] - 0.12, south + b[0] * 0.96])
      for (const e of both) {
        const x = u + (e * long) / 2,
          q: XYZ[] = [[x, a[1] - 0.12, south + a[0] * 0.96], [x, b[1] - 0.12, south + b[0] * 0.96], [x, 4.32, south + b[0] * 0.96], [x, 4.32, south + a[0] * 0.96]]
        e > 0 ? f.quad(q[3], q[2], q[1], q[0]) : f.quad(q[0], q[1], q[2], q[3])
      }
    }
    f.box(u, 4.2, south + 0.27, long + 0.06, 0.14, 0.54, 0.014)
  }
}
function morocco(f: Form) {
  shelf(f, M, M - 6.4, M + 8.35, 4.2, 0.17, 0.82, 1.2, 1.95)
  f.use('plaster', lime)
  // Lancets with a dark pane far back, and creeper before them.
  for (const k of [-1, 0, 1]) {
    const x = M + k * lancets.step
    f.use('wood', 0x3f4a4c)
    f.box(x, lancets.sill, south - thick - 0.06, 1.8, 2.5, 0.04)
    f.use('pane', 0x6e7c83)
    f.quad([x - 0.8, lancets.sill, south - thick - 0.03], [x + 0.8, lancets.sill, south - thick - 0.03], [x + 0.8, 7.15, south - thick - 0.03], [x - 0.8, 7.15, south - thick - 0.03])
    f.use('wood', 0x35403f)
    for (const u of [-0.29, 0.29]) f.box(x + u, lancets.sill, south - thick, 0.05, 2.32, 0.05, 0.004)
    for (const y of [5.4, 6.05, 6.7]) f.box(x, y, south - thick, 1.7, 0.045, 0.045, 0.004)
  }
  for (const e of both) {
    const c = M + e * plainPair.out
    for (const s of both) {
      const x = c + (s * (plainPair.w + plainPair.gap)) / 2
      casement(f, x, plainPair.y + 0.03, plainPair.w - 0.02, plainPair.h - 0.05, south - 0.27, 1, 0x2b2522)
      f.use('plaster', lime)
      f.box(x, plainPair.y - 0.03, south - 0.1, plainPair.w + 0.04, 0.06, 0.25, 0.01)
    }
    // A bead runs over the pair and down its outer side.
    const w = 2 * plainPair.w + plainPair.gap + 0.34
    f.use('plaster', lime, 0.98)
    f.box(c, plainPair.y + plainPair.h + 0.2, south + 0.01, w, 0.03, 0.035, 0.006)
    for (const s of both) f.box(c + (s * (w - 0.03)) / 2, plainPair.y - 0.25, south + 0.01, 0.03, plainPair.h + 0.45, 0.035, 0.006)
    // Brackets of plaster stalactites carry the bow of the shelf.
    bracket(f, M + e * 1.235)
    f.use('plaster', lime)
    f.box(M + e * 1.2, 0, south + 0.02, 0.27, 2.75, 0.06, 0.008)
  }
  f.box(M, 3.52, south + 0.01, 2.14, 0.03, 0.035, 0.006)
  f.use('stone', 0xd2ccbf)
  f.box(M, -0.06, south + 0.42, 3.3, 0.13, 0.95, 0.02)
  // Rush mat.
  f.use('weave', 0x9c927c)
  f.box(M, 0.07, south + 0.42, 1.65, 0.014, 0.6, 0.004)
}
function bracket(f: Form, x: number) {
  const w = 0.25,
    n = 19,
    [y0, y1] = [2.98, 4.15],
    out = (t: number) => 0.11 + 0.88 * t ** 2.8
  f.use('plaster', lime)
  // Body behind the ridges.
  for (let i = 0; i < n; i++) {
    const [a, b] = [i / n, (i + 1) / n],
      y = (t: number) => y0 + (y1 - y0) * t
    const d = out((a + b) / 2)
    f.box(x, y(a), south + d / 2, w * 0.8, y(b) - y(a) + 0.002, d)
    // Every ridge is a small roll that sags to its lower edge.
    f.box(x, y(a) + 0.006, south + d + 0.004, w, (y1 - y0) / n - 0.018, 0.05, 0.014)
  }
  // Foot: a slab, a cove and a second slab.
  f.box(x, 2.9, south + 0.085, w + 0.05, 0.085, 0.19, 0.012)
  f.box(x, 2.76, south + 0.06, w + 0.015, 0.14, 0.12, 0.01)
  f.box(x, 2.72, south + 0.065, w + 0.04, 0.03, 0.14, 0.008)
  for (const e of both) f.box(x + e * (w / 2 + 0.025), y1 - 0.02, south + 0.5, 0.05, 0.12, 1, 0.01)
}

// Young date palms along Tunisia's front (A45444S), and creepers.
function palm(f: Form, x: number, z: number, h: number) {
  const n = 19
  f.use('wood', 0x4b3c2b)
  f.lathe(x, z, [[0, 0.07], [0.08, 0.075], [0.2, 0.05], [0.3, 0.015]], 10, 0.12, 5)
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + 0.5 * f.random(),
      lift = 0.98 - 0.6 * (i / n) + 0.12 * f.random(),
      long = h * (0.85 + 0.3 * f.random())
    // The stalk rises, then bends under its own weight.
    const stalk: XYZ[] = []
    const m = 12
    for (let k = 0; k <= m; k++) {
      const t = k / m,
        d = long * t * (1 - lift * 0.55) * (0.75 + 0.25 * t),
        y = 0.1 + long * (lift * 1.05 * t - (0.32 + 0.3 * (1 - lift)) * t * t)
      stalk.push([x + d * Math.sin(a), Math.max(0.03, y), z + d * Math.cos(a)])
    }
    if (stalk.some((p) => p[2] < south + 0.04)) for (const p of stalk) (p as [number, number, number])[2] = Math.max(south + 0.05, p[2])
    f.use('leaf', 0x7d8a55, f.vary(0.1))
    f.tube(stalk, (t) => 0.014 * (1.15 - t), 5)
    const side: XYZ = [Math.cos(a), 0, -Math.sin(a)]
    const pairs = 34
    for (let k = 4; k < pairs; k++) {
      const t = k / pairs,
        s = t * m,
        i0 = Math.min(m - 1, Math.floor(s)),
        q = s - i0,
        p = stalk[i0].map((v, j) => v + (stalk[i0 + 1][j] - v) * q),
        d = stalk[i0 + 1].map((v, j) => v - stalk[i0][j]),
        dl = Math.hypot(d[0], d[1], d[2])
      const len = h * 0.3 * Math.sin(Math.PI * (0.12 + 0.8 * t)) ** 0.7
      for (const e of both) {
        f.use('leaf', [0x6f8050, 0x5d7046, 0x7f8d5e, 0x68774c][Math.floor(f.random() * 4)], f.vary(0.22))
        const w = 0.011,
          fold = 0.28 + 0.12 * f.random(),
          fwd = 0.75 + 0.25 * f.random()
        const tip: XYZ = [
          p[0] + len * (e * side[0] * 0.72 + (d[0] / dl) * fwd * 0.62),
          p[1] + len * ((d[1] / dl) * 0.5 + fold - 0.12 * f.random()),
          Math.max(south + 0.02, p[2] + len * (e * side[2] * 0.72 + (d[2] / dl) * fwd * 0.62)),
        ]
        const mid = [0, 1, 2].map((j) => p[j] + (tip[j] - p[j]) * 0.45)
        const u: XYZ = [(d[0] / dl) * w, (d[1] / dl) * w, (d[2] / dl) * w]
        const base = p as unknown as XYZ
        f.tri(base, [mid[0] + u[0], mid[1] + u[1], mid[2] + u[2]], tip)
        f.tri(base, tip, [mid[0] - u[0], mid[1] - u[1], mid[2] - u[2]])
      }
    }
  }
}
// Long thin shoots that fall over the shelf, thick at their root.
function creeper(f: Form, x0: number, x1: number, y: number, out: number, shoots: number, drop: number, middle: number) {
  for (let i = 0; i < shoots; i++) {
    const x = x0 + (x1 - x0) * f.random(),
      near = Math.exp(-(((x - middle) / (0.42 * (x1 - x0))) ** 2)),
      fall = drop * (0.15 + 0.85 * near) * (0.25 + 0.75 * f.random()),
      swing = 0.7 * (f.random() - 0.5)
    const line: XYZ[] = []
    const m = 9,
      far = out + 0.12 + 0.25 * f.random()
    for (let k = 0; k <= m; k++) {
      const t = k / m
      const over = Math.min(1, t * 2.6)
      const down = Math.max(0, (t - 0.3) / 0.7)
      line.push([x + swing * t + 0.05 * Math.sin(5 * t + i), y + 0.3 * f.random() * Math.sin(over * Math.PI) * (0.4 + 0.6 * near) - fall * down ** 1.25, south - 0.1 + (far + 0.1) * Math.sin((over * Math.PI) / 2) + 0.05 * Math.sin(7 * t + 2 * i)])
    }
    f.use('leaf', 0x75694c, f.vary(0.2))
    f.tube(line, (t) => 0.006 * (1.2 - 0.8 * t), 4)
    const leaves = Math.round(34 + 70 * fall)
    for (let k = 0; k < leaves; k++) {
      const t = 0.12 + 0.88 * f.random(),
        s = Math.min(m - 0.001, t * m),
        i0 = Math.floor(s),
        p = line[i0].map((v, j) => v + (line[i0 + 1][j] - v) * (s - i0) + 0.15 * (f.random() - 0.5)) as unknown as XYZ
      f.leaf(p, new Vector(f.random() - 0.5, 0.2, 1), 0.036 * f.vary(0.45), [0x858c60, 0x717b50, 0x9a9b71, 0x626d45, 0xaaa384, 0xb09a86])
    }
  }
}

// Low wire hoops before the planted strip (A48005S, A48006S).
function hoops(f: Form, x0: number, x1: number, z: number) {
  const metal = () => f.use('metal', 0x5b5f58)
  const n = Math.round((x1 - x0) / 0.11),
    w = (x1 - x0) / n
  for (let i = 0; i < n; i++) {
    const x = x0 + (i + 0.5) * w
    metal()
    for (const e of both) f.bar([x - e * 1.5 * w, 0.02, z + e * 0.004], [x + e * 1.5 * w, 0.36, z + e * 0.004], 0.0055, 0.0055)
    const line: XYZ[] = []
    for (let k = 0; k <= 6; k++) {
      const a = (k / 6) * Math.PI
      line.push([x + 0.85 * w * Math.cos(a), 0.37 + 0.075 * Math.sin(a), z])
    }
    f.tube(line, 0.004, 4)
  }
  metal()
  for (const y of [0.1, 0.37]) f.bar([x0, y, z], [x1, y, z], 0.007, 0.007)
  for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / Math.max(1, Math.round((x1 - x0) / 1.7))) f.box(x, 0, z - 0.012, 0.03, 0.47, 0.03, 0.004)
}

// Folding chair of the park: two crossed iron frames, slats of varnished beech.
function foldingChair(f: Form, x: number, z: number, bearing: number) {
  f.at(x, 0, z, bearing, () => {
    f.use('metal', 0x5d4a3c)
    for (const e of both) {
      f.tube([[e * 0.19, 0.01, 0.22], [e * 0.19, 0.43, -0.13], [e * 0.185, 0.6, -0.2], [e * 0.18, 0.86, -0.245]], 0.0085, 6)
      f.tube([[e * 0.17, 0.01, -0.25], [e * 0.17, 0.43, 0.17]], 0.0085, 6)
    }
    for (const [y, d] of [[0.1, 0.145], [0.1, -0.18]]) f.bar([-0.18, y, d], [0.18, y, d], 0.011, 0.011)
    for (let i = 0; i < 6; i++) {
      f.use('wood', 0x8a5a36, f.vary(0.12))
      f.box(0, 0.435, 0.17 - i * 0.062, 0.42, 0.016, 0.052, 0.004)
    }
    for (const [y, d] of [[0.68, -0.205], [0.79, -0.226]]) {
      f.use('wood', 0x8a5a36, f.vary(0.12))
      f.at(0, y, d, 0, () => f.box(0, 0, 0, 0.42, 0.065, 0.016, 0.005), -0.16)
    }
  })
}
export const maghrebFrame = () =>
  new Matrix4().makeRotationY((-maghreb.bearing * Math.PI) / 180).setPosition(maghreb.x, 0, maghreb.z)
export function maghrebPavilion() {
  const f = new Form(142)
  frontWall(f)
  plainWalls(f)
  roofs(f)
  tunisia(f)
  barriers(f)
  algeria(f)
  hall(f)
  hallWindows(f)
  morocco(f)
  for (const x of [columns[0] - 1.9, columns[5] + 0.9]) hoops(f, x - (x > A ? 0 : 0.9), x + (x > A ? 6.5 : 1.2), south + 0.95)
  hoops(f, M + 2, east - 0.2, south + 0.95)
  // Iron chairs of the park, where the plates show them.
  for (const [x, z, turn] of [[M - 1.75, south + 0.75, 5], [97.6, 6.1, 200], [98.3, 5.4, 250], [97.1, 5.2, 120], [98.9, 6.2, 310]]) foldingChair(f, x, z, turn)
  return f
}
export function maghrebGreen() {
  const f = new Form(143)
  for (const [x, h] of [[T - 7.35, 1.2], [T - 4.9, 1.45], [T - 2.3, 1.2], [T + 2.55, 1.7], [T + 4.95, 2], [T + 7.3, 1.4]]) palm(f, x, south + 0.75, h)
  creeper(f, T - 3.1, T + 2.4, 4.55, 1.05, 80, 1.5, T - 0.9)
  creeper(f, M - 2.6, M + 4.4, 4.75, 0.95, 70, 0.75, M + 1.2)
  return f
}
// Pictures copied from the plates, hung on the walls above.
export function maghrebTiles() {
  const glaze = { glaze: true }
  const shape = (w: number, h: number, hx: number, hy: number): [number, number][] => [[-w, 0], [-hx, 0], [-hx, hy], [hx, hy], [hx, 0], [w, 0], [w, h], [-w, h]]
  painting('tunis-door', shape(1.3, 3.94, 1.08, 3.2), T, 0.035, south + 0.012, { tone: 0x3c4152, ...glaze })
  // Round both openings of a window, as one ring with a bridge.
  const [[a, b], [c, d]] = tiled.holes,
    w = tiled.w / 2,
    [lo, hi] = [tiled.low, tiled.high]
  const pane: [number, number][] = [[-w, 0], [w, 0], [w, tiled.h], [0, tiled.h], [0, hi], [c, hi], [d, hi], [d, lo], [c, lo], [c, hi - 0.001], [0, hi - 0.001], [0, hi - 0.002], [b, hi - 0.002], [b, lo], [a, lo], [a, hi], [-0.001, hi], [-0.001, tiled.h], [-w, tiled.h]]
  for (const e of both) painting('tunis-window', pane, T + e * tiled.out, tiled.y, south + 0.012, { tone: 0x3c4152, ...glaze })
  painting('maroc-door', [[-1.06, 0], [1.06, 0], [1.06, 3.3], [-1.06, 3.3]], M, 0.05, south - 0.06, { tone: 0x5f5f4c, ...glaze })
  painting('tunis-court', [[-1.55, 0], [1.55, 0], [1.55, 4.88], [-1.55, 4.88]], T, 0.1, patio.z0 + 0.02, { tone: 0xa08a70, oil: true })
  // Bands of Algeria's tiles.
  const p: number[] = [],
    uv: number[] = [],
    index: number[] = []
  const quad = (at: (u: number, v: number) => XYZ, u0: number, u1: number, v0: number, v1: number) => {
    const k = p.length / 3
    for (const [u, v] of [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]) {
      p.push(...at(u, v))
      // Whole tiles start from the lower left of each strip.
      uv.push((u - u0) / tilePitch, (v - v0) / tilePitch)
    }
    index.push(k, k + 1, k + 2, k, k + 2, k + 3)
  }
  const { z, half, foot, band } = porch,
    front = z + half + 0.012,
    h = tilePitch / 2
  const river = (u: number, v: number): XYZ => [u, v, front]
  quad(river, porchEnds[0], porchEnds[1], band[0], band[1])
  columns.forEach((x, i) => {
    const o = i === 0 ? -0.13 : i === 5 ? 0.13 : 0
    // Round the corner the pilaster stands at the very edge.
    quad(river, x + o * 0 - h, x + o * 0 + h, foot + 0.02, band[0])
  })
  for (const [x, s] of [[porchEnds[0] - 0.012, -1], [porchEnds[1] + 0.012, 1]] as const) {
    const end = (u: number, v: number): XYZ => [x, v, s < 0 ? south + u : z + half - u]
    const long = z + half - south
    quad(end, 0, long, band[0], band[1])
    const c = s < 0 ? long - half : half
    quad(end, c - h, c + h, foot + 0.02, band[0])
  }
  paper('algerie-tile', p, uv, index, { tone: 0x4a3a36, ...glaze })
}
