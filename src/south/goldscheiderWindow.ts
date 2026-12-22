// The two show windows of Goldscheider's front and the room behind them, after
// A47970. Seen there from left to right: a domed lamp in panels, a smaller lamp
// with a banded shade, a pale figure about 73 cm high and a round jar. Local x
// runs to the viewer's right, z toward the avenue, y from the ground.
//
// The figure in the plate has a bent elbow and a raised arm. No surviving piece
// was found that matches it. Femme de Marrakech stands in its place: a piece of
// the same house, shown at the fair, of the same height, but another work.
import * as T from 'three'
import { both, relief } from '../kit.ts'
import { ease, fuse, painted, sheet, slab, type V3 } from '../southKit.ts'
import { femmeDeMarrakech } from './femmeDeMarrakech.ts'
import { surface } from './cathedralGlass.ts'
import { bar } from './diamantaires.ts'
import { shop } from './goldscheiderSites.ts'
import { cloud, mix, shade } from './plumet.ts'

// The room, cut out of the hall behind the glass.
export const room = { half: 2.95, floor: 0.12, ceiling: 3.02, front: -0.55, back: -3.6 }
const board = 1.3

// Daylight falls off quickly behind the glass. The plate shows the room dark.
const dusk = (z: number, y: number) =>
  0.1 + 0.62 * Math.exp((z - room.front) / 0.75) * (0.75 + 0.25 * ease(2.9, 1.2, y))
// Depth of the pleats along the hangings, uneven as cloth is.
const hang = (x: number) =>
  Math.sin(x * 38 + 5 * cloud(x * 1.7, 2)) * (0.6 + 0.4 * Math.sin(x * 5.3)) + 0.3 * Math.sin(x * 97)
function walls() {
  const { half, floor, ceiling, front, back } = room
  const w = 2 * half,
    d = front - back,
    h = ceiling - floor
  const plaster = (_x: number, y: number, z: number) => shade(0xa59c8c, dusk(z, y))
  const face = (at: (u: number, v: number) => V3, paint = plaster, nu = 12, nv = 10) =>
    sheet(nu, nv, at, paint)
  const g = fuse(
    // Dark hangings on the back wall. The plate shows upright bands there, some paler.
    sheet(
      420,
      6,
      (u, v) => [-half + w * u, floor + h * v, back + 0.09 + 0.06 * hang(u * w)],
      (x, y, z) => {
        const band = ease(0.3, 0.75, cloud((x + half) * 1.15 + 7, 0.4))
        const fold = 0.62 + 0.38 * ease(back + 0.03, back + 0.15, z)
        return shade(mix(0x6d6a6c, 0xb3aa9c, band), fold * dusk(z, y) * 1.5)
      },
    ),
    face((u, v) => [-half, floor + h * v, front - d * u]),
    face((u, v) => [half, floor + h * v, back + d * u]),
    face(
      (u, v) => [-half + w * u, ceiling, back + d * v],
      (x, y, z) => shade(0xb2aa9a, 0.8 * dusk(z, y)),
    ),
    face(
      (u, v) => [-half + w * u, floor, front - d * v],
      (x, y, z) =>
        shade(mix(0x6b5138, 0x7d6145, cloud(Math.floor(x / 0.11) * 3.1, z * 0.8)), 0.8 * dusk(z, y)),
      54,
      12,
    ),
    // The boards the pieces stand on, covered in a dull grey cloth.
    ...both.map((i) =>
      slab(i * 1.88, board - 0.04, -0.33, 1.84, 0.04, 0.6, (_x, y, z) =>
        shade(0x8d867a, y > board - 0.02 ? 0.62 + 0.3 * ease(-0.6, -0.05, z) : 0.4),
      ),
    ),
    ...both.map((i) => slab(i * 1.88, floor, -0.61, 1.84, board - floor, 0.03, shade(0x8d867a, 0.4))),
  )
  return g
}

