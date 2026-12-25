// Pavillon de Lyon et Saint-Étienne, Tony Garnier. Solved from A45578S, A47957S,
// A45503S and A45488 together, with the outline read from the aerial of 24 May:
// the same front and back, two concave corners at each end, one door on the
// middle of each long side. Local coordinates run from its centre.
import * as T from 'three'
import { grow, type Seedling } from '../../plants/bedding.ts'
import { lawn } from '../../plants/gardens.ts'
import { backedPane, both, box, group, relief } from '../../kit/kit.ts'
import {
  clamp,
  dice,
  ease,
  fuse,
  hewn,
  painted,
  sheet,
  slab,
  softSlab,
  turned,
  vase,
  type Paint,
} from '../../kit/southKit.ts'
import { privets } from './privets.ts'
import { lyon as site } from './mulhouseSites.ts'

const white = 0xeeece7,
  shade = 0xe3e0da,
  coping = 0x8d8a80,
  // Tarred felt: nearly black on pc-esplanade-night, against white walls.
  roof = 0x5f5d57,
  glazing = 0x87908f
const { half: A, side: B, round: r, wall: H, porch } = site
// Head of every panel and slot, and their distance apart.
const head = 3.42,
  slot = 1.03,
  bays = [5.8, 8.77, 11.74, 14.71, 17.68, 20.65]

// One end of the building, as a line along its foot from the east door round to
// the west one. Returns a point set back from the face.
const straight = A - r - porch.half,
  bend = (Math.PI / 2) * r,
  end = 2 * (B - r)
const marks = [straight, straight + bend, straight + bend + end, straight + 2 * bend + end]
const total = marks[3] + straight
function foot(s: number, deep: number): [number, number] {
  if (s <= marks[0]) return [B - deep, -porch.half - s]
  if (s <= marks[1]) {
    const t = (s - marks[0]) / r
    return [B - (r + deep) * Math.sin(t), -A + (r + deep) * Math.cos(t)]
  }
  if (s <= marks[2]) return [B - r - (s - marks[1]), -A + deep]
  if (s <= marks[3]) {
    const t = Math.PI / 2 - (s - marks[2]) / r
    return [-B + (r + deep) * Math.sin(t), -A + (r + deep) * Math.cos(t)]
  }
  return [-B + deep, -A + r + (s - marks[3])]
}
// A blind panel between two slots, repeated along every wall and corner.
const centres = [
  ...bays.map((z) => z - porch.half),
  marks[0] + bend / 2,
  ...[-2.75, 0, 2.75].map((x) => marks[1] + end / 2 + x),
  marks[2] + bend / 2,
  ...bays.map((z) => total - (z - porch.half)).reverse(),
]
function shell() {
  const parts: T.BufferGeometry[] = []
  const steps = (a: number, b: number) =>
    Math.max(1, Math.ceil((b - a) / (b > marks[0] && a < marks[3] ? 0.2 : 4)))
  // A strip of wall between two places along the foot, standing or lying.
  const strip = (a: number, b: number, y: number, Y: number, d: number, D: number, paint: Paint) => {
    // Break at the corners, so that the arrises stay crisp.
    const cuts = [a, ...marks.filter((m) => m > a + 1e-4 && m < b - 1e-4), b]
    for (let i = 1; i < cuts.length; i++)
      parts.push(
        sheet(
          steps(cuts[i - 1], cuts[i]),
          1,
          (u, v) => {
            const [x, z] = foot(cuts[i - 1] + 1e-5 + (cuts[i] - cuts[i - 1] - 2e-5) * u, d + (D - d) * v)
            return [x, y + (Y - y) * v, z]
          },
          paint,
        ),
      )
  }
  const reveal = (s: number, y: number, Y: number, deep: number, back: boolean) =>
    parts.push(
      sheet(
        1,
        1,
        (u, v) => {
          const [x, z] = foot(s, deep * u)
          return [x, y + (Y - y) * v, z]
        },
        white,
        back,
      ),
    )
  let from = 0
  for (const c of centres)
    for (const [at, wide, deep, sill] of [
      [c - slot, 0.075, 0.13, 0.43],
      [c, 0.65, 0.17, 0.43],
      [c + slot, 0.075, 0.13, 0.43],
    ]) {
      const a = at - wide,
        b = at + wide
      strip(from, a, 0, head, 0, 0, white)
      strip(a, b, 0, sill, 0, 0, white)
      strip(a, b, sill, head, deep, deep, shade)
      strip(a, b, sill, sill, 0, deep, white)
      strip(a, b, head, head, deep, 0, white)
      reveal(a, sill, head, deep, false)
      reveal(b, sill, head, deep, true)
      from = b
    }
  strip(from, total, 0, head, 0, 0, white)
  // Nothing shows through the hairline joints.
  strip(0, total, 0, H, 0.21, 0.21, white)
  strip(0, total, head, H, 0, 0, white)
  // Zinc along the top of the parapet, and the roof behind it.
  strip(0, total, H - 0.02, H + 0.025, -0.02, -0.02, coping)
  strip(0, total, H + 0.025, H + 0.025, -0.02, 0.3, coping)
  strip(0, total, H + 0.025, 4.52, 0.3, 0.3, white)
  const plan = new T.Shape()
  for (let i = 0; i <= 80; i++) {
    const [x, z] = foot((total * i) / 80, 0.25)
    if (i) plan.lineTo(x, -z)
    else plan.moveTo(x, 0)
    if (!i) plan.lineTo(x, -z)
  }
  plan.lineTo(-B + 0.25, 0)
  plan.closePath()
  parts.push(painted(new T.ShapeGeometry(plan).rotateX(-Math.PI / 2).translate(0, 4.54, 0), roof))
  // Lanterns on the roof, from pc-esplanade-night: a white kerb, white gables and
  // two slopes of glass between thin bars. One lies across the end, three run
  // lengthwise over the rooms.
  const lantern = (
    x: number,
    z: number,
    w: number,
    d: number,
    kerb: number,
    rise: number,
    across: boolean,
  ) => {
    const place = (g: T.BufferGeometry) => (across ? g.rotateY(Math.PI / 2) : g).translate(x, 4.52, z)
    const end = new T.Shape()
    end.moveTo(-w / 2, 0)
    end.lineTo(w / 2, 0)
    end.lineTo(w / 2, kerb)
    end.lineTo(0, kerb + rise - 0.02)
    end.lineTo(-w / 2, kerb)
    for (const s of both) {
      parts.push(place(slab(s * (w / 2 - 0.04), 0, 0, 0.08, kerb, d, white)))
      parts.push(
        place(painted(hewn(end, 0.08, 0.008).translate(0, 0, s * (d / 2 - 0.04) - 0.04), white)),
      )
      // Glass that runs out over the kerb and the gables a little.
      const out = w / 2 + 0.09,
        low = kerb - (0.09 * rise) / (w / 2)
      parts.push(
        place(
          sheet(
            1,
            1,
            (u, v) => [
              s * out * (1 - v),
              low + 0.03 + (kerb + rise - low) * v,
              -s * (u - 0.5) * (d + 0.12),
            ],
            glazing,
          ),
        ),
      )
      const n = Math.round(d / 0.36),
        lean = Math.atan2(rise, w / 2),
        long = Math.hypot(out, kerb + rise - low)
      for (let k = 0; k <= n; k++)
        parts.push(
          place(
            slab(0, 0, 0, long, 0.035, 0.035, 0x6d6f6b)
              .rotateZ(-s * lean)
              .translate((s * out) / 2, (low + kerb + rise) / 2 + 0.035, (k / n - 0.5) * (d + 0.08)),
          ),
        )
    }
    parts.push(place(softSlab(0, kerb + rise + 0.01, 0, 0.16, 0.05, d + 0.14, coping)))
  }
  lantern(0, -20.5, 2.1, 7.7, 0.42, 0.5, true)
  lantern(-5.2, -11.7, 2.3, 4.6, 0.5, 0.42, false)
  lantern(0.3, -11.2, 2.9, 5.6, 0.45, 0.55, false)
  lantern(5.6, -11.7, 2.3, 4.6, 0.5, 0.42, false)
  return fuse(...parts)
}

