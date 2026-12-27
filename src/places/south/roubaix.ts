// The brick octagon of Roubaix and Tourcoing with its four stepped gables. The
// carved stones and brick tones come from A46211S by way of
// tools/esplanade_lifts.py. The north front is not seen in any plate and
// repeats the south one. The lantern's skylight is read from the air only.
import * as T from 'three'
import { both, box, group, relief } from '../../kit/kit.ts'
import { shaggy } from '../../plants/gardens.ts'
import { martelTrees } from './martelTrees.ts'
import { privets } from './privets.ts'
import { fuse, painted, sheet, slab, softSlab } from '../../kit/southKit.ts'
import { roubaixName } from '../../kit/signs/provinces.ts'
import { solid } from '../../kit/signs/solid.ts'
import { words } from './gardenPavilions.ts'
import { courses, lift, lifted } from './lifts.ts'
import { mix, noise } from './plumet.ts'
import { roubaix as R } from './roubaixSites.ts'
import { tulipWindow } from './roubaixIron.ts'
import { capital, clamp, closed, corbel, crown, medallion, open } from './tulips.ts'

const stone = 0xe8e5df,
  zinc = 0xb9bcbb,
  lead = 0x4c4a47,
  tan = 0x7b5f49
const h = R.half - R.cut,
  slant = R.cut * Math.SQRT2
const [b0, b1] = R.band
const G = R.gable
const edge = (k: number) => G.top + k * G.step
const top = (k: number) => (k ? G.first - (k - 1) * G.rise : G.head)

const put = (key: string, make: () => T.BufferGeometry, x = 0, y = 0, z = 0, bearing = 0) =>
  relief('roubaix-' + key, make, x, y, z, 1, 1, 1, 0xffffff, bearing)

type Front = 'open' | 'shut' | 'glazed'
// Stone uprights and windows either side of the middle, from their middles.
const uprights = (f: Front) => (f === 'glazed' ? [0.8, 2.33, 3.34] : [1.785, 3.31])
const windows = (f: Front) => (f === 'glazed' ? [-1.56, 0, 1.56] : [-2.53, 2.53])
const light = 1.06,
  sill = 0.95,
  lintel = 2.23

function wall(f: Front) {
  const parts: T.BufferGeometry[] = []
  const clear = f === 'glazed' ? 0 : R.door
  // Below the band, brick runs behind the uprights and stops at the openings.
  const holes = windows(f).map((x) => [x - light / 2, x + light / 2])
  if (clear) holes.push([-clear, clear])
  holes.sort((a, b) => a[0] - b[0])
  let x = -h
  for (const [a, b] of holes) {
    parts.push(...courses('field', x, a, 0, lintel), ...courses('soldier', x, a, lintel, b0))
    if (b - a < 2) {
      parts.push(...courses('field', a, b, 0, sill), ...courses('soldier', a, b, lintel, b0))
    }
    x = b
  }
  parts.push(...courses('field', x, h, 0, lintel), ...courses('soldier', x, h, lintel, b0))
  parts.push(
    ...courses('field', -h, h, b1, R.wall - 0.3),
    ...courses('field', -edge(5), edge(5), R.wall - 0.3, R.wall),
  )
  for (const [a, b] of [
    [-h, -edge(5)],
    [edge(5), h],
  ])
    parts.push(...courses('soldier', a, b, R.wall - 0.3, R.wall))
  // The gable, one step at a time.
  for (let k = 5; k >= 0; k--) {
    const foot = k === 5 ? R.wall : top(k + 1),
      half = edge(k)
    parts.push(...courses('field', -half, half, foot, top(k)))
  }
  return lifted(parts)
}

