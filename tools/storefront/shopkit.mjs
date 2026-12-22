// Fronts and fittings for the bridge shops that no photograph shows. Each shop
// is one file of its own in tools/storefront/boutiques and one design in
// docs/places/bridge-shop-designs.md.
import { CatmullRomCurve3, ShapeUtils, Vector2 } from 'three'
import { V } from './cloth.mjs'
import { forge, lerp, tau } from './forge.mjs'
import { on, pose, stock } from './parts.mjs'

export { V, lerp, on, pose, tau }

// A convex outline cut into strips at every multiple of step along one axis.
function slices(path, axis, step) {
  const at = path.map((p) => p[axis])
  const from = Math.floor(Math.min(...at) / step + 1e-6),
    to = Math.ceil(Math.max(...at) / step - 1e-6)
  const cut = (list, limit, sign) =>
    list.flatMap((p, i) => {
      const q = list[(i + 1) % list.length]
      const a = sign * (p[axis] - limit),
        b = sign * (q[axis] - limit)
      const cross = a * b < 0 ? [[0, 1].map((k) => lerp(p[k], q[k], a / (a - b)))] : []
      return a >= 0 ? [p, ...cross] : cross
    })
  const strips = []
  for (let k = from; k < to; k++) {
    const strip = cut(cut(path, k * step, 1), (k + 1) * step, -1)
    if (strip.length > 2) strips.push(strip)
  }
  return strips
}

export const mirror = (profile, k, lift = 0) => profile.map(([r, y]) => [Math.max(0, r - k), y + lift])
export function shapes({ part }) {
  // A turned or pressed wall. The profile runs up the outside from the foot, and
  // down the inside where the piece is open. n squares its plan, sx and sz widen it.
  function vessel(frame, profile, region, o = {}) {
    const { sx = 1, sz = 1, n = 2, sides = 34, finish = 'glaze', tint = 1, turns = 2, tall = 0.12 } = o
    const { hard = false, cut = () => 1, span, flat } = o
    const line = hard
      ? profile
      : new CatmullRomCurve3(
          profile.map(([r, y]) => V(r, y, 0)),
          false,
          'centripetal',
        )
          .getSpacedPoints(Math.max(18, profile.length * 4))
          .map((p) => [Math.max(p.x, 0.0004), p.y])
    let run = 0
    const total = line.reduce(
      (d, p, i) => d + (i ? Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) : 0),
      0,
    )
    const p = part(finish, region, { frame, tint })
    const rows = line.map(([r, y], j) => {
      if (j) run += Math.hypot(r - line[j - 1][0], y - line[j - 1][1])
      return Array.from({ length: sides + 1 }, (_, i) => {
        const a = (tau * i) / sides,
          c = Math.cos(a),
          d = Math.sin(a)
        const q = (r * cut(a, y)) / (Math.abs(c) ** n + Math.abs(d) ** n) ** (1 / n)
        return flat
          ? p.v(q * c * sx, y, q * d * sz, (q * c) / 0.3, (q * d) / 0.3)
          : p.v(q * c * sx, y, q * d * sz, (turns * i) / sides, span ? 1 - run / total : run / tall)
      })
    })
    for (let j = 1; j < rows.length; j++)
      for (let i = 0; i < sides; i++) p.f(rows[j - 1][i], rows[j][i], rows[j][i + 1], rows[j - 1][i + 1])
    p.done()
  }

  function ball(p, x, y, z, r, sides = 8, rings = 5) {
    const rows = Array.from({ length: rings + 1 }, (_, j) => {
      const b = -Math.PI / 2 + (Math.PI * j) / rings
      return Array.from({ length: sides + 1 }, (_, i) => {
        const a = (tau * i) / sides
        return p.v(
          x + r * Math.cos(b) * Math.cos(a),
          y + r * Math.sin(b),
          z + r * Math.cos(b) * Math.sin(a),
          i / sides,
          j / rings,
        )
      })
    })
    for (let j = 1; j <= rings; j++)
      for (let i = 0; i < sides; i++) p.f(rows[j - 1][i], rows[j][i], rows[j][i + 1], rows[j - 1][i + 1])
  }

  return { vessel, ball }
}