// The door, facing +x. A screen wall with the carving stands over it. Below, the
// wall turns in on a curve to three stepped jambs and four leaves of ironwork.
function door() {
  const parts: T.BufferGeometry[] = []
  const { half, screen, deep, top } = porch,
    leaf = 1.06,
    jamb = 2 * leaf
  parts.push(
    slab(B - 0.15, head, 0, 0.3, H - head, 2 * half, white),
    slab(B - 0.3, H - 0.4, 0, 0.6, top - H + 0.4, 2 * screen, white),
    softSlab(B - 0.3, top, 0, 0.64, 0.035, 2 * screen + 0.04, coping),
    slab(B - deep / 2 - 0.1, head, 0, deep + 0.2, 0.1, 2 * half, shade),
    softSlab(B - 0.02, H - 0.02, 0, 0.08, 0.045, 2 * half, coping),
  )
  for (const s of both) {
    // Quarter of an ellipse between the front and the jambs.
    parts.push(
      sheet(
        12,
        1,
        (u, v) => {
          const a = (Math.PI / 2) * u
          return [B - (deep - 0.33) * (1 - Math.cos(a)), head * v, s * (half - 0.62 * Math.sin(a))]
        },
        white,
        s < 0,
      ),
    )
    for (let i = 0; i < 3; i++) {
      const from = jamb + 0.12 * i
      parts.push(slab(B - deep + 0.055 + 0.11 * i, 0, s * (from + 0.3), 0.11, head, 0.6, white))
    }
  }
  for (const [out, y] of [
    [1.9, 0],
    [1.45, 0.15],
    [1, 0.3],
  ])
    parts.push(
      softSlab(B + (out - deep) / 2, y, 0, out + deep, 0.15, 2 * half + 0.5 * (1 - y), 0xdbd8d2),
    )
  const iron = 0x2c2520,
    lit = 0x64533f
  parts.push(slab(B - deep - 0.12, 0.4, 0, 0.06, head - 0.4, 2 * jamb + 0.4, iron))
  for (let i = 0; i < 4; i++) {
    const z = (i - 1.5) * leaf,
      x = B - deep
    parts.push(slab(x - 0.03, 0.45, z, 0.05, head - 0.45, leaf - 0.02, iron))
    // A square with a boss over five twisted bars.
    parts.push(
      slab(x + 0.01, 2.72, z, 0.03, 0.52, 0.5, lit),
      slab(x + 0.025, 2.78, z, 0.02, 0.4, 0.38, iron),
      painted(new T.SphereGeometry(0.1, 10, 6).scale(0.5, 1, 1).translate(x + 0.04, 2.98, z), lit),
      slab(x + 0.01, 2.6, z, 0.03, 0.05, 0.9, lit),
      slab(x + 0.01, 0.6, z, 0.03, 0.05, 0.9, lit),
    )
    for (let k = 0; k < 5; k++)
      for (let j = 0; j < 14; j++)
        parts.push(
          painted(
            new T.OctahedronGeometry(0.075)
              .scale(0.4, 0.92, j % 2 ? 0.55 : 0.8)
              .translate(x + 0.03, 0.72 + j * 0.138, z + (k - 2) * 0.165),
            j % 2 ? 0x4a3c2f : lit,
          ),
        )
  }
  return fuse(...parts)
}
// The step in the roof behind the screen. On the avenue it is a curved light
// between two pale cheeks, towards the gallery a plain block.
function hood(curved: boolean) {
  const in_ = 6.6,
    out = B - 0.6,
    w = 4.5
  if (!curved) return fuse(slab((in_ + out) / 2, 4.45, 0, out - in_, 1.9, w, white))
  const at = (v: number): [number, number] => [
    in_ + (out - in_) * Math.sin((v * Math.PI) / 2),
    4.9 + 1.55 * Math.cos((v * Math.PI) / 2),
  ]
  const parts = [
    sheet(
      8,
      12,
      (u, v) => {
        const [x, y] = at(1 - v)
        return [x, y, -(u - 0.5) * (w + 0.1)]
      },
      0x55585a,
      true,
    ),
  ]
  for (const s of both)
    parts.push(
      sheet(
        1,
        12,
        (u, v) => {
          const [x, y] = at(v)
          return [in_ + (x - in_) * u * 0.92, y - 0.09, (s * w) / 2]
        },
        shade,
        s > 0,
      ),
    )
  return fuse(...parts)
}
// One tier of the octagon. `a` is the distance from its axis to a face.
function stage(
  a: number,
  y0: number,
  y1: number,
  sill: number,
  top: number,
  slots: number,
  pitch: number,
) {
  const width = 0.5,
    long = 2 * a * Math.tan(Math.PI / 8)
  for (let k = 0; k < 8; k++)
    group(0, 0, 0, k * 45, () => {
      const run = (slots - 1) * pitch + width,
        rest = (long - run) / 2,
        pier = pitch - width
      box(0, y0, -a + 0.15, long, sill - y0, 0.3, white)
      box(0, top, -a + 0.15, long, y1 - top, 0.3, white)
      box(0, y1, -a + 0.14, long + 0.02, 0.035, 0.33, coping)
      for (const s of both) box(s * (long / 2 - rest / 2), sill, -a + 0.15, rest, top - sill, 0.3, white)
      for (let i = 0; i < slots; i++) {
        const x = (i - (slots - 1) / 2) * pitch
        if (i) box(x - pitch / 2, sill, -a + 0.15, pier, top - sill, 0.3, white)
        backedPane(x, sill, -a + 0.25, width, top - sill, 0.03, 0x54481d)
        // Ochre blinds hang behind the glass, a little unevenly drawn.
        box(x + width * 0.18, sill, -a + 0.225, width * 0.6, top - sill, 0.02, 0x8d7a35)
      }
    })
}
const cap = () => painted(new T.CylinderGeometry(1, 1, 0.05, 8).rotateY(Math.PI / 8), roof)