// Carved ends of the steps. Tulips alternate from one step to the next. The
// returns are carved too, as A45557S and A46211S show edge on.
const bed = 0.034
function carving() {
  const parts = [crown().translate(0, G.head - 0.6, bed)]
  for (let k = 0; k <= 5; k++)
    for (const s of both) {
      const tall = k ? 0.47 : 0.6
      const cut = (fine = 1) => (k % 2 ? closed : open)(0.6, tall - 0.07, fine)
      if (k) parts.push(cut().translate(s * (edge(k) - 0.3), top(k) - tall, bed))
      parts.push(
        cut(0.7)
          .scale(0.94, 1, 0.8)
          .rotateY((s * Math.PI) / 2)
          .translate(s * ((k ? edge(k) : G.top) + 0.016), top(k) - tall, -0.25),
      )
    }
  // The medallion, and the stones that cling to its frame.
  parts.push(medallion().translate(-0.02, 4.77, 0.03))
  for (const y of [4.46, 5.27, 6.07])
    for (const s of both)
      parts.push(
        corbel(-s).translate(s * 0.94, y, bed + 0.002),
        softSlab(s * 0.94, y, 0, 0.47, 0.215, 2 * bed, stone),
      )
  return fuse(...parts)
}
const capitals = (f: Front) => () =>
  fuse(...uprights(f).flatMap((u) => both.map((s) => capital().translate(s * u, b0 - 0.43, 0.074))))
function dressings(f: Front) {
  const parts: T.BufferGeometry[] = []
  const thick = 0.55
  // Body of the gable behind its brick face, the stones, and a drip under each.
  for (let k = 5; k >= 0; k--) {
    const foot = k === 5 ? R.wall : top(k + 1),
      half = edge(k)
    parts.push(
      // Its back stays inside that of the stones.
      slab(0, foot, -thick / 2 - 0.005, 2 * half - 0.01, top(k) - foot - 0.02, thick - 0.03, 0x9c8d7f),
    )
    const w = k ? 0.61 : 2 * G.top,
      tall = k ? 0.47 : 0.6
    for (const s of k ? both : [1])
      parts.push(
        slab(
          k ? s * (half - 0.3) : 0,
          top(k) - tall,
          0.03 - (thick + 0.03) / 2,
          w + 0.03,
          tall,
          thick + 0.03,
          stone,
        ),
        slab(
          k ? s * (half - 0.3) : 0,
          top(k) - 0.07,
          0.085 - (thick + 0.07) / 2,
          w + 0.07,
          0.07,
          thick + 0.09,
          0xedebe6,
        ),
      )
  }
  const clear = f === 'glazed' ? 0 : 1.28
  boards(parts, h, clear)
  corners(parts, h, 3.5)
  // The wall head is flashed only where the gable leaves it.
  const run = h - edge(5)
  for (const s of both)
    parts.push(softSlab(s * (edge(5) + run / 2), R.wall, -0.1, run + 0.03, 0.05, 0.42, lead))
  // Uprights with a splayed foot.
  for (const u of uprights(f))
    for (const s of both)
      parts.push(
        slab(s * u, 0, 0, 0.47, b0, 0.14, stone),
        softSlab(s * u, 0, 0.02, 0.5, 0.12, 0.16, 0xd5d2cc),
      )
  for (const x of windows(f)) {
    parts.push(softSlab(x, sill - 0.06, 0.02, light, 0.06, 0.24, stone))
  }
  // Frame of the medallion.
  for (const s of both) parts.push(slab(s * 0.63, 4.66, 0, 0.08, 1.43, 0.11, stone))
  parts.push(slab(0, 6.02, 0, 1.34, 0.08, 0.11, stone), slab(0, 4.65, 0, 1.34, 0.08, 0.13, stone))
  const [half, low, high] = R.sign
  // Let into the wall: A46211S shows no more than a thin edge.
  parts.push(slab(0, low, 0, 2 * half, high - low, 0.1, 0xe7e4de))
  parts.push(
    ...[
      painted(solid(roubaixName(3.93, 0.23), -0.004, 0), 0x55534f),
      ...words("TAPIS, ÉTOFFES D'AMEUBLEMENT", 0, 3.53, 2.9, 0.135, 0.024, 0x5b5955),
    ].map((g) => g.translate(0, 0, 0.075)),
  )
  return fuse(...parts)
}
// A summer of rain and street dust on a course of white stone: slow greyer
// stretches, most under its upper edge and least on the course that shelters.
function weathered(x: number, y: number, w: number, tall: number, deep: number, course: number) {
  const g = new T.BoxGeometry(w, tall, deep, Math.ceil(w / 0.22), 2, 1).translate(x, y + tall / 2, 0)
  return painted(g, (px, py) => {
    const slow = noise(px * 0.9 + course * 3.7, course * 1.9),
      quick = noise(px * 3.1 + course * 5.3, course * 7.1 + 40),
      low = 1 - (py - y) / tall
    return mix(stone, 0xaaa293, 0.55 * slow * slow + 0.3 * quick * quick * (0.4 + low) + 0.06 * course)
  })
}
// Five lapped courses of white stone. Near the door their ends step back.
function boards(parts: T.BufferGeometry[], half: number, clear: number) {
  const tall = (b1 - b0) / 5
  for (let i = 0; i < 5; i++) {
    const inner = clear && clear + 0.055 * (4 - i),
      out = 0.045 + 0.014 * i
    for (const s of clear ? both : [1]) {
      const w = clear ? half - inner : 2 * half
      const x = clear ? s * (inner + w / 2) : 0
      parts.push(
        weathered(x, b0 + i * tall + 0.022, w + 0.03, tall - 0.022, 2 * out, i),
        slab(x, b0 + i * tall, 0, w, 0.03, 2 * out - 0.05, 0x8b8478),
      )
    }
  }
}
function corners(parts: T.BufferGeometry[], half: number, near = 0) {
  for (const s of both) {
    parts.push(slab(s * (half - 0.24), R.wall - 0.4, 0, 0.5, 0.4, 0.05, stone))
    parts.push(slab(s * (half - 0.18), b0 - 0.24, 0, 0.38, 0.24, 0.05, stone))
    if (near) parts.push(slab(s * near, R.wall - 0.4, 0, 0.46, 0.4, 0.05, stone))
  }
}
const clamps = () =>
  fuse(...[3.23, 4.18].flatMap((y) => both.map((s) => clamp(-s).translate(s * 1.74, y, 0.052))))

