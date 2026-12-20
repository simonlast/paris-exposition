import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Put } from './street'
import type { Finishes } from './streetMaterials'
type Point = [number, number]
// A47154. Two rows of interlocking diagonal bands separated by the name.
// Measured knots in each band, ordered from street left, top edge first.
// Work in rectified coordinates, with one shared edge for every cut.
// The 11 mm letters meet the face of the fascia at z = -0.061.
// The measured name band divides the two fields at a common pair of joints.
export const linaNameY = 3.093
const fasciaHeight = 0.613
const box = new T.BoxGeometry()
export function linaWindow(put: Put, m: Finishes, plane: T.BufferGeometry) {
  const dark = 0x24201e,
    gunmetal = 0xc7b9a6
  function bar(x: number, y: number, z: number, w: number, h: number, d: number, c = dark) {
    put(box, m.bronze, c, x, y, z, w, h, d)
  }
  bar(0, 0.152, -0.065, 2.956, 0.308, 0.11)
  for (const x of [-1.445, -0.697, 1.445]) {
    bar(x, 1.348, -0.014, 0.048, 2.107, 0.104)
    for (const i of [-1, 1]) bar(x + 0.022 * i, 1.348, 0.043, 0.008, 2.102, 0.011, gunmetal)
  }
  for (const y of [0.292, 2.413]) {
    bar(0, y, -0.008, 2.94, 0.035, 0.091)
    bar(0, y, 0.044, 2.94, 0.012, 0.014, gunmetal)
  }
  for (const [x, w] of [
    [-1.077, 0.726],
    [0.38, 2.12],
  ])
    put(plane, m.glass.lina.material, 0xffffff, x, 1.351, -0.035, w, 2.118, 1)
  // A47154. Keep the narrow display between broad, dark side reveals.
  // The upper rebate masks the L stem but clears the foot of the letter.
  for (const i of [-1, 1]) {
    bar(i * 1.5475, 1.9595, -0.116, 0.085, 3.919, 0.212)
    bar(i * 1.519, 3.155, -0.003, 0.142, 1.506, 0.014)
  }
  bar(0, 3.89, -0.029, 3.18, 0.064, 0.088)
  put(box, m.stucco, 0xb9ad99, 0, 4.022, -0.061, 3.18, 0.206, 0.143)
  const board = box.clone()
  board.name = 'Lina fascia'
  const metal = m.bronze.clone()
  metal.aoMap = m.linaSky
  metal.aoMapIntensity = 0.82
  metal.roughnessMap = m.satin
  metal.roughness = 0.69
  put(board, metal, 0x686868, 0, linaNameY, -0.107, 2.936, fasciaHeight, 0.092)
  garments(put)
  // Reduce the optical depth of the reveal without exposing the unfinished
  // shop shell at the base, even from the side.
  bar(0, 0.26, -0.845, 2.936, 0.061, 1.575, 0x302725)
  // Soft ambient loss depends on the clearance and span of each skirt.
  const shelf = new T.PlaneGeometry(2.936, 1.575, 44, 20).rotateX(-Math.PI / 2)
  const top = shelf.attributes.position
  const levels = []
  for (let i = 0; i < top.count; i++) {
    const x = top.getX(i),
      z = top.getZ(i) - 0.845
    let light = 0.84
    for (const [u, v, w, d, amount] of [
      [-0.16, -0.59, 0.6, 0.23, 0.9],
      [0.695, -0.74, 0.33, 0.19, 0.46],
      [1.1, -0.242, 0.31, 0.19, 0.4],
    ]) {
      const r = ((x - u) / w) ** 2 + ((z - v) / d) ** 2
      light *= 1 - amount * Math.exp(-r)
    }
    levels.push(light, light, light)
  }
  shelf.setAttribute('color', new T.Float32BufferAttribute(levels, 3))
  const lining = new T.MeshStandardMaterial({ roughness: 0.91, vertexColors: true })
  put(shelf, lining, 0x62574b, 0, 0.291, -0.845, 1, 1, 1)
  const panel = m.ceramic.clone()
  // ExtrudeGeometry gives each front face its local, metre-scale UVs.
  panel.roughness = 0.68
  panel.roughnessMap = m.satin
  panel.normalMap = m.stucco.normalMap
  panel.normalScale.setScalar(0.18)
  panel.vertexColors = true
  for (const row of [0, 1]) {
    const lo = row ? linaNameY + fasciaHeight / 2 : 2.428,
      hi = row ? 3.86 : linaNameY - fasciaHeight / 2
    bar(0, (lo + hi) * 0.5, -0.102, 2.91, hi - lo, 0.065, 0x454041)
    const pieces: T.BufferGeometry[] = []
    const tones: number[] = []
    function pane(tone: number, sides: Point[]) {
      const corners = sides.map(
        ([x, y]) => new T.Vector2(-1.444 + (2.888 * x) / (1 + 0.124 * (1 - x)), hi - y * (hi - lo)),
      )
      let inset = corners.map((p, i) => {
        const normal = (j: number) =>
          corners[(j + 1) % corners.length]
            .clone()
            .sub(corners[j])
            .rotateAround(new T.Vector2(), -Math.PI / 2)
            .normalize()
        const a = normal(i),
          b = normal((i + corners.length - 1) % corners.length)
        return p.clone().addScaledVector(a.clone().add(b), 0.014 / (1 + a.dot(b)))
      })
      // Clip after insetting so a return shorter than the reveal
      // cannot turn inside out and fold a face back across itself.
      for (const side of [-1, 1]) {
        const next: T.Vector2[] = []
        inset.forEach((a, i) => {
          const b = inset[(i + 1) % inset.length]
          if (side * a.x <= 1.43) next.push(a)
          const t = (side * 1.43 - a.x) / (b.x - a.x)
          if (t > 0 && t < 1) next.push(a.clone().lerp(b, t))
        })
        inset = next
      }
      if (inset.length < 3) return
      const g = new T.ExtrudeGeometry(new T.Shape(inset), {
        depth: 0.008,
        bevelSize: 0.002,
        bevelThickness: 0.002,
        bevelSegments: 1,
      })
      const c = new T.Color(tone)
      const rel = g.getAttribute('position')
      for (let i = 0; i < rel.count; i++) {
        const x = rel.getX(i),
          y = rel.getY(i)
        rel.setZ(i, rel.getZ(i) + 0.0013 * Math.sin(12 * x + 2 * y) + 0.0011 * Math.sin(7 * x - 19 * y))
      }
      g.computeVertexNormals()
      for (let i = 0; i < g.attributes.position.count; i++) tones.push(c.r, c.g, c.b)
      pieces.push(g)
    }
    // A dark rising ribbon alternates with a paler falling one. The
    // partial triangles at both ends are cut by the side rebates.
    for (let i = -2; i <= 2; i++) {
      // The top register contracts toward the right return in A47154.
      function knot(offset: number, h: number): Point {
        const s = i + offset / 0.342
        const u = s * (row ? (s < 0 ? 0.365 : 0.296) : 0.383)
        return [row ? 0.514 + u : 0.61 - u, row ? h : 1 - h]
      }
      const a = knot(0, 0),
        b = knot(0.064, 0),
        c = knot(0.208, 0),
        d = knot(0.342, 0)
      const u = knot(-0.131, 1),
        v = knot(0.017, 1),
        w = knot(0.172, 1),
        z = knot(0.211, 1)
      // Each triangle apex meets the diagonal in the adjoining strip.
      const depth = row ? 0.434 + i * 0.128 : 0.42
      const l = knot(0.064 + (0.172 - 0.064) * depth, depth),
        r = knot(0.342 + (0.211 - 0.342) * 0.453, 0.453)
      pane(0x757473, [a, b, l, v, u])
      pane(0x918b83, [b, c, r, z, w])
      pane(0xa4a19d, [c, d, r])
      pane(0x9b9a98, [v, l, w])
    }
    const forms = mergeGeometries(pieces)
    forms.setAttribute('color', new T.Float32BufferAttribute(tones, 3))

    put(forms, panel, 0xffffff, 0, 0, -0.069, 1, 1, 1)
  }
}