// The carving over the door, traced from A47957S squared up and cleaned of its
// grain (`trace` is in points of that picture, 4.1 mm each): one broad heap that
// grows out of the wall along the top and overhangs in two lobes below, with a
// smaller bag lying on its right half, a deep hollow and a curved cut over them,
// and fine folds hanging from the hollow. Low on the left lie ragged layers. What they
// are cannot be read, so they stay as plain as the plate shows them.
const shield = { w: 4.9, h: 3.35 }
// Uneven facets from -0.5 to 0.5: each cell of a bent grid leans its own way.
const lot = (i: number, j: number, k: number) => {
  const q = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453
  return q - Math.floor(q)
}
function facet(x: number, y: number) {
  let near = 9,
    high = 0
  const i0 = Math.floor(x),
    j0 = Math.floor(y)
  for (let i = i0 - 1; i <= i0 + 1; i++)
    for (let j = j0 - 1; j <= j0 + 1; j++) {
      const dx = x - i - lot(i, j, 0),
        dy = y - j - lot(i, j, 1),
        d = dx * dx + dy * dy
      if (d > near) continue
      near = d
      high =
        0.55 * (lot(i, j, 2) - 0.5) + 0.5 * dx * (lot(i, j, 3) - 0.5) + 0.7 * dy * (lot(i, j, 4) - 0.2)
    }
  return high
}
const trace: [number, number][] = [
  [55, 165],
  [150, 120],
  [330, 75],
  [480, 55],
  [640, 70],
  [800, 65],
  [1000, 90],
  [1110, 150],
  [1155, 250],
  [1183, 400],
  [1186, 560],
  [1150, 650],
  [1070, 755],
  [940, 812],
  [800, 850],
  [690, 836],
  [615, 806],
  [560, 830],
  [460, 852],
  [330, 822],
  [180, 740],
  [60, 625],
  [5, 520],
  [5, 300],
]
function carving() {
  const nx = 280,
    ny = 190,
    { w, h } = shield,
    dot = 0.0041
  // From points of the traced picture to metres about the middle.
  const X = (px: number) => (px - 600) * dot,
    Y = (py: number) => (455 - py) * dot
  // The traced corners rounded off, twice over.
  let ring = trace.map(([px, py]): readonly [number, number] => [X(px), Y(py)])
  for (let n = 0; n < 2; n++)
    ring = ring.flatMap(([ax, ay], i) => {
      const [bx, by] = ring[(i + 1) % ring.length]
      return [
        [0.75 * ax + 0.25 * bx, 0.75 * ay + 0.25 * by],
        [0.25 * ax + 0.75 * bx, 0.25 * ay + 0.75 * by],
      ] as const
    })
  const cut = (x: number, y: number, a: readonly [number, number], b: readonly [number, number]) => {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy))
    return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy)
  }
  // Distance inside the outline, below zero outside it.
  const inside = (x: number, y: number) => {
    let near = 9,
      odd = false
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length]
      near = Math.min(near, cut(x, y, a, b))
      if (a[1] > y !== b[1] > y && x < a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0])) odd = !odd
    })
    return odd ? near : -near
  }
  const round = (d: number, r: number) => Math.sqrt(1 - Math.pow(1 - clamp(d / r), 2))
  const oval = (x: number, y: number, px: number, py: number, R: number, S: number, turn = 0) => {
    const dx = x - X(px),
      dy = y - Y(py),
      c = Math.cos(turn),
      q = Math.sin(turn)
    return 1 - Math.hypot((dx * c + dy * q) / R, (dy * c - dx * q) / S)
  }
  const roll = dice(1925)
  // Soft swellings, so that no part of the heap is a clean dome.
  const swell = Array.from({ length: 46 }, () => {
    const r = 0.16 + 0.26 * roll()
    return [
      60 + 1100 * roll(),
      150 + 640 * roll(),
      r,
      r * (0.45 + 0.4 * roll()),
      1.2 * (roll() - 0.5),
      0.02 + 0.035 * roll(),
    ] as const
  })
  // The layers low on the left throw thin shadows in the plate. Ragged tongues,
  // turned down and outwards and laid like tiles, close only to the lower rim.
  const leaves = Array.from({ length: 900 }, () => {
    const px = 1190 * roll(),
      py = 520 + 330 * roll(),
      x = X(px),
      y = Y(py),
      d = inside(x, y),
      rim = ease(0.85, 0.15, d) * ease(1000, 500, px)
    if (d < 0.03 || roll() > rim) return undefined
    const long = 0.16 + 0.16 * roll()
    return {
      x,
      y,
      long,
      wide: long * (0.5 + 0.3 * roll()),
      turn: Math.atan2(y - Y(120), (x - X(600)) * 0.7) + 0.7 * (roll() - 0.5),
      lift: (0.01 + 0.014 * roll()) * (0.5 + 0.7 * rim),
    }
  }).filter((v) => v !== undefined)
  const rise = new Float32Array((nx + 1) * (ny + 1)),
    leaf = new Float32Array(rise.length)
  const k = (i: number, j: number) => j * (nx + 1) + i
  const at = (i: number) => (i / nx - 0.5) * w,
    up = (j: number) => (j / ny - 0.5) * h
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      const x = at(i),
        y = up(j),
        d = inside(x, y)
      if (d <= 0) continue
      const low = ease(0.75, -1.1, y)
      // Thick and undercut below, thinnest where it leaves the wall above.
      let q = (0.09 + 0.27 * low) * round(d, 0.14 + 0.34 * low) * (1 - 0.25 * ease(0.8, 2.3, x))
      for (const [px, py, R, S, turn, high] of swell)
        q += high * ease(0, 0.8, oval(x, y, px, py, R, S, turn))
      const bag = oval(x, y, 838, 330, 0.8, 0.66)
      if (bag > 0) q += 0.17 * round(bag, 0.3) * ease(Y(150), Y(300), y)
      // Folds that hang between the cut and the hollow, and down from it.
      const fold = ease(0, 0.4, oval(x, y, 450, 270, 0.5, 0.48))
      q += fold * (0.05 + 0.02 * Math.sin((x + 0.12 * y) * 46) + 0.01 * Math.sin(x * 91))
      // The arm that runs down beside the curved cut.
      q += 0.07 * ease(0, 0.5, oval(x, y, 385, 200, 0.17, 0.42, 0.25))
      for (const [px, py, R, S, turn, deep] of [
        [268, 200, 0.13, 0.33, 0.35, 0.22],
        [335, 270, 0.07, 0.2, 0.3, 0.16],
        [480, 150, 0.24, 0.15, -0.1, 0.36],
        [545, 170, 0.3, 0.09, -0.02, 0.3],
        [520, 192, 0.09, 0.12, 0, 0.3],
        [370, 377, 0.14, 0.035, -0.2, 0.07],
        [512, 382, 0.13, 0.03, -0.15, 0.07],
        [962, 155, 0.09, 0.08, 0.2, 0.12],
        [1010, 118, 0.2, 0.05, 0.2, 0.06],
        [752, 155, 0.06, 0.13, 0, 0.06],
        [830, 190, 0.26, 0.05, -0.1, 0.04],
      ])
        q -= deep * ease(0, 0.55, oval(x, y, px, py, R, S, turn))
      // Chiselled, not smoothed: broken facets of a hand's breadth and finer ones on them.
      q +=
        (0.012 * facet(x * 6.5, y * 7.5) +
          0.005 * facet(x * 15 + 7, y * 17) +
          0.0035 * facet(x * 34, y * 38)) *
        clamp(d / 0.12)
      rise[k(i, j)] = Math.max(0.004, q)
    }
  for (const { x, y, long, wide, turn, lift } of leaves) {
    const c = Math.cos(turn),
      q = Math.sin(turn),
      reach = Math.ceil((long / w) * nx) + 1,
      rows = Math.ceil((long / h) * ny) + 1,
      ci = Math.round((x / w + 0.5) * nx),
      cj = Math.round((y / h + 0.5) * ny)
    for (let j = Math.max(0, cj - rows); j <= Math.min(ny, cj + rows); j++)
      for (let i = Math.max(0, ci - reach); i <= Math.min(nx, ci + reach); i++) {
        const dx = at(i) - x,
          dy = up(j) - y,
          u = (dx * c + dy * q) / long,
          v = (dy * c - dx * q) / wide,
          edge = 1 - u * u - Math.abs(v) * (1 + 0.35 * u)
        if (edge <= 0) continue
        const high =
          lift * (0.7 + 0.5 * u) + 0.6 * lift * Math.sqrt(edge) - 0.4 * lift * Math.exp(-v * v * 40)
        leaf[k(i, j)] = Math.max(high, 0.5 * leaf[k(i, j)] + 0.3 * high)
      }
  }
  const near = (u: number, v: number) => k(Math.round(u * nx), Math.round(v * ny))
  return sheet(
    nx,
    ny,
    (u, v) => {
      const n = near(u, v)
      let x = (u - 0.5) * w,
        y = (v - 0.5) * h
      // The first points outside are drawn onto the outline, so that the rim is a
      // clean line and not the steps of the grid.
      if (!rise[n]) {
        const d = inside(x, y)
        if (d > -0.03) {
          const e = 0.002,
            gx = inside(x + e, y) - inside(x - e, y),
            gy = inside(x, y + e) - inside(x, y - e),
            g = Math.hypot(gx, gy) || 1
          x -= (d * gx) / g
          y -= (d * gy) / g
        }
      }
      return [x, y, rise[n] ? rise[n] + leaf[n] * Math.min(1, rise[n] / 0.06) : -0.02]
    },
    (_x, _y, z) => (z < 0.02 ? white : 0xebe8e2),
  )
}