function slantWall() {
  const w = slant / 2
  return lifted([
    ...courses('field', -w, w, 0, lintel),
    ...courses('soldier', -w, w, lintel, b0),
    ...courses('field', -w, w, b1, R.wall - 0.3),
    ...courses('soldier', -w, w, R.wall - 0.3, R.wall),
  ])
}
function slantStone() {
  const parts: T.BufferGeometry[] = []
  boards(parts, slant / 2, 0)
  corners(parts, slant / 2)
  parts.push(softSlab(0, R.wall, -0.1, slant + 0.06, 0.05, 0.42, lead))
  return fuse(...parts)
}

const L = R.lantern
const face = L.half - L.cut,
  bevel = (L.cut * Math.SQRT2) / 2
function lanternWall(half: number, quoins: boolean) {
  const parts = courses('field', -half, half, L.foot, 8.05)
  // Dark brick at the arrises, toothed into the pale.
  if (quoins)
    for (const s of both)
      for (let y = L.foot, i = 0; y < 8; y += 0.36, i++) {
        const w = i % 2 ? 0.2 : 0.36
        const [a, b] = s > 0 ? [half - w, half] : [-half, -half + w]
        parts.push(...courses('dark', a, b, y, Math.min(8.05, y + 0.36), 0.012))
      }
  return lifted(parts)
}
function lanternEave(half: number) {
  const parts: T.BufferGeometry[] = []
  for (let i = 0; i < 5; i++) {
    const y = 8.03 + i * 0.1
    parts.push(softSlab(0, y + 0.018, 0, 2 * half + 0.05 + 0.03 * i, 0.082, 0.1 + 0.036 * i, 0xa89878))
    parts.push(slab(0, y, 0, 2 * half + 0.03 * i, 0.02, 0.06 + 0.036 * i, 0x3a2d24))
  }
  parts.push(slab(0, 8.53, 0, 2 * half + 0.2, 0.05, 0.34, 0x3f3a35))
  return fuse(...parts)
}
// Tiled roof between a gable and the lantern, with ridge tiles.
function gableRoof(skylight: boolean) {
  const deep = R.half - L.half - 0.45,
    ridge = 8.3,
    spread = 3.42
  const parts: T.BufferGeometry[] = []
  const rows = 34
  const line = (t: number): [number, number] => [spread * (1 - t), R.wall + (ridge - R.wall) * t]
  for (const s of both) {
    // Boards under the laps.
    parts.push(
      sheet(
        1,
        1,
        (u, v) => {
          const [x, y] = line(v)
          return [s * (x - 0.02), y - 0.025, s > 0 ? -0.5 - deep * u : -0.5 - deep * (1 - u)]
        },
        0x5a5042,
      ),
    )
    for (let i = 0; i < rows; i++) {
      const [x0, y0] = line(i / rows),
        [x1, y1] = line((i + 1) / rows + 0.006)
      parts.push(
        sheet(
          6,
          1,
          (u, v) => [
            s * (v ? x1 : x0 + 0.03),
            v ? y1 : y0 + 0.035,
            s > 0 ? -0.5 - deep * u : -0.5 - deep * (1 - u),
          ],
          (_x, y, z) => mix(0x7a6e5b, 0xa1957c, noise(z * 5 + i * 3, y * 9 + i)),
        ),
      )
    }
  }
  for (let i = 0; i < 6; i++)
    parts.push(
      painted(
        new T.CylinderGeometry(0.11, 0.13, deep / 6 + 0.04, 8, 1, false, Math.PI / 2, Math.PI)
          .rotateX(Math.PI / 2)
          .translate(0, ridge - 0.02, -0.5 - (deep * (i + 0.5)) / 6),
        0x8d8069,
      ),
    )
  if (skylight)
    for (const s of both) {
      // Three panes in dark bars, laid on the slope.
      const at = (t: number, w: number, lift: number) => {
        const [x, y] = line(t)
        return [s * (x + lift * 0.7), y + lift * 0.7, -0.5 - deep * w] as [number, number, number]
      }
      parts.push(
        sheet(
          1,
          1,
          (u, v) => at(0.12 + 0.62 * v, s > 0 ? 0.1 + 0.75 * u : 0.85 - 0.75 * u, 0.07),
          0x98a0a0,
        ),
      )
      for (let i = 0; i <= 3; i++) {
        const w = 0.1 + 0.25 * i
        parts.push(
          sheet(
            1,
            1,
            (u, v) => at(0.12 + 0.62 * v, w + (s > 0 ? 1 : -1) * 0.018 * (2 * u - 1), 0.1),
            0x3b3835,
          ),
        )
      }
    }
  return fuse(...parts)
}

