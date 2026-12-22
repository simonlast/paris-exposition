// The five furnished rooms round Pomone's hall, seen over their ropes.
//
// Salon from plate XXX of the official report, volume IV, dining room from
// plate XXXI, both with the hall photograph. The study, boudoir and smoking
// room are furnished from the plan, Roux-Spitz fig. 26, in the same manner:
// their pieces stand where it draws them, and their looks are inferred.
import * as T from 'three'
import { grow, type Seedling } from './bedding.ts'
import { beam, box, both, drum, finish, group, oval, relief } from './kit.ts'
import { along, type Extras } from './pomoneHall.ts'
import { clamp, dice, fuse, painted, sheet, turned, vase } from './southKit.ts'

type Point = [x: number, z: number]
const ebony = 0x2c211c,
  rosewood = 0x4d2f22,
  gilt = 0xa9824a,
  ivory = 0xe9dfc6,
  plum = 0x4b2a33,
  bronze = 0x5b4630
// Pixels of each cloth on the shared sheet, drawn by tools/pomone_rooms.py.
const sheets = {
  dining: [2, 2, 718, 1098],
  salon: [724, 4, 2044, 876],
  leaf: [2, 1104, 510, 2044],
  silk: [516, 1104, 1020, 1608],
  painting: [1028, 904, 1560, 1476],
  study: [1026, 1502, 2022, 2038],
}
// Hang a paper of w by h metres a repeat over a wall, cutting the last pieces.
function paper(
  extra: Extras,
  l: number,
  y: number,
  h: number,
  kind: 'leaf' | 'silk',
  w: number,
  tall: number,
) {
  const [a, b, c, d] = sheets[kind]
  for (let x = 0; x < l - 1e-3; x += w)
    for (let v = 0; v < h - 1e-3; v += tall) {
      const p = Math.min(w, l - x),
        q = Math.min(tall, h - v)
      extra.picture(p, q, [a, d - ((d - b) * q) / tall, a + ((c - a) * p) / w, d], (g) =>
        g.translate(x + p / 2 - l / 2, y + v + q / 2, 0),
      )
    }
}
const flat =
  (x: number, y: number, z: number, turn = 0) =>
  (g: T.BufferGeometry) =>
    g
      .rotateX(-Math.PI / 2)
      .rotateY(turn)
      .translate(x, y, z)
const ring = (points: Point[], fn: (l: number, i: number) => void) =>
  points.slice(1).forEach((q, i) => along(points[i], q, (l) => fn(l, i)))
// A ceiling over a room, facing down.
function lid(key: string, points: Point[], y: number, tone: number) {
  relief(
    key,
    () => {
      const g = new T.ShapeGeometry(new T.Shape(points.map(([x, z]) => new T.Vector2(x, z)))).rotateX(
        Math.PI / 2,
      )
      return painted(g)
    },
    0,
    y,
    0,
    1,
    1,
    1,
    tone,
  )
}

// A hanging of heavy cloth, straight or caught back to one side.
const drape = (caught: boolean) =>
  sheet(
    54,
    40,
    (u, v) => {
      // Nearly straight, drawn in only low down.
      const gather = !caught ? 1 : v > 0.24 ? 1 - 0.36 * ((1 - v) / 0.76) ** 2.2 : 0.64 + 0.12 * ((0.24 - v) / 0.24) ** 0.7
      const fold = Math.sin(u * 44 + 1.6 * Math.sin(u * 9)) * (0.5 + 0.3 * Math.sin(u * 17))
      return [u * gather, v, 0.045 * fold]
    },
    (x, _y, z) => (z > 0.018 ? 0xffffff : z < -0.015 ? 0x77706c : 0xc2bab4) - (x < 0 ? 1 : 0),
  )
function hanging(x: number, y: number, z: number, w: number, h: number, tone: number, side: number) {
  // A negative width would turn the cloth inside out, so mirror by turning it.
  relief(
    'pomone-drape-' + side,
    () => {
      const g = drape(true)
      if (side > 0) return g
      const p = g.attributes.position.array,
        n = g.attributes.normal.array,
        f = g.index!.array
      for (let i = 0; i < p.length; i += 3) p[i] = -p[i]
      for (let i = 0; i < n.length; i += 4) n[i] = -n[i]
      for (let i = 0; i < f.length; i += 3) [f[i], f[i + 1]] = [f[i + 1], f[i]]
      return g
    },
    x,
    y,
    z,
    w,
    h,
    1,
    tone,
  )
}