// The clear opening of a plain bay, inside the iron edge.
export const bay = { half: 1.78, ground: 0.222, head: 3.68, back: -1.5, glass: 0.01 }

export function boutique(atlas) {
  const s = stock(atlas)
  const f = forge(s)
  const { vessel, ball } = shapes(s)
  const { part, grid } = s
  // A long face needs a row of points wherever its print turns back.
  const box = (frame, w, h, d, side, face = side, bevel, finish, tint, print) =>
    s.box(frame, w, h, d, side, face, bevel, finish, tint, print ?? (Math.max(w, h, d) > 0.12 ? [0.3, 0.3] : undefined)) // prettier-ignore

  // A sheet with openings cut through it, in the plane of its frame. Its front
  // is at z = 0 and it runs back by depth. tile is the size of the print in metres.
  function plate(outline, holes, region, o = {}) {
    const {
      depth = 0.04,
      finish = 'stone',
      tile = 0.6,
      tint = 1,
      frame = pose(0, 0, 0),
      turn = false,
    } = o
    const { edge = region, edgeFinish = finish, edgeTint = tint * 0.85, bevel = 0.004 } = o
    const flat = (list) => list.map(([x, y]) => new Vector2(x, y))
    let outer = flat(outline)
    if (ShapeUtils.isClockWise(outer)) outer.reverse()
    const cuts = holes.map((h) => {
      const p = flat(h)
      return ShapeUtils.isClockWise(p) ? p : p.reverse()
    })
    // Fold the arris back a little so that it takes the light.
    const fold = (p, d) =>
      p.map((q, i) => {
        const a = p[(i + p.length - 1) % p.length],
          b = p[(i + 1) % p.length]
        const n1 = new Vector2(a.y - q.y, q.x - a.x).normalize(),
          n2 = new Vector2(q.y - b.y, b.x - q.x).normalize()
        const n = n1.clone().add(n2)
        return q.clone().addScaledVector(n, d / Math.max(0.4, 1 + n1.dot(n2)))
      })
    const rings = [outer, ...cuts],
      inner = rings.map((p) => fold(p, bevel))
    const face = part(finish, region, { frame, tint })
    const uv = (x, y) => (turn ? [y / tile, x / tile] : [x / tile, y / tile])
    // Cut the sheet at every repeat of the print, and finely enough for its shade.
    const cell = tile / Math.ceil(tile / 0.3)
    const all = inner.flat().map((p) => [p.x, p.y])
    const seen = new Map()
    const id = ([x, y]) => {
      const key = Math.round(x * 1e5) + ',' + Math.round(y * 1e5)
      if (!seen.has(key)) seen.set(key, face.v(x, y, 0, ...uv(x, y)))
      return seen.get(key)
    }
    for (const tri of ShapeUtils.triangulateShape(inner[0], inner.slice(1))) {
      const corners = tri.map((i) => all[i])
      for (const strip of slices(corners, 0, cell))
        for (const bit of slices(strip, 1, cell)) face.f(...bit.map(id))
    }
    face.done()
    rings.forEach((p, k) => {
      let run = 0
      p.forEach((q, i) => {
        const r = p[(i + 1) % p.length],
          a = inner[k][i],
          b = inner[k][(i + 1) % p.length],
          d = q.distanceTo(r)
        if (d < 1e-6) return
        const e = part(edgeFinish, edge, { frame, tint: edgeTint * 1.15 })
        const at = (u, z, v) => e.v(u.x, u.y, z, (run + v) / tile, -z / tile)
        e.f(at(q, -bevel, 0), at(r, -bevel, d), at(b, 0, d), at(a, 0, 0))
        e.done()
        const w = part(edgeFinish, edge, { frame, tint: edgeTint })
        const to = (u, z, v) => w.v(u.x, u.y, z, (run + v) / tile, -z / tile)
        w.f(to(q, -depth, 0), to(r, -depth, d), to(r, -bevel, d), to(q, -bevel, 0))
        w.done()
        run += d
      })
    })
  }
  // A metal or wooden lip along an outline.
  function lip(path, wide, high, region, { finish = 'bronze', tint = 1.2, frame, closed = true } = {}) {
    const o = part(finish, region, { frame, tint })
    const p = closed ? [...path, path[0]] : path
    const long = []
    for (let i = 1; i < p.length; i++) long.push(...f.line(p[i - 1], p[i], 0.3).slice(i > 1 ? 1 : 0))
    f.bar(o, long, wide / 2, high, 0.004, 0)
    o.done()
  }
  // Drawn cloth, gathered by hand.
  function curtain(x0, x1, y0, y1, z, region, o = {}) {
    const { folds = 9, deep = 0.02, tint = 1, tile = 0.4, frame, fill = 0, seed = 1 } = o
    const c = part('cloth', region, { tint, frame, fill })
    const wide = x1 - x0
    const nx = Math.round(wide * folds * 11)
    grid(
      c,
      nx,
      12,
      (u, v) => {
        const a =
          u * wide * folds * tau +
          1.6 * Math.sin(u * wide * 9 + seed) +
          0.9 * Math.sin(u * wide * 23 + 2 * seed) +
          0.35 * Math.sin(v * 3 + u * 9)
        const d = deep * (0.75 + 0.35 * Math.sin(u * wide * 13 + seed) + 0.25 * v)
        return [lerp(x0, x1, u), lerp(y1, y0, v), z + d * Math.sin(a)]
      },
      (u, v) => [(u * wide * 1.6) / tile, (v * (y1 - y0)) / tile],
    )
    c.done()
  }
  const quad = (frame, w, h, region, o = {}) => {
    const { finish = 'goods', tint = 1, tile, n = 6 } = o
    const p = part(finish, region, { frame, tint })
    const a = Math.max(1, Math.round(tile ? w / tile : 1)),
      b = Math.max(1, Math.round(tile ? h / tile : 1))
    const i = tile ? a * 4 : n,
      j = tile ? b * 4 : n
    grid(p, i, j, (u, v) => [(u - 0.5) * w, (1 - v) * h, 0], (u, v) => (tile ? [u * a, v * b] : [u, v])) // prettier-ignore
    p.done()
  }
  // Walls, floor and ceiling behind the front.
  function room({
    wall,
    floor,
    ceiling,
    side = wall,
    back = bay.back,
    half = 1.76,
    low = 0.24,
    high = 3.66,
    front = -0.12,
    tile = 0.34,
    sideTint = 0.9,
  }) {
    // prettier-ignore
    quad(pose(0, low, back), 2 * half, high - low, wall, { tile })
    for (const e of [-1, 1])
      quad(pose(e * half, low, (back + front) / 2, 0, -e * (Math.PI / 2)), front - back, high - low, side, { tile, tint: sideTint }) // prettier-ignore
    quad(pose(0, low, front, -Math.PI / 2), 2 * half, front - back, floor, { tile })
    quad(pose(0, high, back, Math.PI / 2), 2 * half, front - back, ceiling, { tile, tint: 0.8 })
  }
  // A framed or mounted picture, standing on its lower edge.
  function picture(frame, w, h, image, o = {}) {
    const {
      mount = 0.05,
      mat = 'paper',
      rail,
      thick = 0.018,
      deep = 0.02,
      finish = 'gloss',
      tint = 1,
    } = o
    const W = w + 2 * mount,
      H = h + 2 * mount
    if (rail) {
      for (const [x, y, a, b] of [
        [0, 0, W + 2 * thick, thick],
        [0, H + thick, W + 2 * thick, thick],
        [-(W + thick) / 2, thick, thick, H],
        [(W + thick) / 2, thick, thick, H],
      ])
        // prettier-ignore
        box(on(frame, x, y, deep / 2), a, b, deep, rail, rail, 0.003, 'gloss')
      quad(on(frame, 0, thick, 0.004), W, H, mat, { tint })
      quad(on(frame, 0, thick + mount, 0.0055), w, h, image, { finish, tint })
    } else {
      box(on(frame, 0, 0, 0), W, H, 0.004, mat, mat, 0.001, 'goods', tint)
      quad(on(frame, 0, mount, 0.0032), w, h, image, { finish, tint })
    }
  }
  // A closed book lying flat: boards, a rounded spine at -x and page edges.
  function book(frame, w, h, d, cover, pages = 'pages', tint = 1) {
    const b = Math.min(0.004, h * 0.14)
    box(on(frame, 0.004, b, 0), w - 0.012, h - 2 * b, d - 0.012, pages, pages, 0.001, 'goods')
    for (const y of [0, h - b]) box(on(frame, 0, y, 0), w, b, d, cover, cover, 0.0015, 'goods', tint)
    const o = part('goods', cover, { frame, tint: tint * 0.95 })
    grid(o, 1, 6, (u, v) => {
      const a = (v - 0.5) * Math.PI
      return [-w / 2 + 0.002 - 0.3 * h * Math.cos(a), h / 2 - (h / 2) * Math.sin(a), (u - 0.5) * d]
    }, (u, v) => [v * 0.3, u]) // prettier-ignore
    o.done()
  }
  return { ...s, ...f, box, vessel, ball, plate, lip, curtain, quad, room, picture, book }
}