// A47154. Display garments only. The supports and folds behind the leaded
// panes are estimates. Model the cloth as a series of variable elliptical
// sections with increasing room for folds towards the hem.
function garments(put: Put) {
  const fabric = new T.MeshStandardMaterial({ roughness: 0.89, vertexColors: true, side: T.DoubleSide })
  const parts: T.BufferGeometry[] = []
  function fold(
    x: number,
    y: number,
    z: number,
    height: number,
    scale: number,
    tint: number,
    phase: number,
  ) {
    const steps = 44,
      sides = 88
    const long = height > 1.3
    const xyz: number[] = [],
      cols: number[] = [],
      index: number[] = []
    const color = new T.Color(tint)
    const widths = [
      [0, 0.139, 0.071],
      [0.045, 0.19, 0.092],
      [0.112, 0.176, 0.124],
      [0.162, 0.174, 0.129],
      [0.231, 0.191, 0.144],
      [0.32, 0.174, 0.119],
      [0.406, 0.161, 0.106],
      [0.47, 0.164, 0.097],
      [0.51, 0.18, 0.109],
      [0.6, 0.192, 0.13],
      [0.73, 0.251, 0.157],
      [0.9, 0.319, 0.168],
      [1, 0.352, 0.176],
    ]
    for (let j = 0; j <= steps; j++) {
      const t = j / steps,
        k = widths.findIndex((v) => v[0] >= t) || 1
      const [ta, wa, da] = widths[k - 1],
        [tb, wb, db] = widths[k]
      const u = (t - ta) / (tb - ta),
        width = T.MathUtils.lerp(wa, wb, u),
        depth = T.MathUtils.lerp(da, db, u)
      const skirt = T.MathUtils.smoothstep(t, 0.47, 0.9)
      for (let i = 0; i < sides; i++) {
        const a = (i * 2 * Math.PI) / sides,
          ca = Math.cos(a),
          sa = Math.sin(a)
        const phi =
          phase + (long ? 13 : 8) * a + 0.88 * Math.sin(3 * a + 4 * t) + 0.44 * Math.cos(6 * a - 5 * t)
        const gathering = Math.cos(phi) + 0.4 * Math.sin(2 * phi + 0.7)
        const sash = Math.sin(t * 40 + 5 * ca + phase) * Math.exp(-32 * (t - 0.36) ** 2)
        const lapel = t - (long ? 0.077 + 0.145 * (1 - ca) + 0.015 * Math.cos(9 * ca) : 0.26)
        const wrap = long ? Math.exp(-lapel * lapel * 850) * Math.max(0, sa) : 0
        const delta =
          0.006 * sash +
          (0.0015 + skirt * (long ? 0.019 : 0.012)) * gathering +
          0.027 * wrap +
          0.009 * Math.sin(13 * a) * Math.exp(-700 * (t - 0.49) ** 2)
        const cut =
          ((long ? 0.168 : 0.065) * Math.max(0, 1 - 1.76 * Math.abs(ca - 0.08)) +
            0.059 * ca * ca +
            0.022 * ca) *
          Math.exp(-t * 12)
        const hem =
          0.007 * Math.cos(5 * a + 0.16) +
          0.006 * Math.cos(phi) +
          (long ? -0.028 * ca : 0.018 * Math.cos(2 * a))
        const drop = cut + hem * Math.pow(t, 8)
        xyz.push(
          x +
            scale *
              (ca * (width * (long ? 1.1 + 0.21 * skirt : 1) + delta) +
                0.022 * Math.sin(5 * t + phase) +
                (long ? 0.16 * t ** 4 : 0.043 * skirt)),
          y - height * t - drop,
          z + scale * sa * (depth + 0.72 * delta),
        )
        const shade =
          (0.72 +
            (0.042 + 0.16 * skirt) * gathering +
            0.07 * sash +
            0.22 * wrap -
            0.14 * Math.exp(-((lapel - 0.04) ** 2) * 1400)) *
          (1 - 0.24 * Math.pow(t, 6)) *
          (1 - 0.16 * Math.exp(-((t - 0.475) ** 2) / 0.0006))
        cols.push(color.r * shade, color.g * shade, color.b * shade)
        if (j) {
          const p = (j - 1) * sides + i,
            q = (j - 1) * sides + ((i + 1) % sides)
          index.push(p, q, p + sides, q, q + sides, p + sides)
        }
      }
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(cols, 3))
    g.setIndex(index)
    g.computeVertexNormals()
    parts.push(g)
  }
  fold(-0.218, 2.042, -0.59, 1.684, 1.27, 0xbfbab0, 0.3)
  fold(0.665, 1.61, -0.74, 1.024, 0.87, 0x856d62, 1.1)
  fold(1.098, 1.493, -0.242, 0.874, 0.82, 0xaa938e, 2.8)
  const combined = mergeGeometries(parts)
  combined.name = 'Lina Mouton · textile studies'
  put(combined, fabric, 0xffffff, 0, 0, 0, 1, 1, 1)
  const frame = new T.MeshStandardMaterial({ metalness: 0.45, roughness: 0.41 })
  const pin = new T.CylinderGeometry(1, 1, 1, 12)
  for (const [x, y, z] of [
    [-0.218, 1.907, -0.59],
    [0.665, 1.507, -0.74],
    [1.098, 1.391, -0.242],
  ]) {
    put(pin, frame, 0x494239, x, (y + 0.29) / 2, z, 0.012, y - 0.29, 0.012)
    put(pin, frame, 0x494239, x, y, z, 0.012, x < 0 ? 0.456 : 0.282, 0.012, 0, Math.PI / 2)
    put(pin, frame, 0x494239, x, 0.302, z, 0.116, 0.023, 0.116)
  }
}