// Urns of the avenue front, measured one by one in A47957S. Each stands on a
// white pier 1.5 m high. Most are a wide lip over a drum with openings.
const urns: {
  lip: number
  tall: number
  drum: number
  from: number
  shape: 'vase' | 'dish' | 'square'
}[] = [
  { lip: 0.41, tall: 1.19, drum: 0.2, from: 0.1, shape: 'vase' },
  { lip: 0.48, tall: 0.78, drum: 0.24, from: 0.4, shape: 'dish' },
  { lip: 0.51, tall: 1, drum: 0.18, from: 0.66, shape: 'dish' },
  { lip: 0.45, tall: 0.7, drum: 0.21, from: 0.36, shape: 'dish' },
  { lip: 0.43, tall: 0.73, drum: 0.23, from: 0.4, shape: 'dish' },
  { lip: 0.42, tall: 0.8, drum: 0.26, from: 0.28, shape: 'square' },
]
const pale = 0xedebe6,
  rose = 0xc7a58d
function urn(i: number) {
  const { lip, tall, drum, from, shape } = urns[i]
  if (shape === 'vase')
    return vase(
      [
        [0, 0],
        [0.125, 0],
        [0.12, 0.03],
        [0.098, 0.06],
        [0.092, 0.2],
        [0.11, 0.27],
        [0.2, 0.34],
        [0.262, 0.46],
        [0.285, 0.62],
        [0.285, 0.88],
        [0.3, 1.02],
        [0.35, 1.12],
        [lip, tall - 0.025],
        [lip, tall],
        [lip - 0.03, tall],
        [0.27, 0.95],
        [0, 0.9],
      ],
      40,
      (_x, y) => (y > 1.12 ? 0xeceae4 : pale),
    )
  const parts: T.BufferGeometry[] = []
  if (shape === 'square') {
    parts.push(softSlab(0, 0, 0, 0.5, from, 0.5, pale))
    for (let k = 0; k < 5; k++)
      parts.push(
        softSlab(
          0,
          from + k * 0.085,
          0,
          0.56 + 0.055 * k,
          0.09,
          0.56 + 0.055 * k,
          k % 2 ? pale : 0xdcd8d0,
        ),
      )
    parts.push(softSlab(0, tall - 0.1, 0, 2 * lip, 0.1, 2 * lip, 0xedeae4))
    for (let k = 0; k < 7; k++)
      for (const s of both)
        parts.push(
          slab((k - 3) * 0.075, 0.03, s * 0.25, 0.04, from - 0.06, 0.02, 0xcfc5b0),
          slab(s * 0.25, 0.03, (k - 3) * 0.075, 0.02, from - 0.06, 0.04, 0xcfc5b0),
        )
    return fuse(...parts)
  }
  // Four openings in the drum show its warm inside.
  parts.push(
    painted(
      new T.CylinderGeometry(drum - 0.1, drum - 0.1, from, 20).translate(0, from / 2, 0),
      0x7d5f4a,
    ),
  )
  parts.push(
    turned(
      [
        [drum + 0.02, 0],
        [drum + 0.02, 0.05],
        [drum, 0.05],
      ],
      28,
      pale,
    ),
  )
  parts.push(
    turned(
      [
        [drum, from - 0.07],
        [drum, from],
      ],
      28,
      pale,
    ),
  )
  for (let k = 0; k < 4; k++)
    parts.push(
      sheet(
        8,
        1,
        (u, v) => {
          const a = (k + 0.18 + 0.64 * u) * (Math.PI / 2)
          return [drum * Math.sin(a), 0.05 + (from - 0.12) * v, drum * Math.cos(a)]
        },
        pale,
      ),
      ...both.map((s) => {
        const a = (k + 0.5 + 0.32 * s) * (Math.PI / 2)
        return sheet(
          1,
          1,
          (u, v) => {
            const q = drum - 0.1 * u
            return [q * Math.sin(a), 0.05 + (from - 0.12) * v, q * Math.cos(a)]
          },
          rose,
          s < 0,
        )
      }),
    )
  const rise = tall - from
  parts.push(
    vase(
      [
        [drum, from],
        [drum + 0.015, from + 0.02],
        [drum + (lip - drum) * 0.3, from + 0.16 * rise],
        [drum + (lip - drum) * 0.62, from + 0.42 * rise],
        [drum + (lip - drum) * 0.8, from + 0.68 * rise],
        [lip - 0.03, tall - 0.045],
        [lip, tall - 0.035],
        [lip, tall],
        [lip - 0.035, tall],
        [lip * 0.6, from + 0.5 * rise],
        [0, from + 0.42 * rise],
      ],
      44,
      pale,
    ),
  )
  return fuse(...parts)
}
// Shallow footed bowl, 1.3 m across, before the north wall.
const bowl = () =>
  vase(
    [
      [0, 0],
      [0.24, 0],
      [0.24, 0.05],
      [0.13, 0.12],
      [0.11, 0.28],
      [0.2, 0.36],
      [0.5, 0.52],
      [0.64, 0.6],
      [0.65, 0.65],
      [0.6, 0.65],
      [0.4, 0.55],
      [0, 0.5],
    ],
    48,
    0xe1ded7,
  )
