import * as T from 'three'
import { both, relief } from '../kit.ts'
import { fuse, painted, slab, softSlab, type V3, sheet } from '../southKit.ts'
import { archKiosk as at } from './courtSites.ts'
// A stand at the edge of the trees, on the way in from the gate by the rue de Grenelle: a
// broad upright slab whose shoulders lean in, raised on posts, with half a dome standing out
// over its mouth. Only pc-esplanade-day shows it, from its left. Measured there, to about
// 0.2 m, with the turn of the front from the feet of its two posts. The right side repeats
// the left and the back is plain. Three letters near the top can't be read and are left out.
const plaster = 0xf0eeea,
  flank = 0xd3d3d0,
  cement = 0xa9abab,
  dark = 0x33322f
const top = 5.8,
  knee = 3.1,
  foot = 1.2,
  spring = 2,
  deep = 1.2,
  drop = 0.35,
  wide = 2.3,
  narrow = 1.07
const dome = { across: 1.45, up: 2.4, out: 2.2 }
function form() {
  const outline = (y: number) =>
    [
      [-wide, foot],
      [wide, foot],
      [wide, knee],
      [narrow, y],
      [-narrow, y],
      [-wide, knee],
    ] as const
  const front = outline(top),
    back = outline(top - drop)
  const face = (points: typeof front) => new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)))
  const parts = [
    painted(new T.ShapeGeometry(face(front)), plaster),
    painted(new T.ShapeGeometry(face(back)).rotateY(Math.PI).translate(0, 0, -deep), flank),
  ]
  // The way round between front and back, underside included.
  front.forEach((p, i) => {
    const q = front[(i + 1) % front.length],
      r = back[i],
      s = back[(i + 1) % back.length]
    parts.push(
      sheet(
        1,
        1,
        (u, v) => {
          const [a, b] = v ? [p, q] : [r, s]
          return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, v ? 0 : -deep] as V3
        },
        flank,
      ),
    )
  })
  for (const s of both)
    for (const z of [-0.14, 0.14 - deep])
      parts.push(softSlab(s * 1.3, 0, z, 0.42, spring, 0.26, plaster))
  parts.push(
    // The mouth is dark. What it held is not seen.
    slab(0, 0, 0.012 - 0.1, 2.24, spring + 0.02, 0.2, dark),
    slab(0, 0, -deep / 2, 2.6, foot + 0.02, deep - 0.5, dark),
    sheet(
      28,
      14,
      (u, v) => {
        const a = Math.PI * u,
          b = (Math.PI / 2) * v
        return [
          -dome.across * Math.cos(a) * Math.cos(b),
          spring + dome.up * Math.sin(b),
          dome.out * Math.sin(a) * Math.cos(b),
        ]
      },
      cement,
    ),
    painted(
      new T.CircleGeometry(1, 28, Math.PI, Math.PI)
        .rotateX(Math.PI / 2)
        .scale(dome.across, 1, -dome.out)
        .translate(0, spring, 0),
      0x77797a,
    ),
  )
  return fuse(...parts)
}
export const archKiosk = () => relief('arch-kiosk', form, at.x, 0, at.z, 1, 1, 1, 0xffffff, at.turn)
