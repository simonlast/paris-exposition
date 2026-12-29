// Jacques Gréber's garden between the decorators' court and Fontaine, I.55 bis on
// the plans of the report. Built from A47177, A47960S and A47959S and the
// ministry's notice 00158993, see jardinSites.ts for the outlines and the log of
// 23 December 2026 for the measuring. Stepped planters of painted boards stand
// round a floor of broken flags. Twenty-four slender towers, joined by rails and
// each with a planter on its head, carry climbing nasturtiums.
import * as T from 'three'
import { grow, thicket, type Seedling, type Species } from '../../plants/bedding.ts'
import { grassPlot } from '../../plants/gardens.ts'
import { both, box, finish, group, relief } from '../../kit/kit.ts'
import { chair } from '../../kit/furniture/index.ts'
import { dice, fuse, painted, planting, sheet, slab, type V3 } from '../../kit/southKit.ts'
import floor from './greberFlags.json' with { type: 'json' }
import { beds, benches, herm, ring, towers, type Corner } from './jardinSites.ts'
import { mix, noise } from './plumet.ts'

const board = 0xe9eae6,
  lip = 0xf1f1ed,
  groove = 0xa7a8a4,
  soil = 0x3f3429
const whole = (key: string, make: () => T.BufferGeometry, x = 0, y = 0, z = 0, bearing = 0) =>
  relief(key, make, x, y, z, 1, 1, 1, 0xffffff, bearing)
// The four quarters, as signs of east and south.
const quarters: [number, number][] = [
  [1, 1],
  [-1, 1],
  [-1, -1],
  [1, -1],
]
const flat = (line: readonly (readonly number[])[], depth: number) =>
  new T.ExtrudeGeometry(new T.Shape(line.map(([x, z]) => new T.Vector2(x, -z))), {
    depth,
    bevelEnabled: false,
  }).rotateX(-Math.PI / 2)

// Flags as their joints run in the photographs. Those that no plate shows follow in the
// same way. Sand of the esplanade fills the joints and the three fields. A47177: the joints are
// narrow, no two alike, some nearly shut and a few three fingers wide.
function flags() {
  const roll = dice(1925)
  const sand = (x: number, z: number) =>
    mix(0x7d7565, 0xa29985, 0.7 * noise(x * 14, z * 14) + 0.3 * noise(x * 41, z * 41))
  return fuse(
    ...floor.flags.map((line) => {
      const [cx, cz] = middleOf(line)
      const wider = line.map(([x, z]) => {
        const l = Math.hypot(x - cx, z - cz)
        return [cx + ((x - cx) * (l + 0.07)) / l, cz + ((z - cz) * (l + 0.07)) / l]
      })
      return painted(flat(wider, 0.008), (x, _y, z) => sand(x, z))
    }),
    ...floor.flags.map((line) => flag(line, roll, sand)),
  )
}
const middleOf = (line: readonly (readonly number[])[]) =>
  [0, 1].map((k) => line.reduce((s, p) => s + p[k], 0) / line.length)