// The wide dish on four square legs that leads the west row in A45488.
function dish() {
  const parts = [
    softSlab(0, 0, 0, 0.42, 0.04, 0.42, 0xd8d5ce),
    softSlab(0, 0.75, 0, 0.42, 0.06, 0.42, 0xd8d5ce),
    vase(
      [
        [0, 0.8],
        [0.2, 0.81],
        [0.42, 0.89],
        [0.52, 1.0],
        [0.53, 1.06],
        [0.48, 1.05],
        [0.3, 0.96],
        [0, 0.93],
      ],
      44,
      0xcfcbc4,
    ),
  ]
  for (const i of both)
    for (const j of both) parts.push(softSlab(i * 0.15, 0.04, j * 0.15, 0.11, 0.72, 0.11, 0xdfdcd6))
  return fuse(...parts)
}
// Round jars, thrown in rings.
const jar = (tone: number, dark: number) => () =>
  vase(
    [
      [0, 0],
      [0.2, 0],
      [0.23, 0.03],
      ...Array.from({ length: 23 }, (_, i): [number, number] => {
        const v = i / 22
        return [
          0.22 +
            0.25 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.06 + 0.9 * v)), 0.8) +
            (i % 2 ? 0.004 : 0),
          0.05 + 0.68 * v,
        ]
      }),
      [0.24, 0.77],
      [0.27, 0.84],
      [0.27, 0.87],
      [0.23, 0.87],
      [0.2, 0.78],
      [0, 0.7],
    ],
    44,
    (x, y, z) => (Math.sin(y * 57 + 0.6 * Math.sin(3 * Math.atan2(x, z))) > 0.55 ? dark : tone),
  )