// Tub chair: a bowed upholstered back between polished rails.
const tubCloth = () => {
  const back = (r: number, inside: boolean) =>
    sheet(
      30,
      8,
      (u, v) => {
        const a = (u - 0.5) * 3.7
        const top = 0.8 - 0.17 * Math.abs(u * 2 - 1) ** 2.2
        const q = r + (inside ? 0.012 : -0.012) * Math.sin(v * 3.14)
        return [-q * Math.sin(a), 0.4 + (top - 0.4) * v, -q * 1.02 * Math.cos(a)]
      },
      0xffffff,
      !inside,
    )
  return fuse(
    back(0.262, true),
    back(0.305, false),
    vase(
      [
        [0.24, 0.36],
        [0.27, 0.38],
        [0.27, 0.43],
        [0.24, 0.465],
        [0.12, 0.478],
        [0, 0.48],
      ],
      30,
      0xf4eee4,
    ),
  )
}
const tubFrame = () => {
  const parts: T.BufferGeometry[] = []
  const rail = (r: number, h: number, w: number, tone: number) => {
    const at = (u: number) => {
      const a = (u - 0.5) * 3.76
      return [-r * Math.sin(a), h - 0.17 * Math.abs(u * 2 - 1) ** 2.2, -r * 1.02 * Math.cos(a)]
    }
    for (let i = 0; i < 22; i++) {
      const p = at(i / 22),
        q = at((i + 1) / 22)
      const g = new T.BoxGeometry(w, 0.026, Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) + 0.006)
      g.lookAt(new T.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]))
      g.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2)
      parts.push(painted(g, tone))
    }
  }
  rail(0.284, 0.806, 0.056, 0xffffff)
  parts.push(
    turned(
      [
        [0.285, 0.33],
        [0.29, 0.34],
        [0.29, 0.375],
        [0.27, 0.385],
      ],
      30,
      0xffffff,
    ),
  )
  for (const [x, z] of [
    [-0.2, 0.2],
    [0.2, 0.2],
    [-0.18, -0.2],
    [0.18, -0.2],
  ]) {
    const g = new T.CylinderGeometry(0.026, 0.014, 0.35, 8)
    g.rotateX(z < 0 ? 0.16 : -0.05).translate(x, 0.172, z - (z < 0 ? 0.025 : 0))
    parts.push(painted(g))
  }
  for (const s of both)
    parts.push(painted(new T.BoxGeometry(0.036, 0.3, 0.036).translate(s * 0.272, 0.49, 0.085)))
  return fuse(...parts)
}
function tub(x: number, z: number, turn: number, cloth: number, frame: number, size = 1) {
  relief('pomone-armchair', tubCloth, x, 0.02, z, size, size, size, cloth, turn)
  relief('pomone-armchair-frame', tubFrame, x, 0.02, z, size, size, size, frame, turn)
}
// Deep armchair or sofa: a padded shell of the given width.
function sofa(x: number, z: number, turn: number, w: number, d: number, cloth: number, frame: number) {
  group(x, 0.02, z, turn, () => {
    relief('pomone-cushion', cushion, 0, 0.18, 0.03, w - 0.2, 0.24, d - 0.14, cloth)
    relief('pomone-cushion', cushion, 0, 0.34, -d / 2 + 0.12, w - 0.12, 0.5, 0.24, cloth)
    for (const s of both) {
      relief('pomone-cushion', cushion, s * (w / 2 - 0.09), 0.16, 0, 0.19, 0.44, d, cloth)
      for (const e of both) drum(s * (w / 2 - 0.08), 0, e * (d / 2 - 0.09), 0.036, 0.13, frame, 12)
    }
    finish('timber', () => {
      box(0, 0.12, 0, w - 0.04, 0.06, d - 0.05, frame)
      box(0, 0.84, -d / 2 + 0.11, w - 0.2, 0.025, 0.1, frame)
    })
    if (w > 1.4)
      for (let k = 0; k < Math.round(w / 0.6); k++)
        group((k - (Math.round(w / 0.6) - 1) / 2) * 0.62, 0.4, -d / 2 + 0.32, 0, () =>
          relief('pomone-cushion', cushion, 0, 0, 0, 0.42, 0.38, 0.16, [0xa9824a, 0x8a4a42][k % 2], 0),
        )
  })
}
// Rounded block, one by one by one, standing on its base.
const cushion = () => {
  const g = new T.SphereGeometry(1, 28, 20)
  const p = g.attributes.position.array
  for (let i = 0; i < p.length; i += 3) {
    const q = [p[i], p[i + 1], p[i + 2]].map((v) => Math.sign(v) * Math.abs(v) ** 0.38)
    const m = Math.max(...q.map(Math.abs)) || 1
    const k =
      (0.5 * (0.93 + 0.07 / m)) / Math.max(1, Math.hypot(...q.map((v) => Math.abs(v) ** 5)) ** 0.2)
    p[i] = q[0] * k
    p[i + 1] = q[1] * k + 0.5
    p[i + 2] = q[2] * k
  }
  g.computeVertexNormals()
  return painted(g)
}

// A strip of fruiting vine in low relief, one metre by one.
const vine = () => {
  const roll = dice(23)
  const leavesAt = Array.from({ length: 9 }, (_, i) => [
    (i + 0.5) / 9,
    0.32 + 0.36 * ((i * 0.62) % 1),
    roll() * 6.3,
  ])
  const grapes: number[][] = []
  for (let k = 0; k < 4; k++)
    for (let i = 0; i < 12; i++)
      grapes.push([(k + 0.72) / 4 + (roll() - 0.5) * 0.085 * (1 - i / 14), 0.62 - i * 0.034, 0.018])
  return sheet(
    170,
    40,
    (u, v) => {
      let h = v < 0.07 || v > 0.93 ? 0.7 : 0.05
      const stem = Math.abs(v - 0.5 - 0.22 * Math.sin(u * 6.283 * 2))
      if (stem < 0.03) h = Math.max(h, 0.55)
      for (const [x, y, a] of leavesAt) {
        const dx = (u - x) * 1.6,
          dy = (v - y) * 0.4
        const r = Math.hypot(dx, dy),
          t = Math.atan2(dy, dx) + a
        const edge = 0.1 * (0.72 + 0.28 * Math.cos(5 * t))
        if (r < edge) h = Math.max(h, 0.55 + 0.35 * (1 - r / edge) + 0.08 * Math.cos(15 * t))
      }
      for (const [x, y, r] of grapes) {
        const d = Math.hypot((u - x) * 1.6, (v - y) * 0.4) / r
        if (d < 1) h = Math.max(h, 0.6 + 0.4 * Math.sqrt(1 - d * d))
      }
      return [u - 0.5, v, 0.018 * h]
    },
    (_x, _y, z) => (z > 0.014 ? 0xc6a268 : z > 0.009 ? 0x9c7b48 : z > 0.004 ? 0x7d6138 : 0x54402a),
  )
}
// Carved leaves and fruit on a dark front, one by one.
const carving = () => {
  const roll = dice(51)
  const parts = Array.from({ length: 70 }, () => [
    roll(),
    roll(),
    0.05 + 0.05 * roll(),
    roll() * 6.3,
    roll(),
  ])
  return sheet(
    90,
    60,
    (u, v) => {
      let h = 0
      for (const [x, y, r, a, kind] of parts) {
        const dx = (u - x) * 1.5,
          dy = v - y
        const p = dx * Math.cos(a) + dy * Math.sin(a),
          q = dy * Math.cos(a) - dx * Math.sin(a)
        const d = kind > 0.7 ? Math.hypot(dx, dy) / (r * 0.55) : Math.hypot(p / r, q / (r * 0.42))
        if (d < 1)
          h = Math.max(h, (0.55 + 0.4 * kind) * Math.sqrt(1 - d * d) + (Math.abs(q) < 0.004 ? 0.1 : 0))
      }
      return [u - 0.5, v, 0.026 * h]
    },
    (_x, _y, z) => (z > 0.018 ? 0xffffff : z > 0.008 ? 0xb8aca4 : 0x5c5350),
  )
}
const reeded = (n: number) => () =>
  sheet(
    n * 4,
    1,
    (u, v) => [u - 0.5, v, 0.012 * Math.abs(Math.sin(u * n * Math.PI))],
    (_x, _y, z) => (z < 0.004 ? 0x6e6258 : 0xffffff),
  )

