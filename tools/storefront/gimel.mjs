// Three fronts opposite Delza, on the avenue side of the bridge: Gimel (12), Duranton
// (10) and the white one (14). Everything is read from A45530, straightened in
// gimel_prints.py, and Duranton also from the postcard Blog-Dufrene.
//   node tools/storefront/gimel.mjs
import { readFileSync } from 'node:fs'
import { CatmullRomCurve3, ExtrudeGeometry, Path, Shape } from 'three'
import { TessellateModifier } from 'three/examples/jsm/modifiers/TessellateModifier.js'
import { V } from './cloth.mjs'
import { capsule, egg } from './figure.mjs'
import { mannequins } from './mannequin.mjs'
import { on, pose, stock } from './parts.mjs'
import { cobbler, curve } from './shoes.mjs'
import { fronts, gimelScale } from '../../src/gimelPlan.ts'

const kit = stock(new URL('./gimel.json', import.meta.url))
const { parts, part, grid, box, tube, bake } = kit
const { bust } = mannequins(kit, { floor: 0.5 })
const { pump } = cobbler(kit)
const outlines = JSON.parse(readFileSync(new URL('./gimel-outlines.json', import.meta.url)))
const mix = (a, b, t) => a + (b - a) * t
const ease = (t) => t * t * (3 - 2 * t)

// Each shop is drawn in its own frame, x in units of its bay, and then set beside Gimel.
const shift = (from, { x, y, scale }) => {
  for (const g of parts.slice(from)) for (const p of g.p) p.set(p.x * scale + x, p.y + y, p.z)
}
// A flat board with holes, its face at z.
function board(
  outline,
  holes,
  z,
  thick,
  region,
  { finish = 'goods', tint = 1, bevel = 0, start = 0, card = false, fill = 0 } = {},
) {
  const shape = new Shape(outline.map(([x, y]) => V(x, y, 0)))
  for (const h of holes)
    shape.holes.push(h instanceof Path ? h : new Path(h.map(([x, y]) => V(x, y, 0))))
  // Small triangles, so that the shade in the corners stays in the corners.
  const g = new TessellateModifier(0.3, 9).modify(
    new ExtrudeGeometry(shape, {
      depth: thick,
      bevelEnabled: bevel > 0,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 1,
      curveSegments: 14,
    }),
  )
  const o = part(finish, region, { tint, fill })
  const [left, right] = [0, 1].map((k) => (k ? Math.max : Math.min)(...outline.map(([x]) => x)))
  const [low, high] = [0, 1].map((k) => (k ? Math.max : Math.min)(...outline.map(([, y]) => y)))
  // The grain of a narrow board keeps its size. A wide one takes the whole print.
  const across = Math.max(right - left, 0.98)
  const { position, normal } = g.attributes
  for (let i = 0; i < position.count; i += 3)
    o.f(
      ...[i, i + 1, i + 2].map((k) => {
        const [x, y] = [position.getX(k), position.getY(k)]
        const spot = card
          ? [(x - left) / (right - left), (y - low) / (high - low)]
          : [
              Math.min(1, start * (1 - (right - left) / across) + (x - left) / across),
              Math.min(1, Math.max(0, y / 3.7)),
            ]
        return o.v(x, y, position.getZ(k) + z - thick, ...spot, 1, V(normal.getX(k), normal.getY(k), normal.getZ(k))) // prettier-ignore
      }),
    )
  o.done()
}
const rect = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]] // prettier-ignore

