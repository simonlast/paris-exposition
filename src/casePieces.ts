import measured from './casesObjects.json' with { type: 'json' }

// Pieces in the round for the display cases of displayCases.ts. Sizes are read
// off the museums' photographs against the size that each museum gives. Links
// are in research/sources/bridge.json.
//
// Metres, from the middle of the foot of the piece. z points to the viewer.
type Vec = [number, number, number]
export type Material = 'silver' | 'lacquer' | 'card' | 'crystal' | 'wood' | 'body'
type Point = { p: Vec; n: Vec; uv?: [number, number]; shade?: number; tint?: Vec }
export type Draw = (out: Material, n: number, k: number, at: (a: number, b: number) => Point) => void
type Move = (p: Vec) => Vec
type Look = { uv?: (a: number, b: number) => [number, number]; shade?: number; tint?: Vec }

// Any smooth surface. The normal comes from the surface itself, `side` turns it.
function skin(
  draw: Draw,
  out: Material,
  n: number,
  k: number,
  at: (a: number, b: number) => Vec,
  side: number,
  look: Look & { fade?: (a: number, b: number) => number } = {},
) {
  const e = 0.002
  const facing = (a: number, b: number): Vec | undefined => {
    const [a0, a1, b0, b1] = [a - e, a + e, b - e, b + e].map((v) => Math.min(1, Math.max(0, v)))
    const [u0, u1, v0, v1] = [at(a0, b), at(a1, b), at(a, b0), at(a, b1)]
    const u = u1.map((q, i) => q - u0[i]),
      v = v1.map((q, i) => q - v0[i])
    const c = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
    const len = Math.hypot(...c)
    if (len > 1e-13) return c.map((q) => (side * q) / len) as Vec
  }
  // Where a surface closes to a point, a place beside it tells the way.
  const inward = (v: number) => (v < 0.5 ? v + 0.03 : v - 0.03)
  draw(out, n, k, (a, b) => {
    const normal =
      facing(a, b) ?? facing(a, inward(b)) ?? facing(inward(a), b) ?? facing(inward(a), inward(b))
    return {
      p: at(a, b),
      n: normal ?? [0, 0, side],
      uv: look.uv?.(a, b),
      shade: (look.shade ?? 1) * (look.fade?.(a, b) ?? 1),
      tint: look.tint,
    }
  })
}
// A place on a run of points, from its start at 0 to its end at 1.
function along<P extends readonly number[]>(run: readonly P[], t: number, closed = false): number[] {
  const n = closed ? run.length : run.length - 1
  const at = Math.min(n, Math.max(0, t * n)),
    i = Math.min(n - 1, Math.floor(at))
  const p = run[i],
    q = run[(i + 1) % run.length]
  return p.map((v, k) => v + (q[k] - v) * (at - i))
}
const mix = (a: number, b: number, t: number) => a + (b - a) * t
function block(draw: Draw, out: Material, low: Vec, high: Vec, look: Look = {}, move: Move = (p) => p) {
  for (let d = 0; d < 3; d++)
    for (const s of [0, 1]) {
      const u = (d + 1) % 3,
        v = (d + 2) % 3
      const n = [u, v].map((i) => Math.max(1, Math.min(8, Math.ceil((high[i] - low[i]) / 0.03))))
      skin(
        draw,
        out,
        n[0],
        n[1],
        (a, b) => {
          const p: Vec = [0, 0, 0]
          p[d] = s ? high[d] : low[d]
          p[u] = mix(low[u], high[u], a)
          p[v] = mix(low[v], high[v], b)
          return move(p)
        },
        s ? 1 : -1,
        look,
      )
    }
}

