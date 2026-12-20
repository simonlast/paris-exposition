import * as T from 'three'
import { mastSite } from './britainGarden.ts'
import { britishFrame, tintedCasting } from './britishMetal.ts'
import { Mold, layer } from './geometry/mold.ts'

// Shared vertices keep neighbouring strips smooth across the fold.
// The three occupied side masts in A45534. A45536 shows the narrow,
// twisting pendant below the white one. The far blue cloth turns almost
// edge on in the front view. See its full breadth in A45525.
function drape(fabric: Mold, at: (u: number, t: number) => T.Vector3, n: number, m: number) {
  for (let j = 0; j <= m; j++) {
    for (let i = 0; i <= n; i++) {
      const k = fabric.vertex(at(i / n, j / m))
      if (i && j) fabric.indices.push(k - n - 2, k - 1, k, k - n - 2, k, k - n - 1)
    }
  }
}

export function britishBanners(scene: T.Scene) {
  const parts = new Map<number, Mold>()
  const rod = layer(parts, 0x765e46)
  function hang(x: number, z: number, top: number, w: number, h: number, angle: number, tint: number) {
    const c = Math.cos(angle),
      s = Math.sin(angle)
    const point = (a: number, b: number, d: number) =>
      new T.Vector3(x + c * a + s * d, top - b, z - s * a + c * d)
    const bar = w * 0.55
    rod.cord([point(-bar, 0, 0.126), point(bar, 0, 0.126)], 0.021, 8)
    for (const u of [-0.39, 0.39]) rod.cord([point(u * w, 0.0, 0.126), point(0, -0.12, 0.028)], 0.009, 5)
    const cloth = layer(parts, tint)
    // Rigid at the crossbar. Folds gather towards the weighted end.
    function at(u: number, t: number, depth = 0) {
      const gather = (1 - Math.exp(-5 * t)) * (1 - 0.15 * t * t * t)
      const wave = Math.sin(t * 6.4 + z)
      const a = w * ((u - 0.5) * (1 - 0.74 * gather) + 0.12 * t * wave)
      const ripple = Math.sin(15 * u + t * 4) + 0.37 * Math.sin(28 * u - 2 * t)
      const d = 0.126 + gather * (0.187 + 0.068 * ripple + 0.084 * t * wave)
      // The lower folds turn outwards around the mast, clearing the coping
      // and the wall below. The top metre still follows the crossbar.
      const twist = T.MathUtils.smoothstep(h * t, 1, 4.1)
      const theta = T.MathUtils.lerp(angle, Math.sign(x) * 1.44, twist)
      return new T.Vector3(
        x + Math.cos(theta) * a + Math.sin(theta) * (d + depth),
        top - h * t - 0.031 * t * ripple,
        z - Math.sin(theta) * a + Math.cos(theta) * (d + depth),
      )
    }
    const m = 36
    drape(cloth, at, 32, m)
    for (const u of [0, 1])
      cloth.cord(
        Array.from({ length: m + 1 }, (_, i) => at(u, i / m)),
        0.006,
        5,
      )
    rod.cord([at(0.5, 1), at(0.5, 1).add(new T.Vector3(0, -0.127, 0))], 0.027, 7)
    // Plate-scale outlines. Follow the folded cloth rather than projecting
    // a flat heraldic image. The fine embroidery is unresolved.
    return (color: number, outline: number[][], radius: number) => {
      layer(parts, color).cord(
        outline.map(([u, d]) => at(u, d / h, 0.012)),
        radius,
        6,
      )
    }
  }
  const white = hang(-7.83, -4.3, 15.44, 1.18, 5.72, 0.11, 0xe8e2d2)
  const red = hang(-7.83, -9.7, 15.65, 1.54, 5.27, 0.96, 0x683526)
  const blue = hang(7.83, -9.7, 15.81, 1.06, 6.65, -1.25, 0x2f3759)
  white(
    0x436344,
    [
      [0.17, 1.02],
      [0.45, 1.1],
      [0.6, 1.09],
      [0.87, 1.01],
    ],
    0.046,
  )
  white(
    0x883b2d,
    [
      [0.25, 0.53],
      [0.18, 0.47],
      [0.32, 0.51],
      [0.29, 0.86],
      [0.69, 0.76],
      [0.87, 0.94],
    ],
    0.057,
  )
  for (let i = 0; i < 4; i++)
    white(
      0x883b2d,
      [
        [0.35 + 0.067 * i, 0.79],
        [0.62 + 0.05 * i, 0.41 + 0.045 * i],
        [0.84, 0.29 + 0.05 * i],
      ],
      0.039,
    )
  for (let i = 0; i < 3; i++) {
    const d = 0.22 + 0.32 * i
    red(
      0xd6b373,
      [
        [0.19, d + 0.18],
        [0.31, d],
        [0.38, d + 0.13],
        [0.67, d + 0.06],
        [0.82, d + 0.14],
        [0.75, d - 0.053],
      ],
      0.033,
    )
    red(
      0xd6b373,
      [
        [0.42, d + 0.126],
        [0.36, d + 0.215],
        [0.6, d + 0.19],
        [0.8, d + 0.22],
      ],
      0.022,
    )
  }
  blue(
    0xceb783,
    [
      [0.23, 0.31],
      [0.7, 0.39],
      [0.8, 0.56],
      [0.51, 1.05],
      [0.29, 0.87],
      [0.23, 0.31],
    ],
    0.032,
  )
  // Inferred from the changing outline of the shadow in A45534–35.
  // The hem and the crossbar cast separate shadows on the curved wall.
  const sheet = layer(parts, 0xebe8d8)
  const v = (x: number, y: number, z = 0) => new T.Vector3(mastSite.x + x, y, mastSite.z + z)
  rod.cord([v(-2.91, 16.38), v(0.56, 16.38)], 0.044, 9)
  function field(u: number, t: number) {
    const wind = 0.5 * (1 - Math.cos(t * Math.PI))
    const offset = wind * (0.074 * Math.sin(24 * u + t) + 0.038 * Math.cos(45 * u + 2 * t))
    return v(
      -2.49 + 1.94 * u + t * (1.58 - 1.58 * u),
      15.94 - 4.27 * t + offset,
      0.21 + offset + 0.36 * wind - u * t * 0.16,
    )
  }
  drape(sheet, field, 40, 36)
  for (const u of [0, 0.25, 0.5, 0.75, 1]) {
    rod.cord([v(-2.49 + 1.94 * u, 16.38), field(u, 0)], 0.012, 5)
  }
  const geometry = tintedCasting(parts)
  const mesh = new T.Mesh(
    geometry,
    new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.93 }),
  )
  mesh.name = 'British banners'
  mesh.applyMatrix4(britishFrame())
  mesh.castShadow = mesh.receiveShadow = true
  scene.add(mesh)
}