type P = [number, number]
const octagon = (a: number, c: number): P[] => [
  [-a + c, a],
  [a - c, a],
  [a, a - c],
  [a, -a + c],
  [a - c, -a],
  [-a + c, -a],
  [-a, -a + c],
  [-a, a - c],
]
function roofs() {
  const parts: T.BufferGeometry[] = []
  const low = octagon(R.half - 0.02, R.cut),
    high = octagon(L.half, L.cut)
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8
    parts.push(
      sheet(
        1,
        1,
        (u, v) => {
          const a = v ? high : low,
            y = v ? L.foot : R.wall + 0.03
          return [a[i][0] + (a[j][0] - a[i][0]) * u, y, a[i][1] + (a[j][1] - a[i][1]) * u]
        },
        zinc,
      ),
    )
    // Standing seams.
    const n = i % 2 ? 5 : 12
    for (let k = 0; k <= n; k++) {
      const t = k / n,
        at = (o: P[], y: number) =>
          new T.Vector3(o[i][0] + (o[j][0] - o[i][0]) * t, y, o[i][1] + (o[j][1] - o[i][1]) * t)
      const a = at(low, R.wall + 0.05),
        d = at(high, L.foot + 0.02).sub(a),
        l = d.length()
      parts.push(
        painted(
          new T.BoxGeometry(0.03, l, 0.05)
            .applyQuaternion(
              new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()),
            )
            .translate(a.x + (d.x * l) / 2, a.y + (d.y * l) / 2, a.z + (d.z * l) / 2),
          0xa3a6a5,
        ),
      )
    }
  }
  // Flat roof of the lantern and its glazed hood.
  const flat = new T.Shape(octagon(L.half, L.cut).map(([x, z]) => new T.Vector2(x, -z)))
  parts.push(painted(new T.ShapeGeometry(flat).rotateX(-Math.PI / 2).translate(0, 8.5, 0), 0x8f8a80))
  const w = 3.9
  for (let i = 0; i < 4; i++) {
    const g = sheet(1, 1, (u, v) => [(2 * u - 1) * w * (1 - v), 8.6 + 0.75 * v, w * (1 - v)], 0xa9b1b3)
    parts.push(g.rotateY((i * Math.PI) / 2))
    for (let k = -3; k <= 3; k++) {
      const x = (k / 4) * w,
        run = w - Math.abs(x)
      parts.push(
        painted(
          new T.BoxGeometry(0.05, 0.04, Math.hypot(run, 0.75 * (run / w)))
            .rotateX(Math.atan2(0.75, w))
            .translate(x, 8.63 + (0.75 * run) / w / 2, w - run / 2)
            .rotateY((i * Math.PI) / 2),
          0x5e6160,
        ),
      )
    }
  }
  return fuse(...parts)
}

