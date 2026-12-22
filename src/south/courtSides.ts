// What stands round the Cour des Métiers: the theatre on the east, the library
// on the west, the back wall on the street, the two gate shelters and the
// covered walks that curve in from the galleries. Everything is read from the
// air photographs A-145_0002 and A-144_0047. The openings of the theatre's
// back, the bars of every window and all of the doors are inferred.
import * as T from 'three'
import { backedPane, beam, both, box, group, relief } from '../kit.ts'
import { fuse, hedge, painted, sheet, slab } from '../southKit.ts'
import { curve, library, pergola, portico, range, theatre, westPool, type Block } from './courtSites.ts'
import { awning } from './galleryEave.ts'
import { post } from './longGallery.ts'
import { pitch } from './towerSites.ts'

const plaster = 0xf6efe1,
  cream = 0xece3d2,
  pale = 0xfffaf0,
  plinth = 0xc4baa8,
  gravel = 0xb5aea0,
  glass = 0x35424a,
  frame = 0x6d5b45,
  deep = 0.32

// An opening in a wall, from its middle and its foot. Heads are square, or
// curved down on one side like the end lights of the library.
type Hole = {
  x: number
  y: number
  w: number
  h: number
  bars?: number
  rails?: number
  hood?: boolean
  door?: boolean
  round?: -1 | 1
}
// A wall in local x, face at z = 0 and looking toward +z, with real depth.
function wall(key: string, w: number, y0: number, y1: number, holes: Hole[], piers = 0) {
  relief(
    'side-' + key,
    () => {
      const s = new T.Shape()
      s.moveTo(-w / 2, y0)
      s.lineTo(w / 2, y0)
      s.lineTo(w / 2, y1)
      s.lineTo(-w / 2, y1)
      s.closePath()
      for (const o of holes) {
        // A threshold of 15 mm. Level with the paving it would flicker.
        const p = new T.Path(),
          [l, r, t] = [o.x - o.w / 2, o.x + o.w / 2, o.y + o.h],
          foot = o.y + (o.door ? 0.015 : 0.001)
        p.moveTo(l, foot)
        if (o.round === -1) {
          p.lineTo(l, t - o.w)
          p.quadraticCurveTo(l, t, r, t)
        } else p.lineTo(l, t)
        if (o.round === 1) {
          p.quadraticCurveTo(r, t, r, t - o.w)
        } else p.lineTo(r, t)
        p.lineTo(r, foot)
        p.closePath()
        s.holes.push(p)
      }
      const parts = [
        painted(
          new T.ExtrudeGeometry(s, { depth: deep, curveSegments: 8, bevelEnabled: false }).translate(
            0,
            0,
            -deep,
          ),
          plaster,
        ),
      ]
      for (const o of holes) {
        if (!o.door) parts.push(slab(o.x, o.y - 0.1, 0.03, o.w + 0.24, 0.1, 0.22, pale))
        for (const i of both)
          parts.push(
            slab(o.x + i * (o.w / 2 - 0.035), o.y, -0.16, 0.07, o.round ? o.h - o.w : o.h, 0.08, frame),
          )
        if (!o.round) parts.push(slab(o.x, o.y + o.h - 0.07, -0.16, o.w, 0.07, 0.08, frame))
        const n = o.bars ?? 1
        for (let i = 1; i < n; i++)
          parts.push(slab(o.x + (i / n - 0.5) * o.w, o.y, -0.17, 0.045, o.h, 0.06, frame))
        const m = o.rails ?? 1
        for (let i = 1; i < m; i++)
          parts.push(slab(o.x, o.y + (i / m) * o.h, -0.17, o.w, 0.045, 0.06, frame))
        if (o.door) parts.push(slab(o.x, o.y, -0.19, o.w, 0.95, 0.07, 0x5a4632))
        if (o.hood)
          parts.push(
            slab(o.x, o.y + o.h + 0.1, 0.32, o.w + 0.5, 0.12, 0.66, pale),
            slab(o.x, o.y + o.h + 0.02, 0.24, o.w + 0.3, 0.08, 0.46, cream),
          )
      }
      // Flat strips divide a long blank face, under the cornice.
      for (let i = 0; i <= piers; i++)
        if (piers)
          parts.push(slab((i / piers - 0.5) * (w - 0.7), y0, 0.05, 0.7, y1 - y0 - 0.3, 0.12, cream))
      return fuse(...parts)
    },
    0,
    0,
    0,
    1,
    1,
    1,
    0xffffff,
  )
  for (const o of holes) backedPane(o.x, o.y, -0.25, o.w - 0.02, o.h - 0.02, 0.06, glass)
}
type Face = { holes?: Hole[]; piers?: number }
// A flat-roofed volume behind its parapet. Walls that run into a neighbour are
// left as the plain core.
function volume(
  key: string,
  b: Block,
  base: number,
  faces: Partial<Record<'n' | 's' | 'e' | 'w', Face>>,
  roof = gravel,
) {
  const x = (b.x0 + b.x1) / 2,
    z = (b.z0 + b.z1) / 2,
    w = b.x1 - b.x0,
    d = b.z1 - b.z0,
    at = (f: keyof typeof faces) => (faces[f] ? deep - 0.01 : 0)
  const [l, r, n, s] = [b.x0 + at('w'), b.x1 - at('e'), b.z0 + at('n'), b.z1 - at('s')]
  box((l + r) / 2, base, (n + s) / 2, r - l, b.top - 0.1 - base, s - n, plaster)
  for (const [f, run, u, v, turn] of [
    ['s', w, x, b.z1, 0],
    ['w', d, b.x0, z, 90],
    ['n', w, x, b.z0, 180],
    ['e', d, b.x1, z, 270],
  ] as const) {
    const face = faces[f]
    if (!face) continue
    group(u, 0, v, turn, () => {
      wall(key + '-' + f, run, base, b.top - 0.1, face.holes ?? [], face.piers)
      if (base) return
      // The foot stops at each doorway.
      let from = -run / 2 - 0.05
      for (const o of [
        ...(face.holes ?? []).filter((o) => o.door).sort((a, b) => a.x - b.x),
        undefined,
      ]) {
        const to = o ? o.x - o.w / 2 : run / 2 + 0.05
        box((from + to) / 2, 0, 0.06, to - from, 0.42, 0.14, plinth)
        if (o) from = o.x + o.w / 2
      }
    })
  }
  // Cornice, coping, and the roof sunk a little inside it.
  for (const [y, k, h, tone] of [
    [b.top - 0.52, 0.1, 0.1, cream],
    [b.top - 0.12, 0.16, 0.14, pale],
  ])
    for (const i of both) {
      box(x, y, z + i * (d / 2 - 0.1), w + 2 * k, h, 0.4 + 2 * k - 0.2, tone)
      box(x + i * (w / 2 - 0.1), y, z, 0.4 + 2 * k - 0.2, h, d - 0.2, tone)
    }
  box(x, b.top - 0.12, z, w - 0.5, 0.06, d - 0.5, roof)
}
const row = (n: number, pitch: number, o: Omit<Hole, 'x'>): Hole[] =>
  Array.from({ length: n }, (_, i) => ({ ...o, x: (i - (n - 1) / 2) * pitch }))