// The spot in a flag that sees all its corners from farthest inside, and how far that is. Below 0
// there is none.
function heart(line: readonly (readonly number[])[]) {
  const area = line.reduce((s, [x, z], i) => {
    const [X, Z] = line[(i + 1) % line.length]
    return s + x * Z - X * z
  }, 0)
  const inside = (px: number, pz: number) =>
    Math.min(
      ...line.map(([x, z], i) => {
        const [X, Z] = line[(i + 1) % line.length]
        return (((x - px) * (Z - pz) - (X - px) * (z - pz)) * Math.sign(area)) / Math.hypot(X - x, Z - z)
      }),
    )
  const range = (k: number) => {
    const list = line.map((p) => p[k])
    return [Math.min(...list), Math.max(...list)]
  }
  const [x, X] = range(0),
    [z, Z] = range(1)
  let best = [...middleOf(line), inside(...(middleOf(line) as [number, number]))]
  // The plain middle does where it sees every corner well.
  if (best[2] > 0.08) return best
  for (let i = 1; i < 40; i++)
    for (let j = 1; j < 40; j++) {
      const at: [number, number] = [x + ((X - x) * i) / 40, z + ((Z - z) * j) / 40],
        far = inside(...at)
      if (far > best[2]) best = [...at, far]
    }
  return best
}
// The upper face of one flag in rings round its middle: worn, chipped edges with sand trodden
// over them, and a skin that is nowhere quite even.
function flag(
  line: readonly (readonly number[])[],
  roll: () => number,
  sand: (x: number, z: number) => number,
) {
  const [cx, cz, clear] = heart(line)
  const own = mix(0xc6c0b3, 0xe6e2d8, roll()),
    warm = roll(),
    up = 0.013 + 0.002 * roll()
  const paint = (x: number, y: number, z: number) => {
    const face = mix(
      mix(own, 0xd8c8a8, 0.25 * warm),
      0x9c927f,
      0.55 * noise(x * 2.1, z * 2.1) + 0.32 * noise(x * 7, z * 7),
    )
    return mix(face, sand(x, z), (y < up - 0.002 ? 0.55 : 0.16) * noise(x * 6 + 9, z * 6))
  }
  // A flag bent round a corner has no such middle and stays one plain face.
  if (clear < 0.01)
    return painted(
      new T.ShapeGeometry(new T.Shape(line.map(([x, z]) => new T.Vector2(x, -z))))
        .rotateX(-Math.PI / 2)
        .translate(0, up, 0),
      paint,
    )
  const rim: [number, number][] = []
  // How far each side stands back from its joint.
  const back = line.map(() => 0.004 + 0.022 * roll() ** 1.6)
  line.forEach(([x, z], i) => {
    const k = (i + 1) % line.length,
      [X, Z] = line[k],
      n = Math.max(2, Math.round(Math.hypot(X - x, Z - z) / 0.13))
    for (let j = 0; j < n; j++) {
      const t = j / n,
        px = x + (X - x) * t,
        pz = z + (Z - z) * t,
        l = Math.hypot(px - cx, pz - cz),
        near = Math.min(t, 1 - t) * n
      const chip = 0.012 * noise(px * 11 + 3, pz * 11) + (near < 0.5 ? 0.014 * roll() : 0)
      const off = l - (back[i] + (t ? 0 : back[(i + line.length - 1) % line.length]) / 2) - chip
      rim.push([(px - cx) / l, (pz - cz) / l].map((d) => d * off) as [number, number])
    }
  })
  // Wound so that the face looks up.
  const turn = rim.reduce((q, [x, z], i) => {
    const [X, Z] = rim[(i + 1) % rim.length]
    return q + x * Z - X * z
  }, 0)
  if (turn < 0) rim.reverse()
  const rings = [0.02, 0.4, 0.74, 0.94, 1]
  return sheet(
    rim.length,
    rings.length - 1,
    (u, v) => {
      const [x, z] = rim[Math.round(u * rim.length) % rim.length],
        t = rings[Math.round(v * (rings.length - 1))]
      return [cx + x * t, up - (t === 1 ? 0.003 : 0), cz + z * t]
    },
    paint,
  )
}
// Lawn and paving meet level, with a strip of loose sand between them (A47177).
function edge() {
  const at = (r: number, a: number): V3 => {
    const k = Math.PI / 4,
      l = r / Math.cos(((a / k) % 1) * k - k / 2)
    return [l * Math.sin(a - k / 2), 0.0102, -l * Math.cos(a - k / 2)]
  }
  return sheet(
    160,
    3,
    (u, v) => at(ring.lawn - 0.06 + (ring.kerb + 0.14 - ring.lawn + 0.06) * v, u * 1.99999 * Math.PI),
    (x, _y, z) => mix(0x857d6c, 0xb0a792, 0.6 * noise(x * 19, z * 19) + 0.4 * noise(x * 5, z * 5)),
  )
}
// The cube of stone in the lawn: rough from the quarry on its sides, smooth on top.
function cube() {
  const h = ring.stone,
    [low, top] = [0, 0.78],
    n = 64
  const parts: T.BufferGeometry[] = []
  const rough = (a: number, y: number) =>
    0.02 * (noise(a * 9, y * 9) - 0.5) +
    0.014 * (noise(a * 34 + 7, y * 40) - 0.5) +
    0.024 * (noise(a * 80, y * 92 + 3) - 0.5)
  const paint = (x: number, y: number, z: number) =>
    mix(0xe9e4d6, 0xb9b09e, 0.75 * noise(x * 14 + z * 9, y * 16) + 0.12 * noise(x * 50, y * 50 + z * 40))
  for (let k = 0; k < 4; k++) {
    const g = sheet(
      n,
      n,
      (u, v) => {
        const a = 2 * u - 1,
          edge = Math.min(1, 9 * (1 - Math.abs(a)), 14 * (1 - v)),
          y = low + (top - low) * v
        return [a * h, y, h + edge * rough(a * h + 3 * k, y)]
      },
      paint,
    )
    g.rotateY((k * Math.PI) / 2)
    parts.push(g)
  }
  parts.push(
    sheet(
      10,
      10,
      (u, v) => [(2 * u - 1) * h, top, (1 - 2 * v) * h],
      (x, _y, z) => mix(0xe6dfce, 0xc9bfaa, 0.7 * noise(x * 7, z * 7)),
    ),
  )
  return fuse(...parts)
}

