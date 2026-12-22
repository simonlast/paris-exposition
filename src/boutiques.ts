import { leftEnvelope, rightEnvelope, oval, lowerLip, slant, paleOutline } from './acropoleShelves.ts'
import { linaNameY, linaWindow } from './lina.ts'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import * as T from 'three'
import type { Finishes } from './streetMaterials'
import { galleryAt, type Place } from './model.ts'
import type { Put } from './street'
import { inscription, delzaMark } from './lettering.ts'
import { drapery, delzaFrame } from './drapery.ts'
import { delzaRail, delzaWindow } from './delza.ts'
import { both } from './kit.ts'

// Plan V puts L'Acropole at 23, the first bay south of the central passage
// and opposite Becker. Maciet 309-20-39 shows it beside Alexandre.
export const twinShift = 0.15
const { piers: southPiers } = galleryAt(1, 1)
export const acropoleZ = (3 * southPiers[0] + southPiers[1]) / 4 + twinShift

function bentWire(p: T.Vector3[], radius: number) {
  const n = p.length === 2 ? 1 : (p.length > 5 ? 3 : 2) * (p.length - 1)
  const closed = p[0].equals(p[p.length - 1])
  const curve = new T.CatmullRomCurve3(closed ? p.slice(0, -1) : p, closed)
  // Sample each traced interval. Equal arc lengths skip short returns
  // where a long rising stroke turns back on itself.
  curve.getUtoTmapping = (u) => u
  const g = new T.TubeGeometry(curve, n, radius, 6, closed)
  const index = Array.from(g.index!.array)
  // Close the cut ends.
  if (!closed)
    for (let j = 1; j < 5; j++) {
      const k = n * 7
      index.push(0, j, j + 1, k, k + j + 1, k + j)
    }
  g.setIndex(index)
  return g
}

const gold = 0xdab77d,
  black = 0x211e1c,
  ivory = 0xf9f2df
const cube = new T.BoxGeometry(),
  plane = new T.PlaneGeometry()
const ball = new T.SphereGeometry(1, 18, 12),
  rod = new T.CylinderGeometry(1, 1, 1, 16)
const names = new Map<string, T.BufferGeometry>()
function lathe(profile: number[][], sides: number) {
  return new T.LatheGeometry(
    profile.map(([x, y]) => new T.Vector2(x, y)),
    sides,
  )
}
// A47195, x386 and x1170. Rounded white vessel and tall dark support.
// The profile below each shoulder is approximate through reflected glass.
const globular = lathe(
  [
    [0, 0],
    [0.38, 0],
    [0.4, 0.039],
    [0.35, 0.063],
    [0.6, 0.113],
    [0.78, 0.222],
    [0.935, 0.365],
    [1, 0.527],
    [0.985, 0.666],
    [0.858, 0.808],
    [0.61, 0.923],
    [0.19, 0.966],
    [0.17, 1],
    [0, 1],
  ],
  22,
)
const stem = lathe(
  [
    [0, 0],
    [0.73, 0],
    [0.78, 0.036],
    [0.49, 0.053],
    [0.19, 0.091],
    [0.164, 0.161],
    [0.12, 0.272],
    [0.19, 0.342],
    [0.53, 0.398],
    [0.69, 0.45],
    [0.79, 0.59],
    [0.74, 0.648],
    [0.95, 0.716],
    [1, 0.8],
    [0.91, 0.874],
    [0.71, 0.928],
    [0.63, 0.976],
    [0.68, 1],
    [0.51, 1],
    [0.51, 0.95],
    [0, 0.943],
  ],
  18,
)
// A47195 x796–842. Only the upper lip and shoulder are secure. Dark
// surfaces overlap the stand. The bend of the inner return is estimated.
const darkRim = lathe(
  [
    [0, 0],
    [0.071, 0],
    [0.071, 0.007],
    [0.077, 0.01],
    [0.083, 0.024],
    [0.082, 0.046],
    [0.078, 0.066],
    [0.078, 0.083],
    [0.088, 0.11],
    [0.089, 0.117],
    [0.087, 0.124],
    [0.081, 0.125],
    [0.078, 0.12],
    [0.076, 0.108],
    [0.067, 0.082],
    [0.066, 0.05],
    [0, 0.035],
  ],
  20,
)
darkRim.name = 'Acropole dark rim'
// October x670–683, 816–846. The two contrasting surfaces share
// a bearing ring. The meeting line is indistinct through the glass.
const blueShoulder = lathe(
  [
    [0, 0],
    [0.037, 0],
    [0.039, 0.004],
    [0.037, 0.009],
    [0.042, 0.04],
    [0.047, 0.066],
    [0.052, 0.084],
    [0.053, 0.095],
    [0.052, 0.1],
    [0.048, 0.104],
    [0.044, 0.116],
    [0.047, 0.119],
    [0.047, 0.122],
    [0, 0.122],
  ],
  20,
)
blueShoulder.name = 'Acropole blue shoulder'
const capForm = lathe(
  [
    [0, 0],
    [0.049, 0],
    [0.054, 0.002],
    [0.055, 0.008],
    [0.054, 0.013],
    [0.055, 0.016],
    [0.053, 0.026],
    [0.047, 0.04],
    [0.036, 0.052],
    [0.021, 0.059],
    [0.009, 0.06],
    [0.009, 0.065],
    [0, 0.066],
  ],
  20,
)
capForm.name = 'Acropole cap'
const smallFlask = lathe(
  [
    [0, 0],
    [0.019, 0],
    [0.021, 0.005],
    [0.02, 0.011],
    [0.026, 0.04],
    [0.027, 0.083],
    [0.024, 0.125],
    [0.018, 0.17],
    [0.01, 0.193],
    [0.009, 0.201],
    [0.011, 0.205],
    [0.01, 0.209],
    [0.006, 0.209],
    [0.006, 0.195],
    [0, 0.191],
  ],
  16,
)
smallFlask.name = 'Acropole white flask'