// Outlines, listed anticlockwise from the lower left.
export const rect = (x0, x1, y0, y1) => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
]
export function octagon(cx, cy, w, h, c) {
  const [a, b] = [w / 2, h / 2]
  return [[-a + c, -b], [a - c, -b], [a, -b + c], [a, b - c], [a - c, b], [-a + c, b], [-a, b - c], [-a, -b + c]].map(([x, y]) => [cx + x, cy + y]) // prettier-ignore
}
export function smoothed(points, n) {
  const c = new CatmullRomCurve3(points.map(([x, y]) => V(x, y, 0)), false, 'centripetal') // prettier-ignore
  return c.getSpacedPoints(n).map((p) => [p.x, p.y])
}
// The same outline moved outwards by d. Listed anticlockwise.
export function offset(path, d) {
  return path.map((q, i) => {
    const a = path[(i + path.length - 1) % path.length],
      b = path[(i + 1) % path.length]
    const unit = (u, v) => {
      const l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1
      return [(v[1] - u[1]) / l, (u[0] - v[0]) / l]
    }
    const m = unit(a, q),
      n = unit(q, b),
      s = d / Math.max(0.35, 1 + m[0] * n[0] + m[1] * n[1])
    return [q[0] + s * (m[0] + n[0]), q[1] + s * (m[1] + n[1])]
  })
}
// Letters set by their own widths, in units of their height.
const widths = { ' ': 0.4, '.': 0.16, "'": 0.16, '-': 0.4, I: 0.2, J: 0.55, L: 0.58, E: 0.62, É: 0.62, È: 0.62, F: 0.6, S: 0.62, B: 0.68, P: 0.64, R: 0.68, T: 0.72, M: 0.95, O: 0.9, G: 0.88, C: 0.84, N: 0.76, A: 0.84, V: 0.8 } // prettier-ignore
export function spaced(word, high, { wide = 1, gap = 0.2 } = {}) {
  let x = 0
  const slots = [...word].map((c) => {
    const w = (widths[c] ?? 0.72) * high * wide
    const slot = [x, w]
    x += w + gap * high
    return slot
  })
  return { slots: (i) => slots[i], total: x - gap * high }
}