// A run of boards along a line: a rounded lip, and a groove every 24 cm.
function boards(
  line: readonly Corner[],
  foot: number,
  top: number,
  [sx, sz]: readonly [number, number],
) {
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]].map(([x, z]) => [x * sx, z * sz])
    const dx = b[0] - a[0],
      dz = b[1] - a[1],
      l = Math.hypot(dx, dz),
      turn = (Math.atan2(dz, dx) * 180) / Math.PI
    const [x, z] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
    box(x, foot, z, l + 0.03, top - foot - 0.01, 0.03, board, turn)
    box(x, top - 0.03, z, l + 0.075, 0.03, 0.075, lip, turn)
    box(x, top - 0.045, z, l + 0.05, 0.015, 0.05, board, turn)
    for (let y = top - 0.24; y > foot + 0.05; y -= 0.235) {
      box(x, y, z, l + 0.046, 0.022, 0.046, lip, turn)
      box(x, y - 0.007, z, l + 0.036, 0.007, 0.036, groove, turn)
    }
  }
}
function planters() {
  finish('coat', () => {
    for (const q of quarters) {
      boards(beds.low.line.slice(0, 4), 0, beds.low.top, q)
      boards(beds.middle.line.slice(0, 10), 0, beds.middle.top, q)
      boards(beds.end.line, 0, beds.end.top, q)
      boards(beds.high.line.slice(0, 5), 0.7, beds.high.top, q)
      boards(beds.high.line.slice(4), 0, beds.high.top, q)
    }
  })
  finish('plain', () =>
    whole('greber-soil', () =>
      fuse(
        ...quarters.flatMap(([sx, sz]) =>
          Object.values(beds).map(({ top, line }) => {
            const own = line.map(([x, z]) => [x * sx, z * sz])
            const g = flat(sx * sz > 0 ? own : own.reverse(), 0.02).translate(0, top - 0.09, 0)
            return painted(g, (x, _y, z) => mix(soil, 0x5b4c3b, noise(x * 8, z * 8)))
          }),
        ),
      ),
    ),
  )
}