// Two arcs that meet in a point at each end: the plan of Puiforcat's silver.
type Lens = { from: number; to: number; deep: number }
function rim({ from, to, deep }: Lens, a: number, side: number): [number, number] {
  const half = (to - from) / 2
  const r = (half * half + deep * deep) / (2 * deep)
  const t = (a * 2 - 1) * Math.asin(Math.min(1, half / r))
  return [(from + to) / 2 + r * Math.sin(t), side * (r * Math.cos(t) - (r - deep))]
}
function wall(draw: Draw, low: Lens, high: Lens, y0: number, y1: number, inside = false, tint?: Vec) {
  for (const side of [-1, 1])
    skin(
      draw,
      'silver',
      32,
      6,
      (a, b) => {
        const l = rim(low, a, side),
          h = rim(high, a, side)
        return [mix(l[0], h[0], b), mix(y0, y1, b), mix(l[1], h[1], b)]
      },
      inside ? -side : side,
      { tint, fade: (_, b) => (inside ? 0.25 + 0.6 * b : 0.72 + 0.28 * Math.min(1, b * 9)) },
    )
}
function lid(draw: Draw, plan: Lens, y: number, tint?: Vec, shade = 1) {
  skin(
    draw,
    'silver',
    32,
    12,
    (a, b) => {
      const [x, z] = rim(plan, a, 1)
      return [x, y + 0.0016 * (1 - (b * 2 - 1) ** 2), z * (b * 2 - 1)]
    },
    -1,
    { tint, shade },
  )
}