// ---- Gimel -----------------------------------------------------------------------
{
  // A point of the straightened front, 250 to the unit.
  const X = (px) => px / 250 - 2.15,
    Y = (py) => 0.2 + (862 - py) / 250
  const face = 0.02
  // Stained boards, all in one plane: a sill, a post, the wall round the door.
  for (const [x0, x1, y0, y1, start] of [
    [X(0), X(565), 0.2, Y(786), 0],
    [X(565), X(652), 0.2, Y(150), 0.3],
    [X(652), X(984), Y(318), Y(150), 0.8],
    [X(984), 2.15, 0.2, Y(150), 0.05],
    [X(0), X(0) + 0.012, Y(786), Y(150), 0.5],
    [X(0) + 0.012, X(565), Y(150) - 0.012, Y(150), 0.5],
  ])
    board(rect(x0, x1, y0, y1), [], face, 0.05, 'boards', { start })
  // The door stands a hand back in its frame.
  board(rect(X(652), X(984), 0.215, Y(318)), [rect(X(694), X(950), Y(652), Y(346))], face - 0.045, 0.045, 'boards', { tint: 0.92, start: 0.6 }) // prettier-ignore
  for (const [x0, x1, y0, y1] of [
    [X(652), X(660), 0.2, Y(318)],
    [X(976), X(984), 0.2, Y(318)],
    [X(652), X(984), Y(318), Y(308)],
  ])
    box(
      pose((x0 + x1) / 2, y0, face - 0.01),
      x1 - x0,
      y1 - y0,
      0.05,
      'boards',
      'boards',
      0.004,
      'goods',
      0.7,
    )
  // A rail across the lower door, and one bead round the great pane.
  box(pose((X(694) + X(950)) / 2, Y(730), face - 0.042), X(950) - X(694), 0.012, 0.014, 'boards', 'boards', 0.003, 'goods', 0.6) // prettier-ignore
  box(pose((X(0) + X(565)) / 2, Y(790), face + 0.004), X(565) - X(0), 0.032, 0.035, 'boards', 'boards', 0.005, 'goods', 1.12) // prettier-ignore
  tube([V(X(659) + 0.03, Y(585), face - 0.035), V(X(659) + 0.03, Y(585), face + 0.01), V(X(659) + 0.03, Y(612), face + 0.01)], 0.008, 'white', { finish: 'gloss', sides: 7 }) // prettier-ignore

  // White cut-outs, each traced. They lie on the boards or on the panes.
  const sheets = { bill: face, post: face, hour: face, scroll: face, moon: face - 0.045, label: face - 0.045, glass: face - 0.075, pane: -0.012, ticket: -0.012, bud: 0.052, drop: 0.052 } // prettier-ignore
  // The two on the sign cast a shadow. They are carved things, not paper.
  const solid = (name) => name === 'bud' || name === 'drop'
  const cards = ['bill', 'post', 'scroll', 'moon', 'hour', 'bud', 'drop']
  for (const [name, z] of Object.entries(sheets))
    for (const outline of outlines[name]) board(outline, [], z + 0.004, solid(name) ? 0.03 : 0.003, name === 'glass' ? 'aqua' : cards.includes(name) ? name : 'white', { bevel: solid(name) ? 0.007 : 0.001, card: cards.includes(name) }) // prettier-ignore

  // The room: a boarded floor at the sill, and dark cloth round it.
  const deep = 1.5
  box(pose(X(282), Y(786) - 0.02, -deep / 2 - 0.03), X(565) - X(0), 0.02, deep, 'floor', 'floor', 0.002)
  for (const [a, b] of [
    [
      [X(0) + 0.01, -0.03],
      [X(0) + 0.01, -deep],
    ],
    [
      [X(0) + 0.01, -deep],
      [X(640), -deep],
    ],
    [
      [X(640), -deep],
      [X(640), -0.03],
    ],
  ]) {
    const o = part('cloth', 'dark', { tint: 0.9, fill: 0.02 })
    const l = Math.hypot(b[0] - a[0], b[1] - a[1])
    const n = Math.round(l * 26)
    grid(o, n, 3, (u, v) => {
      const w = 0.014 * Math.sin(u * l * 41 + 0.8 * Math.sin(u * l * 9)) * (0.7 + 0.3 * v)
      const [dx, dz] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
      return [mix(a[0], b[0], u) - dz * w, mix(Y(150), Y(786), v), mix(a[1], b[1], u) + dx * w]
    }, (u, v) => [u * l * 2, v * 4]) // prettier-ignore
    o.done()
  }
  box(pose(X(320), Y(150), -deep / 2), X(640) - X(0), 0.02, deep, 'dark')

  // The flowered cloth hangs over a rail behind the figure, its foot on the boards.
  {
    const [x0, x1, y0, y1, z] = [X(238), X(468), Y(786) + 0.03, Y(402), -0.62]
    const o = part('cloth', 'flowers', { tint: 1.05, fill: 0.1 })
    grid(o, 90, 40, (u, v) => {
      const fold = 0.028 * Math.sin(u * 27 + 1.1 * Math.sin(3 * v)) + 0.012 * Math.sin(u * 61 + 2 * v)
      const side = 0.03 * Math.sin(v * 3) * (u - 0.5)
      return [mix(x0, x1, u) + side, mix(y1, y0, v) + 0.012 * Math.sin(u * 9) * (1 - v), z + fold * (0.35 + 0.65 * v) + 0.05 * v] // prettier-ignore
    }, (u, v) => [u, v * 0.98 + 0.01]) // prettier-ignore
    o.done()
    tube([V(x0 - 0.05, y1 + 0.004, z), V(x1 + 0.05, y1 + 0.004, z)], 0.008, 'boards', { sides: 7 })
    for (const x of [x0 - 0.04, x1 + 0.04]) tube([V(x, y1, z), V(x, Y(786), z)], 0.008, 'boards', { sides: 7 }) // prettier-ignore
  }

  // A half figure in white with a cape of rust cloth and a white ribbon at her head. No
  // face shows in the photograph, so she looks into the shop.
  {
    const s = 1 / fronts.gimel.scale
    const from = parts.length
    const f = pose(0, 0.02, 0, 0, 2.3)
    const look = on(f, -0.004, 1.105, 0.03, 0.14, 0.2)
    const chest = [egg(V(0, 0.77, 0), V(0.165, 0.13, 0.1)), capsule(V(-0.1, 0.835, -0.012), V(0.1, 0.835, -0.012), 0.04)] // prettier-ignore
    bust(look, f, chest, { base: V(0, 0.83, -0.01), low: V(-0.21, 0.66, -0.15), high: V(0.21, 1.1, 0.15), hair: 'hair', sheen: 'goods', knot: true, small: true }) // prettier-ignore
    const o = part('cloth', 'rust', { frame: f, tint: 1.1, fill: 0.14 })
    grid(o, 132, 30, (u, v) => {
      const a = mix(0.16, 2 * Math.PI - 0.16, u)
      const bend = (Math.min(1, v * 4) * Math.PI) / 2,
        hang = Math.max(0, (v - 0.25) / 0.75)
      const out = 0.054 + 0.158 * Math.sin(bend) + 0.09 * hang
      // Folds start at the shoulder, each at its own height, and no two are alike.
      const b = 9 * a + 2.1 * Math.sin(a + 0.7) + 1.3 * Math.sin(3 * a)
      const begin = 0.16 + 0.14 * Math.sin(2.3 * a + 1) ** 2
      const pleat = 0.032 * ease(Math.max(0, (v - begin) / (1 - begin))) * (0.6 + 0.4 * Math.sin(2 * a + 2)) * (Math.sin(b) + 0.35 * Math.sin(2 * b + 1)) + 0.004 * v * Math.sin(31 * a) // prettier-ignore
      const flat = 0.66 + 0.1 * v
      const drop = 1.012 - 0.112 * (1 - Math.cos(bend)) - 0.405 * hang
      return [(out + pleat) * Math.sin(a), drop, (out + pleat) * flat * Math.cos(a)]
    }, (u, v) => [u * 4, v]) // prettier-ignore
    o.done()
    tube(Array.from({ length: 41 }, (_, i) => {
      const a = mix(0.16, 2 * Math.PI - 0.16, i / 40)
      return V(0.054 * Math.sin(a), 1.013, 0.038 * Math.cos(a)).applyMatrix4(f)
    }), 0.007, 'rust', { finish: 'cloth', sides: 6 }) // prettier-ignore
    const r = part('cloth', 'white', { tint: 1, fill: 0.2 })
    grid(r, 26, 4, (u, v) => {
      const [x, y, z] = [-0.075 - 0.05 * Math.sin(u * 2.2) + 0.012 * Math.sin(u * 8), 1.2 - 0.235 * u, 0.085 + 0.05 * u]
      return [x + (v - 0.5) * 0.034, y, z + 0.01 * Math.sin(u * 11 + v)]
    }, (u, v) => [u, v]) // prettier-ignore
    r.done()
    for (const g of parts.slice(from)) for (const p of g.p) p.set(p.x * s + X(338), p.y, p.z - 0.33)
  }

  // Behind the door a pale curtain, drawn to the right and down to a point.
  {
    const o = part('cloth', 'curtain', { tint: 1.12, fill: 0.2 })
    grid(o, 60, 34, (u, v) => {
      const t = ease(v) * 0.55 + 0.45 * v
      const foot = [mix(900, 946, u), mix(604, 648, u ** 0.6)]
      const head = [mix(703, 952, u), 344]
      const px = mix(head[0], foot[0], t ** (1.25 - 0.4 * u)),
        py = mix(head[1], foot[1], v)
      const fold = 0.016 * Math.sin(u * 30 + 2.2 * v) + 0.008 * Math.sin(u * 63 - 3 * v)
      return [X(px), Y(py), face - 0.13 + fold * (1 - 0.35 * v)]
    }, (u, v) => [u * 2, v * 2]) // prettier-ignore
    o.done()
    tube([V(X(700), Y(343), face - 0.13), V(X(955), Y(343), face - 0.13)], 0.006, 'pale', { sides: 6 })
  }
  // Nothing can be made out behind it.
  box(pose((X(694) + X(950)) / 2, Y(660), -0.42), X(960) - X(684), Y(330) - Y(660), 0.02, 'dark')
  for (const x of [X(684), X(960)]) box(pose(x, Y(660), -0.22), 0.02, Y(330) - Y(660), 0.38, 'dark')
}

