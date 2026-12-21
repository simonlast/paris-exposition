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
  // The narrow door at left meets the fixed showcase at a joint
  // continuing through the lower rail. A47154, x2160–2168.
  for (const x of [-1.445, 1.445]) {
    bar(x, 1.241, -0.014, 0.048, 2.322, 0.104)
    for (const i of [-1, 1]) bar(x + 0.022 * i, 1.241, 0.043, 0.008, 2.315, 0.011, gunmetal)
  }
  bar(-0.713, 1.291, -0.039, 0.034, 2.202, 0.058)
  bar(-0.682, 1.241, -0.052, 0.022, 2.322, 0.084)
  bar(-0.6945, 1.241, -0.083, 0.026, 2.322, 0.02)
  for (const x of [-0.727, -0.674]) bar(x, 1.291, -0.006, 0.006, 2.202, 0.012, gunmetal)
  // Keep both rails in front of the floor and raised display shelf.
  // A 4 mm gap clears the threshold where the street rises to .18 m.
  bar(0, 0.13, -0.053, 2.942, 0.112, 0.085)
  for (const [left, right, sill] of [
    [-1.426, -0.728, 0.322],
    [-0.673, 1.426, 0.296],
  ]) {
    const x = (left + right) / 2,
      w = right - left
    bar(x, (sill + 0.19) / 2, -0.038, w, sill - 0.19, 0.048)
    bar(x, sill, -0.033, w, 0.028, 0.056)
    bar(x, sill, -0.001, w, 0.012, 0.012, gunmetal)
  }
  bar(0, 2.413, -0.008, 2.94, 0.035, 0.091)
  bar(0, 2.413, 0.044, 2.94, 0.012, 0.014, gunmetal)
  // A47154, x2141..2155 y1343..1347. A thin dark lever rises toward
  // the lock stile. The downward turn and metal finish are estimates.
  const plate = new T.BoxGeometry(0.024, 0.111, 0.014).translate(-0.7105, 1.244, -0.006)
  const spindle = new T.CylinderGeometry(0.0125, 0.0125, 0.081, 16)
    .rotateX(Math.PI / 2)
    .translate(-0.7105, 1.266, 0.037)
  const axis = new T.CatmullRomCurve3([
    new T.Vector3(-0.7105, 1.266, 0.061),
    new T.Vector3(-0.768, 1.27, 0.061),
    new T.Vector3(-0.855, 1.269, 0.061),
    new T.Vector3(-0.957, 1.25, 0.061),
    new T.Vector3(-0.992, 1.234, 0.061),
    new T.Vector3(-1.023, 1.196, 0.061),
  ])
  const lever = new T.TubeGeometry(axis, 20, 0.0105, 12)
  const grip = new T.SphereGeometry(1, 16, 10)
    .scale(0.024, 0.045, 0.024)
    .rotateZ(-0.58)
    .translate(-1.031, 1.181, 0.061)
  const pull = mergeGeometries([plate, spindle, lever, grip])
  pull.name = 'Lina lever'
  put(pull, m.bronze, 0x665d50, 0, 0, 0, 1, 1, 1)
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
  // A47154. Three dressed shop forms share one local metric frame.
  const { geometry, material } = m.linaStock
  geometry.name = 'Lina Mouton · textile studies'
  put(geometry, material, 0xffffff, 0, 0, 0, 1, 1, 1)
  // Reduce the optical depth of the reveal without exposing the unfinished
  // shop shell at the base, even from the side.
  bar(0, 0.26, -0.858, 2.936, 0.061, 1.55, 0x302725)
  // Soft ambient loss depends on the clearance and span of each skirt.
  const shelf = new T.PlaneGeometry(2.936, 1.55, 44, 20).rotateX(-Math.PI / 2)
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
  put(shelf, lining, 0x62574b, 0, 0.291, -0.858, 1, 1, 1)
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