// The silver service of 1925 with handles of optical glass. Centimetres along
// the piece, from the middle of its foot. The spout points to +x.
type Vessel = {
  tray: [number, number]
  foot: [number, number]
  rim: [number, number]
  // The glass on the lid, from end to end, and how high it stands.
  lid?: [number, number, number]
  tall: number
  deep: number
  // Of the side handle: outer edge above, at its widest and below, and the
  // widest point of the opening for the fingers.
  handle: [number, number, number, number]
  both?: boolean
  // The kettle stands on a box for its burner.
  box?: number
}
const service: Record<'coffee' | 'tea' | 'sugar' | 'cream' | 'kettle', Vessel> = {
  coffee: {
    tray: [-9.35, 6.8],
    foot: [-5.6, 5.6],
    rim: [-5.94, 6.76],
    lid: [-5.7, 5.5, 2.9],
    tall: 12.4,
    deep: 3.1,
    handle: [-9.7, -10.96, -9, -7.75],
  },
  tea: {
    tray: [-10.3, 7.4],
    foot: [-5.9, 5.9],
    rim: [-5.95, 7.27],
    lid: [-5.8, 5.6, 3.3],
    tall: 8.7,
    deep: 3.25,
    handle: [-9.95, -11, -10.05, -7.6],
  },
  sugar: {
    tray: [-7.5, 7.5],
    foot: [-5.3, 5.3],
    rim: [-5.35, 5.35],
    lid: [-5.1, 5.1, 2.7],
    tall: 7.6,
    deep: 3.1,
    handle: [-7.4, -8.3, -7, -6.6],
    both: true,
  },
  cream: {
    tray: [-6, 3.9],
    foot: [-3.3, 3.3],
    rim: [-3.5, 3.5],
    tall: 6.9,
    deep: 1.95,
    handle: [-6.1, -7.1, -6, -4.9],
  },
  kettle: {
    tray: [-11.7, 9.5],
    foot: [-7, 6.8],
    rim: [-7, 9.5],
    lid: [-6.9, 7.9, 3.6],
    tall: 14.3,
    deep: 4.5,
    handle: [-11.5, -13.4, -11.5, -8.4],
    box: 4.2,
  },
}
const cm = 0.01
function vessel(draw: Draw, v: Vessel, move: Move) {
  const put: Draw = (out, n, k, at) =>
    draw(out, n, k, (a, b) => {
      const q = at(a, b)
      const zero = move([0, 0, 0])
      return { ...q, p: move(q.p), n: move(q.n).map((c, i) => c - zero[i]) as Vec }
    })
  const deep = v.deep * cm
  const base = (v.box ?? 0) * cm + 0.0045
  block(put, 'silver', [v.tray[0] * cm, 0, -deep], [v.tray[1] * cm, base, deep])
  if (v.box) {
    // The key of the burner, and its two screws.
    block(
      put,
      'silver',
      [v.tray[0] * cm - 0.012, base - 0.012, 0.012],
      [v.tray[0] * cm, base - 0.009, 0.015],
    )
    block(
      put,
      'silver',
      [v.tray[0] * cm - 0.009, base - 0.022, 0.018],
      [v.tray[0] * cm, base - 0.018, 0.022],
    )
  }
  const y = base + v.tall * cm
  const foot = { from: v.foot[0] * cm, to: v.foot[1] * cm, deep: deep * 0.985 },
    top = { from: v.rim[0] * cm, to: v.rim[1] * cm, deep: deep * 0.96 }
  wall(put, foot, top, base, y)
  const inner = { from: top.from + 0.0022, to: top.to - 0.0022, deep: top.deep - 0.0012 }
  // The thickness of the edge.
  for (const side of [-1, 1])
    skin(
      put,
      'silver',
      32,
      1,
      (a, b) => {
        const p = rim(top, a, side),
          q = rim(inner, a, side)
        return [mix(p[0], q[0], b), y, mix(p[1], q[1], b)]
      },
      side,
    )
  // Optical glass, a centimetre thick, polished on every side.
  const thick = 0.0048
  const slab = (n: number, k: number, at: (a: number, b: number) => [number, number]) => {
    for (const s of [-1, 1])
      skin(put, 'crystal', n, k, (a, b) => [...at(a, b), s * thick] as Vec, s, {
        uv: (a, b) => [10 + a, 0.04 + 0.92 * b],
      })
    for (const b of [0, 1])
      skin(
        put,
        'crystal',
        n,
        2,
        (a, t) => {
          const [px, py] = at(a, b)
          return [px, py, (t * 2 - 1) * thick]
        },
        b ? -1 : 1,
        { uv: (a, t) => [20 + a, t] },
      )
  }
  if (v.lid) {
    const [from, to, rise] = v.lid.map((c) => c * cm)
    const cover = { from: from - 0.0008, to: to + 0.0006, deep: inner.deep * 0.985 }
    lid(put, cover, y - 0.0016)
    lid(put, inner, y - 0.011, undefined, 0.1)
    // A segment of a circle standing between two bars.
    const half = (to - from) / 2 - 0.001,
      mid = (from + to) / 2
    const r = (half * half + rise * rise) / (2 * rise)
    slab(32, 1, (a, b) => {
      const px = (a * 2 - 1) * half
      const crown = Math.sqrt(Math.max(0, r * r - px * px)) - (r - rise)
      return [mid + px, y + 0.0006 + crown * b]
    })
    for (const s of [-1, 1])
      block(
        put,
        'silver',
        [mid - half, y - 0.001, s > 0 ? thick : -thick - 0.0022],
        [mid + half, y + 0.0042, s > 0 ? thick + 0.0022 : -thick],
      )
  } else {
    // The cream jug is open and gilt inside.
    const gilt: Vec = [0.86, 0.62, 0.34]
    wall(
      put,
      { ...foot, from: foot.from + 0.002, to: foot.to - 0.002 },
      inner,
      base + 0.004,
      y,
      true,
      gilt,
    )
    lid(put, { ...foot, from: foot.from + 0.002, to: foot.to - 0.002 }, base + 0.004, gilt, 0.3)
  }
  for (const s of v.both ? [1, -1] : [1]) {
    const [above, wide, below, open] = v.handle.map((c) => c * cm)
    // A quarter circle or so through three points, widest just under the middle.
    const bow = (t: number, p: number, q: number, r: number) => {
      const w = q - (p + r) / 2
      return mix(p, r, t) + w * 4 * t * (1 - t)
    }
    slab(24, 1, (up, b) => {
      const t = 1 - up
      const inside = bow(t, top.from - 0.0005, open, foot.from - 0.0005)
      return [
        s * mix(inside, bow(t, above, wide, below), s > 0 ? b : 1 - b),
        mix(y - 0.001, base + 0.0006, t),
      ]
    })
    for (const k of [-1, 1])
      block(
        put,
        'silver',
        [Math.min(s * below, s * (foot.from - 0.001)), base, k > 0 ? thick : -thick - 0.002],
        [Math.max(s * below, s * (foot.from - 0.001)), base + 0.0036, k > 0 ? thick + 0.002 : -thick],
      )
  }
}
const set = (x: number, z: number, angle: number): Move => {
  const c = Math.cos(angle),
    s = Math.sin(angle)
  return (p) => [x + p[0] * c + p[2] * s, p[1], z - p[0] * s + p[2] * c]
}