// The way each finish takes the light is the same in every one of these shops.
export function finish(s, name, finishes) {
  const smooth = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)
  }
  const relief = (n, kind) => {
    if (kind !== 'plate' && kind !== 'crystal') return 1
    const x = 2 * n.z * n.x,
      y = 2 * n.z * n.y,
      ahead = smooth(-0.5, 0.2, 2 * n.z * n.z - 1)
    const lamps = smooth(0.45, 0.6, y) * smooth(0.95, 0.8, y) * ahead
    const left = Math.exp(-(((x + 0.55) / 0.12) ** 2)) * smooth(-0.35, 0, y) * ahead
    const right = Math.exp(-(((x - 0.75) / 0.1) ** 2)) * ahead
    if (kind === 'crystal') return 0.5 + 0.7 * Math.max(0.55 * lamps, 0.9 * left, 0.45 * right)
    return 0.12 + 0.2 * smooth(-0.9, 0.5, y) + 0.8 * lamps + 0.95 * left + 0.35 * right
  }
  s.bake(new URL('../../src/boutiques/' + name + '.bin', import.meta.url), {
    relief,
    finishes,
    low: V(-1.95, 0.14, -1.6),
    dims: [178, 168, 92],
    below: (q) => q.y < 0.2 || q.z < bay.back - 0.03 || (q.z < -0.1 && Math.abs(q.x) > 1.79),
  })
}
