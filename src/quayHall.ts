import * as T from 'three'
import { both, group, box as part, beam, finish } from './kit.ts'

// Éditions Albert Lévy, plot 55. The sign and balcony face the river in
// A45420S. The side elevation and undercroft are visible in A73764X.
// Retain the plan width. Depth and structure remain estimates.
// Colours are A45420S beside the white hull of the second boat. Its bare
// posts have gone grey, the front is a cool grey board in shade, and only
// the new wood of the rail and the cornice is still warm.
const centre = -57.83,
  width = 11.75,
  setback = 4.18
const frame = 0x878278,
  shadow = 0x413c38,
  infill = 0xe9dfc9,
  board = 0xb1aca3,
  fresh = 0xb9a583,
  glass = 0x3c4246
// All the framing is timber. Left to its colour, grey wood would be laid out
// in courses like stone.
function box(...[x, y, z, w, h, d, color]: Parameters<typeof part>) {
  if (color === infill || color === glass) part(x, y, z, w, h, d, color)
  else finish('timber', () => part(x, y, z, w, h, d, color))
}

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
  const mesh = new T.Mesh(g, new T.MeshStandardMaterial({ color: 0xdcd8d0, roughness: 0.65 }))
  mesh.rotation.y = Math.PI
  mesh.position.set(centre, 4.95, 65.032 + setback)
  mesh.castShadow = mesh.receiveShadow = true
  scene.add(mesh)
}

// A73764X, x2190–2472, y825–861. The dark band shows two depths of
// framing. Leave a real sightline through the side panels. The rear
// elevation is unresolved and remains closed.
function clerestory(scene: T.Scene) {
  const panes = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshStandardMaterial({
      color: 0x252c33,
      roughness: 0.15,
      metalness: 0.025,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    }),
    2,
  )
  panes.userData.customFinish = true
  panes.name = 'Hall clerestory'
  panes.receiveShadow = true
  both.forEach((side, i) =>
    panes.setMatrixAt(
      i,
      new T.Matrix4()
        .makeScale(0.018, 1.29, 10.2)
        .setPosition(centre + side * 5.77, 4.865, 70.26 + setback),
    ),
  )
  scene.add(panes)
}