// Puiforcat's cocktail shaker of 1925. Its plan is the same lens, cut off
// square under the spout. The lid is a half round behind the longer diagonal.
function shaker(draw: Draw) {
  const plan = { from: -0.0675, to: 0.0675, deep: 0.0476 }
  const cut = -0.053,
    body = 0.24,
    rise = 0.039
  const first = (() => {
    for (let a = 0; a < 1; a += 0.0005) if (rim(plan, a, 1)[0] >= cut) return a
    return 0
  })()
  const edge = (a: number, side: number) => rim(plan, mix(first, 1, a), side)
  const mouth = edge(0, 1)[1]
  skin(draw, 'silver', 48, 10, (a, b) => [edge(a, 1)[0], b * body, edge(a, 1)[1]], 1)
  // From the corner by the spout to the far point of the lens.
  const span = [plan.to - cut, -mouth],
    long = Math.hypot(...span)
  const across = [span[1] / long, -span[0] / long]
  const crown = (t: number) => {
    const half = long / 2,
      r = (half * half + rise * rise) / (2 * rise)
    return Math.sqrt(Math.max(0, r * r - ((t - 0.5) * long) ** 2)) - (r - rise)
  }
  const line = (t: number): [number, number] => [cut + span[0] * t, mouth + span[1] * t]
  // How far the lid runs back from the diagonal, up to the outline of the plan.
  const back = (t: number) => {
    const [px, pz] = line(t)
    let far = 0
    for (let d = 0.0005; d < 0.12; d += 0.0005) {
      const x = px + across[0] * d,
        z = pz + across[1] * d
      const r = (plan.to ** 2 + plan.deep ** 2) / (2 * plan.deep)
      if (x < cut || Math.abs(z) > Math.sqrt(Math.max(0, r * r - x * x)) - (r - plan.deep)) break
      far = d
    }
    return far
  }
  const reach = Array.from({ length: 65 }, (_, i) => back(i / 64))
  const depth = (t: number) => {
    const i = Math.min(63, Math.floor(t * 64))
    return mix(reach[i], reach[i + 1], t * 64 - i)
  }
  const deck = (t: number, d: number, y: number): Vec => {
    const [px, pz] = line(t)
    return [px + across[0] * d, y, pz + across[1] * d]
  }
  // The flat ledge in front of the half round, its face, its top and its back.
  skin(
    draw,
    'silver',
    40,
    4,
    (a, b) => {
      const p = edge(a, 1),
        q = line(a)
      return [mix(q[0], p[0], b), body, mix(q[1], p[1], b)]
    },
    -1,
    { shade: 0.9 },
  )
  skin(draw, 'silver', 40, 6, (a, b) => deck(a, 0, body + crown(a) * b), 1)
  skin(draw, 'silver', 64, 6, (a, b) => deck(a, depth(a) * b, body + crown(a)), 1)
  skin(draw, 'silver', 64, 10, (a, b) => deck(a, depth(a), (body + crown(a)) * b), -1)
  // The square end under the spout.
  skin(draw, 'silver', 4, 10, (a, b) => [cut, b * body, mix(-mouth, mouth, a)], 1)
  // The seam of the lid, a hair of shadow.
  skin(
    draw,
    'silver',
    48,
    1,
    (a, b) => {
      const [x, z] = edge(a, 1)
      return [x * 1.002, body - 0.0022 + 0.0009 * b, z * 1.004]
    },
    1,
    { shade: 0.12 },
  )
  // The beak: two facets that meet in a ridge.
  const tip: Vec = [cut - 0.0006, body - 0.052, 0],
    ridge: Vec = [cut - 0.019, body + 0.001, 0]
  for (const s of [-1, 1]) {
    const corner: Vec = [cut - 0.0006, body + 0.001, s * mouth]
    skin(
      draw,
      'silver',
      6,
      6,
      (a, b) => ridge.map((v, i) => mix(tip[i], mix(v, corner[i], a), b)) as Vec,
      s,
    )
    skin(
      draw,
      'silver',
      4,
      4,
      (a, b) => {
        const p = ridge.map((v, i) => mix(v, corner[i], a))
        return [mix(p[0], cut, b), body + 0.001, p[2]]
      },
      s,
      { shade: 0.3 },
    )
  }
  // A raised band runs from the spout over the crown.
  const strip = (t: number, u: number, up: number) => {
    const q = t * 0.46
    const d = mix(0.012, 0.034, u)
    return deck(q, Math.min(d, depth(q)), body + crown(q) + up)
  }
  skin(draw, 'silver', 24, 2, (a, b) => strip(a, b, 0.0016), 1)
  for (const u of [0, 1])
    skin(draw, 'silver', 24, 1, (a, b) => strip(a, u, 0.0016 * b), u ? -1 : 1, { shade: 0.35 })
}