// ---- Duranton ----------------------------------------------------------------------
{
  const from = parts.length
  const { width, high } = fronts.duranton
  const X = (px) => (px / 902 - 0.5) * width,
    Y = (py) => 0.2 + ((875 - py) / 875) * high
  // Slim pale things, some in pairs, on two rails, and more on the boards. All that hang
  // slope alike, and the long ones measure 24 cm. So they are read as shoes, held by the
  // heel. Their cut is not to be seen, and stays the plainest of the time.
  const slipper = (px, y, z, down, turn, tint = 1.05) =>
    pump(on(pose(X(px), y, z, down, turn), 0, -0.04, -0.01), {
      h: 0.052,
      top: curve([[-0.112, 0.112], [-0.085, 0.104], [-0.045, 0.082], [-0.01, 0.062], [0.02, 0.054], [0.042, 0.058], [0.052, 0.09]]), // prettier-ignore
      region: 'kid',
      lining: 'white',
      tint,
    })
  for (const [y, z] of [
    [Y(520), -0.62],
    [Y(603), -0.5],
    [Y(712), -0.42],
  ])
    // prettier-ignore
    tube([V(-width / 2 + 0.06, y + 0.03, z - 0.08), V(width / 2 - 0.06, y + 0.03, z - 0.08)], 0.007, 'pale', { finish: 'gloss', sides: 6 })
  const floor = Y(752)
  box(pose(0, floor - 0.02, -0.72), width - 0.1, 0.02, 1.36, 'floor')
  slipper(232, Y(499), -0.62, 0.45, 1.45, 1.2)
  for (const px of [318, 362]) slipper(px, Y(497), -0.62, 0.45, 0.35)
  slipper(480, Y(508), -0.64, 0.4, -0.1, 0.9)
  slipper(238, Y(586), -0.5, 0.38, 1.45, 0.92)
  slipper(368, Y(592), -0.5, 0.3, 0.5, 1.25)
  slipper(440, Y(701), -0.42, 0.2, 0.6)
  slipper(508, Y(701), -0.42, 0.2, -0.5)
  // A low heap of pale stuff and an open book or box on the boards.
  const o = part('cloth', 'kid', { tint: 0.85, fill: 0.05 })
  grid(o, 60, 14, (u, v) => {
    const heap = 0.045 * Math.sin(Math.PI * v) ** 0.6 * (0.75 + 0.35 * Math.sin(u * 11) + 0.2 * Math.sin(u * 27 + 5 * v)) * Math.sin(Math.PI * u) ** 0.3 // prettier-ignore
    return [mix(X(180), X(585), u), floor + 0.002 + heap, mix(-0.62, -0.18, v)]
  }, (u, v) => [u * 4, v]) // prettier-ignore
  o.done()
  for (const s of [-1, 1])
    box(on(pose(X(692), floor + 0.05, -0.4, 0, 0.3), s * 0.17, 0, 0, 0, 0, s * 0.2 - 0.12), 0.34, 0.012, 0.3, 'pale', 'white', 0.003, 'goods', 0.8) // prettier-ignore
  // A pale frame with a round head and one rail stands at the left corner, in A45530 and
  // on the postcard. What it carried is not known. It keeps its outline.
  {
    const [x, foot, head] = [X(58), 0.7, Y(372)]
    const arch = (r) => [
      [x - r, foot],
      ...Array.from({ length: 17 }, (_, i) => {
        const a = Math.PI * (1 - i / 16)
        return [x + r * Math.cos(a), head - 0.13 + r * Math.sin(a)]
      }),
      [x + r, foot],
    ]
    board([...arch(0.13), ...arch(0.088).reverse()], [], 0.1, 0.026, 'white', { bevel: 0.002 })
    box(pose(x, head - 0.21, 0.088), 0.2, 0.03, 0.018, 'white')
    box(pose(x, foot, 0.08), 0.2, head - 0.13 - foot, 0.008, 'grey', 'grey', 0.002, 'goods', 0.8)
  }

  // The name across the shade, L. Duranton, in a rising hand with a stroke under it. The
  // letters are faint. Their places, sizes and slant are measured. Their form is that of
  // an ordinary round hand, broad where the pen goes down.
  const { top, drop, reach, half } = fronts.shade
  const long = Math.hypot(drop, reach)
  // x and y as fractions of the shade, from its upper left corner.
  // The curve of the taut cloth, a centimetre under the letters (src/awningCloth.ts).
  const sail = (u, t) => {
    const fold =
      (Math.sin(u * 31 + t) + 0.62 * Math.cos(51 * u + 1.2 * t) + 0.38 * Math.sin(65 * u - 2 * t)) *
      Math.sin(Math.PI * u)
    return -t - 4 * t * (1 - t) * (0.019 + 0.023 * (0.5 - Math.abs(u - 0.5)) + 0.012 * fold)
  }
  const cloth = (x, y) =>
    V((x - 0.5) * 2 * half, top + drop * sail(x, y) + 0.03, 0.054 + reach * y + 0.012)
  // Points on the shade 1400 wide and 560 deep.
  const pen = (points) => {
    const o = part('goods', 'ink', { tint: 0.8 })
    const path = new CatmullRomCurve3(points.map(([x, y]) => V(x / 1400, y / 560, 0)))
    const at = path.getSpacedPoints(9 * points.length)
    const rows = at.map((p, i) => {
      const [a, b] = [at[Math.max(0, i - 1)], at[Math.min(at.length - 1, i + 1)]]
      const [dx, dy] = [(b.x - a.x) * 2 * half, (b.y - a.y) * long]
      const l = Math.hypot(dx, dy) || 1
      const end = Math.min(1, 0.4 + Math.min(i, at.length - 1 - i) / 6)
      const w = (0.014 + 0.03 * Math.max(0, (dy - 0.3 * dx) / l) ** 1.5) * end
      return [-0.5, 0.5].map((s) => {
        const q = cloth(p.x - (s * w * dy) / l / (2 * half), p.y + (s * w * dx) / l / long)
        return o.v(q.x, q.y, q.z, 0.5 + s * 0.4, 0.3 + (0.4 * i) / at.length)
      })
    })
    for (let i = 1; i < rows.length; i++) o.f(rows[i - 1][1], rows[i][1], rows[i][0], rows[i - 1][0])
    o.done()
  }
  // Letters in heights of a small letter, set along a rising line.
  const write = (x, y, size, points) =>
    pen(points.map(([a, b]) => [x + size * (a + 0.42 * b), y - size * (b + 0.156 * a)]))
  write(60, 322, 88, [[1, 2], [0.95, 2.45], [0.65, 2.55], [0.5, 2], [0.55, 1.1], [0.42, 0.35], [0.1, 0.02], [-0.12, 0.14], [0.05, 0.3], [0.45, 0.12], [0.95, -0.06], [1.45, 0.25]]) // prettier-ignore
  write(258, 298, 60, [
    [-0.06, 0.12],
    [0, 0],
    [0.04, -0.1],
  ])
  write(455, 292, 68, [[0.45, 2.25], [0.42, 1.4], [0.32, 0.45], [0.02, 0.06], [-0.22, 0.2], [0, 0.34], [0.5, 0.06], [1.15, 0], [1.8, 0.5], [1.95, 1.35], [1.5, 2.2], [0.65, 2.5], [-0.1, 2.2], [-0.25, 1.75]]) // prettier-ignore
  write(655, 262, 64, [
    ...[[0, 0.6], [0.22, 1], [0.24, 0.3], [0.48, 0], [0.82, 0.35], [0.94, 1], [0.94, 0.3], [1.14, 0], [1.4, 0.4]],
    ...[[1.58, 1.12], [1.74, 0.94], [1.98, 0.96], [1.97, 0.3], [2.14, 0], [2.36, 0.3]],
    ...[[2.95, 0.98], [2.7, 0.98], [2.46, 0.5], [2.62, 0], [2.95, 0.35], [3.12, 1], [3.11, 0.3], [3.29, 0], [3.52, 0.4]],
    ...[[3.68, 1], [3.72, 0.45], [3.7, 0], [3.82, 0.6], [4.1, 1], [4.24, 0.78], [4.22, 0.25], [4.38, 0], [4.62, 0.5]],
    ...[[4.88, 1.9], [4.86, 1], [4.86, 0.25], [5.02, 0], [5.26, 0.35]],
    ...[[5.62, 1], [5.36, 0.6], [5.48, 0.02], [5.8, 0.25], [5.86, 0.8], [5.64, 1], [5.76, 0.8], [6.08, 0.84]],
    ...[[6.28, 1], [6.32, 0.45], [6.3, 0], [6.42, 0.6], [6.7, 1], [6.84, 0.78], [6.82, 0.25], [7, 0], [7.35, 0.35]],
  ]) // prettier-ignore
  write(655, 262, 64, [
    [4.55, 1.3],
    [4.9, 1.36],
    [5.3, 1.4],
  ])
  pen([[330, 480], [600, 402], [860, 326], [1120, 252]]) // prettier-ignore
  shift(from, fronts.duranton)
}