const skylight = (x: number, y: number, z: number, w: number, d: number) => {
  box(x, y, z, w + 0.3, 0.18, d + 0.3, cream)
  backedPane(x, y + 0.1, z, w, 0.14, d, 0x4b565a)
  for (let i = 1; i < 4; i++) box(x + (i / 4 - 0.5) * w, y + 0.2, z, 0.05, 0.06, d, frame)
}

function playhouse() {
  const { lobby, annex, crown, body, stage, rear, hall } = theatre
  // The low lobby gives the way in from the garden.
  volume('lobby', lobby, 0, {
    n: { holes: row(3, 1.9, { y: 0, w: 1.3, h: 3, bars: 2, rails: 4, door: true }) },
    w: { holes: row(4, 3.4, { y: 1.2, w: 1.5, h: 2, bars: 3, rails: 3 }) },
  })
  volume('annex', annex, 0, {
    n: { holes: row(3, 3, { y: 0, w: 2.2, h: 4.4, bars: 4, rails: 5, door: true }) },
    e: { holes: row(3, 3.4, { y: 0, w: 2.4, h: 4.4, bars: 4, rails: 5, door: true }) },
    w: { holes: [] },
  })
  volume('crown', crown, annex.top - 0.1, { n: {}, e: {}, w: {} })
  volume('body', body, 0, {
    n: {},
    e: {
      piers: 7,
      holes: [-3, 0, 3].map((i) => ({
        x: (i / 7) * 33.1,
        y: 0,
        w: 1.9,
        h: 2.8,
        bars: 2,
        rails: 4,
        door: true,
        hood: true,
      })),
    },
    w: { piers: 7 },
    s: {},
  })
  volume('stage', stage, body.top - 0.1, { s: {}, e: {}, w: {} })
  volume('rear', rear, 0, {
    s: {
      holes: [
        ...row(12, 1.75, { y: 4.95, w: 0.8, h: 0.7, bars: 2 }),
        { x: 0, y: 0, w: 4.7, h: 3, bars: 6, rails: 4, door: true, hood: true },
        ...[-8.6, 8.6].map((x) => ({
          x,
          y: 0,
          w: 1.5,
          h: 2.6,
          bars: 2,
          rails: 4,
          door: true,
          hood: true,
        })),
      ],
    },
    e: { piers: 2 },
    w: {},
  })
  // The hall rises through the roof with cut corners.
  const top = stage.top
  relief(
    'side-hall',
    () => {
      const ring = (k: number) => {
        const cx = 39.3,
          cz = 548.6
        return new T.Shape(
          hall.map(([x, z]) => new T.Vector2(x + Math.sign(x - cx) * k, -z - Math.sign(z - cz) * k)),
        )
      }
      const layer = (k: number, y: number, h: number, tone: number) =>
        painted(
          new T.ExtrudeGeometry(ring(k), { depth: h, bevelEnabled: false })
            .rotateX(-Math.PI / 2)
            .translate(0, y, 0),
          tone,
        )
      return fuse(
        layer(0, body.top - 0.1, top - body.top, plaster),
        layer(0.1, top - 0.52, 0.1, cream),
        layer(0.16, top - 0.12, 0.13, pale),
        layer(-0.4, top - 0.1, 0.14, gravel),
      )
    },
    0,
    0,
    0,
    1,
    1,
    1,
    0xffffff,
  )
  // Hooded lights under its cornice, three of them seen between the turrets in A45486.
  const lights = (a: [number, number], b: [number, number]) => {
    const run = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = Math.floor((run - 0.8) / 1.35)
    group(
      (a[0] + b[0]) / 2,
      0,
      (a[1] + b[1]) / 2,
      180 + (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI,
      () => {
        for (let i = 0; i < n; i++) {
          const x = (i - (n - 1) / 2) * 1.35
          backedPane(x, top - 2, 0, 0.9, 0.72, 0.08, glass)
          box(x, top - 2.08, 0.06, 1.06, 0.08, 0.16, pale)
          box(x, top - 1.28, 0.24, 1.1, 0.09, 0.6, pale)
          for (const k of both) box(x + k * 0.49, top - 2, 0.05, 0.08, 0.72, 0.14, cream)
        }
      },
    )
  }
  for (let i = 1; i < 4; i++) lights(hall[i], hall[i + 1])
  lights(hall[0], hall[1])
  lights(hall[4], hall[5])
}

// The pierced rose on the avenue wall: a hub, sixteen petals and a rim.
const rose = () => {
  const parts: T.BufferGeometry[] = []
  const petal = new T.Shape()
  petal.moveTo(0.55, -0.07)
  petal.lineTo(1.22, -0.17)
  petal.quadraticCurveTo(1.42, 0, 1.22, 0.17)
  petal.lineTo(0.55, 0.07)
  petal.closePath()
  const disc = new T.Shape().absarc(0, 0, 1.6, 0, 2 * Math.PI, false)
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * 2 * Math.PI,
      c = Math.cos(a),
      s = Math.sin(a)
    disc.holes.push(
      new T.Path(petal.getPoints(5).map((p) => new T.Vector2(p.x * c - p.y * s, p.x * s + p.y * c))),
    )
  }
  disc.holes.push(new T.Path().absarc(0, 0, 0.3, 0, 2 * Math.PI, true))
  parts.push(
    painted(new T.ExtrudeGeometry(disc, { depth: 0.2, curveSegments: 40, bevelEnabled: false }), cream),
  )
  parts.push(painted(new T.CircleGeometry(1.5, 40).translate(0, 0, 0.03), 0x2f3436))
  for (const [r, t] of [
    [1.6, 0.07],
    [0.4, 0.05],
  ])
    parts.push(painted(new T.TorusGeometry(r, t, 6, 40).translate(0, 0, 0.19), pale))
  return fuse(...parts)
}
function books() {
  const { lobby, step, aisle, nave, end } = library
  volume('hall', lobby, 0, {
    n: { holes: row(3, 2.3, { y: 0, w: 1.6, h: 3.1, bars: 2, rails: 4, door: true }) },
    w: { holes: row(4, 3.3, { y: 0.6, w: 2, h: 3.6, bars: 4, rails: 5 }) },
  })
  volume('step', step, lobby.top - 0.1, { w: {}, n: {}, s: {} })
  skylight(-30.9, step.top, 526.9, 4, 4)
  volume('aisle', aisle, 0, {
    n: { holes: [{ x: 5, y: 0, w: 2.2, h: 3, bars: 4, rails: 4, door: true, hood: true }] },
    w: {
      // Local x runs south. Two small windows show in A-144_0047.
      holes: [537.4, 552].map((z) => ({
        x: z - (aisle.z0 + aisle.z1) / 2,
        y: 1.25,
        w: 1.5,
        h: 1.4,
        bars: 2,
        rails: 3,
      })),
    },
  })
  const mid = (nave.z0 + nave.z1) / 2
  const lights = [546, 557.4].flatMap((z) =>
    [-2, -1, 0, 1, 2].map((i): Hole => ({
      x: z - mid + i * 1.5,
      y: 5.5,
      w: 1.28,
      h: 1.9,
      bars: 2,
      rails: 4,
      round: i === -2 ? -1 : i === 2 ? 1 : undefined,
    })),
  )
  volume('nave', nave, aisle.top - 0.1, { w: { holes: lights }, e: { holes: lights }, n: {} }, 0xc9c0b0)
  for (const z of [549.3, 559.3]) skylight(-39.3, nave.top, z, 5, 4.6)
  volume('end', end, 0, {
    w: {},
    e: {},
    s: {
      holes: [-6, -2.35, 0, 2.35, 6].map((x) => ({
        x,
        y: 0,
        w: x % 6 ? 2.1 : x ? 2 : 2.1,
        h: 5.6,
        bars: 3,
        rails: 7,
        door: true,
      })),
    },
  })
  group(end.x0, 4.9, 570.2, 90, () => relief('side-rose', rose, 0, 0, 0, 1, 1, 1, 0xffffff))
  // The end block has a low hipped roof that takes up the height of the nave.
  relief(
    'side-hip',
    () => {
      const [x0, x1, z0, z1] = [end.x0 + 0.5, end.x1 - 0.5, end.z0, end.z1 - 0.5],
        at = (a: number[], b: number[], c: number[], d: number[]) =>
          sheet(
            1,
            1,
            (u, v) => (v ? (u ? c : d) : u ? b : a) as [number, number, number],
            0xc9c0b0,
            true,
          )
      const y = end.top - 0.05,
        t = nave.top + 0.1,
        [l, r, s] = [nave.x0 + 3, nave.x1 - 3, z1 - 6]
      return fuse(
        at([x0, y, z1], [x1, y, z1], [r, t, s], [l, t, s]),
        at([x0, y, z0], [x0, y, z1], [l, t, s], [l, t, z0]),
        at([x1, y, z1], [x1, y, z0], [r, t, z0], [r, t, s]),
        at([l, t, s], [r, t, s], [r, t, z0], [l, t, z0]),
      )
    },
    0,
    0,
    0,
    1,
    1,
    1,
    0xffffff,
  )
  // An open pergola fills the corner between the lobby and the north door.
  for (const [x, z] of pergola) {
    box(x, 0, z, 0.55, 4.6, 0.55, plaster)
    box(x, 0, z, 0.72, 0.4, 0.72, plinth)
    box(x, 4.5, z, 0.76, 0.14, 0.76, pale)
  }
  for (let i = 1; i < pergola.length; i++) {
    const [a, b] = [pergola[i - 1], pergola[i]]
    beam(a[0], 4.8, a[1], b[0], 4.8, b[1], 0.26, 0.34, cream)
  }
  // Laths run on both diagonals, cut to the edge of the posts and the walls.
  const edge: [number, number][] = [...pergola, [aisle.x0 + 3, aisle.z0], [lobby.x0, aisle.z0]]
  const cross = (c: number, dir: 1 | -1) => {
    const hits: [number, number][] = []
    edge.forEach((a, i) => {
      const b = edge[(i + 1) % edge.length],
        u = a[0] - dir * a[1] - c,
        v = b[0] - dir * b[1] - c
      if (u * v < 0)
        hits.push([a[0] + ((b[0] - a[0]) * u) / (u - v), a[1] + ((b[1] - a[1]) * u) / (u - v)])
    })
    return hits
  }
  for (const dir of both)
    for (let k = -30; k <= 30; k++) {
      const [a, b] = cross(k * 1.35 - 40 - dir * 526, dir as 1 | -1)
      if (a && b) beam(a[0], 5.05 + 0.1 * dir, a[1], b[0], 5.05 + 0.1 * dir, b[1], 0.09, 0.13, 0xd9cdb8)
    }
}