// Ribbed tub with a flaring lip, on the tall pier in the hollow of each corner.
function tub() {
  const rings: [number, number, number][] = [
    [0.235, 0, 0],
    [0.245, 0.03, 0],
    [0.3, 0.17, 1],
    [0.34, 0.33, 1],
    [0.375, 0.42, 1],
    [0.4, 0.47, 0],
    [0.455, 0.515, 0],
    [0.465, 0.53, 0],
    [0.46, 0.55, 0],
    [0.4, 0.54, 0],
    [0.33, 0.45, 0],
    [0.001, 0.4, 0],
  ]
  return sheet(
    96,
    33,
    (u, v) => {
      const q = Math.min(rings.length - 1.001, v * (rings.length - 1)),
        i = Math.floor(q),
        t = q - i,
        a = u * Math.PI * 2
      const [R, y, f] = rings[i],
        [S, Y, F] = rings[i + 1]
      const rib = (f + (F - f) * t) * 0.011 * Math.cos(a * 24)
      const k = R + (S - R) * t + rib
      return [k * Math.sin(a), y + (Y - y) * t, k * Math.cos(a)]
    },
    (x, y, z) => (y > 0.46 ? 0xb09c7a : Math.cos(Math.atan2(x, z) * 24) > -0.2 ? 0xa08a68 : 0x84704f),
  )
}
// Fluted stump with a broken top and two small knots of leaves, at the wall's foot.
function stump() {
  const roll = dice(88)
  const parts = [slab(0, 0, 0, 0.62, 0.05, 0.4, 0x8c8474)]
  parts.push(
    sheet(
      40,
      1,
      (u, v) => {
        const a = u * Math.PI * 2,
          k = 0.27 - 0.06 * v + 0.012 * Math.cos(a * 10)
        return [k * Math.sin(a), 0.05 + 0.6 * v, 0.8 * k * Math.cos(a)]
      },
      0xe2dfd9,
    ),
  )
  for (let i = 0; i < 80; i++) {
    const a = roll() * 6.28,
      q = 0.06 + 0.2 * roll()
    parts.push(
      painted(
        new T.IcosahedronGeometry(0.028 + 0.035 * roll(), 1)
          .scale(1.2, 0.8, 1)
          .translate(q * Math.sin(a) * 1.15, 0.6 + 0.2 * roll(), q * Math.cos(a) * 0.8),
        roll() < 0.25 ? 0xc9bfa8 : 0xe6e3dd,
      ),
    )
  }
  return fuse(...parts)
}
function earth() {
  const line: [number, number][] = [
    [-32.2, 366.75],
    [-33.35, 366.9],
    [-33.85, 367.3],
    [-34.2, 368.5],
    [-34.7, 369.05],
    [-35.05, 369.35],
    [-35.1, 371.4],
    [-34.2, 371.4],
    [-33.6, 370.9],
    [-32.2, 370.2],
    [-31.2, 368.9],
    [-30.9, 367.5],
    [-31.2, 367.0],
  ]
  const plan = new T.Shape(line.map(([x, z]) => new T.Vector2(x, -z)))
  return fuse(
    painted(
      new T.ExtrudeGeometry(plan, { depth: 0.19, bevelEnabled: false }).rotateX(-Math.PI / 2),
      0x5f5a44,
    ),
  )
}
// Rough blocks of buff stone that keep carts off the corner.
function stone(seed: number) {
  const g = new T.BoxGeometry(1, 0.29, 0.34, 7, 3, 3).translate(0, 0.145, 0)
  const p = g.attributes.position
  const n = (a: number, b: number, c: number) =>
    Math.sin(a * 7.3 + seed) * Math.sin(b * 23.1 + seed * 2.3) * Math.sin(c * 17.7 + seed * 1.7 + a * 3)
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]
    if (y > 0.01) p.setXYZ(i, x + 0.02 * n(y, z, x), y + 0.018 * n(x, z, y), z + 0.022 * n(x, y, z))
  }
  g.deleteAttribute('normal')
  g.computeVertexNormals()
  return painted(g, (x, y) =>
    y > 0.27 ? 0xb9ad92 : Math.sin(x * 9 + y * 21 + seed) > 0.3 ? 0x9a8763 : 0x8f7c5a,
  )
}

