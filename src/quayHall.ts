import * as T from 'three'
import { both, group, box, beam } from './kit.ts'

// Éditions Albert Lévy, plot 55. The sign and balcony face the river in
// A45420S. The side elevation and undercroft are visible in A73764X.
// Retain the plan width. Depth, structure and colours remain estimates.
const centre = -57.83,
  width = 11.75,
  setback = 4.18
const frame = 0x78614a,
  shadow = 0x403531,
  infill = 0xcebea4,
  glass = 0x394146

// A45420S x=150…536, y=535…619. Condensed block capitals, without
// accents on the photographic lettering. Units are twentieths of cap height.
const glyphs: Record<string, string> = {
  E: '0,0 11,0 11,4 5,4 5,8 10,8 10,12 5,12 5,16 11,16 11,20 0,20',
  D: '0,0 7,0 11,2 13,6 13,14 11,18 7,20 0,20;5,4 5,16 7,16 8,14 8,6 7,4',
  I: '0,0 5,0 5,20 0,20',
  T: '4,0 9,0 9,16 13,16 13,20 0,20 0,16 4,16',
  O: '0,6 2,2 5,0 9,0 12,2 14,6 14,14 12,18 9,20 5,20 2,18 0,14;5,6 5,14 6,16 8,16 9,14 9,6 8,4 6,4',
  N: '0,0 4,0 4,10 9,0 13,0 13,20 9,20 9,10 4,20 0,20',
  S: '0,2 4,0 9,0 12,3 12,8 5,14 5,15 6,16 11,15 12,19 9,20 4,20 0,17 0,12 7,6 7,5 6,4 1,5',
  A: '0,0 5,0 6,4 10,4 11,0 16,0 11,20 5,20;6,8 8,16 10,8',
  L: '0,0 11,0 11,4 5,4 5,20 0,20',
  B: '0,0 9,0 13,3 13,8 11,11 13,13 13,17 10,20 0,20;5,4 5,8 8,8 8,4;5,12 5,16 8,16 8,12',
  R: '0,0 5,0 5,7 9,0 14,0 10,8 13,11 13,17 10,20 0,20;5,12 5,16 8,16 8,12',
  V: '5,0 11,0 16,20 11,20 8,8 5,20 0,20',
  Y: '5,0 10,0 10,8 15,20 10,20 7.5,14 5,20 0,20 5,8',
}
function heading(scene: T.Scene) {
  const shapes: T.Shape[] = []
  let x = 0
  for (const ch of 'EDITIONS ALBERT LEVY') {
    if (ch === ' ') {
      x += 5
      continue
    }
    const [contour, ...holes] = glyphs[ch].split(';').map((path) =>
      path.split(' ').map((pair) => {
        const [u, v] = pair.split(',').map(Number)
        return new T.Vector2(u + x, v)
      }),
    )
    const shape = new T.Shape(contour)
    for (const hole of holes) shape.holes.push(new T.Path(hole))
    shapes.push(shape)
    x = Math.max(...contour.map((p) => p.x)) + 1.6
  }
  const g = new T.ExtrudeGeometry(shapes, {
    depth: 1.2,
    bevelSegments: 1,
    bevelSize: 0.12,
    bevelThickness: 0.14,
  })
  g.center().scale(10.15 / x, 0.034, 0.042)
  const mesh = new T.Mesh(g, new T.MeshStandardMaterial({ color: 0xeee5d2, roughness: 0.65 }))
  mesh.rotation.y = Math.PI
  mesh.position.set(centre, 4.95, 65.032 + setback)
  mesh.castShadow = mesh.receiveShadow = true
  scene.add(mesh)
}

