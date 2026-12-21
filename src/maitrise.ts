import { seated } from './maitriseCrest.ts'
import { Shape, Vector2, ExtrudeGeometry, BufferGeometry, Float32BufferAttribute } from 'three'
import { box, backedPane, beam, relief, drum, group, both } from './kit.ts'
import { turned } from './turned.ts'
import { script } from './clichySigns.ts'
import { frontGlass } from './maitriseGlass.ts'
import { foyer, mainFlight, sideCentre, sideToe, sideRun, porch, glassX } from './maitriseSites.ts'

const marble = 0xe8e1cf,
  milk = 0xf2ebda,
  stucco = 0xe4dcc6,
  muted = 0xc8bcab,
  grille = 0x53473a,
  glass = 0x555565,
  brass = 0xbe9852,
  hedge = 0x374027
function title(kind: 'main' | 'case' | 'end', y: number, z: number) {
  relief(
    'lafayette-' + kind,
    () => {
      const { text, geometry } = script()
      if (kind === 'main') text('AUX  GALERIES  LAFAYETTE', 0, 6.018, 0.195, 0.021)
      else if (kind === 'end') {
        text('AUX  GALERIES  LAFAYETTE', 0, 6.053, 0.21, 0.022)
        text('LA MAITRISE', -0.329, 1.932, 0.198, 0.019)
      } else text('LA MAITRISE', 0, 1.352, 0.089, 0.013)
      return geometry()
    },
    0,
    y,
    z,
    1,
    1,
    1,
    grille,
  )
}
type Pair = [number, number]
function plan(shape: Pair[]) {
  return new ExtrudeGeometry(new Shape(shape.map(([x, z]) => new Vector2(x, -z))), {
    depth: 1,
    bevelEnabled: false,
  }).rotateX(-Math.PI * 0.5)
}
function display(caption = false) {
  const bottom = 1.314
  backedPane(0, bottom, 0.021, 1.578, 1.652, 0.038, 0x383339)
  for (const s of both) box(s * 0.806, bottom, 0.067, 0.039, 1.652, 0.129, brass)
  for (const y of [0, 0.507, 1.012, 1.637])
    box(0, bottom + y, 0.073, 1.646, 0.034, 0.143, y === 0 || y > 1.5 ? brass : grille)
  if (caption) title('case', bottom + 1.719, 0.006)
  for (const [j, h] of [0.034, 0.541, 1.046].entries()) {
    for (let i = -2; i <= 2; i++) {
      const k = (i + 2 + 3 * j) % 5
      relief(
        'lafayette-jar',
        () =>
          turned(
            'Ceramic',
            [
              [0, 0],
              [0.07, 0],
              [0.1, 0.062],
              [0.11, 0.186],
              [0.057, 0.239],
              [0.042, 0.284],
              [0.061, 0.308],
              [0, 0.308],
            ],
            8,
          ),
        i * 0.291,
        bottom + h,
        0.107,
        k === 2 ? 0.93 : 0.66,
        k === 3 ? 1.331 : k % 2 ? 0.916 : 0.643,
        0.547,
        [0xb09675, 0xb99a62, 0xe4d9bc, 0x857769, 0x76888c][k],
      )
    }
  }
}
function scales(w: number, y: number, z: number) {
  const n = Math.round(w / 0.276)
  box(0, y + 0.454, z, w, 0.043, 0.094, milk)
  for (let i = 0; i < n; i++) {
    const x = w * ((i + 0.5) / n - 0.5),
      pitch = w / n
    relief(
      'lafayette-scale',
      () => {
        const s = new Shape([
          new Vector2(-0.495, 0.46),
          new Vector2(0.495, 0.46),
          new Vector2(0.495, 0.113),
          new Vector2(0.28, 0.035),
          new Vector2(0, 0),
          new Vector2(-0.28, 0.035),
          new Vector2(-0.495, 0.113),
        ])
        return new ExtrudeGeometry(s, { depth: 0.052, bevelEnabled: false })
      },
      x,
      y,
      z,
      pitch,
      1,
      1,
      marble,
    )
    box(x, y + 0.115, z + 0.059, 0.036, 0.336, 0.045, muted)
    if (i % 2) box(x, y + 0.151, z + 0.085, 0.055, 0.048, 0.03, brass)
  }
}
// Looking out of the atrium, +Z is the west approach. The side flights
// rise to a different level. Keep the glazed rebates clear of all three.
function centre() {
  for (const [j, f] of mainFlight.entries()) {
    for (let i = 0; i < f.n; i++) {
      const x = f.x + i * f.tread,
        next = i + 1 === f.n && !j ? mainFlight[1].x : x + f.tread
      const y = f.y + (i + 1) * f.dy
      box((x + next) * 0.5, 0, 0, next - x, y, 5.899, marble)
      box(x - 0.007, y - 0.029, 0, 0.017, 0.029, 5.895, milk)
    }
  }
  for (const s of both) {
    group(-7.237, 0, s * 3.29, s < 0 ? 0 : 180, () => {
      box(0, 0, 0, 4.32, 5.67, 0.829, marble)
      group(0.497 * s, 0.806, 0.4145, 0, () => display(true))
      scales(4.28, 5.173, 0.4145)
    })
    // Shoulder below the narrowing top flight.
    box(-6.277, 0, s * 2.841, 2.268, 1.564, 0.664, marble)
    box(-6.277, 1.554, s * 2.841, 2.299, 0.069, 0.701, muted)
  }
  frontGlass()
}
function side() {
  // A four-tread run and the landing nose, then the raised doorway.
  for (let i = 0; i < 5; i++) {
    const z = sideToe - i * sideRun,
      h = ((i + 1) * porch) / 5
    box(0, 0, z - sideRun / 2, 7.142 - 0.185 * i, h, sideRun, marble)
    box(0, h - 0.028, z + 0.011, 7.133 - 0.185 * i, 0.028, 0.026, milk)
  }
  box(0, 0, -1.682, 6.65, porch, 2.16, marble)
  for (let i = 0; i < 2; i++)
    box(0, porch, -1.922 - i * 0.251, 3.32 - i * 0.41, 0.165 * (i + 1), 1.09 - i * 0.5, marble)
  box(0, 0, -2.745, 3.666, 5.631, 0.56, stucco)
  backedPane(0, 1.16, -2.425, 2.12, 2.05, 0.041, 0x322e2b)
  for (const s of both) {
    box(s * 1.094, 1.16, -2.413, 0.084, 2.158, 0.127, grille)
    box(s * 0.551, 1.264, -2.398, 0.877, 1.816, 0.04, 0x55473e)
    box(s * 0.113, 2.016, -2.355, 0.029, 0.317, 0.051, brass)
    box(s * 1.116, 3.257, -2.325, 0.506, 0.506, 0.088, stucco, 0, 0, Math.PI * 0.25)
    // Each showcase faces the middle of the recess.
    group(s * 2.244, 0, -1.474, s * 37, () => {
      box(0, 0, -0.211, 2.946, 4.076, 0.422, stucco)
      display()
    })
    box(s * 3.337, 0.802, -0.253, 0.459, 3.28, 0.53, marble)
  }
  box(0, 3.194, -2.423, 2.183, 0.111, 0.124, grille)
  relief(
    'lafayette-recess',
    () =>
      plan([
        [-4.18, 0],
        [4.18, 0],
        [4.18, -0.51],
        [1.41, -3.28],
        [-1.41, -3.28],
        [-4.18, -0.51],
      ]),
    0,
    4.041,
    0,
    1,
    1.642,
    1,
    marble,
  )
  scales(7.621, 5.194, 0.002)
  title('main', 4.123, 0.003)
}
function returns() {
  for (const s of both)
    group(0, 0, s * 10, s < 0 ? 180 : 0, () => {
      // The three lights and lozenge were picked independently on
      // A45572S and A45532S. Parapet meets the first floor, no railing.
      box(s * 0.488, 0, -0.797, 7.319, 4.912, 1.594, stucco)
      box(-s * 2.76, 4.912, -0.797, 0.823, 0.724, 1.594, stucco)
      box(s * 3.249, 4.912, -0.797, 1.796, 0.724, 1.594, stucco)
      const lights =
        s < 0
          ? [
              [0, 1.738],
              [-1.27, 0.456],
              [1.27, 0.456],
            ]
          : [[0.3, 2]]
      for (const [x, w] of lights) {
        backedPane(s * x, 1.507, 0.017, w, 2.379, 0.043, glass)
        for (let i = 0; i < 11; i++) {
          const u = s * x + w * ((i + 0.5) / 11 - 0.5)
          box(u, 1.534, 0.045, w / 11 - 0.003, 2.327, 0.015, i % 2 ? 0xacaaa0 : 0xb8b6ae)
        }
        for (const j of both) box(s * x + j * (w / 2 - 0.017), 1.507, 0.049, 0.034, 2.381, 0.055, grille)
      }
      if (s < 0)
        group(s * 3, 0, 0.005, 0, () => {
          backedPane(0, 1.48, 0.016, 0.902, 2.411, 0.041, 0x384457)
          for (const j of both) {
            beam(0, 3.867, 0.053, 0.382 * j, 2.697, 0.053, 0.03, 0.056, 0x777d92)
            beam(0, 1.503, 0.053, 0.382 * j, 2.697, 0.053, 0.03, 0.056, 0x777d92)
          }
        })
      box(0, 4.826, 0.013, 4.723, 0.087, 0.061, muted)
      box(0, 4.911, -0.221, 4.712, 0.198, 0.431, hedge)
      for (let j = -11; j <= 11; j++) {
        const x = 0.197 * j
        box(x, 4.933, 0.002, 0.234, 0.251, 0.116, j % 2 ? 0x4e592e : 0x313b25, 0, 0.185 * j, 0.36 * j)
        if (j % 3) drum(x, 5.067, 0.03, 0.066, 0.076, j % 2 ? 0xc89591 : 0xece2be, 6)
      }
    })
  for (const s of both) {
    group(7.075, 0, s * 7.075, -90 + s * 45, () => {
      box(0, 0, -0.808, 8.275, 5.629, 1.616, stucco)
      title('end', 5.218, 0.006)
      if (s === 1) screen(2.958, 1.48, 2.393)
      else {
        backedPane(0, 1.063, 0.022, 1.374, 2.315, 0.053, 0x9d998c)
        for (const j of both) box(j * 0.687, 1.059, 0.054, 0.035, 2.318, 0.04, grille)
      }
    })
  }
  group(10, 0, 0, -90, () => {
    box(0, 0, -0.821, 8.301, 5.613, 1.642, stucco)
    for (const s of both) {
      backedPane(s * 3.149, 0.786, 0.039, 1.052, 2.17, 0.086, grille)
      for (const j of [1, 2])
        group(s * (j - 0.5) * 1.063, 0, 0.236, (j === 1 ? -1 : 1) * s * 22, () => {
          backedPane(0, 1.123, -0.013, 1.161, 2.82, 0.088, glass)
          for (const side of both) box(side * 0.563, 1.105, 0.026, 0.044, 2.857, 0.08, brass)
        })
    }
    box(0, 3.929, 0.144, 4.457, 0.439, 1.019, marble)
    for (let i = -8; i <= 8; i++)
      box(i * 0.235, 4.346, 0.312, 0.242, 0.209, 0.436, i % 2 ? hedge : 0x626f3c, 4 * i, 0, 0.618 * i)
    box(0, 0.782, 0.12, 4.341, 0.339, 0.862, baseStone)
  })
}
const baseStone = 0xc8c0ac