const bed = (list: Seedling[], pots: Seedling[]) => {
  grow('foliage', list)
  grow('pelargonium', pots)
}
function posy(x: number, y: number, z: number, r: number, n: number, tone: number, seed: number) {
  const roll = dice(seed)
  const green: Seedling[] = [],
    bloom: Seedling[] = []
  for (let i = 0; i < n; i++) {
    const a = i * 2.4,
      q = r * Math.sqrt((i + 0.5) / n)
    const s = {
      x: x + q * Math.sin(a),
      y,
      z: z + q * Math.cos(a),
      size: 0.55 + 0.35 * roll(),
      turn: roll() * 6.3,
      tilt: new T.Vector3(Math.sin(a) * 0.5, 1, Math.cos(a) * 0.5).normalize(),
      shade: 0.3,
    }
    if (i % 2) green.push(s)
    else bloom.push({ ...s, colour: tone })
  }
  bed(green, bloom)
}

// ---------------------------------------------------------------- salon
const cabinet = () => {
  // Half-round case of glass on a fluted foot, with a carved upright.
  const r = 0.36
  const curveAt = (t: number, q: number): [number, number] => {
    const a = (t - 0.5) * Math.PI
    return [q * Math.sin(a), q * 0.92 * Math.cos(a)]
  }
  const skin = (q0: number, y0: number, q1: number, y1: number, tone: number, wave = 0) =>
    sheet(
      wave ? 96 : 30,
      1,
      (u, v) => {
        const [x, z] = curveAt(
          u,
          (q0 + (q1 - q0) * v) * (1 - wave * Math.abs(Math.sin(u * 24 * Math.PI))),
        )
        return [x, y0 + (y1 - y0) * v, z]
      },
      tone,
    )
  const parts = [
    skin(r + 0.08, 0, r + 0.07, 0.04, ebony),
    skin(r + 0.065, 0.04, r + 0.03, 0.15, 0x4a3a2c, 0.05),
    skin(r + 0.03, 0.15, r + 0.045, 0.19, gilt),
    skin(r + 0.045, 0.19, 0, 0.19, ebony),
    skin(r + 0.03, 1.7, r + 0.05, 1.74, gilt),
    skin(r + 0.05, 1.74, r - 0.02, 1.8, ebony),
    skin(r - 0.02, 1.8, 0.1, 1.84, ebony),
  ]
  for (const y of [0.7, 1.2])
    parts.push(
      skin(r - 0.01, y, r - 0.01, y + 0.012, 0xa9b5a8),
      skin(r - 0.01, y + 0.012, 0, y + 0.012, 0x8d998c),
    )
  for (const t of [0.01, 0.3, 0.7, 0.99]) {
    const [x, z] = curveAt(t, r)
    parts.push(painted(new T.BoxGeometry(0.02, 1.52, 0.02).translate(x, 0.95, z), gilt))
  }
  parts.push(painted(new T.PlaneGeometry(0.7, 1.52).translate(0, 0.95, 0.012), 0x8c8474))
  return fuse(...parts)
}
const egg = () =>
  vase(
    [
      [0, 0],
      [0.06, 0],
      [0.05, 0.02],
      [0.1, 0.06],
      [0.14, 0.16],
      [0.14, 0.25],
      [0.1, 0.34],
      [0.05, 0.375],
      [0.055, 0.39],
      [0.03, 0.41],
      [0, 0.415],
    ],
    30,
    0xffffff,
  )
const pianoCase = () => {
  // Plan of a grand, bent side to the right, from the keys at the front.
  const plan = new T.Shape()
  plan.moveTo(-0.74, 0)
  plan.lineTo(0.74, 0)
  plan.lineTo(0.74, 0.72)
  plan.bezierCurveTo(0.72, 1.15, 0.3, 1.1, 0.16, 1.45)
  plan.bezierCurveTo(0.08, 1.86, -0.42, 1.98, -0.68, 1.72)
  plan.lineTo(-0.74, 1.6)
  const slabOf = (y: number, h: number, tone: number, grow = 1) => {
    const g = new T.ExtrudeGeometry(plan, { depth: h, bevelEnabled: false, curveSegments: 14 })
    return painted(
      g
        .rotateX(-Math.PI / 2)
        .scale(grow, 1, grow)
        .translate(0, y, 0),
      tone,
    )
  }
  const parts = [
    slabOf(0.66, 0.022, ivory, 1.012),
    slabOf(0.68, 0.3, 0x2a1f1b),
    slabOf(0.985, 0.03, 0x3a2b24, 1.012),
    // Key bed, fallboard and keys.
    painted(new T.BoxGeometry(1.5, 0.07, 0.32).translate(0, 0.71, 0.15), 0x2a1f1b),
    painted(new T.BoxGeometry(1.3, 0.014, 0.15).translate(0, 0.75, 0.21), 0xf1ead8),
    painted(new T.BoxGeometry(1.5, 0.012, 0.012).translate(0, 0.752, 0.312), ivory),
  ]
  for (const s of both)
    parts.push(painted(new T.BoxGeometry(0.08, 0.2, 0.34).translate(s * 0.71, 0.83, 0.15), 0x2a1f1b))
  for (let i = 0; i < 52; i++)
    if (![0, 3].includes(i % 7))
      parts.push(
        painted(
          new T.BoxGeometry(0.012, 0.014, 0.09).translate((i - 25.8) * 0.0248, 0.763, 0.175),
          0x14100e,
        ),
      )
  // Square tapering legs and the lyre.
  for (const [x, z] of [
    [-0.6, -0.12],
    [0.6, -0.12],
    [-0.4, -1.55],
  ]) {
    const g = new T.CylinderGeometry(0.13, 0.055, 0.64, 4, 1).rotateY(Math.PI / 4)
    parts.push(painted(g.translate(x, 0.34, z), 0x33261f))
    parts.push(painted(new T.BoxGeometry(0.13, 0.04, 0.13).translate(x, 0.02, z), 0x231a16))
  }
  for (const s of both) {
    const g = new T.TorusGeometry(0.17, 0.024, 8, 20, Math.PI).rotateZ(
      s > 0 ? -Math.PI / 2 : Math.PI / 2,
    )
    parts.push(painted(g.scale(0.72, 1.35, 1).translate(0, 0.38, -0.2), 0x2a1f1b))
  }
  parts.push(painted(new T.BoxGeometry(0.3, 0.1, 0.24).translate(0, 0.06, -0.2), 0x231a16))
  return fuse(...parts)
}
const shadeForm = () =>
  sheet(
    66,
    10,
    (u, v) => {
      const a = u * 6.28318
      const r = 0.19 * Math.cos(v * 1.4) ** 0.7 * (0.93 + 0.07 * Math.abs(Math.cos(a * 5.5)))
      return [r * Math.sin(a), 0.24 * v - 0.012 * Math.abs(Math.cos(a * 5.5)) * (1 - v), r * Math.cos(a)]
    },
    (x, _y, z) => (Math.abs(Math.sin(Math.atan2(x, z) * 5.5)) > 0.9 ? 0xd6bf94 : 0xf3e6c8),
  )