// A long bench of brown slats: narrow ones in pairs and broad ones between, on
// wooden trestles.
function bench() {
  const { from, to } = benches
  const mid = (from + to) / 2,
    long = to - from,
    parts: T.BufferGeometry[] = []
  const roll = dice(47)
  // Distance behind the front edge, height, width, and lean of each slat.
  const slats: [number, number, number, number][] = [
    [0.022, 0.42, 0.06, 80],
    [0.06, 0.44, 0.05, 14],
    [0.125, 0.448, 0.05, 2],
    [0.19, 0.445, 0.05, -4],
    [0.255, 0.437, 0.05, -7],
    [0.32, 0.428, 0.05, -8],
    [0.39, 0.42, 0.06, -8],
    [0.462, 0.475, 0.055, 74],
    [0.482, 0.545, 0.06, 74],
    [0.512, 0.645, 0.115, 74],
    [0.54, 0.74, 0.05, 74],
    [0.556, 0.797, 0.05, 74],
    [0.578, 0.865, 0.085, 74],
    [0.605, 0.93, 0.035, 60],
  ]
  for (const [d, y, w, lean] of slats) {
    const own = mix(0x705f53, 0x8d7a6a, roll())
    const g = slab(0, -0.012, 0, long - 0.01 * roll(), 0.024, w, (x, _y, z) =>
      mix(own, 0x51443b, 0.4 * noise(x * 1.7 + d * 40, z * 60 + d * 90)),
    )
    g.rotateX((lean * Math.PI) / 180).translate(mid, y, -benches.front - d)
    parts.push(g)
  }
  for (let i = 0; i < 4; i++) {
    const x = -1.21 + i * 0.93
    if (x > to) break
    const leg = 0x6e5d50
    const rear = slab(0, 0, 0, 0.055, 0.93, 0.07, leg)
    rear.rotateX((-10 * Math.PI) / 180).translate(x, 0, -benches.front - 0.47)
    parts.push(
      slab(x, 0, -benches.front - 0.09, 0.06, 0.42, 0.075, leg),
      slab(x, 0.34, -benches.front - 0.27, 0.05, 0.075, 0.46, leg),
      rear,
    )
  }
  return fuse(...parts)
}

// The planter on the head of a tower: four boards that flare from a square frame.
const tray = { low: 0.21, high: 0.405, foot: 3.65, top: 3.9 }
function trayShape() {
  const { low, high, foot, top } = tray
  const parts: T.BufferGeometry[] = []
  for (let k = 0; k < 4; k++) {
    const turned = (g: T.BufferGeometry) => g.rotateY((k * Math.PI) / 2)
    const grey = (x: number, y: number, z: number) =>
      mix(0xd0cfc6, 0xb3b1a7, 0.6 * noise(x * 5 + z * 5, y * 9))
    parts.push(
      turned(
        sheet(
          3,
          1,
          (u, v) => {
            const r = low + (high - low) * v
            return [(2 * u - 1) * r, foot + (top - foot) * v, r]
          },
          grey,
        ),
      ),
      turned(
        sheet(
          3,
          1,
          (u, v) => {
            const r = low + (high - low) * v - 0.022
            return [(1 - 2 * u) * r, foot + (top - foot) * v, r]
          },
          0x8d8a80,
        ),
      ),
      turned(
        sheet(
          3,
          1,
          (u, v) => {
            const r = high - 0.022 * v
            return [(2 * u - 1) * r, top, r]
          },
          0xdad8cf,
        ),
      ),
      // The square frame the boards stand in.
      turned(slab(0, foot - 0.05, low - 0.015, 2 * low + 0.03, 0.055, 0.045, grey)),
    )
  }
  parts.push(
    slab(0, foot + 0.002, 0, 2 * low, 0.015, 2 * low, 0x8f8c82),
    slab(0, top - 0.06, 0, 2 * high - 0.1, 0.01, 2 * high - 0.1, soil),
  )
  return fuse(...parts.map((g) => g))
}
// Four posts that draw in a little towards the foot.
function posts() {
  const parts: T.BufferGeometry[] = []
  const grey = (x: number, y: number, z: number) =>
    mix(0xb9b5a8, 0x928d80, noise(x * 30 + z * 30, y * 4))
  for (const sx of both)
    for (const sz of both) {
      const at = (y: number) => 0.13 + (0.055 * (y - 0.8)) / 2.8
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2
        parts.push(
          sheet(
            1,
            4,
            (u, v) => {
              const y = 1.05 + 2.55 * v,
                q = 0.024,
                e = (2 * u - 1) * q
              return [
                sx * at(y) + Math.cos(a) * e + Math.sin(a) * q,
                y,
                sz * at(y) - Math.sin(a) * e + Math.cos(a) * q,
              ]
            },
            grey,
          ),
        )
      }
    }
  return fuse(...parts)
}