// A round body from a profile [radius, height], with one smooth skin.
function round(
  profile: (v: number) => [r: number, y: number],
  n: number,
  paint: (y: number, a: number) => number,
  sides = 56,
) {
  const g = sheet(
    sides,
    n,
    (u, v) => {
      const a = u * Math.PI * 2,
        [r, y] = profile(v)
      return [r * Math.sin(a), y, r * Math.cos(a)]
    },
    (x, y, z) => paint(y, Math.atan2(x, z)),
  )
  return g
}
const run = (points: [number, number][]) => {
  const line = new T.CatmullRomCurve3(
    points.map(([r, y]) => new T.Vector3(r, y)),
    false,
    'centripetal',
  )
  return (v: number): [number, number] => {
    const p = line.getPoint(v)
    return [Math.max(0, p.x), p.y]
  }
}

// Eight panels of pale stuff on a wire frame, closed over the top, with a thin
// skirt under the lower wire. 54 cm across and 43 cm high.
function panelled() {
  const parts: T.BufferGeometry[] = []
  const [r, foot, high] = [0.25, 0.115, 0.29]
  const seam = Math.PI / 8
  const wire = (a: number, t: number, out = 1): V3 => {
    const q = r * Math.max(0, Math.cos(t * Math.PI * 0.5)) ** 0.62 * out
    return [q * Math.sin(a), foot + high * Math.sin(t * Math.PI * 0.5) ** 0.9, q * Math.cos(a)]
  }
  for (let k = 0; k < 8; k++) {
    const a = seam + (k * Math.PI) / 4,
      b = a + Math.PI / 4
    for (const back of [false, true])
      parts.push(
        sheet(
          10,
          18,
          (u, v) => {
            // Straight between two wires, drawn in a little by the pull of the stuff.
            const [p, q] = [wire(a, v), wire(b, v)]
            const sag = 1 - 0.035 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI)
            const w = u
            return [(p[0] + (q[0] - p[0]) * w) * sag, p[1], (p[2] + (q[2] - p[2]) * w) * sag]
          },
          (x, y, z) =>
            shade(mix(0xe6dcc3, 0xf4eddc, cloud(x * 14 + k, y * 9 + z * 6)), back ? 0.7 : 0.98),
          back,
        ),
      )
    for (let j = 0; j < 18; j++) {
      const [p, q] = [wire(a, j / 18, 1.006), wire(a, (j + 1) / 18, 1.006)]
      parts.push(bar(p, q, 0.006, 0xd8c9a4, 0.006))
    }
    parts.push(bar(wire(a, 0, 1.005), wire(b, 0, 1.005), 0.01, 0xcbbb94, 0.01))
  }
  // The skirt: loose threads, close together.
  for (let k = 0; k < 176; k++) {
    const a = (k / 176) * Math.PI * 2
    const flat =
      (r * Math.cos(Math.PI / 8)) / Math.cos(((a + Math.PI * 4 + seam) % (Math.PI / 4)) - Math.PI / 8)
    const [x, z] = [Math.sin(a) * flat, Math.cos(a) * flat]
    const long = 0.044 + 0.006 * Math.sin(k * 12.9898)
    parts.push(
      bar(
        [x, foot, z],
        [x * 0.995, foot - long, z * 0.995],
        0.0055,
        k % 3 ? 0xe9dfc6 : 0xd6c8a6,
        0.0055,
      ),
    )
  }
  const wood = (y: number, a: number) => mix(0x5c3d24, 0x7a5433, cloud(a * 2, y * 30))
  parts.push(
    round(
      run([
        [0.105, 0],
        [0.108, 0.012],
        [0.07, 0.03],
        [0.03, 0.05],
        [0.022, 0.09],
        [0.02, 0.17],
      ]),
      22,
      wood,
    ),
    round(
      run(
        [
          [0, 0.418],
          [0.014, 0.412],
          [0.012, 0.4],
          [0.006, 0.392],
        ].reverse() as [number, number][],
      ),
      10,
      wood,
      20,
    ),
  )
  return fuse(...parts)
}