// The passage behind the doorway, and the red-lined leaves that close the east
// one. The west door stood open.
function porch(shut: boolean) {
  const parts: T.BufferGeometry[] = []
  // How far back the leaves hang, from the side of the reveal that A46211S and A46200 show.
  const deep = shut ? 0.3 : 0.48,
    d = R.door
  for (const s of both) parts.push(slab(s * (d + 0.02), 0, -deep / 2, 0.06, b1, deep, stone))
  parts.push(
    slab(0, b1 - 0.01, -deep / 2, 2 * d, 0.04, deep, stone),
    slab(0, 0, -deep / 2 + 0.1, 2 * d, 0.1, deep + 0.4, 0xbdb5a6),
  )
  if (!shut) {
    parts.push(slab(0, 0.1, -deep - 0.9, 2 * d, b1, 0.05, 0x1d1b19))
    for (const s of both) parts.push(slab(s * d, 0.1, -deep - 0.4, 0.05, b1, 1, 0x3a332c))
    return fuse(...parts)
  }
  const back = -deep
  parts.push(slab(0, 0, back - 0.05, 2 * d, b1, 0.05, 0xdbd8d3))
  parts.push(
    ...words("ENTREE DE L'AUTRE COTE", 0, 2.56, 1.36, 0.08, 0.004, 0x6b655c).map((g) =>
      g.translate(0, 0, back - 0.024),
    ),
  )
  const paint = 0xb8ac9f,
    line = 0xa0684a
  // Six leaves under a head with cut corners.
  const headAt = (x: number) => 2.42 - Math.max(0, Math.abs(x) - 0.5) * 0.57
  const n = 6,
    w = 2.6 / n
  for (let i = 0; i < n; i++) {
    const x = -1.3 + (i + 0.5) * w
    const leaf = (inset: number, foot: number, z: number, tone: number, clip = 9) =>
      sheet(
        1,
        1,
        (u, v) => {
          const X = x + (2 * u - 1) * (w / 2 - inset)
          return [X, v ? Math.min(clip, headAt(X) - inset) : foot, back + z]
        },
        tone,
      )
    parts.push(leaf(0.008, 0.1, 0.03, paint))
    for (const [foot, clip] of [
      [0.2, 0.82],
      [0.95, 9],
    ]) {
      parts.push(leaf(0.055, foot, 0.034, line, clip))
      parts.push(leaf(0.072, foot + 0.017, 0.038, 0xc2b4a6, clip - 0.017))
      parts.push(leaf(0.125, foot + 0.075, 0.042, 0x8a6a58, clip - 0.075))
      parts.push(leaf(0.137, foot + 0.087, 0.046, 0xbfb0a2, clip - 0.087))
    }
  }
  return fuse(...parts)
}

