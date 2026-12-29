import * as T from 'three'
import { dice, painted } from '../../kit/southKit.ts'

// The floor of the walk round the Cour des Métiers, laid in small square tiles. A46173S and A47171
// laid flat agree on it: a long panel before every painting and a narrow one before every pier, each
// inside a dark line one tile wide, with a border of dark and pale tiles in turn. Between the panels
// run pale bands. Nineteen teeth of the border give the tile, 7.3 cm. A single tile can't be seen
// in the plates, so the joints and the small differences between tiles are inferred.
export const tile = 9.163 / 111
/** Rows from the wall to the edge of the steps, and the four lines of the pattern among them. */
const rows = 63,
  [line, tooth, back, end] = [11, 16, 46, 51]
// The same lines along the wall, counted from the middle of a painting.
const long = { line: 34, tooth: 29 },
  narrow = { line: 44, tooth: 49 }
/** The panel in the corner of two walks starts at the line where the last narrow one would. */
const corner = 54

type Kind = 'band' | 'dark' | 'margin' | 'field' | 'pale'
const tones: Record<Kind, number> = {
  band: 0xcdc8bd,
  pale: 0xd0cbc0,
  margin: 0xc0b9ad,
  field: 0xb1a99d,
  dark: 0x9a9185,
}

// What lies at a place inside a panel, by its distance in tiles from the line round it.
function panel(from: number, toTooth: number, turn: number): Kind {
  if (from < 0) return 'band'
  if (from === 0) return 'dark'
  if (from < toTooth) return 'margin'
  if (from === toTooth) return turn % 2 ? 'pale' : 'dark'
  return 'field'
}
function inBay(c: number, r: number): Kind {
  const u = Math.abs(c),
    across = Math.min(r - line, end - r),
    along = u <= long.line ? long.line - u : u - narrow.line
  if (along < 0 || across < 0) return 'band'
  return panel(Math.min(across, along), tooth - line, along < across ? r : c)
}
const inCorner = (i: number, j: number): Kind =>
  panel(Math.min(i - line, j - line, corner - 1 - i, corner - 1 - j), tooth - line, i + j)

function laid(all: { x: number; z: number; kind: Kind }[], seed: number) {
  const roll = dice(seed),
    at = new Float32Array(all.length * 12),
    ink = new Float32Array(all.length * 12),
    up = new Float32Array(all.length * 12),
    index: number[] = [],
    c = new T.Color(),
    dusty = new T.Color(tones.band),
    half = tile / 2 - 0.0013
  all.forEach(({ x, z, kind }, i) => {
    // Dust and tread have worn wide patches of the fields paler.
    const worn =
      0.5 +
      0.5 *
        Math.sin(x * 1.7 + 1.3 * Math.sin(z * 1.9 + seed)) *
        Math.sin(z * 1.45 - 0.8 * Math.sin(x * 2.3))
    c.set(tones[kind])
      .lerp(dusty, (kind === 'field' ? 0.5 : 0.22) * worn)
      .multiplyScalar(0.94 + 0.12 * roll())
    const y = -0.0008 * roll()
    const xs = [x - half, x + half, x + half, x - half],
      zs = [z - half, z - half, z + half, z + half]
    for (let k = 0; k < 4; k++) {
      at.set([xs[k], y, zs[k]], i * 12 + k * 3)
      up.set([0, 1, 0], i * 12 + k * 3)
      ink.set([c.r, c.g, c.b], i * 12 + k * 3)
    }
    const o = i * 4
    index.push(o, o + 2, o + 1, o, o + 3, o + 2)
  })
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(at, 3))
  g.setAttribute('normal', new T.BufferAttribute(up, 3))
  g.setIndex(index)
  const done = painted(g, 0xffffff),
    colour = done.getAttribute('color')
  for (let i = 0; i < colour.count; i++) colour.setXYZ(i, ink[3 * i], ink[3 * i + 1], ink[3 * i + 2])
  return done
}
/**
 * The tiles before one painting, wall along x and court toward +z. At an end where two walks meet
 * (`left`, `right`) they stop at the panel of the corner. `yield` is -1 or 1 for the end where the
 * other walk lies over the outer edge.
 */
export function bay(left: boolean, right: boolean, yields: number) {
  const all = []
  for (let c = left ? 1 - narrow.line : -55; c <= (right ? narrow.line - 1 : 55); c++)
    for (let r = 0; r < rows; r++) {
      if (yields && c * yields > 34 && r >= corner) continue
      all.push({ x: c * tile, z: (r + 0.5) * tile, kind: inBay(c, r) })
    }
  return laid(all, 31 + 7 * +left + 13 * +right + yields)
}
/** The square of a corner, from the meeting of both walls. The plates show only its first border. */
export function square() {
  const all = []
  for (let i = 0; i < corner; i++)
    for (let j = 0; j < corner; j++)
      all.push({ x: (i + 0.5) * tile, z: (j + 0.5) * tile, kind: inCorner(i, j) })
  return laid(all, 77)
}
