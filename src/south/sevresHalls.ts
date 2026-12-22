// The two halls of Sèvres and the court between them, in metres. The plan is
// read from the vertical air photograph of 24 May 1925. The heights and the
// corners of the south faces come from A45501S, A45520S and A45583S solved
// together. They agree with the plan within half a metre.
import * as T from 'three'
import { backedPane, beam, both, box, finish, group, relief } from '../kit.ts'
import { inscription } from '../lettering.ts'
import {
  blooms,
  ease,
  fuse,
  hedge,
  jointed,
  painted,
  planting,
  sheet,
  slab,
  turned,
  type V3,
} from '../southKit.ts'
import { fit, garden, hall, piers } from './sevresSites.ts'
import { mix, noise, white } from './faience.ts'
import { sevresGarden } from './sevresGarden.ts'

const wide = hall.long / 2,
  half = hall.deep / 2
const lip = 4.86,
  top = 6.02,
  dado = 2.95
const bronze = 0x4a3f30
type P2 = [x: number, z: number]
// Eight sides, the two ends bowed. South face first, then round by the east.
function outline(out = 0): P2[] {
  const w = wide + out,
    d = half + out,
    [cx, cz] = hall.cut
  const end = (s: number): P2[] =>
    Array.from({ length: 13 }, (_, i) => {
      const t = (i / 12) * 2 - 1
      return [s * (w + 0.42 * (1 - t * t)), -s * t * (d - cz)]
    })
  return [[cx - w, d], [w - cx, d], ...end(1), [w - cx, -d], [cx - w, -d], ...end(-1), [cx - w, d]]
}
const run = (path: P2[]) => {
  const at = [0]
  for (let i = 1; i < path.length; i++)
    at.push(at[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]))
  return at
}
// Lime wash over staff, a little darker where rain runs off the ledge. The
// joints, threads of rain and grain belong to the finish `cast`: painted on
// this coarse mesh they turned into blurred smudges.
function wash(s: number, y: number, ledge: number) {
  const below = ledge - y
  const run = below > 0 ? 0.08 * noise(s * 3.1, 3) * Math.exp(-below * 1.6) : 0
  return mix(0xf1ece1, 0x8f887a, run + 0.03 * noise(s * 0.6, y * 0.9))
}
// A wall that follows `path`, reeded where `reed` is more than nothing.
function along(
  path: P2[],
  y0: number,
  y1: number,
  ledge: number,
  reed = 0,
  skip?: (x: number, z: number) => boolean,
) {
  const at = run(path),
    parts: T.BufferGeometry[] = []
  for (let i = 1; i < path.length; i++) {
    const [a, b] = [path[i - 1], path[i]],
      l = at[i] - at[i - 1]
    if (l < 1e-6 || skip?.((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)) continue
    const n: P2 = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l],
      ribs = Math.max(1, Math.round(l / 0.17))
    // Joints between the cast pieces, about a metre apart (A45501S).
    const pieces = Math.max(1, Math.round(l / 1.02))
    const nu = reed ? ribs * 6 : Math.max(1, Math.round(l / 0.25))
    parts.push(
      jointed(
        sheet(
          nu,
          reed ? 3 : 6,
          (u, v) => {
            // Round reeds with a narrow groove between them.
            const lift = reed * (Math.abs(Math.sin(Math.PI * u * ribs)) ** 0.5 - 1)
            return [
              a[0] + (b[0] - a[0]) * u + n[0] * lift,
              y0 + (y1 - y0) * v,
              a[1] + (b[1] - a[1]) * u + n[1] * lift,
            ]
          },
          (x, y, z) => {
            const s = at[i - 1] + Math.hypot(x - a[0], z - a[1])
            const groove = reed && Math.abs(((((s - at[i - 1]) / l) * ribs) % 1) - 0.5) > 0.42 ? 0.12 : 0
            return mix(wash(s, y, ledge), 0x807868, groove)
          },
        ),
        ([x, , z]) =>
          reed ? [0.5, 9, 0.5, 9] : [(Math.hypot(x - a[0], z - a[1]) / l) * pieces, l / pieces, 0.5, 9],
      ),
    )
  }
  return fuse(...parts)
}
function plate(path: P2[], y: number, paint: number, down = false) {
  const g = new T.ShapeGeometry(new T.Shape(path.map(([x, z]) => new T.Vector2(x, -z)))).rotateX(
    -Math.PI / 2,
  )
  if (down) g.scale(1, -1, 1).index!.array.reverse()
  return painted(g.translate(0, y, 0), paint)
}
const porch = 3.3
// The porch of the west hall, an open mouth between two reeded jambs. A47065X.
const mouth = { z: 0.43, half: 1.46, jamb: 0.7 }
function shell(side: number) {
  const inPorch = (x: number, z: number) =>
    x < -wide + 0.02 && (side > 0 ? Math.abs(z) < porch + 0.3 : Math.abs(z - mouth.z) < mouth.half + 0.5)
  const face = outline(),
    edge = outline(0.36),
    inner = outline(-0.24)
  const g = fuse(
    along(face, 0, dado, lip, 0.009, inPorch),
    along(outline(0.03), dado, dado + 0.05, lip, 0, inPorch),
    along(face, dado + 0.05, lip, lip, 0, inPorch),
    // The ledge throws the shadow line; the fascia stands flush with the wall.
    along(edge, lip, lip + 0.1, lip + 0.1),
    plate(edge, lip, 0xcfc8b9, true),
    plate(edge, lip + 0.1, 0xe6e0d3),
    along(outline(0.02), lip + 0.1, top, top),
    along([...inner].reverse(), top - 0.42, top, top),
    plate(inner, top - 0.42, 0x8d897f),
  )
  // Coping of the fascia, a strip that follows the plan.
  const rim = outline(0.05)
  const cap = sheet(
    rim.length - 1,
    1,
    (u, v) => {
      const i = Math.round(u * (rim.length - 1)),
        q = v > 0.5 ? inner[i] : rim[i]
      return [q[0], top, q[1]]
    },
    0xe9e4d8,
  )
  const whole = fuse(g, cap)
  whole.name = 'jointed shell'
  return whole
}
// Flowered faience panel, 1.5 by 2.7 m.
function panel(flowers: (x: number, y: number) => number) {
  const n = 1.5,
    h = 2.7
  return sheet(
    62,
    108,
    (u, v) => {
      const x = (u - 0.5) * n,
        y = v * h
      return [
        x,
        y,
        0.02 * flowers(x, y) * ease(0, 0.03, Math.min(u, 1 - u)) * ease(0, 0.02, Math.min(v, 1 - v)),
      ]
    },
    (x, y) => mix(white, 0x9fb4c4, 0.32 * (1 - flowers(x, y))),
  )
}
// Local -x faces the court. Two round columns carry the bowed fascia before a
// deep porch. Its door and the tiles beside it are inferred.
function porchFront(flowers: (x: number, y: number) => number) {
  const y = garden.floor * fit.scale,
    back = -wide + 2.1
  const cheek = () =>
    turned(
      [
        [0.7, 0],
        [0.7, lip],
      ],
      40,
      (x, h, z) => wash(8 + Math.atan2(x, z) * 0.7, h, lip),
    )
  for (const s of both)
    finish('cast', () => {
      relief('sevres-cheek', cheek, -wide + 0.62, 0, s * (porch + 0.12), 1, 1, 1, 0xffffff)
    })
  const column = () =>
    turned(
      [
        [0.4, 0],
        [0.4, 0.16],
        [0.34, 0.18],
        [0.335, lip - y - 0.14],
        [0.4, lip - y - 0.12],
        [0.4, lip - y],
      ],
      36,
      (x, h, z) => wash(2 + Math.atan2(x, z) * 0.34, h + y, lip),
    )
  finish('cast', () => {
    for (const s of both) relief('sevres-column', column, -wide - 0.02, y, s * 1.6, 1, 1, 1, 0xffffff)
  })
  box(back + 0.15, 0, 0, 0.3, lip, 2 * porch + 0.6, 0xe9e3d6)
  box(-wide + 1, 0, 0, 2.6, y, 2 * porch + 1, 0xd9d2c4)
  box(-wide + 1, lip - 0.05, 0, 2.6, 0.05, 2 * porch + 1, 0xd8d2c5)
  box(back - 0.03, y, 0, 0.1, 3.3, 3, 0x22211e)
  for (const z of [-1.5, -0.75, 0, 0.75, 1.5]) box(back - 0.1, y, z, 0.07, 3.3, 0.07, bronze)
  for (const h of [0.02, 0.9, 2.45, 3.25]) box(back - 0.1, y + h, 0, 0.06, 0.06, 3.05, bronze)
  for (const z of [-1.12, -0.37, 0.37, 1.12])
    backedPane(back - 0.09, y + 0.96, z, 0.03, 2.25, 0.68, 0x4a5a5c)
  for (const s of both) {
    relief('sevres-panel', () => panel(flowers), back - 0.02, y + 0.5, s * 2.42, 1, 1, 1, 0xffffff, 90)
    for (const h of [0.36, 3.2]) box(back - 0.04, y + h, s * 2.42, 0.12, 0.14, 1.9, white)
  }
}
function openPorch() {
  const y = garden.floor * fit.scale,
    { z: at, half: w, jamb } = mouth,
    deep = 4.6
  const reeds = () =>
    sheet(
      26 * 6,
      6,
      (u, v) => {
        const a = u * 2 * Math.PI,
          r = jamb + 0.014 * (Math.abs(Math.sin(a * 13)) ** 0.5 - 1)
        return [r * Math.sin(a), lip * v, r * Math.cos(a)]
      },
      (x, h, z) =>
        mix(
          wash(Math.atan2(x, z) * jamb + 9, h, lip),
          0x807868,
          Math.hypot(x, z) < jamb - 0.008 ? 0.3 : 0,
        ),
    )
  for (const s of both)
    relief('sevres-jamb', reeds, -wide + 0.5, 0, at + s * (w + jamb), 1, 1, 1, 0xffffff)
  // The room behind is dark in the plate. Its walls and lamps are inferred.
  const wall = 0x4b443a,
    x = -wide + 0.3 + deep / 2
  box(x, 0, at, deep + 0.6, y, 2 * w + 1.4, 0xb9b1a2)
  box(-wide + 0.3 + deep, y, at, 0.2, lip - y, 2 * w + 1.6, wall)
  for (const s of both) box(x + 0.3, y, at + s * (w + 0.7), deep, lip - y, 0.2, wall)
  box(x, lip - 0.1, at, deep + 0.6, 0.1, 2 * w + 1.6, 0x6a6255)
  for (const s of both) {
    box(-wide + 2.2, 4.05, at + s * 0.62, 0.02, lip - 4.1, 0.02, bronze)
    relief(
      'sevres-lamp',
      () => {
        const g = painted(new T.SphereGeometry(0.2, 24, 16).scale(1, 0.8, 1), 0xf3ead2)
        g.name = 'glazed-lamp'
        return g
      },
      -wide + 2.2,
      3.95,
      at + s * 0.62,
      1,
      1,
      1,
      0xffffff,
    )
  }
}
// Blue globe on the wall, 2 m up, under the round relief. A47065X, A45520S.
function globe(z: number) {
  const t = z / (half - hall.cut[1])
  relief(
    'sevres-globe',
    () => {
      const g = fuse(
        painted(new T.SphereGeometry(0.18, 32, 20), (x, y, q) =>
          mix(0x2a62a6, 0x6fa3d6, noise(x * 9 + q * 7, y * 9)),
        ),
        turned(
          [
            [0.07, 0.16],
            [0.075, 0.23],
            [0.06, 0.23],
            [0, 0.2],
          ],
          20,
          0x4d7fb8,
        ),
        slab(0.12, -0.24, 0, 0.3, 0.07, 0.16, white),
      )
      g.name = 'glazed-globe'
      return g
    },
    -wide - 0.42 * Math.max(0, 1 - t * t) - 0.24,
    2.03,
    z,
    1,
    1,
    1,
    0xffffff,
  )
}
function skylight(x: number, z: number, w: number, d: number, turn = 0) {
  const y = top - 0.42
  group(x, 0, z, turn, () => {
    box(0, y, 0, w, 0.34, d, 0xe4dfd3)
    backedPane(0, y + 0.34, 0, w - 0.2, 0.05, d - 0.2, 0xaab4b1)
    const n = Math.max(2, Math.round(w / 0.7))
    for (let i = 0; i <= n; i++)
      box((i / n - 0.5) * (w - 0.2), y + 0.34, 0, 0.05, 0.09, d - 0.1, 0xd9d4c8)
  })
}
export function sevresHall(side: number, flowers: (x: number, y: number) => number) {
  group(0, 0, 0, side > 0 ? 0 : 180, () => {
    finish('cast', () => relief('sevres-shell' + side, () => shell(side), 0, 0, 0, 1, 1, 1, 0xffffff))
    if (side > 0) porchFront(flowers)
    else openPorch()
    globe(side > 0 ? 4.6 : -3.5)
    // Roof lights of the air photograph. None shows above the fascia from the
    // ground. The stepped roof behind them in A45583S stands further north.
    if (side > 0) {
      skylight(-2.35, -0.3, 7.2, 3.1)
      skylight(-2.3, 4.6, 5.8, 3.2)
      skylight(-2.3, -5.2, 5.8, 4.2)
      for (const z of [-4.4, 4.7]) skylight(5.4, z, 3.5, 2.8)
      skylight(-7.3, -3.9, 2, 2)
    } else {
      box(0.35, top - 0.42, 0, 8.3, 0.3, 8.3, 0xe4dfd3)
      skylight(0.35, 0, 7.1, 7.1)
      for (const u of both) for (const v of both) skylight(0.35 + u * 6.4, v * 5, 2.4, 2.3, 45)
      for (const v of both) skylight(0.35, v * 5.75, 4.6, 2.1)
    }
  })
}