// Jean Dunand's dressing set in black lacquer and crushed eggshell: a tray, a
// round box and a hand mirror.
function dressing(draw: Draw) {
  const cell = (c: number[], a: number, b: number): [number, number] => [
    mix(c[0], c[2], a),
    mix(c[1], c[3], b),
  ]
  const { cells, mirror } = measured
  // The plain black corner of the print of the tray.
  const black: [number, number] = [
    mix(cells.tray[0], cells.tray[2], 0.04),
    mix(cells.tray[1], cells.tray[3], 0.04),
  ]
  const dark: Look = { uv: () => black }
  // The tray leans on a walnut block behind it.
  const lean = 1.13,
    size = 0.273,
    c = Math.cos(lean),
    s = Math.sin(lean)
  const stand: Move = ([x, y, z]) => [x - 0.03, 0.0085 + y * s + z * c, -0.075 - y * c + z * s]
  const edge = 0.0055
  // The rim is pale, ground down to the shell.
  const pale: Look = { tint: [0.62, 0.55, 0.45] }
  block(draw, 'body', [-size / 2, 0, -edge], [size / 2, size, edge - 0.001], pale, stand)
  skin(
    draw,
    'lacquer',
    8,
    8,
    (a, b) => stand([mix(-1, 1, a) * (size / 2 - 0.005), size - 0.005 - b * (size - 0.01), edge]),
    -1,
    { uv: (a, b) => cell(cells.tray, a, b) },
  )
  block(draw, 'wood', [-0.13, 0, -0.142], [0.07, 0.007, -0.05], { shade: 0.6 })
  block(draw, 'wood', [-0.13, 0.007, -0.0655], [0.07, 0.013, -0.058], { shade: 0.6 })
  block(draw, 'wood', [-0.05, 0.007, -0.17], [-0.01, 0.13, -0.158], { shade: 0.5 })
  // The box, 15 cm across, with the lid a third of its height.
  const r = 0.076,
    x = 0.215,
    z = 0.03
  const outline = [
    [0, r - 0.0015],
    [0.0012, r],
    [0.0345, r],
    [0.0349, r - 0.0011],
    [0.0356, r - 0.0011],
    [0.036, r],
    [0.0486, r],
    [0.0503, r - 0.0008],
    [0.0508, r - 0.0026],
  ]
  skin(
    draw,
    'lacquer',
    80,
    outline.length - 1,
    (a, b) => {
      const [y, q] = along(outline, b)
      const t = a * Math.PI * 2
      return [x + Math.sin(t) * q, y, z + Math.cos(t) * q]
    },
    1,
    dark,
  )
  skin(
    draw,
    'lacquer',
    80,
    1,
    (a, b) => {
      const t = a * Math.PI * 2,
        q = (r - 0.0026) * Math.max(b, 0.003)
      return [x + Math.sin(t) * q, 0.0508, z + Math.cos(t) * q]
    },
    -1,
    {
      uv: (a, b) => {
        const t = a * Math.PI * 2 + 0.5
        return cell(cells.lid, 0.5 + 0.485 * b * Math.sin(t), 0.5 + 0.485 * b * Math.cos(t))
      },
    },
  )
  // The mirror shows its lacquered back.
  const ring = mirror.edge,
    m = ring.length
  const turn = 0.2
  // It rests on a low wedge, turned up to the viewer.
  const rake = 0.5,
    near = 0.095
  const laid = (px: number, py: number, y: number): Vec => {
    const deep = near + px * Math.sin(turn) + py * Math.cos(turn)
    return [
      -0.12 + px * Math.cos(turn) - py * Math.sin(turn),
      y * Math.cos(rake) + deep * Math.sin(rake),
      0.205 - deep * Math.cos(rake) + y * Math.sin(rake),
    ]
  }
  block(draw, 'wood', [-0.2, 0, 0.075], [-0.1, 0.052, 0.09], { shade: 0.5 })
  // A spine from the disc to the end of the grip, so that no part folds over.
  const spine = (px: number) => Math.min(0.165, Math.max(-0.06, px))
  const axis = (px: number) => {
    const near = ring.filter(([ex]) => Math.abs(ex - px) < 0.012).map(([, ey]) => ey)
    return near.length ? (Math.min(...near) + Math.max(...near)) / 2 : 0
  }
  // Each point of the outline with its place on the spine.
  const rings = ring.map(([px, py]) => [px, py, axis(spine(px))])
  // Which way round the outline was traced.
  const area = ring.reduce(
    (sum, [px, py], i) => sum + px * ring[(i + 1) % m][1] - py * ring[(i + 1) % m][0],
    0,
  )
  const profile = [
    [0, 0],
    [0.55, 0],
    [0.93, 0.0005],
    [0.98, 0.0016],
    [1, 0.0042],
    [1, 0.009],
    [0.985, 0.0118],
  ]
  skin(
    draw,
    'lacquer',
    m,
    profile.length - 1,
    (a, b) => {
      const [out, down] = along(profile, b)
      const [ex, ey, mid] = along(rings, a, true)
      return laid(mix(spine(ex), ex, out), mix(mid, ey, out), 0.0125 - down)
    },
    area > 0 ? -1 : 1,
    {
      uv: (a, b) => {
        const [out] = along(profile, b)
        if (b > 0.7) return black
        const [u, v] = along(mirror.uv, a, true)
        const [ex, ey, mid] = along(rings, a, true)
        // Metres to shares of the print, from any two points of the outline.
        const [p, q] = [mirror.edge[0], mirror.edge[Math.floor(m / 2)]],
          [pu, qu] = [mirror.uv[0], mirror.uv[Math.floor(m / 2)]]
        const kx = (qu[0] - pu[0]) / (q[0] - p[0])
        const ky = (-kx * (cells.mirror[2] - cells.mirror[0])) / (cells.mirror[1] - cells.mirror[3])
        const x = mix(spine(ex), ex, out),
          y = mix(mid, ey, out)
        return cell(cells.mirror, u + (x - ex) * kx, v + (y - ey) * ky)
      },
    },
  )
}