// Nasturtiums round a tower. Their stems start in the bed and reach `top`. With leaves that
// stand off a hand from the stems the columns are nearly as broad as the planters over them, and
// they bulge where they please, so the rails and posts stand deep in the leaves. The last shoots
// at the top are thin and stray.
function climbers(x: number, z: number, top: number, seed: number) {
  const r = dice(seed * 31 + 47),
    plants: Seedling[] = []
  const foot = 0.95
  // A shorter climber is a weaker one.
  const strong = Math.min(1, 0.55 + 0.45 * ((top - 1.6) / 1.7))
  // Some columns are lean and some have grown into the next.
  const lean = 0.8 + 0.32 * r()
  for (let h = foot; h < top - 0.25; h += 0.18) {
    const t = (h - foot) / (top - foot)
    const crown = Math.max(0, t - 0.72) / 0.28
    const n = Math.round((8 + 4 * (1 - t)) * strong * (0.75 + 0.25 * lean) * (1 - 0.4 * crown))
    for (let i = 0; i < n; i++) {
      const a = (6.283 * (i + 0.9 * r())) / n + 2.4 * h
      const bulge =
        0.055 * Math.sin(2.6 * h + 2.1 * seed) +
        0.06 * Math.sin(2 * a + 1.7 * seed + 1.9 * h) +
        0.04 * Math.sin(3 * a - 3.1 * h)
      const half = strong * (0.16 * lean + 0.17 * (1 - t) ** 2 + 0.8 * bulge) * (1 - 0.4 * crown ** 2)
      // Near the top it is patchy, so that posts and sky show through.
      if (crown > 0 && Math.sin(2 * a + 1.7 * seed) + 0.8 * r() < -0.9 + 0.8 * crown) continue
      const [c, s] = [Math.sin(a), Math.cos(a)],
        out = half * (0.8 + 0.28 * r())
      const wide = Math.max(Math.abs(c), Math.abs(s)) ** 0.5
      plants.push({
        x: x + (c * out) / wide,
        y: h + 0.14 * (r() - 0.5),
        z: z + (s * out) / wide,
        size: 0.66 + 0.3 * r(),
        height: Math.min(1.1, (top - h + 0.16 * r()) / 0.6),
        turn: a + 0.8 * (r() - 0.5),
        tilt: new T.Vector3(
          -c * 0.12 * (1 - t) + 0.3 * (r() - 0.5),
          1,
          -s * 0.12 * (1 - t) + 0.3 * (r() - 0.5),
        ).normalize(),
        colour: [0x7a2018, 0x8e2c1a, 0xb55a26, 0xcf9a3c][Math.floor(4 * r() ** 1.8)],
        // Hollows between the bulges are dark.
        shade: Math.min(0.7, Math.max(0, 0.18 - 3.2 * bulge) + 0.25 * r()),
      })
    }
  }
  grow('capucine', plants)
}
export function towerRows() {
  for (const [k, { turn, out, step, climbed }] of towers.entries())
    group(0, 0, 0, turn, () => {
      const at = (i: number) => (i - 1.5) * step
      finish('timber', () => {
        for (let i = 0; i < 4; i++) {
          whole('greber-tower', posts, at(i), 0, -out)
          for (const s of both) box(at(i), 2.17, -out + s * 0.18, 0.4, 0.05, 0.018, 0xc6c2b5)
        }
        // Three rails run along each row, before and behind the posts.
        for (const y of [3.13, 2.96, 2.79])
          for (const s of both) box(0, y, -out + s * 0.2, 3 * step + 0.42, 0.055, 0.018, 0xc6c2b5)
      })
      finish('coat', () => {
        for (let i = 0; i < 4; i++) whole('greber-tray', trayShape, at(i), 0, -out)
      })
      const r = dice(k * 17 + 370)
      const sprigs: Seedling[] = []
      for (let i = 0; i < 4; i++) {
        climbers(at(i), -out, climbed[i], 4 * k + i)
        for (let j = 0; j < 6; j++)
          sprigs.push({
            x: at(i) + 0.54 * (r() - 0.5),
            y: tray.top - 0.07,
            z: -out + 0.54 * (r() - 0.5),
            size: 0.75 + 0.35 * r(),
            height: 0.8 + 0.75 * r(),
            turn: 6.3 * r(),
            tilt: new T.Vector3(0.7 * (r() - 0.5), 1, 0.7 * (r() - 0.5)).normalize(),
          })
      }
      grow('privetSprig', sprigs)
    })
}