// ---- The white front ------------------------------------------------------------------
{
  const from = parts.length
  const { half } = fronts.white
  const X = (px) => half - (735 - px) / 350,
    Y = (py) => 0.2 + (1260 - py) / 350
  const hole = (x0, x1, y0, y1) => rect(X(x0), X(x1), Y(y1), Y(y0))
  // The photograph shows the right half, out to the middle. The left mirrors it. Inferred.
  const twin = (px) => 2 * 51 - px
  // Low down a round light goes behind each post. Its corner is a quarter of a circle.
  const round = (at) => {
    const steps = Array.from({ length: 17 }, (_, i) => (i / 16) * (Math.PI / 2))
    const edge = steps.map((a) => [X(at(255 + 137 * Math.cos(a))), Y(956 + 126 * Math.sin(a))])
    return new Path([[X(at(255)), Y(956)], ...edge].map(([x, y]) => V(x, y, 0)))
  }
  const both = [(px) => px, twin]
  board(
    rect(-half, half, 0.2, 3.66),
    both.flatMap((at) => [
      hole(at(66), at(214), 104, 526),
      hole(at(66), at(196), 556, 930),
      hole(at(66), at(188), 956, 1080),
      hole(at(274), at(576), 104, 526),
      hole(at(266), at(560), 556, 930),
      round(at),
    ]),
    0,
    0.07,
    'paint',
    { finish: 'gloss', bevel: 0.003, fill: 0.72 },
  )
  const bar = (x0, x1, y0, y1, z, d) => {
    for (const at of both)
      box(pose((X(at(x0)) + X(at(x1))) / 2, Y(y1), z - d / 2), X(x1) - X(x0), Y(y0) - Y(y1), d, 'paint', 'paint', 0.004, 'gloss') // prettier-ignore
  }
  for (const y of [208, 317, 426]) {
    bar(66, 214, y - 6, y + 6, -0.012, 0.03)
    bar(274, 576, y - 6, y + 6, -0.012, 0.03)
  }
  for (const x of [375, 478]) bar(x - 7, x + 7, 104, 526, -0.008, 0.034)
  // The broad post stands out, and so do the rails and the stile at the right.
  bar(216, 270, 92, 1240, 0.03, 0.04)
  bar(51, 590, 530, 552, 0.022, 0.03)
  bar(51, 640, 932, 953, 0.03, 0.04)
  bar(588, 634, 92, 932, 0.018, 0.03)
  bar(652, 722, 20, 1240, 0.026, 0.04)
  bar(51, 722, 18, 84, 0.034, 0.05)
  // A white board closes the lower part of the right light.
  board(rect(X(262), X(564), Y(932), Y(746)), [], -0.028, 0.008, 'white', { tint: 0.9, fill: 0.5 })
  // A cord with a weight hangs from the shade box beside the stile.
  tube([V(X(706), Y(110), 0.05), V(X(688), Y(300), 0.055), V(X(664), Y(522), 0.05)], 0.004, 'leather', { finish: 'cloth', sides: 5 }) // prettier-ignore
  tube([V(X(664), Y(520), 0.05), V(X(661), Y(540), 0.05), V(X(660), Y(560), 0.05)], (t) => 0.008 + 0.018 * Math.sin(Math.PI * Math.min(1, t * 1.2 + 0.1)), 'leather', { finish: 'cloth', sides: 8 }) // prettier-ignore
  shift(from, fronts.white)
}

for (const g of parts) for (const p of g.p) p.x += fronts.gimel.offset
bake(new URL('../../src/gimel.bin', import.meta.url), {
  finishes: ['gloss', 'goods', 'wax', 'cloth'],
  scale: gimelScale,
  cell: 0.03,
  low: V(-8.4, 0, -1.8),
  dims: [560, 130, 104],
  below: () => false,
})
