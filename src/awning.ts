import * as T from 'three'
import type { Put } from './street'
import type { Finishes } from './streetMaterials'

// Centre the shade over its opening. Positive station runs south.
export function shopShift(index: number) {
  return index === 2 ? 0.769 : 0
}

// Unit width, drop and reach, with the roller at (0,0,0). The outline
// bows on the near A47154 awning and the second A45530 rail-side shade.
// Only the far A47154 shade shows a filled end and a hanging front edge.
// Height of the cloth at u across and t down, as a share of the drop.
export function sail(bow: number, u: number, t: number) {
  const fold =
    (Math.sin(u * 31 + t) + 0.62 * Math.cos(51 * u + 1.2 * t) + 0.38 * Math.sin(65 * u - 2 * t)) *
    Math.sin(Math.PI * u)
  const stretch = 4 * t * (1 - t)
  return { fold, stretch, y: -t - stretch * (bow + 0.023 * (0.5 - Math.abs(u - 0.5)) + 0.012 * fold) }
}
export const tautBow = 0.019
const n = 32,
  rows = 10
function cloth(bow: number, skirt = false) {
  const rim = skirt ? 4 : 8
  const mesh = new T.PlaneGeometry(1, 1, n, rows + rim + (skirt ? 2 : 0))
  const { position, uv } = mesh.attributes
  for (let k = 0; k < position.count; k++) {
    const col = k % (n + 1),
      sel = Math.min(col, n - col)
    const j = Math.floor(k / (n + 1))
    // Two short intervals at the selvage, with the rolled front sampled
    // through 180 degrees or 90 where the valance hangs down.
    const u = sel < 2 ? (col < n / 2 ? sel * 0.005 : 1 - sel * 0.005) : (col - 1) / (n - 2)

    const t = Math.min(j / rows, 1),
      turn = (Math.min(Math.max(j - rows, 0), rim) * Math.PI) / 8
    const hanging = Math.max(0, j - rows - rim) * 0.5
    const { fold, stretch, y: hung } = sail(bow, u, t)
    const y =
      hung +
      0.003 * (sel === 1 ? 1 : 0) * stretch +
      0.019 * Math.cos(turn) -
      hanging * (0.129 + 0.004 * fold)
    const z = t + 0.014 * Math.sin(turn) + hanging * (0.014 + 0.012 * fold)
    position.setXYZ(k, u - 0.5, y, z)
    uv.setXY(k, u, 1 - t - 0.018 * turn - 0.075 * hanging)
  }
  mesh.computeVertexNormals()
  return mesh
}
const loose = cloth(0.13),
  taut = cloth(tautBow),
  screened = cloth(0.018, true)
taut.setIndex(loose.index)
taut.setAttribute('uv', loose.attributes.uv)

// Side cloth cut to the same curve as the long edge. A single fan
// shares all edge samples with the canopy, including the top of the bar.
function gusset() {
  const g = new T.BufferGeometry(),
    p = [0, -1, 0],
    uv = [0, 0],
    idx: number[] = []
  const edge = screened.attributes.position
  for (let i = 0; i <= rows; i++) {
    const y = edge.getY((n + 1) * i),
      z = edge.getZ((n + 1) * i)
    p.push(0, y, z)
    uv.push(z, 1 + y)
    if (i) idx.push(0, i, i + 1)
  }
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}
const cheek = gusset()

// Local +x runs to the right of the opening, +z points into the street.
// Dimensions are estimates in metres. Keep fittings on the stiles and
// move them with the window if the corresponding opening is re-surveyed.
type Fitting = {
  cover: T.BufferGeometry
  top: number
  reach: number
  drop: number
  pivot: number
  linen: number
  wide?: number
}
const fittings = {
  linaNear: { cover: loose, top: 3.874, reach: 1.57, drop: 1.385, pivot: 2.183, linen: 0xfff6e3 },
  linaFar: { cover: screened, top: 3.948, reach: 1.695, drop: 1.565, pivot: 2.32, linen: 0xfff6e3 },
  railNear: { cover: taut, top: 3.705, reach: 1.412, drop: 1.404, pivot: 2.204, linen: 0xf9e2b7 },
  railFar: { cover: loose, top: 3.705, reach: 1.63, drop: 1.262, pivot: 2.286, linen: 0xefcc90 },
  opposite: {
    cover: taut,
    top: 3.705,
    reach: 0.95,
    drop: 1.17,
    pivot: 2.48,
    linen: 0xe9d084,
    wide: 0.955,
  },
}
export function shade(
  put: Put,
  m: Finishes,
  cube: T.BufferGeometry,
  rod: T.BufferGeometry,
  name: keyof typeof fittings,
) {
  const { cover, top, reach, drop, pivot, linen, wide = 1 }: Fitting = fittings[name]
  const foot = top - drop,
    depth = 0.054,
    iron = 0x554a3e
  put(cover, m.awning, linen, 0, top, depth, 3.654 * wide, drop, reach)
  put(cube, m.bronze, iron, 0, top + 0.031, 0.024, 3.7 * wide, 0.072, 0.068)
  put(rod, m.bronze, iron, 0, top, depth, 0.019 * drop, 3.64 * wide, 0.019 * drop, 0, Math.PI / 2)
  put(
    rod,
    m.bronze,
    iron,
    0,
    foot,
    depth + reach,
    0.0184 * drop,
    3.64 * wide,
    0.0136 * reach,
    0,
    Math.PI / 2,
  )
  const span = Math.hypot(reach, foot - pivot)
  for (const i of [-1, 1]) {
    const x = i * 1.806 * wide
    if (cover === screened) put(cheek, m.awning, 0xc7c4bd, i * 1.827, top, depth, 1, drop, reach)
    put(cube, m.bronze, iron, x, pivot, 0.042, 0.042, 0.106, 0.061)
    put(
      rod,
      m.bronze,
      iron,
      x,
      (pivot + foot) / 2,
      depth + reach / 2,
      0.009,
      span,
      0.009,
      Math.atan2(reach, foot - pivot),
    )
  }
}