// Clipped hedge along z. A45488 shows it leafy to the ground on both sides, with
// no more than a few stems between the leaves near the foot.
function quickset(x: number, from: number, to: number, high: number) {
  const n = Math.round((to - from) * 4)
  const plants: Seedling[] = Array.from({ length: n }, (_, i) => {
    const q = (k: number) => (Math.sin((i + from) * k) * 9137.31) % 1
    return {
      x: x + 0.05 * q(3.1),
      y: 0,
      z: from + (i + 0.5) / 4,
      size: 1,
      height: high * (1 + 0.035 * q(5.7)),
      turn: Math.PI / 2 + (q(7.9) > 0 ? Math.PI : 0) + 0.12 * q(9.3),
    }
  })
  grow('quickset', plants)
  // Side shoots in two ranks, by turns knee high and up to the cut.
  const m = Math.round((to - from) * 7)
  grow(
    'privet',
    [-1, 1].flatMap((side) =>
      Array.from({ length: m }, (_, i) => {
        const q = (k: number) => (Math.sin((i + from + 40 * side) * k) * 9137.31) % 1
        const share = i % 2 ? 0.86 + 0.06 * q(4.3) : 0.5 + 0.12 * q(4.3)
        return {
          x: x + side * (0.17 + 0.04 * q(6.1)),
          y: -0.03,
          z: from + ((i + 0.5 + 0.3 * q(2.7)) / m) * (to - from),
          size: (i % 2 ? 0.52 : 0.42) + 0.1 * q(8.9),
          height: (high * share) / 0.92,
          turn: 3.14 * q(9.3),
          shade: i % 2 ? 0.1 : 0.3,
        }
      }),
    ),
  )
}
export function lyon() {
  group(site.x, 0, site.z, 0, () => {
    for (const turn of [0, 180]) {
      relief('lyon-shell', shell, 0, 0, 0, 1, 1, 1, 0xffffff, turn)
      relief('lyon-door', door, 0, 0, 0, 1, 1, 1, 0xffffff, turn)
      relief('lyon-hood-' + turn, () => hood(!turn), 0, 0, 0, 1, 1, 1, 0xffffff, turn)
      // The carving is only seen on the avenue. A45488 shows its like in profile.
      relief('lyon-carving', carving, turn ? -B : B, 5.24, 0, 1, 1, 1, 0xffffff, 270 - turn)
      // Tall piers with their tubs, in the hollow of each corner.
      group(0, 0, 0, turn, () => {
        for (const s of both) {
          const x = s * (B - 1.27),
            z = -A + 0.96
          box(x, 0, z, 0.36, 1.64, 0.36, 0xf2f0ec)
          relief('lyon-tub', tub, x, 1.64, z, 0.88, 0.88, 0.88, 0xffffff, 20 * s)
        }
      })
    }
    stage(6.78, 4.5, 6.8, 5.15, 6.15, 7, 0.68)
    stage(4.76, 6.45, 9.47, 7.3, 8.75, 5, 0.7)
    stage(3.27, 9.1, 11.9, 9.88, 11.35, 3, 0.7)
    for (const [a, y] of [
      [6.7, 6.52],
      [4.68, 9.18],
      [3.19, 11.62],
    ])
      relief('lyon-cap', cap, 0, y, 0, a / Math.cos(Math.PI / 8), 1, a / Math.cos(Math.PI / 8), 0xffffff)
    // Housing on the north roof.
    box(0.05, 4.5, -16.05, 1.95, 2.15, 1.6, white)
    box(0.05, 6.65, -16.05, 2.15, 0.09, 1.8, roof)
    // Bowls before the end walls.
    for (const s of both)
      for (const i of [-1, 0, 1]) {
        const x = i * 2.75,
          z = s * (A + 0.8)
        box(x, 0, z, 0.5, 1.04, 0.5, 0xece9e3)
        relief('lyon-bowl', bowl, x, 1.04, z, 1, 1, 1, 0xffffff)
      }
  })
  // Twelve urns along the avenue. A47957S gives the six north of the door, evenly
  // 3.08 m apart, and the others mirror them.
  const pier = (x: number, z: number, h: number, w: number) => {
    box(x, 0, z, w, h - 0.05, w, 0xeceae4)
    box(x, h - 0.05, z, w + 0.05, 0.05, w + 0.05, 0xf1efea)
  }
  for (const [first, order] of [
    [386.45, [0, 1, 2, 3, 4, 5]],
    [414.15, [4, 2, 0, 5, 1, 3]],
  ] as const)
    order.forEach((k, i) => {
      const z = first - i * 3.08
      pier(-17.5, z, 1.46, 0.54)
      relief('lyon-urn-' + k, () => urn(k), -17.5, 1.46, z, 1, 1, 1, 0xffffff)
    })
  // The row towards the gallery: a wide dish, then round jars, in a hedge.
  for (const [first, order] of [
    [371.8, 'dttttt'],
    [398.9, 'gtttgd'],
  ] as const)
    [...order].forEach((k, i) => {
      const z = first + i * 2.72
      pier(-35.2, z, 1.65, 0.44)
      if (k === 'd') relief('lyon-dish', dish, -35.2, 1.65, z, 0.88, 1, 0.88, 0xffffff)
      else if (k === 't')
        relief('lyon-jar', jar(0xa67a5c, 0x966a4d), -35.2, 1.65, z, 0.65, 0.66, 0.65, 0xffffff, 47 * i)
      else
        relief(
          'lyon-jar-grey',
          jar(0xa9a79c, 0x98968c),
          -35.2,
          1.65,
          z,
          0.65,
          0.66,
          0.65,
          0xffffff,
          47 * i,
        )
    })
  for (const [from, to] of [
    [371.3, 388.6],
    [396.6, 413.9],
  ]) {
    quickset(-35.3, from, to, 1.24)
    lawn(-36.2, (from + to) / 2, 0.9, to - from, 0.05)
  }
  // A strip of earth behind rough blocks fills the hollow of the north west
  // corner, with a carved stump on it. A loose shrub stands across the walk.
  relief('lyon-earth', earth, 0, 0, 0, 1, 1, 1, 0xffffff)
  relief('lyon-stump', stump, -33.78, 0.2, 370.0, 0.8, 0.92, 0.8, 0xffffff, 215)
  for (const [i, x, z, turn, w] of [
    [0, -33.47, 366.78, -32, 0.47],
    [1, -33.93, 367.16, -52, 0.6],
    [2, -34.2, 368.4, -55, 0.68],
    [3, -34.64, 368.98, -38, 0.6],
    [4, -35.06, 369.3, -36, 0.46],
  ])
    relief('lyon-stone-' + i, () => stone(i * 5.1 + 1), x, 0, z, w, 0.76, 0.85, 0xffffff, turn)
  for (const x of [-33.95, -34.45]) privets(x, 358.4, 359.9, 1.72)
}