// The three nib cards of Baignol & Farjon in their folding case of black
// cloth. Every nib has the outline and the colour of the one that survives.
function nibs(draw: Draw) {
  const wide = 0.24,
    tall = 0.335
  // The case stands by itself like a screen, its outer leaves folded forward.
  const half = wide / 2 + 0.011,
    fold = 0.32
  const leaf = (side: number): Move => {
    if (!side) return ([x, y, z]) => [x, y + tall / 2 + 0.012, z - 0.06]
    return ([x, y, z]) => {
      const out = side * x + half
      return [
        side * (half + out * Math.cos(fold) - z * Math.sin(fold)),
        y + tall / 2 + 0.012,
        out * Math.sin(fold) + z * Math.cos(fold) - 0.06,
      ]
    }
  }
  const cloth: Look = { tint: [0.055, 0.058, 0.068] }
  const card = measured.cells.card
  for (const i of [0, 1, 2]) {
    const shift = leaf(i - 1)
    block(
      draw,
      'body',
      [-wide / 2 - 0.011, -tall / 2 - 0.012, -0.004],
      [wide / 2 + 0.011, tall / 2 + 0.012, 0],
      cloth,
      shift,
    )
    skin(draw, 'card', 10, 12, (a, b) => shift([(a - 0.5) * wide, (0.5 - b) * tall, 0.0012]), -1, {
      uv: (a, b) => [mix(card[0], card[2], a), mix(card[1], card[3], b)],
    })
    block(
      draw,
      'card',
      [-wide / 2, -tall / 2, 0],
      [wide / 2, tall / 2, 0.0011],
      { uv: () => [card[0] + 0.004, card[1] - 0.004] },
      shift,
    )
    for (const x of [-1, 1])
      for (const y of [-1, 1])
        skin(
          draw,
          'silver',
          10,
          1,
          (a, b) => {
            const t = a * Math.PI * 2
            return shift([
              x * (wide / 2 - 0.006) + Math.cos(t) * 0.0032 * b,
              y * (tall / 2 - 0.006) + Math.sin(t) * 0.0032 * b,
              0.0022 - 0.0009 * b,
            ])
          },
          -1,
          { tint: [0.05, 0.05, 0.05] },
        )
    for (const nib of measured.nibs) {
      if (nib.card !== i) continue
      const rgb = [0, 2, 4].map((k) => (parseInt(nib.colour.slice(k, k + 2), 16) / 255) ** 2.2)
      const tint = rgb.map((v) => Math.min(1, v * 2.1 + 0.02)) as Vec
      const n = nib.half.length - 1
      const run = nib.half.map((h, k) => [nib.x[k], h])
      // Pressed from thin sheet: an open half tube that flattens to the point.
      skin(
        draw,
        'silver',
        5,
        n,
        (a, b) => {
          const [x, h] = along(run, b)
          const t = (a - 0.5) * Math.PI
          return shift([
            x + h * Math.sin(t),
            mix(nib.from, nib.to, b),
            0.0014 + h * Math.cos(t) * (b < 0.45 ? 0.95 : mix(0.95, 0.5, (b - 0.45) / 0.55)),
          ])
        },
        1,
        { tint },
      )
      // The hole at the end of the slit.
      const k = Math.round(n * 0.62)
      const x = nib.x[k],
        y = mix(nib.from, nib.to, k / n),
        h = nib.half[k]
      skin(
        draw,
        'silver',
        1,
        1,
        (a, b) => shift([x + (a - 0.5) * 0.0011, y + (b - 0.3) * 0.0042, 0.0017 + h * 0.83]),
        1,
        { tint: [0, 0, 0] },
      )
    }
  }
}

