import { BufferGeometry, ExtrudeGeometry, Float32BufferAttribute, Path, Shape } from 'three'
import { box, oval, drum, group, beam, both, relief, finish } from './kit.ts'

import { italySteps } from './model.ts'

// The two ends of the roof ridge are distinct in the May return.
// Model the four slopes as one closed solid with crisp hip normals.
const half = 6.57,
  depth = 8.665,
  rise = 2.7
function roof() {
  const a = half,
    b = depth,
    v = b - a
  const points = [
    [-a, 0, b],
    [a, 0, b],
    [a, 0, -b],
    [-a, 0, -b],
    [0, rise, v],
    [0, rise, -v],
  ]
  const g = new BufferGeometry()
  const order = [0, 1, 4, 1, 2, 5, 1, 5, 4, 2, 3, 5, 3, 0, 4, 3, 4, 5, 0, 2, 1, 0, 3, 2]
  g.setAttribute(
    'position',
    new Float32BufferAttribute(
      order.flatMap((i) => points[i]),
      3,
    ),
  )
  g.computeVertexNormals()
  g.name = 'Italie · hip'
  return g
}

// A45525 and A47918S show deep shadows around the heads and jambs
// of two blind arches. Leave the original wall behind the opening.
function niche() {
  const p = new Shape()
  p.moveTo(-1.59, 0)
  p.lineTo(-1.59, 6.04)
  p.lineTo(1.59, 6.04)
  p.lineTo(1.59, 0)
  p.closePath()
  const hole = new Path()
  hole.moveTo(-0.66, 1.52)
  hole.lineTo(0.66, 1.52)
  hole.lineTo(0.66, 3.4)
  hole.absarc(0, 3.4, 0.66, 0, Math.PI, false)
  hole.closePath()
  p.holes.push(hole)
  return new ExtrudeGeometry(p, { depth: 0.22, curveSegments: 7, bevelEnabled: false })
}

// The tall eastern end of plot 83. Dimensions from Rol 751 and
// A73765X. The long western wing remains a provisional mass.
// A45525 and A47136S show coursed travertine and pale brick, not render.
export const italy = () => finish('stone', facade)