function screen(w: number, y: number, h: number) {
  backedPane(0, y, 0.012, w, h, 0.033, glass)
  for (const s of both) {
    box(s * w * 0.475, y, 0.056, 0.085, h, 0.094, grille)
    for (let i = 0; i < 7; i++)
      box(s * w * (0.199 + i * 0.033), y, 0.044, w * 0.037, h, 0.022, i % 2 ? 0xaaa091 : 0x81796f)
    box(s * w * 0.177, y, 0.065, 0.037, h, 0.047, baseStone)
  }
  box(0, y + h * 0.68, 0.056, w, 0.03, 0.035, muted)
}
function pergola(w: number) {
  screen(w, 5.307, 2.006)
  for (const s of both) {
    box(s * w * 0.48, 7.326, 0.464, 0.086, 0.196, 0.912, brass)
    beam(s * w * 0.48, 6.968, 0.06, s * w * 0.48, 7.339, 0.831, 0.062, 0.069, brass)
  }
  for (let i = -6; i <= 6; i++) box(((w + 0.589) * i) / 12, 7.537, 0.582, 0.086, 0.119, 1.275, milk)
  box(0, 7.448, 0.959, w + 0.686, 0.138, 0.103, brass)
  box(0, 7.5, 1.201, w + 0.846, 0.148, 0.118, milk)
  box(0, 5.136, 0.323, w + 0.266, 0.283, 0.662, 0x596239)
  for (const s of both) {
    for (let j = 0; j < 9; j++) {
      const y = 5.456 + j * 0.222
      box(
        s * (w * 0.451 + 0.051 * Math.sin(j * 2.2)),
        y,
        0.155,
        0.21,
        0.33,
        0.196,
        j % 3 ? hedge : 0x4c5730,
        0,
        s * 0.26,
        0.53 * j,
      )
      if (j % 2) drum(s * w * 0.465, y + 0.127, 0.224, 0.083, 0.124, j % 3 ? 0xaf795a : 0xd5a991, 6)
    }
  }
  for (let i = -11; i <= 11; i++) {
    const x = (w * i) / 23,
      y = 5.341 + 0.07 * Math.sin(i * 1.6)
    box(x, y, 0.468, w / 17, 0.243, 0.42, i % 2 ? hedge : 0x4b562b, -i * 9, 0, 0.355 * i)
    if (i % 3) drum(x, y + 0.116, 0.413, 0.072, 0.091, i % 4 ? 0xf1d4b0 : 0xb37f76, 6)
  }
}
// Dufrène parasols on the front terraces, clearest in plate 193.
// The lower edge recurs by lobes. Its colours and count are estimates.
function panel() {
  const vertices: number[] = [],
    indices: number[] = []
  const profile = [
    [0.018, 0.423],
    [0.214, 0.379],
    [0.496, 0.258],
    [0.742, 0.119],
    [0.851, 0],
    [0.849, -0.096],
  ]
  for (const side of [1, -1]) {
    for (let j = 0; j < 5; j++) {
      const u = j / 4,
        a = (u * Math.PI) / 5
      for (const [i, [r, y]] of profile.entries()) {
        const s = r * (1 + 0.006 * side),
          k = vertices.length / 3
        const drop = i === 5 ? 0.054 * Math.sin(u * Math.PI) : 0.022 * Math.sin(u * Math.PI) * (r - 0.09)
        vertices.push(s * Math.sin(a), y - drop + 0.004 * side, s * Math.cos(a))
        if (j && i) {
          const h = k - profile.length
          if (side === -1) indices.push(h - 1, k - 1, h, h, k - 1, k)
          else indices.push(h - 1, h, k - 1, h, k, k - 1)
        }
      }
    }
  }
  const g = new BufferGeometry()
  g.setIndex(indices)
  g.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  g.computeVertexNormals()
  return g
}
function parasol(x: number, z: number, scale: number, colour: number) {
  const y = 5.656 + scale * 1.15
  drum(x, 5.642, z, 0.023, y - 5.642 + 0.494, brass, 8)
  drum(x, y + 0.411 * scale, z, 0.046, 0.128, brass, 8)
  for (let i = 0; i < 10; i++) {
    relief('lafayette-silk', panel, x, y, z, scale, scale, scale, i % 2 ? colour : 0xe3ceaa, i * 36)
    const a = (i * Math.PI) / 5
    beam(
      x,
      y + 0.421 * scale,
      z,
      x + Math.sin(a) * 0.852 * scale,
      y,
      z + Math.cos(a) * 0.852 * scale,
      0.016,
      0.016,
      0xc6a870,
    )
  }
}

