import { BufferGeometry, Float32BufferAttribute } from 'three'
import { box, backedPane, relief, both, group } from './kit.ts'
import { foyer, glassX } from './maitriseSites.ts'

// Gruber's grey and gold seal. Plate 193, the central light occupies
// ~310 by 620 at an effective 100 pixels/m. The outer rays continue
// down either side of the paired leaves. The facets are inferred.
const radius = 1.61,
  eye = 8.55,
  shaft = 11.36,
  leaf = 5.36
type Point = [number, number, number]
function fan(tone: number) {
  const pos: number[] = [],
    ix: number[] = []
  function poly(c: number, ...pts: Point[]) {
    if (c !== tone) return
    const n = pos.length / 3,
      [a, b, d] = pts
    for (const p of pts) pos.push(...p)
    const forward = (b[0] - a[0]) * (d[1] - a[1]) > (b[1] - a[1]) * (d[0] - a[0])
    for (let j = 2; j < pts.length; j++)
      ix.push(n, forward ? n + j - 1 : n + j, forward ? n + j : n + j - 1)
  }
  const step = Math.PI / 8
  const vector = (a: number, r: number, d: number): Point => [Math.cos(a) * r, eye + Math.sin(a) * r, d]
  function limit(a: number) {
    return Math.min(
      radius / Math.abs(Math.cos(a)),
      ((Math.sin(a) > 0 ? shaft : leaf) - eye) / Math.sin(a),
    )
  }
  for (let j = 0; j < 16; j++) {
    const angle = (j + 0.5) * step
    const line = (f: number, r: number, z: number): Point => vector(angle + step * f, r, z)
    const at = (f: number, t: number, z: number) =>
      line(f, 0.38 + t * (limit(angle + step * f) - 0.38), z)
    const a = line(-0.165, 0.356, 0.081),
      b = line(0.165, 0.356, 0.081)
    const tip = at(0, 0.987, 0.058)
    for (const s of [-1, 1]) {
      const hub = s < 0 ? a : b,
        end = at(0.127 * s, 1, 0.006)
      poly(0, hub, line(0, 0.36, 0.118), tip, end)
      poly(1, hub, end, at(0.157 * s, 0.997, 0.035), line(0.21 * s, 0.357, 0.093))
      poly(2, line(0.196 * s, 0.369, 0.066), at(0.17 * s, 0.958, 0.018), at(0.41 * s, 0.62, 0.049))
      for (let k = 0; k < 3; k++) {
        const t = 0.4 + k * 0.202,
          q = s * 0.338
        const r = at(q, t, 0.045),
          u = at(q, t + 0.17, 0.033)
        const v = at(q - 0.105, t + 0.091, 0.047),
          w = at(q + 0.104, t + 0.086, 0.039)
        const centre = at(q, t + 0.085, 0.083)
        poly((j + k) % 3 === 0 ? 1 : 3, v, r, centre)
        poly(1, r, w, centre)
        poly(3, w, u, centre)
        poly(0, u, v, centre)
      }
    }
    const f = line(-0.5, 0.382, 0.085),
      e = line(0.5, 0.382, 0.085)
    poly(3, f, e, line(0.5, 0.425, 0.09), line(-0.5, 0.425, 0.09))
    poly(1, f, e, line(0, 0.211, 0.162))
    poly(2, e, line(0, 0.211, 0.162), line(1, 0.211, 0.162))
    poly(j % 2 ? 2 : 1, line(-0.5, 0.219, 0.155), line(0.5, 0.219, 0.155), [0, eye, 0.256])
  }
  const g = new BufferGeometry()
  g.setIndex(ix)
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.computeVertexNormals()
  return g
}
export function frontGlass() {
  group(glassX, 0, 0, 90, () => {
    const h = shaft - foyer
    backedPane(0, foyer, -0.012, 3.28, h, 0.084, 0x414445)
    for (const [i, c] of [0x272527, 0xbb9b60, 0xbcbcb2, 0x736556].entries())
      relief('maitrise-fan-' + i, () => fan(i), 0, 0, 0, 1, 1, 1, c)
    for (const s of both) {
      box(s * 1.737, foyer, 0.049, 0.257, h, 0.18, 0xaa874d)
      box(s * 1.618, foyer, 0.125, 0.031, h, 0.058, 0xd8b763)
      box(s * 0.591, foyer, 0.038, 1.175, leaf - foyer, 0.059, 0x262123)
      box(s * 0.59, foyer + 0.054, 0.082, 1.098, leaf - foyer - 0.146, 0.024, 0x44372e)
      box(s * 1.175, foyer, 0.117, 0.047, leaf - foyer, 0.134, 0xb78c4e)
      box(s * 0.032, foyer, 0.079, 0.048, leaf - foyer, 0.096, 0x534127)
      box(s * 0.146, foyer + 0.879, 0.15, 0.028, 0.472, 0.039, 0xc6a36a)
      for (const a of [0.928, 1.3]) box(s * 0.146, foyer + a, 0.128, 0.035, 0.034, 0.076, 0xab8545)
      box(s * 1.392, foyer + 0.162, 0.072, 0.063, 2.388, 0.082, 0xd1ac74, 0, 0, s * -0.151)
      box(s * 2.166, 1.462, -0.207, 0.708, 10.045, 0.892, 0xe5dcca)
      for (let i = -2; i <= 2; i++) {
        const u = s * 2.169 + i * 0.135
        box(u, 1.468, 0.251, 0.122, 10.016, 0.093, 0xeadfc8)
        if (!(i % 2))
          for (let j = 0; j < 12; j++) box(u, 1.72 + j * 0.848, 0.302, 0.045, 0.047, 0.025, 0xbd9754)
      }
    }
    box(0, leaf - 0.017, 0.091, 2.389, 0.116, 0.123, 0x806141)
    box(0, shaft - 0.045, 0.043, 3.715, 0.135, 0.246, 0x957649)
    box(0, shaft + 0.073, 0.188, 4.023, 0.207, 1.124, 0xdfd7c4)
    box(0, shaft + 0.273, -0.148, 4.769, 0.349, 0.849, 0xe5ddcb)
  })
}