// Plants spread over a plot at about `gap` metres, uneven, leaning out over the edge
// that faces the middle. `make` says what stands at a place, or nothing.
type Pick = { kind: Species; size: number; tall?: number; colour?: number }
function fill(
  line: Corner[],
  y: number,
  gap: number,
  seed: number,
  make: (r: () => number, x: number, z: number, edge: number) => Pick | undefined,
) {
  const r = dice(seed * 13 + 530)
  const found = new Map<Species, Seedling[]>()
  const xs = line.map((p) => p[0]),
    zs = line.map((p) => p[1])
  for (let x = Math.min(...xs); x < Math.max(...xs); x += gap)
    for (let z = Math.min(...zs); z < Math.max(...zs); z += gap) {
      const px = x + gap * r(),
        pz = z + gap * r()
      let inside = false,
        edge = 9,
        nx = 0,
        nz = 0
      line.forEach(([ax, az], i) => {
        const [bx, bz] = line[(i + 1) % line.length]
        if (az > pz !== bz > pz && px < ((bx - ax) * (pz - az)) / (bz - az) + ax) inside = !inside
        const l2 = (bx - ax) ** 2 + (bz - az) ** 2,
          t = Math.max(0, Math.min(1, ((px - ax) * (bx - ax) + (pz - az) * (bz - az)) / l2))
        const [qx, qz] = [ax + t * (bx - ax), az + t * (bz - az)],
          d = Math.hypot(px - qx, pz - qz)
        if (d < edge) [edge, nx, nz] = [d, (qx - px) / (d + 0.001), (qz - pz) / (d + 0.001)]
      })
      if (!inside || edge < 0.03) continue
      const got = make(r, px, pz, edge)
      if (!got) continue
      const lean = 0.75 * Math.max(0, 1 - edge / 0.28) ** 1.3
      const list = found.get(got.kind) ?? []
      list.push({
        x: px,
        y: y - 0.075,
        z: pz,
        size: got.size * (0.85 + 0.3 * r()),
        height: (got.tall ?? got.size) * (0.8 + 0.4 * r()),
        turn: got.kind === 'potTrail' ? Math.atan2(nx, nz) + 0.6 * (r() - 0.5) : 6.3 * r(),
        tilt: new T.Vector3(lean * nx + 0.3 * (r() - 0.5), 1, lean * nz + 0.3 * (r() - 0.5)).normalize(),
        colour: got.colour,
      })
      found.set(got.kind, list)
    }
  for (const [kind, plants] of found) grow(kind, plants)
}
const violets = [0x665d90, 0x776da6, 0x585084, 0x9d97c4, 0xe9e6ee, 0x7f5c80]
const lilacs = [0xb3aed0, 0xcfcbdc, 0x9d98c4]
const golds = [0xe0a02c, 0xe8b84a, 0xd9772a, 0xf0dc9a]
const from = <A>(list: A[], r: () => number) => list[Math.floor(list.length * r())]

const hanging = (r: () => number, size: number): Pick =>
  r() < 0.5 ? { kind: 'potTrail', size } : { kind: 'petuniaLate', size, colour: from(violets, r) }

// A shrub that was never cut: boughs of all lengths rise and fan out from one foot, with broad
// glinting leaves at their ends and the dark behind them open. A47960S.
function raggedBush(x: number, y: number, z: number, wide: number, tall: number) {
  const r = dice(911)
  const sprigs: Seedling[] = []
  for (let i = 0; i < 60; i++) {
    const a = 2.39996 * i + 0.6 * (r() - 0.5),
      flat = Math.sqrt((i + 0.4) / 60)
    // The outermost boughs hang.
    const reach = wide * flat * (0.72 + 0.55 * r()),
      top = tall * (1 - 0.62 * flat ** 2.6) * (0.7 + 0.5 * r())
    const [c, s] = [Math.cos(a), Math.sin(a)]
    for (let k = 0; k < 4; k++) {
      const t = 1 - 0.2 * k - 0.1 * r()
      const out = reach * Math.sin(Math.min(1, 1.15 * t) * 1.5708)
      sprigs.push({
        x: x + c * out + 0.06 * (r() - 0.5),
        y: y + Math.max(0.02, (top - 0.2) * t ** 1.15),
        z: z + s * out + 0.06 * (r() - 0.5),
        size: 0.95 + 0.35 * r(),
        height: 1 + 0.6 * r(),
        turn: 6.3 * r(),
        tilt: new T.Vector3(c * (0.25 + 0.9 * flat), 1 - 0.55 * flat, s * (0.25 + 0.9 * flat))
          .add(new T.Vector3(0.5 * (r() - 0.5), 0, 0.5 * (r() - 0.5)))
          .normalize(),
        shade: Math.min(0.8, 0.24 * k * (1.1 - 0.5 * flat)),
      })
    }
  }
  grow('darkSprig', sprigs)
}