// The long side galleries, their glazed roofs, and the range along the street.
// Plan II has three doorways on the axis, and A-144_0047 shows them dark and tall.
function ranges() {
  const { inner, outer, from, south, top } = range,
    w = outer - inner,
    z = (from + south) / 2,
    d = south - from
  for (const s of both) {
    const x = (s * (inner + outer)) / 2
    box(x, 0, z - 0.2, w - 0.02, top - 0.1, d - 0.4, plaster)
    box(x, top - 0.14, z, w - 1, 0.1, d - 0.6, gravel)
    for (const i of both) box(x + i * (w / 2 - 0.2), top - 0.2, z - 0.1, 0.5, 0.42, d - 0.2, pale)
    for (let k = 0; k < 6; k++) skylight(x, top - 0.1, 517 + k * 9.6, 5.6, 5.4)
  }
  const back = 561.1
  box(0, 0, (back + south - 0.4) / 2, 2 * inner + 0.1, top - 0.1, south - 0.4 - back, plaster)
  box(0, top - 0.14, (back + south) / 2, 2 * inner, 0.1, south - back - 0.6, gravel)
  for (const x of [-7.6, 0, 7.6]) skylight(x, top - 0.1, 566.5, 6.4, 5.6)
  group(0, 0, south, 0, () => {
    const run = 2 * outer
    wall(
      'back',
      run,
      0,
      top - 0.1,
      row(3, 3.8, { y: 0, w: 2.4, h: 4.7, bars: 4, rails: 5, door: true }),
      11,
    )
    box(0, 5.1, 0.55, 13, 0.2, 1.3, pale)
    box(0, 4.97, 0.4, 12.6, 0.13, 0.9, cream)
    for (const x of [-5.7, -1.9, 1.9, 5.7]) box(x, 0, 0.18, 0.9, 4.97, 0.4, plaster)
    for (const i of both) box(i * (run / 4 + 3.1), 0, 0.1, run / 2 - 6.2, 0.42, 0.2, plinth)
    box(0, top - 0.62, 0.02, run, 0.1, 0.3, cream)
    box(0, top - 0.1, -0.05, run, 0.2, 0.62, pale)
  })
}