function upper() {
  // The central room steps back behind the high light. The northern
  // and southern tea rooms carry a separate, much lower terrace.
  relief(
    'lafayette-stage',
    () =>
      plan([
        [-5.162, -2.594],
        [-5.162, 2.594],
        [-3.054, 4.355],
        [4.1, 4.25],
        [6.233, 2.25],
        [6.233, -2.25],
        [4.1, -4.25],
        [-3.054, -4.355],
      ]),
    0,
    0,
    0,
    1,
    10.519,
    1,
    stucco,
  )
  box(-0.839, 10.426, 0, 8.17, 2.126, 5.219, stucco)
  box(-0.839, 12.545, 0, 7.973, 0.199, 5.045, hedge)
  box(-1.572, 0, 0, 2.18, 10.562, 10.687, stucco)
  box(1.544, 0, 0, 6.087, 10.517, 10.263, stucco)
  box(0.774, 10.514, 0, 7.277, 0.207, 10.191, hedge)
  for (const s of both) {
    // The rounded transition of the staircase lobby has four vertical lights.
    const x = -2.432,
      z = s * 3.081
    drum(x, 4.965, z, 2.327, 5.613, stucco, 32)
    drum(x, 10.578, z, 2.253, 0.186, hedge, 32)
    for (let i = 0; i < 4; i++) {
      const a = (i + 0.82) * 0.274
      group(
        x - 2.318 * Math.cos(a),
        0,
        z + s * 2.318 * Math.sin(a),
        90 - (s * a * 180) / Math.PI,
        () => {
          backedPane(0, 5.54, 0.027, 0.391, 1.738 + 0.263 * i, 0.069, 0x37373d)
          for (let n = 0; n < 8; n++)
            box(0, 5.674 + n * (0.216 + i * 0.019), 0.059, 0.36, 0.033, 0.019, 0x857a66, 0, 0, 0.337 * s)
        },
      )
    }
    group(0.335, 0, s * 9.237, s < 0 ? 180 : 0, () => {
      box(0, 0, -2.402, 5.61, 8.5, 4.804, stucco)
      box(0, 8.499, -2.402, 5.32, 0.263, 4.519, hedge)
      for (const j of both) drum(j * 2.584, 8.463, -0.193, 0.127, 0.588, hedge, 8)
      pergola(4.082)
      group(2.806 * s, 0, -2.298, -90 * s, () => pergola(3.521))
    })
  }
  group(9.134, 0, 0, -90, () => {
    box(0, 0, -2.063, 5.6, 8.21, 4.125, stucco)
    box(0, 8.21, -2.063, 5.381, 0.23, 3.908, hedge)
    pergola(3.856)
  })
}
function pilaster(x: number, z: number, bearing: number, soilX: number, soilZ: number) {
  group(x, 0, z, bearing, () => {
    drum(0, 0, 0, 0.579, 6.352, marble, 24)
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI) / 12
      drum(0.535 * Math.sin(a), 0.306, 0.535 * Math.cos(a), 0.085, 6.033, milk, 8)
    }
    drum(0, 6.344, 0, 0.62, 0.058, muted, 24)
    for (let j = 0; j < 2; j++) {
      drum(0, 6.399 + j * 0.296, 0, 0.582, 0.294, 0xb59b68, 20)
      for (let i = 0; i < 16; i++) {
        const a = ((i + j * 0.5) * Math.PI) / 8
        box(
          0.556 * Math.sin(a),
          6.417 + j * 0.296,
          0.556 * Math.cos(a),
          0.193,
          0.275,
          0.093,
          0xd8c190,
          (-a * 180) / Math.PI,
        )
      }
    }
    crest()
  })
  drum(soilX, 0, soilZ, 0.502, 0.667, marble, 8)
  drum(soilX, 0.608, soilZ, 0.522, 0.067, milk, 8)
  drum(soilX, 0.647, soilZ, 0.429, 0.036, 0x47392f, 8)
}
function crest() {
  relief('lafayette-crest', seated, 0, 6.974, 0, 1, 1, 1, 0xdec690)
}
export function maitrise() {
  centre()
  returns()
  upper()
  for (const s of both) {
    group(-sideCentre, 0, s * sideCentre, s < 0 ? 135 : 45, () => {
      side()
      if (s === 1) {
        parasol(-2.271, -1.12, 0.961, 0x958c80)
        parasol(-0.511, -1.106, 1.03, 0xaf8066)
        parasol(1.266, -1.11, 0.936, 0x817973)
        parasol(2.46, -2.414, 0.844, 0xa59d87)
      } else parasol(1.925, -1.378, 0.888, 0x928879)
    })
    pilaster(-9.3, s * 3.5, 90 - s * 16, -9.635, s * 3.685)
    pilaster(-3.28, s * 9.3, 90 - s * 65, -3.565, s * 9.57)
  }
}
