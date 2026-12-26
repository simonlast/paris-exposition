import * as T from 'three'
import type { DesignName } from './bunting.ts'
import { placement, relief } from '../kit.ts'
import { fuse, painted, slab, turned, type V3 } from '../southKit.ts'
import { fly, hoists, standoff, windBearing, type Hung } from './index.ts'

// A pole with its rope. The flag goes up on the side away from the wind.
export type Mast = {
  // Height of the pole above its foot, and its radius at both ends.
  height: number
  foot: number
  tip: number
  colour: number
  // Painted in turn from the foot up: the height of the lowest band, of the others, and
  // the colour of the second.
  bands?: { first: number; high: number; colour: number }
  // What closes the top: a square cap, a turned ball or a truck as flat as a coin.
  end?: 'cap' | 'ball' | 'truck'
  endColour?: number
  // Where the rope is made fast. Without it the pole has no rope.
  cleat?: number
}
const rope = 0x9c8d70
function cord(points: V3[], r: number) {
  const g = new T.TubeGeometry(
    new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))),
    3 * points.length,
    r,
    5,
  )
  g.deleteAttribute('uv')
  return painted(g, rope)
}
export function pole(
  { height: h, foot, tip, colour, end = 'truck', endColour = colour, cleat, bands }: Mast,
  top?: number,
  hoist = 0,
) {
  const at = (y: number) => foot + ((tip - foot) * y) / h
  const parts = bands
    ? Array.from({ length: 1 + Math.ceil((h - bands.first) / bands.high) }, (_, i) => {
        const low = i && bands.first + (i - 1) * bands.high,
          up = Math.min(h, bands.first + i * bands.high)
        return turned(
          [
            [at(low), low],
            [at(up), up],
          ],
          14,
          i % 2 ? bands.colour : colour,
        )
      })
    : [
        turned(
          [
            [foot, 0],
            [at(h * 0.5) * 1.03, h * 0.5],
            [tip, h],
          ],
          14,
          colour,
        ),
      ]
  if (end === 'cap') parts.push(slab(0, h, 0, 5 * tip, 0.07, 5 * tip, endColour))
  if (end === 'truck')
    parts.push(
      turned(
        [
          [tip, h - 0.02],
          [1.9 * tip, h],
          [1.9 * tip, h + 0.035],
          [tip * 0.7, h + 0.06],
          [0, h + 0.065],
        ],
        14,
        endColour,
      ),
    )
  if (end === 'ball') {
    const r = 2.1 * tip
    parts.push(
      turned(
        [
          [tip, h - 0.05],
          [1.5 * tip, h - 0.03],
          [1.5 * tip, h],
          [0.8 * tip, h + 0.02],
        ],
        14,
        endColour,
      ),
    )
    const g = new T.SphereGeometry(r, 18, 12).translate(0, h + 0.8 * r, 0)
    g.deleteAttribute('uv')
    parts.push(painted(g, endColour))
  }
  if (cleat !== undefined) {
    // Two falls of the rope: one free, one that carries the cloth.
    // The free one is hauled tight down the far side, inside the reach of the cloth.
    const free = (y: number, s: number): V3 =>
      s > 0 ? [-at(y) - 0.007, y, 0.01] : [at(y) + 0.012, y, -0.018]
    const run = (from: number, to: number, s: number) =>
      parts.push(
        cord(
          Array.from({ length: 7 }, (_, i) => free(from + ((to - from) * i) / 6, s)),
          0.0065,
        ),
      )
    run(cleat, h - 0.03, 1)
    if (top !== undefined) {
      run(cleat, top - hoist, -1)
      run(top, h - 0.03, -1)
      // The rope in the hem of the hoist, and a toggle at each corner.
      parts.push(
        cord(
          [
            [at(top) + 0.022, top + 0.05, 0],
            [at(top) + 0.022, top - hoist / 2, 0],
            [at(top) + 0.022, top - hoist - 0.05, 0],
          ],
          0.008,
        ),
      )
      for (const y of [top + 0.05, top - hoist - 0.05])
        parts.push(slab(at(top) + 0.022, y - 0.035, 0, 0.024, 0.07, 0.024, 0x6a5136))
    }
    parts.push(
      slab(at(cleat) + 0.02, cleat - 0.02, 0, 0.05, 0.03, 0.03, 0x4c4740),
      slab(at(cleat) + 0.045, cleat - 0.1, 0, 0.022, 0.2, 0.022, 0x4c4740),
    )
  }
  return fuse(...parts)
}

// Sets up a pole where the building stands now and flies a flag from it.
// `drop` is how far below the top of the pole the flag begins.
export function mast(
  m: Mast,
  x: number,
  y: number,
  z: number,
  flag?: { kind: string; design: DesignName; drop?: number } & Hung,
) {
  const root = placement()
  const { kind, design, drop = 0.35, ...more } = flag ?? {}
  // The rope hangs on the lee side, whichever way the building faces.
  const ahead = new T.Vector3(1, 0, 0).transformDirection(root)
  const facing = (Math.atan2(ahead.z, ahead.x) * 180) / Math.PI
  const { bearing = windBearing, size = 1 } = more as Hung
  const hoist = kind ? size * hoists(kind) : 0
  const top = m.height - drop
  relief(
    [
      'mast',
      ...Object.values(m).flatMap((v) => (typeof v === 'object' ? Object.values(v) : v)),
      kind ? top.toFixed(2) : '',
      hoist.toFixed(2),
    ].join('-'),
    () => pole(m, kind ? top : undefined, hoist),
    x,
    y,
    z,
    1,
    1,
    1,
    0xffffff,
    bearing - facing,
  )
  if (kind)
    raise(kind, design!, x, y + top, z, m.foot + ((m.tip - m.foot) * top) / m.height + 0.022, more)
}

// Flies a flag from a pole that stands already. The top of the hoist is at y,
// and the cloth starts `away` metres from the middle of the pole.
export function raise(
  kind: string,
  design: DesignName,
  x: number,
  y: number,
  z: number,
  away: number,
  { bearing = windBearing, size = 1, ...more }: Hung = {},
) {
  const root = placement()
  const scale = root.getMaxScaleOnAxis()
  const at = new T.Vector3(x, y, z).applyMatrix4(root)
  const off = scale * (away - standoff(kind) * size),
    a = (bearing * Math.PI) / 180
  at.x += Math.cos(a) * off
  at.z += Math.sin(a) * off
  fly(kind, design, at, { ...more, bearing, size: size * scale })
}