function lampTable(x: number, z: number) {
  group(x, 0.02, z, 0, () => {
    finish('timber', () => {
      drum(0, 0, 0, 0.23, 0.05, ebony, 32)
      drum(0, 0.05, 0, 0.21, 0.09, 0x4a382a, 32, 0.9)
      drum(0, 0.6, 0, 0.27, 0.05, 0x4a382a, 32)
      drum(0, 0.65, 0, 0.29, 0.022, ebony, 32)
    })
    drum(0, 0.14, 0, 0.09, 0.46, ivory, 24)
    for (let k = 0; k < 6; k++)
      group(0, 0, 0, k * 60, () => {
        beam(0, 0.13, 0.2, 0, 0.36, 0.265, 0.03, 0.02, k % 2 ? ebony : gilt)
        beam(0, 0.36, 0.265, 0, 0.61, 0.26, 0.03, 0.02, k % 2 ? ebony : gilt)
      })
    drum(0, 0.672, 0, 0.05, 0.03, ivory, 20)
    drum(0, 0.7, 0, 0.018, 0.27, ivory, 16)
    relief('pomone-shade', shadeForm, 0, 0.94, 0, 1, 1, 1, 0xffffff)
  })
}
function salon(extra: Extras) {
  const plan: Point[] = [
    [-3.12, -5.33],
    [-3.95, -6.15],
    [-3.95, -8.95],
    [-3.2, -9.7],
    [3.2, -9.7],
    [3.95, -8.95],
    [3.95, -6.15],
    [3.12, -5.33],
  ]
  // Carpet and its boards.
  finish('timber', () => box(0, -0.012, -7.45, 7.9, 0.026, 4.5, 0x5d4230))
  extra.picture(6.6, 4.1, sheets.salon, flat(0, 0.022, -7.5))
  const top = 3.0
  ring(plan, (l, i) => {
    if (i !== 3) {
      paper(extra, l, 0.12, top - 0.12, 'silk', 1.1, 1.1)
      box(0, 0, -0.05, l + 0.1, 3.5, 0.06, ebony)
    }
    finish('timber', () => box(0, 0, 0.012, l, 0.13, 0.03, ebony))
    finish('coat', () => {
      box(0, top, 0.02, l + 0.03, 0.045, 0.06, gilt)
      // A cove with rows of small gold drops leads to a flat ceiling.
      relief('pomone-cove-strip', cove, 0, top + 0.04, 0, l, 1, 1, 0xe8dcc2)
    })
    if (i === 3) return
    relief('pomone-vine', vine, 0, top - 0.33, 0.012, l, 0.3, 1, 0xffffff)
  })
  lid('pomone-salon-lid', plan, 3.52, 0xe8dcc2)
  // Small gold sprigs all over the ceiling. Official report, plate 30.
  relief(
    'pomone-salon-sprigs',
    () => {
      const parts: T.BufferGeometry[] = []
      for (let i = -8; i <= 8; i++)
        for (let j = 0; j < 9; j++) {
          const x = i * 0.42 + (j % 2) * 0.21,
            z = -5.75 - j * 0.42
          if (Math.abs(x) > 3.45 || Math.hypot(x, z + 7.5) < 0.75) continue
          for (const [u, w] of [[-0.022, 0.03], [0.022, 0.03], [0, 0.05]])
            parts.push(painted(new T.CircleGeometry(w / 2, 5).scale(0.6, 1, 1).rotateZ(-u * 30).rotateX(Math.PI / 2).translate(x + u, 3.514, z), 0xa98242))
        }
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
  for (const [x, w] of [
    [-3.02, 0.36],
    [-1.08, 1.04],
    [1.08, 1.04],
    [3.02, 0.36],
  ])
    group(x, 0, -9.7, 0, () => {
      paper(extra, w, 0.12, top - 0.12, 'silk', 1.1, 1.1)
      relief('pomone-vine', vine, 0, top - 0.33, 0.012, w, 0.3, 1, 0xffffff)
    })
  // Three tall windows with sheer blinds behind plum hangings.
  for (const x of [-2.16, 0, 2.16]) {
    extra.light(1.14, 2.98, 0.62, x, 0.02, -9.73, 9)
    for (const s of both) hanging(x + s * 0.68, 0.02, -9.6, 0.42, 2.96, plum, -s)
    box(x, 2.94, -9.62, 1.36, 0.05, 0.06, gilt)
  }
  for (const s of both) {
    relief('pomone-cabinet', cabinet, s * 1.08, 0, -9.66, 1, 1, 1, 0xffffff)
    relief('pomone-vine', vine, s * 1.08, 0.25, -9.31, 0.1, 1.42, 1, 0xffffff)
    relief('pomone-egg', egg, s * 1.08, 1.84, -9.45, 1, 1, 1, 0xf6eedb)
  }
  relief('pomone-piano', pianoCase, 0.55, 0.02, -7.55, 1, 1, 1, 0xffffff, 160)
  tub(0.05, -6.55, 170, plum, ebony, 0.92)
  tub(-2.15, -9.1, 0, 0x5a3440, gilt, 1.12)
  tub(2.15, -9.1, 0, 0x5a3440, gilt, 1.12)
  tub(-1.85, -7.9, 60, plum, ebony)
  tub(1.75, -5.95, -160, plum, ebony, 0.95)
  sofa(-3.35, -7.5, 90, 2.0, 0.8, 0x5a3440, gilt)
  sofa(2.9, -6.25, -140, 1.35, 0.75, 0x5a3440, gilt)
  lampTable(-1.95, -6.7)
  for (const [x, z] of [
    [1.3, -6.85],
    [2.1, -7.05],
  ]) {
    drum(x, 0.02, z, 0.13, 0.04, ebony, 20)
    drum(x, 0.06, z, 0.03, 0.46, ebony, 12)
    drum(x, 0.52, z, 0.24, 0.025, 0x4a382a, 28)
  }
  // Low bookcase under the painting, on the right.
  group(3.95, 0, -7.55, 90, () => {
    finish('timber', () => {
      box(0, 0, 0.22, 2.0, 0.1, 0.44, ebony)
      box(0, 0.16, 0.2, 1.94, 0.76, 0.4, 0x33251e)
      box(0, 0.92, 0.21, 2.0, 0.035, 0.45, ebony)
      box(-0.72, 0.24, 0.405, 0.42, 0.6, 0.004, 0x14100e)
      box(0.72, 0.24, 0.405, 0.42, 0.6, 0.004, 0x14100e)
      box(0, 0.22, 0.41, 0.98, 0.66, 0.012, 0x4a3529)
    })
    relief('pomone-reeds-40', reeded(60), 0, 0.1, 0.43, 1.96, 0.07, 1, 0x6a5440)
    for (let k = -4; k <= 4; k++)
      for (const s of both)
        beam(k * 0.1, 0.24, 0.418, k * 0.1 + s * 0.1, 0.86, 0.418, 0.004, 0.003, ivory)
    for (const y of [0.42, 0.62])
      for (const s of both) {
        box(s * 0.72, y, 0.3, 0.42, 0.012, 0.22, gilt)
        for (let k = 0; k < 4; k++)
          box(
            s * 0.72 - 0.05,
            y + 0.012 + k * 0.016,
            0.31,
            0.2,
            0.015,
            0.15,
            [0x8a3b30, 0xd9ceb0, 0x3f5a4c][(k + (s > 0 ? 1 : 0)) % 3],
            k * 5,
          )
      }
    const w = 1.6,
      h = 1.7
    extra.picture(w, h, sheets.painting, (g) => g.translate(0, 0.98 + h / 2, 0.05))
    for (const s of both) {
      box(s * (w / 2 + 0.02), 0.96, 0.04, 0.045, h + 0.05, 0.05, gilt)
      box(0, s < 0 ? 0.94 : 0.98 + h, 0.04, w + 0.085, 0.045, 0.05, gilt)
    }
    box(0.1, 0.955, 0.2, 0.18, 0.1, 0.14, 0xe9e2cf)
    posy(0.1, 1.04, 0.2, 0.12, 14, 0xb8463e, 5)
  })
  // The carved bust and its wall lamp in the far corner, plain shapes.
  group(3.45, 0, -9.2, -45, () => {
    box(0, 0, 0, 0.36, 1.0, 0.36, ebony)
    relief('pomone-egg', egg, 0, 1.0, 0, 0.8, 1.1, 0.8, 0xcdbd9c)
  })
  chandelier(0, 3.5, -7.4)
}
const cove = () =>
  sheet(
    40,
    12,
    (u, v) => {
      const a = (v * Math.PI) / 2
      return [u - 0.5, 0.46 * Math.sin(a), 0.62 * (1 - Math.cos(a))]
    },
    0xffffff,
  )
function chandelier(x: number, y: number, z: number) {
  drum(x, y - 0.1, z, 0.05, 0.1, gilt, 20)
  drum(x, y - 0.2, z, 0.3, 0.02, gilt, 32)
  const n = 54
  for (let k = 0; k < n; k++) {
    const a = (k / n) * 6.283
    const r = k % 2 ? 0.29 : 0.2
    oval(
      x + r * Math.sin(a),
      y - 0.3 - (k % 3) * 0.012,
      z + r * Math.cos(a),
      0.014,
      0.1,
      0.014,
      0xe5e9e2,
    )
  }
}

// ---------------------------------------------------------------- dining room
const tableTop = (w: number, d: number, cut: number) => {
  const s = new T.Shape(
    [
      [-w / 2 + cut, -d / 2],
      [w / 2 - cut, -d / 2],
      [w / 2, -d / 2 + cut],
      [w / 2, d / 2 - cut],
      [w / 2 - cut, d / 2],
      [-w / 2 + cut, d / 2],
      [-w / 2, d / 2 - cut],
      [-w / 2, -d / 2 + cut],
    ].map(([x, y]) => new T.Vector2(x, y)),
  )
  return (h: number, tone: number) => () =>
    painted(new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2), tone)
}
const cloche = () =>
  vase(
    [
      [0.045, 0],
      [0.05, 0.02],
      [0.062, 0.1],
      [0.05, 0.16],
      [0.02, 0.18],
      [0, 0.182],
    ],
    20,
    (_x, y) => (y < 0.012 ? 0xa9824a : 0xf6e9c9),
  )
const leafTone = 0xd8bd8b
// The outline of a room moved inwards. The open ends slide along their walls.
function inset(plan: Point[], d: number): Point[] {
  const way = plan.slice(1).map(([x, z], i) => {
    const [a, b] = plan[i],
      l = Math.hypot(x - a, z - b)
    return [(x - a) / l, (z - b) / l]
  })
  return plan.map(([x, z], i) => {
    const p = way[Math.max(0, i - 1)],
      q = way[Math.min(way.length - 1, i)]
    const nx = -p[1] - q[1],
      nz = p[0] + q[0]
    const k = (2 * d) / (nx * nx + nz * nz)
    return [x + nx * k, z + nz * k]
  })
}
function bands(plan: Point[], top: number) {
  const parts: T.BufferGeometry[] = []
  const strip = (from: number, y0: number, to: number, y1: number, tone: number) => {
    const p = inset(plan, from),
      q = inset(plan, to)
    for (let i = 1; i < plan.length; i++)
      parts.push(
        sheet(8, 1, (u, v) => {
          const [a, b] = v ? [q[i - 1], q[i]] : [p[i - 1], p[i]]
          return [a[0] + (b[0] - a[0]) * u, v ? y1 : y0, a[1] + (b[1] - a[1]) * u]
        }, tone),
      )
  }
  for (let k = 0; k < 3; k++) {
    const y = top + k * 0.13,
      d = 0.2 + k * 0.2
    const tone = [0xe5d6b6, 0xeadec2, 0xf0e6cd][k]
    strip(k ? d - 0.2 : 0, y, d, y, tone)
    strip(d, y, d, y + 0.022, 0x4a3324)
    strip(d, y + 0.022, d, y + 0.13, tone)
  }
  return fuse(...parts)
}
function dining(extra: Extras) {
  const plan: Point[] = [
    [5.26, -2.9],
    [5.62, -3.62],
    [9.3, -3.62],
    [9.72, -3.2],
    [9.72, 3.2],
    [9.3, 3.62],
    [5.62, 3.62],
    [5.26, 3.02],
  ]
  finish('timber', () => box(7.5, -0.012, 0, 4.6, 0.026, 7.3, 0x6b4a34))
  extra.picture(3.5, 5.35, sheets.dining, flat(7.45, 0.022, 0.05))
  const top = 3.02
  ring(plan, (l, i) => {
    if (i !== 1 && i !== 3) paper(extra, l, 0.2, top - 0.2, 'leaf', 1.42, 2.63)
    // Solid backs, open only behind the great window.
    if (i !== 3) box(0, 0, -0.05, l + 0.1, 3.5, 0.06, rosewood)
    else {
      for (const s of both) box((s * (l / 2 + 1.59)) / 2, 0, -0.05, l / 2 - 1.49, 3.5, 0.06, rosewood)
      box(0, 2.6, -0.05, 3.1, 0.9, 0.06, rosewood)
    }
    finish('timber', () => box(0, 0, 0.012, l, 0.2, 0.03, rosewood))
  })
  // The ceiling steps up in three lit bands, edged with a dark line. Each band
  // keeps its distance from the walls, so the lines meet at every corner.
  finish('coat', () => relief('pomone-dining-steps', () => bands(plan, top), 0, 0, 0, 1, 1, 1, 0xffffff))
  lid('pomone-dining-lid', plan, 3.42, 0xf0e6cd)
  // The great window: a pale blind between dark hangings, flowers on the sill.
  group(9.72, 0, 0, 90, () => {
    for (const s of both)
      group(s * 2.52, 0, 0.004, 0, () => paper(extra, 1.36, 0.2, top - 0.2, 'leaf', 1.42, 2.63))
    group(0, 0, 0.004, 0, () => paper(extra, 3.72, 2.62, top - 2.62, 'leaf', 1.42, 2.63))
    extra.light(3.1, 2.3, 0.5, 0, 0.34, 0.01, 22)
    for (const s of both) {
      relief('pomone-drape-1', () => drape(true), s * 1.86 - 0.22, 0.02, 0.09, 0.44, 2.62, 1, 0x3f2a26)
      box(s * 2.45, 1.75, 0.05, 0.03, 0.05, 0.1, gilt)
      relief('pomone-cloche', cloche, s * 2.45 - 0.07, 1.72, 0.12, 0.9, 0.9, 0.9, 0xffffff)
      relief('pomone-cloche', cloche, s * 2.45 + 0.07, 1.72, 0.12, 0.9, 0.9, 0.9, 0xffffff)
    }
    finish('timber', () => {
      box(0, 0.1, 0.16, 3.2, 0.24, 0.28, rosewood)
      box(0, 0.34, 0.16, 3.24, 0.02, 0.3, 0x5f3d2c)
    })
    for (let k = 0; k < 7; k++)
      posy((k - 3) * 0.43, 0.32, 0.16, 0.19, 11, [0xf0dcc0, 0xe6b2a4, 0xf3e6b8][k % 3], 60 + k)
    box(0, 2.6, 0.08, 3.9, 0.04, 0.05, rosewood)
  })
  // Fluted pilasters frame a mirror over the sideboard, on the left wall.
  group(7.45, 0, -3.62, 0, () => {
    for (const s of both) {
      group(s * 1.42, 0, 0.004, 0, () => paper(extra, 0.84, 0.2, top - 0.2, 'leaf', 1.42, 2.63))
      for (const x of [0.92, 0.985, 1.05]) box(s * x, 0.2, 0.03, 0.036, top - 0.2, 0.05, 0x6b4a34)
    }
    // The mirror gives back the window blind and the steps of the ceiling.
    box(0, 1.0, 0.004, 1.76, 2.0, 0.008, 0x4b4336)
    extra.light(0.62, 1.42, 0.3, 0.36, 1.05, 0.012)
    for (let k = 0; k < 3; k++) box(-0.05, 2.55 + k * 0.12, 0.012, 1.5 - k * 0.2, 0.04, 0.004, 0xcdbd9c)
    for (const s of both) box(s * 0.88, 0.98, 0.03, 0.03, 2.04, 0.05, rosewood)
    finish('timber', () => {
      box(0, 0, 0.27, 1.78, 0.09, 0.5, 0x2d1c15)
      box(0, 0.09, 0.26, 1.72, 0.78, 0.48, rosewood)
      box(0, 0.87, 0.27, 1.8, 0.05, 0.54, 0x5f3d2c)
      box(0, 0.92, 0.27, 1.74, 0.015, 0.5, 0x3a2219)
    })
    relief('pomone-carving', carving, 0, 0.14, 0.5, 1.3, 0.66, 1, 0x7d4f38)
    relief('pomone-egg', egg, -0.6, 0.935, 0.26, 0.75, 1.05, 0.75, 0xefe6d2)
    relief('pomone-egg', egg, 0.6, 0.935, 0.26, 0.75, 1.05, 0.75, 0xefe6d2)
    relief('pomone-shade', shadeForm, 0.18, 1.0, 0.24, 0.8, 0.9, 0.8, 0x5a3a2c)
    box(0.18, 0.935, 0.24, 0.12, 0.07, 0.12, ebony)
    box(-0.16, 0.935, 0.26, 0.14, 0.2, 0.1, 0x3a2a22)
  })
  // On the opposite wall, a second long cupboard.
  group(7.45, 0, 3.62, 180, () => {
    paper(extra, 3.6, 0.2, top - 0.2, 'leaf', 1.42, 2.63)
    finish('timber', () => {
      box(0, 0, 0.27, 3.0, 0.92, 0.5, rosewood)
      box(0, 0.92, 0.27, 3.06, 0.04, 0.54, 0x5f3d2c)
    })
    for (const x of [-0.95, 0, 0.95])
      relief('pomone-carving', carving, x, 0.14, 0.52, 0.86, 0.68, 1, 0x7d4f38)
  })
  // Table for six on two carved piers, laid for tea.
  group(7.45, 0.02, 0.05, 0, () => {
    for (const z of [-0.62, 0.62]) {
      finish('timber', () => {
        relief('pomone-foot', tableTop(0.84, 0.62, 0.12)(0.06, 0xffffff), 0, 0, z, 1, 1, 1, 0xb99a6c)
        box(0, 0.06, z, 0.56, 0.6, 0.36, rosewood)
      })
      for (const turn of [0, 90, 180, 270])
        group(0, 0, z, turn, () =>
          relief(
            'pomone-carving',
            carving,
            0,
            0.1,
            turn % 180 ? 0.282 : 0.182,
            turn % 180 ? 0.32 : 0.5,
            0.52,
            1,
            0x7d4f38,
          ),
        )
    }
    relief('pomone-apron', tableTop(1.1, 2.3, 0.28)(0.1, 0xffffff), 0, 0.64, 0, 1, 1, 1, 0x5f3d2c)
    relief('pomone-table', tableTop(1.14, 2.34, 0.29)(0.022, 0xffffff), 0, 0.74, 0, 1, 1, 1, 0xf1e8d4)
    for (const [x, z] of [
      [-0.38, -0.55],
      [-0.38, 0.2],
      [0.38, -0.5],
      [0.38, 0.35],
      [0, 0.92],
      [0, -0.92],
    ]) {
      drum(x, 0.762, z, 0.09, 0.008, 0xf6efdf, 28)
      drum(x + 0.02, 0.77, z, 0.038, 0.05, 0xf6efdf, 20, 1.15)
      drum(x + 0.02, 0.81, z, 0.044, 0.006, 0x8d6a3c, 20)
    }
    relief('pomone-egg', egg, 0.05, 0.762, -0.2, 0.9, 0.42, 0.9, 0xcfd0c8)
    relief('pomone-egg', egg, -0.08, 0.762, 0.5, 0.7, 0.42, 0.7, 0xcfd0c8)
    posy(0, 0.8, 0.12, 0.1, 13, 0xf0c9b2, 91)
    drum(0, 0.762, 0.12, 0.08, 0.06, 0xcfd0c8, 20, 1.3)
  })
  for (const s of both) {
    for (const z of [-0.45, 0.55]) tub(7.45 + s * 0.92, z, s * -90, 0xb48a5c, rosewood, 0.98)
    tub(7.45, 0.05 + s * 1.62, s < 0 ? 0 : 180, 0xb48a5c, rosewood, 0.98)
    for (const z of [-2.95, 2.95]) tub(s < 0 ? 5.95 : 9.0, z, z < 0 ? 0 : 180, 0xb48a5c, rosewood, 0.98)
  }
  // Long hanging lamp: a tray with bells of glass at both ends.
  group(7.45, 1.95, 0.05, 0, () => {
    box(0, 0, 0, 0.16, 0.05, 0.86, gilt)
    box(0, 0.02, 0, 0.22, 0.014, 0.92, 0x7a5a34)
    for (const e of both) {
      for (const x of [-0.12, 0, 0.12]) {
        relief('pomone-cloche', cloche, x, -0.12, e * (x ? 0.42 : 0.52), 1.05, 1.05, 1.05, 0xffffff)
        beam(x * 0.5, 0.05, e * 0.4, x * 0.5, 1.46, e * 0.34, 0.008, 0.008, 0x5a4330)
      }
      beam(0, 0.05, e * 0.12, 0, 1.46, e * 0.12, 0.008, 0.008, 0x5a4330)
    }
  })
  // The sign of the Atelier stands on the floor before the rope in the photo.
  group(5.5, 0.02, -1.62, -62, () => {
    box(0, 0, 0, 0.3, 0.3, 0.014, 0xe9dcbb, 0, -0.2)
  })
}

// ---------------------------------------------------------------- study
function books(w: number, y: number, h: number, seed: number) {
  const roll = dice(seed)
  for (let x = -w / 2; x < w / 2 - 0.03;) {
    const t = 0.022 + 0.03 * roll(),
      tall = h * (0.7 + 0.24 * roll())
    box(
      x + t / 2,
      y,
      0,
      t - 0.002,
      tall,
      0.15,
      [0x6b2f26, 0x8a6a3c, 0x394a3c, 0x3a3140, 0xa3865a, 0x54301f][Math.floor(roll() * 6)],
    )
    x += t
    if (roll() > 0.93) x += 0.06
  }
}
function study(extra: Extras) {
  const plan: Point[] = [
    [-5.26, 3.02],
    [-5.62, 3.62],
    [-9.3, 3.62],
    [-9.72, 3.2],
    [-9.72, -3.2],
    [-9.0, -3.62],
    [-6.0, -3.62],
    [-5.26, -2.9],
  ]
  finish('timber', () => box(-7.5, -0.012, 0, 4.6, 0.026, 7.3, 0x4f3626))
  extra.picture(4.6, 2.48, sheets.study, flat(-7.4, 0.022, 0.05, Math.PI / 2))
  const top = 3.02
  finish('timber', () =>
    ring(plan, (l, i) => {
      if (i !== 3) box(0, 0, -0.03, l, top, 0.06, 0x6a4a32)
      box(0, 0, 0.02, l, 0.16, 0.04, ebony)
      box(0, top - 0.1, 0.03, l, 0.1, 0.06, gilt)
    }),
  )
  finish('coat', () =>
    ring(plan, (l) => relief('pomone-cove-strip', cove, 0, top, 0, l, 1, 1, 0xdccba8)),
  )
  lid('pomone-study-lid', plan, 3.48, 0xdccba8)
  group(-9.72, 0, 0, -90, () => {
    finish('timber', () => {
      for (const [x, w] of [
        [-2.98, 0.44],
        [-1.08, 1.04],
        [1.08, 1.04],
        [2.98, 0.44],
      ])
        box(x, 0, -0.03, w, top, 0.06, 0x6a4a32)
    })
    for (const x of [-2.16, 0, 2.16]) {
      extra.light(1.14, 2.9, 0.55, x, 0.02, -0.02, 9)
      for (const s of both) hanging(x + s * 0.68, 0.02, 0.1, 0.46, 2.9, 0x4a4a34, -s)
    }
    sofa(0, 0.55, 0, 2.2, 0.9, 0x6b5438, ebony)
  })
  // Desk before three bookcases at the far end.
  for (const [x, z, turn] of [
    [-7.5, -3.55, 0],
    [-8.85, -3.2, -32],
    [-6.2, -3.2, 32],
  ])
    group(x, 0, z, turn, () => {
      finish('timber', () => {
        box(0, 0.1, 0.02, 1.1, 2.1, 0.04, 0x2a1d16)
        for (const s of both) box(s * 0.55, 0.1, 0.13, 0.05, 2.14, 0.26, 0x4c3121)
        for (const y of [0, 0.62, 1.12, 1.62, 2.14]) box(0, y ? y : 0.1, 0.13, 1.1, 0.03, 0.25, 0x4c3121)
      })
      group(0, 0, 0.13, 0, () => {
        for (const [k, y] of [0.65, 1.15, 1.65].entries())
          books(1.0, y, 0.42, 30 + k + Math.round(x * 3))
      })
    })
  group(-7.5, 0.02, -1.95, 0, () => {
    finish('timber', () => {
      relief('pomone-desk', tableTop(2.0, 0.95, 0.24)(0.05, 0xffffff), 0, 0.72, 0, 1, 1, 1, 0x5a3b28)
      for (const s of both) box(s * 0.66, 0, 0, 0.46, 0.72, 0.8, 0x4c3121)
    })
    for (const s of both) relief('pomone-carving', carving, s * 0.66, 0.1, 0.402, 0.4, 0.54, 1, 0x7a5338)
    box(0, 0.772, 0.02, 0.62, 0.006, 0.42, 0x3e4c3a)
    box(-0.6, 0.772, 0.02, 0.26, 0.05, 0.2, 0x6b2f26, 12)
    drum(0.62, 0.772, -0.1, 0.05, 0.03, gilt, 20)
    drum(0.62, 0.8, -0.1, 0.014, 0.24, gilt, 12)
    relief('pomone-shade', shadeForm, 0.62, 1.0, -0.1, 0.9, 0.8, 0.9, 0xf0dcae)
  })
  tub(-7.5, -2.75, 0, 0x7a4a34, ebony, 1.02)
  tub(-8.0, -0.9, 20, 0x7a4a34, ebony, 1.02)
  sofa(-6.5, 2.35, -140, 0.9, 0.85, 0x7a4a34, ebony)
  sofa(-8.2, 2.45, 160, 0.9, 0.85, 0x7a4a34, ebony)
  drum(-7.35, 0.02, 2.2, 0.28, 0.5, 0x4c3121, 8)
  drum(-7.35, 0.52, 2.2, 0.34, 0.03, ebony, 8)
}

// ------------------------------------------------- boudoir and smoking room
function nook(extra: Extras, s: number) {
  // Plan drawn for the left rear corner and mirrored for the right.
  const at = (list: Point[]) => (s < 0 ? list : list.map(([x, z]): Point => [-x, z]).reverse())
  const plan = at([
    [-4.8, -3.36],
    [-5.35, -3.86],
    [-6.6, -3.94],
    [-6.84, -4.2],
    [-6.84, -6.4],
    [-6.55, -6.72],
    [-4.35, -6.72],
    [-4.08, -6.3],
    [-4.08, -5.5],
    [-3.44, -4.78],
  ])
  const wood = s < 0 ? 0x5e4238 : 0x3d2a1f,
    cloth = s < 0 ? 0x7c4a4c : 0x4e3a2a
  finish('timber', () => box(s * 5.2, -0.012, -4.95, 3.4, 0.026, 3.7, s < 0 ? 0x6b4a3a : 0x3b2a20))
  extra.picture(1.9, 2.3, sheets.study, flat(s * 5.2, 0.022, -5.0, (s * Math.PI) / 4))
  ring(plan, (l, i) => {
    if (s < 0) paper(extra, l, 0.7, 2.0, 'silk', 0.9, 0.9)
    finish('timber', () => {
      box(0, 0, -0.03, l, s < 0 ? 0.7 : 2.7, 0.06, wood)
      box(0, 0.68, 0.01, l, 0.04, 0.05, s < 0 ? gilt : 0x6b4a30)
      box(0, 2.62, 0.02, l, 0.08, 0.06, s < 0 ? gilt : 0x6b4a30)
      // Raised panels.
      const n = Math.max(1, Math.round(l / 0.55))
      for (let k = 0; k < n; k++) {
        const x = ((k + 0.5) / n - 0.5) * l
        box(x, 0.14, 0.004, l / n - 0.1, 0.46, 0.014, clampTone(wood, 1.25))
        if (s > 0) box(x, 0.82, 0.004, l / n - 0.1, 1.68, 0.014, clampTone(wood, 1.25 + 0.1 * (i % 2)))
      }
    })
  })
  lid('pomone-nook-lid-' + s, plan, 2.69, s < 0 ? 0xd9c4a4 : 0x5b4029)
  if (s < 0) {
    // Day bed, a round table with its lamp, a small armchair.
    sofa(-5.85, -5.75, -45, 1.75, 0.95, cloth, gilt)
    tub(-5.0, -4.35, -150, cloth, gilt)
    drum(-4.75, 0.02, -5.75, 0.05, 0.5, ebony, 12)
    drum(-4.75, 0.52, -5.75, 0.3, 0.03, ebony, 28)
    drum(-4.75, 0.55, -5.75, 0.02, 0.22, ivory, 12)
    relief('pomone-shade', shadeForm, -4.75, 0.74, -5.75, 1, 1, 1, 0xf1d2b8)
  } else {
    // A corner divan built round two sides, and low chairs at a square table.
    sofa(5.75, -6.2, 0, 1.6, 0.8, cloth, ebony)
    sofa(6.4, -4.95, 90, 1.6, 0.8, cloth, ebony)
    finish('timber', () => {
      box(5.2, 0.02, -5.0, 0.62, 0.42, 0.62, 0x2d1f18, 45)
      box(5.2, 0.44, -5.0, 0.72, 0.03, 0.72, 0x5a3b28, 45)
    })
    tub(4.75, -4.45, 135, 0x6b4a34, ebony)
    drum(5.2, 0.47, -5.0, 0.07, 0.05, gilt, 20)
    group(6.1, 0, -6.6, -40, () => {
      box(0, 1.5, 0, 0.08, 0.14, 0.06, bronze)
      relief('pomone-cloche', cloche, 0, 1.6, 0.08, 1.2, 1.1, 1.2, 0xf6dcae)
    })
  }
}
function clampTone(hex: number, k: number) {
  const f = (v: number) => Math.round(clamp(v * k, 0, 255))
  return (f(hex >> 16) << 16) | (f((hex >> 8) & 255) << 8) | f(hex & 255)
}

export function pomoneRooms(extra: Extras) {
  salon(extra)
  dining(extra)
  study(extra)
  for (const s of both) nook(extra, s)
}