// Stud-link chain from one iron plate to the next, 1.4 m apart. A45505.
const span = piers.x[1] - piers.x[0] - 0.66
function swag() {
  const sag = 0.33,
    pitch = 0.115
  const y = (t: number) => -4 * sag * t * (1 - t)
  const link = fuse(
    painted(new T.TorusGeometry(0.045, 0.012, 7, 16).scale(1.75, 1, 1), 0x2a2927),
    painted(new T.CylinderGeometry(0.008, 0.01, 0.08, 6), 0x2a2927),
  )
  const parts: T.BufferGeometry[] = [],
    m = new T.Matrix4(),
    turn = new T.Quaternion(),
    one = new T.Vector3(1, 1, 1)
  for (let t = 0.03, i = 0; t < 0.985; i++) {
    const lean = Math.atan2(y(t + 0.001) - y(t - 0.001), 0.002 * span)
    turn.setFromEuler(
      new T.Euler(0.35 + (i % 2) * (Math.PI / 2) + 0.12 * Math.sin(i * 5), 0, lean, 'ZYX'),
    )
    parts.push(link.clone().applyMatrix4(m.compose(new T.Vector3((t - 0.5) * span, y(t), 0), turn, one)))
    t += (pitch * Math.cos(lean)) / span
  }
  return fuse(...parts)
}
// The board of A45583S, before the middle opening to the south.
function board(z: number) {
  const y = garden.floor * fit.scale
  box(0, y, z, 1.5, 0.95, 0.09, 0xe8e2d5)
  // One shape for the whole text: single words are too small to be drawn from
  // the far side of the lily pool, where A45520S reads them.
  const text = () => {
    const words = (
      [
        ['MANUFACTURE NATIONALE', 0.8, 1.16, 0.065],
        ['DE', 0.7, 0.08, 0.05],
        ['SEVRES', 0.57, 0.36, 0.07],
        ['ENTREE', 0.4, 0.5, 0.1],
        ['PAR', 0.28, 0.13, 0.05],
        ['LE PAVILLON DE DROITE', 0.14, 1.12, 0.065],
      ] as const
    ).map(([word, line, w, h]) => inscription(word).scale(w, h, 0.012).translate(0, line, 0))
    // Accents of SÈVRES and ENTRÉE.
    const accent = (x: number, line: number, w: number, lean: number) =>
      new T.BoxGeometry(w, 0.012, 0.01).rotateZ(lean).translate(x, line, 0)
    return fuse(
      ...[...words, accent(-0.1, 0.615, 0.03, -0.5), accent(0.12, 0.462, 0.04, 0.5)].map((g) =>
        painted(g, 0x3d3a35),
      ),
    )
  }
  relief('sevres-board-text', text, 0, y, z + 0.047, 1, 1, 1, 0xffffff)
}
// The two rows of piers. Their fronts end in a fine saw edge that stands out
// past the cheeks, as the sunlit corners of A45505 show. The cheeks are smooth.
function pier() {
  const w = 0.55,
    h = 1.9,
    teeth = 36,
    out = 0.015,
    lip = 0.022
  const tone = (q: number, y: number) => wash(q + 1, y, h)
  // Each tooth slants out going up and drops back at its head.
  const saw = (v: number) => {
    const t = (v * teeth) % 1
    return out * (t < 0.7 ? t / 0.7 : (1 - t) / 0.3)
  }
  const rows = teeth * 10
  const front = sheet(6, rows, (u, v) => [(u - 0.5) * (w + 2 * saw(v)), h * v, w / 2], tone)
  // From the edge of the front back to the cheek.
  const edge = (i: number) =>
    sheet(
      1,
      rows,
      (u, v) => {
        const k = i > 0 ? 1 - u : u
        return [i * (w / 2 + k * saw(v)), h * v, w / 2 - lip * (1 - k)]
      },
      tone,
    )
  const face = fuse(front, edge(1), edge(-1))
  const cheek = sheet(
    1,
    12,
    (u, v) => [(u - 0.5) * w, h * v, w / 2],
    (q, y) => wash(q + 5, y, h),
  )
  return fuse(
    face,
    face.clone().rotateY(Math.PI),
    cheek.clone().rotateY(Math.PI / 2),
    cheek.rotateY(-Math.PI / 2),
    slab(0, h - 0.006, 0, w + 0.01, 0.014, w, 0xe9e4d8),
  )
}
// Everything on the raised floor. Its middle is the group's.
export function sevresTerrace() {
  const y = garden.floor * fit.scale
  for (const s of both) {
    const z = s * piers.z
    for (const x of piers.x) {
      relief('sevres-pier', pier, x, y, z, 1, 1, 1, 0xffffff)
      // Iron plates that hold the chains, and a thin cord that hangs from each.
      for (const e of both) {
        box(x + e * 0.3, y + 0.92, z + s * 0.06, 0.03, 0.27, 0.11, 0x24231f)
        box(x + e * 0.302, y + 0.6, z + s * 0.06, 0.008, 0.33, 0.008, 0xb9b2a0)
      }
    }
    piers.x.slice(1).forEach((x, i) => {
      const mid = (piers.x[i] + x) / 2
      // The middle of the north side is left open: the only way in on foot
      // until the halls can be entered.
      if (s > 0 || Math.abs(mid) > 0.5)
        relief('sevres-chain', swag, mid, y + 1.06, z + s * 0.06, 1, 1, 1, 0xffffff)
    })
  }
  board(piers.z - 0.1)
  sevresGarden()
}