export function quayHall(scene: T.Scene) {
  heading(scene)
  clerestory(scene)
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
            x + turn * 0.078,
            -1.79,
            turn < 0 ? b : a,
            x + turn * 0.078,
            -0.13,
            turn < 0 ? a : b,
            0.15,
            0.24,
            shadow,
          )
        }
      box(x, -1.91, 69.53, 0.31, 0.23, 8.26, frame)
      box(x, -0.38, 68.8, 0.42, 0.17, 14.7, shadow)
    }
    for (const x of [-2.0, 2.0]) box(x, -7.12, 62, 0.31, 6.93, 0.31, frame)
    box(0, -0.29, 68.89, width, 0.31, 15.78, frame)
    box(0, 0.02, 70.415, width - 0.53, 4.2, 9.94, infill)
    box(0, 4.22, 65.31, width - 0.22, 1.3, 0.22, infill)
    box(0, 4.22, 75.27, width - 0.22, 1.3, 0.22, infill)
    box(0, 5.51, 70.29, width - 0.22, 0.48, 10.19, infill)

    // A73764X: the low boarding partly hides the feet of the X braces.
    const fence = -6.35
    for (let i = 0; i < 40; i++)
      box(fence, -7.08, 66.14 + i * 0.248, 0.062, 3.16, 0.244, i % 3 === 1 ? 0x898074 : 0x7f776d)
    for (const z of [66, 69.35, 72.69, 76]) box(fence - 0.053, -7.12, z, 0.115, 3.44, 0.128, frame)
    box(fence, -3.96, 71, 0.144, 0.091, 10.05, frame)

    // Recessed infill below the glazing. The horizontal change of tone
    // near y956 in May is clear. Its exact depth and finish are inferred.
    for (const side of both) {
      const x = side * 5.79
      box(side * 5.69, 0.02, 70.26, 0.18, 1.065, 10.2, 0xaca598)
      box(x, 1.06, 70.26, 0.085, 0.056, 10.2, 0x928574)
      for (let i = 0; i <= 9; i++) {
        const z = 65.18 + i * 1.13
        if (i < 9) box(side * 5.68, 1.1, z + 0.565, 0.167, 3.12, 1.122, infill)
        box(x + side * 0.031, 4.19, z, 0.142, 1.36, 0.074, shadow)
        box(x, 1.08, z, 0.074, 3.15, 0.06, 0x887e73)
      }
      // A73764X x2405–2471. The extra dips are clear in the lower
      // lights only. Their continuation down the elevation is inferred.
      for (let i = 0; i < 9; i++)
        box(x + side * 0.005, 4.23, 65.18 + (i + 0.5) * 1.13, 0.074, 0.6, 0.036, shadow)
      for (const h of [4.23, 4.83, 5.51]) box(x + side * 0.043, h, 70.26, 0.165, 0.061, 10.22, shadow)
      box(x, 0.02, 65.19, 0.25, 6.04, 0.23, frame)
      box(x, 0.02, 75.37, 0.25, 6.04, 0.21, frame)
    }

    // Rows of dark gaps under the eaves in both plates. The western
    // rhythm is about 11.8 native pixels, or 0.39 m in the surveyed view.
    box(0, 5.86, 70.27, width + 0.34, 0.25, 10.74, infill)
    box(0, 6.11, 70.27, width - 0.18, 0.15, 10.1, shadow)
    for (const side of both) {
      for (let j = 0; j < 27; j++)
        box(side * 5.94, 6.11, 70.27 + (j - 13) * 0.39, 0.41, 0.15, 0.126, 0x988771)
      for (let j = 0; j < 31; j++)
        box((j - 15) * 0.39, 6.11, 70.27 + side * 5.26, 0.108, 0.15, 0.44, 0x988771)
    }
    box(0, 6.26, 70.27, width + 0.72, 0.19, 11.11, fresh)

    // A45420S. Deep jambs around the central light, a closer pitch of
    // pale verticals in its lower half, two shorter lights by the corners.
    for (const side of both) {
      box(side * 5.494, 0.02, 65.31, 0.445, 4.09, 0.263, board)
      box(side * 2.68, 0.02, 65.31, 2.11, 4.09, 0.263, board)
    }
    for (const x of [-4.48, 0, 4.48]) {
      const w = x === 0 ? 3.25 : 1.54
      const h = x === 0 ? 4.09 : 2.66
      if (x) box(x, h, 65.31, w, 4.11 - h, 0.263, board)
      box(x, 0.02, 65.421, w, h - 0.02, 0.11, glass)
      for (const side of both) box(x + side * (w / 2 - 0.074), 0.02, 65.225, 0.15, h, 0.24, shadow)
      box(x, h - 0.13, 65.225, w, 0.15, 0.24, shadow)
      if (!x) {
        for (let i = -2; i <= 2; i++) box(i * 0.488, 0.02, 65.342, 0.045, 2.21, 0.068, 0xa5a091)
        box(x, 2.2, 65.33, w - 0.23, 0.048, 0.076, frame)
      }
    }
    box(0, 4.11, 65.15, width - 0.37, 1.56, 0.18, glass)
    for (let i = -8; i <= 8; i++) box(i * 0.64, 4.11, 65.05, 0.034, 1.56, 0.044, shadow)
    for (let i = -20; i <= 20; i++) box(i * 0.27, 5.66, 65.05, 0.105, 0.115, 0.12, frame)

    // Guardrail over the Seine and short returns to the wall.
    function rail(span: number) {
      box(0, 0.02, 0, span, 0.22, 0.19, 0xa8987c)
      box(0, 1.11, 0, span, 0.092, 0.145, fresh)
      const count = Math.round(span / 0.226)
      for (let j = 0; j <= count; j++)
        box(
          span * (j / count - 0.5),
          0.22,
          0,
          0.056,
          0.9,
          0.078,
          j % 7 === 3 ? 0x9c8b6e : j % 3 ? 0xb09c78 : 0xbaa684,
        )
    }
    group(0, 0, 61.1, 0, () => rail(width - 0.22))
    for (const side of both) group((side * (width - 0.22)) / 2, 0, 63.15, 90, () => rail(4.1))
  })
}