export function flowers() {
  for (const [q, [sx, sz]] of quarters.entries()) {
    const turned = (line: readonly Corner[]): Corner[] => line.map(([x, z]) => [x * sx, z * sz])
    // Petunias, violet and white, heaped in the low boxes and hanging out of them.
    fill(turned(beds.low.line), beds.low.top, 0.11, q, (r, _x, _z, edge) => {
      if (edge < 0.2 && r() < 0.62) return hanging(r, 1.1 + 0.3 * r())
      const p = r()
      return p < 0.2
        ? { kind: 'petunia', size: 0.75, tall: 0.95, colour: from(violets, r) }
        : p < 0.42
          ? { kind: 'petuniaLate', size: 1.2, tall: 1.8, colour: from(violets, r) }
          : { kind: p < 0.62 ? 'foliage' : 'privetSprig', size: p < 0.62 ? 1 : 1.25, tall: 2.5 }
    })
    // The planters behind the benches: a close shrubby mass with small pale and yellow
    // heads. Petunias and hanging nasturtiums at its corners and by the herms.
    fill(turned(beds.middle.line), beds.middle.top, 0.19, 10 + q, (r, x, z, edge) => {
      const [u, v] = [Math.abs(x), Math.abs(z)]
      if (u < 2.3) {
        if (edge < 0.2 && r() < 0.6) return hanging(r, 1.1)
        const p = r()
        return p < 0.13
          ? { kind: 'petunia', size: 0.75, tall: 0.85, colour: from(violets, r) }
          : p < 0.32
            ? { kind: 'petuniaLate', size: 0.95, colour: from(violets, r) }
            : { kind: p < 0.5 ? 'foliage' : 'privetSprig', size: p < 0.5 ? 0.75 : 1 }
      }
      if (v < 2.6 && u > 5.2) {
        if (edge < 0.15 && r() < 0.35) return { kind: 'potTrail', size: 0.9 }
        return r() < 0.12
          ? { kind: 'petunia', size: 0.6, colour: from(violets, r) }
          : { kind: 'foliage', size: 0.75 }
      }
      const corner = Math.min(Math.hypot(u - 2.5, v - 4.95), Math.hypot(u - 5.1, v - 2.35))
      if (corner < 0.42 && edge < 0.14 && r() < 0.55) return { kind: 'potTrail', size: 1 }
      const p = r()
      if (p < 0.13)
        return { kind: 'phlox', size: 1.5, tall: 1.9, colour: r() < 0.7 ? from(lilacs, r) : 0xf1eee4 }
      if (p < 0.19) return { kind: 'marigold', size: 1, tall: 1.5, colour: from(golds, r) }
      // It leans over the backs of the benches.
      return { kind: 'privetSprig', size: 1.25, tall: 1.75 }
    })
    // Broad low leaves with a few violet flowers on the outer step. The boards of the high
    // bed show over them. A47960S.
    fill(turned(beds.end.line), beds.end.top, 0.2, 30 + q, (r) => {
      const p = r()
      return p < 0.55
        ? { kind: 'foliage', size: 0.8, tall: 0.75 + 0.5 * r() }
        : p < 0.68
          ? { kind: 'petunia', size: 0.6, colour: from(violets, r) }
          : p < 0.78
            ? { kind: 'privetSprig', size: 0.75 }
            : undefined
    })
    // Ageratum along the front of the high bed, the nasturtiums' own leaves behind.
    fill(turned(beds.high.line), beds.high.top, 0.2, 20 + q, (r, x, z, edge) => {
      const [u, v] = [Math.abs(x), Math.abs(z)]
      const front = u < 2.1 ? v < 6.85 : u * 0.66 + v * 0.75 < 6.65
      if (!front)
        return edge < 0.2 && r() < 0.5
          ? { kind: 'potTrail', size: 1 }
          : r() < 0.1
            ? { kind: 'nasturtium', size: 1, colour: from(golds, r) }
            : undefined
      if (r() < 0.08) return { kind: 'marigold', size: 1.1, colour: from(golds, r) }
      if (r() < 0.62) return { kind: 'foliage', size: 0.7 }
      return { kind: 'ageratum', size: 1, tall: 1.05, colour: from(lilacs, r) }
    })
    // Round evergreens at both ends of the ways in. The one nearest A47960S is larger.
    const large = sx < 0 && sz > 0
    planting('ball', sx * 5.75, beds.middle.top - 0.04, sz * 2.22, 0.66, 0.72, 0.66)
    if (!large) planting('ball', sx * 7.05, beds.end.top - 0.04, sz * 2.24, 0.86, 0.8, 0.86)
    else {
      // It hides the end of the planter and hangs down almost to the paving.
      raggedBush(-7.2, 0.1, 2.14, 0.74, 1.32)
    }
    // Loose shrubs close the garden behind the towers, thickest between two rows.
    const shrub = (kind: Species, a: Corner, b: Corner, n: number, size: number, depth = 0.45) =>
      thicket(kind, [a[0] * sx, a[1] * sz], [b[0] * sx, b[1] * sz], n, {
        size,
        depth,
        shade: 0.5,
        uneven: 0.2,
      })
    // The house's white wall shows between them. A47177.
    shrub('thicket', [2.05, -7.95], [2.45, -7.9], 6, 1.95, 0.3)
    shrub('thicket', [3.05, -7.65], [3.6, -7.4], 8, 1.75, 0.3)
    // None hides the last tower of the south-western row in A47960S.
    if (sx < 0 && sz < 0) shrub('thicket', [3.9, -7.2], [4.4, -6.9], 5, 1.9)
    else shrub('thicket', [3.9, -7.2], [7.1, -4.6], 28, 1.9)
    shrub('thicket', [1.3, -8.1], [1.7, -8.1], 2, 1.1, 0.1)
    // A strip of turf round the outside.
    grassPlot(
      'greber-turf-' + q,
      turned([
        [0, -7.73],
        [2.68, -7.73],
        [6.78, -4.27],
        [7.46, -4.27],
        [7.46, -4.9],
        [3.6, -8.55],
        [0, -8.55],
      ]),
      () => 0.04,
    )
  }
  // One small fir stands among them by the Fontaine house. A47177.
  grow('spruce', [{ x: 1, y: 0, z: -8.05, size: 0.34, height: 0.4, turn: 1 }])
}

export function greberGarden() {
  group(ring.x, 0, ring.z, 0, () => {
    // Not a 'flag-' relief: that stone has one colour, and here every flag has its own.
    finish('stone', () => {
      whole('greber-flags', flags)
      whole('greber-edge', edge)
      whole('greber-cube', cube)
    })
    const lawnSide: Corner[] = Array.from({ length: 8 }, (_, k) => {
      const a = ((k + 0.5) * Math.PI) / 4,
        r = (ring.lawn + 0.01) / Math.cos(Math.PI / 8)
      return [r * Math.sin(a), -r * Math.cos(a)]
    })
    grassPlot('greber-lawn', lawnSide, () => 0.03)
    planters()
    finish('timber', () => {
      for (const turn of benches.turns) group(0, 0, 0, turn, () => whole('greber-bench', bench))
    })
    towerRows()
    flowers()
    // Chairs where the plates have them.
    chair('slat', 0.45, -4.72, 205, 0)
    chair('slat', -2.94, -2.95, 65, 0)
    chair('iron', -2.84, -3.45, 140, 0)
    chair('slat', -2.38, -3.8, 71, 0)
    chair('iron', -1.9, -4.2, 165, 0)
  })
}