export function quayHall(scene: T.Scene) {
  heading(scene)
  group(centre, 0, setback, 0, () => {
    // The open trestles carry the balcony over the lower quay.
    for (const side of both) {
      const x = side * 5.61
      // A73764X, the rear diagonals cross near (2359,1020), with a
      // lower girder at y1043. Use shared posts and allow the upper ends
      // to disappear into the fascia. The obscured frame is inferred.
      const trestles = [65.5, 68.8, 73.56]
      for (const z of [62, ...trestles]) {
        box(x, -7.12, z, 0.33, 6.97, 0.36, frame)
        box(x, -0.85, z, 0.45, 0.65, 0.48, shadow)
      }
      for (let i = 1; i < trestles.length; i++)
        for (const turn of both) {
          const a = trestles[i - 1],
            b = trestles[i]
          beam(
            x + turn * 0.1,
            -1.94,
            turn < 0 ? b : a,
            x + turn * 0.1,
            -0.13,
            turn < 0 ? a : b,
            0.19,
            0.24,
            shadow,
          )
        }
      box(x, -1.91, 69.53, 0.31, 0.23, 8.26, frame)
      box(x, -0.38, 68.8, 0.42, 0.17, 14.7, shadow)
    }
    for (const x of [-2.0, 2.0]) box(x, -7.12, 62, 0.31, 6.93, 0.31, frame)
    box(0, -0.29, 68.89, width, 0.31, 15.78, frame)
    box(0, 0.02, 70.29, width - 0.22, 5.97, 10.19, infill)

    // A73764X: the low boarding partly hides the feet of the X braces.
    const fence = -6.35
    for (let i = 0; i < 40; i++)
      box(fence, -7.08, 66.14 + i * 0.248, 0.062, 3.16, 0.244, i % 3 === 1 ? 0x9a8a75 : 0x8f806f)
    for (const z of [66, 69.35, 72.69, 76]) box(fence - 0.053, -7.12, z, 0.115, 3.44, 0.128, frame)
    box(fence, -3.96, 71, 0.144, 0.091, 10.05, frame)

    // Dark upper lights, narrow vertical joins and projecting eaves.
    for (const side of both) {
      const x = side * 5.79
      box(x, 4.22, 70.26, 0.09, 1.29, 10.2, glass)
      for (let i = 0; i <= 9; i++) {
        const z = 65.18 + i * 1.13
        box(x + side * 0.055, 4.19, z, 0.1, 1.36, 0.074, frame)
        box(x, 0.02, z, 0.055, 4.23, 0.041, 0xa99478)
      }
      for (const h of [4.23, 4.85, 5.51]) box(x + side * 0.046, h, 70.26, 0.096, 0.061, 10.22, frame)
      box(x, 0.02, 65.19, 0.25, 6.04, 0.23, frame)
      box(x, 0.02, 75.37, 0.25, 6.04, 0.21, frame)
    }
    box(0, 5.86, 70.27, width + 0.34, 0.25, 10.74, frame)
    box(0, 6.11, 70.27, width + 0.56, 0.15, 10.96, 0xab8755)
    box(0, 6.26, 70.27, width + 0.72, 0.19, 11.11, frame)
    for (const x of [-4.48, 0, 4.48]) {
      const w = x === 0 ? 2.93 : 1.53
      const h = x === 0 ? 3.91 : 2.88
      box(x, 0.02, 65.165, w, h, 0.12, shadow)
      box(x, 0.12, 65.109, w - 0.24, h - 0.19, 0.041, glass)
      if (!x) for (let i = -2; i <= 2; i++) box(i * 0.44, 0.13, 65.079, 0.04, h - 0.24, 0.04, frame)
    }
    box(0, 4.11, 65.15, width - 0.37, 1.56, 0.18, glass)
    for (let i = -8; i <= 8; i++) box(i * 0.64, 4.11, 65.05, 0.034, 1.56, 0.044, shadow)
    for (let i = -20; i <= 20; i++) box(i * 0.27, 5.66, 65.05, 0.105, 0.115, 0.12, frame)

    // Guardrail over the Seine and short returns to the wall.
    function rail(span: number) {
      box(0, 0.02, 0, span, 0.22, 0.19, frame)
      box(0, 1.11, 0, span, 0.092, 0.145, 0xba9864)
      const count = Math.round(span / 0.226)
      for (let j = 0; j <= count; j++)
        box(span * (j / count - 0.5), 0.22, 0, 0.056, 0.9, 0.078, 0xa58756)
    }
    group(0, 0, 61.1, 0, () => rail(width - 0.22))
    for (const side of both) group((side * (width - 0.22)) / 2, 0, 63.15, 90, () => rail(4.1))
  })
}
