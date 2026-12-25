import * as T from 'three'
import type { Put } from '../street'
import type { Finishes } from '../../../kit/streetMaterials'
import { loose as looseCloth, taut as tautCloth } from './awningCloth.ts'

// Centre the shade over its opening. Positive station runs south.
export function shopShift(index: number) {
  return index === 2 ? 0.769 : 0
}

// Unit width, drop and reach, with the roller at (0,0,0). The outline
// bows on the near A47154 awning and the second A45530 rail-side shade.
// Only the far A47154 shade shows a filled end and a hanging front edge.
// The canvas itself hangs as real cloth (tools/storefront/awnings.mjs).
const n = 96,
  rows = 24
function hung(data: string) {
  const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0))
  return new Int16Array(bytes.buffer)
}
const slackCloth = hung(looseCloth),
  tightCloth = hung(tautCloth)
// Height and reach of the cloth at column i and row j, as shares of the drop and the reach.
function lies(shape: Int16Array, i: number, j: number) {
  const read = (col: number, q: number) => shape[2 * (j * (n + 1) + col) + q] / 16000
  // Both edges are sewn to side cloths of one cut, so the right edge comes to the left one.
  const near = Math.max(0, 1 - (n - i) / 8)
  return [0, 1].map((q) => read(i, q) + near * (read(0, q) - read(n, q)))
}
// The taut cloth at u across and t down, 0 to 1. Letters painted on it lie here.
export function sail(u: number, t: number) {
  const a = Math.min(n - 1, Math.max(0, Math.floor(u * n))),
    b = Math.min(rows - 1, Math.max(0, Math.floor(t * rows)))
  const [p, q] = [u * n - a, t * rows - b]
  const [y, z] = [0, 1].map((k) => {
    const at = (i: number, j: number) => lies(tightCloth, i, j)[k]
    return (
      (1 - q) * ((1 - p) * at(a, b) + p * at(a + 1, b)) +
      q * ((1 - p) * at(a, b + 1) + p * at(a + 1, b + 1))
    )
  })
  return { y, z }
}
function cloth(shape: Int16Array, skirt = false) {
  // Without a valance the canvas goes round the bar and back under it.
  const extra = skirt ? 4 : 5
  const mesh = new T.PlaneGeometry(1, 1, n, rows + extra)
  const { position, uv } = mesh.attributes
  for (let k = 0; k < position.count; k++) {
    const i = k % (n + 1),
      j = Math.floor(k / (n + 1))
    const row = skirt ? j : Math.min(j, rows)
    const [y, z] = lies(shape, i, row)
    // The cloth lies on the roller and the bar, not in them, and turns over the bar.
    const past = Math.max(0, j - rows)
    const turn = Math.PI * (skirt ? Math.min(0.5, past / 3) : past / extra)
    position.setXYZ(k, i / n - 0.5, y + 0.019 * Math.cos(turn), z + 0.019 * Math.sin(turn))
    uv.setXY(k, i / n, 1 - Math.min(j, rows) / rows - (skirt ? 0.024 : 0.009) * Math.max(0, j - rows))
  }
  mesh.computeVertexNormals()
  return mesh
}
const loose = cloth(slackCloth),
  taut = cloth(tightCloth),
  screened = cloth(tightCloth, true)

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
  linaNear: { cover: loose, top: 3.874, reach: 1.57, drop: 1.385, pivot: 2.183, linen: 0xd9cfba },
  linaFar: { cover: screened, top: 3.948, reach: 1.695, drop: 1.565, pivot: 2.32, linen: 0xd9cfba },
  railNear: { cover: taut, top: 3.705, reach: 1.412, drop: 1.404, pivot: 2.204, linen: 0xd3c2a0 },
  railFar: { cover: loose, top: 3.705, reach: 1.63, drop: 1.262, pivot: 2.286, linen: 0xcbb084 },
  opposite: {
    cover: taut,
    top: 3.705,
    reach: 0.95,
    drop: 1.17,
    pivot: 2.48,
    linen: 0xc9b478,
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
    0.0125 * drop,
    3.64 * wide,
    0.0118 * reach,
    0,
    Math.PI / 2,
  )
  const span = Math.hypot(reach, foot - pivot)
  for (const i of [-1, 1]) {
    const x = i * 1.806 * wide
    if (cover === screened) put(cheek, m.awning, 0xc9bfaa, i * 1.827, top, depth, 1, drop, reach)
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