// Shrubs on two scraps of lawn beside the east door (A46211S, A45557S), and the
// rough blocks of stone which edge the southern one.
function shrubs() {
  for (const [z, long] of [
    [R.z + 3.2, 2.6],
    [R.z - 3.1, 3.2],
  ]) {
    shaggy([R.x + 8.4, R.x + 10.3, z - long / 2 - 0.7, z + long / 2 + 0.7], 0.06, {
      east: true,
      south: true,
    })
    privets(R.x + 8.85, z - long / 2, z + long / 2, 1.4)
  }
  for (const [i, w] of [0.95, 0.8, 0.7].entries())
    box(
      R.x + 8.15 + i * 0.86,
      0,
      R.z + 6.9 - 0.32 * i,
      w,
      0.2 + 0.03 * (i % 2),
      0.34,
      0xb3aa99,
      14 + 5 * i,
    )
}

export function roubaix() {
  shrubs()
  martelTrees()
  group(R.x, 0, R.z, 0, () => {
    // Core, so that nothing shows through and shadows stay closed.
    box(0, 0, 0, 13, 4.8, 13, 0x6d6258)
    box(0, 4.8, 0, 9.4, 3.6, 9.4, 0x6d6258)
    put('roofs', roofs)
    for (const [bearing, f] of [
      [90, 'open'],
      [270, 'shut'],
      [0, 'glazed'],
      [180, 'glazed'],
    ] as [number, Front][]) {
      const a = (bearing * Math.PI) / 180
      group(-R.half * Math.sin(a), 0, R.half * Math.cos(a), bearing, () => {
        const kind = f === 'glazed' ? 'glazed' : 'door'
        put('wall-' + kind, () => wall(f))
        put('stone-' + kind, () => dressings(f))
        put('carving', carving)
        put('capitals-' + kind, capitals(f))
        put('clamps', clamps)
        for (const x of windows(f)) put('window', () => tulipWindow(light, lintel - sill, -0.1), x, sill)
        put('gable-roof' + (kind === 'glazed'), () => gableRoof(kind === 'glazed'))
        if (f !== 'glazed') put('porch-' + f, () => porch(f === 'shut'))
        else {
          // Rainwater pipe with an offset round the band.
          box(-3.95, 3.35, 0.1, 0.1, 1.2, 0.1, tan)
          box(-3.95, 2.4, 0.19, 0.1, 1, 0.1, tan)
          box(-4.03, 0, 0.09, 0.1, 2.45, 0.1, tan)
        }
      })
      group(-L.half * Math.sin(a), 0, L.half * Math.cos(a), bearing, () => {
        put('lantern', () => lanternWall(face, false))
        put('lantern-eave', () => lanternEave(face))
      })
      const c = a + Math.PI / 4,
        out = R.half * Math.SQRT2 - slant / 2,
        up = L.half * Math.SQRT2 - bevel
      group(-out * Math.sin(c), 0, out * Math.cos(c), bearing + 45, () => {
        put('slant', slantWall)
        put('slant-stone', slantStone)
      })
      group(-up * Math.sin(c), 0, up * Math.cos(c), bearing + 45, () => {
        put('lantern-slant', () => lanternWall(bevel, true))
        put('lantern-slant-eave', () => lanternEave(bevel))
      })
    }
  })
}