// Each group with the parts of the cloth it stands on: x, z, radius, height.
export const solids = {
  service: {
    feet: [
      [-0.02, -0.075, 0.09, 0.2],
      [0.25, -0.02, 0.075, 0.13],
      [-0.27, -0.01, 0.07, 0.09],
      [0.06, 0.11, 0.08, 0.09],
      [-0.16, 0.12, 0.05, 0.07],
    ],
    build(draw: Draw) {
      vessel(draw, service.kettle, set(-0.02, -0.075, Math.PI + 0.06))
      vessel(draw, service.coffee, set(0.25, -0.02, Math.PI + 0.12))
      vessel(draw, service.sugar, set(-0.27, -0.01, -0.12))
      vessel(draw, service.tea, set(0.06, 0.11, Math.PI + 0.05))
      vessel(draw, service.cream, set(-0.16, 0.12, 0.1))
    },
  },
  shaker: { feet: [[0, 0, 0.055, 0.28]], build: shaker },
  dressing: {
    feet: [
      [-0.03, -0.06, 0.08, 0.2],
      [0.215, 0.03, 0.076, 0.05],
      [-0.14, 0.17, 0.07, 0.03],
    ],
    build: dressing,
  },
  nibs: {
    // Along the foot of the three leaves.
    feet: [-0.3, -0.22, -0.12, -0.04, 0.04, 0.12, 0.22, 0.3].map((x) => [
      x,
      Math.max(0, Math.abs(x) - 0.13) * 0.33 - 0.06,
      0.03,
      0.16,
    ]),
    build: nibs,
  },
} satisfies Record<string, { feet: number[][]; build: (draw: Draw) => void }>