const outline = (ring: [number, number][]) => new T.Shape(ring.map(([x, z]) => new T.Vector2(x, -z)))
// A pool between low stone kerbs.
function pool(key: string, ring: [number, number][]) {
  relief(
    'side-pool-' + key,
    () => {
      const g = painted(new T.ShapeGeometry(outline(ring)).rotateX(-Math.PI / 2), 0xffffff)
      g.name = 'glazed water'
      return g
    },
    0,
    0.2,
    0,
    1,
    1,
    1,
    0x2c3a38,
  )
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length]
    beam(a[0], 0.17, a[1], b[0], 0.17, b[1], 0.46, 0.34, 0xd3ccbd)
  })
}
// La Douce France. The pillars carried carved figures, which no plate we hold
// shows closely enough to copy, so they stay plain.
function douceFrance() {
  const { from, to, pool: water } = portico,
    run = Math.hypot(to[0] - from[0], to[1] - from[1]),
    turn = (Math.atan2(to[1] - from[1], to[0] - from[0]) * 180) / Math.PI
  group((from[0] + to[0]) / 2, 0, (from[1] + to[1]) / 2, turn, () => {
    for (let i = 0; i < 4; i++) {
      const x = (i / 3 - 0.5) * run
      box(x, 0, 0, 1.5, 0.4, 1.1, plinth)
      box(x, 0.4, 0, 1.2, 3.3, 0.8, plaster)
      box(x, 3.7, 0, 1.4, 0.16, 1, pale)
    }
    for (const z of both) box(0, 3.86, z * 0.3, run + 1.5, 0.42, 0.26, plaster)
    for (let k = 0; k <= 16; k++) box((k / 16 - 0.5) * (run + 1.2), 4.28, 0, 0.14, 0.16, 1.3, pale)
  })
  pool('east', water)
  water.forEach((a, i) => {
    const b = water[(i + 1) % water.length]
    if (i === water.length - 1) return
    const x = (a[0] + b[0]) / 2,
      z = (a[1] + b[1]) / 2,
      out = Math.hypot(x - 52.6, z - 511.6)
    group(
      x + ((x - 52.6) / out) * 0.7,
      0,
      z + ((z - 511.6) / out) * 0.7,
      (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI,
      () => hedge(0, 0, 0, Math.hypot(b[0] - a[0], b[1] - a[1]) + 0.3, 0.75, 0.7),
    )
  })
}

// The gallery's own eave, bent round the corner. The inner run looks toward
// the middle of the curve and the outer one away from it.
function bent(r: number, way: 1 | -1, stretch: number, brown: boolean) {
  const g = awning(1, brown).clone(),
    p = g.attributes.position,
    q = g.attributes.normal,
    v = new T.Vector3()
  for (let i = 0; i < p.count; i++) {
    const a = (p.getX(i) * stretch) / r,
      c = Math.cos(a),
      s = Math.sin(a),
      R = r + way * p.getZ(i)
    p.setXYZ(i, R * s, p.getY(i), way * R * c)
    v.set(q.getX(i), q.getY(i), q.getZ(i))
    q.setXYZ(i, v.x * c + way * v.z * s, v.y, v.z * c - way * v.x * s)
  }
  p.needsUpdate = q.needsUpdate = true
  g.computeBoundingBox()
  g.computeBoundingSphere()
  return g
}
function walk(side: number) {
  const { x, z, inner, outer, sweep, spans } = curve,
    kind = side > 0 ? 'east' : 'west'
  const step = sweep / spans
  for (const [r, way] of [
    [inner, -1],
    [outer, 1],
  ] as const) {
    const stretch = (r * step * Math.PI) / 180 / pitch
    for (let i = 0; i <= spans; i++)
      group(side * x, 0, z, -side * (90 - i * step), () => {
        group(0, 0, r, way > 0 ? 0 : 180, () => post(kind, 0, i))
      })
    for (let i = 0; i < spans; i++)
      group(side * x, 0, z, -side * (90 - (i + 0.5) * step), () =>
        relief(
          'side-eave' + way + kind,
          () => bent(r, way, stretch, side > 0),
          0,
          0,
          0,
          1,
          1,
          1,
          0xffffff,
          way > 0 ? 0 : 180,
        ),
      )
    // A short straight length joins the canopy of the wine tower.
    group(side * (x + r), 0, z - 1.7, -side * 90 * way, () =>
      relief('gallery-awning-' + kind, () => awning(1, side > 0), 0, 0, 0, 3.4 / pitch, 1, 1, 0xffffff),
    )
  }
  for (const [y, tone] of [
    [5.5, 0xf3ecdf],
    [5.86, 0x8b857a],
  ])
    box(side * (x + (inner + outer) / 2), y, z - 1.7, outer - inner - 0.4, 0.06, 3.4, tone)
  // Ceiling, deck and the trough along the middle.
  relief(
    'side-deck' + side,
    () => {
      const arc = (y: number, a: number, b: number, tone: number, up: boolean) =>
        sheet(
          28,
          1,
          (u, v) => {
            const t = ((90 - u * sweep) * Math.PI) / 180,
              r = a + (b - a) * (up ? v : 1 - v)
            return [side * r * Math.sin(t), y, r * Math.cos(t)]
          },
          tone,
          true,
        )
      return fuse(
        arc(5.52, inner - 0.1, outer + 0.1, 0xf3ecdf, false),
        arc(5.92, inner + 0.6, outer - 0.6, 0x8b857a, true),
      )
    },
    side * x,
    0,
    z,
    1,
    1,
    1,
    0xffffff,
  )
}
export function courtSides() {
  playhouse()
  books()
  ranges()
  douceFrance()
  pool('west', westPool)
  for (const [x, z, w, d] of [
    [-58, 515.5, 0.7, 10],
    [-52.4, 509.9, 10, 0.7],
  ])
    hedge(x, 0, z, w, 0.75, d)
  for (const s of both) walk(s)
}