// The smaller lamp: a half round shade, plain above and with a darker band
// along its edge, on a pale stem. 40 cm across.
function banded() {
  const [r, foot, high] = [0.187, 0.108, 0.205]
  const outline = (v: number): [number, number] =>
    v < 0.3
      ? [r, foot + (v / 0.3) * 0.066]
      : [
          r * Math.cos(((v - 0.3) / 0.7) * Math.PI * 0.5) ** 0.85,
          foot + 0.066 + (high - 0.066) * Math.sin(((v - 0.3) / 0.7) * Math.PI * 0.5),
        ]
  const paint = (y: number, a: number) =>
    y < foot + 0.064
      ? mix(0x9b9080, 0xaca08d, cloud(a * 5, y * 40))
      : mix(0xe4dcc8, 0xf0e9d8, cloud(a * 4, y * 22))
  const inner = (v: number): [number, number] => {
    const [q, y] = outline(1 - v)
    return [Math.max(0, q - 0.004), y - 0.002]
  }
  const pale = (y: number, a: number) => mix(0xb9b4a4, 0xcfcabb, cloud(a * 3, y * 20))
  return fuse(
    round(outline, 40, paint, 64),
    round(inner, 30, (y) => shade(0xe4dcc8, 0.6 + y * 0.4), 64),
    round(
      run([
        [r + 0.0035, foot - 0.004],
        [r + 0.0045, foot],
        [r + 0.0035, foot + 0.006],
      ]),
      6,
      () => 0x6e6252,
      64,
    ),
    round(
      run([
        [0.075, 0],
        [0.078, 0.01],
        [0.045, 0.024],
        [0.03, 0.04],
        [0.036, 0.07],
        [0.028, 0.11],
        [0.012, 0.15],
      ]),
      24,
      pale,
    ),
  )
}

// The round jar on the right: a stepped shoulder, a short neck and a dark knob.
function jar() {
  const glaze = (y: number, a: number) => {
    const wash = cloud(a * 2.2 + 3, y * 18)
    return y > 0.158 ? 0x37322c : mix(mix(0xb7b6a4, 0xd6d3c4, wash), 0x8c8b7a, 0.35 * ease(0.03, 0, y))
  }
  return round(
    run([
      [0.062, 0],
      [0.07, 0.006],
      [0.108, 0.036],
      [0.118, 0.062],
      [0.108, 0.088],
      [0.086, 0.1],
      [0.082, 0.106],
      [0.07, 0.122],
      [0.046, 0.132],
      [0.042, 0.15],
      [0.048, 0.157],
      [0.047, 0.161],
      [0.03, 0.17],
      [0.012, 0.176],
      [0.016, 0.188],
      [0.01, 0.198],
      [0, 0.2],
    ]),
    72,
    glaze,
  )
}

// Clear panes, which only add their gleam.
function panes() {
  const g = fuse(
    ...both.map((i) =>
      painted(new T.PlaneGeometry(1.84, 1.64).translate(i * 1.88, 2.12, -0.02), 0xdfe6e4),
    ),
  )
  const far = Array.from({ length: 2 * g.attributes.position.count }, (_, i) => (i % 2 ? -99 : 0))
  g.setAttribute('uv', new T.Float32BufferAttribute(far, 2))
  g.name = surface
  return g
}

export function goldscheiderWindow() {
  const set = (key: string, make: () => T.BufferGeometry, x = 0, y = 0, z = 0, bearing = 0, size = 1) =>
    relief('goldscheider-window-' + key, make, x, y, z, size, size, size, 0xffffff, bearing)
  set('room', walls)
  set('panes', panes)
  set('panelled-lamp', panelled, -2.17, board, -0.32)
  set('banded-lamp', banded, 1.13, board, -0.3)
  set('jar', jar, 2.45, board, -0.26)
  // Full size: the front is drawn at a scale of its own.
  set('marrakech', femmeDeMarrakech, 2.03, board, -0.3, 352, 1 / shop.scale)
}