// Tricolour hanging slack on a white pole with a tiled foot.
// Read from A46215S; the foot is hidden in the others.
function flagpole() {
  const h = 11
  const tiles = [0x9a7f5a, 0x7d8a74, 0xa8553c, 0x5c6f80, 0xc3a878, 0x8c4a38]
  const parts: T.BufferGeometry[] = [
    turned(
      [
        [0.13, 0],
        [0.13, 3.1],
        [0.09, 3.14],
        [0.05, h],
        [0, h],
      ],
      20,
      (x, y, z) => {
        if (y > 3.11) return 0xe9e6de
        const row = Math.floor(y / 0.12),
          col = Math.floor((Math.atan2(x, z) / Math.PI + 1) * 4)
        return tiles[(row * 5 + col * 3 + ((row * col) % 4)) % 6]
      },
    ),
    slab(0, h, 0, 0.3, 0.04, 0.3, 0xd9d4c8),
  ]
  for (let k = 0; k < 26; k++)
    parts.push(
      turned(
        [
          [0.1315, k * 0.12 - 0.004],
          [0.1315, k * 0.12 + 0.004],
        ],
        20,
        0xcfc6b3,
      ),
    )
  // Bands run down the hoist as the cloth folds on itself.
  const long = 5,
    hoist = 2.4
  const at = (u: number, v: number): V3 => {
    const l = u * long,
      fall = l * 0.92,
      out = 0.5 * Math.sin(Math.min(1, u * 1.15) * 1.5) * (0.35 + 0.65 * v)
    const fold = 0.13 * Math.sin(l * 2.2 + v * 9) * Math.min(1, u * 5)
    return [0.06 + out * 0.9 + fold * 0.35, h - 0.35 - hoist * (1 - v) * (1 - 0.72 * u) - fall, fold]
  }
  for (const [u0, u1, tone] of [
    [0, 1 / 3, 0x2f3f66],
    [1 / 3, 2 / 3, 0xe8e4da],
    [2 / 3, 1, 0xa83a30],
  ])
    for (const back of [false, true])
      parts.push(
        sheet(
          14,
          22,
          (u, v) => {
            const [x, y, z] = at(u0 + (u1 - u0) * u, v)
            return [x, y, z + (back ? -0.004 : 0.004)]
          },
          (x, y, z) => mix(tone, 0x1c1a1a, 0.22 * noise(x * 5 + 3, y * 2) + (z < 0 ? 0.08 : 0)),
          back,
        ),
      )
  return fuse(...parts)
}
// The first is solved from A45501S, A45520S and A45583S. The second lies on its
// line of sight in A46215S where the air photograph has a mast before the wine
// tower; that distance makes it 15 m high.
export function sevresFlags() {
  for (const [x, z, bearing, k] of [
    [10, 259.4, 20, 1],
    [29.2, 296.3, 60, 1.37],
  ])
    relief('sevres-flag', flagpole, x - fit.x, 0, z - fit.z, k, k, k, 0xffffff, bearing)
}