// A47195, x974–1014 y1175–1276. The shoulder and short neck show above
// the diagonal wire. The foot, inner lip, depth and finish are estimates.
const rearVessel = lathe(
  [
    [0, 0],
    [0.057, 0],
    [0.059, 0.009],
    [0.058, 0.019],
    [0.067, 0.063],
    [0.082, 0.157],
    [0.089, 0.233],
    [0.091, 0.289],
    [0.089, 0.327],
    [0.084, 0.35],
    [0.074, 0.376],
    [0.06, 0.406],
    [0.054, 0.426],
    [0.053, 0.455],
    [0.056, 0.465],
    [0.056, 0.47],
    [0.05, 0.47],
    [0.047, 0.45],
    [0.049, 0.426],
    [0.08, 0.34],
    [0, 0.34],
  ],
  20,
)
rearVessel.name = 'Acropole rear vessel'
// Six folded panes rectified from the A47195 Autochrome with tools/acropole.py.
// Each tile has an 8 px gutter. The outermost colour continues under the stiles.
const stained = Array.from({ length: 6 }, (_, i) => {
  const g = new T.PlaneGeometry()
  const uv = g.attributes.uv
  for (let j = 0; j < uv.count; ++j) {
    uv.setXY(j, (320 * i + 8 + 304 * uv.getX(j)) / 1920, (8 + 432 * uv.getY(j)) / 448)
  }
  return g
})
export function workshop(put: Put, m: Finishes) {
  const { stone, bronze, ceramic, stucco, opal } = m
  function text(
    name: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    color = ivory,
    deep = name === 'LINA MOUTON' ? 0.011 : 0.026,
  ) {
    if (!names.has(name)) {
      const lettering = inscription(name, name === 'LINA MOUTON')
      lettering.name = name
      names.set(name, lettering)
    }
    put(
      names.get(name)!,
      name === 'LINA MOUTON' ? ceramic : color === ivory ? opal : bronze,
      color,
      x,
      y,
      z,
      w,
      h,
      deep,
    )
  }
  // Local coordinates of a row. The east shops open to the west, so
  // the deeper L’Acropole display requires a recess on the negative X
  // side. Retain the full backing on both adjoining stretches.
  function core(
    p: Place,
    wall: number,
    passages: [axis: number, radius: number, head?: number][] = [],
    step = -Infinity,
  ) {
    const half = p.d / 2 - 2.26
    const z = acropoleZ - p.z
    // North of the step the roof drops by 1.07 m.
    function fill(a: number, b: number, bottom = -0.292) {
      if (b <= a) throw new Error('Overlapping gallery cuts')
      if (b - a < 0.02) return
      if (a < step && b > step) {
        fill(a, step, bottom)
        return fill(step, b, bottom)
      }
      const top = b <= step ? 4.69 : 5.76
      put(cube, stucco, wall, 0, (top + bottom) / 2, (a + b) / 2, 1.86, top - bottom, b - a)
    }
    const pocket = p.x > 0 && Math.abs(z) < half ? 1.91 : 0
    let start = -half
    if (pocket) {
      fill(start, z - pocket)
      start = z + pocket
    }
    // Through rooms have a window at each end. Carry the backing
    // over their ceilings and keep the adjoining rooms solid.
    for (const [axis, radius, head = 3.9] of passages) {
      const centre = axis - p.z
      fill(start, centre - radius)
      fill(centre - radius, centre + radius, head)
      start = centre + radius
    }
    fill(start, half)
    if (!pocket) return
    // A 3.04 m pocket leaves 64 cm before the opposite display.
    put(cube, stucco, wall, 0.61, 2.734, z, 0.64, 6.052, 2 * pocket)
    put(cube, stucco, wall, -0.32, 4.88, z, 1.22, 1.76, 2 * pocket)
  }
  function room(w: number, h: number, velvet: number, lining = 0x563b28, floorFront = 0.04) {
    put(cube, stone, 0x1d1615, 0, h / 2, -1.75, w, h, 0.09)
    put(cube, stone, velvet, 0, h / 2, -1.58, w, h, 0.04)
    for (const i of both) put(cube, bronze, lining, (i * w) / 2, h / 2, -0.88, 0.05, h, 1.74)
    put(cube, bronze, 0x422e21, 0, 0.199, (floorFront - 1.72) / 2, w, 0.062, 1.72 + floorFront)
    put(cube, stone, 0x513629, 0, h, -0.84, w, 0.07, 1.7)
  }
  // A broken line of glazing in plan, with a real mullion at each return.
  function bar(
    x: number,
    X: number,
    z: number,
    Z: number,
    y: number,
    h: number,
    d: number,
    colour: number,
    mat: T.Material = bronze,
    shape: T.BufferGeometry = cube,
  ) {
    put(
      shape,
      mat,
      colour,
      (x + X) / 2,
      y,
      (z + Z) / 2,
      Math.hypot(X - x, Z - z),
      h,
      d,
      0,
      0,
      Math.atan2(z - Z, X - x),
    )
  }
  // A47195. Projecting outer cases and a shallow V in the middle.
  // The doors sit back on the two straight runs. Their heavier joinery
  // continues to the threshold. The central stile stops on the plinth.
  function acropole() {
    // Keep the floor clear through both doors. The pale band in A47195
    // returns behind the wirework, leaving the rear surround in shadow.
    put(cube, stone, 0xe2daca, 0, 1.865, -2.95, 3.76, 3.73, 0.04)
    for (const i of both) put(cube, stone, 0xeee9dc, i * 1.88, 1.865, -1.47, 0.05, 3.73, 2.94)
    put(cube, bronze, 0x6e5948, 0, 0.196, -1.45, 3.76, 0.062, 2.98)
    put(cube, stone, 0x513629, 0, 3.73, -1.47, 3.76, 0.07, 2.94)
    const xs = [-1.76, -1.229, -0.509, 0, 0.538, 1.269, 1.766],
      zs = [0.085, -0.319, -0.319, 0.085, -0.319, -0.319, 0.085]
    const rim = 0x413931,
      pale = 0xf9f7f2
    for (let j = 0; j < 6; j++) {
      const x = xs[j],
        X = xs[j + 1],
        z = zs[j],
        Z = zs[j + 1]
      const door = j === 1 || j === 4
      const bottom = door ? 0.397 : 0.837
      bar(
        x,
        X,
        z,
        Z,
        (bottom + 2.345) / 2,
        2.345 - bottom,
        1,
        0xffffff,
        m.glass.acropole.material,
        plane,
      )
      bar(x, X, z, Z, 2.829, 0.961, 1, 0xffffff, m.paintedGlass, stained[j])
      bar(x, X, z, Z, 2.345, 0.071, 0.085, black)
      bar(x, X, z + 0.038, Z + 0.038, 2.322, 0.012, 0.017, rim)
      bar(x, X, z, Z, 3.294, 0.074, 0.083, black)
      if (door) {
        bar(x, X, z, Z, 0.312, 0.18, 0.082, black)
        for (const y of [0.394, 2.299]) bar(x, X, z + 0.019, Z + 0.019, y, 0.026, 0.067, rim)
        for (const u of [x + 0.064, X - 0.064])
          put(cube, bronze, rim, u, 1.346, z + 0.019, 0.026, 1.905, 0.067)
      } else {
        bar(x, X, z, Z, 0.838, 0.013, 0.056, black)
      }
    }
    xs.forEach((x, j) => {
      const door = j !== 0 && j !== 3 && j !== 6
      const y = door ? 0.221 : 0.837,
        w = door ? 0.104 : j === 3 ? 0.072 : 0.042
      put(cube, bronze, black, x, (3.331 + y) / 2, zs[j], w, 3.331 - y, 0.104)
      put(cube, bronze, rim, x, (3.331 + y) / 2, zs[j] + 0.054, w * 0.48, 3.331 - y, 0.014)
    })
    // Three solid plinths. Their top faces must meet the folded glazing,
    // including the triangular nose below the central window.
    const plinths = [
      [0, 1],
      [2, 3, 4],
      [5, 6],
    ].map((indices) => {
      const outline = indices.map((i) => new T.Vector2(xs[i], -zs[i]))
      outline.push(new T.Vector2(outline.at(-1)!.x, 1.07), new T.Vector2(outline[0].x, 1.07))
      return new T.Shape(outline)
    })
    const cases = new T.ExtrudeGeometry(plinths, { depth: 0.614, bevelEnabled: false })
    put(cases, stone, pale, 0, 0.221, 0, 1, 1, 1, -Math.PI / 2)
    for (const side of both) put(cube, bronze, rim, side * 1.779, 1.783, -0.014, 0.028, 3.122, 0.271)
    // Only the small horizontal handle of the left door is legible.
    put(rod, bronze, black, -0.618, 1.446, -0.23, 0.011, 0.105, 0.011, 0, Math.PI / 2)
    put(rod, bronze, rim, -0.565, 1.446, -0.251, 0.014, 0.053, 0.014, Math.PI / 2)

    // The shop name is cut metal standing proud of a bright band.
    // The thin guide returns around the projecting underside of the head.
    const glassBand = opal.clone()
    glassBand.emissive.set(0xeeeef4)
    glassBand.emissiveIntensity = 0.17
    put(cube, glassBand, 0xdce1ea, 0, 3.442, 0.0895, 3.55, 0.153, 0.092)
    put(cube, stone, 0xa49c92, 0, 3.5605, 0.0895, 3.55, 0.084, 0.092)
    put(cube, bronze, black, 0, 3.338, -0.145, 3.584, 0.062, 0.588)
    put(cube, bronze, rim, 0, 3.36, 0.139, 3.582, 0.016, 0.024)
    // Painted flat on the glass. The roller hides the head of the apostrophe.
    text('L ACROPOLE', 0.014, 3.476, 0.1375, 3.04, 0.202, 0x474540, 0.004)
    put(cube, bronze, 0x474540, -1.19, 3.557, 0.1375, 0.035, 0.045, 0.004)
    put(rod, stone, pale, 0, 3.609, 0.146, 0.029, 3.568, 0.029, 0, Math.PI / 2)
    for (const i of both) {
      const x = i < 0 ? -1.645 : 1.603
      put(rod, bronze, rim, i * 1.765, 3.609, 0.146, 0.034, 0.04, 0.034, 0, Math.PI / 2)
      put(cube, bronze, black, i * 1.754, 3.487, 0.094, 0.054, 0.241, 0.097)
      // Trace the turn under either end of the tube. Both leads bend
      // outward over the lip. The right descends farther, to the plinth.
      put(ball, bronze, 0xaaa18e, x, 3.603, 0.174, 0.012, 0.012, 0.012)
      const low = i > 0 ? 0.795 : 2.284
      const outer = i * 1.754
      const inside = x - 0.014 * i
      const guide = bentWire(
        [
          new T.Vector3(x, 3.603, 0.174),
          new T.Vector3(inside, 3.49, 0.16),
          new T.Vector3(inside, 3.395, 0.158),
          new T.Vector3(inside + i * 0.008, 3.38, 0.158),
          new T.Vector3(inside + i * 0.03, 3.373, 0.158),
          new T.Vector3(outer - i * 0.027, 3.36, 0.158),
          new T.Vector3(outer - i * 0.006, 3.351, 0.158),
          new T.Vector3(outer, 3.332, 0.158),
          new T.Vector3(outer, 3.27, 0.158),
          new T.Vector3(outer, low, 0.158),
        ],
        0.004,
      )
      guide.name = 'Acropole head lead'
      put(guide, bronze, 0xe3dcca, 0, 0, 0, 1, 1, 1)
      put(cube, bronze, 0x9c958f, i * 1.754, 2.288, 0.13, 0.041, 0.026, 0.069)
    }
    put(cube, bronze, rim, 1.754, 0.81, 0.112, 0.022, 0.022, 0.098)
    put(new T.TorusGeometry(0.022, 0.003, 6, 24), bronze, 0xbcb6ac, 1.754, 1.617, 0.158, 1, 2.22, 1)
    display()
    doorScrolls()
  }

  // A47195. Thin returning strokes between two straight rails at each door.
  // Read as L’ACROPOLE. Some strokes are interpretive.
  // The glass is at -319 mm. Both rails let into the sides of the rebate.
  function doorScrolls() {
    const wires: T.BufferGeometry[] = []
    function wire(p: T.Vector3[], radius: number) {
      wires.push(bentWire(p, radius))
    }
    // The two frames rise in opposite directions. Both read left to right
    // from the street. Their curled initials and returned final ascenders
    // use separate plate traces. The smaller counters are reconstructed.
    const radius = 0.0039
    for (const right of [false, true]) {
      const x = right ? 0.615 : -1.152
      const width = right ? 0.577 : 0.566
      const y = right ? 1.556 : 1.548
      const span = right ? 161 : 155
      const bar = (s: number) => (right ? 15 + (44 * s) / span : 56 - (37 * s) / span)
      const point = (s: number, h: number) => new T.Vector3(x + (s * width) / span, y + h / 270, -0.31)
      const rail = (h: (s: number) => number) =>
        wire([point(-1, h(-1)), point(span + 1, h(span + 1))], 0.003)
      rail(() => 0)
      rail(bar)

      // Hand-formed strokes in the sloping frame. Each pair gives a
      // horizontal station and the fraction of local clear height.
      function glyph(axis: number, h: number) {
        const u = right ? 1 + axis * 0.95 : axis * 0.985
        const s = u + (right ? 0.222 : 0.181) * bar(u) * h
        return point(s, h * bar(s))
      }
      function stroke(...pairs: number[]) {
        const p = []
        for (let i = 0; i < pairs.length; i += 2) {
          p.push(glyph(pairs[i], pairs[i + 1]))
        }
        wire(p, radius)
      }
      // L and hanging apostrophe
      const crest = right
        ? [
            [6, 0],
            [11, 14],
            [18.5, 25],
            [28, 40],
            [38, 49],
            [43, 50.5],
            [47, 49],
            [49, 45],
            [48, 41],
            [45, 39],
            [43, 37.5],
          ]
        : [
            [6, 0],
            [12, 19],
            [19, 42],
            [28, 64],
            [38, 71],
            [46, 74],
            [50, 73],
            [52, 69],
            [51, 63],
            [47, 59],
            [42, 58],
            [38, 60],
          ]
      wire(
        crest.map(([s, h]) => point(s, h)),
        radius,
      )
      wire(
        [
          point(7, 2.5),
          glyph(13, right ? 0.18 : 0.083),
          glyph(17.2, right ? 0.205 : 0.099),
          glyph(20.4, right ? 0.26 : 0.164),
        ],
        radius,
      )
      stroke(22, 1, 21.8, 0.898, 20.6, 0.808, 18.2, 0.74)
      // A, flat crown
      stroke(24.4, 0, 29.7, 0.865)
      stroke(29.45, 0.864, 33.9, 0.864)
      stroke(33.6, 0.864, 38.7, 0)
      stroke(26.5, 0.357, 36.7, 0.357)
      // C
      stroke(
        54,
        0.708,
        52.8,
        0.82,
        49,
        0.889,
        45,
        0.785,
        42.2,
        0.504,
        42.8,
        0.229,
        44.7,
        0.078,
        48,
        0,
        51.8,
        0.09,
        54,
        0.23,
      )
      // R
      stroke(59, 0, 59, 1)
      stroke(59, 0.887, 65, 0.884, 69.3, 0.83, 71.3, 0.68, 70, 0.55, 66.1, 0.46, 59, 0.439)
      stroke(65, 0.452, 72, 0)
      function ovalAt(c: number) {
        stroke(
          c,
          0,
          c - 2.12,
          0.018,
          c - 4.42,
          0.089,
          c - 6.3,
          0.341,
          c - 5.9,
          0.64,
          c - 3.7,
          0.831,
          c,
          0.889,
          c + 4.1,
          0.816,
          c + 6.1,
          0.634,
          c + 6.2,
          0.323,
          c + 4.32,
          0.083,
          c + 2.12,
          0.018,
          c,
          0,
        )
      }
      ovalAt(83)
      // P
      stroke(95, 0, 95, 1)
      stroke(95, 0.89, 101, 0.884, 105.1, 0.807, 107, 0.659, 105.8, 0.514, 102.8, 0.43, 95, 0.413)
      ovalAt(118)
      // L and E. The L passes through the rail into a long upswept flourish.
      const end = right ? point(155, 78) : point(150, 38)
      wire(
        [
          glyph(130, 0),
          glyph(130, 0.46),
          glyph(130, 0.78),
          ...(right
            ? [glyph(130, 1), point(144.5, 63)]
            : [point(133.5, 21.6), point(140.3, 24.5), point(145.8, 29)]),
          end,
        ],
        radius,
      )
      // Separate the last two feet from the rail on the shallow end of
      // the left door. The exact few millimetres are not resolved in A47195.
      const toe = right ? 0.132 : 0.183
      stroke(130, toe, 136, toe, 137.7, toe + 0.022)
      stroke(141, 0, 141, 0.892)
      stroke(141, 0.89, 150.9, 0.89)
      stroke(141, 0.497, 148.5, 0.497)
      // Let the foot run back out under the slanted top of the E.
      wire([glyph(141, toe), point(right ? 155 : 152, right ? 6.8 : 3.65)], radius)
    }
    // Existing diagonal behind the middle case. Its identity is uncertain.
    wire([new T.Vector3(-0.034, 1.496, -1.431), new T.Vector3(0.342, 1.87, -1.431)], 0.005)
    const g = mergeGeometries(wires)
    g.name = 'Acropole scrolls'
    put(g, bronze, 0x302923, 0, 0, 0, 1, 1, 1)
  }

  // Two rounded backs below the door wires (October x605, x975).
  // Their shoulders flatten into arms. Plate XXVI supports a small table
  // between them, but does not establish identical positions or finishes.
  function seating() {
    // Half of the crest through the return, in millimetres. The depth
    // and the rolled section are estimates. Sweep one continuous shell.
    const half = [
      [0, 1092, -302],
      [48, 1087, -299],
      [90, 1074, -291],
      [125, 1055, -278],
      [156, 1024, -260],
      [182, 957, -238],
      [203, 925, -215],
      [228, 899, -188],
      [263, 889, -132],
      [291, 882, -66],
      [310, 878, 24],
      [314, 877, 170],
      [308, 858, 254],
    ]
    const line = [
      ...half
        .slice(1)
        .reverse()
        .map(([x, y, z]) => [-x, y, z]),
      ...half,
    ]
    const pos: number[] = [],
      idx: number[] = []
    for (const [i, [x, y, z]] of line.entries()) {
      const prev = line[Math.max(0, i - 1)],
        next = line[Math.min(i + 1, line.length - 1)]
      const n = new T.Vector2(next[2] - prev[2], prev[0] - next[0]).normalize()
      const section = [
        [-48, 562],
        [23, 562],
        [38, y - 44],
        [22, y - 10],
        [0, y],
        [-35, y - 8],
        [-60, y - 36],
        [-60, 656],
      ]
      const k = section.length,
        offset = i * k
      for (const [j, [r, h]] of section.entries()) {
        pos.push((x + r * n.x) / 1000, h / 1000, (z + r * n.y) / 1000)
        const a = offset + j,
          b = offset + ((j + 1) % k)
        if (i) idx.push(a - k, b - k, a, b - k, b, a)
        if (j > 0 && j < k - 1) {
          if (i === 0) idx.push(offset, b, a)
          if (i === line.length - 1) idx.push(offset, a, b)
        }
      }
    }
    // A tapered seat nested inside the arms, on the same timber frame.
    const side = [
      [0, -234],
      [111, -214],
      [171, -164],
      [216, -86],
      [243, 34],
      [245, 205],
      [232, 262],
      [205, 281],
    ]
    const rim = [
      ...side
        .slice(1)
        .reverse()
        .map(([x, z]) => [-x, z]),
      ...side,
    ]
    const k = rim.length,
      base = pos.length / 3
    const rings = [
      [0.91, 570],
      [0.98, 600],
      [0.98, 662],
      [0.9, 688],
    ]
    for (const [i, [scale, y]] of rings.entries()) {
      const offset = base + i * k
      for (const [j, [x, z]] of rim.entries()) {
        pos.push((scale * x) / 1000, y / 1000, (scale * z) / 1000)
        const a = offset + j,
          b = offset + ((j + 1) % k)
        if (i) idx.push(a - k, a, b - k, b - k, a, b)
        if (j > 0 && j < k - 1) {
          if (i === 0) idx.push(offset, a, b)
          if (i === rings.length - 1) idx.push(offset, b, a)
        }
      }
    }
    const arms = new T.BufferGeometry()
    arms.name = 'Acropole chair'
    arms.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    arms.setIndex(idx)
    arms.computeVertexNormals()
    const wood = 0x47372d
    function feet(x: number, z: number, dx: number, dz: number, top: number, width: number) {
      for (const i of both)
        for (const j of both)
          put(cube, bronze, wood, x + i * dx, (top + 0.227) / 2, z + j * dz, width, top - 0.227, width)
    }
    for (const x of [-0.7, 0.923]) {
      const z = -1.497
      put(arms, stone, 0x836b60, x, 0, z, 1, 1, 1)
      put(cube, bronze, wood, x, 0.55, z, 0.584, 0.04, 0.558)
      feet(x, z, 0.251, 0.231, 0.53, 0.041)
    }
    put(cube, bronze, wood, 0.148, 0.965, -1.773, 0.76, 0.036, 0.342)
    put(cube, bronze, wood, 0.148, 0.925, -1.773, 0.71, 0.044, 0.292)
    feet(0.148, -1.773, 0.327, 0.119, 0.903, 0.046)
  }

  function display() {
    seating()
    // Dark shelf edges at y=1250 and 1318 in the scan. The hangers pass
    // through the shelf corners and meet the underside of the transom.
    for (const i of both) {
      const x = i * 1.527
      for (const y of [1.384, 1.636]) put(cube, bronze, 0x645548, x, y, -0.478, 0.495, 0.012, 0.315)
      for (const dx of [-0.212, 0.212])
        put(rod, bronze, black, x + dx, 1.5765, -0.461, 0.0035, 1.483, 0.0035)
      put(cube, bronze, black, x, 2.321, -0.404, 0.554, 0.025, 0.166)
    }
    // The low dark block lies behind the small foreground objects.
    put(cube, bronze, 0x443738, 0.015, 0.855, -0.544, 0.767, 0.04, 0.415)
    put(cube, bronze, 0x312726, 0.096, 0.984, -0.657, 0.524, 0.218, 0.188)
    put(cube, bronze, black, 0.096, 1.099, -0.657, 0.535, 0.012, 0.201)
    put(darkRim, ceramic, 0x241d1c, 0.216, 1.105, -0.655, 1, 1, 0.88)
    // The small plinth and the positions in depth are estimated from the foot line.
    put(cube, bronze, 0x392a26, 0.054, 0.854, -0.19, 0.126, 0.038, 0.103)
    put(paleOutline, stone, 0xfff9ed, 0, 0, -0.19, 1, 1, 1)
    put(smallFlask, ceramic, ivory, -0.318, 0.835, -0.287, 1, 1, 1)
    put(blueShoulder, ceramic, 0x20365b, 0.252, 0.835, -0.245, 1, 1, 1)
    put(capForm, bronze, 0xbaa987, 0.252, 0.957, -0.245, 1, 1, 1)
    // Small blank cards. Folded supports inferred to keep both feet seated.
    for (const x of [-0.126, 0.158]) {
      for (const side of both)
        put(cube, stone, ivory, x, 0.8546, -0.172 + side * 0.007, 0.066, 0.041, 0.0018, -side * 0.35)
    }
    // Visible contours at native plate x=345,386,673,826,1170,1228.
    // Neither the reflected contours nor these tints fix the material.
    put(stem, ceramic, 0xac9f8a, -1.603, 0.835, -0.512, 0.056, 0.442, 0.056)
    put(globular, ceramic, 0xf1ece0, -1.419, 0.835, -0.414, 0.092, 0.219, 0.092)
    put(stem, ceramic, 0x211819, 1.546, 0.835, -0.528, 0.069, 0.531, 0.069)
    put(lowerLip, ceramic, 0x302821, 1.724, 0.835, -0.39, 1, 1, 1)
    // The right envelope sits in front of the suspension rod.
    put(leftEnvelope, stone, 0xfff9ed, -1.627, 1.642, -0.46, 1, 1, 1)
    put(rightEnvelope, stone, 0xfff8ea, 1.684, 1.642, -0.38, 1, 1, 1)
    // Two inclined dark contours behind a short pale row. Estimated
    // profiles. At this size the light marks cannot be transcribed.
    for (const x of [-1.617, -1.55]) put(slant, bronze, 0x81786b, x, 1.39, -0.442, 1, 1, 1)
    for (const x of [-1.666, -1.602, -1.538])
      put(cube, stone, 0xe2d8c4, x, 1.405, -0.372, 0.06, 0.03, 0.013)
    // A shallow rest behind the inclined rim keeps its centre of mass
    // between the lower contact and the back foot.
    put(cube, bronze, 0x3e3429, 1.687, 1.415, -0.418, 0.032, 0.05, 0.018)
    put(oval, ceramic, 0x6f6258, 1.684, 1.39, -0.4, 1, 1, 1)
    for (const x of [1.531, 1.745]) put(cube, stone, 0xd7cfbd, x, 1.406, -0.344, 0.041, 0.032, 0.012)
    // The bright edge at the mouth of the vessel on the right shelf,
    // immediately below the dark bronze rail.
    put(rod, bronze, 0xbda889, 1.546, 1.364, -0.528, 0.049, 0.008, 0.049)
    put(rod, bronze, 0x746552, 1.546, 0.845, -0.528, 0.055, 0.008, 0.055)
    // Native plate y1279. Retain the lip and set the apron under the rear ledge
    // behind the chairs. The lower edge is uncertain in both views.
    put(cube, stone, 0xeee9dc, 0, 1.112, -2.09, 2.86, 0.554, 0.225)
    put(cube, stone, 0xfff8e6, 0, 1.472, -1.591, 2.887, 0.029, 0.248)
    put(cube, stone, 0xd6d0be, 0, 1.493, -1.571, 2.894, 0.013, 0.321)
    // The dark panel at x692–873 and rear returns descend to the lower
    // shelf (1.491 m). The front frame rests on the lip at 1.4995 m.
    // The image constrains the opening. The depth and finish are estimates.
    for (const i of both) {
      put(cube, stone, 0xad9d86, i * 1.213, 0.523, -2.09, 0.117, 0.592, 0.172)
      put(cube, stone, 0xd9d1be, 0.067 + i * 0.485, 1.971, -1.627, 0.17, 0.943, 0.184)
      put(cube, bronze, 0x50473b, 0.067 + i * 0.405, 1.971, -1.753, 0.024, 0.943, 0.147)
      put(cube, stone, 0xbeb4a3, 0.067 + i * 0.406, 1.966, -2.017, 0.025, 0.953, 0.383)
    }
    // The broad light face at A47195 x506–548 also fits plate XXVI x166–196.
    // Seat it across the front of the left case rather than on its side.
    put(cube, stone, 0xeee9dc, -0.824, 1.9005, -2.186, 0.704, 0.819, 0.046)
    put(cube, stone, 0xfff8e6, -1.078, 1.9005, -2.019, 0.18, 0.819, 0.288)
    put(cube, stone, 0xd9d1be, -0.824, 2.3755, -1.977, 0.704, 0.131, 0.464)
    put(cube, stone, 0xd9d1be, -0.487, 1.9005, -1.941, 0.032, 0.819, 0.444)
    // Right bay. The pale cheek is narrow in A47195 but opens out in
    // plate XXVI. Set it ahead of the dark inner rebate on the shelf.
    put(cube, stone, 0xeee9dc, 0.913, 1.9005, -2.186, 0.758, 0.819, 0.046)
    put(cube, stone, 0xc8baa6, 1.2195, 1.9005, -2.123, 0.089, 0.819, 0.08)
    put(cube, stone, 0xfff8e6, 1.274, 1.9005, -1.954, 0.02, 0.819, 0.418)
    put(cube, stone, 0xd9d1be, 0.913, 2.3755, -1.977, 0.758, 0.131, 0.464)
    put(cube, stone, 0xd9d1be, 0.621, 1.9005, -1.941, 0.032, 0.819, 0.444)
    put(rearVessel, ceramic, 0x8c817a, 1.02, 1.491, -2, 1, 1, 1)
    put(cube, stone, 0xaba093, 0.067, 1.966, -2.225, 0.828, 0.953, 0.053)
    put(cube, bronze, 0x685745, 0.067, 2.424, -1.747, 0.791, 0.035, 0.151)
    put(cube, stone, 0xe6dfd1, 0, 2.489, -1.677, 2.849, 0.096, 0.325)
    put(cube, stone, 0xd8d0bf, 0, 1.44, -1.959, 2.849, 0.102, 0.512)
    put(cube, bronze, 0x584d43, 0, 0.827, -2.09, 2.86, 0.016, 0.217)
    put(cube, bronze, 0x4b413a, 0, 0.288, -2.907, 3.75, 0.123, 0.064)
    // Dark narrow fold where the side cases turn back behind the doors.
    for (const x of [-1.229, -0.509, 0.538, 1.269]) {
      put(cube, bronze, 0x5e5147, x, 2.313, -0.696, 0.029, 0.041, 0.752)
      put(cube, bronze, 0x554a40, x, 1.567, -1.06, 0.019, 1.465, 0.021)
      put(cube, bronze, 0x50463d, x, 0.842, -0.696, 0.015, 0.015, 0.752)
    }
  }
  function endShop(delza: boolean) {
    const width = delza ? delzaFrame.width : 2.96
    room(width, 4.25, delza ? 0x1d1b21 : 0x211511, delza ? 0x231f24 : undefined, delza ? -0.54 : -0.078)
    if (delza) {
      // A45530. The dark upper pane continues behind the roundel. The
      // two upper hangers and lower clips wrap over the front of the rim.
      put(
        plane,
        m.glass.transom.material,
        0xffffff,
        0,
        delzaFrame.centre,
        delzaFrame.pane,
        width,
        delzaFrame.height,
        1,
      )
      put(cube, stucco, 0xbeb19f, 0, 3.99, 0.177, width, 0.248, 0.47)
      put(cube, bronze, 0x5e5243, 0, 3.834, 0.105, width, 0.07, 0.084)
      put(cube, m.gold, 0x958068, 0, 3.802, 0.153, width, 0.008, 0.021)
      // A45530. Keep the fittings, wires and rail in the same frame.
      const mount: Put = (geo, mat, tint, x, y, z, w, h, d, ...rotation) =>
        put(geo, mat, tint, x, y + delzaFrame.mount, z, w, h, d, ...rotation)
      for (const side of both)
        put(cube, bronze, 0x4d3c32, side * (width / 2 - 0.027), 3.18, 0.069, 0.054, 1.59, 0.047)
      // Seat the rings on the rod at their upper return. The ends run
      // into the jambs just below the transom head.
      const metal = 0xd4bba1
      mount(rod, m.bronze, metal, 0, 3.89, 0.175, 0.018, width + 0.02, 0.018, 0, Math.PI / 2)
      delzaRail(put, m, width)
      mount(drapery(), m.pleats, 0xffffff, 0, 0, 0, 1, 1, 1)
      function clip(points: number[][]) {
        const path = new T.CatmullRomCurve3(points.map(([y, z]) => new T.Vector3(0, y, z)))
        return new T.TubeGeometry(path, 24, 0.021, 12)
      }
      const hanger = clip([
        [3.733, 0.148],
        [3.902, 0.122],
        [3.927, 0.174],
        [3.91, 0.221],
        [3.7, 0.23],
        [3.659, 0.181],
      ])
      // The back end stops above the disc. Close its exposed cut face
      // using the existing ring, omitting the duplicated seam vertex.
      const cap = Array.from(hanger.index!.array)
      for (let i = 1; i < hanger.parameters.radialSegments - 1; i++) cap.push(0, i, i + 1)
      hanger.setIndex(cap)
      const ring = new T.TorusGeometry(0.037, 0.018, 12, 36).rotateY(Math.PI / 2)
      const hook = clip([
        [2.414, 0.086],
        [2.449, 0.191],
        [2.485, 0.221],
        [2.55, 0.22],
        [2.588, 0.181],
      ])
      for (const i of both) {
        for (const x of [0.369, 0.469, 1.304])
          mount(ring, m.gold, metal, i * x, 3.875, 0.175, 1, 1.65, 1)
        mount(hanger, m.gold, metal, i * 0.419, 0, 0, 1, 1, 1)
        mount(hook, m.gold, metal, i * 0.349, 0.044, 0, 1, 1, 1)
      }
      // The rolled edge catches the sky at grazing angles.
      const rim = lathe(
        [
          [0, -0.038],
          [0.693, -0.038],
          [0.701, -0.036],
          [0.705, -0.032],
          [0.705, 0.022],
          [0.701, 0.027],
          [0.696, 0.029],
          [0.696, 0.025],
          [0, 0.025],
        ],
        128,
      )
      mount(rim, m.gold, 0xbca583, 0, 3.13, 0.17, 1, 1, 1, Math.PI / 2)
      const mark = delzaMark()
      mount(mark.front, m.enamel, 0xd8dce5, 0, 3.13, 0.205, 1, 1, 1)
      mount(mark.rim, m.gold, metal, 0, 3.13, 0.205, 1, 1, 1)
      mount(mark.bars, m.inlay, 0x8c8381, 0, 3.13, 0.205, 1, 1, 1)
      for (const curve of mark.wires) mount(curve, m.gold, 0xe8cfaa, 0, 3.13, 0.205, 1, 1, 1)
      for (const [x, y] of mark.ends)
        mount(ball, m.gold, metal, x, 3.13 + y, 0.2025, 0.014, 0.014, 0.0055)
      delzaWindow(put, m)
    } else {
      linaWindow(put, m, plane)
      text('LINA MOUTON', 0, linaNameY, -0.0555, 2.875, 0.56, 0xdfddd6)
    }
  }
  return { text, room, acropole, endShop, core }
}