function facade() {
  const plaster = 0xe9dfcf,
    block = 0xcfc1ad,
    roofTone = 0x938677,
    sill = 0xd9cdbd
  group(15.98, 0, 4.74, 0, () => {
    box(0, 0, 0, 12.28, 18.48, 16.34, plaster)
    box(0, 1.36, 0, 12.34, 0.53, 16.4, block)
    box(0, 1.88, 0, 12.44, 0.145, 16.5, sill)
    box(0, 2.62, 0, 12.45, 0.19, 16.48, sill)
    box(0, 3.63, 0, 12.38, 0.16, 16.43, sill)
    box(0, 0.01, 0, 12.5, 1.12, 16.51, block)
    box(0, 1.12, 0, 12.44, 0.23, 16.43, sill)
    box(0, 15.98, 0, 12.54, 0.24, 16.61, sill)
    box(0, 16.24, 0, 12.32, 1.56, 16.39, block)
    box(0, 17.79, 0, 12.4, 0.15, 16.45, sill)
    box(0, 18.42, 0, 12.74, 0.29, 16.89, sill)
    box(0, 18.71, 0, 13.01, 0.19, 17.12, plaster)
    relief('italy-hip', roof, 0, 18.9, 0, 1, 1, 1, roofTone)
    // 18–20 px cadence over a 640 px run in 751. The longer
    // slopes have the same approximate course pitch as the end.
    for (const sign of both) {
      for (let j = -16; j <= 16; j++) {
        const x = (j * half) / 16.5,
          run = half - Math.abs(x)
        beam(
          x,
          18.896,
          sign * depth,
          x,
          18.896 + rise * (run / half),
          sign * (depth - run),
          0.098,
          0.091,
          0xa29585,
        )
      }
      for (let j = -21; j <= 21; j++) {
        const z = (j * depth) / 21.5,
          run = Math.min(half, depth - Math.abs(z))
        beam(
          sign * half,
          18.896,
          z,
          sign * (half - run),
          18.896 + rise * (run / half),
          z,
          0.098,
          0.091,
          0xa29585,
        )
      }
    }
    for (const s of both) {
      beam(s * half, 18.91, depth, 0, 18.91 + rise, depth - half, 0.16, 0.15, sill)
      beam(s * half, 18.91, -depth, 0, 18.91 + rise, half - depth, 0.16, 0.15, sill)
    }
    beam(0, 18.93 + rise, depth - half, 0, 18.93 + rise, -depth + half, 0.151, 0.148, sill)
    // River face. The pale returns interrupt a deeper inset. Preserve
    // the narrower dark opening high in the wall facing the Grand Palais.
    box(0, 12.94, 8.16, 12.39, 2.81, 0.46, block)
    box(0, 12.84, 8.26, 12.65, 0.29, 0.63, sill)
    box(0, 15.58, 8.22, 12.65, 0.26, 0.62, plaster)
    box(0, 15.84, 8.35, 12.53, 0.18, 0.5, roofTone)
    box(0, 15.43, 8.39, 12.27, 0.125, 0.12, sill)
    box(0, 15.73, 8.49, 12.68, 0.077, 0.2, plaster)
    box(0, 18.01, 0, 12.49, 0.087, 16.53, sill)
    for (const x of [-5.93, 0, 5.93]) box(x, 17.94, 8.25, 0.257, 0.33, 0.131, block)
    for (const s of both) {
      box(5.49 * s, 13.12, 8.35, 1.41, 2.5, 0.18, plaster)
      for (let j = 0; j < 2; j++) box(4.77 * s, 13.47 + j * 0.91, 8.355, 0.52, 0.43, 0.153, plaster)
    }
    for (let j = -17; j <= 17; j++) {
      box(j * 0.354, 12.6, 8.33, 0.125, 0.242, 0.31, sill)
      box(j * 0.354, 15.91, 8.5, 0.104, 0.144, 0.22, 0xb4a592)
    }
    // Only the dark rectangle is certain. A shallow return leaves the
    // dark field visible along the face as well as across it.
    group(-6.16, 16.24, 0, 90, () => {
      box(-2.6, 0.01, 0.06, 11.15, 1.54, 0.17, block)
      box(6.205, 0.01, 0.06, 4.01, 1.54, 0.17, block)
      box(3.5875, 0.01, 0.06, 1.225, 0.2, 0.17, block)
      box(3.5875, 1.29, 0.06, 1.225, 0.26, 0.17, block)
      box(3.5875, 0.19, 0.016, 1.26, 1.12, 0.052, 0x443e39)
    })
    // A45525 faces the avenue. A45523S and A47918S confirm the
    // paired columns, base courses and shallow recessed door.
    group(6.14, 0, 0, -90, () => {
      const stone = 0xeee3d5
      for (const sign of both) {
        box(sign * 7.03, 2.79, 0.19, 2.22, 13.28, 0.62, plaster)
        box(sign * 6.78, 2.62, 0.2, 2.84, 0.18, 0.74, stone)
        box(sign * 6.78, 3.66, 0.2, 2.84, 0.139, 0.69, sill)
        oval(sign * 6.76, 4.55, 0.495, 1.5, 1.5, 0.112, stone)
        relief('italy-niche', niche, sign * 4.32, 7.42, -0.062, 1, 1, 1, 0xd5c8b5)
        box(sign * 4.0, 13.33, 0.199, 3.94, 0.25, 0.68, stone)
        box(sign * 4.0, 7.3, 0.179, 3.94, 0.222, 0.733, sill)
        box(sign * 4.0, 2.79, 0.084, 3.84, 4.53, 0.282, sill)
        box(sign * 4.4, 6.99, 0.22, 3, 0.14, 0.175, stone)
        box(sign * 5.76, 2.8, 0.22, 0.325, 4.51, 0.275, stone)
        box(sign * 4.68, 0.02, 0.14, 6.82, 2.63, 0.52, block)
        box(sign * 4.75, 1.75, 0.191, 6.6, 0.158, 0.566, stone)
        box(sign * 4.75, 2.61, 0.184, 6.6, 0.16, 0.635, stone)
        const x = sign * 2.46
        box(x, 0, 0.49, 1.42, 3.67, 1.16, sill)
        box(x, 0.87, 0.55, 1.57, 0.137, 1.21, stone)
        box(x, 1.73, 0.55, 1.53, 0.15, 1.18, stone)
        box(x, 2.59, 0.55, 1.53, 0.18, 1.18, stone)
        box(x, 3.64, 0.51, 1.58, 0.19, 1.22, stone)
        drum(x, 3.83, 0.54, 0.595, 0.38, stone, 12)
        drum(x, 4.21, 0.54, 0.504, 8.4, plaster, 12)
        drum(x, 12.55, 0.54, 0.567, 0.177, stone)
        drum(x, 12.72, 0.54, 0.61, 0.58, sill)
        drum(x, 13.29, 0.54, 0.734, 0.16, stone)
        box(x, 13.45, 0.49, 1.54, 0.29, 1.23, stone)
        box(x, 13.74, 0.45, 1.46, 2.04, 1.14, plaster)
        box(sign * 1.29, 0.74, 0.242, 0.37, 4.98, 0.586, stone)
        box(sign * 1.112, 0.81, 0.263, 0.077, 4.52, 0.25, block)
        const u = sign * 0.53
        box(u, 0.81, 0.08, 1.052, 3.7, 0.185, 0x725034)
        for (let j = 0; j < 4; j++) {
          const y = 0.849 + j * 0.922
          box(u, y, 0.19, 0.907, 0.832, 0.064, 0x926b46)
          box(u, y + 0.098, 0.228, 0.71, 0.64, 0.049, 0x6a4c32)
          oval(u, y + 0.322, 0.25, 0.203, 0.203, 0.142, 0xbd9863)
        }
        box(sign * 1.15, 7.6, 0.16, 0.89, 3.24, 0.405, block)
        box(sign * 1.15, 10.82, 0.22, 0.89, 2.58, 0.58, sill)
        box(sign * 1.15, 7.6, 0.27, 0.95, 0.26, 0.62, stone)
      }
      box(0, 4.51, 0.125, 2.16, 0.8, 0.35, 0x776f5d)
      for (const x of [-0.7, 0, 0.7]) oval(x, 4.72, 0.297, 0.387, 0.387, 0.085, 0x514d45)
      box(0, 4.51, 0.2, 2.21, 0.066, 0.344, sill)
      box(0, 5.31, 0.266, 2.962, 0.23, 0.66, sill)
      box(0, 5.54, 0.22, 2.62, 0.17, 0.58, stone)
      box(0, 5.71, 0.07, 3.69, 1.69, 0.205, plaster)
      box(0, 7.58, 0.19, 1.31, 6.07, 0.54, plaster)
      box(0, 7.33, 0.27, 3.7, 0.27, 0.69, stone)
      box(0, 13.4, 0.15, 11.92, 2.57, 0.358, plaster)
      box(0, 15.78, 0.54, 7.43, 0.66, 1.59, sill)
      box(0, 16.44, 0.56, 7.66, 0.21, 1.79, stone)
      for (let j = -5; j <= 5; j++) box(j * 0.64, 15.59, 1.078, 0.27, 0.235, 0.51, plaster)
      const { count, rise, tread, front, foot, half } = italySteps
      for (let i = 0; i < count; i++) {
        const depth = foot - front - i * tread
        box(0, rise * i, depth / 2 - 0.02, half * 2, rise, depth + 0.04, stone)
      }
    })
  })
}
